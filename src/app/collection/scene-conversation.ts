/**
 * 🧭 LE MENU À 4, LOT L2 (`docs/univers/menu-a-4.md`) : la scène d'un proche et votre conversation se répondent.
 * · « 💬 Lui parler » sous sa scène (onglet Figurines) : votre conversation s'ouvre (`#proches`).
 * · « 🎭 Sa scène » dans la conversation : l'onglet Figurines s'ouvre, sur sa scène du jour (`#figurines`).
 * Rien ne se recharge : l'adresse change d'ancre, `ma-collection.tsx` montre la bonne vue.
 */
import { ouvrirConversation } from "./rituel";

/** L'événement qu'entend l'onglet Figurines : aller à la scène de cette clé (déjà montée, ou dès qu'elle l'est). */
export const EVENEMENT_ALLER_SCENE = "clikme-aller-scene";
let sceneAttendue = "";

/** « 💬 Lui parler » : votre conversation, dans « Vos conversations ». */
export function luiParler(cle: string) {
  ouvrirConversation(cle);
  window.location.hash = "proches";
}

/** « 🎭 Sa scène » : l'onglet Figurines, sur sa scène. */
export function allerASaScene(cle: string) {
  sceneAttendue = cle;
  window.location.hash = "figurines";
  window.dispatchEvent(new CustomEvent(EVENEMENT_ALLER_SCENE));
}

/** Pour l'onglet Figurines : la scène demandée (une fois). */
export function prendreSceneAttendue(): string {
  const c = sceneAttendue;
  sceneAttendue = "";
  return c;
}

/** (une lecture par proche et par minute au plus : la conversation se rouvre souvent) */
const deja = new Map<string, { le: number; oui: Promise<boolean> }>();
/** Ce proche a-t-il une scène aujourd'hui, que je peux voir ? (`GET /api/direct/scene?de=<clé>`) */
export function aUneScene(cle: string): Promise<boolean> {
  const d = deja.get(cle);
  if (d && Date.now() - d.le < 60_000) return d.oui;
  const oui = fetch(`/api/direct/scene?de=${encodeURIComponent(cle)}`, { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { scene?: boolean } | null) => j?.scene === true)
    .catch(() => false);
  deja.set(cle, { le: Date.now(), oui });
  return oui;
}
