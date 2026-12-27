/**
 * ⭐ CLIKME PRO — L'OPTION AVIS (maquette https://claude.ai/artifact/EmRFP67BAtkrKZin9DyMAY, validée par le propriétaire le
 * 22 décembre 2026 ; `docs/univers/clikme-pro.md` § 12.10).
 *
 *   1. Le pro fait UNE vidéo d'invitation : la photo qu'il met en avant, un ou deux de ses Mini-moi assis au bord, un
 *      scénario (le verdict, le procès, l'interview, le pari), une phrase (l'IA en propose trois, ou il l'écrit) ; entre
 *      eux, une place vide. Il la diffuse (story avec le lien, WhatsApp, QR au comptoir).
 *   2. Le client touche « ✨ Faire mon Mini-moi » : son selfie devient un vrai Mini-moi ClikMe (UNE image) et UN seul rush
 *      court (il cligne de l'œil), pour cette seule scène. Pas les 12 rushes : bien moins cher.
 *   3. Il s'assoit entre les Mini-moi du pro, dit ce qu'il a à dire et met de 1 à 5 étoiles ; à la validation, les
 *      Mini-moi du pro le couvrent de compliments (écrits sur SES mots, jamais un fait inventé). Sa vidéo se monte dans son
 *      téléphone ; il la reçoit, et, s'il coche la case, les cadeaux du commerce (son accord est séparé : la vidéo arrive
 *      même sans).
 *   4. Le pro voit tous ses avis (même les moins bons) et envoie, à un, plusieurs ou tous ceux qui ont dit oui aux
 *      cadeaux, une vidéo-message : leur Mini-moi, leur vidéo en scène, ou une promo (SES mots).
 *   5. 🤝 Parrainage : 3 Mini-moi offerts (3 personnages de plus dans sa série) pour chaque pro qu'il fait venir.
 *
 * L'option se paie par pack : 9,90 € pour 30 clients avec leur Mini-moi, sans date limite (choisi par le propriétaire le
 * 22 décembre 2026). Pack vide : rien n'est bloqué, le client laisse son avis, assis en silhouette. Le serveur : `serie-pro-avis-serveur.ts`.
 */
import { lieuDuMetier, reglesDuMetier } from "./serie-pro-metiers";
const regles = (metier: string) => (reglesDuMetier(metier) ? `${reglesDuMetier(metier)}\n` : "");
import {
  MODELES,
  TONS,
  plafondVulgarite,
  type Personnage,
  type Ton,
} from "./serie-pro";
import {
  REPLIQUE_MAX,
  court,
  jaugesEnMots,
  type Replique,
} from "./serie-pro-semaine";

// ─── les réglages commerciaux (22 décembre 2026) ────────────────────────────────────────────────────────────────────────

export const PRIX_OPTION_AVIS_CENTIMES = 990;
/** Un pack : 30 clients avec leur Mini-moi (une image + un rush), sans date limite ; pack vide : la silhouette. */
export const MINI_MOI_PAR_PACK = 30;
/** 🤝 Pour chaque pro venu par son lien (il entre dans sa série) : 3 personnages de plus, offerts. */
export const MINI_MOI_OFFERTS_PARRAINAGE = 3;
/** Ce que coûte un client (mesuré pour la troupe le 20 décembre 2026) : une image, un rush de 3 s en 360p ; le texte, les voix. */
export const COUT_AVIS = {
  /** La recette de ClikMe (OpenAI) depuis le 23 décembre 2026, tous rôles compris (0,067 $ avant, chez Google). */
  image: 0.05,
  rush: 0.076,
  texte: 0.004,
  voix: 0.0015,
} as const;
/** Selfies d'un même téléphone, par commerce et par jour. */
export const SELFIES_AVIS_PAR_JOUR = 3;

