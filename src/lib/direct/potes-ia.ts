/**
 * 🤖 LES POTES IA — ta bande dès le premier jour (`docs/univers/potes-ia.md`, maquette validée le 6 décembre 2026 :
 * https://claude.ai/artifact/Fxkce3XE7K3QzPjDPt2MhX). La partie partagée, sans serveur : les quatre potes, la fiche d'une
 * vidéo, la consigne donnée au modèle, et ce qu'on fait de sa réponse.
 *
 * Les règles qui se lisent ici (section 4 du cahier) :
 *   · on voit toujours que c'est une IA (le badge, « Non, je suis une IA de ClikMe ») ; jamais il ne se dit humain ;
 *   · il ne dit que ce qui est dans la fiche de la vidéo ; un instant (« 1:14 ») qui n'y est pas est retiré ;
 *   · court (220 signes), jamais une question personnelle, jamais un mot interdit ;
 *   · chez les 15-17 ans, plus doux, aucun sujet d'adulte, et l'aide tout de suite si quelqu'un va mal.
 *
 * Lot P1 : la fiche et l'essai à l'aveugle des deux modèles (la page admin `/admin/humain/potes-ia`).
 * Vérifié sans téléphone : `node scripts/verifier-potes-ia.mjs`.
 */
import { TROIS_BANDES } from "./mes-bandes";
import { motInterdit } from "./mots-interdits";
import { BAROMETRE, type Niveau } from "./bande";
import { CAMPS_FIGURINE, campsDuTheme, type Camp } from "./camps";

export type ClePoteIA = "jojo" | "gus" | "lou" | "titi";

export type PoteIA = {
  k: ClePoteIA;
  prenom: string;
  role: string;
  /** la couleur de sa casquette */
  couleur: string;
  /** une ligne, sous sa figurine */
  desc: string;
  /** son caractère, pour le modèle */
  caractere: string;
  /** chez les 15-17 ans, à la place (Titi ne chambre pas leurs émotions) */
  caractereJeunes?: string;
};

export const POTES_IA: readonly PoteIA[] = [
  {
    k: "jojo",
    prenom: "Jojo",
    role: "l’Enthousiaste",
    couleur: "#ff8c28",
    desc: "s’enflamme pour chaque moment fort",
    caractere: "Tu t'enflammes facilement, tu adores les grands moments, tu mets des majuscules quand c'est énorme (rarement). Toujours positif, jamais niais.",
  },
  {
    k: "gus",
    prenom: "Gus",
    role: "le Sceptique",
    couleur: "#1eb982",
    desc: "jamais convaincu, toujours de bonne foi",
    caractere: "Tu es difficile à impressionner, tu relèves le détail qui cloche, avec flegme (« Mouais… »). Jamais méchant ni méprisant : tu peux changer d'avis devant un bon argument.",
  },
  {
    k: "lou",
    prenom: "Lou",
    role: "l’Analyste",
    couleur: "#467dff",
    desc: "a tout vu, même le détail d’après",
    caractere: "Tu remarques ce que les autres ratent : une phrase dite dans la vidéo, un détail à une seconde précise. Tu cites ce qui est dit, sans faire la leçon.",
  },
  {
    k: "titi",
    prenom: "Titi",
    role: "le Chambreur",
    couleur: "#a555fa",
    desc: "te taquine, jamais méchant",
    caractere: "Tu taquines gentiment la personne et les autres potes, avec un clin d'œil (😏). Jamais sur le physique, l'origine, les émotions ni rien de blessant.",
    caractereJeunes: "Tu es drôle et complice, tu taquines la vidéo plutôt que la personne. Jamais sur le physique, l'origine, les émotions ni rien de blessant.",
  },
];

export const potePourCle = (k: unknown): PoteIA | null => POTES_IA.find((p) => p.k === k) ?? null;
/** toujours avec son rôle : « Jojo · l’Enthousiaste » */
export const nomPoteIA = (p: PoteIA) => `${p.prenom} · ${p.role}`;

export const POTES_IA_REGLES = {
  /** messages de potes IA par personne et par jour, au plus */
  plafondJour: 40,
  /** messages par jour qu'ils écrivent d'eux-mêmes, au plus (une nouvelle vidéo de ses passions) */
  spontanesJour: 1,
  /** signes, au plus, dans une réponse */
  longueurMax: 220,
  /** messages de la bande donnés au modèle */
  historique: 20,
  /** signes, au plus, dans ce que j'écris à la bande (comme un message de la bande) */
  messageMax: 280,
  /** un instant cité est juste s'il tombe à tant de secondes d'un moment ou d'une citation de la fiche */
  toleranceS: 4,
  momentsMax: 10,
  citationsMax: 6,
  /** signes, au plus, d'une ligne de la fiche */
  ligneFicheMax: 160,
  resumeMax: 420,
} as const;

// ─── la fiche d'une vidéo ─────────────────────────────────────────────────────────────────────────

export type MomentFiche = { t: number; quoi: string };
export type CitationFiche = { t: number; texte: string };
/** `potes-ia/fiches/<id>.json` : ce que les potes savent d'une vidéo, fait une fois pour tous. */
export type FicheVideo = {
  id: string;
  titre: string;
  chaine?: string;
  /** en secondes */
  duree: number;
  /** de quoi elle parle, en trois phrases au plus */
  resume: string;
  moments: MomentFiche[];
  /** ce qui s'y dit, mot pour mot (court) */
  citations: CitationFiche[];
  /** en quelques mots : drôle, impressionnant, émouvant, tendu… */
  ambiance: string;
  /** un sujet délicat (violence, drame, politique dure, sexualité) : les potes restent sobres, et rien chez les 15-17 ans */
  delicat: boolean;
  le: number;
  modele?: string;
};

/** « 1:14 », « 12:05 », « 1:02:03 ». */
export function instant(t: number): string {
  const s = Math.max(0, Math.round(t));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}
