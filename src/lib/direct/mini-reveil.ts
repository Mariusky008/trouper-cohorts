/**
 * ⏰ TON RÉVEIL (`docs/univers/reveil.md`, maquette https://claude.ai/artifact/VwEkECpWEqFVCxfNVWAqiF) : chaque Mini-moi a son caractère au
 * réveil, trois choses à dire, et un pouvoir qui arrive si on repousse. Ni voix, ni IA, ni serveur : tout est ici et sur le téléphone.
 */
import type { RoleMini } from "./mini-clikme";

/** `c` : son caractère ; `p` : « Si tu repousses, … » ; `ami` : « Si Élodie repousse, … » ; `mots` : ses trois phrases, une à la fois. */
export const AU_REVEIL: Record<RoleMini, { c: string; p: string; ami: string; mots: [string, string, string] }> = {
  normal: { c: "Comme toi, un lundi.", p: "il se rendort, et c’est à toi de le réveiller", ami: "il se rendort, et il faut le réveiller", mots: ["Déjà ?", "Bon. On se lève ensemble ?", "À trois. Un… deux…"] },
  ange: { c: "Doux, jamais pressé.", p: "il fait lever le soleil dans ta chambre", ami: "il fait lever le soleil dans sa chambre", mots: ["Bonjour, toi.", "Il est l’heure. La journée va être belle.", "Allez. Un pied, puis l’autre."] },
  demon: { c: "Aucune pitié.", p: "il te lance une tomate sur l’écran", ami: "il lance une tomate sur son écran", mots: ["Debout.", "Je ne le redirai pas gentiment.", "J’ai une tomate. Réfléchis."] },
  heros: { c: "Se prend très au sérieux.", p: "il t’arrache la couette", ami: "il arrache la couette", mots: ["Debout, l’heure a sonné !", "Le monde ne se sauvera pas tout seul.", "Lâche cette couette."] },
  detective: { c: "Ne croit personne.", p: "il t’interroge jusqu’aux aveux", ami: "il interroge jusqu’aux aveux", mots: ["Tiens, tiens. Encore au lit.", "J’ai quelques questions.", "Réfléchis bien à tes réponses."] },
  showman: { c: "Tout est un spectacle.", p: "il annonce ton entrée en scène", ami: "il annonce son entrée en scène", mots: ["Mesdames et messieurs…", "Ce matin, sous vos yeux…", "quelqu’un va sortir du lit !"] },
  vieux: { c: "Entend très mal.", p: "il te fait répéter, de plus en plus fort", ami: "il fait tout répéter, de plus en plus fort", mots: ["À ton âge, je me levais à 5 h.", "Je courais dix kilomètres.", "Pieds nus. Dans la neige."] },
  bebe: { c: "Il n’y peut rien.", p: "il pleure, et il faut le bercer", ami: "il pleure, et il faut le bercer", mots: ["Areuh.", "J’ai faim.", "Si tu te rendors, je pleure."] },
  zombie: { c: "Pas du matin non plus.", p: "il s’approche, et il faut le repousser", ami: "il s’approche, et il faut le repousser", mots: ["Mmmmh…", "Moi non plus, je ne veux pas y aller.", "Café. Vite."] },
  diva: { c: "Insupportable avant midi.", p: "sa note fait éclater ton écran", ami: "sa note fait éclater l’écran", mots: ["On me dit que tu dors encore.", "À cette heure-ci ? Quelle horreur.", "Ne m’oblige pas à chanter."] },
  super: { c: "Il règle le problème.", p: "il casse le bouton « Encore 5 minutes »", ami: "il casse le bouton « Encore 5 minutes »", mots: ["On a besoin de toi dehors.", "Enfin… au moins debout.", "Ce bouton, là. Je ne l’aime pas."] },
};

