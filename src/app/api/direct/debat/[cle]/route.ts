// ↗ LA PAGE DU DÉBAT, SANS COMPTE (phase 3, lot E6 — `lib/direct/duel-eclair-serveur.ts`, `debatPublic`).
//
// POST { cote: "a" | "b" } → { debat } : 🗳️ (lot L3) voter dans « Et tes potes ? », pendant 24 h après le verdict (celui
// de la salle ne bouge pas) ; un vote par téléphone, pas les joueurs (409). Sans figurine ni clé : le cookie de visiteur
// `clikme_visiteur` est posé (seize signes au hasard, rien d'autre).
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { qui8 } from "@/lib/direct/talkie-serveur";
import { REPONSES_MOMENT as R, cleVisiteurValide } from "@/lib/direct/moment-reponses";
import { tribuneApresCoup } from "@/lib/direct/duel-eclair-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const UN_AN = 60 * 60 * 24 * 365;

export async function POST(req: Request, { params }: { params: Promise<{ cle: string }> }) {
  const supabase = createAdminClient();
  const p = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const [moi, jar] = await Promise.all([habitantCourant(supabase).catch(() => null), cookies()]);
  const deja = jar.get(R.cookie)?.value?.trim();
  const visiteur = moi ? null : cleVisiteurValide(deja) ? deja : randomBytes(8).toString("hex");
  const qui = moi ? `h${qui8(moi.id)}` : `v${visiteur}`;
  const r = await tribuneApresCoup(supabase, (await params).cle, qui, p.cote).catch((): { debat?: undefined; error: string; statut: number } => ({ error: "Le serveur ne répond pas pour l’instant.", statut: 503 }));
  if (r.error !== undefined) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  const reponse = NextResponse.json({ ok: true, debat: r.debat }, { headers: sansCache });
  if (visiteur && visiteur !== deja) reponse.cookies.set(R.cookie, visiteur, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: UN_AN });
  return reponse;
}
