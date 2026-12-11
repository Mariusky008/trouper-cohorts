// 🛍️ LA BOUTIQUE DE TA FIGURINE (lot B1, `docs/univers/boutique.md`, maquette validée
// https://claude.ai/artifact/4JwfE6EgXWwVhxpxRG2Bts) : les packs de 12 rushes à 10 € à vie, le sur mesure en aperçu.
// Ouverte depuis « ✨ Ma figurine » quand la vente est ouverte (`BOUTIQUE_VENTE=1`) ; l'adresse marche toujours.
import type { Metadata } from "next";
import { Vitrine } from "./vitrine";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "La boutique — ClikMe", robots: { index: false, follow: false } };

export default async function PageBoutique({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const un = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  return <Vitrine pack={un(q.pack)} session={un(q.session)} surMesure={un(q["sur-mesure"]) === "1"} />;
}
