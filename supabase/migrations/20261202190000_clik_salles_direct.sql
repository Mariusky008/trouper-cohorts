-- 🛋️ LE DIRECT DES SALLES DANS LA VRAIE BASE (phase 0, lot S5 — `docs/univers/suite.md`, 4.1 ; 2 décembre 2026).
--
-- Les journaux de Vercel du 2 décembre au soir : « [stockage] dépôt refusé … Too many connections issued to the
-- database ». Qui est dans la salle d'une vidéo du fil, qui la regarde, et ce qui vient de s'y passer (une réaction, un
-- mot, un geste) étaient des petits fichiers du Storage : chaque téléphone relisait la salle toutes les 4 s, soit trois
-- listes et des dizaines de lectures de fichiers — chacune une connexion à la base. Ici, deux tables : la salle se lit en
-- deux requêtes.
--
--   · `clik_salle_presence` : une ligne par personne et par salle (`lieu` : « fil/<maison>/<vidéo> »), avec la dernière
--     fois qu'elle la regardait (`regarde_le`) et, si elle y est entrée, la dernière fois qu'elle l'a dit (`dedans_le`),
--     en millisecondes ; `fiche` : son prénom, sa figurine, depuis quand (ce que la salle montre d'elle) ;
--   · `clik_salle_evenements` : ce qui vient de se passer, gardé quelques minutes (le serveur efface les vieux).
--
-- Écrites et lues par le serveur seulement (clé d'administration) : aucune politique, aucun accès public.
--
-- APPLIQUER À LA MAIN, une fois, dans Supabase → SQL Editor → Run (elle se rejoue sans casser). Tant qu'elle ne l'est
-- pas, rien ne casse : le serveur garde les anciens fichiers (`src/lib/direct/salle-direct-serveur.ts`).

BEGIN;

CREATE TABLE IF NOT EXISTS public.clik_salle_presence (
  lieu text NOT NULL CHECK (length(lieu) BETWEEN 3 AND 160),
  q text NOT NULL CHECK (q ~ '^[A-Za-z0-9_-]{4,16}$'),
  h text NOT NULL,
  regarde_le bigint,
  dedans_le bigint,
  fiche jsonb NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (lieu, q)
);
CREATE INDEX IF NOT EXISTS clik_salle_presence_regarde ON public.clik_salle_presence (regarde_le);

CREATE TABLE IF NOT EXISTS public.clik_salle_evenements (
  id text PRIMARY KEY CHECK (length(id) BETWEEN 10 AND 60),
  lieu text NOT NULL CHECK (length(lieu) BETWEEN 3 AND 160),
  q text NOT NULL,
  le bigint NOT NULL,
  fiche jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS clik_salle_evenements_lieu_le ON public.clik_salle_evenements (lieu, le);
CREATE INDEX IF NOT EXISTS clik_salle_evenements_le ON public.clik_salle_evenements (le);

ALTER TABLE public.clik_salle_presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clik_salle_evenements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.clik_salle_presence FROM anon, authenticated;
REVOKE ALL ON public.clik_salle_evenements FROM anon, authenticated;

COMMIT;
