/**
 * 🎬 CLIKME PRO — LES INVITÉS DE L'ÉPISODE SPECTACLE (décidé par le propriétaire le 21 décembre 2026, maquette
 * https://claude.ai/artifact/8r4E2gLUkHN1hRBUQfor5H ; `docs/univers/clikme-pro.md` § 12.10).
 *
 *   · ⭐ LE CLIENT GUEST : un client habitué joue dans l'épisode spectacle de la semaine (un par semaine). Le pro donne son
 *     prénom et son rôle ; le client reçoit un lien (WhatsApp), fait son selfie SANS COMPTE, donne son accord : son Mini-moi
 *     (une image, ≈ 0,067 $, comptée dans la série du pro) entre dans l'épisode. Il peut refuser, ou se retirer.
 *   · 🏘️ LE VOISIN (le cross-over de quartier) : un autre commerce de la ville, sur ClikMe, prête son patron et son Démon
 *     à l'épisode spectacle, autour d'un sujet de quartier. Rien ne se tourne sans son « oui », et il relit (et peut
 *     changer) les répliques de sa troupe avant le tournage. Vannes bon enfant : jamais sur son commerce ni ses produits.
 *     L'épisode validé lui revient aussi, pour sa série. Aucune génération de plus : ses Mini-moi existent déjà.
 *
 * Ce fichier ne parle ni au serveur ni au navigateur : la forme des invités et ce qu'en lit la salle d'écriture.
 * Le serveur : `serie-pro-invites-serveur.ts`.
 */
import type { RoleMini } from "./mini-clikme";
import { MODELES, type Jauges, type Role } from "./serie-pro";

/** Un client guest par semaine, un voisin par semaine. */
export const GUESTS_PAR_SEMAINE = 1;
export const VOISINS_PAR_SEMAINE = 1;
/** Selfies d'un client guest (une image coûte, réussie ou non). */
export const ESSAIS_GUEST = 3;
/** L'épisode où jouent les invités : le spectacle. */
export const EPISODE_DES_INVITES = 1;

/** Les rôles proposés au client guest (le pro peut aussi écrire le sien). Sans accord de genre. */
export const ROLES_GUEST = ["Toujours là à 8 h", "A tout vu", "Jamais content", "Le témoin du crime"] as const;
/** Les sujets de quartier proposés pour un cross-over (le pro peut aussi écrire le sien). */
export const SUJETS_QUARTIER = ["Le défi de la semaine", "La plus belle vitrine", "L’objet disparu", "La place de parking"] as const;

export type InvitePerso = {
  /** Un id de personnage (8 caractères), propre à l'épisode. */
  id: string;
  nom: string;
  role: Role;
  metier: string;
  voix: string;
  caracteres: string[];
  jauges: Jauges;
  /** (voisin) le personnage de SA série, dont on prend l'image et les rushes. */
  source?: string | null;
};
export type EtatInvite = "invite" | "accepte" | "pret" | "refuse" | "retire";
export type Invite = {
  id: string;
  sorte: "client" | "voisin";
  /** Le prénom du client, ou le nom du commerce voisin. */
  nom: string;
  /** (client) son rôle dans l'épisode ; (voisin) le sujet de quartier. */
  role: string;
  /** Le jeton de son lien (client) ou de sa demande (voisin). */
  jeton: string;
  etat: EtatInvite;
  cree: string;
  persos: InvitePerso[];
  /** (voisin) son commerce. */
  site?: { id: string; slug: string; metier: string } | null;
  /** (voisin) les répliques de sa troupe qu'il a relues (leur signature) ; à refaire si l'épisode change. */
  relu?: string | null;
  /** (client) ses selfies. */
  essais?: number;
  /** (client) son accord. */
  accord?: string | null;
  /** 🎬 (client) trouvé parmi les Mini-moi de la ville (`mini-figurant-serveur.ts`) : il a dit oui à CETTE phrase, mot pour mot. */
  figurant?: { carnet: string; role: RoleMini; phrase: string } | null;
};

/** Ceux qui jouent : un client qui a fait son selfie, un voisin qui a dit oui. */
export const inviteJoue = (i: Invite) => (i.sorte === "client" ? i.etat === "pret" : i.etat === "accepte");
export const invitesQuiJouent = (l: Invite[] | undefined) => (l ?? []).filter(inviteJoue);

