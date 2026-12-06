/**
 * ✨ LE PORTRAIT DE LA FIGURINE (phase 4, `docs/univers/suite.md`, 2.10 ; maquette validée par le propriétaire le
 * 6 décembre 2026 : https://claude.ai/artifact/DGZKeu7dtqX1Yp67hY2x99) — la partie partagée, sans serveur : ce qui se
 * calcule et ce qui se dit.
 *
 * Dans Ma maison, on touche sa figurine : elle change de tête et dit UNE chose vraie sur soi, dans une bulle, avec dessous
 * d'où elle le sait (« ↳ tes 2 traversées, les 2 vers Elodie ») et, à côté, l'objet qui va avec (la tête de l'autre,
 * l'épisode, sa vraie voix s'il a donné son accord). Les règles :
 *   · rien d'inventé : chaque phrase vient de vrais gestes ; rien d'intéressant, rien de dit ;
 *   · seulement MES gestes : les autres n'apparaissent que comme l'autre côté de mon geste ; jamais ce qu'un autre pense
 *     de moi, jamais qui est froid ; le prénom d'une figurine encore floue (le baromètre) ne se dit jamais ;
 *   · jamais un jugement (ni note, ni classement, ni « tu as perdu ») ;
 *   · jamais de voix de synthèse : des bulles ;
 *   · privé (moi seul) ; « 🙅 Ça ne me ressemble pas » tait le sujet pour toujours ;
 *   · partager : seulement une phrase où personne d'autre n'apparaît, signée « Raconté par la figurine de … ».
 * Une phrase par touche, les plus récentes d'abord, cinq au plus par jour.
 *
 * Vérifié sans téléphone : `node scripts/verifier-portrait.mjs`.
 */
import type { GesteGarde } from "./bande";
import { CAMPS } from "./camps";
import { THEMES_DECOUVRIR, type IdTheme } from "./decouvrir";
import type { ExpressionVisage } from "./visage-essai";

export const PORTRAIT = {
  /** les phrases d'une journée, au plus */
  parJour: 5,
  /** une semaine, deux semaines, un mois (en jours) */
  semaine: 7,
  quinzaine: 14,
  mois: 30,
  /** des fous rires avec la même personne : au moins */
  riresAvec: 2,
  /** des fous rires avec la salle (personne nommé) : au moins */
  riresSalle: 3,
  /** des gestes à la même personne : au moins */
  gestes: 3,
  /** des duels avec des personnes différentes : au moins */
  duels: 2,
  /** un penchant dans un thème : au moins tant de camps, et cette part du même côté */
  camps: 4,
  campsPart: 0.75,
  /** les derniers camps regardés */
  campsLus: 60,
  /** les sujets tus, gardés au plus */
  tusMax: 200,
} as const;

const JOUR = 86_400_000;

/** L'objet qui surgit à côté de la figurine. */
export type ObjetPortrait =
  | { sorte: "tete"; prenom: string; figurine: string | null; e?: string }
  | { sorte: "episode"; titre: string; avec: { prenom: string; figurine: string | null }; moi: { figurine: string | null }; voix?: string }
  | { sorte: "puce"; texte: string };

/** Une phrase du portrait : son sujet (`cle`, pour le taire), ce qu'elle dit, d'où elle le sait, sa tête. */
export type PhrasePortrait = {
  cle: string;
  texte: string;
  source: string;
  e: ExpressionVisage;
  le: number;
  objet?: ObjetPortrait;
  /** personne d'autre n'y apparaît : elle peut partir hors de ClikMe */
  partageable: boolean;
};

/** Quelqu'un, tel que je l'ai vu au moment du geste. */
export type Autre = { q: string; prenom: string; figurine: string | null };

/** Ce que le serveur a lu (mes gestes à moi seulement). */
export type EntreesPortrait = {
  /** `bande/liens/<q>.json` : mes gestes avec chacun ; `nomme` : son prénom peut se dire (révélé, ou un proche) */
  liens: (Autre & { g: readonly GesteGarde[]; nomme: boolean })[];
  /** `<h>/mes-camps.json` : mes camps (le plus récent d'abord) */
  camps: { th?: string; camp: 1 | 2; texte: string; le: number }[];
  /** `<h>/portrait-traces.json` : mes traversées dans « Qui a raison ? », vers qui */
  traversees: (Autre & { le: number })[];
  /** mes épisodes (le dernier avec chacun) : l'issue vue de moi, jamais un « perdu » */
  episodes: { avec: Autre; titre: string; le: number; issue: "moi" | "lui" | "egal"; voix?: string; moi: { figurine: string | null } }[];
  /** les sujets que j'ai tus (« Ça ne me ressemble pas ») */
  tus: readonly string[];
};

