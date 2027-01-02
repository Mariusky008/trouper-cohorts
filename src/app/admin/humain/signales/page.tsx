// 🚩 LES MESSAGES SIGNALÉS ENTRE MINI-MOI (`docs/univers/album.md` § 12) : le propriétaire les relit, puis les classe (effacés).
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { retirerDuCatalogue } from "@/lib/direct/mini-crees-serveur";
import { classerSignalement, lesSignalements } from "@/lib/direct/mini-lettres-serveur";

export const dynamic = "force-dynamic";
export const metadata = { title: "Les messages signalés — ClikMe" };

async function classer(f: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  await classerSignalement(createAdminClient(), f.get("id"));
  revalidatePath("/admin/humain/signales");
}
async function bannir(f: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  await classerSignalement(createAdminClient(), f.get("id"), true);
  revalidatePath("/admin/humain/signales");
}
async function retirer(f: FormData) {
  "use server";
  if (!(await isCurrentUserAdmin())) return;
  const supabase = createAdminClient();
  await retirerDuCatalogue(supabase, f.get("mini"));
  await classerSignalement(supabase, f.get("id"));
  revalidatePath("/admin/humain/signales");
}
const BOUTON = { minHeight: 44, padding: "0 16px", borderRadius: 10, border: "1px solid #bbb", background: "#fff", color: "#1d1d1f", fontSize: 16, cursor: "pointer" } as const;
const quand = (le: string) => new Date(le).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default async function PageSignales() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  const tous = await lesSignalements(createAdminClient()).catch(() => null);
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "20px 14px 60px", fontFamily: "system-ui, sans-serif", color: "#1d1d1f" }}>
      <p style={{ margin: 0 }}>
        <Link href="/admin/humain">← Admin</Link>
      </p>
      <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>🚩 Les messages signalés</h1>
      <p style={{ margin: "0 0 16px", color: "#555", lineHeight: 1.5 }}>Déjà retirés pour ceux qui les ont signalés. Un Mini-moi du catalogue, lui, y reste tant que tu ne l’effaces pas.</p>
      {!tous ? <p>La liste ne s’ouvre pas pour le moment. Recharge la page.</p> : tous.length ? null : <p data-aucun>Rien à relire.</p>}
      {tous?.map((x) => (
        <section key={x.id} style={{ border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px", marginBottom: 10 }} data-signale={x.quoi}>
          {x.texte ? <strong style={{ fontSize: 18, overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>« {x.texte} »</strong> : null}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0" }}>
            {x.adresses.map((a, k) => {
              const ext = x.fichiers?.[k]?.split(".").at(-1);
              // eslint-disable-next-line @next/next/no-img-element
              return ext === "jpg" ? <img key={a} src={a} alt="La photo signalée" style={{ height: 180, borderRadius: 8 }} data-fichier /> : ext === "wav" ? <audio key={a} src={a} controls data-fichier /> : <video key={a} src={a} controls preload="metadata" style={{ height: 180, borderRadius: 8 }} data-fichier />;
            })}
          </div>
          <small style={{ color: "#555" }}>
            {x.quoi === "trois" ? `${x.prenom}, rencontre de 21 h (aucune voix n’est gardée)` : x.quoi === "lettre" ? `Dit par le Mini-moi envoyé par ${x.prenom}` : x.quoi === "mini" ? `Mini-moi au catalogue, créé par ${x.prenom}` : x.quoi === "ami" ? `Messages de ${x.prenom}, un ami` : `Réponse de ${x.prenom}`} · {quand(x.le)} · auteur {x.auteur.slice(0, 12)}
          </small>
          <form action={classer} style={{ marginTop: 10 }}>
            <input type="hidden" name="id" value={x.id} />
            <button type="submit" style={BOUTON}>
              {x.quoi === "trois" ? "C’est vu : cette personne peut revenir à 21 h" : "C’est vu, l’effacer"}
            </button>
          </form>
          {x.quoi === "trois" ? (
            <form action={bannir} style={{ marginTop: 10 }}>
              <input type="hidden" name="id" value={x.id} />
              <button type="submit" style={BOUTON}>
                Lui fermer les rencontres pour toujours
              </button>
            </form>
          ) : null}
          {x.mini ? (
            <form action={retirer} style={{ marginTop: 10 }}>
              <input type="hidden" name="id" value={x.id} />
              <input type="hidden" name="mini" value={x.mini} />
              <button type="submit" style={BOUTON}>
                L’effacer pour tout le monde, et rendre leurs crédits à ceux qui l’ont pris
              </button>
            </form>
          ) : null}
        </section>
      ))}
    </main>
  );
}
