/**
 * 😇😈 LE DOUBLE VERDICT (les bons plans, lot DV1 ; `docs/univers/bons-plans.md` § 5, maquette validée par le propriétaire
 * le 17 décembre 2026 : https://claude.ai/artifact/C3JZEMrfu8eurpimGu5B7E, écrans 9 et 12).
 *
 * On photographie un lieu, un plat, une vitrine : son ange et son démon, assis sur le bord de la photo, jouent une petite
 * scène de six répliques. Ils se répondent, se contredisent, l'un surprend l'autre ; puis la scène d'un proche passé au même
 * lieu arrive, et on tranche : « L'ange a raison », « Avec le démon », « Les deux ! ».
 *
 * « La fiabilité ne doit jamais tuer le spectacle » (le propriétaire, 17 décembre) : chaque réplique porte son étiquette
 * (👀 ce que je vois, ✓ ce que je sais, 💭 ce que j'en pense, — ce que je ne sais pas), et le modèle ne sait que ce qu'on lui
 * donne : jamais une note, un prix ou des calories inventés.
 *
 * Ce fichier ne dépend de rien : les règles communes au téléphone et au serveur (`double-verdict-serveur.ts`).
 */

/** Verdicts par personne et par jour (environ un dixième de centime chacun : un centime par jour au plus). */
export const VERDICTS_PAR_JOUR = 10;
/** Une scène : six répliques, l'ange commence, ils parlent chacun à leur tour. */
export const REPLIQUES = 6;
export const REPLIQUE_MAX = 130;

export const ETIQUETTES = {
  vois: { e: "👀", nom: "ce que je vois" },
  sais: { e: "✓", nom: "ce que je sais" },
  pense: { e: "💭", nom: "ce que j'en pense" },
  "sais-pas": { e: "—", nom: "ce que je ne sais pas" },
} as const;
export type Etiquette = keyof typeof ETIQUETTES;
export const etiquetteValide = (v: unknown): Etiquette => (typeof v === "string" && v in ETIQUETTES ? (v as Etiquette) : "pense");

export type Replique = { qui: "ange" | "demon"; texte: string; etiquette: Etiquette };

/** Ce qu'on tranche à la fin. */
export const CAMPS = ["ange", "demon", "deux"] as const;
export type Camp = (typeof CAMPS)[number];
export const campValide = (v: unknown): Camp | null => (CAMPS.includes(v as Camp) ? (v as Camp) : null);
/** `pastille(prenom)` sous la photo publiée ; sans prénom, c'est sa propre photo (« Tu… »). */
export const NOMS_CAMPS: Record<Camp, { choix: string; pastille: (prenom: string) => string }> = {
  ange: { choix: "😇 L'ange a raison", pastille: (p) => (p ? `😇 ${p} donne raison à l'ange` : "😇 Tu donnes raison à l'ange") },
  demon: { choix: "😈 Avec le démon", pastille: (p) => (p ? `😈 ${p} est avec le démon` : "😈 Tu es avec le démon") },
  deux: { choix: "🤤 Les deux !", pastille: (p) => (p ? `🤤 ${p} veut les deux` : "🤤 Tu veux les deux") },
};

/** Ce qu'un proche a dit de ce lieu (sa vraie scène), pour la consigne et pour la fin de la scène. */
export type AmiPasse = { prenom: string; texte: string; avis: "oui" | "bof" | "non" | null };

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const propre = (v: unknown) => {
  const t = s(v).replace(/\s+/g, " ").replace(/^["«»\s]+|["«»\s]+$/g, "");
  return t.length > REPLIQUE_MAX ? `${t.slice(0, REPLIQUE_MAX - 1).replace(/\s+\S*$/, "")}…` : t;
};

/** Ce qu'il ne faut jamais laisser passer : un chiffre qui ressemble à une note, un prix ou des calories (« 4,6/5 »,
 * « 12 € », « 900 calories », « 1 sur 4 »). Le modèle n'en a reçu aucun : s'il en écrit un, il l'a inventé. */
export const CHIFFRE_INVENTE = /\d+(?:[.,]\d+)?\s*(?:\/\s*(?:5|10|20)\b|€|euros?\b|\$|kcal|calories?\b|étoiles?\b|%)|\b\d+\s+(?:personnes?\s+)?sur\s+\d+\b/i;

/** La scène du modèle : six répliques, l'ange et le démon chacun leur tour, chacune avec son étiquette. `null` : refusée. */
export function lireScene(v: unknown, connus: string[] = []): Replique[] | null {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  const l = Array.isArray(o?.scene) ? o.scene : Array.isArray(v) ? v : null;
  if (!l) return null;
  const scene: Replique[] = [];
  for (const x of l.slice(0, REPLIQUES)) {
    const r = x && typeof x === "object" ? (x as Record<string, unknown>) : {};
    const qui = s(r.qui).toLowerCase().replace("é", "e") === "demon" ? "demon" : s(r.qui).toLowerCase() === "ange" ? "ange" : null;
    const texte = propre(r.texte);
    if (!qui || !texte) return null;
    // (un chiffre qui n'est dans aucune source donnée : la réplique est refusée, toute la scène avec)
    if (CHIFFRE_INVENTE.test(texte) && !connus.some((c) => c.includes(texte.match(CHIFFRE_INVENTE)![0]))) return null;
    let etiquette = etiquetteValide(r.etiquette);
    // (« je sais » sans aucune source donnée : ce n'est qu'une opinion)
    if (etiquette === "sais" && !connus.length) etiquette = "pense";
    scene.push({ qui, texte, etiquette });
  }
  if (scene.length < 4) return null;
  // (ils parlent chacun à leur tour : sinon ce n'est pas un dialogue)
  if (scene.some((r, k) => k > 0 && r.qui === scene[k - 1].qui)) return null;
  return scene;
}

