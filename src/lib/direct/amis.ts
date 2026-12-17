/**
 * 👯 AMIS : INVITER, AJOUTER, PARTAGER, PARTOUT (`docs/univers/inviter-ajouter-partager.md`, lot AM1) — les textes.
 *
 * Le propriétaire, le 17 décembre 2026 : « il faut que partout on ait : Inviter des amis ou ajouter des amis et partager
 * le post […] il faut là aussi que ce soit notre figurine qui le fasse et que ce soit super original ». Maquette validée
 * le même jour : https://claude.ai/artifact/W7QvwAuGKRmHnqPsm3x8vi (écran 0 : 👯 Amis en haut de chaque onglet).
 *
 * FICHIER PARTAGÉ (l'écran et les essais).
 */

export const PHRASES_AMIS = {
  bouton: "👯 Amis",
  boutonAria: "Inviter ou ajouter un ami",
  titre: "👯 Amis",
  bulle: "On ramène qui ? J’y vais pour toi.",
  inviter: "🪑 Inviter un ami",
  inviterDit: "il n’a pas encore ClikMe : ta figurine lui garde une chaise",
  ajouter: "✊ Ajouter un ami",
  ajouterDit: "il est déjà sur ClikMe : ton lien vous rend proches",
  aCote: "📲 Il est à côté de toi",
  aCoteDit: "ta figurine tient ton code, il le scanne",
  // 🪑 inviter
  prenom: "Son prénom",
  prenomAide: "Ta figurine lui garde une chaise à son nom.",
  texteInvitation: (prenom: string) => (prenom ? `Hé ${prenom} ! J’ai un truc à te montrer… 👀` : "Hé ! J’ai un truc à te montrer… 👀"),
  // ✊ ajouter
  ajouterChapo: "Envoie-lui ton lien : en l’ouvrant, il devient ton proche, et toi le sien.",
  texteAjouter: "On devient proches sur ClikMe ? Ma figurine t’attend 👋",
  // 📲 à côté
  aCoteChapo: "Tends ton téléphone : il scanne la pancarte avec son appareil photo, et vous devenez proches.",
  scanneMoi: "SCANNE-MOI !",
  // envoyer
  whatsapp: "WhatsApp",
  sms: "SMS",
  copier: "🔗 Copier",
  copie: "✓ Copié",
  retour: "‹ Retour",
  attendre: "…",
  sansLien: "Le lien n’arrive pas. Vérifie ta connexion et réessaie.",
} as const;

/** Le prénom, propre, pour la chaise et le lien (lettres, espaces, tirets ; 14 signes au plus). */
export function prenomInvite(brut: string): string {
  return brut
    .replace(/[^\p{L}\p{M} '’-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 14);
}

/** Le lien d'invitation, avec le prénom de l'invité (`?pour=`), que la page de la table pourra montrer. */
export function lienPour(lien: string, prenom: string): string {
  const p = prenomInvite(prenom);
  if (!p) return lien;
  return `${lien}${lien.includes("?") ? "&" : "?"}pour=${encodeURIComponent(p)}`;
}

/** Un SMS tout prêt (sans destinataire). */
export const lienSms = (texte: string, url: string) => `sms:?&body=${encodeURIComponent(`${texte} ${url}`)}`;
