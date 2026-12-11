// 👋 LES NOUVEAUX INSCRITS DE L'APPLI — le propriétaire, le 11 décembre 2026 : « sur l'admin il faut que je puisse y voir
// clair pour les inscriptions ». La première page de l'admin.
//
// Un inscrit = une ligne de `clik_ma_figurine` (sa figurine demandée, puis prête : « C'est moi ! » la pose aussi pour le
// nouveau style, `pont-univers-serveur.ts`). À côté : son compte (`human_habitants` : arrivée, adresse, vérifiée ou non)
// et ses notifications (`human_push_abonnements`). Lecture seule : rien ne s'écrit ici.
import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCurrentUserAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = { title: "Les inscrits — Admin ClikMe" };

type Ligne = Record<string, unknown>;
const s = (v: unknown) => (v == null ? "" : String(v));
const jourParis = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const quand = (iso: string) =>
  iso
    ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
    : "—";
const paquets = <T,>(l: T[], n: number) => Array.from({ length: Math.ceil(l.length / n) }, (_, k) => l.slice(k * n, k * n + n));

type Inscrit = {
  id: string;
  prenom: string;
  le: string; // son inscription : l'accord sur sa photo, sinon la demande de sa figurine
  prete: string;
  refus: string;
  email: string;
  verifiee: boolean;
  telephone: string;
  notifs: boolean;
};

async function lesInscrits(): Promise<{ ok: boolean; inscrits: Inscrit[]; maintenant: number }> {
  const maintenant = Date.now();
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("clik_ma_figurine")
    .select("habitant_id, prenom, accord_le, demande_le, prete_le, refus")
    .order("demande_le", { ascending: false })
    .limit(2000);
  if (error) return { ok: false, inscrits: [], maintenant };
  const figs = (Array.isArray(data) ? data : []) as Ligne[];
  const ids = figs.map((f) => s(f.habitant_id)).filter(Boolean);
  const comptes = new Map<string, Ligne>();
  const avecNotifs = new Set<string>();
  await Promise.all(
    paquets(ids, 200).map(async (p) => {
      const [{ data: h }, { data: n }] = await Promise.all([
        supabase.from("human_habitants").select("id, prenom, email, email_verifie_le, telephone, created_at").in("id", p),
        supabase.from("human_push_abonnements").select("habitant").in("habitant", p),
      ]);
      for (const x of (Array.isArray(h) ? h : []) as Ligne[]) comptes.set(s(x.id), x);
      for (const x of (Array.isArray(n) ? n : []) as Ligne[]) avecNotifs.add(s(x.habitant));
    }),
  );
  const inscrits = figs
    .map((f) => {
      const id = s(f.habitant_id);
      const c = comptes.get(id) ?? {};
      return {
        id,
        prenom: s(f.prenom) || s(c.prenom) || "(sans prénom)",
        le: s(f.accord_le) || s(f.demande_le),
        prete: s(f.prete_le),
        refus: s(f.refus),
        email: s(c.email),
        verifiee: Boolean(c.email_verifie_le),
        telephone: s(c.telephone),
        notifs: avecNotifs.has(id),
      };
    })
    .sort((a, b) => (b.le > a.le ? 1 : b.le < a.le ? -1 : 0));
  return { ok: true, inscrits, maintenant };
}

