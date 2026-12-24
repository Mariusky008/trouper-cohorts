import { lireFichierPublic } from "@/lib/fichier-public";

/** Une image de `public/`, ou rien : un aperçu incomplet vaut mieux qu'un aperçu qui échoue. */
export function duDepot(chemin: string): Buffer | null {
  try {
    return lireFichierPublic(chemin);
  } catch {
    return null;
  }
}
