/**
 * 🌅 LA SURPRISE DU MATIN (`docs/univers/album.md` § 31, maquette https://claude.ai/artifact/7h6mz5PdU48CEH8cADPKuv) : à sa première ouverture
 * du jour, un effet joué par son téléphone avec ses Mini-moi à lui. Ce que le téléphone et le serveur partagent ; les effets :
 * `src/app/m/matin/`. Rien ne se génère : 0 €.
 */
import { estRoleMini, type RoleMini } from "./mini-clikme";

/**
 * `joue` : qui y joue, un par place, d'abord celui qu'on préfère, sinon le suivant qu'il a. (Les marrants, « vieux », « bebe », « zombie »
 * et « diva », passent devant dès qu'il les a.)
 */
export const MATINS = [
  { cle: "casse", joue: [["zombie", "demon"]] },
  { cle: "buee", joue: [["vieux", "detective", "normal"]] },
  { cle: "geant", joue: [["bebe", "ange", "heros"]] },
  { cle: "etoiles", joue: [["bebe", "ange"], ["zombie", "demon"]] },
  { cle: "photos", joue: [["diva", "showman", "normal"]] },
  { cle: "immeuble", joue: [["vieux", "ange", "normal"]] },
  { cle: "voyage", joue: [["bebe", "heros", "normal"], ["zombie", "ange"], ["diva", "demon"]] },
] as const;
export type CleMatin = (typeof MATINS)[number]["cle"];
export const estUnMatin = (v: unknown): v is CleMatin => MATINS.some((m) => m.cle === v);

/** (« voyage » : retiré le 26 décembre 2026, il ne plaît pas au propriétaire ; il ne se joue plus que là où il est déjà parti.) */
const TOUR = MATINS.filter((m) => m.cle !== "voyage");
/** Le même pour tout le monde, un autre chaque jour ; il revient quand tous sont passés. */
export function matinDuJour(jour: string): CleMatin {
  const n = Math.floor(Date.parse(`${jour}T12:00:00Z`) / 86_400_000);
  return TOUR[Number.isFinite(n) ? n % TOUR.length : 0].cle;
}
/** Ceux de ses Mini-moi qui y jouent (jamais un cadenas) ; le même peut tenir deux places. */
export function quiJoue(cle: CleMatin, siens: readonly RoleMini[], principal: RoleMini): RoleMini[] {
  const places = MATINS.find((m) => m.cle === cle)!.joue as readonly (readonly string[])[];
  const pris: RoleMini[] = [];
  for (const envies of places) {
    const libres = siens.filter((r) => !pris.includes(r));
    pris.push(envies.flatMap((e) => libres.filter((r) => r === e))[0] ?? (libres.includes(principal) ? principal : (libres[0] ?? pris[0] ?? principal)));
  }
  return pris;
}

export const MOT_MATIN_MAX = 60;
/** Ce qui part : quel matin, qui y joue. */
export type Matin = { matin: CleMatin; roles: RoleMini[]; /** 🏢 le prénom de celui à qui il l'envoie, sur sa fenêtre */ pour?: string };
export const POUR_MAX = 12;
/** L'un de ceux qui jouent ; `clip` : son rire, s'il est déjà filmé (sinon son image : rien ne se filme ici). */
export type Acteur = { role: RoleMini; image: string; clip?: string };
/** Ce qu'en voit un téléphone. */
export type MatinPublic = { matin: CleMatin; acteurs: Acteur[]; pour?: string };

/** Reçu du téléphone, relu par le serveur : seulement des Mini-moi à lui. */
export function matinRecu(v: unknown, siens: readonly RoleMini[]): Matin | null {
  const x = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const roles = (Array.isArray(x.roles) ? x.roles : []).slice(0, 3).filter((r): r is RoleMini => estRoleMini(r) && siens.includes(r));
  const pour = typeof x.pour === "string" ? x.pour.normalize("NFC").replace(/[^\p{L}' -]/gu, "").trim().slice(0, POUR_MAX) : "";
  return estUnMatin(x.matin) && roles.length ? { matin: x.matin, roles, ...(pour ? { pour } : {}) } : null;
}
