/**
 * ✨ LE PORTRAIT DE LA FIGURINE, CÔTÉ SERVEUR (phase 4, `docs/univers/suite.md`, 2.10 ; `portrait.ts` ;
 * `docs/univers/ma-figurine.md`, section 8). À moi seul : on ne lit jamais le portrait de quelqu'un d'autre.
 *
 * Ce qui est lu, mes gestes à moi seulement :
 *   · `bande/liens/<q>.json` (le baromètre) : mes fous rires, mes gestes, mes duels avec chacun — le prénom d'une figurine
 *     encore floue ne se dit pas (révélée au baromètre, ou un proche) ;
 *   · `<h>/mes-camps.json` : mes camps ;
 *   · `<h>/portrait-traces.json` (`portrait-traces-serveur.ts`) : mes traversées dans « Qui a raison ? » ;
 *   · mes épisodes (`mesEpisodesDuFil`) : le dernier avec chacun, la vraie voix de l'autre s'il a donné son accord.
 * `<h>/portrait.json` = { tus: [clé…] } : les sujets que j'ai tus (« 🙅 Ça ne me ressemble pas »), pour toujours.
 *
 * Les 15-17 ans : les mêmes phrases. Les salles, les camps et les duels sont déjà ceux de leur maison (jamais un adulte).
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { enSilence } from "@/lib/signaler";
import { ecrireJson, lireJson, prenomDe, prochesDe } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { mesCaches } from "./salons-ouverts-serveur";
import { mesLiens } from "./bande-serveur";
import { mesEpisodesDuFil } from "./fil-videos-serveur";
import { figurineVivante } from "./expressions-figurine-serveur";
import { lireTraces } from "./portrait-traces-serveur";
import type { MesCamps } from "./camps-serveur";
import { campValide } from "./camps";
import { EXPRESSIONS_VISAGE } from "./visage-essai";
import type { GroupeEpisodes } from "./episode-duel";
import { CLE_PORTRAIT, PORTRAIT, phrasesDuPortrait, type EntreesPortrait, type PortraitVu } from "./portrait";

type Supabase = ReturnType<typeof createAdminClient>;
type FichePortrait = { tus?: string[]; le?: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
export const cheminPortrait = (h: string) => `${h}/portrait.json`;

/** Mes épisodes, tels que le portrait les lit : le dernier avec chacun, l'issue vue de moi. */
function episodesDuPortrait(groupes: readonly GroupeEpisodes[]): EntreesPortrait["episodes"] {
  const l: EntreesPortrait["episodes"] = [];
  for (const g of groupes) {
    const x = g.episodes[0];
    if (!x?.duel.b || !x.salle.resultat) continue;
    const mien = x.duel.a.moi ? "a" : x.duel.b.moi ? "b" : null;
    if (!mien) continue;
    const sien = mien === "a" ? "b" : "a";
    const b = x.salle.resultat.bascule;
    const issue = b === "egal" ? "egal" : b === mien ? "moi" : "lui";
    // (🎙 sa vraie voix seulement s'il a donné son accord : son tour, à l'adresse signée)
    const voix = x.duel.accord[sien] ? x.duel.tours.find((t) => t.de === sien && t.son)?.son : undefined;
    const le = Math.max(0, ...x.duel.tours.map((t) => t.le));
    l.push({ avec: { q: g.avec.q, prenom: g.avec.prenom, figurine: g.avec.figurine }, titre: x.titre, le, issue, ...(voix ? { voix } : {}), moi: { figurine: (mien === "a" ? x.duel.a : x.duel.b).figurine } });
  }
  return l;
}

/** ✨ Mon portrait : les phrases du jour, mon prénom, mes têtes. */
export async function monPortrait(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<PortraitVu> {
  const q = qui8(moi.id);
  const caches = new Set(await mesCaches(supabase, moi.id).catch(() => [] as string[]));
  const [liens, proches, camps, traces, groupes, vivante, prenom, fiche] = await Promise.all([
    mesLiens(supabase, q, caches, maintenant).catch(enSilence("portrait · mes liens", null)),
    prochesDe(supabase, moi.id).catch(() => new Set<string>()),
    lireJson<MesCamps>(supabase, `${moi.id}/mes-camps.json`).catch(() => ({}) as Partial<MesCamps>),
    lireTraces(supabase, moi.id),
    mesEpisodesDuFil(supabase, moi, maintenant).catch(enSilence("portrait · mes épisodes", [] as GroupeEpisodes[])),
    figurineVivante(supabase, moi.id).catch(() => null),
    prenomDe(supabase, moi).catch(() => ""),
    lireJson<FichePortrait>(supabase, cheminPortrait(moi.id)).catch(() => ({}) as Partial<FichePortrait>),
  ]);
  const niveaux = new Map((liens?.liens ?? []).map((x) => [x.q, x.niveau]));
  const miens = liens?.moi.liens ?? {};
  const entrees: EntreesPortrait = {
    liens: Object.entries(miens)
      .filter(([x]) => !caches.has(x))
      .map(([x, f]) => {
        const h = s(liens?.leurs.get(x)?.h);
        return { q: x, prenom: s(f.prenom), figurine: f.figurine ?? null, g: Array.isArray(f.g) ? f.g : [], nomme: niveaux.get(x) === 3 || (Boolean(h) && proches.has(h)) };
      }),
    camps: (Array.isArray(camps.l) ? camps.l : [])
      .filter((c) => campValide(c?.camp) && typeof c.texte === "string" && typeof c.le === "number")
      .map((c) => ({ camp: c.camp, texte: c.texte, le: c.le, ...(c.th ? { th: c.th } : {}) })),
    traversees: traces.filter((t) => !caches.has(t.q)),
    episodes: episodesDuPortrait(groupes.filter((g) => !caches.has(g.avec.q))),
    tus: Array.isArray(fiche.tus) ? fiche.tus : [],
  };
  const tetes = vivante ? Object.fromEntries(EXPRESSIONS_VISAGE.map((x) => [x.cle, vivante.expressions[x.cle]]).filter(([, v]) => Boolean(v))) : undefined;
  return {
    phrases: phrasesDuPortrait(entrees, maintenant),
    prenom: s(prenom),
    ...(vivante && tetes ? { vivante: { corps: vivante.corps, ratio: vivante.ratio, boite: vivante.tete.boite, tetes } } : {}),
  };
}

/** 🙅 « Ça ne me ressemble pas » : le sujet se tait, pour toujours. */
export async function taireSujet(supabase: Supabase, moi: Habitant, cle: unknown, maintenant = Date.now()): Promise<{ ok?: true; error?: string; statut?: number }> {
  const c = s(cle);
  if (!CLE_PORTRAIT.test(c)) return { error: "Quel sujet ?", statut: 400 };
  const f = await lireJson<FichePortrait>(supabase, cheminPortrait(moi.id)).catch(() => ({}) as Partial<FichePortrait>);
  const tus = [c, ...(Array.isArray(f.tus) ? f.tus : []).filter((x) => x !== c)].slice(0, PORTRAIT.tusMax);
  if (!(await ecrireJson(supabase, cheminPortrait(moi.id), { tus, le: maintenant }))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  return { ok: true };
}