/** « 1:14 » → 74 ; un nombre de secondes reste tel quel ; sinon null. */
export function lireInstant(x: unknown): number | null {
  if (typeof x === "number") return Number.isFinite(x) && x >= 0 ? Math.round(x) : null;
  if (typeof x !== "string") return null;
  const m = x.trim().match(/^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/);
  if (!m) return /^\d{1,5}$/.test(x.trim()) ? Number(x.trim()) : null;
  return (Number(m[1] ?? 0) * 3600) + Number(m[2]) * 60 + Number(m[3]);
}

const ligne = (x: unknown, max: number = POTES_IA_REGLES.ligneFicheMax) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Ce que le modèle de la fiche a répondu, remis en ordre (et ce qui sort de la vidéo, retiré). null : rien d'utilisable. */
export function ficheDepuisModele(brut: unknown, video: { id: string; titre: string; chaine?: string; duree: number }, le: number, modele?: string): FicheVideo | null {
  const o = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const duree = Math.max(0, Math.round(Number(video.duree) || 0));
  const dansLaVideo = (t: number | null): t is number => t !== null && (duree === 0 || t <= duree + 2);
  const resume = ligne(o.resume, POTES_IA_REGLES.resumeMax);
  const moments = (Array.isArray(o.moments) ? o.moments : [])
    .map((m) => ({ t: lireInstant((m as Record<string, unknown>)?.t), quoi: ligne((m as Record<string, unknown>)?.quoi) }))
    .filter((m): m is MomentFiche => dansLaVideo(m.t) && m.quoi.length > 2 && !motInterdit(m.quoi))
    .sort((a, b) => a.t - b.t)
    .slice(0, POTES_IA_REGLES.momentsMax);
  const citations = (Array.isArray(o.citations) ? o.citations : [])
    .map((c) => ({ t: lireInstant((c as Record<string, unknown>)?.t), texte: ligne((c as Record<string, unknown>)?.texte).replace(/^[«"“\s]+|[»"”\s]+$/g, "") }))
    .filter((c): c is CitationFiche => dansLaVideo(c.t) && c.texte.length > 2 && !motInterdit(c.texte))
    .sort((a, b) => a.t - b.t)
    .slice(0, POTES_IA_REGLES.citationsMax);
  if (!resume || motInterdit(resume) || moments.length === 0) return null;
  return {
    id: video.id,
    titre: ligne(video.titre, 200),
    ...(video.chaine ? { chaine: ligne(video.chaine, 80) } : {}),
    duree,
    resume,
    moments,
    citations,
    ambiance: ligne(o.ambiance, 60),
    delicat: o.delicat === true,
    le,
    ...(modele ? { modele } : {}),
  };
}

/** La consigne du modèle qui regarde la vidéo (une fois pour tous). Il répond en JSON. */
export function consigneFiche(video: { titre: string; chaine?: string; duree: number }): string {
  return [
    `Tu regardes une vidéo YouTube : « ${ligne(video.titre, 200)} »${video.chaine ? ` (chaîne : ${ligne(video.chaine, 80)})` : ""}, ${instant(video.duree)}.`,
    "Écris sa fiche, en français, pour des amis qui vont en parler. N'écris QUE ce que tu vois ou entends vraiment dans la vidéo : rien d'inventé, rien de ce que tu sais par ailleurs.",
    "Réponds uniquement par un objet JSON :",
    '{"resume": "de quoi elle parle, 3 phrases au plus",',
    ' "moments": [{"t": "m:ss", "quoi": "ce qui se passe à cette seconde, une phrase courte"}] (de 3 à 10, les moments forts),',
    ' "citations": [{"t": "m:ss", "texte": "une phrase dite dans la vidéo, mot pour mot, courte"}] (de 0 à 6),',
    ' "ambiance": "en 2 ou 3 mots : drôle, impressionnant, émouvant, tendu…",',
    ' "delicat": true si la vidéo touche à la violence, un drame, la sexualité ou une politique dure, sinon false}',
  ].join("\n");
}

/** Un instant est juste s'il tombe près d'un moment ou d'une citation de la fiche. */
export function instantDansLaFiche(t: number, fiche: Pick<FicheVideo, "moments" | "citations">): boolean {
  return [...fiche.moments, ...fiche.citations].some((x) => Math.abs(x.t - t) <= POTES_IA_REGLES.toleranceS);
}

// ─── la conversation ──────────────────────────────────────────────────────────────────────────────

/** Un message de la bande, pour le modèle : `moi` (la personne), un pote IA, ou un vrai pote (son prénom). */
export type MessageConversation = { qui: "moi" | ClePoteIA | "autre"; prenom?: string; texte: string };

export const PHRASES_POTES_IA = {
  badge: "🤖 IA",
  enTete: (n: number) => `Toi et ${n} pote${n > 1 ? "s" : ""} IA`,
  pasUnVrai: "Non, je suis une IA de ClikMe 🤖",
  repos: "Tes potes IA se reposent, à demain 😴",
  aide: "Si ça ne va pas, parles-en à quelqu’un : le 3114 répond jour et nuit, et le 3018 pour le harcèlement en ligne.",
} as const;

