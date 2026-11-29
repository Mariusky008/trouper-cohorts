-- ⏰ LE RÉVEIL DE L'APPLI ET LES RAPPELS DE MES GROUPES, PAR SUPABASE LUI-MÊME (29 novembre 2026 ; `docs/audit-ux.md`,
-- section 16).
--
-- GitHub ne tient pas ses tâches planifiées « toutes les cinq minutes » : le réveil (`.github/workflows/clikme-reveil.yml`)
-- n'a tourné que trois fois depuis sa création, les rappels de Mes groupes (`clikme-groupes-rappels.yml`) dix fois en trois
-- jours. Sans réveil, la toute première ouverture attend environ 5 s ; sans passage, « 🔔 … commence dans 10 minutes » ne
-- part presque jamais. Vercel (offre gratuite) n'accepte qu'une tâche planifiée par jour.
--
-- Ici, c'est la base qui appelle le site, avec deux extensions de Supabase incluses dans l'offre gratuite : `pg_cron`
-- (l'horloge) et `pg_net` (les appels, partis en arrière-plan, sans rien attendre) :
--   · « clikme-reveil », toutes les 4 minutes : chaque route du premier écran, sans cookie (elles répondent tout de suite
--     « pas de figurine sur ce téléphone », sans rien lire ni écrire pour personne ; seul le démarrage compte). La même
--     liste que le travail GitHub (l'essai `scripts/essai-reveil-route.mjs` vérifie qu'elles ne divergent pas) ;
--   · « clikme-groupes-rappels », toutes les 5 minutes : la route des rappels, avec le secret des tâches planifiées, lu
--     dans le coffre de Supabase (Vault) — jamais écrit ici. Sans secret dans le coffre : la route répond 401, rien ne part ;
--   · « clikme-reveil-menage », chaque nuit : l'historique des passages de plus de 7 jours s'efface.
--
-- À APPLIQUER À LA MAIN, une fois, dans Supabase → SQL Editor → Run (il se rejoue sans casser). Puis, pour les rappels,
-- une fois aussi (le secret est celui de la variable CRON_SECRET de Vercel ; il ne sort pas de Supabase) :
--   select vault.create_secret('<le secret CRON_SECRET de Vercel>', 'clikme_cron_secret');
-- Pour voir les derniers passages :
--   select j.jobname, d.status, d.start_time from cron.job_run_details d join cron.job j using (jobid)
--   order by d.start_time desc limit 10;
--   select status_code, created from net._http_response order by created desc limit 12;
-- Pour tout arrêter : select cron.unschedule('clikme-reveil'); select cron.unschedule('clikme-groupes-rappels');

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- (rejoué : les anciennes versions des trois tâches s'en vont d'abord)
select cron.unschedule(jobid) from cron.job where jobname in ('clikme-reveil', 'clikme-groupes-rappels', 'clikme-reveil-menage');

select cron.schedule(
  'clikme-reveil',
  '*/4 * * * *',
  $reveil$
  select net.http_get(
    url := 'https://www.clikme.fr/api/direct/' || r,
    headers := '{"User-Agent": "clikme-reveil"}'::jsonb,
    timeout_milliseconds := 30000
  )
  from unnest(array[
    'ma-figurine', 'ma-figurine?reactions=1', 'ma-figurine?mois=1', 'rituel', 'activite?compter=1', 'proches',
    'fil-videos', 'fil-videos?autour=1', 'tele-du-jour', 'salons-ouverts?accueil=1', 'mes-groupes', 'ma-piece'
  ]) as r;
  $reveil$
);

select cron.schedule(
  'clikme-groupes-rappels',
  '*/5 * * * *',
  $rappels$
  select net.http_get(
    url := 'https://www.clikme.fr/api/cron/groupes-rappels',
    headers := jsonb_build_object(
      'User-Agent', 'clikme-rappels',
      'Authorization', 'Bearer ' || coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'clikme_cron_secret' limit 1), '')
    ),
    timeout_milliseconds := 60000
  );
  $rappels$
);

select cron.schedule(
  'clikme-reveil-menage',
  '17 3 * * *',
  $menage$
  delete from cron.job_run_details where end_time < now() - interval '7 days';
  $menage$
);
