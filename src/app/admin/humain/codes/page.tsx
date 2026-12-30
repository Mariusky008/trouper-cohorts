// 🎁 LES CODES GRATUITS (`docs/univers/mini-clikme.md` § 3.9) : le propriétaire en crée, les envoie, et voit lesquels ont servi.
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { codeDansTexte, estRoleMini, mouvementMini, nomLot } from "@/lib/direct/mini-clikme";
import { CODES_PAR_FOIS, CREDITS_OFFERTS_MAX, PLACES_CODE_MAX, annulerCode, creerCodePourPlusieurs, creerCodes, lesCodes, type CodeVu } from "@/lib/direct/mini-codes-serveur";
import { enCredits, enEuros } from "@/lib/direct/mini-film";
import { lesPremiers } from "@/lib/direct/mini-premiers-serveur";
import { COUT_TRIO, compterTrios, offrirTrios } from "@/lib/direct/mini-trio-serveur";
import { abonnementAllume } from "@/lib/direct/serie-pro";
import { OFFRES_PRO, estOffrePro } from "@/lib/direct/serie-pro-codes";
import { coutEnMots, coutPro } from "./cout";
import { CreerDesCodes, Envoyer, OffrirLeTrio } from "./envoyer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Les codes gratuits — ClikMe" };

