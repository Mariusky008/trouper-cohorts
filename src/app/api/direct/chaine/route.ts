// 🔗 LA RÉPLIQUE EN CHAÎNE (FJ2 ; `lib/direct/chaine.ts`, `chaine-serveur.ts` ; `docs/univers/mini-serie.md` § 6) — le
// cookie d'habitant.
//
// GET → { chaines, mesPlans, proposeesSeulement? } : ses chaînes et celles de ses amis, vivantes ; ses plans tournés.
// POST { action: "lancer", plan, phrase, son?, duree? }            → { chaine } : il lance une chaîne (ses amis prévenus) ;
//      { action: "repondre", cle?, id, plan, phrase, son?, duree? } → { chaine } : sa réplique (celui qui l'a lancée prévenu).
import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { lancerUneChaine, mesChaines, repondreDansLaChaine } from "@/lib/direct/chaine-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  return NextResponse.json({ ok: true, ...(await mesChaines(supabase, moi)) }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const o = { plan: p.plan, phrase: p.phrase, son: p.son, duree: p.duree };
  const r = p.action === "lancer" ? await lancerUneChaine(supabase, moi, o) : p.action === "repondre" ? await repondreDansLaChaine(supabase, moi, p.cle, p.id, o) : { error: "Je ne sais pas faire ça.", statut: 400 };
  if (!("chaine" in r) || !r.chaine) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: ("statut" in r && r.statut) || 400, headers: sansCache });
  const prevenir = "prevenir" in r ? r.prevenir : undefined;
  if (prevenir) after(() => prevenir().catch(() => null));
  return NextResponse.json({ ok: true, chaine: r.chaine }, { headers: sansCache });
}
