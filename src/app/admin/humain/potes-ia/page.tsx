// 🤖 LES POTES IA — LE LOT P1 (`docs/univers/potes-ia.md`) : la fiche de chaque vidéo du jour, puis l'essai à l'aveugle des
// deux modèles (Claude Haiku 5.5 et GPT-5.4 mini) sur de vraies conversations avec la bande. Pensée pour son iPhone.
import Link from "next/link";
import { redirect } from "next/navigation";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { EssaiPotesIA } from "./essai";
import { SuiviPotesIA } from "./suivi";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PagePotesIA() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "20px 14px 60px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0 }}>
        <Link href="/admin/humain">← Admin</Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>🤖 Les potes IA : la fiche des vidéos et l’essai à l’aveugle</h1>
      <p style={{ margin: 0, color: "#555", lineHeight: 1.45 }}>
        Choisissez une vidéo du jour et faites sa fiche : Gemini la regarde une fois (images et son), pour tout le monde. Puis parlez à la bande : le même pote
        répond avec les deux modèles, A et B mélangés. Choisissez la meilleure réponse ; on apprend ensuite qui était qui. Rien n’est montré aux habitants.
      </p>
      <SuiviPotesIA />
      <EssaiPotesIA />
    </main>
  );
}
