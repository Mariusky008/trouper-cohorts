// 💬 « VOUS FERIEZ QUOI ? » DEPUIS WHATSAPP, SANS COMPTE (lot DV2b ; `lib/direct/photo-commentee-serveur.ts`,
// `docs/univers/bons-plans.md` § 6).
//
// POST { action: "lien", photo } → { id } : l'auteur demande le lien de sa question (le même s'il le redemande).
// POST { action: "repondre", id, camp, prenom } → { question } : sans compte ; le téléphone garde un jeton (cookie
//   `clikme_vote`, le même que le vote de l'ange et du démon), une seule réponse par question, jamais changée.
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { lienQuestionWa, repondreWa } from "@/lib/direct/photo-commentee-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const COOKIE = "clikme_vote";
const jetonValide = (x: unknown): string | null => (typeof x === "string" && /^[0-9a-f]{32}$/.test(x) ? x : null);

export async function POST(req: Request) {
  const p = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  if (p?.action === "repondre") {
    const jeton = jetonValide((await cookies()).get(COOKIE)?.value) ?? randomBytes(16).toString("hex");
    const r = await repondreWa(supabase, p.id, jeton, p.camp, p.prenom);
    if (!r.vue) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    const rep = NextResponse.json({ ok: true, question: r.vue }, { headers: sansCache });
    rep.cookies.set(COOKIE, jeton, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 86_400 });
    return rep;
  }
  if (p?.action === "lien") {
    const moi = await habitantCourant(supabase);
    if (!moi) return NextResponse.json({ error: "Crée d’abord ton Mini-moi." }, { status: 401, headers: sansCache });
    const r = await lienQuestionWa(supabase, moi, p.photo);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
}
