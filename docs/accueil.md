# L'accueil de clikme.fr : deux portes

Décidé par le propriétaire le 20 décembre 2026, codé le 21 : l'essentiel de ClikMe devient les Mini-moi (grand public) et
ClikMe Pro (la série du commerce). `clikme.fr` les montre donc en premier.

- **La page** : `public/accueil/index.html` (statique, avec ses images et vidéos dans `public/accueil/`), servie sur « / »
  par `src/proxy.ts`, et sur `/accueil` par `next.config.ts`. Maquette validée :
  https://claude.ai/artifact/Bb9WyRv176zNDgMh8vDnKJ (sources dans les fichiers du projet, `accueil-clikme/v1/`).
- **Deux portes, très peu de texte** : titre « Ton Mini-moi entre en scène. », deux grandes vidéos côte à côte.
  - « Créer mon Mini-moi » → `/collection` (l'inscription actuelle : selfie → Mini-moi). « Se connecter » y mène aussi
    (« J'ai déjà un Mini-moi »).
  - « Je suis commerçant » / « Créer ma série » → `https://pro.clikme.fr`, la page d'arrivée de ClikMe Pro (`/commerce`).
    L'adresse est dans UNE constante (`PRO`, dans le script de la page) : tous les liens `data-pro` la prennent.
- **L'ancien accueil** (le site du commerce en direct, la page des commerçants démarchés) n'est pas effacé : il reste à
  `clikme.fr/commercants`, avec un lien discret en pied de page (« Sites pour commerçants »). Pour le remettre à la
  racine, remettre `/commercants/index.html` dans le bloc de `src/proxy.ts`.
- Aucun prix affiché. À l'écran, « Mini-moi », jamais « figurine ».
