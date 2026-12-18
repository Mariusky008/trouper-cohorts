/**
 * 📸 « MON MOMENT », LOT M2 : ET TOI, TU AURAIS RÉAGI COMMENT ? (29 novembre 2026 ; `docs/univers/grands-moments.md`,
 * section 10). Ce qui ne dépend pas du serveur ; le serveur : `moment-reponses-serveur.ts`.
 *
 * Le propriétaire a validé (« oui je suis d'accord ») : celui qui reçoit le moment d'un ami (WhatsApp, Instagram…) le
 * revoit sur sa page — la vraie vidéo, quatre secondes avant, la figurine de son ami à la seconde de sa réaction, quatre
 * secondes après — puis « Et toi, tu aurais réagi comment ? » : il touche sa réaction, **sans compte** (son prénom suffit) ;
 * elle s'affiche à côté de celle de son ami, et **son ami est prévenu** (« Sami a réagi à ton moment 😱 »). Ensuite :
 * « Crée ta figurine : la prochaine fois, c'est ta tête qui réagit ». Le compte vient après le plaisir, pas avant.
 *
 * Ce qui s'écrit (le prénom) est relu comme ce qu'on dit dans un salon. Sur sa page seulement : jamais ailleurs, jamais
 * dans les moteurs de recherche ; elles s'effacent avec le moment (trente jours).
 *
 * FICHIER PARTAGÉ (l'écran, le serveur, les essais).
 */
import { MOMENTS, type CleMoment } from "./grands-moments";

export const REPONSES_MOMENT = {
  /** au plus, sur un moment */
  max: 60,
  /** un prénom : de 1 à 20 signes */
  prenomMax: 20,
  /** son ami n'est prévenu qu'une fois par personne et par moment (pas quand elle change d'avis) ; au plus dix fois
   *  par moment et par jour */
  notifsParJour: 10,
  /** (la page) les têtes montrées avant « +12 » */
  montrees: 12,
  /** le cookie du visiteur sans compte (une clé au hasard, rien d'autre) */
  cookie: "clikme_visiteur",
} as const;

/** La clé d'un visiteur sans compte : seize signes au hasard. */
export const cleVisiteurValide = (x: unknown): x is string => typeof x === "string" && /^[a-f0-9]{16}$/.test(x);

/** Ce qu'on peut répondre : le fou rire, le choc, la réflexion, j'adore, la tristesse. */
export const CHOIX_REPONSE: readonly CleMoment[] = ["rire", "choc", "reflexion", "coeur", "triste"];
export const choixValide = (x: unknown): x is CleMoment => typeof x === "string" && (CHOIX_REPONSE as readonly string[]).includes(x);

/** Une réponse, telle qu'on la voit sur la page du moment (jamais un compte, jamais une clé). `moi` : la mienne. */
export type ReponseMoment = { prenom: string; e: CleMoment; le: number; moi?: true };

/** Ce que la page reçoit. `auteur` : c'est son moment (il voit les réponses, sans « Et toi ? ») ; `habitant` : il a sa
 *  figurine (son prénom est déjà connu) ; `mienne` : ma réponse, si j'ai répondu. */
export type VueReponses = { reponses: ReponseMoment[]; total: number; auteur: boolean; habitant: boolean; mienne: CleMoment | null };

/** Combien de chaque réaction, la plus fréquente d'abord (« 😂 12 · 😱 3 »). */
export function compteDesReponses(reponses: readonly { e: CleMoment }[]): { e: CleMoment; n: number }[] {
  const n = new Map<CleMoment, number>();
  for (const r of reponses) n.set(r.e, (n.get(r.e) ?? 0) + 1);
  return CHOIX_REPONSE.filter((e) => n.has(e))
    .map((e) => ({ e, n: n.get(e)! }))
    .sort((a, b) => b.n - a.n);
}

export const PHRASES_REPONSE = {
  etToi: "Et toi, tu aurais réagi comment ?",
  nom: (e: CleMoment) => `${MOMENTS[e].e} ${MOMENTS[e].nom}`,
  tonPrenom: "Ton prénom",
  envoyer: "Envoyer ma réaction",
  partie: (prenom: string) => `Ta réaction est partie chez ${prenom} ✓`,
  /** (déjà répondu, revenu sur la page) */
  tuAsReagi: (e: CleMoment) => `Tu as réagi : ${MOMENTS[e].e} ${MOMENTS[e].nom}`,
  changer: "Changer ma réaction",
  ilsOntReagi: "Ils ont réagi aussi",
  /** (sur sa propre page) */
  ilsTOntRepondu: "Ce qu’ils ont répondu",
  personneEncore: "Personne n’a encore répondu : envoie-le à un ami.",
  plus: (n: number) => `+${n}`,
  toi: "Toi",
  creer: "✨ Crée ton Mini-moi : la prochaine fois, c’est ta tête qui réagit",
  /** (il a déjà sa figurine) */
  revenir: "✨ Réagis avec ton Mini-moi",
  plein: "Ce moment a déjà beaucoup de réactions.",
  quoi: "Quelle réaction ?",
  sonMoment: "C’est ton moment : ce sont tes amis qui répondent.",
  sansPrenom: "Écris ton prénom : ton ami saura qui a réagi.",
  efface: "Ce moment s’est effacé (au bout de trente jours).",
  panne: "Ça n’est pas parti. Réessaie dans un instant.",
  refus: (motif: string) => `Ce prénom ne passe pas : ${motif}.`,
  // (la notification à son ami)
  notifTitre: (prenom: string, e: CleMoment) => `${prenom} a réagi à ton moment ${MOMENTS[e].e}`,
  notifCorps: (mot: string) => (mot ? `« ${mot} » — viens voir sa réaction.` : "Viens voir sa réaction."),
} as const;
