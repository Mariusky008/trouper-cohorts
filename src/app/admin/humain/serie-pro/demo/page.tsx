// 🎬 CLIKME PRO — LA DÉMO DEVANT UN PRO (27 décembre 2026, `docs/univers/clikme-pro.md` § 12.16) : réservée au propriétaire.
import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { DemoPro } from "./demo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "La démo devant un pro", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };

export default async function Page() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  if (!serieProAllumee()) return <p style={{ padding: 20 }}>ClikMe Pro n’est pas allumé (CLIKME_PRO_SERIE).</p>;
  return <DemoPro />;
}
