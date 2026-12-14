import { readFileSync } from "fs";
import { join } from "path";

// 📦 LIRE UN FICHIER DE `public/` SUR LE DISQUE DU SERVEUR, SANS EMPORTER TOUT `public/` DANS LES FONCTIONS.
//
// Écrit `readFileSync(join(process.cwd(), "public", chemin))` avec un chemin calculé à l'exécution, le traçage de
// Next ne sait pas quel fichier sera lu : il emportait alors TOUT `public/` (environ 100 Mo) dans chaque fonction qui
// importe ce code, même de loin. Le 14 décembre 2026, 32 routes le faisaient, à chaque déploiement : c'est ce qui a
// rempli les 10 Go de « Functions Storage » de l'offre gratuite de Vercel.
//
// Ici, la racine vient d'une variable d'environnement (absente d'ordinaire : on retombe sur `process.cwd()`). Le
// traçage ne peut pas l'évaluer, donc il n'emporte rien de lui-même. CE QU'UNE ROUTE LIT DOIT ALORS ÊTRE DÉCLARÉ
// À `outputFileTracingIncludes` (`next.config.ts`), route par route. Sinon le fichier manque en production
// seulement. `scripts/verifier-traces.mjs` vérifie dans la CI qu'aucune fonction n'emporte plus `public/` en bloc.
const RACINE = process.env.CLIKME_RACINE_SERVEUR || process.cwd();

/** Le contenu d'un fichier de `public/`, par son chemin public (« /direct/… » ou « direct/… »). */
export function lireFichierPublic(chemin: string): Buffer {
  return readFileSync(join(RACINE, "public", chemin.replace(/^\//, "")));
}
