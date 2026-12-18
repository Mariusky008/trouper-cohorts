/**
 * 🚶 « UNE BALADE » (lot AB2 ; `docs/univers/ange-demon.md`, lot AB ; maquette https://claude.ai/artifact/45hPi3HdkFF4hjTogpFuFh
 * validée le 17 décembre 2026). Un choix de ＋ Créer : on filme sa rue en marchant (caméra de derrière), et son ange, son
 * démon ou sa figurine marchent dedans. Avant de filmer, un duo ; pendant, un toucher sur l'image fait disparaître l'un dans
 * un « pouf » et l'autre débarque. Tout se voit en direct (les effets sont dessinés par le téléphone). FICHIER PARTAGÉ.
 */
export type Perso = "moi" | "ange" | "demon";
export type Duo = "ad" | "md" | "ma" | "m";
export type Allure = "marche" | "dos";

/** Les quatre duos, dans l'ordre de la maquette ; « Ange + démon » d'abord (celui qui raconte la meilleure histoire). */
export const DUOS: readonly { cle: Duo; persos: readonly Perso[]; nom: string; aria: string }[] = [
  { cle: "ad", persos: ["ange", "demon"], nom: "😇 + 😈", aria: "Mon Ange et mon Démon" },
  { cle: "md", persos: ["moi", "demon"], nom: "🙂 + 😈", aria: "Moi et mon démon" },
  { cle: "ma", persos: ["moi", "ange"], nom: "🙂 + 😇", aria: "Moi et mon ange" },
  { cle: "m", persos: ["moi"], nom: "🙂 seul", aria: "Moi seul" },
];

/** Les rushes de l'ange et du démon qui marchent (jeu « balade » de la fabrique, `ange-demon-fabrique-serveur.ts`). */
export const CLES_BALADE = ["ange-marche", "ange-dos", "demon-marche", "demon-dos"] as const;

/** Le rush d'un personnage : sa figurine reprend ses rushes « marche » et « dos » déjà tournés. */
export const planBalade = (p: Perso, a: Allure): string => (p === "moi" ? a : `${p}-${a}`);

/** Un duo est possible quand chacun de ses personnages a ses deux rushes. */
export const duoPossible = (d: Duo, faits: readonly string[]): boolean =>
  (DUOS.find((x) => x.cle === d)?.persos ?? []).every((p) => (["marche", "dos"] as const).every((a) => faits.includes(planBalade(p, a))));

/** Le temps du « pouf » quand l'autre débarque (ms). */
export const POUF_MS = 700;
/** Un toucher (et pas un glisser) : au plus tant de temps (ms) et de pixels. */
export const TOUCHER = { ms: 300, px: 14 } as const;

/** 💬 (lot AB3) Après la prise : celui qui débarque arrive bouche grande ouverte ce temps-là (ms), puis il marche. */
export const BOUCHE_MS = 1500;
/** 💬 (lot AB3) Une bulle : 60 signes au plus, six moments au plus, et elle reste ce temps-là (s) dans la vidéo. */
export const BULLES = { signes: 60, moments: 6, secondes: 4 } as const;
/** 💬 (lot AB3) Un moment de la balade : quand il débarque (secondes depuis le début), qui, et où sont sa bouche et sa tête. */
export type MomentBalade = { t: number; perso: Perso; x: number; bouche: number; tete: number };

/**
 * 💬 (lot AB3) Les répliques proposées, écrites d'avance (aucune IA, aucune dépense) : l'ange raisonnable avec humour, le
 * démon culotté et parfois dans le vrai, sa figurine qui dit tout haut ce qu'il pense. On en propose trois par moment ;
 * il peut en garder une, la réécrire, ou écrire la sienne. Ils ne parlent jamais tout seuls.
 */
export const REPLIQUES_BALADE: Record<Perso, readonly string[]> = {
  ange: [
    "Respire. T'es pas en retard à ce point.",
    "Profite deux secondes, ça brille ici.",
    "Regarde-moi cette lumière.",
    "Un sourire, ça coûte rien.",
    "On ralentit, on regarde autour.",
    "Et si tu prenais un truc à partager ?",
  ],
  demon: [
    "Allez, juste un. Personne saura.",
    "Fais demi-tour, retourne te coucher.",
    "T'es pas cap d'entrer.",
    "Il est garé n'importe comment, lui.",
    "On a marché assez, non ?",
    "Raccourci. Fais-moi confiance.",
  ],
  moi: ["Bon. Je rentre ou pas ?", "Ma rue, ce matin.", "Rien de spécial. Et pourtant.", "On fait un détour ?", "Qui me suit ?", "Je vous emmène."],
};
/** Les trois répliques proposées au i-ème moment de ce personnage (elles tournent d'un moment à l'autre). */
export const repliquesProposees = (perso: Perso, i: number): string[] => {
  const l = REPLIQUES_BALADE[perso];
  return [0, 1, 2].map((k) => l[(i * 3 + k) % l.length]);
};

export const PHRASES_BALADE = {
  titre: "🚶 Une balade",
  qui: "Qui marche dans ta rue ?",
  allure: { marche: "Vers moi", dos: "Devant, de dos" } as Record<Allure, string>,
  toucher: "Touche l'image : l'autre débarque",
  seul: "Toi seul : pas de bascule",
  bientot: "Ton Ange et ton Démon apprennent encore à marcher : en attendant, c'est toi qui te balades.",
  badge: { moi: "🙂 Toi", ange: "😇 Ton ange", demon: "😈 Ton démon" } as Record<Perso, string>,
  // (lot AB3) après la prise
  mots: "Leurs mots",
  motsSous: "Une bulle par moment : elle sort de sa bouche quand il débarque.",
  ecrire: "✏️ Ou écris la sienne",
  sans: "Sans bulle",
  poser: "✓ Poser les bulles",
  passer: "Publier sans bulles",
  pose: (s: number) => `Je pose les bulles dans ta vidéo… ${s} s`,
  rate: "Les bulles n'ont pas pu être posées sur ce téléphone : ta vidéo part sans elles.",
  gravees: "Les bulles sont dans ta vidéo : elles restent, même sur WhatsApp.",
} as const;
