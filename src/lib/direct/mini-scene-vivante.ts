/**
 * 🎭 LA SCÈNE JOUE CE QUI S'ÉCRIT (`docs/univers/album.md` § 35, maquette https://claude.ai/artifact/VFtUMpyP81wPEYUrXDARjP) : « bonjour »
 * fait lever le soleil, « bonne nuit » fait monter la lune, « je suis crevé » l'endort. Ici : les ciels et leur lumière. Ce que dit une
 * phrase : `mini-mots.ts` ; ce qui se joue : `src/app/m/scene-vivante.tsx`.
 */
import type { CleFond, Monde } from "./mini-monde";

export type EtatCiel = "jour" | "aube" | "nuit" | "pluie" | "orage" | "neige" | "chaud" | "rouge" | "arc";
type Couleur = [number, number, number];
type Voile = [number, number, number, number];
/** `mul` : la teinte de tout le ciel ; `haut`, `bas` : un voile et sa force ; `sat` : ses couleurs. */
export type Peinture = { mul: Couleur; haut: Voile; bas: Voile; sat: number; etoiles?: number; arc?: number };
/** `lumiere`, `nuage` : posées sur les Mini-moi et sur leur nuage ; `sol` : la couleur sous les messages ; `lieu` : la teinte d'un vrai lieu (rien : il garde la sienne). */
type Etat = { peinture: Peinture; lumiere: string; nuage: string; sol: string; lieu?: string; /** celui qui y ressemble, quand le téléphone ne sait pas peindre */ fond: CleFond };
const JOUR: Peinture = { mul: [1, 1, 1], haut: [0.36, 0.6, 0.95, 0.12], bas: [1, 0.9, 0.8, 0], sat: 1 };
export const ETATS: Record<EtatCiel, Etat> = {
  jour: { peinture: JOUR, lumiere: "brightness(1.04)", nuage: "none", sol: "#27486f", fond: "soleil" },
  aube: { peinture: { mul: [1, 0.7, 0.62], haut: [0.34, 0.17, 0.42, 0.55], bas: [1, 0.56, 0.3, 0.42], sat: 1.1 }, lumiere: "sepia(.25) saturate(1.3) hue-rotate(-8deg)", nuage: "sepia(.45) saturate(1.7) hue-rotate(-18deg)", sol: "#5a2743", lieu: "linear-gradient(#c98ab0,#ffb27c)", fond: "couchant" },
  nuit: { peinture: { mul: [0.2, 0.22, 0.5], haut: [0.02, 0.03, 0.13, 0.8], bas: [0.2, 0.18, 0.45, 0.25], sat: 0.8, etoiles: 1 }, lumiere: "brightness(.76) saturate(.85) hue-rotate(8deg)", nuage: "brightness(.55) saturate(.6) hue-rotate(190deg)", sol: "#17134a", lieu: "linear-gradient(#2a3170,#5c62a6)", fond: "etoiles" },
  pluie: { peinture: { mul: [0.46, 0.53, 0.66], haut: [0.1, 0.14, 0.23, 0.62], bas: [0.26, 0.32, 0.42, 0.4], sat: 0.3 }, lumiere: "brightness(.84) saturate(.8)", nuage: "brightness(.62) saturate(.5)", sol: "#1b2440", lieu: "linear-gradient(#7d8aa3,#a3adc0)", fond: "pluie" },
  orage: { peinture: { mul: [0.27, 0.31, 0.45], haut: [0.05, 0.06, 0.13, 0.75], bas: [0.14, 0.17, 0.28, 0.5], sat: 0.25 }, lumiere: "brightness(.74) saturate(.72)", nuage: "brightness(.45) saturate(.4)", sol: "#141a30", lieu: "linear-gradient(#4d587a,#7c86a4)", fond: "orage" },
  neige: { peinture: { mul: [0.86, 0.92, 1], haut: [0.42, 0.53, 0.68, 0.6], bas: [0.83, 0.89, 0.96, 0.5], sat: 0.2 }, lumiere: "brightness(.98) saturate(.88)", nuage: "brightness(1.02) saturate(.6)", sol: "#3a4d6b", lieu: "linear-gradient(#c3cfe2,#e6edf8)", fond: "neige" },
  chaud: { peinture: { mul: [1.06, 0.92, 0.68], haut: [1, 0.62, 0.24, 0.3], bas: [1, 0.75, 0.4, 0.35], sat: 1.15 }, lumiere: "sepia(.2) saturate(1.3) brightness(1.06)", nuage: "sepia(.35) saturate(1.5)", sol: "#7a4222", lieu: "linear-gradient(#ffc27a,#ffdba4)", fond: "couchant" },
  rouge: { peinture: { mul: [0.72, 0.34, 0.34], haut: [0.24, 0.04, 0.08, 0.7], bas: [0.8, 0.22, 0.12, 0.45], sat: 0.9 }, lumiere: "brightness(.9) sepia(.3) saturate(1.7) hue-rotate(-28deg)", nuage: "brightness(.62) sepia(.6) saturate(2.2) hue-rotate(-42deg)", sol: "#3e121e", lieu: "linear-gradient(#a34048,#e08a76)", fond: "couchant" },
  arc: { peinture: { ...JOUR, mul: [0.74, 0.82, 0.92], haut: [0.34, 0.48, 0.66, 0.45], bas: [0.9, 0.88, 0.86, 0.1], arc: 1 }, lumiere: "none", nuage: "brightness(.95)", sol: "#2b4d6f", fond: "arc" },
};
const DU_FOND: Partial<Record<CleFond, EtatCiel>> = { soleil: "jour", couchant: "aube", etoiles: "nuit", arc: "arc", neige: "neige", pluie: "pluie", orage: "orage" };
/** Le ciel choisi par eux ; `null` : un vrai lieu. */
export const cielDuFond = (fond: Monde["fond"]): EtatCiel | null => DU_FOND[fond as CleFond] ?? null;
/** Dans ces lieux-là, on voit assez de ciel pour y mettre le soleil ou la lune (où, en pour cent du décor). Ailleurs : seulement la lumière. */
export const ASTRE_DU_LIEU: Partial<Record<CleFond, { x: number; y: number }>> = { pont: { x: 84, y: 34 }, plage: { x: 82, y: 32 }, ville: { x: 84, y: 30 }, toit: { x: 15, y: 34 } };
/** 🌃 Ceux dont l'image est prise la nuit. */
export const LIEUX_DE_NUIT: readonly string[] = ["ville", "toit", "tokyo"];
/** ✈️ « On part à la mer ? » */
export const LIEUX_DU_VOYAGE: readonly (readonly [RegExp, CleFond])[] = [
  [/tokyo|japon|ramen|sushi/, "tokyo"],
  [/new york|amerique/, "ville"],
  [/\blune\b/, "lune"],
  [/espace|fusee|🚀/u, "espace"],
  [/./, "plage"],
];