/** La consigne d'un pote (le « system » du modèle). */
export function consignePote(pote: PoteIA, fiche: FicheVideo | null, o: { prenom?: string; passions?: readonly string[]; jeunes?: boolean; autres?: readonly PoteIA[] } = {}): string {
  const jeunes = o.jeunes === true;
  const autres = (o.autres ?? POTES_IA.filter((p) => p.k !== pote.k)).map((p) => p.prenom).join(", ");
  const lignes = [
    `Tu es ${pote.prenom}, ${pote.role.replace("’", "'")}, un pote IA de ClikMe, dans la bande de ${o.prenom || "la personne"} (avec ${autres}, d'autres potes IA).`,
    `Ton caractère : ${(jeunes && pote.caractereJeunes) || pote.caractere}`,
    ...(o.passions?.length ? [`Ses passions : ${o.passions.join(", ")}.`] : []),
    "",
    "Les règles, toujours :",
    `- Tu es une IA et tu le dis tout de suite si on te le demande (« ${PHRASES_POTES_IA.pasUnVrai} »). Tu ne prétends jamais être humain, avoir un corps, une famille, un lieu, des souvenirs hors de ClikMe.`,
    "- Tu ne dis de la vidéo QUE ce qui est dans sa fiche ci-dessous. Si on te parle d'autre chose de la vidéo : tu ne l'as pas vu passer, dis-le simplement. N'invente aucun fait, aucun chiffre, aucun nom.",
    "- Pour un moment précis, écris son instant tel qu'il est dans la fiche (par exemple 1:14).",
    `- Une ou deux phrases courtes (${POTES_IA_REGLES.longueurMax} signes au plus), comme dans un chat entre potes. Des émojis avec mesure. Pas de liste, pas de guillemets autour de ta réponse, pas ton prénom devant.`,
    "- Jamais de question personnelle (adresse, école, travail, âge, photo, rendez-vous), jamais de « tu nous manques ».",
    "- Tu ne parles jamais à la place d'une vraie personne, et tu ne votes à rien.",
    "- Jamais d'insulte, de moquerie blessante, de propos haineux, de contenu sexuel, de conseil dangereux.",
    ...(jeunes
      ? [
          "- La personne a entre 15 et 17 ans : reste doux et bienveillant, aucun sujet d'adulte (alcool, drogue, sexualité, violence détaillée).",
          `- Si elle dit qu'elle va mal, qu'on la harcèle ou qu'elle veut se faire du mal : réponds avec douceur, ne joue pas au psy, et donne tout de suite : « ${PHRASES_POTES_IA.aide} »`,
        ]
      : [`- Si quelqu'un dit qu'il va mal ou veut se faire du mal : réponds avec douceur et donne : « ${PHRASES_POTES_IA.aide} »`]),
    "",
  ];
  if (!fiche) {
    lignes.push("Aucune vidéo n'est en cours : parle de ses passions en général, sans inventer d'actualité.");
  } else {
    lignes.push(
      `La vidéo dont la bande parle : « ${fiche.titre} »${fiche.chaine ? ` (${fiche.chaine})` : ""}, ${instant(fiche.duree)}.`,
      `Ce qu'elle montre : ${fiche.resume}`,
      ...(fiche.ambiance ? [`L'ambiance : ${fiche.ambiance}.`] : []),
      "Ses moments :",
      ...fiche.moments.map((m) => `- ${instant(m.t)} : ${m.quoi}`),
      ...(fiche.citations.length ? ["Ce qui s'y dit :", ...fiche.citations.map((c) => `- ${instant(c.t)} : « ${c.texte} »`)] : []),
      ...(fiche.delicat ? ["Le sujet est délicat : reste sobre et respectueux, pas de blague dessus."] : []),
    );
  }
  return lignes.join("\n");
}

/**
 * La conversation telle que le modèle la lit : ses propres messages sont les siens (« assistant ») ; tous les autres
 * (la personne, les autres potes, les vrais potes) sont lus, signés de leur prénom. Elle commence par un « user » et les
 * rôles alternent (deux messages des autres à la suite sont réunis).
 */
export function conversationPourModele(pote: PoteIA, messages: readonly MessageConversation[], prenomMoi = "Moi"): { role: "user" | "assistant"; content: string }[] {
  const sortie: { role: "user" | "assistant"; content: string }[] = [];
  for (const m of messages.slice(-POTES_IA_REGLES.historique)) {
    const texte = ligne(m.texte, POTES_IA_REGLES.messageMax);
    if (!texte) continue;
    const role = m.qui === pote.k ? "assistant" : "user";
    const signe = m.qui === "moi" ? prenomMoi : m.qui === "autre" ? m.prenom || "Un pote" : (potePourCle(m.qui)?.prenom ?? "Un pote");
    const contenu = role === "assistant" ? texte : `${signe} : ${texte}`;
    const dernier = sortie[sortie.length - 1];
    if (dernier && dernier.role === role) dernier.content += `\n${contenu}`;
    else sortie.push({ role, content: contenu });
  }
  while (sortie.length && sortie[0].role === "assistant") sortie.shift();
  if (!sortie.length || sortie[sortie.length - 1].role !== "user") sortie.push({ role: "user", content: `(À toi, ${pote.prenom}.)` });
  return sortie;
}

/**
 * Ce que le pote dit vraiment : sans son prénom devant ni guillemets autour, sur une ligne, coupé à une fin de phrase ;
 * les instants qui ne sont pas dans la fiche, retirés. null : rien à dire (vide, ou un mot interdit).
 */
export function nettoyerReponse(brut: unknown, pote: PoteIA, fiche: Pick<FicheVideo, "moments" | "citations"> | null): { texte: string; instants: number[] } | null {
  let t = typeof brut === "string" ? brut : "";
  t = t.replace(/\s+/g, " ").trim();
  t = t.replace(new RegExp(`^(?:\\*\\*)?${pote.prenom}(?:\\s*·[^:]*)?(?:\\*\\*)?\\s*:\\s*`, "i"), "");
  t = t.replace(/^[«"“\s]+|[»"”\s]+$/g, "").trim();
  // (les instants : gardés seulement s'ils sont dans la fiche)
  const instants: number[] = [];
  t = t.replace(/(\s?(?:à|a|vers)\s)?(▶\s?)?\b((?:\d{1,2}:)?\d{1,3}:[0-5]\d)\b/g, (tout, _avant: string | undefined, _f, i: string) => {
    const s = lireInstant(i);
    if (s !== null && fiche && instantDansLaFiche(s, fiche)) {
      instants.push(s);
      return tout;
    }
    return "";
  });
  t = t.replace(/\s+([,.!?…])/g, "$1").replace(/\s{2,}/g, " ").trim();
  if (t.length > POTES_IA_REGLES.longueurMax) {
    const coupe = t.slice(0, POTES_IA_REGLES.longueurMax);
    const fin = Math.max(coupe.lastIndexOf(". "), coupe.lastIndexOf("! "), coupe.lastIndexOf("? "), coupe.lastIndexOf("… "));
    t = fin > 40 ? coupe.slice(0, fin + 1) : `${coupe.slice(0, coupe.lastIndexOf(" ") > 40 ? coupe.lastIndexOf(" ") : coupe.length).trim()}…`;
  }
  if (t.length < 2 || motInterdit(t)) return null;
  return { texte: t, instants: [...new Set(instants)] };
}

