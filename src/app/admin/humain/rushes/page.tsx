// 🎬 LA FABRIQUE DES RUSHES — mini-série, lot MS1 (`docs/univers/mini-serie.md`). Pensée pour son iPhone.
import Link from "next/link";
import { redirect } from "next/navigation";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { FabriqueRushes } from "./fabrique";
import { SurMesureARelire } from "./sur-mesure";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PageRushes() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "20px 14px 60px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0 }}>
        <Link href="/admin/humain">← Admin</Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>🎬 La fabrique des rushes</h1>
      <p style={{ margin: 0, color: "#555", lineHeight: 1.45 }}>
        Choisissez une figurine, puis « Lancer » : ses trois images de base — assise dans son salon (pour le bonjour), assise puis debout sur fond vert (pour les rushes, détourés par le téléphone) — (≈ 0,09 $ chacune, estimé), le bonjour en boucle (4 s en 720p,
        ≈ 0,29 $) et ses 12 rushes muets (3 s en 360p, ≈ 0,92 $ les douze), deux à la fois, un raté est recommandé une minute plus tard (cinq fois au plus) ; un rush raté chez Google est refait chez Hailuo (fal.ai, ≈ 0,19 $, si FAL_KEY est posée). Tant que la page reste ouverte, elle avance seule toutes
        les 20 secondes. Rien n’est montré aux habitants.
      </p>
      <SurMesureARelire />
      <FabriqueRushes />
    </main>
  );
}
