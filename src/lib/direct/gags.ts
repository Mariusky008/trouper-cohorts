/**
 * 🎭 LES GAGS DE « ＋ CRÉER » (lot R8 — maquette validée le 7 décembre 2026, https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r8).
 *
 * Le propriétaire : « avoir plein de petites options en dehors des réactions qu'on a déjà, sur lesquelles on appuie pour
 * donner une expression à la figurine, plus de choses marrantes qu'on puisse faire dans cette vidéo avec la figurine ».
 *
 * Quarante gags en quatre rayons, derrière un seul bouton « 🎭 Gags » (pour ne pas remettre « trop de boutons », 3 décembre) :
 * on les touche pendant qu'on filme, on les cumule. Ils sont DESSINÉS sur la toile du studio (`gags-toile.ts`), donc
 * enregistrés avec la vidéo : les autres voient exactement ce qu'on a fait. Les sons sont des bruitages fabriqués sur le
 * téléphone (des notes, du bruit), JAMAIS une voix — la règle des voix de `CLAUDE.md`.
 *
 * Pur, partagé, essayé par `scripts/verifier-gags.mjs`.
 */

export type RayonGag = "gestes" | "effets" | "sons" | "accessoires";
export type Gag = { cle: string; e: string; nom: string; rayon: RayonGag; ms: number };

export const RAYONS_GAGS: readonly { cle: RayonGag; nom: string }[] = [
  { cle: "gestes", nom: "Gestes" },
  { cle: "effets", nom: "Effets" },
  { cle: "sons", nom: "Sons" },
  { cle: "accessoires", nom: "Accessoires" },
];

const g = (rayon: RayonGag, ms: number) => (cle: string, e: string, nom: string): Gag => ({ cle, e, nom, rayon, ms });
const geste = g("gestes", 2600);
const effet = g("effets", 2800);
const son = g("sons", 2000);
const objet = g("accessoires", 6000);

export const GAGS: readonly Gag[] = [
  geste("danse", "💃", "Danse"),
  geste("bravo", "👏", "Bravo"),
  geste("honte", "🤦", "La honte"),
  geste("bof", "🤷", "Bof"),
  geste("dodo", "😴", "Dodo"),
  geste("cachee", "🙈", "Cachée"),
  geste("saute", "🦘", "Saute"),
  geste("fond", "🫠", "Fond"),
  geste("salut", "🫡", "Salut"),
  geste("muscles", "💪", "Muscles"),
  effet("lunettes", "🕶️", "Lunettes"),
  effet("couronne", "👑", "Couronne"),
  effet("nuage", "🌧️", "Nuage"),
  effet("boum", "💥", "Boum"),
  effet("zoom", "🔍", "Zoom ciné"),
  effet("vieux", "📽️", "Vieux film"),
  effet("confettis", "🎉", "Confettis"),
  effet("coeurs", "❤️", "Cœurs"),
  effet("eclair", "⚡", "Éclair"),
  effet("flammes", "🔥", "Flammes"),
  son("badum", "🥁", "Ba-dum-tss"),
  son("criquets", "🦗", "Criquets"),
  son("fanfare", "📯", "Fanfare"),
  son("sirene", "🚨", "Sirène"),
  son("pouet", "💨", "Pouet"),
  son("klaxon", "📣", "Klaxon"),
  son("violon", "🎻", "Violon triste"),
  son("ding", "🔔", "Ding"),
  son("tada", "🥳", "Ta-da"),
  son("vent", "🌬️", "Vent"),
  objet("micro", "🎤", "Micro"),
  objet("cafe", "☕", "Café"),
  objet("popcorn", "🍿", "Pop-corn"),
  objet("casquette", "🧢", "Casquette"),
  objet("ballon", "🎈", "Ballon"),
  objet("selfie", "📱", "Selfie"),
  objet("rose", "🌹", "Rose"),
  objet("pizza", "🍕", "Pizza"),
  objet("guitare", "🎸", "Guitare"),
  objet("papier", "🧻", "Papier"),
];

export const gagDe = (cle: unknown): Gag | undefined => GAGS.find((x) => x.cle === cle);
export const gagsDuRayon = (r: RayonGag): Gag[] => GAGS.filter((x) => x.rayon === r);

