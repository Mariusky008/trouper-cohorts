/**
 * ✊ TOC TOC : AJOUTER QUELQU'UN QUI EST DÉJÀ SUR CLIKME (lot AM4, `docs/univers/inviter-ajouter-partager.md`).
 *
 * Ma figurine va frapper à sa porte (« ＋ » sur sa figurine, là où je la croise). Ce qui se passe :
 *   · je l'ajoute à mes proches (comme « L'ajouter aussi » : `ajouterProche`), et une porte frappée est notée chez lui
 *     (`toc/<lui>.json`), avec le mot choisi (`MOTS_TOC`) ; il est prévenu (notification) ;
 *   · en ouvrant ClikMe, il voit ma figurine à sa porte : « ✋ Tope là » nous rend proches tous les deux (et assoit à la
 *     même table s'il reste une place, `changerProche`) ; « Pas maintenant » efface la porte, sans me prévenir.
 * Règles : 15-17 ans entre eux (`memeTrancheAge`) ; `TOCS_PAR_JOUR` portes par jour au plus ; jamais à soi-même.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { ajouterProche, ecrireJson, lireJson, prochesDe } from "./ma-figurine-serveur";
import { changerProche, figurineVue, hDeCle, poserProfil, seParlent } from "./talkie-serveur";
import { cleProfil } from "./autour-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { prevenirUnHabitant } from "./push-salons";
import { PHRASES_TOC as P, TOCS_PAR_JOUR, TOC_JOURS, memeTrancheAge, motTocValide, type TocVu } from "./amis";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v));
type Porte = { de: string; mot: string; le: string };
const cheminPortes = (h: string) => `toc/${h}.json`;
const cheminCompte = (h: string, jour: string) => `toc/envoyes/${h}/${jour}.json`;
const jourDe = (t: number) => new Date(t).toISOString().slice(0, 10);

async function portesDe(supabase: Supabase, h: string, maintenant: number): Promise<Porte[]> {
  const f = await lireJson<{ p?: Porte[] }>(supabase, cheminPortes(h));
  const depuis = maintenant - TOC_JOURS * 86_400_000;
  return (Array.isArray(f.p) ? f.p : []).filter((x) => x && s(x.de) && Date.parse(s(x.le)) >= depuis);
}

/** ✊ Frapper à sa porte (`cle` : sa clé de profil). */
export async function frapper(supabase: Supabase, moi: Habitant, cleBrute: unknown, motBrut: unknown, maintenant = Date.now()): Promise<{ ok?: true; deja?: true; error?: string; statut?: number }> {
  const h = await hDeCle(supabase, cleBrute);
  if (!h || h === moi.id) return { error: "Cette figurine n’existe pas.", statut: 404 };
  const [a, b, miens, siens] = await Promise.all([sesDixHuitAns(supabase, moi.id), sesDixHuitAns(supabase, h), prochesDe(supabase, moi.id), prochesDe(supabase, h)]);
  if (!memeTrancheAge(a, b)) return { error: P.ages, statut: 403 };
  if (miens.has(h) && siens.has(moi.id)) return { ok: true, deja: true };
  const compte = cheminCompte(moi.id, jourDe(maintenant));
  const n = Number((await lireJson<{ n?: number }>(supabase, compte)).n) || 0;
  if (n >= TOCS_PAR_JOUR) return { error: P.tropDeTocs, statut: 429 };
  if (!(await ajouterProche(supabase, moi.id, h))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  await ecrireJson(supabase, compte, { n: n + 1 });
  const mot = motTocValide(motBrut);
  const portes = (await portesDe(supabase, h, maintenant)).filter((x) => x.de !== moi.id);
  await ecrireJson(supabase, cheminPortes(h), { p: [...portes, { de: moi.id, mot, le: new Date(maintenant).toISOString() }].slice(-30) });
  // (s'il me suivait déjà, on est proches tous les deux : pas besoin de le réveiller pour ça)
  if (!siens.has(moi.id)) {
    const prenom = s(moi.prenom) || "Quelqu’un";
    await prevenirUnHabitant(supabase, h, { titre: P.notifTitre(prenom), corps: P.notifCorps(mot), url: "/collection?toc=1", tag: `toc-${await poserProfil(supabase, moi.id)}` }).catch(() => 0);
  }
  return { ok: true };
}

/** Les portes frappées chez moi, encore à ouvrir (ceux que j'ai déjà ajoutés n'y sont plus). */
export async function mesPortes(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<TocVu[]> {
  const [portes, miens] = await Promise.all([portesDe(supabase, moi.id, maintenant), prochesDe(supabase, moi.id)]);
  const vues = await Promise.all(
    portes
      .filter((x) => !miens.has(x.de))
      .map(async (x): Promise<TocVu | null> => {
        const [f, cle] = await Promise.all([figurineVue(supabase, x.de, false).catch(() => null), poserProfil(supabase, x.de)]);
        return f ? { cle, prenom: f.prenom || "Quelqu’un", figurine: f.neutre, mot: motTocValide(x.mot), le: x.le } : null;
      }),
  );
  return vues.filter((v): v is TocVu => Boolean(v));
}

/** ✋ Tope là (`oui`) ou « Pas maintenant » : la porte s'efface ; seul « Tope là » nous rend proches. */
export async function repondrePorte(supabase: Supabase, moi: Habitant, cleBrute: unknown, oui: unknown, maintenant = Date.now()): Promise<{ ok?: true; error?: string; statut?: number }> {
  const h = await hDeCle(supabase, cleBrute);
  if (!h) return { error: "Cette figurine n’existe pas.", statut: 404 };
  if (oui === true) {
    const [a, b] = await Promise.all([sesDixHuitAns(supabase, moi.id), sesDixHuitAns(supabase, h)]);
    if (!memeTrancheAge(a, b)) return { error: P.ages, statut: 403 };
    const r = await changerProche(supabase, moi, cleBrute, true);
    if (r.error) return r;
  }
  const portes = await portesDe(supabase, moi.id, maintenant);
  await ecrireJson(supabase, cheminPortes(moi.id), { p: portes.filter((x) => x.de !== h) });
  return { ok: true };
}

// ─── 📲 FACE À FACE (lot AM5) ──────────────────────────────────────────────────────────────────────────────────────
/**
 * Pendant que ma figurine tient la pancarte, mon téléphone guette qui devient mon proche (il a scanné le code) pour faire
 * « TOPE LÀ ! » sur les deux écrans en même temps. Mes proches, en clés seulement (jamais un identifiant) : une seule
 * lecture (gardée 20 s), pour peu de calcul ; la réciprocité se vérifie ensuite pour le seul nouveau (`procheEnFace`).
 */
export async function mesProchesEnCles(supabase: Supabase, moi: Habitant): Promise<string[]> {
  return [...(await prochesDe(supabase, moi.id))].map(cleProfil);
}

/** Le prénom et la figurine d'un de mes proches (réciproque), pour le « TOPE LÀ ! ». */
export async function procheEnFace(supabase: Supabase, moi: Habitant, cleBrute: unknown): Promise<{ proche?: { cle: string; prenom: string; figurine: string }; error?: string; statut?: number }> {
  const h = await hDeCle(supabase, cleBrute);
  if (!h || !(await seParlent(supabase, moi.id, h))) return { error: "Pas encore proches.", statut: 404 };
  const f = await figurineVue(supabase, h, false).catch(() => null);
  return { proche: { cle: cleProfil(h), prenom: f?.prenom || "Ton ami", figurine: f?.neutre ?? "" } };
}
