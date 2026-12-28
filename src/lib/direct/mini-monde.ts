/**
 * 🌤️ VOTRE MONDE À DEUX (`docs/univers/album.md` § 20, maquette https://claude.ai/artifact/PmkZ44Ki5xk44vCfFyP3zH) : le haut d'une
 * conversation, où les deux Mini-moi sont assis, est le même chez les deux. L'un change le ciel, pose une attention ; l'autre le
 * voit changer en ouvrant. Gratuit : tout est fait d'avance, rien ne se génère. Ici : la forme. Le serveur : `mini-amis-serveur.ts`
 * (le monde est le dernier message « ciel » de leur conversation) ; à l'écran : `src/app/m/monde.tsx`.
 */
import { DECORS, decorDe } from "./mini-decors";
import type { RoleMini } from "./mini-clikme";

/** Le ciel, les films, les crédits et le cadeau : ouverts à tous (le propriétaire, 25 décembre 2026, 16 h 20). `false` : tout se referme. */
export const MONDE_OUVERT = true as boolean;

type Fond = { cle: string; nom: string; sorte: "ciel" | "lieu"; /** l'image, et sa boucle muette s'il y en a une */ image: string; film?: string; /** la couleur sous les messages */ sol: string; /** posée sur les Mini-moi */ lumiere: string; /** un ciel : posée sur leur nuage */ nuage?: string; /** un lieu : le devant du rebord où ils sont assis (son dessus est au bas de l'image) */ muret?: string };
const OMBRE = "drop-shadow(0 4px 4px #0006)";
const ciel = (cle: string, nom: string, sol: string, lumiere: string, nuage = "none") => ({ cle, nom, sorte: "ciel" as const, image: "/mini/decors/ange.jpg", film: "/mini/decors/ange.mp4", sol, lumiere: `${lumiere} ${OMBRE}`.trim(), nuage });
const filme = (cle: string, nom: string, role: keyof typeof DECORS, sol: string) => ({ cle, nom, sorte: "lieu" as const, image: `/mini/decors/${role}.jpg`, film: `/mini/decors/${role}.mp4`, sol, lumiere: DECORS[role].lumiere, muret: `/mini/decors/${role}-muret.webp` });
const peint = (cle: string, nom: string, sol: string, lumiere: string) => ({ cle, nom, sorte: "lieu" as const, image: `/mini/mondes/${cle}.jpg`, sol, lumiere: `${lumiere} ${OMBRE}`, muret: `/mini/mondes/${cle}-muret.webp` });
export const FONDS = [
  ciel("soleil", "Soleil", "#27486f", "brightness(1.04)"),
  ciel("couchant", "Soir doux", "#5a2743", "sepia(.22) saturate(1.2)", "sepia(.45) saturate(1.7) hue-rotate(-18deg)"),
  ciel("etoiles", "Étoiles", "#17134a", "brightness(.82) saturate(.85) hue-rotate(8deg)", "brightness(.55) saturate(.6) hue-rotate(190deg)"),
  ciel("arc", "Arc-en-ciel", "#2b4d6f", ""),
  ciel("neige", "Neige", "#3a4d6b", "brightness(.98) saturate(.88)"),
  ciel("pluie", "Pluie", "#1b2440", "brightness(.84) saturate(.8)", "brightness(.62) saturate(.5)"),
  ciel("orage", "Orage", "#141a30", "brightness(.74) saturate(.72)", "brightness(.5) saturate(.4)"),
  filme("ville", "New York", "heros", "#101528"),
  peint("plage", "La plage", "#2c2a35", "brightness(.94) sepia(.12)"),
  peint("lune", "La Lune", "#14151b", "brightness(.94) saturate(.95)"),
  peint("toit", "Sur le toit", "#16263c", "brightness(.88)"),
  filme("pont", "Le pont", "normal", "#4a3038"),
  peint("tokyo", "Tokyo", "#1a1214", "brightness(.92) saturate(1.1)"),
  filme("volcan", "Volcan", "demon", "#2d0f12"),
  filme("theatre", "Théâtre", "showman", "#3d0a14"),
  filme("rue", "Vieille rue", "detective", "#21170f"),
  peint("espace", "L’espace", "#0c1420", "brightness(.9)"),
] as const satisfies readonly Fond[];
export type CleFond = (typeof FONDS)[number]["cle"];
export const fondDuMonde = (cle: unknown): (Fond & { cle: CleFond }) | null => FONDS.find((f) => f.cle === cle) ?? null;

