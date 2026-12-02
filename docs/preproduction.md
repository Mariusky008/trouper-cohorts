# 🧪 La préproduction (phase 0, lot S6)

Décidée le 2 décembre 2026 (`docs/univers/suite.md`, 4.1) : à trois utilisateurs, il y avait déjà beaucoup de bugs, et
chaque PR partait directement sur la vraie base. Désormais, chaque PR s'essaie d'abord sur une copie vide de la base,
sur un vrai téléphone, avant la mise en ligne.

## 1. Ce qui existe

- **Le projet Supabase de préproduction** : « clikme-preprod » (réf. `qgcnevdjjvjfsikkbrii`), créé par le propriétaire
  le 2 décembre 2026, en offre gratuite. Il ne contient aucune donnée de la production.
- **Les déploiements « Preview » de Vercel** (un par PR) s'y branchent : ils ne touchent jamais la vraie base.
- **La forme de la base se recopie à la main** : la tâche GitHub « Préproduction : recopier la forme de la base »
  (`.github/workflows/preprod-copier-schema.yml`).
  - Pourquoi une copie de la forme, et pas les migrations : la production a été montée en partie à la main (`profiles`,
    `admins`, `human_members`, `human_habitants`… n'ont pas de migration). Rejouer `supabase/migrations/` sur un projet
    neuf échoue dès la première (essayé le 2 décembre 2026 sur un Postgres local).
  - Elle LIT la production (`pg_dump --schema-only`, schéma `public`, et la liste des seaux du stockage) et l'ÉCRIT dans
    la préproduction. Jamais les données. Elle refuse de tourner si la préproduction désigne la production.
  - À relancer après une migration appliquée en production (ou appliquer la même migration dans les deux projets).

## 2. Ce que fait le propriétaire, une fois

Les clés ne passent jamais dans la discussion ni dans le dépôt.

1. **Les deux chaînes de connexion, dans GitHub** (dépôt, Settings, Secrets and variables, Actions, New repository
   secret) :
   - `PROD_DB_URL` : Supabase, projet de production, bouton « Connect », onglet « Connection string », **« Session
     pooler »** (les machines de GitHub ne savent pas joindre la connexion directe), avec le mot de passe de la base ;
   - `PREPROD_DB_URL` : la même chose pour « clikme-preprod ».
2. **Lancer la copie** : GitHub, onglet Actions, « Préproduction : recopier la forme de la base », Run workflow.
3. **Les variables de Vercel pour « Preview » seulement** (Vercel, projet, Settings, Environment Variables) :
   `NEXT_PUBLIC_SUPABASE_URL` (`https://qgcnevdjjvjfsikkbrii.supabase.co`), `NEXT_PUBLIC_SUPABASE_ANON_KEY` et
   `SUPABASE_SERVICE_ROLE_KEY` (Supabase, clikme-preprod, Settings, API Keys). Les mêmes variables de la production
   restent cochées pour « Production » seulement.

## 3. Avant chaque mise en ligne : les gestes sur un vrai iPhone

Sur l'adresse « Preview » de la PR (Vercel la donne dans la PR), avec un compte de préproduction :

1. Ouvrir l'appli : le fil de Découvrir apparaît en moins de 2 s, avec les vidéos du jour.
2. Créer une figurine depuis un selfie, choisir sa pièce.
3. Réagir sur une vidéo : la figurine prend la scène ; « Envoyer ma réaction » donne l'image.
4. Entrer dans la salle d'une vidéo (🛋️ Entrer), en ressortir en glissant.
5. Dire un mot sur une vidéo ; le retrouver dans la discussion.
6. Mes groupes : la page s'ouvre en moins de 2 s.
7. Ma maison : la pièce, la figurine, l'étagère.
8. La cloche 🛎️ : les dernières activités.
9. Mettre l'appli en arrière-plan une minute, revenir : rien ne s'est perdu.

**Le budget de vitesse** : chaque écran en moins de 2 s. Au-delà, ça se corrige avant la mise en ligne.
