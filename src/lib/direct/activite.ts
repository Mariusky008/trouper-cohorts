/**
 * 🛎️ ACTIVITÉ (`docs/univers/discussions-video.md`, le lot A4) : la boîte qu'ouvre la cloche, en haut. Une ligne par
 * discussion (une vidéo × un cercle), la couleur du cercle, les réponses directes en haut ; « Nouveau » puis « Déjà vu » ;
 * « Tout marquer lu ». Un toucher ouvre la discussion.
 *
 * Partagé par le serveur et le téléphone.
 */
import type { CercleDiscussion } from "./discussion-video";
import type { InvitationDuel } from "./duel-eclair";

export const ACTIVITE = {
  /** un événement est gardé trente jours */
  gardeJours: 30,
  /** au plus cent suiveurs reçoivent la nouveauté d'une discussion (les autres la voient en l'ouvrant) */
  suiveursMax: 100,
  /** les lignes montrées */
  lignesMax: 40,
  /** les événements lus d'un coup (les plus récents) */
  evenementsMax: 400,
} as const;

/** Une sorte d'événement : ↩ une réponse à ce que j'ai dit, 💬 du nouveau dans une discussion que je suis. */
export type SorteEvenement = "r" | "n";

/** Une ligne d'Activité. */
export type LigneActivite = {
  cle: string;
  cercle: CercleDiscussion | "groupe" | "photo";
  /** 📸 (🐞 l'audit du 18 décembre 2026, B12) une photo commentée : son image (adresse signée) ; `video` est alors l'id de la photo */
  photo?: string;
  /** 👥 (lot A6) le groupe de cette discussion */
  groupe?: { id: string; nom: string };
  video: string;
  titre: string;
  /** le plus récent (ms) */
  le: number;
  /** du nouveau depuis que je l'ai lue */
  neuf: boolean;
  /** combien d'interventions nouvelles (de vrais fichiers, jamais un chiffre gardé à part) */
  nouveaux: number;
  /** les prénoms de ceux qui y ont parlé (les plus récents d'abord, trois au plus) */
  prenoms: string[];
  /** ↩ quelqu'un m'a répondu (le plus récent) */
  reponse?: { prenom: string; texte?: string };
  /** 🧸 la figurine de la personne (celle qui m'a répondu, sinon la dernière qui a parlé) ; absente : son initiale */
  figurine?: string;
  /** (serveur seulement : qui, avant de chercher sa figurine — jamais envoyé) */
  qui?: string;
  /** la dernière intervention */
  dernier?: { prenom: string; texte?: string };
  /** 🔔 (F5) une photo d'un autre dont je suis la conversation (« Me prévenir ») */
  suivie?: true;
};

export type ActiviteVue = { lignes: LigneActivite[]; nouveau: number; /** ⚔️ (phase 2) les défis qu'on m'a lancés, qui m'attendent */ duels?: InvitationDuel[] };

/** 📸 (🐞 l'audit du 18 décembre 2026, B12) ouvrir le fil Figurines sur cette photo (`fil-photos.tsx`, `?photo=`) */
export const lienPhoto = (id: string) => `/collection?photo=${encodeURIComponent(id)}#figurines`;