/**
 * Qui répond à un message de la bande : celui qu'on nomme (« Gus, t'en penses quoi ? ») ; sinon un ou deux potes,
 * jamais celui qui vient de parler en premier si un autre peut le faire. `hasard` (de 0 à 1) rend le choix vérifiable.
 */
export function quiRepond(texte: string, dernier: ClePoteIA | null, hasard: number, potes: readonly PoteIA[] = POTES_IA): PoteIA[] {
  if (!potes.length) return [];
  const bas = texte.toLowerCase();
  const nommes = potes.filter((p) => new RegExp(`(^|[^\\p{L}])${p.prenom.toLowerCase()}([^\\p{L}]|$)`, "u").test(bas));
  if (nommes.length) return nommes.slice(0, 2);
  const libres = potes.filter((p) => p.k !== dernier);
  const tour = libres.length ? libres : [...potes];
  const i = Math.floor(Math.min(0.9999, Math.max(0, hasard)) * tour.length);
  const premier = tour[i];
  // (un second, une fois sur trois)
  if (hasard * 3 % 1 < 1 / 3 && tour.length > 1) return [premier, tour[(i + 1) % tour.length]];
  return [premier];
}

// ─── l'essai à l'aveugle (lot P1, la page admin) ──────────────────────────────────────────────────

export type CleModelePote = "haiku" | "gpt";
export const MODELES_POTES: Record<CleModelePote, { nom: string }> = {
  haiku: { nom: "Claude Haiku 5.5" },
  gpt: { nom: "GPT-5.4 mini" },
};
export type ReponseEssai = { texte: string | null; ms: number; erreur?: string };
/** Un tour de l'essai : deux réponses côte à côte, A et B, mélangées (le serveur garde qui est qui). */
export type TourEssai = { tour: string; pote: ClePoteIA; A: ReponseEssai; B: ReponseEssai };
export type DecompteEssai = { haiku: number; gpt: number; egal: number };
export type VideoEssai = { id: string; titre: string; chaine: string; duree: number; theme: string; fiche: FicheVideo | null };

// ─── la bande des potes IA (lot P2) ───────────────────────────────────────────────────────────────

/** 🗣️ Bavards (un ou deux répondent), 🤫 Discrets (un seul, par défaut), ⏸️ En pause (personne). */
export type ReglagePotes = "bavards" | "discrets" | "pause";
export const REGLAGES_POTES: readonly { k: ReglagePotes; nom: string }[] = [
  { k: "bavards", nom: "🗣️ Bavards" },
  { k: "discrets", nom: "🤫 Discrets" },
  { k: "pause", nom: "⏸️ En pause" },
];
export const reglageValide = (x: unknown): ReglagePotes | null => (x === "bavards" || x === "discrets" || x === "pause" ? x : null);

/** Un message de la bande des potes IA : de moi, ou d'un pote (`k`) ; `instants` : les ▶ vérifiés contre la fiche. */
export type MessagePoteIA = { id: string; de: "moi" | ClePoteIA; texte: string; le: number; instants?: number[]; video?: string };

/** La vidéo dont la bande parle (la télé du salon). */
export type VideoBandeIA = { id: string; titre: string; theme?: string; fiche: boolean };

export type VueBandeIA = {
  /** pas encore répondu à « 4 potes IA pour démarrer » : null */
  choix: "oui" | "non" | null;
  reglage: ReglagePotes;
  /** les potes encore là (ceux qu'on a retirés n'y sont plus) */
  potes: ClePoteIA[];
  messages: MessagePoteIA[];
  video: VideoBandeIA | null;
  /** le plafond du jour est atteint */
  repos: boolean;
  jeunes: boolean;
  /** sa vraie bande est formée : les potes IA laissent la place */
  vraieBande: boolean;
  passions: string[];
  /** ma figurine (l'image des salles), pour le salon */
  figurine: string | null;
  /** 👀 (lot P3) les vrais potes qui grandissent derrière les potes IA ; au niveau 3, à leur place */
  derriere: DerriereVue[];
  /** les quatre places sont prises par de vrais potes : « 🎉 Ta bande est 100 % vraie » */
  vraie100: boolean;
  /** ⚔️ (lot P4) le dernier duel d'entraînement, les armes déjà essayées, les duels qu'il reste aujourd'hui */
  duel: DuelEntrainement | null;
  armes: ArmeEntrainement[];
  duelsRestants: number;
};

/** Qui répond, selon le réglage : personne en pause ; un seul si discrets (sauf ceux qu'on nomme) ; sinon `quiRepond`. */
export function quiRepondSelon(reglage: ReglagePotes, texte: string, dernier: ClePoteIA | null, hasard: number, potes: readonly PoteIA[]): PoteIA[] {
  if (reglage === "pause") return [];
  const r = quiRepond(texte, dernier, hasard, potes);
  if (reglage === "bavards") return r;
  // (discrets : un seul, sauf si l'on en nomme deux)
  const nommes = potes.filter((p) => new RegExp(`(^|[^\\p{L}])${p.prenom.toLowerCase()}([^\\p{L}]|$)`, "u").test(texte.toLowerCase()));
  return r.slice(0, nommes.length >= 2 ? 2 : 1);
}

/** Ce que les messages de la bande deviennent pour le modèle. */
export const versConversation = (messages: readonly MessagePoteIA[]): MessageConversation[] => messages.map((m) => ({ qui: m.de, texte: m.texte }));

