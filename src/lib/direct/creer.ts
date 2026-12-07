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

export type DestinationCreer = "figurines" | "bande" | "ailleurs";
export const DESTINATIONS_CREER: readonly DestinationCreer[] = ["figurines", "bande", "ailleurs"];

/** Les clés du téléphone : la bulle vue, les trois lignes lues. */
export const CLES_CREER = { bulle: "clikme-creer-bulle", explique: "clikme-creer-explique" } as const;

const MOTS: Record<DestinationCreer, string> = { figurines: "dans Figurines", bande: "à ta bande", ailleurs: "ailleurs" };
/** « dans Figurines, à ta bande et ailleurs », dans l'ordre des choix ; rien sans choix. */
export function ouElleVa(l: readonly DestinationCreer[]): string {
  const m = DESTINATIONS_CREER.filter((d) => l.includes(d)).map((d) => MOTS[d]);
  return m.length <= 1 ? (m[0] ?? "") : `${m.slice(0, -1).join(", ")} et ${m[m.length - 1]}`;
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
    ailleurs: { e: "↗", nom: "Ailleurs", sous: "WhatsApp, Story, TikTok…" },
  } as Record<DestinationCreer, { e: string; nom: string; sous: string }>,
  envoyer: (l: readonly DestinationCreer[]) => (l.length ? `Envoyer · ${ouElleVa(l)}` : "Choisis où l’envoyer"),
  partie: (l: readonly DestinationCreer[]) => `✓ Elle est partie ${ouElleVa(l)}.`,
  partage: "Ma vidéo, avec ma figurine",
} as const;
