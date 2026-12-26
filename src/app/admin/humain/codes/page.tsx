// 🎁 LES CODES GRATUITS (`docs/univers/mini-clikme.md` § 3.9) : le propriétaire en crée, les envoie, et voit lesquels ont servi.
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { estRoleMini, mouvementMini, nomLot } from "@/lib/direct/mini-clikme";
import { CODES_PAR_FOIS, CREDITS_OFFERTS_MAX, annulerCode, creerCodes, lesCodes } from "@/lib/direct/mini-codes-serveur";
import { enCredits, enEuros } from "@/lib/direct/mini-film";
import { COUT_TRIO, compterTrios, offrirTrios } from "@/lib/direct/mini-trio-serveur";
import { coutEnMots } from "./cout";
import { CreerDesCodes, Envoyer, OffrirLeTrio } from "./envoyer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Les codes gratuits — ClikMe" };

async function creer(f: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  const offre = String(f.get("offre") ?? "trio");
  const credits = offre === "trio" ? 0 : Math.round(Number(offre === "autre" ? f.get("autre") : offre)) || 0;
  // (« un autre nombre » laissé vide : surtout pas un trio)
  if (offre !== "trio" && credits < 1) return;
  await creerCodes(createAdminClient(), Number(f.get("combien")), String(f.get("pour") ?? ""), credits);
  revalidatePath("/admin/humain/codes");
}
async function annuler(f: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  await annulerCode(createAdminClient(), f.get("code"));
  revalidatePath("/admin/humain/codes");
}
async function offrirLeTrio() {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  await offrirTrios(createAdminClient());
  revalidatePath("/admin/humain/codes");
}

const quand = (le: string) => new Date(le).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const nomDe = (quoi = "") => {
  if (quoi === "credits") return "des crédits de film";
  const roles = quoi.split("+").filter(estRoleMini);
  return mouvementMini(quoi)?.nom ?? (roles.length ? nomLot(roles) : "un Mini-moi");
};

export default async function PageCodes() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  const supabase = createAdminClient();
  const [codes, trios] = await Promise.all([lesCodes(supabase).catch(() => null), compterTrios(supabase).catch(() => null)]);
  const libres = codes?.filter((c) => !c.pris) ?? [];
  const servis = codes?.filter((c) => c.pris) ?? [];
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "20px 14px 60px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0, display: "flex", gap: 18 }}>
        <Link href="/admin/humain">← Admin</Link>
        <Link href="/admin/humain/comptes" data-vers-comptes>
          👥 Les comptes
        </Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>🎁 Les codes gratuits</h1>
      <p style={{ margin: "0 0 16px", color: "#555", lineHeight: 1.5 }}>Choisis ce que ton code offre. Il ne sert qu’une fois.</p>
      {trios?.personnes ? (
        <form action={offrirLeTrio} style={{ border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px", marginBottom: 22, lineHeight: 1.5 }} data-trios={trios.personnes}>
          <strong>{trios.personnes > 1 ? `${trios.personnes} personnes n’ont pas leur trio complet` : "Une personne n’a pas son trio complet"}</strong>
          <p style={{ margin: "4px 0 10px", color: "#555" }}>
            Venues par clikme.fr avant le trio. Il {trios.images > 1 ? `leur manque ${trios.images} images` : "manque une image"}, soit environ {trios.cout.toFixed(2).replace(".", ",")} $ si tout le monde les ouvre. Rien n’est dépensé avant.
          </p>
          <OffrirLeTrio />
        </form>
      ) : null}
      <CreerDesCodes creer={creer} max={CODES_PAR_FOIS} creditsMax={CREDITS_OFFERTS_MAX} coutTrio={COUT_TRIO} />
      {!codes && <p>La liste ne s’ouvre pas pour le moment. Recharge la page.</p>}
      {codes && (
        <h2 style={{ fontSize: 19, margin: "0 0 10px" }} data-libres={libres.length}>
          À donner : {libres.length}
        </h2>
      )}
      {libres.map((c) => (
        <section key={c.code} style={{ border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px", marginBottom: 10 }} data-libre={c.code}>
          <strong style={{ fontSize: 22, letterSpacing: 1 }}>{c.code}</strong>
          <br />
          <span data-offre-du-code>{c.credits ? `${enCredits(c.credits)} de film, ${enEuros(c.credits)}` : "Le trio, 2,99 €"}</span>
          <small style={{ color: "#555" }}> · te coûte {coutEnMots(c.credits ?? 0, COUT_TRIO)}</small>
          <br />
          <small style={{ color: "#555" }}>
            {c.pour ? `Pour ${c.pour} · ` : ""}
            créé le {quand(c.le)}
          </small>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            <Envoyer code={c.code} credits={c.credits} />
            <form action={annuler}>
              <input type="hidden" name="code" value={c.code} />
              <button type="submit" style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #bbb", background: "#fff", color: "#555", cursor: "pointer" }} data-annuler>
                Supprimer
              </button>
            </form>
          </div>
        </section>
      ))}
      {servis.length > 0 && (
        <h2 style={{ fontSize: 19, margin: "26px 0 10px" }} data-servis={servis.length}>
          Déjà utilisés : {servis.length}
        </h2>
      )}
      {servis.map((c) => (
        <p key={c.code} style={{ margin: 0, padding: "10px 0", borderBottom: "1px solid #eee", lineHeight: 1.5 }} data-servi={c.code}>
          <strong>{c.code}</strong>
          {c.pour ? ` · pour ${c.pour}` : ""}
          <br />
          <small style={{ color: "#555" }}>
            {c.pris?.prenom} ({c.pris?.ville}), {c.credits ? `${enCredits(c.credits)} de film` : nomDe(c.pris?.quoi)}, le {quand(c.pris?.le ?? c.le)}
          </small>
        </p>
      ))}
    </main>
  );
}