/** Un gag joué : lequel, et quand il a commencé (en ms, l'horloge du studio). */
export type GagJoue = { cle: string; debut: number };

/** Les gags qui jouent à cet instant (un même gag touché deux fois : le dernier seulement), et où chacun en est (0 à 1). */
export function gagsEnCours(l: readonly GagJoue[], maintenant: number): { gag: Gag; k: number; debut: number }[] {
  const vus = new Map<string, { gag: Gag; k: number; debut: number }>();
  for (const x of l) {
    const gag = gagDe(x.cle);
    if (!gag) continue;
    const k = (maintenant - x.debut) / gag.ms;
    if (k < 0 || k >= 1) continue;
    vus.set(gag.cle, { gag, k, debut: x.debut });
  }
  return [...vus.values()];
}

/** Toucher un gag : il s'ajoute (les finis sont oubliés, 24 au plus en mémoire). */
export function toucherGag(l: readonly GagJoue[], cle: string, maintenant: number): GagJoue[] {
  if (!gagDe(cle)) return [...l];
  const vivants = l.filter((x) => {
    const gag = gagDe(x.cle);
    return gag && maintenant - x.debut < gag.ms;
  });
  return [...vivants, { cle, debut: maintenant }].slice(-24);
}

/** Les gags d'une vidéo, en mots, pour sa carte (« 🕶️ 🌧️ 💥 ») : chacun une fois, dans l'ordre, 6 au plus. */
export function resumeDesGags(cles: readonly string[]): string {
  return [...new Set(cles)]
    .map((c) => gagDe(c)?.e)
    .filter(Boolean)
    .slice(0, 6)
    .join(" ");
}

/**
 * 😂 (8 décembre 2026, le propriétaire : « j'ai choisi un geste, et c'est très mal intégré, ça fait fake : on m'a plaqué un
 * emoticon sur le visage au lieu d'avoir ma réaction que j'ai déjà dans mes salons, très visuelle et très belle »)
 * CE QU'UN GESTE FAIT À SA TÊTE : une de ses vraies têtes (celles des salons), la couleur de l'aura qui s'allume derrière
 * elle, et ce qui jaillit autour d'elle — jamais rien posé sur son visage. `tete` : une des cinq têtes que la caméra et les
 * salons connaissent (rire, sourire, surprise, bof, grimace).
 */
export type TeteDuGeste = "rire" | "sourire" | "surprise" | "bof" | "grimace";
export const GESTES_EN_TETE: Readonly<Record<string, { tete: TeteDuGeste; couleur: string; parts: readonly string[]; sens: "eventail" | "monte" | "tombe" }>> = {
  danse: { tete: "rire", couleur: "#FF8A00", parts: ["🎶", "🎵", "✨"], sens: "monte" },
  bravo: { tete: "sourire", couleur: "#FFD84A", parts: ["👏", "⭐", "✨"], sens: "eventail" },
  honte: { tete: "grimace", couleur: "#A78BFF", parts: ["💧", "💦"], sens: "tombe" },
  bof: { tete: "bof", couleur: "#9AA0B4", parts: [], sens: "eventail" },
  dodo: { tete: "bof", couleur: "#7AA2FF", parts: [], sens: "monte" },
  cachee: { tete: "surprise", couleur: "#A78BFF", parts: ["❗", "❓"], sens: "eventail" },
  saute: { tete: "rire", couleur: "#5be3a0", parts: ["✨", "⭐"], sens: "eventail" },
  fond: { tete: "grimace", couleur: "#4C8DFF", parts: ["💧"], sens: "tombe" },
  salut: { tete: "sourire", couleur: "#FFC23D", parts: ["✨"], sens: "monte" },
  muscles: { tete: "grimace", couleur: "#FF3B2F", parts: ["💥", "🔥"], sens: "eventail" },
};
export const gesteEnTete = (cle: unknown) => (typeof cle === "string" ? GESTES_EN_TETE[cle] : undefined);
/** La tête d'un commentaire : celle de son premier geste (ses gags dans l'ordre), sinon aucune. */
export const teteDesGags = (cles: readonly string[]): TeteDuGeste | null => cles.map((c) => gesteEnTete(c)?.tete).find(Boolean) ?? null;