/** La consigne : une scène, pas une fiche (écran 12 de la maquette). */
export function consigneVerdict(o: { prenom: string; lieu: string; amis: AmiPasse[]; mineur: boolean }): string {
  const qui = o.prenom || "la personne";
  const sources = [
    o.lieu ? `- Le lieu, d'après ${qui} : « ${o.lieu} ».` : "",
    ...o.amis.map((a) => `- ${a.prenom} y est allé${a.avis ? ` (${a.avis === "oui" ? "il y retournerait" : a.avis === "non" ? "il n'y retournerait pas" : "bof"})` : ""} et a dit : « ${a.texte} »`),
  ].filter(Boolean);
  return [
    `Écris une petite scène de ${REPLIQUES} répliques entre un petit ange et un petit démon assis au bord de la photo que ${qui} vient de prendre (un lieu, un plat, une vitrine, un produit…). ${qui} hésite et veut leur avis.`,
    "",
    "L'ange réfléchit, observe les détails, conseille, voit les bons côtés et les risques. Il peut être sérieux, mais aussi drôle. Jamais rabat-joie ni moralisateur.",
    "Le démon provoque, donne envie, dit tout haut ce qu'on pense tout bas, repère les tentations et joue avec les contradictions. Il peut avoir raison contre l'ange. Jamais méchant, jamais vulgaire, jamais blessant sur le corps, le poids, l'origine, l'âge.",
    "Ils se répondent vraiment : chaque réplique rebondit sur la précédente. Ils se contredisent, et l'un des deux surprend l'autre au moins une fois (change d'avis, lui donne raison, retourne son argument).",
    "Ne décris pas la photo : réagis-y, avec un détail précis qu'on y voit vraiment. Le but est de faire sourire, et d'aider à décider.",
    "",
    "Ce que tu sais (et rien d'autre) :",
    ...(sources.length ? sources : ["- Rien : seulement la photo."]),
    "Tu n'écris JAMAIS une note, une moyenne, un nombre d'avis, un prix, des calories, une proportion ou un horaire qui n'est pas dans ces sources. Si ça manque, un des deux le dit, avec humour (« je ne vois pas les prix, je ne vais pas en inventer »).",
    "Tu ne dénigres jamais un commerce (pas de « piège », d'« arnaque », de « nul ») : le démon tente, il n'accuse pas.",
    o.mineur
      ? "La personne a moins de 18 ans : jamais d'alcool, de tabac, de jeux d'argent, ni de pousser à dépenser ; un bar n'est pas une tentation."
      : "",
    "",
    `L'ange commence, puis ils parlent chacun à leur tour. Chaque réplique : une ou deux phrases courtes, ${REPLIQUE_MAX - 30} caractères au plus, en français parlé, en tutoyant ${qui}. Pas d'émoji, pas de hashtag, pas de guillemets.`,
    `N'accorde jamais un adjectif au genre de ${qui} : tourne la phrase autrement.`,
    "Chaque réplique a une étiquette : « vois » (ce qu'on voit sur la photo, au conditionnel : on dirait, ça a l'air), « sais » (seulement ce qui vient des sources ci-dessus), « pense » (l'avis, l'humour), « sais-pas » (ce qu'il ne sait pas et le dit).",
    'Réponds seulement en JSON : {"scene": [{"qui": "ange", "texte": "…", "etiquette": "vois"}, {"qui": "demon", "texte": "…", "etiquette": "pense"}, …]}',
  ]
    .filter((l) => l !== "")
    .join("\n");
}

export const PHRASES_VERDICT = {
  titre: "😇 Le Double Verdict 😈",
  aide: "Un lieu, un plat, une vitrine : deux regards, à toi de trancher.",
  choisir: "📷 Choisir une photo",
  prendre: "📸 Prendre une photo",
  lancer: "😇😈 Qu'en pensent-ils ?",
  regardent: "Ils regardent ta photo…",
  suite: "La suite ›",
  ami: (prenom: string) => `👯 ${prenom} entre dans la scène ›`,
  trancher: "À toi de trancher",
  publier: "Publier",
  refaire: "↻ Une autre photo",
  plusAujourdhui: "Ils ont assez débattu pour aujourd'hui. Reviens demain.",
  rate: "Ils n'ont rien trouvé à dire. Réessaie.",
  pasFaits: "Ton ange et ton démon ne sont pas encore faits.",
  amiPasse: (prenom: string) => `👯 ${prenom} · y est vraiment allé`,
} as const;