export const PHRASES_PORTRAIT = {
  qui: "✨ Ta figurine",
  toucher: "Ma figurine : touche-la, elle te dit une chose vraie sur toi",
  prive: "🔒 Toi seul",
  pasMoi: "🙅 Ça ne me ressemble pas",
  encore: "Touche-la encore : elle t’en dit une autre",
  partager: "↗ Partager",
  revoir: "▶ Revoir",
  voix: (prenom: string) => `la voix de ${prenom}`,
  vide: "Je te connais à peine ! Réagis à deux ou trois vidéos : je te dirai ce que j’ai vu.",
  fin: "C’est tout ce que je sais pour aujourd’hui. Demain, je t’en dirai d’autres.",
  retire: "D’accord. Je ne le dirai plus.",
  retireSous: "Ce sujet est retiré de ton portrait.",
  rate: "Je n’arrive pas à m’en souvenir. Réessaie dans un instant.",
  signature: (prenom: string) => `Raconté par la figurine ${de(prenom)}`,
  signatureSansPrenom: "Raconté par ma figurine",
  texteDuPartage: "Raconté par ma figurine, sur ClikMe ✨",
  fermer: "Fermer",
} as const;

/** L'image à partager : comme « Ma figurine du jour ». */
export const IMAGE_PORTRAIT = { largeur: 1080, hauteur: 1350, nom: "raconte-par-ma-figurine.png" } as const;

/** Le texte sans ses emoji (le moteur de l'image ne les dessine pas toujours). */
export function sansEmoji(t: string): string {
  return t.replace(/\p{Extended_Pictographic}\uFE0F?/gu, "").replace(/«\s+/g, "« ").replace(/\s{2,}/g, " ").trim();
}

const VOYELLE = /^[aeiouyàâäéèêëîïôöùûüh]/i;
/** « de Léa », « d’Aurelia », « d’Hugo » */
export function de(mot: string): string {
  const m = mot.trim();
  return VOYELLE.test(m) ? `d’${m}` : `de ${m}`;
}

/** « une fois », « deux fois », « trois fois », « 4 fois » (jamais un gros chiffre écrit en lettres). */
export function fois(n: number): string {
  return n === 1 ? "une fois" : n === 2 ? "deux fois" : n === 3 ? "trois fois" : `${n} fois`;
}

/** « le 4 décembre » (l'heure de Paris). */
export function dateCourte(le: number): string {
  return `le ${new Date(le).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" })}`;
}

/** « A », « A et B », « A, B et C » */
function liste(noms: readonly string[]): string {
  return noms.length <= 1 ? (noms[0] ?? "") : `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)}`;
}

/** Le thème d'un camp gardé : celui noté au moment du choix, sinon le seul thème dont un camp porte ce texte. */
export function themeDuCamp(c: { th?: string; texte: string }): IdTheme | null {
  if (c.th && Object.prototype.hasOwnProperty.call(CAMPS, c.th)) return c.th as IdTheme;
  if (c.th) return null;
  const l = (Object.keys(CAMPS) as IdTheme[]).filter((t) => CAMPS[t]?.camps.some((x) => x.texte === c.texte));
  return l.length === 1 ? l[0] : null;
}

/** « Sur les vidéos de sport », « d’humour » */
function surLesVideos(th: IdTheme): string {
  const court = THEMES_DECOUVRIR.find((t) => t.id === th)?.court ?? th;
  return `Sur les vidéos ${de(court)}`;
}

const depuis = <T extends { le: number }>(l: readonly T[], jours: number, maintenant: number): T[] => l.filter((x) => x.le >= maintenant - jours * JOUR && x.le <= maintenant + 60_000);
const dernier = (l: readonly { le: number }[]) => Math.max(0, ...l.map((x) => x.le));