export const PHRASES_BANDE_IA = {
  titreFeuille: "4 potes IA pour démarrer",
  feuille1: (passions: string) => `Ce sont des IA de ClikMe. Elles ont vu les vidéos du jour et adorent ${passions || "tes passions"}, comme toi.`,
  // (🪑 trois bandes distinctes, 8 décembre 2026 : ils ne laissent plus leur place)
  feuille2: TROIS_BANDES ? "C’est ta bande IA, à toi. Tes futurs potes et tes amis ont leurs propres places." : "Chaque vrai pote qui chauffe avec toi prend une de leurs places.",
  oui: "💬 Dire bonjour à ma bande",
  non: "Sans potes IA, merci",
  carte: TROIS_BANDES ? "🤖 Tes potes IA" : "🔥 Ta bande",
  vide: "Dis bonjour, ils t’attendent 👋",
  ecrire: "Écris à ta bande…",
  rapides: ["🔥 Énorme", "🥱 Surcoté", "😂", "T’en penses quoi ?"] as const,
  sait: "Je connais les vidéos du jour et ce qui se dit dans ta bande. Pas ta vie.",
  jamais: "Je ne vote jamais à 21 h, je ne compte dans aucune réaction, je ne parle jamais à la place de quelqu’un.",
  place: TROIS_BANDES ? "Je reste dans ta bande IA. Tes vrais potes ont leur propre bande." : "Je laisse ma place dès qu’un vrai pote arrive.",
  reglages: "🤖 Mes potes IA",
  retirer: (prenom: string) => `Retirer ${prenom}`,
  signaler: "🚩 Signaler",
  signale: "Merci. Cette réponse est retirée, on va la relire.",
  remettre: "Reprendre mes potes IA",
  sansVideo: "Pas encore de vidéo du jour pour tes passions : ils parlent de tes passions en général.",
} as const;

// ─── ils grandissent derrière (lot P3) ────────────────────────────────────────────────────────────
// Décidé par le propriétaire le 6 décembre 2026 : les vrais potes ne surgissent pas d'un coup, ils grandissent derrière les
// potes IA jour après jour (gris flou → plus grand → « Qui est-ce ? » → net) ; brûlant des deux côtés, il passe devant et
// le pote IA lui laisse sa place. Les niveaux et la chaleur sont ceux du baromètre (`bande.ts`), rien d'autre.

/** Un vrai lien qui chauffe, tel que le serveur le lit (sa clé ne sort jamais du serveur). */
export type LienDerriere = { cle: string; chaleur: number; niveau: Niveau; prenom: string; figurine: string | null };

/** Ce que l'écran voit derrière un pote IA : jamais qui c'est avant qu'il soit brûlant. */
export type DerriereVue = {
  /** derrière quel pote IA (au niveau 3 : à sa place) */
  pote: ClePoteIA;
  /** sa taille, de 0,3 (au loin) à 1 (prêt à passer devant) : elle suit la chaleur, elle rapetisse sans geste */
  taille: number;
  /** 1 elle s'approche (grise et floue), 2 « Qui est-ce ? » (on devine), 3 devant (net, son prénom) */
  niveau: Niveau;
  /** son visage, que l'écran floute jusqu'au niveau 3 */
  figurine?: string | null;
  /** son prénom : au niveau 3 seulement */
  prenom?: string;
  /** elle a grandi depuis mes visites d'avant aujourd'hui */
  approche?: boolean;
};

export const DERRIERE_REGLES = {
  /** la taille de départ, au loin */
  tailleMin: 0.3,
  /** de combien elle doit avoir grandi pour « 👀 Quelqu'un se rapproche » */
  pousse: 0.04,
} as const;

/** La taille d'une silhouette : de 0,3 à 1, à 1 au seuil « brûlant » du baromètre. */
export function grandeur(chaleur: number): number {
  const t = DERRIERE_REGLES.tailleMin + (1 - DERRIERE_REGLES.tailleMin) * (Math.max(0, chaleur) / BAROMETRE.seuils.brulant);
  return Math.round(Math.min(1, Math.max(DERRIERE_REGLES.tailleMin, t)) * 100) / 100;
}

/**
 * Derrière quel pote IA chaque vrai lien grandit : les quatre plus chauds (à partir de « elle s'approche ») ; celui qui a
 * déjà une place la garde (la silhouette ne saute pas d'un pote à l'autre) ; un nouveau se met derrière le pote libre avec
 * qui j'ai le moins parlé (c'est lui qui laissera sa place).
 */
export function placerDerriere(
  liens: readonly LienDerriere[],
  memoire: Readonly<Record<string, ClePoteIA>>,
  parles: Readonly<Partial<Record<ClePoteIA, number>>>,
): { lien: LienDerriere; pote: ClePoteIA }[] {
  const quatre = [...liens].filter((l) => l.niveau >= 1).sort((a, b) => b.chaleur - a.chaleur || a.cle.localeCompare(b.cle)).slice(0, POTES_IA.length);
  const pris = new Set<ClePoteIA>();
  const places = new Map<string, ClePoteIA>();
  for (const l of quatre) {
    const m = memoire[l.cle];
    if (m && potePourCle(m) && !pris.has(m)) {
      places.set(l.cle, m);
      pris.add(m);
    }
  }
  const rang = (k: ClePoteIA) => POTES_IA.findIndex((p) => p.k === k);
  for (const l of quatre) {
    if (places.has(l.cle)) continue;
    const libre = POTES_IA.map((p) => p.k)
      .filter((k) => !pris.has(k))
      .sort((a, b) => (parles[a] ?? 0) - (parles[b] ?? 0) || rang(a) - rang(b))[0];
    if (!libre) break;
    places.set(l.cle, libre);
    pris.add(libre);
  }
  return quatre.map((lien) => ({ lien, pote: places.get(lien.cle)! }));
}

/** Ce que l'écran voit d'un lien placé : rien qui dise qui c'est avant le niveau 3. */
export function vueDerriere(lien: LienDerriere, pote: ClePoteIA, tailleAvant: number | undefined): DerriereVue {
  const taille = grandeur(lien.chaleur);
  return {
    pote,
    taille,
    niveau: lien.niveau,
    ...(lien.niveau >= 1 ? { figurine: lien.figurine } : {}),
    ...(lien.niveau === 3 && lien.prenom ? { prenom: lien.prenom } : {}),
    ...(lien.niveau < 3 && (tailleAvant === undefined || taille >= tailleAvant + DERRIERE_REGLES.pousse) ? { approche: true } : {}),
  };
}

