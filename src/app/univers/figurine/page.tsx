// 🧸 LA NOUVELLE FIGURINE — chantier « Univers », lot 2 (`lib/direct/nouvelle-figurine.ts`). L'ADRESSE D'ESSAI,
// RÉSERVÉE AU PROPRIÉTAIRE (une session d'administrateur) : le selfie, l'atelier, la découverte dans son fauteuil, les
// retouches avec ses mots, « C'est moi ! ». Pensée pour son iPhone.
import { prenomInvite } from "@/lib/direct/amis";
import { redirect } from "next/navigation";
import { universPermis } from "@/lib/direct/univers-pour-tous";
import { versSaPiece } from "@/lib/direct/choisis-ta-piece-serveur";
import { premiersPasPourTous } from "@/lib/direct/premiers-pas-serveur";
import { NouvelleFigurine } from "./nouvelle-figurine";
import { ID_BANDE_AMIS } from "@/lib/direct/mes-bandes";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = { title: "Ton Mini-moi — ClikMe" };

export default async function PageNouvelleFigurine({ searchParams }: { searchParams: Promise<{ piece?: string; suite?: string; invite?: string; prenom?: string }> }) {
  if (!(await universPermis())) redirect("/admin");
  const { piece, suite, invite, prenom } = await searchParams;
  // (🏠 lot M3 : après « C'est moi ! », « Choisis ta pièce » — l'administrateur qui le demande, puis tout le monde ;
  // ➕ 21 novembre 2026 : arrivé par le lien WhatsApp d'une place libre, « 🎬 Rejoindre ta place » d'abord)
  const place = suite && /^\/univers\/salons\?chez=[A-Za-z0-9_-]{4,64}&place=[A-Za-z0-9_-]{12,32}$/.test(suite) ? suite : undefined;
  // (🎬 lot AM3 : arrivé par l'invitation d'un ami, « 🪑 Rejoindre ta place » d'abord — l'invitation suit dans l'adresse)
  const table = invite && ID_BANDE_AMIS.test(invite) ? `/collection?bande-amis=${invite}#groupes` : undefined;
  // (👣 les premiers pas, lot 2 : après « C'est moi ! », ses passions, plus le choix de sa pièce)
  return <NouvelleFigurine piece={await versSaPiece(piece)} place={place ?? table} premiersPas={premiersPasPourTous()} prenomPropose={prenomInvite(prenom ?? "")} />;
}
