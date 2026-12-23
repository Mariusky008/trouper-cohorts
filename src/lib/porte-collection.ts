/**
 * 🚪 L'ANCIENNE APPLI, MISE DE CÔTÉ (le propriétaire, 23 décembre 2026, `docs/accueil.md`) : clikme.fr mène à la nouvelle appli
 * (`/m`). L'ancienne (`/collection`) n'est pas effacée : on y entre par `clikme.fr/ancien`.
 *
 * `/collection` tout court mène donc à la nouvelle, SAUF pour qui a déjà affaire à l'ancienne : il y a son compte, il est entré
 * par `/ancien`, son adresse porte quelque chose (une invitation, une notification), ou il vient d'une de ses pages partagées
 * (une bande, une scène, un post). Celui-là garde l'ancienne sur ce téléphone.
 */
import { COOKIE_ANCIENNE, COOKIE_HABITANT } from "./cookies-appli";

export function porteCollection(o: { chemin: string; requete: string; cookie: (nom: string) => boolean; vientDe: string | null; hote: string; ouverte: boolean }): "nouvelle" | "ancienne" | "passer" {
  if (o.chemin !== "/collection" || o.ouverte || o.cookie(COOKIE_ANCIENNE) || o.cookie(COOKIE_HABITANT)) return "passer";
  if (o.requete.length > 1) return "ancienne";
  try {
    const de = new URL(o.vientDe ?? "");
    if (de.host === o.hote && de.pathname !== "/" && de.pathname !== "/accueil" && !/^\/m(\/|$)/.test(de.pathname)) return "ancienne";
  } catch {
    /* (il l'a tapée, ou on ne sait pas d'où il vient) */
  }
  return "nouvelle";
}
