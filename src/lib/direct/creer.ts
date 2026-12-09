/**
 * ＋ « CRÉER », DIT CLAIREMENT (lot R7 — `docs/univers/fil-figurines.md` ; maquette validée le 5 décembre 2026,
 * https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r7).
 *
 * - La première fois, une bulle à côté de « ＋ Créer » : « Dis ce que tu penses. Ta figurine parle pour toi. »
 * - À la première ouverture du studio seulement, trois lignes par-dessus la caméra, puis « C'est parti ».
 * - Après le film, « Où tu l'envoies ? » : 🎭 dans Figurines, 🔥 à ta bande, ↗ ailleurs — qu'on peut cumuler ; le bouton
 *   dit où elle part (« Envoyer · dans Figurines et à ta bande »).
 *
 * Pur, partagé, essayé par `scripts/verifier-creer.mjs`.
 */
import { refusDuMessage } from "./salons-ouverts";

export type DestinationCreer = "figurines" | "bande" | "proche" | "ailleurs";
export const DESTINATIONS_CREER: readonly DestinationCreer[] = ["figurines", "bande", "proche", "ailleurs"];

/**
 * 💌 « À un proche » (maquette validée le 9 décembre 2026, https://claude.ai/artifact/7EnQtG5rce6FDhcZtUnWGU) : jusqu'à
 * cinq proches d'un coup, seulement ceux avec qui on se parle ; la vidéo arrive dans chaque conversation, et seulement là.
 */
