/**
 * 🪑 MES BANDES (8 décembre 2026, `docs/univers/mes-bandes.md` ; maquette validée par le propriétaire :
 * https://claude.ai/artifact/4kCg88EYbREGS3D6WeG3wY).
 *
 * L'onglet « Mes groupes » devient « Mes bandes » : trois grandes cartes, trois bandes distinctes de cinq places, moi
 * compris — tes potes IA, tes futurs potes (l'ancien baromètre), ta bande de potes (tes vrais amis, invités par un lien).
 * Partagé entre l'écran et le serveur : les interrupteurs, ce que l'écran voit de la bande de potes, les phrases.
 */

/**
 * 🎚️ Ce qui est mis de côté (« Proposer », « Avec mes proches », « Tous mes groupes », les groupes actifs, les
 * propositions, « Ce que mes proches ont aimé ») : éteint par défaut, rien n'est supprimé. `NEXT_PUBLIC_CLIKME_MES_GROUPES_COMPLET=1`
 * le rallume pour tous ; `?groupes=complet` sur un téléphone, pour un essai.
 */
export const MES_GROUPES_COMPLET = process.env.NEXT_PUBLIC_CLIKME_MES_GROUPES_COMPLET === "1";

/** (sur le téléphone, hors rendu : l'interrupteur, ou `?groupes=complet` dans l'adresse) */
export function mesGroupesCompletIci(): boolean {
  return MES_GROUPES_COMPLET || (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("groupes") === "complet");
}

/**
 * 🎚️ Trois bandes distinctes (décidé le 8 décembre 2026) : un futur pote tout près ne prend plus la place d'un pote IA
 * (la règle du lot P3, du 6 décembre). `NEXT_PUBLIC_CLIKME_TROIS_BANDES=0` remet l'ancienne règle.
 */
export const TROIS_BANDES = process.env.NEXT_PUBLIC_CLIKME_TROIS_BANDES !== "0";

/** Une bande, c'est cinq places, moi compris. */
export const PLACES_BANDE = 5;

/** (la fiche d'une bande de potes) qui est assis : son habitant (pour sa figurine, lue fraîche), son prénom, son arrivée. */
export type QuiAmis = { h: string; prenom: string; le: number };

/** (le salon, `vueDeBande`) le prénom et l'habitant d'un membre d'une bande de potes : sa fiche les garde. */
export function quiDansBandeAmis(b: { sorte?: unknown; qui?: unknown }, q: string): QuiAmis | null {
  if (b.sorte !== "amis" || !b.qui || typeof b.qui !== "object") return null;
  const x = (b.qui as Record<string, QuiAmis>)[q];
  return x && typeof x.h === "string" ? x : null;
}

/** Une place à la table de la bande de potes : qui y est assis. */
export type AssisBande = { q: string; prenom: string; figurine: string | null; moi?: true; hote?: true; le: number };

/** 🪑 Ma bande de potes, telle que l'écran la voit. */
export type BandeAmisVue = {
  id: string;
  /** dans l'ordre d'arrivée : l'hôte d'abord */
  assis: AssisBande[];
  /** places libres (de 0 à 4) */
  libres: number;
  /** le salon s'ouvre dès deux à table */
  ouvert: boolean;
  /** ma réponse au salon de la bande (le salon de la bande des inconnus, le même) */
  oui: boolean;
};

/** L'invitation, telle que l'ami invité la voit (sans compte). */
export type InvitationBandeVue = {
  id: string;
  hote: { prenom: string; figurine: string | null };
  assis: { prenom: string; figurine: string | null; hote?: true }[];
  libres: number;
  /** le mot de l'hôte (facultatif, modéré) */
  mot: string | null;
};

export const MOT_INVITATION_MAX = 90;
export const ID_BANDE_AMIS = /^b[0-9a-z]{2,16}$/;

/** Le lien de l'invitation : une page sans compte, avec son aperçu pour WhatsApp. */
export const lienDeBandeAmis = (origine: string, id: string) => `${origine}/bande/${encodeURIComponent(id)}`;

/** (sur le téléphone de l'invité : l'invitation qu'il a ouverte, gardée le temps qu'il crée sa figurine) */
export const MEMOIRE_INVITATION = "clikme-bande-amis-invitation";

