// 🎙️ L'ESSAI « LE LIVE ENTRE DEUX MINI-MOI » (demandé par le propriétaire le 28 décembre 2026 : « je ne suis pas sûr que ça
// marche très bien, que ça ne bugue pas et que la bouche soit vraiment synchro »). Une page d'essai, liée de nulle part et
// reliée à rien dans l'appli, à ouvrir sur deux vrais téléphones : chacun choisit un Mini-moi, on se parle, et le Mini-moi
// de celui qui parle bouge la bouche avec sa vraie voix. Aucune IA, rien n'est enregistré. Voir `docs/univers/live.md`.
import type { Metadata, Viewport } from "next";
import { EssaiLive } from "./essai";

export const metadata: Metadata = { title: "Le live entre Mini-moi — essai", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d1020" };

export default async function PageEssaiLive({ searchParams }: { searchParams: Promise<{ s?: string | string[] }> }) {
  const { s } = await searchParams;
  const code = typeof s === "string" && /^[a-z0-9]{8,16}$/.test(s) ? s : null;
  return <EssaiLive code={code} />;
}
