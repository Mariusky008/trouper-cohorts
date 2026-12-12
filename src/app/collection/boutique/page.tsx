// 🛍️ LA BOUTIQUE DE TA FIGURINE (`docs/univers/boutique.md`) : depuis le 12/12 elle s'ouvre en POP-UP par-dessus l'appli
// (`popup.tsx`, `/collection?boutique=…`). Cette adresse reste pour les anciens liens et les retours de Stripe en route :
// elle y renvoie, avec le pack et la session.
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PageBoutique({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const un = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  const ou = un(q["sur-mesure"]) === "1" ? "sur-mesure" : un(q.pack);
  const session = un(q.session);
  redirect(`/collection?boutique=${encodeURIComponent(ou)}${session ? `&session=${encodeURIComponent(session)}` : ""}`);
}
