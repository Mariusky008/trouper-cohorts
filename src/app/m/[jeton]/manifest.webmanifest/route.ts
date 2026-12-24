// 📲 LE MANIFESTE DU PETIT CLIKME (`docs/univers/album.md` § 19) : posé sur l'écran d'accueil, il s'ouvre chez lui, par son lien.
// Sur iPhone, l'appli posée n'a pas la mémoire de Safari : c'est cette adresse qui lui rend son Mini-moi. `id` : une seule appli par
// téléphone, quel que soit le lien.
import { JETON_MINI, miniAllumee } from "@/lib/direct/mini-clikme";

export async function GET(_: Request, { params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  if (!miniAllumee() || !JETON_MINI.test(jeton)) return new Response(null, { status: 404 });
  const manifeste = {
    name: "ClikMe",
    short_name: "ClikMe",
    description: "Mon Mini-moi, et mes messages.",
    id: "/m",
    start_url: `/m/${jeton}`,
    scope: "/m",
    display: "standalone",
    background_color: "#160d1f",
    theme_color: "#160d1f",
    icons: [
      { src: "/direct/icone-autour.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/direct/icone-autour-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/direct/icone-autour-masquable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifeste), { headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "private, no-store" } });
}
