// 💼 LES INVESTISSEURS : qui a ouvert son lien, et jusqu'où (docs/page-investisseur.md) — réservé à l'administrateur.
import Link from "next/link";
import { redirect } from "next/navigation";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { lesVisites, type Visite } from "@/lib/investisseur/visites-serveur";

export const dynamic = "force-dynamic";
export const metadata = { title: "Les investisseurs — ClikMe" };

const ETAPES = ["Accueil", "Épisode 1", "Question 1", "Épisode 2", "Question 2", "Épisode 3", "Question 3", "Épisode 4", "Question 4", "Fin de la page"];
const quand = (le: number) =>
  le ? new Date(le).toLocaleString("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "—";

export default async function PageInvestisseurs() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  const visites: Visite[] | null = await lesVisites(createAdminClient()).catch(() => null);
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "20px 14px 60px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0 }}>
        <Link href="/admin/humain">← Admin</Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>💼 Les investisseurs</h1>
      <p style={{ margin: "0 0 16px", color: "#555", lineHeight: 1.5 }}>
        Seulement les personnes que tu as prévenues. Leurs visites s’effacent après trois mois sans retour.
      </p>
      {!visites && <p>La liste ne s’ouvre pas pour le moment. Recharge la page.</p>}
      {visites?.length === 0 && <p>Personne n’a encore ouvert son lien.</p>}
      {visites?.map((v) => (
        <section key={v.code} style={{ border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px", marginBottom: 10, lineHeight: 1.55 }}>
          <strong style={{ fontSize: 18 }}>{v.nom}</strong>
          <br />
          Arrêt le plus loin : <strong>{ETAPES[v.loin]}</strong>
          {v.video && " · a lancé ta vidéo"}
          {v.contact && " · 💬 a touché Appeler ou WhatsApp"}
          <br />
          <small style={{ color: "#555" }}>
            Dernière visite : {quand(v.derniere)}
          </small>
        </section>
      ))}
    </main>
  );
}
