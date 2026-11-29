/**
 * 📸 « MON MOMENT », LOT M2 : LES RÉPONSES À UN MOMENT, CÔTÉ SERVEUR (`docs/univers/grands-moments.md`, section 10 ;
 * ce qui est partagé : `moment-reponses.ts`).
 *
 * Celui qui reçoit le moment d'un ami y répond d'un toucher, **sans compte** : son prénom suffit. Une réponse par
 * personne et par moment (elle peut changer d'avis) ; soixante au plus par moment. Son ami est prévenu, une fois par
 * personne (« Sami a réagi à ton moment 😱 » ; l'interrupteur « Quand on me répond »), dix fois par jour au plus.
 *
 * Qui répond : celui qui a sa figurine (son cookie d'habitant, `q` = `qui8(h)`, son prénom déjà connu), ou un visiteur
 * sans compte (le cookie `clikme_visiteur`, seize signes au hasard, posé par la route à sa première réponse). La clé
 * ne sort jamais du serveur : la page reçoit des prénoms, des émotions, des heures.
 *
 * Rangement : `moments/<id>-reponses.json` (`cheminReponsesMoment`), à côté de la fiche — parti avec elle si son
 * auteur supprime son compte ; une personne qui supprime le sien retire ses réponses (le balayage de
 * `supprimer-compte-serveur.ts` y cherche « h:<qui8> » : ne pas changer cette forme sans lui).
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import type { Habitant } from "./habitant";
import { ecrireJson, lireJson, prenomDe } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { refusDuMessage } from "./salons-ouverts";
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { cheminReponsesMoment, lireMomentEtAuteur } from "./moment-partage-serveur";
import { cheminDuMoment } from "./moment-partage";
import { PHRASES_REPONSE as P, REPONSES_MOMENT as R, choixValide, cleVisiteurValide, type VueReponses } from "./moment-reponses";
import type { CleMoment } from "./grands-moments";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = ({ error?: undefined; statut?: undefined } & T) | { error: string; statut: number };
const s = (v: unknown) => (v == null ? "" : String(v)).replace(/\s+/g, " ").trim();

/** (une réponse rangée : `k` = « h:<qui8> » pour un habitant, « v:<visiteur> » sans compte) */
type Entree = { k: string; prenom: string; e: CleMoment; le: number };
type Fiche = { reponses?: Partial<Entree>[]; notifs?: { jour?: string; n?: number } };

/** Qui répond : un habitant (son cookie), ou la clé d'un visiteur sans compte (son cookie), ou personne encore. */
export type QuiRepond = { moi: Habitant | null; visiteur: string | null };

const cleHabitant = (h: string) => `h:${qui8(h)}`;
const cleDe = (qui: QuiRepond): string | null => (qui.moi ? cleHabitant(qui.moi.id) : cleVisiteurValide(qui.visiteur) ? `v:${qui.visiteur}` : null);

function entrees(f: Fiche): Entree[] {
  const l = Array.isArray(f.reponses) ? f.reponses : [];
  return l.filter((x): x is Entree => !!x && typeof x.k === "string" && !!x.k && typeof x.prenom === "string" && !!x.prenom && choixValide(x.e) && Number.isFinite(x.le));
}

function vue(l: Entree[], k: string | null, auteur: boolean, habitant: boolean): VueReponses {
  const tri = [...l].sort((a, b) => b.le - a.le);
  return {
    reponses: tri.map((x) => ({ prenom: x.prenom, e: x.e, le: x.le, ...(k && x.k === k ? { moi: true as const } : {}) })),
    total: tri.length,
    auteur,
    habitant,
    mienne: (k && tri.find((x) => x.k === k)?.e) || null,
  };
}

/** Un prénom propre : sans signes de contrôle, les espaces resserrés. */
export const prenomPropre = (v: unknown) => s(String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, ""));

/** Les réponses d'un moment, vues par quelqu'un (rien : le moment n'existe pas, ou plus). */
export async function reponsesDuMoment(supabase: Supabase, id: unknown, qui: QuiRepond): Promise<VueReponses | null> {
  const m = await lireMomentEtAuteur(supabase, id);
  if (!m) return null;
  const f = await lireJson<Fiche>(supabase, cheminReponsesMoment(m.moment.id));
  return vue(entrees(f), cleDe(qui), !!qui.moi && qui.moi.id === m.h, !!qui.moi);
}

/**
 * « Et toi, tu aurais réagi comment ? » : ma réponse (ou mon changement d'avis). `p` : `{ e, prenom? }` — le prénom
 * est celui de sa figurine pour un habitant, écrit (et relu) pour un visiteur.
 */
export async function repondreAuMoment(supabase: Supabase, id: unknown, qui: QuiRepond, p: Record<string, unknown>): Promise<Resultat<{ vue: VueReponses; prenom: string }>> {
  const m = await lireMomentEtAuteur(supabase, id);
  if (!m) return { error: P.efface, statut: 404 };
  if (!choixValide(p.e)) return { error: P.quoi, statut: 400 };
  if (qui.moi && qui.moi.id === m.h) return { error: P.sonMoment, statut: 400 };
  const k = cleDe(qui);
  if (!k) return { error: P.panne, statut: 400 };
  const chemin = cheminReponsesMoment(m.moment.id);
  const [f, saFigurine] = await Promise.all([lireJson<Fiche>(supabase, chemin), qui.moi ? prenomDe(supabase, qui.moi).catch(() => "") : Promise.resolve("")]);
  const l = entrees(f);
  const avant = l.find((x) => x.k === k);
  // (le prénom : celui de sa figurine ; sinon celui qu'il écrit ; sinon, s'il change d'avis, celui de sa réponse)
  const ecrit = prenomPropre(p.prenom);
  const prenom = prenomPropre(saFigurine) || ecrit || avant?.prenom || "";
  if (!prenom) return { error: P.sansPrenom, statut: 400 };
  // (le prénom écrit est relu comme ce qu'on dit dans un salon ; celui de sa figurine l'a déjà été)
  if (prenom === ecrit && prenom !== avant?.prenom) {
    if ([...prenom].length > R.prenomMax) return { error: P.refus(`${R.prenomMax} signes au plus`), statut: 400 };
    const motif = refusDuMessage(prenom);
    if (motif) return { error: P.refus(motif), statut: 400 };
  }
  if (!avant && l.length >= R.max) return { error: P.plein, statut: 429 };
  const jour = jourParis();
  const notifs = f.notifs?.jour === jour ? Number(f.notifs.n) || 0 : 0;
  // (son ami est prévenu à la première réponse de chacun, pas quand on change d'avis ; dix fois par jour au plus)
  const prevenir = !avant && !!m.h && notifs < R.notifsParJour;
  const apres = [...l.filter((x) => x.k !== k), { k, prenom: [...prenom].slice(0, R.prenomMax).join(""), e: p.e, le: Date.now() }];
  if (!(await ecrireJson(supabase, chemin, { reponses: apres, notifs: { jour, n: notifs + (prevenir ? 1 : 0) } }))) return { error: P.panne, statut: 502 };
  if (prevenir)
    await prevenirUnHabitantAppli(supabase, m.h, { titre: P.notifTitre(prenom, p.e), corps: P.notifCorps(m.moment.mot), url: cheminDuMoment(m.moment.id), tag: `moment-${m.moment.id}` }, "repondu").catch(() => "rien");
  return { vue: vue(apres, k, false, !!qui.moi), prenom: m.moment.prenom };
}