/** `quand` : l'instant où il sonne (0 : il est éteint) ; `encore` : on a repoussé, son pouvoir arrive à la place. */
export type MonReveil = { heure: string; role: RoleMini | null; quand: number; encore?: boolean };
export const REVEIL_NEUF: MonReveil = { heure: "07:00", role: null, quand: 0 };
export const ENCORE_MS = 5 * 60_000;
/** Le téléphone était éteint à l'heure dite : au-delà, il ne sonne plus pour rien. */
export const TROP_TARD_MS = 60 * 60_000;
const HEURE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function reveilRecu(texte: string, connu: (r: unknown) => r is RoleMini): MonReveil {
  try {
    const x = JSON.parse(texte || "null") as Partial<MonReveil> | null;
    if (!x || !HEURE.test(String(x.heure))) return REVEIL_NEUF;
    return { heure: x.heure!, role: connu(x.role) ? x.role : null, quand: Number(x.quand) > 0 ? Number(x.quand) : 0, encore: x.encore === true };
  } catch {
    return REVEIL_NEUF;
  }
}
/** La prochaine fois qu'il sera cette heure-là, à l'heure du téléphone. */
export function prochaineFois(heure: string, depuis: Date): Date {
  const [h, m] = heure.split(":").map(Number);
  const d = new Date(depuis);
  d.setHours(h, m, 0, 0);
  if (d.getTime() <= depuis.getTime()) d.setDate(d.getDate() + 1);
  return d;
}
/** « 7 h 00 » (les espaces ne se coupent pas). */
export const enHeure = (heure: string) => heure.replace(/^0/, "").replace(":", "\u00a0h\u00a0");
export const heureDe = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
/** Plus tôt, plus tard : de cinq en cinq minutes, et l'horloge fait le tour. */
export function decaler(heure: string, minutes: number): string {
  const [h, m] = heure.split(":").map(Number);
  const t = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
export function quelJour(quand: Date, depuis: Date): string {
  if (quand.getDate() !== depuis.getDate()) return "Demain";
  return quand.getHours() < 12 ? "Ce matin" : "Aujourd’hui";
}
/** Où il en est : rien, il attend son heure, il sonne, ou c'est passé depuis trop longtemps. */
export const etatDuReveil = (r: MonReveil, t: number): "rien" | "attend" | "sonne" | "passe" => (!r.quand ? "rien" : t < r.quand ? "attend" : t < r.quand + TROP_TARD_MS ? "sonne" : "passe");

// ─── réveiller un ami (lot 2) ────────────────────────────────────────────────────────────────────────────────────────────

export const MOT_REVEIL_MAX = 120;
/** Scellé jusqu'à son réveil ; s'il n'en règle pas, le mot s'ouvre tout seul dans leur conversation. */
export const SCELLE_MS = 20 * 3_600_000;
/** Rangé dans leur conversation. `ouvert` : son réveil l'a dit, ou il l'a ouvert ; `encore` : il a repoussé ; `debout` : il s'est levé. */
export type ReveilRange = { role: RoleMini; mot?: string; voix?: { fichier: string; duree: number }; ouvert?: string; encore?: boolean; debout?: string };
/** Ce qu'on en voit. Tant qu'il est scellé, celui qui dort ne reçoit ni les mots ni la voix. */
export type ReveilPublic = { role: RoleMini; etat: "scelle" | "ouvert"; mot: string; voix: string; duree: number; encore: boolean; debout: boolean; /** son âge empêche d'écouter cette voix */ ferme?: "age" | "non" };
/** Ce que dit son réveil, le matin. */
export type MotDuMatin = { id: string; ami: string; prenom: string; role: RoleMini; image: string; mot: string; voix: string };
export const estScelle = (m: Pick<ReveilRange, "ouvert"> & { le: string }, t = Date.now()) => !m.ouvert && t - Date.parse(m.le) < SCELLE_MS;
/** La ligne de la liste. */
export const reveilEnMots = (moi: boolean, scelle: boolean, prenom: string) => (moi ? (scelle ? `Tu réveilles ${prenom} demain` : `Tu as réveillé ${prenom}`) : scelle ? `${prenom} te réveille demain` : `${prenom} t’a laissé un mot au réveil`);
export const REPONSES_DU_MATIN = ["Merci, ça fait du bien", "Je te déteste", "Demain, c’est moi qui te réveille"] as const;
