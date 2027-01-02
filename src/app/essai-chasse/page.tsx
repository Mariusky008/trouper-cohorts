// 🏃 L'ESSAI « LA CHASSE » EN VRAIE RUE (demandé par le propriétaire le 2 janvier 2027 : « ok rajoute les 4 choses ») : une page d'essai,
// liée de nulle part et reliée à rien dans l'appli. Trois à six amis adultes, un lien, un quart d'heure dehors. Aucune IA, aucun
// serveur à nous, rien n'est gardé. Voir `docs/univers/chasse.md`.
import type { Metadata, Viewport } from "next";
import { EssaiChasse } from "./essai";

export const metadata: Metadata = { title: "La Chasse — essai", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#120a1c" };

export default async function PageEssaiChasse({ searchParams }: { searchParams: Promise<{ s?: string | string[] }> }) {
  const { s } = await searchParams;
  const code = typeof s === "string" && /^[a-z0-9]{8,16}$/.test(s) ? s : null;
  return <EssaiChasse code={code} />;
}