export const PHRASES_MES_BANDES = {
  titre: "Mes bandes",
  sous: "Les gens avec qui tu vis tes vidéos.",
  // 🤖 tes potes IA
  ia: "Tes potes IA",
  iaSous: "Toi et 4 potes IA, toujours là pour parler de la vidéo du jour.",
  iaParler: "💬 Parler avec eux",
  // 🪑 ta bande de proches (🧭 menu à 4, lot L3 : une seule liste d'amis, un seul lien)
  amis: "Ta bande de proches",
  amisPuce: "Tes proches",
  amisSous: "Les mêmes que dans Mini-moi : un proche ajouté s’assoit ici. 5 places, toi compris.",
  pret: (n: number) => `Ta table est prête. ${n} places t’attendent.`,
  libres: (n: number, a: number) => `${n} place${n > 1 ? "s" : ""} libre${n > 1 ? "s" : ""} · ${a} à table`,
  complete: "Ta bande est au complet.",
  inviter: "＋ Ajouter un proche",
  salon: "💬 Le salon de la bande",
  arrive: (noms: string[]) => (noms.length === 1 ? `🎉 ${noms[0]} a rejoint ta bande` : `🎉 ${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]} ont rejoint ta bande`),
  toi: "Toi",
  // la feuille d'envoi
  feuilleTitre: "＋ Ajouter un proche",
  feuilleSous: "Un seul lien : il devient ton proche et prend sa place à ta table.",
  mot: "Ton mot (facultatif)",
  motDefaut: "Il manque que toi pour les duels du soir 😏",
  whatsapp: "WhatsApp",
  sms: "SMS",
  copier: "Copier le lien",
  copie: "Lien copié ✓",
  unLien: "Un seul lien pour tous : chacun devient ton proche, les premiers arrivés prennent les places.",
  texteLien: (libres: number) => (libres > 0 ? `Deviens mon proche sur ClikMe : je te garde une place à ma table (il reste ${libres} place${libres > 1 ? "s" : ""}) :` : "Deviens mon proche sur ClikMe : nos Mini-moi pourront se parler :"),
  quitter: "Quitter la bande",
  quitterSur: "Tu quittes la bande ? Ta place se libère.",
  // l'invitation reçue
  invTitre: (p: string) => `${p} te garde une place dans sa bande`,
  invPage: (p: string) => `Ta place t’attend à la table de ${p}`,
  invDeja: (noms: string[]) => (noms.length === 0 ? "Tu arrives en premier." : noms.length === 1 ? `${noms[0]} est déjà là.` : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]} sont déjà là.`),
  invReste: (n: number) => `Il reste ${n} place${n > 1 ? "s" : ""}`,
  taPlace: "Ton Mini-moi, à ta place",
  taPlaceSous: "Un selfie, et il s’assoit avec eux.",
  /** (🐞 l'audit du 18 décembre 2026, B14 : déjà inscrit, pas de selfie à refaire) */
  taPlaceSousDeja: "Ton Mini-moi est prêt : il s’assoit avec eux.",
  raisons: [
    { e: "🎬", t: "Chaque soir, un truc à vivre ensemble", s: "La vidéo du jour. Pas besoin d’être là à la même heure : vos Mini-moi rient aux mêmes secondes." },
    { e: "⚔️", t: "Des duels entre vous", s: "Une pancarte contre une autre, la bande tranche." },
    { e: "🛋️", t: "Un salon rien qu’à vous", s: "Vos Mini-moi assis ensemble, la télé, le talkie. Personne d’autre n’entre." },
  ],
  prendre: "🪑 Prendre ma place",
  privee: "Une bande privée · 5 places",
  pleine: "La table est complète : tu deviens son proche, vos Mini-moi pourront se parler.",
  devenirProches: "👯 Devenir proches",
  procheSeulement: (p: string) => `👯 Toi et ${p}, vous êtes proches`,
  partie: "Cette bande n’existe plus.",
  dejaDedans: "Tu es déjà à cette table.",
  tonInvitation: "C’est ton invitation : envoie-la à tes amis.",
  rejointe: (p: string) => `🎉 Tu as rejoint la bande de ${p}`,
} as const;