async function creer(f: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  const offre = String(f.get("offre") ?? "trio");
  const combien = Number(f.get("combien"));
  const pour = String(f.get("pour") ?? "");
  if (estOffrePro(offre)) {
    await creerCodes(createAdminClient(), combien, pour, { pro: offre });
    return revalidatePath("/admin/humain/codes");
  }
  if (offre === "trio" && f.get("plusieurs") && combien > 1) {
    await creerCodePourPlusieurs(createAdminClient(), combien, pour);
    return revalidatePath("/admin/humain/codes");
  }
  const credits = offre === "trio" ? 0 : Math.round(Number(offre === "autre" ? f.get("autre") : offre)) || 0;
  // (« un autre nombre » laissé vide : surtout pas un trio)
  if (offre !== "trio" && credits < 1) return;
  await creerCodes(createAdminClient(), combien, pour, { credits });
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

/** Encore à donner : personne ne l'a pris, ou il lui reste des places. */
const encore = (c: CodeVu) => !c.pris && (!c.places || c.servis.length < c.places);
const reste = (c: CodeVu) => (c.places ? c.places - c.servis.length : 1);
/** Qui s'est servi d'un code à plusieurs. */
function Servis({ c }: { c: CodeVu }) {
  return (
    <span data-places-servies={c.servis.length}>
      {c.servis.length} sur {c.places} {c.servis.length > 1 ? "utilisés" : "utilisé"}
      {c.servis.length > 0 && <small style={{ color: "#555" }}> : {c.servis.map((s) => `${s.prenom} (${s.ville})`).join(", ")}</small>}
    </span>
  );
}

export default async function PageCodes({ searchParams }: { searchParams: Promise<{ pour?: string }> }) {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  const pros = (await searchParams).pour === "pros";
  const supabase = createAdminClient();
  const [tous, trios, premiers] = await Promise.all([lesCodes(supabase).catch(() => null), pros ? null : compterTrios(supabase).catch(() => null), pros ? null : lesPremiers(supabase).catch(() => null)]);
  const codes = tous?.filter((c) => Boolean(c.pro) === pros && !c.ami);
  // (🥇 qui est venu avec la place d'un des premiers : le code, tel qu'il se lit)
  const amis = new Map(tous?.filter((c) => c.ami && c.pris).map((c) => [codeDansTexte(c.code), c.pris]));
  const libres = codes?.filter(encore) ?? [];
  const servis = codes?.filter((c) => !encore(c)) ?? [];
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "20px 14px 60px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0, display: "flex", gap: 18 }}>
        <Link href="/admin/humain">← Admin</Link>
        <Link href="/admin/humain/comptes" data-vers-comptes>
          👥 Les comptes
        </Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>🎁 Les codes gratuits</h1>
      <p style={{ margin: "0 0 16px", color: "#555", lineHeight: 1.5 }}>Choisis ce que ton code offre. Il ne sert qu’une fois, sauf si tu le crées pour plusieurs personnes.</p>
      <nav style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 20 }} aria-label="Pour qui">
        {[
          { la: !pros, mot: "Particuliers", href: "/admin/humain/codes" },
          { la: pros, mot: "Pros", href: "/admin/humain/codes?pour=pros" },
        ].map((x) => (
          <Link key={x.mot} href={x.href} aria-current={x.la ? "page" : undefined} style={{ display: "grid", placeItems: "center", minHeight: 48, borderRadius: 12, fontWeight: 700, textDecoration: "none", border: "2px solid #1d1d1f", background: x.la ? "#1d1d1f" : "#fff", color: x.la ? "#fff" : "#1d1d1f" }} data-pour-qui={x.mot}>
            {x.mot}
          </Link>
        ))}
      </nav>
      {pros && !abonnementAllume() && <p style={{ margin: "0 0 16px", lineHeight: 1.5 }} data-abonnement-eteint>L’abonnement des pros n’est pas encore ouvert : un mois offert ne servira qu’à ce moment-là.</p>}
      {trios?.personnes ? (
        <form action={offrirLeTrio} style={{ border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px", marginBottom: 22, lineHeight: 1.5 }} data-trios={trios.personnes}>
          <strong>{trios.personnes > 1 ? `${trios.personnes} personnes n’ont pas leur trio complet` : "Une personne n’a pas son trio complet"}</strong>
          <p style={{ margin: "4px 0 10px", color: "#555" }}>
            Venues par clikme.fr avant le trio. Il {trios.images > 1 ? `leur manque ${trios.images} images` : "manque une image"}, soit environ {trios.cout.toFixed(2).replace(".", ",")} $ si tout le monde les ouvre. Rien n’est dépensé avant.
          </p>
          <OffrirLeTrio />
        </form>
      ) : null}
      {premiers && (premiers.total > 0 || premiers.pris.length > 0) ? (
        <details style={{ border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px", marginBottom: 22, lineHeight: 1.5 }} data-premiers={premiers.pris.length}>
          <summary style={{ cursor: "pointer", minHeight: 28 }}>
            <strong>
              Les {premiers.total} premiers : {premiers.pris.length} {premiers.pris.length > 1 ? "places prises" : "place prise"}
            </strong>
          </summary>
          <p style={{ margin: "6px 0", color: "#555" }}>Sur clikme.fr, leur trio est offert, sans code. Chacun peut aussi l’offrir à un ami.</p>
          {premiers.pris.map((x) => (
            <p key={x.place} style={{ margin: 0, padding: "8px 0", borderTop: "1px solid #eee" }} data-premier={x.place}>
              {x.place}. {x.prenom ? `${x.prenom} (${x.ville})` : "Compte effacé"}
              {x.le ? <small style={{ color: "#555" }}> · le {quand(x.le)}</small> : null}
              {amis.get(x.ami) ? <small style={{ color: "#555" }}> · son ami : {amis.get(x.ami)?.prenom}{amis.get(x.ami)?.ville ? ` (${amis.get(x.ami)?.ville})` : ""}</small> : null}
            </p>
          ))}
        </details>
      ) : null}
      <CreerDesCodes key={String(pros)} pros={pros} creer={creer} max={CODES_PAR_FOIS} creditsMax={CREDITS_OFFERTS_MAX} placesMax={PLACES_CODE_MAX} coutTrio={COUT_TRIO} />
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
          <span data-offre-du-code>{c.pro ? `${OFFRES_PRO[c.pro].nom}, ${OFFRES_PRO[c.pro].prix}` : c.credits ? `${enCredits(c.credits)} de film, ${enEuros(c.credits)}` : c.places ? `Le trio, pour ${c.places} personnes` : "Le trio, 2,99 €"}</span>
          <small style={{ color: "#555" }}> · te coûte {c.pro ? coutPro(c.pro) : coutEnMots(c.credits ?? 0, COUT_TRIO, reste(c))}</small>
          <br />
          {c.places && (
            <>
              <Servis c={c} />
              <br />
            </>
          )}
          <small style={{ color: "#555" }}>
            {c.pour ? `Pour ${c.pour} · ` : ""}
            créé le {quand(c.le)}
          </small>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            <Envoyer code={c.code} credits={c.credits} pro={c.pro} places={c.places} />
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
          {c.places ? (
            <>
              <Servis c={c} />
              {c.pris?.annule && <small style={{ color: "#555" }}> · supprimé le {quand(c.pris.le)}</small>}
            </>
          ) : (
            <small style={{ color: "#555" }}>
              {c.pris?.prenom} ({c.pris?.ville}), {c.pro ? OFFRES_PRO[c.pro].nom : c.credits ? `${enCredits(c.credits)} de film` : nomDe(c.pris?.quoi)}, le {quand(c.pris?.le ?? c.le)}
            </small>
          )}
        </p>
      ))}
    </main>
  );
}
