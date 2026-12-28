/**
 * 🌇 LE DÉCOR DE CHAQUE MINI-MOI (`docs/univers/album.md` § 10, demandé par le propriétaire le 23 décembre 2026) : il se met
 * tout seul avec le rôle, le même pour tout le monde. Dans `public/mini/decors/` : `<rôle>.mp4` (une boucle muette de 8 s),
 * `<rôle>.jpg` (son image fixe, dessous), `<rôle>-flou.webp` (derrière toute la page),
 * `<rôle>-muret.webp` (le devant du muret où il est assis, sous l'arête). Faits une fois, sans IA à l'usage.
 */
import type { RoleAPart, RoleMini } from "./mini-clikme";

export const DECORS: Record<Exclude<RoleMini, RoleAPart>, { nom: string; /** la couleur de sa lumière */ lueur: string; /** posée sur son Mini-moi */ lumiere: string; }> = {
  normal: { nom: "Le pont, au couchant", lueur: "#ffc08a", lumiere: "sepia(.16) saturate(1.12) drop-shadow(0 5px 5px #0007)" },
  ange: { nom: "Un nuage, en plein ciel", lueur: "#ffe2ad", lumiere: "brightness(1.04) sepia(.07) drop-shadow(0 4px 4px #6d567a90)" },
  demon: { nom: "Le volcan", lueur: "#ff8a4a", lumiere: "brightness(.92) contrast(1.06) sepia(.18) saturate(1.35) drop-shadow(0 -1px 5px #ff6a1f99) drop-shadow(0 5px 5px #0009)" },
  heros: { nom: "La ville, la nuit", lueur: "#9cc0ff", lumiere: "brightness(.94) saturate(1.08) drop-shadow(0 -1px 5px #6aa0ff80) drop-shadow(0 5px 5px #0009)" },
  detective: { nom: "La rue, sous la pluie", lueur: "#ffcf8f", lumiere: "brightness(.9) contrast(1.05) saturate(.92) drop-shadow(0 -1px 4px #ffc98a70) drop-shadow(0 5px 5px #0009)" },
  showman: { nom: "La scène", lueur: "#ffd27a", lumiere: "brightness(1.05) saturate(1.1) drop-shadow(0 -1px 6px #ffd98a90) drop-shadow(0 5px 6px #0009)" },
};
/** 🤡🌟 Ceux à part jouent dans le décor d'un autre. */
const CHEZ: Record<RoleAPart, keyof typeof DECORS> = { super: "normal", vieux: "normal", bebe: "normal", zombie: "detective", diva: "showman" };
export const decorDe = (r: RoleMini) => {
  const role = r in CHEZ ? CHEZ[r as RoleAPart] : (r as keyof typeof DECORS);
  return { ...DECORS[role], film: `/mini/decors/${role}.mp4`, image: `/mini/decors/${role}.jpg`, flou: `/mini/decors/${role}-flou.webp`, muret: `/mini/decors/${role}-muret.webp` };
};
/** Le nuage où l'Ange est assis (il flotte avec lui). */
export const NUAGE = "/mini/decors/nuage.webp";