/** 🚶 Mes traversées dans « Qui a raison ? » (deux semaines). */
function phraseTraversees(e: EntreesPortrait, maintenant: number): PhrasePortrait | null {
  const l = depuis(e.traversees, PORTRAIT.quinzaine, maintenant);
  if (!l.length) return null;
  const par = new Map<string, (Autre & { le: number })[]>();
  for (const t of l) par.set(t.q, [...(par.get(t.q) ?? []), t]);
  const [top] = [...par.values()].sort((a, b) => b.length - a.length || dernier(b) - dernier(a));
  const p = top[0].prenom;
  const n = l.length;
  const objet: ObjetPortrait = { sorte: "tete", prenom: p, figurine: top[0].figurine };
  const base = { cle: "traverse", e: "surprise" as const, le: dernier(l), objet, partageable: false };
  if (n === 1) return { ...base, texte: `Dans « Qui a raison ? », tu as changé de tribune pour ${p}.`, source: `↳ ta traversée ${dateCourte(l[0].le)}, vers ${p}` };
  if (top.length === n) return { ...base, texte: `Dans « Qui a raison ? », tu as changé de tribune ${fois(n)}. ${n === 2 ? "Les deux fois" : "Chaque fois"} pour ${p}.`, source: `↳ tes ${n} traversées ces deux semaines, ${n === 2 ? "les 2" : "toutes"} vers ${p}` };
  return { ...base, texte: `Dans « Qui a raison ? », tu changes de tribune quand on te convainc : ${fois(n)} ces deux semaines.`, source: `↳ ${n} traversées, dont ${top.length} vers ${p}` };
}

/** 😂 Les fous rires à la même seconde (une semaine). */
function phrasesRires(e: EntreesPortrait, maintenant: number): PhrasePortrait[] {
  const avec = e.liens
    .map((x) => ({ x, r: depuis(x.g.filter((g) => g.s === "rire"), PORTRAIT.semaine, maintenant) }))
    .filter((y) => y.r.length > 0);
  const total = avec.reduce((n, y) => n + y.r.length, 0);
  const nomme = avec.filter((y) => y.x.nomme && y.x.prenom && y.r.length >= PORTRAIT.riresAvec).sort((a, b) => b.r.length - a.r.length || dernier(b.r) - dernier(a.r))[0];
  if (nomme) {
    const p = nomme.x.prenom;
    return [{ cle: `rire:${nomme.x.q}`, texte: `Toi et ${p}, vous riez aux mêmes secondes.`, source: `↳ ${fois(nomme.r.length)} cette semaine, à la même seconde`, e: "rire", le: dernier(nomme.r), objet: { sorte: "tete", prenom: p, figurine: nomme.x.figurine, e: "😂" }, partageable: false }];
  }
  if (total >= PORTRAIT.riresSalle) {
    return [{ cle: "rire", texte: "Tu ris souvent au même moment que la salle.", source: `↳ ${total} rires à la même seconde qu’une autre figurine, cette semaine`, e: "rire", le: dernier(avec.flatMap((y) => y.r)), objet: { sorte: "puce", texte: `😂 ×${total}` }, partageable: true }];
  }
  return [];
}

/** 🎬 Le dernier épisode (un mois) : jamais « tu as perdu ». */
function phraseEpisode(e: EntreesPortrait, maintenant: number): PhrasePortrait | null {
  const ep = depuis(e.episodes, PORTRAIT.mois, maintenant).sort((a, b) => b.le - a.le)[0];
  if (!ep) return null;
  const p = ep.avec.prenom;
  const texte =
    ep.issue === "moi"
      ? `Ton duel avec ${p} : tu l’as tenu jusqu’au bout, et la salle a basculé chez toi.`
      : ep.issue === "egal"
        ? `Ton duel avec ${p} : la salle n’a pas su vous départager.`
        : `Ton duel avec ${p} : tu l’as tenu jusqu’au bout.`;
  return {
    cle: `episode:${ep.avec.q}`,
    texte,
    source: `↳ ton duel ${dateCourte(ep.le)}, sur « ${ep.titre} »`,
    e: ep.issue === "moi" ? "rire" : "sourire",
    le: ep.le,
    objet: { sorte: "episode", titre: ep.titre, avec: { prenom: p, figurine: ep.avec.figurine }, moi: ep.moi, ...(ep.voix ? { voix: ep.voix } : {}) },
    partageable: false,
  };
}

/** ⚔️ Les duels avec plusieurs personnes (un mois). */
function phraseDuels(e: EntreesPortrait, maintenant: number): PhrasePortrait | null {
  const avec = e.liens.map((x) => ({ x, d: depuis(x.g.filter((g) => g.s === "duel"), PORTRAIT.mois, maintenant) })).filter((y) => y.d.length > 0 && y.x.prenom);
  if (avec.length < PORTRAIT.duels) return null;
  const tries = avec.sort((a, b) => dernier(b.d) - dernier(a.d));
  const noms = tries.slice(0, 3).map((y) => y.x.prenom);
  const reste = tries.length - noms.length;
  return {
    cle: "duels",
    texte: `Tu as croisé le fer avec ${tries.length} personnes ce mois-ci.`,
    source: `↳ tes duels avec ${reste > 0 ? `${noms.join(", ")} et ${reste} autre${reste > 1 ? "s" : ""}` : liste(noms)}`,
    e: "surprise",
    le: dernier(tries.flatMap((y) => y.d)),
    objet: { sorte: "puce", texte: `⚔️ ×${tries.length}` },
    partageable: false,
  };
}

