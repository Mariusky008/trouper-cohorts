-- 🎭 LE FIL DES FIGURINES (lot F1 — `docs/univers/fil-figurines.md` ; 3 décembre 2026).
--
-- Une ligne par vidéo de figurine publiée : qui (`h`), pour quelle maison (« adultes » ou « jeunes », les 15-17 ans entre
-- eux), le jour (heure de Paris), où sont la vidéo et sa vignette dans le seau privé des figurines, sa durée, le sujet
-- choisi et la question du jour. `reponse_a` : la vidéo à laquelle elle répond (lot F3). `efface` : effacée par son
-- auteur (les fichiers partent, la ligne reste marquée).
--
-- Le fil lit les vidéos d'une maison, d'aujourd'hui et d'hier, en UNE requête quand on l'ouvre (jamais en boucle).
--
-- Écrite et lue par le serveur seulement (clé d'administration) : aucune politique, aucun accès public.
--
-- APPLIQUER À LA MAIN, une fois, dans Supabase → SQL Editor → Run (elle se rejoue sans casser), en production ET en
-- préproduction. Tant qu'elle ne l'est pas, rien ne casse : le fil reste vide et « Publier » dit « bientôt ».

BEGIN;

CREATE TABLE IF NOT EXISTS public.clik_videos_figurines (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9]{12}$'),
  h text NOT NULL,
  maison text NOT NULL CHECK (maison IN ('adultes', 'jeunes')),
  jour text NOT NULL CHECK (jour ~ '^\d{4}-\d{2}-\d{2}$'),
  le bigint NOT NULL,
  chemin text NOT NULL CHECK (length(chemin) BETWEEN 10 AND 200),
  vignette text NOT NULL CHECK (length(vignette) BETWEEN 10 AND 200),
  duree real NOT NULL CHECK (duree > 0 AND duree <= 61),
  type text NOT NULL,
  sujet text,
  question text CHECK (question IS NULL OR length(question) <= 200),
  reponse_a text REFERENCES public.clik_videos_figurines (id) ON DELETE SET NULL,
  fiche jsonb NOT NULL DEFAULT '{}'::jsonb,
  efface boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS clik_videos_figurines_maison_jour ON public.clik_videos_figurines (maison, jour, le DESC) WHERE NOT efface;
CREATE INDEX IF NOT EXISTS clik_videos_figurines_h_jour ON public.clik_videos_figurines (h, jour);
CREATE INDEX IF NOT EXISTS clik_videos_figurines_reponse ON public.clik_videos_figurines (reponse_a) WHERE reponse_a IS NOT NULL;

ALTER TABLE public.clik_videos_figurines ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.clik_videos_figurines FROM anon, authenticated;

COMMIT;
