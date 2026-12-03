-- 🚦 LE RÉVEIL S'ARRÊTE (3 décembre 2026).
--
-- Vercel a mis le site en pause le 2 décembre au soir : l'offre gratuite donne 4 heures de calcul (« Fluid Active CPU »)
-- sur 30 jours, et elles étaient dépassées. Le réveil (`20261129160000_clik_reveil.sql`) appelait 12 routes toutes les
-- 4 minutes, jour et nuit, soit environ 4 300 appels par jour, seulement pour garder les fonctions chaudes : on l'arrête.
-- La toute première ouverture après un long silence redevient un peu plus lente (quelques secondes).
--
-- Les rappels de Mes groupes (« 🔔 … commence dans 10 minutes ») continuent : ils servent à quelqu'un.
--
-- APPLIQUER À LA MAIN, une fois, dans Supabase → SQL Editor → Run (elle se rejoue sans casser).

select cron.unschedule(jobid) from cron.job where jobname = 'clikme-reveil';