/** 👋 À qui je fais le plus de gestes (une semaine). */
function phraseGestes(e: EntreesPortrait, maintenant: number): PhrasePortrait | null {
  const top = e.liens
    .map((x) => ({ x, g: depuis(x.g.filter((g) => g.s === "geste"), PORTRAIT.semaine, maintenant) }))
    .filter((y) => y.g.length >= PORTRAIT.gestes && y.x.prenom)
    .sort((a, b) => b.g.length - a.g.length || dernier(b.g) - dernier(a.g))[0];
  if (!top) return null;
  const p = top.x.prenom;
  return { cle: `geste:${top.x.q}`, texte: `C’est à ${p} que tu fais le plus de gestes dans les salles.`, source: `↳ ${top.g.length} gestes cette semaine`, e: "sourire", le: dernier(top.g), objet: { sorte: "tete", prenom: p, figurine: top.x.figurine, e: "👋" }, partageable: false };
}

/** 🚩 Un penchant dans un thème (les derniers camps) : une phrase par thème, le plus net d'abord. */
function phrasesCamps(e: EntreesPortrait): PhrasePortrait[] {
  const par = new Map<IdTheme, EntreesPortrait["camps"]>();
  for (const c of e.camps.slice(0, PORTRAIT.campsLus)) {
    const th = themeDuCamp(c);
    if (th) par.set(th, [...(par.get(th) ?? []), c]);
  }
  const l: PhrasePortrait[] = [];
  for (const [th, cs] of par) {
    if (cs.length < PORTRAIT.camps) continue;
    for (const cote of [1, 2] as const) {
      const miens = cs.filter((c) => c.camp === cote);
      if (miens.length / cs.length < PORTRAIT.campsPart) continue;
      const camp = CAMPS[th]?.camps[cote - 1];
      const texteCamp = miens[0].texte;
      const emoji = camp && camp.texte === texteCamp ? `${camp.e} ` : "";
      l.push({
        cle: `camp:${th}`,
        texte: `${surLesVideos(th)}, tu dis ${miens.length === cs.length ? "toujours" : "presque toujours"} « ${emoji}${texteCamp} ».`,
        source: `↳ tes ${cs.length} camps sur ces vidéos, ${miens.length} fois ${emoji.trim() || `« ${texteCamp} »`}`,
        e: "rire",
        le: dernier(cs),
        objet: { sorte: "puce", texte: `${emoji}${texteCamp} ×${miens.length}` },
        partageable: true,
      });
    }
  }
  return l;
}

/** ✨ Les phrases du portrait, les plus récentes d'abord, sans les sujets tus, cinq au plus. */
export function phrasesDuPortrait(e: EntreesPortrait, maintenant = Date.now()): PhrasePortrait[] {
  const tus = new Set(e.tus);
  const l = [phraseTraversees(e, maintenant), ...phrasesRires(e, maintenant), phraseEpisode(e, maintenant), phraseDuels(e, maintenant), phraseGestes(e, maintenant), ...phrasesCamps(e)];
  return l
    .filter((x): x is PhrasePortrait => x !== null && !tus.has(x.cle))
    .sort((a, b) => b.le - a.le)
    .slice(0, PORTRAIT.parJour);
}

/** Un sujet du portrait (ce que « Ça ne me ressemble pas » envoie) : « traverse », « rire:Ab12cd34 », « camp:foot »… */
export const CLE_PORTRAIT = /^(traverse|rire|duels|(rire|episode|geste):[A-Za-z0-9_-]{4,16}|camp:[a-z]{2,16})$/;

/** Ce que le téléphone reçoit : mes phrases, mon prénom (pour la signature), mes têtes (pour changer de tête). */
export type PortraitVu = {
  phrases: PhrasePortrait[];
  prenom: string;
  /** sa figurine vivante (son corps sans tête, le cadre de sa tête, ses têtes) : sinon, elle saute sans changer de tête */
  vivante?: { corps: string; ratio: number; boite: [number, number, number, number]; tetes: Partial<Record<ExpressionVisage, string>> };
};
