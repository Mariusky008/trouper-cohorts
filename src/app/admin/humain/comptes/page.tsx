// 👥 LES COMPTES (`src/lib/direct/comptes-serveur.ts`) : le propriétaire voit les comptes, en protège, libère un e-mail, et efface
// ceux qu'il choisit (26 décembre 2026 : « pour que je puisse les supprimer moi-même de l'admin si je veux »).
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { SORTES, effacerCompte, lesComptes, libererEmail, proteger, type SorteCompte, type Verdict } from "@/lib/direct/comptes-serveur";
import { balayerLesComptesSupprimes } from "@/lib/direct/supprimer-compte-serveur";
import { Liste } from "./liste";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata = { title: "Les comptes — ClikMe" };

const estSorte = (v: unknown): v is SorteCompte => SORTES.includes(v as SorteCompte);

async function agir(quoi: "proteger" | "deproteger" | "liberer" | "effacer", sorte: string, id: string): Promise<Verdict> {
  "use server";
  if (!(await isCurrentUserAdmin())) return { erreur: "Ta connexion a expiré. Recharge la page." };
  if (!estSorte(sorte) || typeof id !== "string") return { erreur: "Compte introuvable." };
  const supabase = createAdminClient();
  try {
    let r: Verdict = { erreur: "Action inconnue." };
    if (quoi === "effacer") {
      r = await effacerCompte(supabase, sorte, id);
      // (ce qu'il a laissé dans les espaces partagés de l'ancienne appli ; la suite, chaque nuit)
      if (sorte === "ancien" && "ok" in r) after(() => balayerLesComptesSupprimes(supabase, { fin: Date.now() + 30_000, seul: id }).catch(() => undefined));
    } else if (quoi === "liberer") r = await libererEmail(supabase, sorte, id);
    else if (quoi === "proteger" || quoi === "deproteger") r = await proteger(supabase, sorte, id, quoi === "proteger");
    revalidatePath("/admin/humain/comptes");
    return r;
  } catch (e) {
    console.warn("[comptes]", e instanceof Error ? e.message : String(e));
    return { erreur: "Ça s’est arrêté en route. Recommence : ce qui reste partira." };
  }
}

const ONGLETS: Record<SorteCompte, string> = { mini: "Mini-moi", pro: "ClikMe Pro", ancien: "Ancienne appli" };

export default async function PageComptes({ searchParams }: { searchParams: Promise<{ sorte?: string }> }) {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  const demandee = (await searchParams).sorte;
  const sorte = estSorte(demandee) ? demandee : "mini";
  const comptes = await lesComptes(createAdminClient(), sorte).catch(() => null);
  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: "20px 14px 130px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0, display: "flex", gap: 18 }}>
        <Link href="/admin/humain">← Admin</Link>
        <Link href="/admin/humain/codes">🎁 Les codes gratuits</Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>👥 Les comptes</h1>
      <p style={{ margin: "0 0 14px", color: "#555", lineHeight: 1.5 }}>Coche ceux que tu veux effacer. Rien ne part avant ta confirmation.</p>
      <nav style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {SORTES.map((x) => (
          <Link
            key={x}
            href={`/admin/humain/comptes?sorte=${x}`}
            aria-current={x === sorte ? "page" : undefined}
            style={{ flex: 1, minHeight: 46, display: "grid", placeItems: "center", textAlign: "center", padding: "4px 6px", borderRadius: 10, border: `1px solid ${x === sorte ? "#1d1d1f" : "#bbb"}`, background: x === sorte ? "#1d1d1f" : "#fff", color: x === sorte ? "#fff" : "#1d1d1f", fontWeight: 600, fontSize: 15, textDecoration: "none" }}
            data-onglet={x}
          >
            {ONGLETS[x]}
          </Link>
        ))}
      </nav>
      {comptes ? <Liste key={sorte} sorte={sorte} comptes={comptes} agir={agir} /> : <p>La liste ne s’ouvre pas pour le moment. Recharge la page.</p>}
    </main>
  );
}