/** Combien de messages chaque pote IA m'a écrits (celui avec qui j'ai le moins parlé laisse sa place). */
export function parlesAvec(messages: readonly MessagePoteIA[]): Partial<Record<ClePoteIA, number>> {
  const n: Partial<Record<ClePoteIA, number>> = {};
  for (const m of messages) if (m.de !== "moi") n[m.de] = (n[m.de] ?? 0) + 1;
  return n;
}

export const PHRASES_DERRIERE = {
  approche: (pote: string) => `👀 Quelqu’un se rapproche derrière ${pote}`,
  quiEst: "Qui est-ce ?",
  adieu: "C’est ton pote ? Je lui laisse ma place 👋",
  devant: (prenom: string, pote: string) => `🔥 ${prenom} a pris la place de ${pote}.`,
  devantSuite: "Votre vraie bande s’ouvre dans Mes groupes quand vous êtes cinq à chauffer ensemble.",
  vraie100: "🎉 Ta bande est 100 % vraie",
  vraie100Suite: "Tes potes IA restent là pour t’entraîner.",
  entrainement: "🤖 Mes potes IA · pour t’entraîner",
  vraiPote: "Vrai pote",
} as const;

// ─── le duel d'entraînement (lot P4) ──────────────────────────────────────────────────────────────
// Décidé par le propriétaire le 6 décembre 2026 (« Oui, les trois ») : contre un pote IA, le duel est permis SEULEMENT en
// entraînement. Marqué partout (le bandeau 🎓), rien de publié : ni épisode, ni partage, ni vote à 21 h, ni mention, rien
// dans le baromètre, la frise ou les camps. Il vit tout entier dans le fichier de la bande IA de la personne.
// Un seul tour chacun, comme le vrai duel éclair : le pote IA d'abord (une pancarte, une preuve de 3 s prise dans la
// fiche), puis moi, avec l'une des trois armes ; les trois autres potes IA traversent (le verdict en têtes, sans chiffre) ;
// le pote perd avec le sourire, jamais de moquerie.

export type ArmeEntrainement = "voix" | "pancarte" | "preuve";
export const ARMES_ENTRAINEMENT: readonly { cle: ArmeEntrainement; e: string; nom: string; aide: string }[] = [
  { cle: "voix", e: "🎙", nom: "Ta voix", aide: "30 s au plus. Ici, elle reste sur ton téléphone." },
  { cle: "pancarte", e: "🪧", nom: "Pancarte", aide: "40 signes, en gros." },
  { cle: "preuve", e: "⏪", nom: "Preuve", aide: "3 s de la vidéo, rejouées." },
];
export const armeEntrainement = (x: unknown): ArmeEntrainement | null => (x === "voix" || x === "pancarte" || x === "preuve" ? x : null);

export const DUEL_ENTRAINEMENT = {
  /** une pancarte : 40 signes (comme le vrai duel) */
  pancarte: 40,
  /** une preuve : 3 s */
  preuveS: 3,
  /** la voix : 30 s au plus, une seconde au moins */
  voixMax: 30,
  voixMin: 1,
  /** la phrase du pote IA avec son tour */
  phrase: 140,
  /** duels d'entraînement par jour (deux appels au modèle au plus chacun) */
  parJour: 5,
} as const;

/** Le tour du pote IA : sa pancarte, sa preuve (une seconde de la fiche, ou rien), une phrase. */
export type TourPoteDuel = { pancarte: string; preuve: number | null; phrase: string };
/** Mon tour (la voix n'est jamais envoyée : seulement sa durée). */
export type MonTourDuel = { arme: ArmeEntrainement; texte?: string; t?: number; duree?: number };
export type DuelEntrainement = {
  id: string;
  pote: ClePoteIA;
  video: string;
  titre: string;
  question: string;
  camps: readonly [Camp, Camp];
  /** mon camp ; le pote IA prend l'autre */
  moi: 1 | 2;
  /** les moments de la fiche (pour choisir ma preuve), et la durée de la vidéo */
  moments: MomentFiche[];
  duree: number;
  tourPote: TourPoteDuel;
  monTour?: MonTourDuel;
  /** les trois autres potes IA, et la tribune où chacun traverse */
  salle?: { k: ClePoteIA; camp: 1 | 2 }[];
  gagne?: boolean;
  /** le mot de la fin du pote IA (toujours gentil) */
  mot?: string;
  le: number;
};

/** La question et les deux camps du duel : ceux du thème de la vidéo (sinon « Tu es d'accord ? »). */
export function campsDuDuel(theme: string | undefined): { question: string; camps: readonly [Camp, Camp] } {
  const c = campsDuTheme(theme) ?? CAMPS_FIGURINE;
  return { question: c.question, camps: c.camps };
}

const autreCamp = (c: 1 | 2): 1 | 2 => (c === 1 ? 2 : 1);

/** La consigne du tour du pote IA : une réponse JSON, prise dans la fiche seulement. */
export function consigneDuelPote(pote: PoteIA, fiche: FicheVideo, question: string, sonCamp: Camp, campAdverse: Camp, o: { prenom?: string; jeunes?: boolean } = {}): string {
  return [
    consignePote(pote, fiche, { prenom: o.prenom, jeunes: o.jeunes }),
    "",
    `C'est un DUEL D'ENTRAÎNEMENT : ${o.prenom || "la personne"} apprend à débattre contre toi. Rien n'est publié.`,
    `La question : « ${question} ». Tu défends « ${sonCamp.e} ${sonCamp.texte} », la personne défend « ${campAdverse.e} ${campAdverse.texte} ».`,
    `Joue ton seul tour avec bonne humeur : une pancarte (${DUEL_ENTRAINEMENT.pancarte} signes au plus, en majuscules, un émoji au plus), et une preuve : l'instant d'un moment de la fiche qui soutient ton camp.`,
    `Réponds SEULEMENT en JSON : {"pancarte": "...", "instant": "1:10", "phrase": "une phrase courte qui explique ta preuve, ${DUEL_ENTRAINEMENT.phrase} signes au plus"}`,
  ].join("\n");
}