/** Un personnage invité pour la salle d'écriture (le client guest d'après son rôle). */
export function persoGuest(o: { id: string; prenom: string; role: string }): InvitePerso {
  const m = MODELES.client;
  return { id: o.id, nom: o.prenom, role: "client", metier: `Client guest : ${o.role}`, voix: "Kore", caracteres: ["Spontané", "Fier d’être là"], jauges: { ...m.jauges, vulgarite: 0 } };
}

/** La signature des répliques d'un voisin dans l'épisode (ce qu'il a relu). */
export const signatureVoisin = (repliques: { qui: string; texte: string }[], ids: string[]) =>
  repliques
    .filter((r) => ids.includes(r.qui))
    .map((r) => `${r.qui}:${r.texte}`)
    .join("|");

/** Le voisin doit relire : sa troupe parle dans l'épisode, et ce qu'il a relu n'est plus ce qui est écrit. */
export function voisinsARelire(invites: Invite[] | undefined, repliques: { qui: string; texte: string }[]): Invite[] {
  return invitesQuiJouent(invites).filter((i) => {
    if (i.sorte !== "voisin") return false;
    const ids = i.persos.map((p) => p.id);
    const sig = signatureVoisin(repliques, ids);
    return Boolean(sig) && i.relu !== sig;
  });
}

/** ✍️ Ce que la salle d'écriture apprend des invités (ils ne jouent QUE dans l'épisode spectacle). */
export function consigneInvites(invites: Invite[]): string {
  const l = invitesQuiJouent(invites);
  if (!l.length) return "";
  const lignes = l.flatMap((i) =>
    i.sorte === "client"
      ? i.persos.map((p) => `- [id:${p.id}] ${p.nom} — un VRAI client du commerce, en guest star. Son rôle : « ${i.role} ». Il est fier d'être là : on rit AVEC lui, jamais de lui (rien sur son corps, sa vie privée ou son argent).${i.figurant ? ` Il dit UNE SEULE réplique, mot pour mot : « ${i.figurant.phrase} ». Écris les autres répliques autour d'elle.` : ""}`)
      : [
          `- Le commerce VOISIN « ${i.nom} » (${i.site?.metier ?? "commerce"}) débarque, autour du sujet de quartier « ${i.role} » :`,
          ...i.persos.map((p) => `  - [id:${p.id}] ${p.nom} — ${p.role === "patron" ? "le patron du commerce voisin (une VRAIE personne)" : `le petit ${p.role === "ange" ? "Ange" : "Démon"} du patron voisin`}. Caractère : ${p.caracteres.join(", ") || "—"}.`),
          `  Rivalité de quartier bon enfant : on chambre, on se lance des défis, mais JAMAIS un mot contre son commerce, ses produits, ses prix ou son travail. Personne ne gagne vraiment.`,
        ],
  );
  return `\nLES INVITÉS DE L'ÉPISODE ${EPISODE_DES_INVITES} (le spectacle) — ils jouent dans l'épisode ${EPISODE_DES_INVITES} SEULEMENT, chacun y dit au moins une réplique, et on ne les revoit pas dans les autres :\n${lignes.join("\n")}\n`;
}

/** 🎬 Un figurant ne dit que la phrase à laquelle il a dit oui, une fois, quoi qu'ait écrit la salle d'écriture. */
export function phrasesDesFigurants<T extends { qui: string; texte: string }>(invites: Invite[] | undefined, repliques: T[]): (T | { qui: string; texte: string })[] {
  let l: (T | { qui: string; texte: string })[] = repliques;
  for (const i of invitesQuiJouent(invites)) {
    if (!i.figurant) continue;
    const qui = i.persos[0].id;
    const ou = l.findIndex((r) => r.qui === qui);
    const reste = l.filter((r) => r.qui !== qui);
    const k = ou < 0 ? Math.max(0, reste.length - 1) : l.slice(0, ou).filter((r) => r.qui !== qui).length;
    l = [...reste.slice(0, k), { qui, texte: i.figurant.phrase }, ...reste.slice(k)];
  }
  return l;
}

/** Tous les personnages invités qui jouent (leur id → leur nom, leur voix). */
export const persosInvites = (l: Invite[] | undefined): InvitePerso[] => invitesQuiJouent(l).flatMap((i) => i.persos);
