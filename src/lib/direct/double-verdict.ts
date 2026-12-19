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

// ─── 🤔 (lot DV2) « VOUS FERIEZ QUOI ? » : demander à ses proches (maquette, écrans 13, 14 et 10) ───

/** On peut répondre pendant 24 h ; après, la question se ferme d'elle-même. */
export const QUESTION_HEURES = 24;
/** Proches à qui demander, au plus. */
export const DEMANDES_MAX = 10;
export const QUESTION_DEFAUT = "J'hésite entre l'ange et le démon. Vous feriez quoi ?";

/** Les phrases toutes faites de chaque camp, pour trancher d'un toucher (sinon on écrit la sienne : jamais l'IA à sa place). */
export const PHRASES_TOUTES_FAITES: Record<Camp, readonly string[]> = {
  ange: ["Écoute ton ange, pour une fois.", "Sois sage, tu me remercieras demain.", "L'ange a raison, et tu le sais."],
  demon: ["Le démon. Tout de suite.", "On ne vit qu'une fois !", "Fais-toi plaisir, je ne dirai rien."],
  deux: ["Pourquoi choisir ? Les deux.", "Un peu de chaque, tout le monde est content.", "Les deux, et on partage."],
};

/** (lot DV2) La question, vue de l'auteur et des proches à qui elle est posée (jamais des autres). */
export type QuestionVue = {
  texte: string;
  /** on peut encore répondre (24 h, et tant que l'auteur n'a pas tranché) */
  ouverte: boolean;
  /** c'est à moi qu'elle est posée */
  pourMoi: boolean;
  /** j'y ai déjà répondu */
  aRepondu: boolean;
  /** (vu de l'auteur) les prénoms de ceux qui n'ont pas encore répondu */
  attendus: string[];
  /** 💬 (lot DV2b, vu de l'auteur) ceux qui ont répondu par le lien WhatsApp, sans compte : leur prénom et leur camp */
  whatsapp?: { prenom: string; camp: Camp }[];
  /** (lot DV2b, vu de l'auteur) le lien WhatsApp peut partir (18 ans et plus) */
  partageable?: boolean;
};

/** « comme Sami et Inès » : ceux qui avaient choisi le même camp que l'auteur. */
export function comme(prenoms: string[]): string {
  const l = prenoms.filter(Boolean);
  if (!l.length) return "";
  return ` comme ${l.length === 1 ? l[0] : `${l.slice(0, -1).join(", ")} et ${l.at(-1)}`}`;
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
  pasFaits: "Ton Ange et ton Démon ne sont pas encore faits.",
  amiPasse: (prenom: string) => `👯 ${prenom} · y est vraiment allé`,
  // (lot DV2)
  demander: "🤔 Vous feriez quoi ?",
  demanderAide: "Tu hésites encore ? Demande à tes proches : chacun tranche et vient s'asseoir sur ta photo.",
  taQuestion: "Ta question (tu peux la changer)",
  aQui: "À qui ? (tes proches seulement)",
  personne: "Ajoute d'abord des proches pour leur demander.",
  envoyer: (n: number, prenom: string) => (n === 0 ? "📨 Choisis à qui demander" : n === 1 ? `📨 Demander à ${prenom}` : `📨 Demander à ${n} proches`),
  envoyerAide: "Ils reçoivent une seule notification. Seuls ceux que tu choisis voient ta question.",
  ceQuIlsFeraient: "Ce qu'ils feraient",
  pasEncore: (prenoms: string[]) => `Pas encore répondu : ${prenoms.join(", ")}`,
  aToi: "À toi de trancher",
  ferme: "La question est fermée.",
  jeTranche: "🤔 Je tranche",
  tonChoix: "Ton choix",
  toutesFaites: "Ou une phrase toute faite :",
  notifTitre: (prenom: string) => `🤔 ${prenom} hésite. Tu ferais quoi ?`,
  notifReponse: (prenom: string) => `🤔 ${prenom} a tranché sur ta photo`,
  notifTranche: (prenom: string, camp: Camp) => `${NOMS_CAMPS[camp].pastille(prenom)}`,
} as const;

// ─── 💬 (lot DV2b) « VOUS FERIEZ QUOI ? » DEPUIS WHATSAPP, SANS COMPTE (maquette, écran 15) ───

/** L'identifiant du lien (`/vous-feriez-quoi/<id>`) : w + 11 lettres ou chiffres, impossible à deviner. */
export const ID_QUESTION_WA = /^w[0-9a-z]{11}$/;
/** Réponses sans compte gardées par question, au plus (contre le remplissage). */
export const REPONSES_WA_MAX = 60;
/** Un prénom, au plus. */
export const PRENOM_WA_MAX = 24;

/** Ce que voit celui qui ouvre le lien, sans compte. */
export type QuestionWaVue = {
  id: string;
  /** le prénom de l'auteur */
  prenom: string;
  question: string;
  /** la photo, à notre adresse signée */
  photo: string;
  /** les deux répliques de son ange et de son démon (vides si la photo n'en a pas) */
  ange: string;
  demon: string;
  ouverte: boolean;
  /** l'auteur a tranché */
  verdict: Camp | null;
  /** mon camp, si j'ai déjà répondu de ce téléphone */
  monCamp: Camp | null;
};

export const PHRASES_WA = {
  bouton: "💬 Demander aussi sur WhatsApp",
  boutonAide: "Tes amis répondent d'un toucher, sans compte. Tu vois leur prénom dans leur camp.",
  message: (question: string) => `🤔 ${question} Réponds d'un toucher 👉`,
  titre: (prenom: string) => (prenom ? `🤔 ${prenom} hésite. Tu ferais quoi ?` : "🤔 Tu ferais quoi ?"),
  description: "Son Ange et son Démon ont donné leur avis. À toi de trancher, d'un toucher.",
  tonPrenom: "Ton prénom",
  prenomAide: (prenom: string) => (prenom ? `${prenom} verra ton prénom. Pas de compte, pas d'appli.` : "Pas de compte, pas d'appli."),
  merci: (camp: Camp) => `Merci ! ${NOMS_CAMPS[camp].pastille("")}`,
  aTranche: (prenom: string, camp: Camp) => NOMS_CAMPS[camp].pastille(prenom),
  ferme: "La question est fermée.",
  introuvable: "Ce lien n'existe pas, ou plus.",
  envie: "Et si ton Ange et ton Démon donnaient leur avis sur tes photos ?",
  creer: "📸 Crée ton Mini-moi",
  creerAide: "Un selfie, et il est prêt. Gratuit.",
  surWhatsApp: "💬 par WhatsApp",
} as const;
