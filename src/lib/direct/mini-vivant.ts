/**
 * 🫁 SON MINI-MOI VIVANT DANS « MOI » (`docs/univers/album.md` § 10.3) : deux rushes muets de 3 s, assis, sur fond vert : il
 * écoute, il parle. Fabriqués une seule fois par rôle, quand il ouvre sa page « Moi ». Sans eux, son image assise respire.
 * Ici : la forme. Le serveur : `mini-vivant-serveur.ts`.
 */
import type { RoleMini } from "./mini-clikme";

/**
 * 💶 Chaque Mini-moi filmé coûte ≈ 0,15 $ (deux rushes à 0,076 $) : éteint tant que le propriétaire n'a pas redit oui pour la
 * première dépense. Éteint, rien ne se commande. Allumé, il faut encore que l'album soit ouvert pour ce petit ClikMe.
 *
 * « essai » (le propriétaire, 23 décembre 2026 : « Oui, un seul rôle d'abord ») : rien ne part tout seul ; un bouton « Donne-lui
 * vie » le filme, pour UN Mini-moi et UN rôle en tout (`_essai-vivant.json`), puis le bouton disparaît pour tout le monde.
 */
const MOI_VIVANT = "essai" as "non" | "essai" | "tous";
/** (`CLIKME_MOI_VIVANT` = 1 et `CLIKME_MOI_VIVANT_ESSAI` = un carnet : pour les essais automatiques.) */
export const modeVivant = (carnet: string) => (process.env.CLIKME_MOI_VIVANT_ESSAI === carnet ? "essai" : process.env.CLIKME_MOI_VIVANT === "1" ? "tous" : MOI_VIVANT);

/** Raté deux fois : on n'insiste pas (ni ne repaie), son image assise suffit. */
export const ESSAIS_VIVANT = 2;
export const CLIPS_VIVANT = {
  ecoute:
    "Seated on the edge of the invisible green cube, legs dangling, the figurine faces the camera and listens with a warm closed-mouth smile: it breathes, blinks naturally, tilts its head slightly to one side, gives a tiny nod, gently swings its feet, then comes back to its starting pose. Mouth closed the whole time.",
  parle:
    "Seated on the edge of the invisible green cube, legs dangling, the figurine faces the camera and tells a funny story: its mouth opens and closes clearly as if talking (no sound), lively eyebrows, small natural hand gestures close to the body, then comes back to its starting pose.",
} as const;
export type ClipVivant = keyof typeof CLIPS_VIVANT;
export const CLES_VIVANT = Object.keys(CLIPS_VIVANT) as ClipVivant[];

/** Dans le carnet. `boite` : où il est dans l'image de départ (gauche, haut, largeur, hauteur, de 0 à 1). */
export type VieMini = { etat: "tourne" | "pret" | "rate"; le: string; essais: number; boite: [number, number, number, number] };
/** Ce que voit son téléphone, une fois ses deux rushes prêts. */
export type ViePublique = { role: RoleMini; ecoute: string; parle: string; marge: number; boite: VieMini["boite"] };