export const PHRASES_ACTIVITE = {
  titre: "Activité",
  cloche: (n: number) => (n > 0 ? `Activité : du nouveau dans ${n} discussion${n > 1 ? "s" : ""}` : "Activité"),
  toutLu: "Tout marquer lu",
  /** (🪟 30 novembre 2026 : la cloche l'ouvre en fenêtre) */
  fermer: "Fermer",
  nouveau: "Nouveau",
  dejaVu: "Déjà vu",
  filtres: { tout: "Tout", reponses: "↩ Réponses", proches: "👯 Proches", groupe: "👥 Groupes", tous: "🌍 Tous" },
  aRepondu: (p: string) => `↩ ${p} t’a répondu`,
  ontReagi: (l: string[]) => `${listePrenoms(l)} ${l.length > 1 ? "ont" : "a"} réagi`,
  ontEcrit: (l: string[]) => `${listePrenoms(l)} ${l.length > 1 ? "ont" : "a"} écrit`,
  nouveaux: (n: number) => `${n} nouveau${n > 1 ? "x" : ""}`,
  vocal: "🎙️ un mot dit",
  /** 📱 (lot A5) la vague sur le téléphone */
  vagueGroupe: (nom: string, n: number) => `👥 ${nom} · ${n} nouveau${n > 1 ? "x" : ""} mot${n > 1 ? "s" : ""}`,
  vague: (n: number, titre: string) => `💬 ${n} nouveau${n > 1 ? "x" : ""} mot${n > 1 ? "s" : ""} sur « ${titre} »`,
  cercle: { proches: "👯 Proches", tous: "🌍 Tous", groupe: "👥", photo: "📸 Photos" } as Record<CercleDiscussion | "groupe" | "photo", string>,
  /** 📸 (B12) sur une photo commentée : la notification et la ligne d'Activité */
  photoCommentee: (p: string) => `💬 ${p} a commenté ta photo`,
  /** 🔔 (F5) « Me prévenir » */
  photoSuivie: (p: string) => `🔔 ${p} a écrit dans une conversation que tu suis`,
  photoRepondu: (p: string) => `↩ ${p} t’a répondu sous sa photo`,
  /** 📰 (lot F3) quand c'est son Ange ou son Démon qui parle : « 😈 Le Démon d'Élodie te répond » */
  photoParSonCote: (cote: "ange" | "demon", p: string, reponse: boolean) => `${cote === "ange" ? "😇 L’Ange" : "😈 Le Démon"} ${/^[aeiouyhéèêàâîôûAEIOUYHÉÈÊÀÂÎÔÛ]/.test(p) ? "d’" : "de "}${p} ${reponse ? "te répond" : "commente ta photo"}`,
  vide: "Rien de neuf pour l’instant",
  videSous: "Quand un proche commente ta photo, réagit à une vidéo, ou qu’on te répond, ça arrive ici.",
  videBouton: "Aller voir Découvrir",
  videFiltre: "Rien ici pour l’instant.",
  chezToi: "Chez toi pendant ton absence",
  chezToiSous: "Ta journée, ce qu’on t’a laissé",
  toutLuCourt: "✓ Tout lu",
  ouvrir: "Ouvrir ›",
  /** (27/11/2026, la page revue : une phrase entière par ligne — le prénom, ce qui s'est passé, la vidéo) */
  quoi: {
    repondu: "t’a répondu sur",
    reagi: (n: number) => (n > 1 ? "ont réagi à" : "a réagi à"),
    ecritDans: (n: number) => (n > 1 ? "ont écrit dans" : "a écrit dans"),
    ecrit: (n: number) => (n > 1 ? "ont écrit sur" : "a écrit sur"),
    sur: "sur",
    /** 📸 (B12) */
    commente: (n: number) => (n > 1 ? "ont commenté ta photo" : "a commenté ta photo"),
    reponduPhoto: "t’a répondu sous la photo",
    /** 🔔 (F5) */
    ecritSuivie: (n: number) => (n > 1 ? "ont écrit dans une conversation que tu suis" : "a écrit dans une conversation que tu suis"),
  },
  nouveauxSurVignette: (n: number) => `+${n}`,
  erreur: "Ton activité n’a pas pu s’ouvrir. Réessaie dans un instant.",
};

export function listePrenoms(l: string[]): string {
  if (l.length <= 1) return l[0] ?? "Quelqu’un";
  return `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`;
}

/** L'heure d'une ligne : « 14 h 20 » aujourd'hui, « Hier », sinon le jour. */
export function quandActivite(le: number, maintenant = Date.now()): string {
  const d = new Date(le);
  const jour = (x: Date) => x.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  const auj = new Date(maintenant);
  if (jour(d) === jour(auj)) return d.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).replace(":", " h ");
  if (jour(d) === jour(new Date(maintenant - 24 * 3600_000))) return "Hier";
  return d.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });
}
