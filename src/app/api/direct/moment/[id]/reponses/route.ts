// 📸 « MON MOMENT », LOT M2 : ET TOI, TU AURAIS RÉAGI COMMENT ? (`lib/direct/moment-reponses.ts`) — sans compte.
//
// GET                    → { reponses, total, auteur, habitant, mienne } : les réponses au moment (des prénoms, des
//                          émotions ; jamais un compte). Inconnu ou effacé : 404.
// POST { e, prenom? }    → la même vue, avec la mienne, et `prenom` (celui qui l'a envoyé : « partie chez Léa »).
//                          Le prénom : celui de sa figurine s'il en a une, sinon écrit (et relu). Sans figurine ni
//                          cookie de visiteur : le cookie `clikme_visiteur` est posé (seize signes au hasard). 400 :
//                          pas d'émotion, pas de prénom, un prénom refusé, son propre moment ; 429 : soixante déjà.
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { repondreAuMoment, reponsesDuMoment } from "@/lib/direct/moment-reponses-serveur";
import { PHRASES_REPONSE as P, REPONSES_MOMENT as R, cleVisiteurValide } from "@/lib/direct/moment-reponses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const UN_AN = 60 * 60 * 24 * 365;

async function visiteurDuCookie(): Promise<string | null> {
  const v = (await cookies()).get(R.cookie)?.value?.trim();
  return cleVisiteurValide(v) ? v : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = createAdminClient();
  const [moi, visiteur] = await Promise.all([habitantCourant(supabase).catch(() => null), visiteurDuCookie()]);
  const v = await reponsesDuMoment(supabase, (await params).id, { moi, visiteur }).catch(() => null);
  if (!v) return NextResponse.json({ error: P.efface }, { status: 404, headers: sansCache });
  return NextResponse.json({ ok: true, ...v }, { headers: sansCache });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = createAdminClient();
  const p = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const [moi, deja] = await Promise.all([habitantCourant(supabase).catch(() => null), visiteurDuCookie()]);
  // (sans figurine ni clé : une clé au hasard, gardée un an sur ce navigateur — rien d'autre ne la relie à lui)
  const visiteur = moi ? null : (deja ?? randomBytes(8).toString("hex"));
  const r = await repondreAuMoment(supabase, (await params).id, { moi, visiteur }, p).catch(() => ({ error: P.panne, statut: 502 }) as const);
  if (r.error !== undefined) return NextResponse.json({ error: r.error }, { status: r.statut, headers: sansCache });
  const reponse = NextResponse.json({ ok: true, ...r.vue, prenom: r.prenom }, { headers: sansCache });
  if (visiteur && visiteur !== deja)
    reponse.cookies.set(R.cookie, visiteur, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: UN_AN });
  return reponse;
}