/** Le fond où ce Mini-moi est assis tant qu'on n'en a pas choisi un autre. */
export const fondDuRole = (role: RoleMini): CleFond => FONDS.find((f) => f.image === decorDe(role).image)!.cle;
/** 💌 Les décors d'un message à un ami (`album.md` § 34), dans l'ordre où l'on glisse de l'un à l'autre. */
export const FONDS_LETTRE: { cle: CleFond; nom: string }[] = [
  { cle: "pont", nom: "Le pont" },
  { cle: "soleil", nom: "Les nuages" },
  { cle: "plage", nom: "La plage" },
  { cle: "toit", nom: "Sur le toit" },
  { cle: "ville", nom: "New York" },
  { cle: "tokyo", nom: "Tokyo" },
  { cle: "lune", nom: "La Lune" },
  { cle: "espace", nom: "L’espace" },
  { cle: "volcan", nom: "Le volcan" },
  { cle: "theatre", nom: "Le théâtre" },
  { cle: "rue", nom: "Vieille rue" },
];

/** 🎁 Les attentions : une de chaque sorte à la fois. */
export const OBJETS = [
  { cle: "tasse", nom: "Chocolat" },
  { cle: "bouquet", nom: "Fleurs" },
  { cle: "gateau", nom: "Gâteau" },
] as const;
export const AIRS = [
  { cle: "coeurs", nom: "Cœurs" },
  { cle: "ballons", nom: "Ballons" },
  { cle: "lucioles", nom: "Lucioles" },
] as const;
/** (des musiques de l'appli : `public/collection/musiques/SOURCES.md`) */
export const MUSIQUES = [
  { cle: "douce", nom: "Musique douce", src: "/collection/musiques/amour.mp3" },
  { cle: "gaie", nom: "Musique gaie", src: "/collection/musiques/joie.mp3" },
  { cle: "drole", nom: "Musique drôle", src: "/collection/musiques/grimace.mp3" },
] as const;
/** Un petit mot accroché au-dessus d'eux. */
export const PETIT_MOT_MAX = 40;

type Cle<T extends readonly { cle: string }[]> = T[number]["cle"];
/** `fond` vide : le décor de celui qui regarde, comme avant. */
export type Monde = { fond: CleFond | ""; objet?: Cle<typeof OBJETS>; air?: Cle<typeof AIRS>; musique?: Cle<typeof MUSIQUES>; mot?: string };
/** Ce qu'il voit : le monde, qui l'a changé en dernier, et celui d'avant (pour le voir changer, la première fois). */
export type MondePublic = { id: string; moi: boolean; neuf: boolean; la: Monde; avant: Monde | null };

/** Leur monde, dans le décor choisi avec la lettre tant qu'aucun des deux n'en a posé un autre. */
export const dansSonDecor = (la: Monde | null, fond?: CleFond): Monde | null => (fond && !la?.fond ? { ...la, fond } : la);

const dans = <T extends readonly { cle: string }[]>(l: T, v: unknown): Cle<T> | undefined => l.find((x) => x.cle === v)?.cle;
/** Ce que son téléphone a envoyé, remis en ordre (vide : le monde redevient comme avant). */
export function mondeRecu(v: unknown, court: (v: unknown, max: number) => string): Monde {
  const x = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const [objet, air, musique, mot] = [dans(OBJETS, x.objet), dans(AIRS, x.air), dans(MUSIQUES, x.musique), court(x.mot, PETIT_MOT_MAX)];
  return { fond: fondDuMonde(x.fond)?.cle ?? "", ...(objet ? { objet } : {}), ...(air ? { air } : {}), ...(musique ? { musique } : {}), ...(mot ? { mot } : {}) };
}
export const memeMonde = (a: Monde | null, b: Monde | null) => (["fond", "objet", "air", "musique", "mot"] as const).every((k) => (a?.[k] ?? "") === (b?.[k] ?? ""));
/** Ce qui a changé depuis celui d'avant (rien : seulement le Mini-moi qu'il y met, § 28). */
export type Change = "ciel" | "attention" | "role";
export const ceQuiChange = (avant: Monde | null, la: Monde): Change => (memeMonde(avant, la) ? "role" : (avant?.fond ?? "") !== la.fond ? "ciel" : "attention");
const EN_ROLE: Record<RoleMini, string> = { normal: "au naturel", ange: "en Ange", demon: "en Démon", heros: "en Héros", super: "en Super Mini-moi", detective: "en Détective", showman: "en Showman", vieux: "à 80 ans", bebe: "en bébé", zombie: "en zombie", diva: "en diva" };
/** « Tu as changé votre ciel » ; « (Léo) a changé votre ciel » ; « (Léo) arrive en Démon ». */
export const mondeEnMots = (moi: boolean, quoi: Change, role: RoleMini = "normal") => (quoi === "role" ? `${moi ? "Tu arrives" : "arrive"} ${EN_ROLE[role]}` : `${moi ? "Tu as" : "a"} ${quoi === "ciel" ? "changé votre ciel" : "ajouté une attention"}`);