export default async function PageInscrits() {
  if (!(await isCurrentUserAdmin())) redirect("/admin");
  const { ok, inscrits, maintenant } = await lesInscrits();

  const aujourdHui = jourParis(new Date(maintenant).toISOString());
  const depuis = (jours: number) => inscrits.filter((i) => i.le && maintenant - Date.parse(i.le) < jours * 86_400_000).length;
  const duJour = inscrits.filter((i) => i.le && jourParis(i.le) === aujourdHui).length;
  const pretes = inscrits.filter((i) => i.prete).length;
  const refusees = inscrits.filter((i) => !i.prete && i.refus).length;
  const enCours = inscrits.length - pretes - refusees;
  const avecAdresse = inscrits.filter((i) => i.email).length;
  const avecNotifs = inscrits.filter((i) => i.notifs).length;

  // les 14 derniers jours, jour par jour (heure de Paris)
  const parJour = new Map<string, number>();
  for (let k = 13; k >= 0; k--) parJour.set(jourParis(new Date(maintenant - k * 86_400_000).toISOString()), 0);
  for (const i of inscrits) {
    if (!i.le) continue;
    const j = jourParis(i.le);
    if (parJour.has(j)) parJour.set(j, (parJour.get(j) ?? 0) + 1);
  }
  const plusHaut = Math.max(1, ...[...parJour.values()]);

  const tuiles = [
    { titre: "Aujourd’hui", n: duJour },
    { titre: "7 derniers jours", n: depuis(7) },
    { titre: "30 derniers jours", n: depuis(30) },
    { titre: "En tout", n: inscrits.length },
  ];

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">L’appli ClikMe</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">👋 Les nouveaux inscrits</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Un inscrit, c’est quelqu’un qui a fait sa figurine (son selfie accepté). Les plus récents en haut, heure de Paris.
        </p>
        {!ok ? (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            La liste n’a pas pu être lue (Supabase ne répond pas). Réessaie dans un instant.
          </p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {tuiles.map((t) => (
                <div key={t.titre} className="rounded-xl border bg-slate-50 p-4">
                  <p className="text-3xl font-black tracking-tight">{t.n}</p>
                  <p className="mt-1 text-xs font-semibold text-muted-foreground">{t.titre}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Figurines prêtes : <b>{pretes}</b> · en cours : <b>{enCours}</b> · photo refusée : <b>{refusees}</b> · avec une adresse :{" "}
              <b>{avecAdresse}</b> · notifications activées : <b>{avecNotifs}</b>
            </p>
          </>
        )}
      </div>

      {ok ? (
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">Les 14 derniers jours</h2>
          <div className="mt-3 flex h-32 items-end gap-1.5">
            {[...parJour].map(([jour, n]) => (
              <div key={jour} className="flex flex-1 flex-col items-center gap-1" title={`${jour} : ${n}`}>
                <span className="text-[11px] font-semibold text-slate-600">{n || ""}</span>
                <div className="w-full rounded-t bg-emerald-500" style={{ height: `${(n / plusHaut) * 88}px`, minHeight: n ? 4 : 1 }} />
                <span className="text-[10px] text-muted-foreground">{Number(jour.slice(8))}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {ok ? (
        <div className="overflow-x-auto rounded-2xl border bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Prénom</th>
                <th className="px-4 py-2.5">Inscrit le</th>
                <th className="px-4 py-2.5">Figurine</th>
                <th className="px-4 py-2.5">Adresse</th>
                <th className="px-4 py-2.5">Notifs</th>
              </tr>
            </thead>
            <tbody>
              {inscrits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                    Personne ne s’est encore inscrit.
                  </td>
                </tr>
              ) : (
                inscrits.map((i) => (
                  <tr key={i.id} className="border-b last:border-0">
                    <td className="px-4 py-2.5 font-semibold">{i.prenom}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{quand(i.le)}</td>
                    <td className="px-4 py-2.5">
                      {i.prete ? (
                        <span className="text-emerald-700">✅ prête {quand(i.prete)}</span>
                      ) : i.refus ? (
                        <span className="text-red-600" title={i.refus}>
                          ⛔ photo refusée
                        </span>
                      ) : (
                        <span className="text-amber-600">⏳ en cours</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {i.email ? (
                        <span>
                          {i.email} {i.verifiee ? <span title="adresse vérifiée">✔️</span> : <span className="text-muted-foreground">(non vérifiée)</span>}
                        </span>
                      ) : i.telephone ? (
                        i.telephone
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">{i.notifs ? "🔔" : <span className="text-muted-foreground">—</span>}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Pour aller plus loin : <Link href="/admin/humain/memes">📈 les stats de l’appli</Link> ·{" "}
        <Link href="/admin/humain/figurines-clients">🗣️ les figurines et les signalements</Link>
      </p>
    </section>
  );
}
