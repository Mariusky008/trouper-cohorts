// 😇😈 TEAM ANGE OU TEAM DÉMON (lot V1 ; `lib/direct/ange-demon-question-serveur.ts`).
//
// GET ?id=<id> → { question } : ce que voit celui qui ouvre le lien (photo, question, répliques, score, son vote).
// POST { action: "publier", qui } → { id } : publie sa dernière question (il faut une figurine, 18 ans et plus).
// POST { action: "voter", id, camp, prenom } → { question } : sans compte ; le téléphone garde un jeton (cookie
//   `clikme_vote`), un seul vote par question, jamais de changement de camp.
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { publierQuestion, questionVue, voter } from "@/lib/direct/ange-demon-question-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const COOKIE = "clikme_vote";
const jetonValide = (x: unknown): string | null => (typeof x === "string" && /^[0-9a-f]{32}$/.test(x) ? x : null);

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const q = await questionVue(createAdminClient(), id, jetonValide((await cookies()).get(COOKIE)?.value));
  if (!q) return NextResponse.json({ error: "Ce lien n’existe pas, ou plus." }, { status: 404, headers: sansCache });
  return NextResponse.json({ ok: true, question: q }, { headers: sansCache });
}

export async function POST(req: Request) {
  const p = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  if (p?.action === "voter") {
    const jeton = jetonValide((await cookies()).get(COOKIE)?.value) ?? randomBytes(16).toString("hex");
    const r = await voter(supabase, p.id, jeton, p.camp, p.prenom);
    if (!r.vue) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    const rep = NextResponse.json({ ok: true, question: r.vue }, { headers: sansCache });
    rep.cookies.set(COOKIE, jeton, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 86_400 });
    return rep;
  }
  if (p?.action === "publier") {
    const moi = await habitantCourant(supabase);
    if (!moi) return NextResponse.json({ error: "Crée d’abord ta figurine." }, { status: 403, headers: sansCache });
    const r = await publierQuestion(supabase, moi, p.qui);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
}
