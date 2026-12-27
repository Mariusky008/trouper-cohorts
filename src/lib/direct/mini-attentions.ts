/**
 * 🌷 LES ATTENTIONS À VIVRE (`docs/univers/album.md` § 36, maquette https://claude.ai/artifact/Hf3jvis3EUXSwPdD2GH52d) : dix moments que
 * l'on prépare du bout du doigt, et que l'autre fait vivre avec le sien. Gratuits : tout est fait d'avance ; seule la marche d'« Un
 * tour » se filme, une fois par Mini-moi. Ici : la forme. Le serveur : `mini-attentions-serveur.ts` ; à l'écran : `src/app/m/attentions/`.
 */
import type { RoleMini } from "./mini-clikme";
import type { DroitFichiers } from "./mini-pieces";

export const ENVIES = [
  { cle: "plaisir", nom: "Faire plaisir" },
  { cle: "voir", nom: "On se voit\u00a0?" },
  { cle: "la", nom: "Être là" },
] as const;
export type Envie = (typeof ENVIES)[number]["cle"];

/**
 * `moi`, `lui` : ce qui s'écrit dans la conversation quand il l'envoie (« Tu as… », « Léa … ») ; `fait` : quand l'autre l'a vécue ;
 * `dessine` : il faut l'avoir tracée du doigt ; `mot` : ce qu'on y écrit (`depart` : déjà là, à changer) ; `invite` : on y répond.
 */
type UneAttention = { cle: string; envie: Envie; nom: string; moi: string; lui: string; fait: string; dessine?: true; voix?: true; mot?: { nom: string; depart: string; max: number }; invite?: string };
export const ATTENTIONS = [
  { cle: "fleurs", envie: "plaisir", nom: "Des fleurs", moi: "Tu as planté des fleurs", lui: "a planté quelque chose pour toi", fait: "a tout fait éclore" },
  { cle: "bougies", envie: "plaisir", nom: "Les bougies", moi: "Tu as allumé les bougies", lui: "t’a préparé quelque chose. Fais un vœu\u00a0!", fait: "a soufflé les bougies" },
  { cle: "souffle", envie: "plaisir", nom: "Le souffle", moi: "Tu as caché des mots dans un pissenlit", lui: "a caché des mots pour toi", fait: "a soufflé, et lu tes mots", mot: { nom: "Les mots cachés", depart: "fier de toi", max: 32 } },
  { cle: "cafe", envie: "voir", nom: "Un café", moi: "Tu as servi un café", lui: "t’a servi un café", fait: "", mot: { nom: "Quand\u00a0?", depart: "15 h\u00a0?", max: 16 }, invite: "le café" },
  { cle: "balade", envie: "voir", nom: "Un tour", moi: "Tu as proposé un tour", lui: "voudrait marcher avec toi", fait: "", mot: { nom: "Quand\u00a0?", depart: "Samedi, on va prendre l’air\u00a0?", max: 34 }, invite: "le tour" },
  { cle: "soiree", envie: "voir", nom: "Ce soir", moi: "Tu as proposé une soirée", lui: "cache quelque chose derrière un rideau", fait: "", mot: { nom: "Le programme", depart: "Ce soir, 21 h", max: 26 }, invite: "la soirée" },
  { cle: "buee", envie: "la", nom: "La buée", moi: "Tu as écrit dans la buée", lui: "t’a écrit dans la buée", fait: "a essuyé la buée", dessine: true },
  { cle: "lucioles", envie: "la", nom: "Les lucioles", moi: "Tu as dessiné dans la nuit", lui: "t’attend dans la nuit", fait: "a vu tes lucioles", dessine: true },
  { cle: "paume", envie: "la", nom: "Je pense à toi", moi: "Tu as laissé ton empreinte", lui: "pense à toi", fait: "a posé son doigt sur le tien", dessine: true },
  { cle: "aurore", envie: "la", nom: "L’aurore", moi: "Ta voix est dans le ciel", lui: "t’a parlé dans le ciel", fait: "a écouté ta voix", voix: true },
] as const satisfies readonly UneAttention[];
export type CleAttention = (typeof ATTENTIONS)[number]["cle"];
export const attentionDe = (cle: unknown): (UneAttention & { cle: CleAttention }) | null => ATTENTIONS.find((a) => a.cle === cle) ?? null;
/** 🛡️ Entre un adulte et un mineur, seulement faire plaisir : ni rendez-vous, ni dessin, ni voix, ni empreinte. */
export const pourTousLesAges = (cle: CleAttention) => attentionDe(cle)?.envie === "plaisir";