export const ID_AVIS = /^[a-z0-9]{10}$/;
export const JETON_AVIS = /^[A-Za-z0-9_-]{16,64}$/;
export const CLE_CLIENT = /^[A-Za-z0-9_-]{24,64}$/;
export const TEXTE_AVIS_MAX = 220;
export const PROMO_MAX = 80;

// ─── 1. l'invitation ─────────────────────────────────────────────────────────────────────────────────────────────────────

export const SCENARIOS_AVIS = [
  {
    cle: "verdict",
    nom: "Le verdict",
    dit: "Le client est le jury : il tranche.",
  },
  {
    cle: "proces",
    nom: "Le procès",
    dit: "Le savoir-faire de la maison est accusé d’être trop bon ; le client est le témoin.",
  },
  {
    cle: "interview",
    nom: "L’interview",
    dit: "Micro ouvert : une seule question, c’était comment ?",
  },
  {
    cle: "pari",
    nom: "Le pari",
    dit: "Les deux Mini-moi ont parié sur sa note ; lui seul peut les départager.",
  },
] as const;
export type ScenarioAvis = (typeof SCENARIOS_AVIS)[number]["cle"];
export const MINI_MOI_PAR_INVITATION = 2;

export type InvitationAvis = {
  id: string;
  creee: string;
  scenario: ScenarioAvis;
  qui: string[];
  /** « ✨ L'IA écrit » : trois façons de le dire. */
  propositions?: Replique[][];
  repliques: Replique[];
  /** La vidéo montée par le téléphone (la place vide entre eux). */
  video?: string | null;
  /** Le jeton de son lien public (`/serie-pro/avis/<jeton>`). */
  lien?: string | null;
};

/** ✍️ LA CONSIGNE DE L'INVITATION : trois petits dialogues qui invitent le client à s'asseoir et à donner son avis. */
export function consigneInvitationAvis(o: {
  commerce: { nom: string; metier: string };
  ton: Ton;
  qui: Personnage[];
  scenario: ScenarioAvis;
}): string {
  const ton = TONS.find((t) => t.cle === o.ton)!;
  const sc =
    SCENARIOS_AVIS.find((x) => x.cle === o.scenario) ?? SCENARIOS_AVIS[0];
  const vulgarite = Math.min(1, plafondVulgarite(o.ton));
  const qui = o.qui
    .map(
      (p) =>
        `- [id:${p.id}] ${p.nom} — ${MODELES[p.role].libelle}. Caractère : ${p.caracteres.join(", ") || "—"}. ${jaugesEnMots(p.jauges)}.`,
    )
    .join("\n");
  const forme =
    o.qui.length === 1
      ? "1 à 2 répliques, toutes à ce personnage"
      : "2 à 4 répliques, chacun parle au moins une fois";
  return `Tu écris une INVITATION À LAISSER UN AVIS pour « ${o.commerce.nom} » (${o.commerce.metier}), jouée par les Mini-moi (figurines 3D à grosse tête) de son équipe, assis sur le bord bas d'une photo ${lieuDuMetier(o.commerce.metier)}. Entre eux, une place vide.

LE SCÉNARIO : ${sc.nom} — ${sc.dit}

LES PERSONNAGES (n'utilise QUE ceux-là, avec leur id) :
${qui}

LE TON : ${ton.nom} — ${ton.dit}. Vulgarité au plus ${vulgarite}/5 : ${vulgarite === 0 ? "aucun gros mot" : "un gros mot très rare, entre chapeaux comme ^mince^ (il sera bipé)"}.

LES RÈGLES :
- Ils s'adressent à la personne qui regarde (un client qui vient de passer chez eux) : qu'elle vienne s'asseoir entre eux et donne son avis, de 1 à 5 étoiles.
- ${forme}. La dernière réplique l'invite à toucher « Faire mon Mini-moi ».
- N'ajoute AUCUN fait : pas de prix, de promotion, de cadeau, de produit précis ou de date. Jamais « laisse 5 étoiles » : son avis est libre.
${regles(o.commerce.metier)}- Répliques courtes (${REPLIQUE_MAX} caractères au plus), en français, à l'oral, sans didascalies, sans emoji.
- Trois propositions DIFFÉRENTES.

RÉPONDS EN JSON SEUL : {"propositions": [{"repliques": [{"qui": "id", "texte": "…"}]}, {…}, {…}]}`;
}

