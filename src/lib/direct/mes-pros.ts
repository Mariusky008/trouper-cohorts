/**
 * 🍽️ « MES PROS » (`docs/univers/mes-pros.md`, maquettes validées le 27 décembre 2026) : le restaurateur pose son menu sous une cloche,
 * entre son Mini-moi et celui du client ; le client le reçoit dans Messages, lève la cloche et choisit son heure. Ici : la forme et les
 * règles, partagées par les deux côtés. Le serveur : `mes-pros-serveur.ts`.
 */
import { jourAvant, jourParis } from "@/lib/jour-paris";

export const PLATS_MAX = 4;
export const PLAT_MAX = 24;
export const PRIX_MAX = 8;
/** Personne ne veut trois messages par jour du même restaurant. */
export const TABLES_PAR_JOUR = 2;

/** Les métiers où l'on mange : eux seuls ont la cloche (les autres viendront avec leur propre objet). */
const ON_MANGE = /\b(resto|restau|pizz|bistro|brasserie|cafe|traiteur|cuisin|crep|burger|kebab|sushi|bar\b|boulang|patiss|snack|food|auberge|salon de the|boucher|charcut|poke|rotiss|cantine|guinguette|ferme|table)/;
export const onYMange = (metier: string) => ON_MANGE.test(metier.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());

// ─── quand ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

const SERVICES = {
  midi: { heures: ["12:00", "12:30", "13:00"], fin: "14:00" },
  soir: { heures: ["19:00", "19:30", "20:00"], fin: "22:00" },
} as const;
export type Service = keyof typeof SERVICES;
export const estService = (v: unknown): v is Service => v === "midi" || v === "soir";
export type Quand = { jour: string; service: Service };
export const heuresDe = (service: Service): readonly string[] => SERVICES[service].heures;
/** L'heure qu'il est à Paris : « 12:07 ». */
export const heureParis = (d = new Date()) => d.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
/** L'instant où ce service finit (l'heure de Paris, été comme hiver). */
export function finDe({ jour, service }: Quand): Date {
  const { fin } = SERVICES[service];
  const ete = new Date(`${jour}T${fin}:00+02:00`);
  return heureParis(ete) === fin ? ete : new Date(`${jour}T${fin}:00+01:00`);
}
/** Les heures qu'on peut encore prendre. */
export const heuresLibres = ({ jour, service }: Quand, d = new Date()): string[] => {
  const ici = jourParis(d);
  if (jour < ici) return [];
  return heuresDe(service).filter((h) => jour > ici || h > heureParis(d));
};
const demain = (d: Date) => jourAvant(jourParis(d), -1);
/** Ce que le pro peut proposer maintenant, le plus proche d'abord. */
export const quandPossibles = (d = new Date()): (Quand & { nom: string })[] => {
  const jour = jourParis(d);
  return [
    { jour, service: "midi" as const, nom: "Ce midi" },
    { jour, service: "soir" as const, nom: "Ce soir" },
    { jour: demain(d), service: "midi" as const, nom: "Demain midi" },
  ].filter((q) => heuresLibres(q, d).length);
};
/** « de midi », « de ce soir », « de demain midi ». */
export const menuDeQuand = ({ jour, service }: Quand, d = new Date()) => (jour > jourParis(d) ? `de demain ${service}` : service === "midi" ? "de midi" : "de ce soir");
/** « 12 h 30 », « 12 h ». */
export const heureEnMots = (h: string) => {
  const [a, b] = h.split(":");
  return `${Number(a)}\u00a0h${b === "00" ? "" : `\u00a0${b}`}`;
};
export const jusquA = (q: Quand, d = new Date()) => `${q.jour > jourParis(d) ? "demain, " : ""}jusqu’à ${heureEnMots(SERVICES[q.service].fin)}`;

// ─── le menu ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type Plat = { nom: string; prix: string };
/** « 19 » devient « 19 € » ; ce qu'il a écrit autrement (« 8 € les 6 ») reste tel quel. */
export const prixEnMots = (v: string) => {
  const p = v.trim();
  return /^\d+([.,]\d{1,2})?$/.test(p) ? `${p.replace(".", ",")}\u00a0€` : p.replace(/\s*€/, "\u00a0€");
};

// ─── ce que voit le client ───────────────────────────────────────────────────────────────────────────────────────────────

/** Un pro chez qui il est allé. `cle` : pour lui dire oui ou non. */
export type MonPro = { cle: string; nom: string; metier: string; oui: boolean };
export type TableRecue = {
  id: string;
  commerce: string;
  metier: string;
  quand: Quand;
  le: string;
  plats: Plat[];
  /** la photo du plat ; celle du menu (vide : pas de photo) */
  plat: string;
  menu: string;
  /** le Mini-moi du pro, assis */
  pro: string;
  /** il n'a pas encore levé la cloche */
  neuf: boolean;
  /** l'heure qu'il a prise */
  heure: string;
  complet: boolean;
};
export type MesPros = { pros: MonPro[]; tables: TableRecue[] };

// ─── ce que voit le pro ──────────────────────────────────────────────────────────────────────────────────────────────────

export const GROUPES = [
  { cle: "habitues", nom: "Mes habitués" },
  { cle: "nouveaux", nom: "Les nouveaux" },
  { cle: "perdus", nom: "Pas vus depuis 3 mois" },
] as const;
export type Groupe = (typeof GROUPES)[number]["cle"];
export type ClientDuPro = { id: string; prenom: string; image: string; groupes: Groupe[] };
export type TableEnvoyee = {
  id: string;
  le: string;
  quand: Quand;
  plats: Plat[];
  plat: string;
  menu: string;
  complet: boolean;
  envoyes: number;
  ouverts: number;
  viennent: { prenom: string; image: string; heure: string }[];
};
export type MesTables = { pro: string; clients: ClientDuPro[]; tables: TableEnvoyee[] };