export const PROCHES_CREER = { max: 5 } as const;
/** « Léa », « Léa et Sam », « Léa, Sam et Hugo ». */
export const enListe = (l: readonly string[]) => (l.length <= 1 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`);

/** Les clés du téléphone : la bulle vue, les trois lignes lues. */
export const CLES_CREER = { bulle: "clikme-creer-bulle", explique: "clikme-creer-explique" } as const;

const MOTS: Record<DestinationCreer, string> = { figurines: "dans Figurines", bande: "à ta bande", proche: "à un proche", ailleurs: "ailleurs" };
/**
 * « dans Figurines, à ta bande et ailleurs », dans l'ordre des choix ; rien sans choix. `prenoms` : les proches choisis
 * (« à Léa et Sam » ; avec d'autres choix, « dans Figurines et à 2 proches ») ; sans prénom, « à un proche ».
 */
export function ouElleVa(l: readonly DestinationCreer[], prenoms: readonly string[] = []): string {
  const choisis = DESTINATIONS_CREER.filter((d) => l.includes(d));
  // (avec d'autres choix, plusieurs proches se comptent : « dans Figurines et à 3 proches » plutôt que deux « et »)
  const aux = prenoms.length === 1 || (prenoms.length > 1 && choisis.length === 1) ? `à ${enListe(prenoms)}` : prenoms.length > 1 ? `à ${prenoms.length} proches` : MOTS.proche;
  return enListe(choisis.map((d) => (d === "proche" ? aux : MOTS[d])));
}

/** Un choix de plus ou de moins (jamais une destination qu'on n'a pas, comme une bande pas encore formée). */
export function basculerDestination(l: readonly DestinationCreer[], d: DestinationCreer, possibles: readonly DestinationCreer[]): DestinationCreer[] {
  if (!possibles.includes(d)) return [...l];
  return l.includes(d) ? l.filter((x) => x !== d) : DESTINATIONS_CREER.filter((x) => x === d || l.includes(x));
}

export const PHRASES_CREER = {
  bulle: "Dis ce que tu penses. Ta figurine parle pour toi.",
  bulleFermer: "Compris",
  expliqueTitre: "Ta vidéo, sans ton visage",
  explique: ["📱 Tu filmes ce qui est devant toi.", "🗣️ Ta figurine parle à ta place, avec ta voix.", "🙈 On ne voit jamais ton visage."] as readonly string[],
  cestParti: "C’est parti",
  ou: "Où tu l’envoies ?",
  ouSous: "Tu peux en choisir plusieurs.",
  choix: {
    figurines: { e: "🎭", nom: "Dans Figurines", sous: "Le fil des figurines, pour tout le monde" },
    bande: { e: "🔥", nom: "À ta bande", sous: "Seulement dans le salon de ta bande" },
    proche: { e: "💌", nom: "À un proche", sous: "Seulement dans votre conversation" },
    ailleurs: { e: "↗", nom: "Ailleurs", sous: "WhatsApp, Story, TikTok…" },
  } as Record<DestinationCreer, { e: string; nom: string; sous: string }>,
  envoyer: (l: readonly DestinationCreer[], prenoms: readonly string[] = []) => (l.length ? `Envoyer · ${ouElleVa(l, prenoms)}` : "Choisis où l’envoyer"),
  partie: (l: readonly DestinationCreer[], prenoms: readonly string[] = []) => `✓ Elle est partie ${ouElleVa(l, prenoms)}.`,
  /** 💌 la feuille des proches */
  aQui: "À qui ?",
  sousProches: (prenoms: readonly string[]) => (prenoms.length ? `À ${enListe(prenoms)}` : "Seulement dans votre conversation"),
  cestBon: "C’est bon",
  aucunProche: "Tu n’as pas encore de proche avec qui tu te parles. Ajoute-en un depuis Proches.",
  chargeProches: "…",
  seulementConversation: "Elle n’est que dans votre conversation : ni dans le fil, ni ailleurs.",
  pasA: (prenoms: readonly string[]) => `Pas à ${enListe(prenoms)} : réessaie.`,
  ouvrirConversation: (prenom: string) => `Ouvrir la conversation avec ${prenom}`,
  retour: "Retour",
  partage: "Ma vidéo, avec ma figurine",
} as const;

/**
 * 🪧 (lot R8, maquette validée le 7 décembre 2026, onglet #r8) Trois façons, sur le même format : on parle (la figurine
 * parle pour soi), on écrit (elle tient une pancarte, sans micro), et des gags à toucher pendant qu'on filme. Le mode
 * arrive par l'adresse (`?mode=pancarte`, `?gags=1`) : depuis la carte toutes les cinq vidéos, et depuis « Répondre ».
 */
export type ModeCreer = "parler" | "pancarte";
export const MODES_CREER: readonly ModeCreer[] = ["parler", "pancarte"];
export const modeCreer = (x: unknown): ModeCreer => (x === "pancarte" ? "pancarte" : "parler");

/** La pancarte tenue dans la vidéo : courte, sur une ligne ou deux (le contrôle du texte, comme la pancarte de la salle). */
export const PANCARTE_VIDEO = { signes: 70 } as const;

/** Le texte d'une pancarte de vidéo, propre ; ou le refus (vide, trop long, une insulte) — relu comme la salle. */
export function pancarteVideo(brut: unknown): { texte: string } | { refus: string } {
  const texte = (typeof brut === "string" ? brut : "").replace(/\s+/g, " ").trim();
  if (!texte) return { refus: "elle est vide" };
  if ([...texte].length > PANCARTE_VIDEO.signes) return { refus: `${PANCARTE_VIDEO.signes} signes au plus` };
  const r = refusDuMessage(texte);
  return r ? { refus: r } : { texte };
}
/** Les pancartes d'une vidéo, au plus (on peut en changer pendant qu'on filme). */
export const PANCARTES_PAR_VIDEO = 6;

/** L'adresse de la caméra : une réponse, et la façon (parler, pancarte, avec les gags ouverts). */
export function adresseCreer(o: { reponse?: string; mode?: ModeCreer; gags?: boolean } = {}): string {
  const q = new URLSearchParams();
  if (o.reponse) q.set("reponse", o.reponse);
  if (o.mode === "pancarte") q.set("mode", "pancarte");
  if (o.gags) q.set("gags", "1");
  const s = q.toString();
  return `/collection/creer-video${s ? `?${s}` : ""}`;
}

/** Répondre au même format : parler, la pancarte ou les gags (la colonne de la vidéo, lot R7 revu le 7 décembre 2026). */
export const FACONS_REPONDRE = [
  { cle: "parler", e: "🎤", nom: "Parler" },
  { cle: "pancarte", e: "💭", nom: "Bulle" },
  { cle: "gags", e: "🎭", nom: "Gags" },
] as const;
export const adresseRepondre = (id: string, f: (typeof FACONS_REPONDRE)[number]["cle"]) =>
  adresseCreer({ reponse: id, mode: f === "pancarte" ? "pancarte" : "parler", gags: f === "gags" });

/**
 * 💭 (8 décembre 2026, le propriétaire : « plutôt une bulle BD, avec des petits ronds qui partent de la tête et arrivent sur
 * une grosse bulle où il y aura le texte : plus joli que cette pancarte tenue par rien ») la « pancarte » de « Créer » est
 * dessinée en bulle de pensée (`penseeSurLaFigurine`) ; sa clé reste `pancarte` (adresses, vidéos déjà publiées).
 */
export const PHRASES_R8 = {
  modes: { parler: "🎤 Parler", pancarte: "💭 Bulle" } as Record<ModeCreer, string>,
  sansVoix: "🔇 Sans ta voix : ta bulle parle",
  ecris: "Écris ta bulle",
  placePancarte: "Ce que tu as à dire…",
  ok: "OK",
  changer: "✎ Ma bulle",
  gags: "Gags",
  tetes: "Ses têtes",
  repondre: (prenom: string) => `Répondre à ${prenom}`,
  repondreSous: "Sur le même format : ta réponse se met à la suite de sa vidéo",
  colonne: { reagir: "Réagir", pancarte: "Pancarte", mot: "Un mot", camp: "Mon camp", repondre: "Répondre" },
  carteTitre: "＋ Crée ta vidéo avec ta figurine",
  carteSous: "Là où tu es : elle parle pour toi, pense tout haut dans une bulle, fait le clown",
  passer: "Glisse pour passer",
} as const;

/**
 * ＋ (lot R8) La carte « Crée ta vidéo avec ta figurine », dans le fil des vidéos du jour : toutes les cinq vidéos ; passée
 * (vue sans être touchée) trois fois de suite, elle ne revient plus que toutes les dix. La touchée remet le compte à zéro.
 */
export const CARTE_CREER = { toutesLes: 5, toutesLesLentement: 10, passeesAvantLentement: 3, cle: "clikme-carte-creer" } as const;
export const frequenceCarteCreer = (passees: number): number => (passees >= CARTE_CREER.passeesAvantLentement ? CARTE_CREER.toutesLesLentement : CARTE_CREER.toutesLes);
