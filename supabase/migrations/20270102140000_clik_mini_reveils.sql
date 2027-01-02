-- ⏰ LE RÉVEIL DU PETIT CLIKME, EN SECOURS (2 janvier 2027 ; `docs/univers/reveil.md`, § 7).
--
-- Le réveil sonne dans la page restée ouverte. Si elle s'est fermée pendant la nuit, une notification part une minute après l'heure. Un réveil
-- réglé = une ligne ici, effacée dès qu'il a sonné ou qu'on l'arrête.
--
-- 🚦 L'horloge tourne dans la base, chaque minute, mais n'appelle le site QUE SI un réveil est dû : sans réveil, aucun appel, donc rien ne
-- s'use sur Vercel (le site a déjà été mis en pause pour des appels inutiles, `20261203060000_clik_reveil_arrete.sql`).
--
-- À APPLIQUER À LA MAIN, une fois, dans Supabase → SQL Editor → Run (il se rejoue sans casser). Le secret est celui des rappels de Mes groupes,
-- déjà dans le coffre (`20261129160000_clik_reveil.sql`). Tant qu'il n'est pas appliqué, le réveil marche, sans la notification.
-- Pour arrêter : select cron.unschedule('clikme-mini-reveils');

create table if not exists public.clik_mini_reveils (
  mini text primary key,
  quand timestamptz not null
);
create index if not exists clik_mini_reveils_quand on public.clik_mini_reveils (quand);
-- (le serveur seul y touche)
alter table public.clik_mini_reveils enable row level security;
revoke all on public.clik_mini_reveils from anon, authenticated;

create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'clikme-mini-reveils';
select cron.schedule(
  'clikme-mini-reveils',
  '* * * * *',
  $reveils$
  select net.http_get(
    url := 'https://www.clikme.fr/api/cron/mini-reveils',
    headers := jsonb_build_object(
      'User-Agent', 'clikme-mini-reveils',
      'Authorization', 'Bearer ' || coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'clikme_cron_secret' limit 1), '')
    ),
    timeout_milliseconds := 60000
  )
  where exists (select 1 from public.clik_mini_reveils where quand <= now());
  $reveils$
);
