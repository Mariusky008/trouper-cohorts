import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AdminNoServiceWorkerGuard } from "@/components/admin/admin-no-sw-guard";
import { etatAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

/** L'appli ClikMe des figurines : ce qui se regarde tous les jours. */
const APPLI: { href: string; label: string; fort?: boolean }[] = [
  { href: "/admin/appli", label: "👋 Nouveaux inscrits", fort: true },
  { href: "/admin/humain/memes", label: "📈 Stats" },
  { href: "/admin/humain/figurines-clients", label: "🗣️ Mini-moi & signalements" },
  { href: "/admin/humain/visage", label: "📷 Visages" },
  { href: "/admin/humain/rushes", label: "🎬 Rushes" },
  { href: "/admin/humain/serie-pro", label: "🎬 ClikMe Pro" },
  { href: "/admin/humain/comptes", label: "👥 Comptes" },
  { href: "/admin/humain/codes", label: "🎁 Codes gratuits" },
  { href: "/admin/humain/potes-ia", label: "🤖 Potes IA" },
  { href: "/admin/humain/decouvrir", label: "📺 Découvrir" },
  { href: "/admin/humain/salons", label: "🛋️ Salons" },
  { href: "/admin/humain", label: "🧰 Humain (tout)" },
];

/** Les anciens outils, sous un seul bouton (aucune route retirée). */
const ANCIENS: { href: string; label: string }[] = [
  { href: "/admin/humain", label: "100% Humain" },
  { href: "/admin/humain/vitrines", label: "Vitrines" },
  { href: "/admin/humain/site-internet", label: "🌐 Site internet" },
  { href: "/admin/humain/marketplace", label: "Marketplace" },
  { href: "/admin/humain/privilege-sante", label: "🩺 Santé Privilège" },
  { href: "/admin/humain/affiliation", label: "Affiliation" },
  { href: "/admin/humain/commissions", label: "Commissions" },
  { href: "/admin/rejoindre", label: "🔔 Leads" },
  { href: "/admin/rejoindre/lettre", label: "📬 Lettres QR" },
  { href: "/admin/humain/review-booster", label: "Avis Google" },
  { href: "/admin/humain/review-booster/prospection", label: "Prospection" },
  { href: "/admin/humain/chat", label: "Chat WhatsApp" },
];
export const revalidate = 0;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Défense en profondeur : le middleware exige l'authentification sur /admin/humain
  // mais PAS le rôle admin. On bloque ici tout utilisateur connecté non-admin.
  // On affiche un écran 403 (pas de redirect → évite la boucle avec admin-login,
  // qui renvoie un user connecté vers /admin/humain).
  //
  // MAIS il faut distinguer les deux refus. Sans session, l'ancien écran disait
  // « ce compte n'a pas les droits » et n'offrait que « Se déconnecter » : on
  // restait dehors sans jamais voir de page de connexion, d'autant que `/admin`
  // (contrairement à `/admin/humain`) n'est pas gardée par `proxy.ts` et ne
  // redirige donc vers rien.
  const etat = await etatAdmin();
  if (etat !== "admin") {
    const anonyme = etat === "anonyme";
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
        <h1 className="text-2xl font-black text-slate-900">
          {anonyme ? "Connexion requise" : "Accès réservé aux administrateurs"}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          {anonyme
            ? "Cette page est réservée à l’administration. Connecte-toi avec ton compte administrateur pour continuer."
            : "Ce compte n’a pas les droits administrateur. Si tu penses que c’est une erreur, contacte un administrateur Popey."}
        </p>
        {anonyme ? (
          <Button asChild size="sm">
            <Link href="/popey-human/admin-login" prefetch={false}>
              Se connecter
            </Link>
          </Button>
        ) : (
          // On repart vers la connexion ADMIN, pas la connexion membre : quelqu'un
          // qui se déconnecte d'ici veut se reconnecter en admin, et l'ancien lien
          // l'envoyait sur un formulaire qui ne mène pas à l'administration.
          <form method="post" action="/auth/signout?next=%2Fpopey-human%2Fadmin-login">
            <Button type="submit" variant="outline" size="sm">
              Se déconnecter
            </Button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <AdminNoServiceWorkerGuard />
      <header className="sticky top-0 z-30 border-b bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/admin/appli" className="font-bold text-lg" prefetch={false}>
              ClikMe Admin
            </Link>
            {/* L'appli des figurines, en entrées directes (le propriétaire, le 11 décembre 2026 : « il faut que je puisse y
                voir clair pour les inscriptions »). */}
            <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium">
              {APPLI.map((l) => (
                <a key={l.href} href={l.href} className={l.fort ? "font-semibold text-emerald-700 hover:underline" : "hover:underline"}>
                  {l.label}
                </a>
              ))}
              {/* Les anciens outils (commerçants, affiliation, prospection…) : rangés sous un seul bouton, rien n'est retiré. */}
              <details className="relative">
                <summary className="cursor-pointer list-none rounded-md border px-2.5 py-1 text-slate-600 hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
                  🗄️ Anciens outils ▾
                </summary>
                <div className="absolute left-0 z-40 mt-2 w-60 rounded-xl border bg-white p-1.5 shadow-lg">
                  {ANCIENS.map((l) => (
                    <a key={l.href} href={l.href} className="block rounded-md px-3 py-1.5 hover:bg-slate-100">
                      {l.label}
                    </a>
                  ))}
                </div>
              </details>
            </nav>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <form method="post" action="/auth/signout?next=%2Fpopey-human%2Flogin">
              <Button type="submit" variant="outline" size="sm">
                Déconnexion
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