// ─── 2. le client ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Son Mini-moi : en fabrication (l'image, puis le rush), prêt, raté, ou la silhouette (sans selfie, ou le pack vide). */
export type MiniAvis = "fabrique" | "pret" | "rate" | "silhouette";
export type Contact = {
  email: string;
  tel: string;
  cadeaux: boolean;
  le: string;
};
export type AvisClient = {
  id: string;
  cree: string;
  /** L'empreinte de la clé gardée par son téléphone (sa page, ses retours). */
  cle: string;
  prenom: string;
  /** De 1 à 5 (0 : pas encore donné). */
  note: number;
  texte: string;
  /** L'accord pour que son Mini-moi apparaisse dans la vidéo du commerce. */
  accord?: string | null;
  mini: MiniAvis;
  /** 🎭 Le rôle choisi avant le selfie, et son petit ClikMe s'il a gardé son Mini-moi (`mini-clikme.ts`). */
  role?: string;
  carnet?: string | null;
  erreur?: string | null;
  /** Les compliments des Mini-moi du pro (leurs voix, `voix/<fichier>`). */
  compliments: Replique[];
  /** Sa vidéo, montée par son téléphone. */
  video?: string | null;
  /** Pour recevoir sa vidéo ; `cadeaux` : son accord, séparé, pour les vidéos-messages du commerce. */
  contact?: Contact | null;
  /** « Ne plus rien recevoir » (le lien des vidéos-messages). */
  stop?: string | null;
  /** 🍽️ « Qui peut m’écrire ? » dans son Messages (`mes-pros.ts`) ; sans réponse, sa case `cadeaux` */
  pros?: boolean;
  envois?: { le: string; message: string }[];
};

