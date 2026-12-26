import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminMarketplaceSnapshot } from "@/lib/actions/human-marketplace";

function asMeta(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

export default async function AdminHumainPage() {
  const supabaseAdmin = createAdminClient();
  const snapshot = await getAdminMarketplaceSnapshot({ placeCity: "all" });
  const activationTickets = snapshot.recentActivations || [];

  let privilegeCatalogueMonthViews = 0;
  let privilegeCatalogueMonthUniqueVisitors = 0;
  try {
    const { data, error } = await supabaseAdmin.rpc("human_admin_privilege_catalogue_current_month_stats");
    const row = Array.isArray(data) ? data[0] : null;
    if (!error && row) {
      privilegeCatalogueMonthViews = Number((row as { total_views?: unknown }).total_views || 0);
      privilegeCatalogueMonthUniqueVisitors = Number((row as { unique_visitors?: unknown }).unique_visitors || 0);
    }
  } catch {
    privilegeCatalogueMonthViews = 0;
    privilegeCatalogueMonthUniqueVisitors = 0;
  }

  // Marketplace pending = demandes pending + reviewing
  const marketplacePendingCount = Math.max(0, Number(snapshot.kpis?.offersPending || 0) + Number(snapshot.kpis?.offersReviewing || 0));

  // Commission pending = tickets en cours de workflow OU tickets validés sans décision commission explicite
  const workflowPendingCount = activationTickets.filter((ticket) => {
    const status = String(asMeta(ticket.metadata).workflow_status || "pending").trim().toLowerCase();
    return ["pending", "contacted", "in_progress", "reviewing", "rdv", "new"].includes(status);
  }).length;

  let pendingCommissionDecisionsCount = 0;
  try {
    const ids = activationTickets.map((ticket) => ticket.id);
    if (ids.length > 0) {
      const { data: decisions } = await supabaseAdmin
        .from("human_affiliate_commission_decisions")
        .select("activation_id,decision_status")
        .in("activation_id", ids);
      const byActivation = new Map(
        ((decisions as Array<{ activation_id: string; decision_status: string }> | null) || []).map((row) => [row.activation_id, row.decision_status]),
      );
      pendingCommissionDecisionsCount = activationTickets.filter((ticket) => {
        const workflow = String(asMeta(ticket.metadata).workflow_status || "pending").trim().toLowerCase();
        if (!["validated", "signed"].includes(workflow)) return false;
        const decision = String(byActivation.get(ticket.id) || "").trim().toLowerCase();
        return !["approved", "rejected"].includes(decision);
      }).length;
    }
  } catch {
    pendingCommissionDecisionsCount = 0;
  }

  // Affiliation "a traiter" = nouveaux inscrits recents + décisions commission manquantes
  let recentSignupsCount = 0;
  try {
    const sinceIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const { count } = await supabaseAdmin
      .from("human_scout_notification_log")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "public_affiliate_signup")
      .gte("created_at", sinceIso);
    recentSignupsCount = Number(count || 0);
  } catch {
    recentSignupsCount = 0;
  }

  const affiliationPendingCount = Math.max(0, recentSignupsCount + pendingCommissionDecisionsCount + workflowPendingCount);
  const dashboardBadges: Record<string, number> = {
    "/admin/humain/marketplace": marketplacePendingCount,
    "/admin/humain/affiliation": affiliationPendingCount,
  };

  const sections = [
    {
      title: "Pilotage commercial",
      links: [
        { href: "/admin/humain/vitrines", label: "Vitrines" },
        { href: "/admin/humain/site-internet", label: "Site internet" },
        { href: "/admin/humain/direct", label: "Le Direct" },
        { href: "/admin/humain/comptes", label: "👥 Les comptes : protéger, libérer un e-mail, effacer" },
        { href: "/admin/humain/codes", label: "🎁 Les codes gratuits : offrir un Mini-moi" },
        { href: "/admin/humain/signales", label: "🚩 Les messages signalés entre Mini-moi" },
        { href: "/admin/humain/investisseurs", label: "💼 Les investisseurs : qui a ouvert sa page" },
        { href: "/admin/humain/surprises", label: "Les surprises du Fantôme" },
        { href: "/admin/humain/figurines-clients", label: "Les Mini-moi des clients" },
        { href: "/admin/humain/univers-essais", label: "Univers : les essais du lot 0" },
        { href: "/admin/humain/decouvrir", label: "📺 Découvrir : la sélection YouTube du jour" },
        { href: "/admin/humain/potes-ia", label: "🤖 Les potes IA : la fiche des vidéos et l’essai à l’aveugle" },
        { href: "/admin/humain/rushes", label: "🎬 La fabrique des rushes (mini-série)" },
        { href: "/admin/humain/salons", label: "🛋️ Découvrir : les salons ouverts (modération)" },
        { href: "/admin/humain/visage", label: "📷 L’essai du visage : ton Mini-moi fait ta tête" },
        { href: "/admin/humain/remise-a-zero", label: "🧹 Remettre l’ancienne appli à zéro (effacer tous ses comptes)" },
        { href: "/admin/humain/stockage", label: "🪶 Alléger le stockage (les images PNG rangées en WebP)" },
        { href: "/univers", label: "Univers : « Mon univers », l’accueil (essai — mène à l’étape où j’en suis)" },
        { href: "/univers/figurine", label: "Univers : le nouveau Mini-moi (essai)" },
        { href: "/univers/conversation", label: "Univers : la conversation avec Pablito (essai)" },
        { href: "/univers/monde", label: "Univers : mon univers (essai)" },
        { href: "/admin/humain/memes", label: "Les mèmes : ça marche ?" },
        { href: "/admin/humain/lieux-publics", label: "Les lieux publics d’« Autour »" },
        { href: "/admin/humain/ville", label: "La ville · signalements" },
        { href: "/admin/humain/signalements", label: "L’échange · signalements" },
        { href: "/admin/humain/scenes", label: "La ville · zones d'affiche" },
        { href: "/admin/humain/marketplace", label: "Marketplace" },
        { href: "/admin/humain/marketplace/tour-de-controle", label: "Tour de controle" },
        { href: "/admin/humain/affiliation", label: "Affiliation publique" },
      ],
    },
    {
      title: "Opérations humaines",
      links: [
        { href: "/admin/humain/chat", label: "Chat WhatsApp admin" },
        { href: "/admin/humain/campagne", label: "Campagne WhatsApp" },
        { href: "/admin/humain/voice", label: "Voix (IA)" },
        { href: "/admin/humain/eclaireurs", label: "Éclaireurs" },
        { href: "/admin/humain/clients", label: "Clients" },
        { href: "/admin/humain/notifications", label: "Notifications" },
      ],
    },
    {
      title: "Suivi & contrôle",
      links: [
        { href: "/admin/humain/cockpit", label: "Cockpit" },
        { href: "/admin/humain/commissions", label: "Commissions" },
        { href: "/admin/humain/sphere", label: "Sphère" },
      ],
    },
  ];

  const quickActions = [
    { href: "/admin/humain/marketplace", label: "Suivre les places", description: "Demandes, offres et statuts en cours." },
    { href: "/admin/humain/chat", label: "Lire les messages WhatsApp", description: "Boîte de réception admin et réponses." },
    { href: "/admin/humain/voice", label: "Suivre les appels IA", description: "Queue d'appels, résumés et enregistrements." },
    { href: "/admin/humain/affiliation", label: "Valider les tickets affiliation", description: "Suivi des apporteurs et commissions." },
    { href: "/admin/humain/cockpit", label: "Contrôler le cockpit", description: "Vue synthèse des signaux et exports." },
  ];

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">100% Humain</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Admin Popey Human</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground sm:text-base">
          Espace de pilotage organisé pour accéder rapidement aux actions quotidiennes importantes.
        </p>
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
          <p className="text-[11px] font-black uppercase tracking-[0.14em] text-emerald-800">Catalogue privilèges · Mois en cours</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-4xl font-black tracking-tight text-emerald-950 sm:text-5xl">{privilegeCatalogueMonthUniqueVisitors}</p>
              <p className="mt-1 text-xs font-semibold text-emerald-900/70">visiteurs uniques</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-black text-emerald-950 sm:text-xl">{privilegeCatalogueMonthViews}</p>
              <p className="text-xs font-semibold text-emerald-900/60">vues totales</p>
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <a
              key={action.href}
              href={action.href}
              className="relative rounded-xl border bg-slate-50 p-4 transition hover:border-emerald-300 hover:bg-emerald-50"
            >
              {dashboardBadges[action.href] > 0 ? (
                <span className="absolute right-3 top-3 inline-flex min-w-6 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-black text-white">
                  {dashboardBadges[action.href]}
                </span>
              ) : null}
              <p className="text-sm font-semibold">{action.label}</p>
              <p className="mt-1 text-xs text-muted-foreground">{action.description}</p>
            </a>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {sections.map((section, index) => (
          <article key={section.title} className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">{section.title}</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                Bloc {index + 1}
              </span>
            </div>
            <ul className="space-y-2.5 text-sm">
              {section.links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="flex items-center justify-between rounded-md px-2 py-1.5 transition hover:bg-slate-100"
                  >
                    <span className="flex items-center gap-2">
                      <span>{link.label}</span>
                      {dashboardBadges[link.href] > 0 ? (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                          {dashboardBadges[link.href]}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-muted-foreground">Ouvrir</span>
                  </a>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
