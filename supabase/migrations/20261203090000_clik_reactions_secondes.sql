-- ⚡ LA FRISE DES MOMENTS (phase 1, lot P2 — `docs/univers/suite.md`, 2.1 ; 3 décembre 2026).
--
-- Chaque réaction gardée dans le fil des vidéos ou dans un salon ouvert écrit une ligne ici : la maison (adultes ou
-- 15-17 ans), la vidéo, la clé courte de la personne, la seconde, la réaction. La frise d'une vidéo (les repères 😂 ⚡ ❤️
-- sur la barre de lecture) se lit en une requête, au lieu d'un fichier par personne. Une ligne par personne, par seconde
-- et par réaction.
--
-- Écrite et lue par le serveur seulement (clé d'administration) : aucune politique, aucun accès public.
--
-- APPLIQUER À LA MAIN, une fois, dans Supabase → SQL Editor → Run (elle se rejoue sans casser). Tant qu'elle ne l'est
-- pas, rien ne casse : pas de frise (`src/lib/direct/frise-serveur.ts`).

BEGIN;

CREATE TABLE IF NOT EXISTS public.clik_reactions_secondes (
  maison text NOT NULL CHECK (maison IN ('adultes', 'jeunes')),
  video text NOT NULL CHECK (video ~ '^[A-Za-z0-9_-]{6,20}$'),
  q text NOT NULL CHECK (q ~ '^[A-Za-z0-9_-]{4,16}$'),
  t integer NOT NULL CHECK (t BETWEEN 0 AND 86400),
  cle text NOT NULL CHECK (length(cle) BETWEEN 2 AND 20),
  le bigint NOT NULL,
  PRIMARY KEY (maison, video, q, t, cle)
);
CREATE INDEX IF NOT EXISTS clik_reactions_secondes_video ON public.clik_reactions_secondes (maison, video, le DESC);
CREATE INDEX IF NOT EXISTS clik_reactions_secondes_le ON public.clik_reactions_secondes (le);

ALTER TABLE public.clik_reactions_secondes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.clik_reactions_secondes FROM anon, authenticated;

COMMIT;
