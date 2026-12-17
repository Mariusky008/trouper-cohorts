/**
 * 🚶 « UNE BALADE » (lot AB2 ; `docs/univers/ange-demon.md`, lot AB ; maquette https://claude.ai/artifact/45hPi3HdkFF4hjTogpFuFh
 * validée le 17 décembre 2026). Un choix de ＋ Créer : on filme sa rue en marchant (caméra de derrière), et son ange, son
 * démon ou sa figurine marchent dedans. Avant de filmer, un duo ; pendant, un toucher sur l'image fait disparaître l'un dans
 * un « pouf » et l'autre débarque. Tout se voit en direct (les effets sont dessinés par le téléphone). FICHIER PARTAGÉ.
 */
export type Perso = "moi" | "ange" | "demon";
export type Duo = "ad" | "md" | "ma" | "m";
export type Allure = "marche" | "dos";

/** Les quatre duos, dans l'ordre de la maquette ; « Ange + démon » d'abord (celui qui raconte la meilleure histoire). */
export const DUOS: readonly { cle: Duo; persos: readonly Perso[]; nom: string; aria: string }[] = [
  { cle: "ad", persos: ["ange", "demon"], nom: "😇 + 😈", aria: "Mon ange et mon démon" },
  { cle: "md", persos: ["moi", "demon"], nom: "🙂 + 😈", aria: "Moi et mon démon" },
  { cle: "ma", persos: ["moi", "ange"], nom: "🙂 + 😇", aria: "Moi et mon ange" },
  { cle: "m", persos: ["moi"], nom: "🙂 seul", aria: "Moi seul" },
];

/** Les rushes de l'ange et du démon qui marchent (jeu « balade » de la fabrique, `ange-demon-fabrique-serveur.ts`). */
export const CLES_BALADE = ["ange-marche", "ange-dos", "demon-marche", "demon-dos"] as const;

/** Le rush d'un personnage : sa figurine reprend ses rushes « marche » et « dos » déjà tournés. */
export const planBalade = (p: Perso, a: Allure): string => (p === "moi" ? a : `${p}-${a}`);

/** Un duo est possible quand chacun de ses personnages a ses deux rushes. */
export const duoPossible = (d: Duo, faits: readonly string[]): boolean =>
  (DUOS.find((x) => x.cle === d)?.persos ?? []).every((p) => (["marche", "dos"] as const).every((a) => faits.includes(planBalade(p, a))));

/** Le temps du « pouf » quand l'autre débarque (ms). */
export const POUF_MS = 700;
/** Un toucher (et pas un glisser) : au plus tant de temps (ms) et de pixels. */
export const TOUCHER = { ms: 300, px: 14 } as const;

export const PHRASES_BALADE = {
  titre: "🚶 Une balade",
  qui: "Qui marche dans ta rue ?",
  allure: { marche: "Vers moi", dos: "Devant, de dos" } as Record<Allure, string>,
  toucher: "Touche l'image : l'autre débarque",
  seul: "Toi seul : pas de bascule",
  bientot: "Ton ange et ton démon apprennent encore à marcher : en attendant, c'est toi qui te balades.",
  badge: { moi: "🙂 Toi", ange: "😇 Ton ange", demon: "😈 Ton démon" } as Record<Perso, string>,
} as const;