// ─── quand elle arrive ───────────────────────────────────────────────────────────────────────────────────────────────────

/** `reveil` : la première fois qu'il ouvre ClikMe le matin ; `pluie` : quand il l'ouvre et qu'il pleut dans sa ville ; `ecrit` : dès qu'il écrit. */
export type Quand = "reveil" | "pluie" | "ecrit";
export const QUANDS: readonly Quand[] = ["reveil", "pluie", "ecrit"];
/** (`""` : maintenant) */
export const quandEnMots = (q: Quand | "", prenom: string) => ({ "": "Maintenant", reveil: "À son réveil", pluie: `Quand il pleuvra chez ${prenom}`, ecrit: `Quand ${prenom} t’écrira` })[q];
/** Un rendez-vous n'attend pas la pluie : l'heure serait passée. */
export const quandsDe = (cle: CleAttention, ville: boolean): readonly Quand[] => QUANDS.filter((q) => (attentionDe(cle)?.invite ? q === "reveil" : q !== "pluie" || ville));
/** (s'il ne pleut jamais, elle arrive quand même) */
export const PLUIE_JOURS_MAX = 14;
const REVEIL_H = 6;
const aParis = (d: Date) => ({ jour: d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }), h: Number(d.toLocaleString("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false })) % 24 });
/** Le matin d'après l'envoi est-il arrivé ? (envoyée à 2 h du matin : celui du même jour) */
export function reveilArrive(envoyee: string, maintenant = new Date()): boolean {
  const [e, m] = [aParis(new Date(envoyee)), aParis(maintenant)];
  return m.h >= REVEIL_H && (m.jour > e.jour || (m.jour === e.jour && e.h < REVEIL_H));
}

// ─── ce qu'on a tracé ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Des traits, chacun « x, y, x, y… », en millièmes de l'écran : le dessin tombe au même endroit sur tous les téléphones. */
export type Trait = number[][];
export const TRAITS_MAX = 60;
/** (points, tous traits confondus) */
export const POINTS_MAX = 700;
/** Ce que son téléphone a envoyé, remis en ordre ; vide : il n'a rien tracé. */
export function traitRecu(v: unknown): Trait {
  let reste = POINTS_MAX;
  const traits: Trait = [];
  for (const t of (Array.isArray(v) ? v : []).slice(0, TRAITS_MAX)) {
    const n = (Array.isArray(t) ? t : []).slice(0, reste * 2).map((x) => (Number.isFinite(x) ? Math.min(1000, Math.max(0, Math.round(x))) : 0));
    const un = n.slice(0, n.length - (n.length % 2));
    if (un.length) traits.push(un);
    reste -= un.length / 2;
    if (reste <= 0) break;
  }
  return traits;
}
/** 🚩 Son dessin, pour le relire quand on le signale (le chemin d'un SVG de 1000 sur 1000). */
export const dessinEnMots = (nom: string, trait: Trait) => `(${nom}, dessin : ${trait.map((t) => `M${t.join(" ")}`).join(" ")})`;

/** Dans la conversation. */
export type AttentionPublique = {
  attention: CleAttention;
  mot: string;
  trait: Trait;
  /** 🎙️ l'aurore : sa vraie voix */
  voix: string;
  /** l'autre l'a déjà vécue ; `oui` : ce qu'il a répondu */
  vecue: boolean;
  oui?: boolean;
  /** elle n'est pas encore partie (seul celui qui l'envoie la voit) */
  quand?: Quand;
  /** il doit d'abord dire son âge, ou c'est entre un adulte et un mineur : rien d'autre n'est donné */
  ferme?: Exclude<DroitFichiers, "oui">;
  /** 🚶 « Un tour » : eux deux qui marchent, celui qui l'envoie d'abord (vide : pas encore filmé) */
  marche?: [string, string];
};
export type ReponseAttention = { attention: CleAttention; oui: boolean; mot: string };
export type AttentionAEnvoyer = { attention: CleAttention; mot?: string; trait?: Trait; donnees?: string; quand?: Quand; role?: RoleMini };
/** « Tu as dit oui pour le café » ; « (Léa) ne peut pas cette fois pour le tour ». */
export const reponseEnMots = (moi: boolean, oui: boolean, cle: CleAttention) => `${moi ? (oui ? "Tu as dit oui" : "Tu ne peux pas cette fois") : oui ? "dit oui" : "ne peut pas cette fois"} pour ${attentionDe(cle)?.invite ?? "ça"}`;