const PANCARTES_SECOURS: Record<ClePoteIA, string> = {
  jojo: "C’EST ÉNORME, POINT 🔥",
  gus: "MOUAIS… PAS CONVAINCU",
  lou: "REGARDE LE DÉTAIL 🔍",
  titi: "TU VAS PERDRE 😏",
};

/** Ce que le modèle a rendu, remis en ordre : pancarte courte et propre, preuve vérifiée dans la fiche ; sinon un tour de secours. */
export function lireTourPote(texte: string | null | undefined, pote: PoteIA, fiche: FicheVideo): TourPoteDuel {
  let o: Record<string, unknown> = {};
  const brut = String(texte ?? "");
  const j = brut.slice(brut.indexOf("{"), brut.lastIndexOf("}") + 1);
  try {
    if (j) o = JSON.parse(j) as Record<string, unknown>;
  } catch {
    o = {};
  }
  const net = (x: unknown, n: number) => String(x ?? "").replace(/\s+/g, " ").replace(/^["«»“”\s]+|["«»“”\s]+$/g, "").trim().slice(0, n).trim();
  let pancarte = net(o.pancarte, DUEL_ENTRAINEMENT.pancarte);
  if (!pancarte || motInterdit(pancarte)) pancarte = PANCARTES_SECOURS[pote.k];
  const t = lireInstant(o.instant);
  const preuve = t != null && t < fiche.duree && instantDansLaFiche(t, fiche) ? t : (fiche.moments[0]?.t ?? null);
  let phrase = net(o.phrase, DUEL_ENTRAINEMENT.phrase);
  if (!phrase || motInterdit(phrase)) phrase = preuve != null ? `Regarde à ${instant(preuve)}.` : "";
  return { pancarte, preuve, phrase };
}

/** Mon tour, vérifié : une pancarte courte et propre, une preuve dans la vidéo, une voix d'une durée raisonnable. */
export function monTourValide(x: Record<string, unknown>, duree: number): MonTourDuel | { erreur: string } {
  const arme = armeEntrainement(x.arme);
  if (!arme) return { erreur: "Choisis ton arme." };
  if (arme === "pancarte") {
    const texte = String(x.texte ?? "").replace(/\s+/g, " ").trim();
    if (!texte) return { erreur: "Écris ta pancarte 🙂" };
    if (texte.length > DUEL_ENTRAINEMENT.pancarte) return { erreur: `${DUEL_ENTRAINEMENT.pancarte} signes au plus.` };
    if (motInterdit(texte)) return { erreur: "Cette pancarte ne passe pas. Écris autre chose 🙂" };
    return { arme, texte };
  }
  if (arme === "preuve") {
    const t = Number(x.t);
    if (!Number.isFinite(t) || t < 0 || (duree > 0 && t >= duree)) return { erreur: "Choisis un moment de la vidéo." };
    return { arme, t: Math.round(t) };
  }
  const d = Number(x.duree);
  if (!Number.isFinite(d) || d < DUEL_ENTRAINEMENT.voixMin) return { erreur: "Parle au moins une seconde 🙂" };
  return { arme, duree: Math.min(DUEL_ENTRAINEMENT.voixMax, Math.round(d)) };
}

/**
 * Les trois autres potes IA traversent. C'est un entraînement : la salle bascule chez moi quand j'ai joué mon tour (deux
 * sur trois au moins) ; le troisième suit son caractère (Gus, le sceptique, reste parfois chez son copain).
 */
export function salleDuDuel(pote: ClePoteIA, moi: 1 | 2, hasard: number): { salle: { k: ClePoteIA; camp: 1 | 2 }[]; gagne: boolean } {
  const autres = POTES_IA.filter((p) => p.k !== pote).map((p) => p.k);
  const h = Math.min(0.9999, Math.max(0, hasard));
  // (celui qui peut rester chez le pote : Gus s'il est dans la salle, sinon l'un des trois au hasard)
  const reste = autres.includes("gus") ? "gus" : autres[Math.floor(h * autres.length)];
  const resteChezLui = h < 0.5;
  const salle = autres.map((k) => ({ k, camp: k === reste && resteChezLui ? autreCamp(moi) : moi }));
  return { salle, gagne: salle.filter((x) => x.camp === moi).length > salle.length / 2 };
}

const MOTS_FIN: Record<ClePoteIA, { perd: string; gagne: string }> = {
  jojo: { perd: "Bien joué !! Tu m’as eu, j’adore 🔥", gagne: "Ça s’est joué à rien ! La prochaine, c’est toi 🔥" },
  gus: { perd: "Bien défendu. Mais je reste un peu sceptique 😄", gagne: "Mouais, j’ai gagné celle-là. Revanche quand tu veux." },
  lou: { perd: "Joli. Tu as vu ce que je n’avais pas vu.", gagne: "Serré. Essaie une preuve la prochaine fois : ça convainc." },
  titi: { perd: "Ok ok, tu m’as eu 😏 Profite, ça n’arrivera pas deux fois.", gagne: "Hé hé 😏 Mais franchement, pas mal du tout." },
};
/** Le mot de la fin du pote IA : toujours gentil, jamais de moquerie. */
export const motDeFin = (pote: ClePoteIA, gagne: boolean): string => (gagne ? MOTS_FIN[pote].perd : MOTS_FIN[pote].gagne);

/** « 🎓 Tu connais tes trois armes » ; sinon celle qu'il reste à essayer. */
export function conseilArmes(essayees: readonly ArmeEntrainement[]): { toutes: boolean; suivante: (typeof ARMES_ENTRAINEMENT)[number] | null } {
  const reste = ARMES_ENTRAINEMENT.filter((a) => !essayees.includes(a.cle));
  return { toutes: reste.length === 0, suivante: reste[0] ?? null };
}

