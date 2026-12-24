// 🔗 L'aperçu d'une page qui n'a pas le sien (`lib/og/partage-serveur.ts`) : le même que l'accueil.
import { MARQUE } from "@/lib/marque";
import { APERCU_TYPE, apercuLeger } from "@/lib/og/apercu-leger";
import { OG_SIZE } from "@/lib/og/clikme-og";
import { apercuFixe } from "@/lib/og/partage-serveur";
import { imageDePartage } from "@/lib/og/scene-partage";

export const size = OG_SIZE;
export const contentType = APERCU_TYPE;
export const alt = `${MARQUE} : ton Mini-moi entre en scène`;

export default async function Image() {
  return apercuLeger(await imageDePartage(apercuFixe("accueil")), 84);
}
