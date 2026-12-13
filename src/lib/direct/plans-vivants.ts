/**
 * 🟩 SES PLANS VIVANTS (11 décembre 2026, maquette validée https://claude.ai/artifact/EMaNmnbLTJwE88HtguJvWF) : ses rushes
 * tournés sur fond vert, tels que ＋ Créer les propose (la caméra du studio, le montage « Avec mes rushes »). Quand sa voix
 * parle, la figurine passe sur un plan « qui parle » (`PLANS_QUI_PARLENT`, décidé par le propriétaire), puis revient.
 * FICHIER PARTAGÉ (navigateur et serveur).
 * 🛍️ (lot B3 de la boutique, `docs/univers/boutique.md`) Après les douze, les rushes des packs achetés et tournés
 * (`PLANS_DES_PACKS`) : ＋ Créer ne montre que ceux que `/api/direct/mes-rushes` rend.
 */
import { PACKS } from "./boutique";

const PLANS_DE_BASE: readonly { cle: string; e: string; nom: string }[] = [
  { cle: "marche", e: "🚶", nom: "Arrive" },
  { cle: "debout", e: "🗣️", nom: "Parle" },
  { cle: "g34", e: "👈", nom: "De ¾" },
  { cle: "d34", e: "👉", nom: "Accuse" },
  { cle: "rit", e: "😂", nom: "Rit" },
  { cle: "larmes", e: "🤣", nom: "Pleure de rire" },
  { cle: "choc", e: "😱", nom: "Choqué" },
  { cle: "hurle", e: "😫", nom: "Hurle" },
  { cle: "malin", e: "😏", nom: "Fait le malin" },
  { cle: "cache", e: "🙈", nom: "Se cache" },
  { cle: "dos", e: "🔙", nom: "Part de dos" },
  { cle: "part", e: "🚪", nom: "Se lève et part" },
];
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** 💬 `mot` : l'expression d'un rush du pack « Ça se dit », mise d'office dans sa bulle quand on le choisit. */
export const PLANS_DES_PACKS: readonly { cle: string; e: string; nom: string; pack: string; mot?: string }[] = PACKS.flatMap((p) =>
  p.rushes.map((r) => ({ cle: r.cle, e: r.e, nom: r.mot ?? majuscule(r.nom), pack: p.cle, ...(r.mot ? { mot: r.mot } : {}) })),
);
export const PLANS_VIVANTS: readonly { cle: string; e: string; nom: string; mot?: string }[] = [...PLANS_DE_BASE, ...PLANS_DES_PACKS];
export const PLANS_QUI_PARLENT = ["debout", "g34", "d34"] as const;
/** (dans l'image d'un rush : la figurine fait 85 % de la hauteur, ses pieds à 93 %, comme dans la scène du jour) */
export const FIG_DANS_LE_RUSH = { haut: 0.85, pieds: 0.93 } as const;
export type RushVivant = { cle: string; video: string; debut?: number; fin?: number };
/** Le montage « Avec mes rushes » : six plans au plus, trois secondes chacun (18 s ; 20 s au plus, décidé). */
export const MONTAGE_RUSHES = { plansMax: 6, parPlan: 3, secondesMax: 20, bulle: 60 } as const;
export const nomDuPlan = (cle: string) => PLANS_VIVANTS.find((p) => p.cle === cle) ?? null;