export const noteValide = (v: unknown) => {
  const n = Math.round(Number(v));
  return n >= 1 && n <= 5 ? n : 0;
};
export const texteAvis = (v: unknown) => court(v, TEXTE_AVIS_MAX);
export const prenomAvis = (v: unknown) =>
  court(v, 30)
    .replace(/[^\p{L}\p{M}' -]/gu, "")
    .trim()
    .slice(0, 30);
export const emailValide = (v: unknown) => {
  const t = court(v, 120).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(t) ? t : "";
};
/** Un numéro de téléphone (français ou international) : en chiffres, avec l'indicatif (pour WhatsApp). */
export const telValide = (v: unknown) => {
  let t = court(v, 30).replace(/[\s.()-]/g, "");
  if (/^0[1-9]\d{8}$/.test(t)) t = `33${t.slice(1)}`;
  t = t.replace(/^\+/, "").replace(/^00/, "");
  return /^[1-9]\d{7,14}$/.test(t) ? t : "";
};
export const etoiles = (n: number) =>
  "★".repeat(Math.max(0, Math.min(5, n))) +
  "☆".repeat(Math.max(0, 5 - Math.max(0, Math.min(5, n))));

/** 💛 LA CONSIGNE DES COMPLIMENTS : les Mini-moi du pro remercient le client et le couvrent de compliments. */
export function consigneComplimentsAvis(o: {
  commerce: { nom: string; metier: string };
  ton: Ton;
  qui: Personnage[];
  prenom: string;
  note: number;
  texte: string;
}): string {
  const ton = TONS.find((t) => t.cle === o.ton)!;
  const qui = o.qui
    .map(
      (p) =>
        `- [id:${p.id}] ${p.nom} — ${MODELES[p.role].libelle}. Caractère : ${p.caracteres.join(", ") || "—"}.`,
    )
    .join("\n");
  return `Tu écris les COMPLIMENTS que les Mini-moi de « ${o.commerce.nom} » (${o.commerce.metier}) font à un client qui vient de s'asseoir entre eux et de donner son avis.

LE CLIENT : ${o.prenom || "(sans prénom)"}. Sa note : ${o.note}/5. Ce qu'il a dit (ses mots, la SEULE source des faits) : « ${o.texte || "(rien)"} »

LES PERSONNAGES (n'utilise QUE ceux-là, avec leur id) :
${qui}

LE TON : ${ton.nom}, mais ici TOUJOURS gentil : aucun gros mot, aucune moquerie contre le client.

LES RÈGLES :
- 2 à 4 répliques, chacun parle au moins une fois. Ils le remercient et lui disent plein de belles choses : son goût, sa franchise, son style, ses mots (repris s'il en a dit).
- Jamais un mot sur son physique, son âge ou son corps. Jamais une promesse, un prix, un cadeau ou une promotion.
- Si la note est basse, ils le remercient pour sa franchise, sans se justifier ni le contredire.
- N'invente AUCUN fait sur lui ou sur l'entreprise.
${regles(o.commerce.metier)}
- Répliques courtes (${REPLIQUE_MAX} caractères au plus), en français, à l'oral, sans didascalies, sans emoji.

RÉPONDS EN JSON SEUL : {"repliques": [{"qui": "id", "texte": "…"}]}`;
}

/** 📥 Les répliques relues : seuls ces Mini-moi parlent, rien de trop long. */
export function lireRepliquesAvis(
  v: unknown,
  ids: string[],
  max = 4,
): Replique[] {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return (Array.isArray(o.repliques) ? o.repliques : [])
    .map((r) =>
      r && typeof r === "object" ? (r as Record<string, unknown>) : {},
    )
    .filter(
      (r) => ids.includes(court(r.qui, 20)) && court(r.texte, REPLIQUE_MAX),
    )
    .slice(0, max)
    .map((r) => ({
      qui: court(r.qui, 20),
      texte: court(r.texte, REPLIQUE_MAX).replace(/\^/g, ""),
    }));
}

/** 😉 Le seul rush du client : assis au bord, de face, il sourit et cligne de l'œil (3 s, en boucle). */
export const CONSIGNE_RUSH_CLIENT =
  "Seated on the edge of the invisible green cube, legs dangling, the figurine faces the camera, smiles warmly and gives one playful wink, then a tiny friendly nod; mouth closed; it always stays fully inside the frame.";

// ─── 4. les vidéos-messages ──────────────────────────────────────────────────────────────────────────────────────────────

export const CADEAUX_MESSAGE = [
  { cle: "mini", nom: "Son Mini-moi" },
  { cle: "video", nom: "Sa vidéo en scène" },
  { cle: "promo", nom: "Une promo" },
] as const;
export type CadeauMessage = (typeof CADEAUX_MESSAGE)[number]["cle"];
export type MessageAvis = {
  id: string;
  cree: string;
  cadeau: CadeauMessage;
  /** La promo : SES mots (jamais écrits par l'IA). */
  promo: string;
  repliques: Replique[];
  video?: string | null;
  /** Pour chaque client : le jeton de sa page (`/serie-pro/message/<jeton>`). */
  pour: { client: string; jeton: string }[];
};
/** Ce que dit le Mini-moi (sans prénom : le prénom est sur la page de chacun). */
export function texteMessage(cadeau: CadeauMessage, promo: string): string {
  if (cadeau === "mini")
    return "Merci pour ton avis ! Ton Mini-moi est à toi : garde-le, montre-le à tes potes.";
  if (cadeau === "video")
    return "Merci pour ton avis ! Ta vidéo où tu es en scène t’attend. Partage-la !";
  return `Merci pour ton avis ! Pour toi : ${promo}. Montre ce message en arrivant.`;
}