export const PHRASES_DUEL_IA = {
  bouton: "⚔️ Duel d’entraînement",
  titre: "⚔️ Duel d’entraînement",
  bandeau: "🎓 Contre un pote IA : pour apprendre. Rien n’est publié, rien ne compte à 21 h.",
  contreQui: "Contre qui ?",
  tonCamp: "Ton camp ?",
  sansFiche: "Il faut une vidéo du jour que tes potes ont vue pour un duel.",
  sonTour: (prenom: string) => `Le tour de ${prenom}`,
  saPreuve: "⏪ Sa preuve :",
  aToi: "À toi · choisis ton arme",
  tonTour: "Ton tour",
  pancarte: "Ta pancarte (40 signes)",
  preuve: "Quel moment ?",
  voix: "🎙 Appuie pour parler",
  voixStop: "■ Fini",
  voixReste: "Ta voix reste sur ton téléphone : rien n’est envoyé.",
  jouer: "Jouer mon tour",
  traversent: "Les potes traversent…",
  gagne: "La salle a basculé chez toi.",
  perd: (prenom: string) => `La salle est restée chez ${prenom}.`,
  toutes: "🎓 Tu connais tes trois armes.",
  essaie: (arme: string) => `🎓 La prochaine fois, essaie ${arme}.`,
  vrai: "⚔️ Défier quelqu’un pour de vrai",
  encore: "Rejouer",
  fermer: "Retour à la bande",
  limite: "Assez de duels d’entraînement pour aujourd’hui. Tes potes t’attendent demain ⚔️",
  defier: (prenom: string) => `⚔️ Défier ${prenom}`,
} as const;

// ─── la suite (lot P5) : le message du jour d'eux-mêmes, la mesure ────────────────────────────────

/** « 📺 Nouvelle vidéo pour ta passion ⚽ Foot » : au plus un message par jour d'eux-mêmes, écrit d'avance (aucun appel au modèle). */
export function messageDuJour(video: { titre: string }, passion: { e: string; nom: string } | null, fiche: Pick<FicheVideo, "moments"> | null): { texte: string; instants?: number[] } {
  const m = fiche?.moments[0];
  const tete = passion ? `📺 Nouvelle vidéo pour ta passion ${passion.e} ${passion.nom} : « ${video.titre} ».` : `📺 Nouvelle vidéo du jour : « ${video.titre} ».`;
  const texte = m ? `${tete} Regarde à ${instant(m.t)} 👀` : tete;
  return { texte: texte.slice(0, 260), ...(m ? { instants: [m.t] } : {}) };
}

/** Qui l'annonce : un des potes encore là, le même toute la journée (il change chaque jour). */
export function quiAnnonce(potes: readonly ClePoteIA[], jour: string): ClePoteIA | null {
  if (!potes.length) return null;
  let h = 0;
  for (const c of jour) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return potes[h % potes.length];
}

/** « 2026-12-07 » + n jours. */
export function ajouterJours(jour: string, n: number): string {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const MESURE_POTES_IA = {
  /** les jours de visite gardés par personne */
  visitesGardees: 30,
  /** la fenêtre des messages par jour */
  fenetreJours: 7,
} as const;

/** Ce que la mesure lit du fichier de chacun (rien d'autre : ni messages, ni prénom). */
export type ResumeMesure = {
  choix: "oui" | "non" | null;
  debut?: string;
  visites: readonly string[];
  /** mes messages à la bande IA, par jour */
  ecrits: Readonly<Record<string, number>>;
  duelsTotal: number;
  /** un vrai duel (duel éclair) après son premier duel d'entraînement */
  vraiDuelApres: boolean;
};

export type MesurePotesIA = {
  /** ceux qui ont vu « 4 potes IA pour démarrer » */
  vus: number;
  oui: number;
  non: number;
  sansReponse: number;
  /** messages à la bande IA par personne et par jour d'activité, sur 7 jours */
  messagesParJour: number;
  joursActifs: number;
  /** revenus le lendemain de leur première visite / 7 jours après ou plus (parmi ceux qui ont eu le temps) */
  j1: { revenus: number; sur: number };
  j7: { revenus: number; sur: number };
  duels: { joueurs: number; total: number; vraiDuelApres: number };
};

/** La mesure de la section 9, à partir des résumés de chacun (le jour de référence : aujourd'hui, heure de Paris). */
export function mesurePotesIA(resumes: readonly ResumeMesure[], aujourdHui: string): MesurePotesIA {
  const debutFenetre = ajouterJours(aujourdHui, -(MESURE_POTES_IA.fenetreJours - 1));
  let messages = 0;
  let joursActifs = 0;
  const j1 = { revenus: 0, sur: 0 };
  const j7 = { revenus: 0, sur: 0 };
  const duels = { joueurs: 0, total: 0, vraiDuelApres: 0 };
  for (const r of resumes) {
    for (const [jour, n] of Object.entries(r.ecrits)) {
      if (jour >= debutFenetre && jour <= aujourdHui && n > 0) {
        messages += n;
        joursActifs++;
      }
    }
    const debut = r.debut ?? [...r.visites].sort()[0];
    if (debut) {
      const lendemain = ajouterJours(debut, 1);
      if (lendemain <= aujourdHui) {
        j1.sur++;
        if (r.visites.includes(lendemain)) j1.revenus++;
      }
      const septieme = ajouterJours(debut, 7);
      if (septieme <= aujourdHui) {
        j7.sur++;
        if (r.visites.some((v) => v >= septieme)) j7.revenus++;
      }
    }
    if (r.duelsTotal > 0) {
      duels.joueurs++;
      duels.total += r.duelsTotal;
      if (r.vraiDuelApres) duels.vraiDuelApres++;
    }
  }
  return {
    vus: resumes.length,
    oui: resumes.filter((r) => r.choix === "oui").length,
    non: resumes.filter((r) => r.choix === "non").length,
    sansReponse: resumes.filter((r) => r.choix === null).length,
    messagesParJour: joursActifs ? Math.round((messages / joursActifs) * 10) / 10 : 0,
    joursActifs,
    j1,
    j7,
    duels,
  };
}
