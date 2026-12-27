// 🎬 CLIKME PRO — LES COMPTEURS (lot P7, `docs/univers/clikme-pro.md` § 12.6) : chaque commerce, sa troupe, ce que l'IA a
// coûté ce mois-ci (tout compris, et l'usage qui se compare au plafond), ses personnages payés, et ses Mini-moi de clients. Un seul geste : lui offrir quelques
// Mini-moi de clients, pour essayer l'option avis sans payer (le propriétaire surveille ses dépenses, 23 décembre 2026).
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { depotDans } from "@/lib/direct/ma-figurine-serveur";
import { plafondDuMois } from "@/lib/direct/serie-pro";
import { ecrireSerie, lireSerie } from "@/lib/direct/serie-pro-serveur";
import { ajouterPack, miniMoiRestants } from "@/lib/direct/serie-pro-avis-serveur";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const dollars = (v: number) => `${v.toFixed(2).replace(".", ",")} $`;

/** Assez pour un essai (lui, et quelques amis), sans ouvrir une grosse dépense : ≈ 0,15 $ chacun, seulement quand il sert. */
const OFFERTS = 5;

async function offrir(formulaire: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  const site = String(formulaire.get("site") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(site)) return;
  const supabase = createAdminClient();
  const serie = await lireSerie(supabase, site);
  if (!serie) return;
  await ecrireSerie(supabase, site, ajouterPack(serie, `offert-${Date.now().toString(36)}`, OFFERTS));
  revalidatePath("/admin/humain/serie-pro");
}

export default async function PageSeriePro() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  const supabase = createAdminClient();
  const ids = (await depotDans(supabase, "serie-pro").lister().catch(() => [] as string[])).filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const mois = new Date().toISOString().slice(0, 7);
  const series = (await Promise.all(ids.map(async (id) => ({ id, serie: await lireSerie(supabase, id).catch(() => null) })))).filter((x) => x.serie);
  const { data } = ids.length ? await supabase.from("human_vitrine_sites").select("id, slug").in("id", ids) : { data: [] };
  const slugs = new Map(((data ?? []) as { id: string; slug: string }[]).map((x) => [x.id, x.slug]));
  const plafond = plafondDuMois();
  const lignes = series
    .map(({ id, serie }) => {
      const s = serie!;
      return {
        id,
        nom: s.commerce.nom,
        metier: s.commerce.metier,
        slug: slugs.get(id) ?? "",
        lancee: s.lancee ?? null,
        troupe: s.personnages.filter((p) => !p.accord?.retire).length,
        payes: s.personnages.filter((p) => p.paiement).length,
        clients: miniMoiRestants(s),
        tout: s.couts?.[mois] ?? 0,
        usage: s.usage?.[mois] ?? 0,
        depuis: Object.values(s.couts ?? {}).reduce((a, b) => a + b, 0),
      };
    })
    .sort((a, b) => b.tout - a.tout);
  const total = lignes.reduce((a, b) => a + b.tout, 0);
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "20px 14px 60px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0 }}>
        <Link href="/admin/humain">← Admin</Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>🎬 ClikMe Pro : les séries</h1>
      <p style={{ margin: 0, color: "#555", lineHeight: 1.45 }}>
        {lignes.length} commerce{lignes.length > 1 ? "s" : ""} · IA ce mois-ci ({mois}) : <b>{dollars(total)}</b> · plafond d’usage par commerce : {dollars(plafond)} (la fabrication de la troupe n’y
        compte pas).
      </p>
      <p style={{ margin: "12px 0 0" }}>
        <Link href="/admin/humain/serie-pro/demo" style={{ display: "inline-block", padding: "10px 16px", borderRadius: 12, background: "#8b5cf6", color: "#fff", fontWeight: 700, textDecoration: "none" }} data-lien-demo>
          🎬 La démo devant un pro
        </Link>
      </p>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 16, fontSize: 14 }} data-series>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "2px solid #ddd" }}>
            <th style={{ padding: 6 }}>Commerce</th>
            <th style={{ padding: 6 }}>Troupe</th>
            <th style={{ padding: 6 }}>Payés</th>
            <th style={{ padding: 6 }}>Mini-moi de clients</th>
            <th style={{ padding: 6 }}>IA du mois</th>
            <th style={{ padding: 6 }}>Usage / plafond</th>
            <th style={{ padding: 6 }}>Depuis le début</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={l.id} style={{ borderBottom: "1px solid #eee" }} data-serie={l.slug}>
              <td style={{ padding: 6 }}>
                <b>{l.nom}</b>
                <br />
                <small style={{ color: "#777" }}>
                  {l.metier} · {l.slug || l.id.slice(0, 8)} · {l.lancee ? `lancée le ${l.lancee.slice(0, 10)}` : "inscription en cours"}
                </small>
              </td>
              <td style={{ padding: 6 }}>{l.troupe}</td>
              <td style={{ padding: 6 }}>{l.payes}</td>
              <td style={{ padding: 6 }} data-clients={l.clients}>
                {l.clients}
                <form action={offrir} style={{ display: "inline", marginLeft: 8 }}>
                  <input type="hidden" name="site" value={l.id} />
                  <button type="submit" style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #c2185b", background: "#fff", color: "#c2185b", fontWeight: 700, cursor: "pointer" }} data-offrir>
                    Offrir {OFFERTS}
                  </button>
                </form>
              </td>
              <td style={{ padding: 6 }}>{dollars(l.tout)}</td>
              <td style={{ padding: 6, color: l.usage >= plafond ? "#c2185b" : l.usage >= plafond * 0.8 ? "#b26a00" : "#1b7f4c", fontWeight: 700 }}>{Math.round((l.usage / (plafond || 1)) * 100)} %</td>
              <td style={{ padding: 6 }}>{dollars(l.depuis)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
