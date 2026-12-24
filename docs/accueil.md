# L'accueil de clikme.fr : le Mini-moi, et une porte vers pro.clikme.fr

Décidé par le propriétaire le 20 décembre 2026, codé le 21 : l'essentiel de ClikMe devient les Mini-moi (grand public) et
ClikMe Pro (la série du commerce). `clikme.fr` les montre donc en premier.

- **La page** : `public/accueil/index.html` (statique, avec ses images et vidéos dans `public/accueil/`), servie sur « / »
  par `src/proxy.ts`, et sur `/accueil` par `next.config.ts`. Maquette validée :
  https://claude.ai/artifact/Bb9WyRv176zNDgMh8vDnKJ (sources dans les fichiers du projet, `accueil-clikme/v1/`).
- **Deux portes, très peu de texte** : titre « Ton Mini-moi entre en scène. », deux grandes vidéos côte à côte.
  - « Créer mon Mini-moi » → `/m`, la nouvelle appli (voir plus bas, 23 décembre). « Se connecter » → `/m/retrouver`
    (« J'ai déjà un Mini-moi »).
  - « Je suis commerçant » / « Créer ma série » → `https://pro.clikme.fr`, la page d'arrivée de ClikMe Pro (`/commerce`).
    L'adresse est dans UNE constante (`PRO`, dans le script de la page) : tous les liens `data-pro` la prennent.
- **L'ancien accueil** (le site du commerce en direct, la page des commerçants démarchés) n'est pas effacé : il reste à
  `clikme.fr/commercants`, avec un lien discret en pied de page (« Sites pour commerçants »). Pour le remettre à la
  racine, remettre `/commercants/index.html` dans le bloc de `src/proxy.ts`.
- Aucun prix affiché. À l'écran, « Mini-moi », jamais « figurine ».

## 22 décembre 2026 : deux pages séparées

Le propriétaire : « on s'y perd entre les utilisateurs normaux et les commerçants, faudrait peut-être séparer ». Maquette v2
validée (même adresse que plus haut, sources `accueil-clikme/v2/`) :

- **clikme.fr ne parle qu'au grand public.** Titre « Ton Mini-moi entre en scène. », une phrase, « Créer mon Mini-moi », et
  UNE grande vidéo (Kilian, son Ange et son Démon sur les épaules) ; sur ordinateur, le texte à gauche et la vidéo à droite.
  Puis « Un selfie suffit. » en trois images, et « Et toi, ton Mini-moi ressemble à quoi ? ».
- **Les commerçants** : un bouton « Je suis commerçant » en haut, et un seul bandeau en bas (« Tu as un commerce ? Fais-en
  une série. »), tous deux vers pro.clikme.fr (constante `PRO`, liens `data-pro`).
- **Le son de la vidéo** : la page la lance AVEC le son ; si le navigateur refuse (une première visite, presque partout),
  elle tourne muette et le son s'allume au premier geste n'importe où sur la page (clic, toucher, touche). Le son passe par
  une vidéo neuve, jamais muette, lancée dans le geste : démuter l'ancienne ne marchait pas chez le propriétaire.
- **pro.clikme.fr sur ordinateur** (`src/app/commerce/accueil-pro.tsx`) : fond sombre sur tout l'écran, l'épisode collé à
  droite, le texte, les étapes et la semaine à gauche ; « Créer ma série » garde sa colonne.

## 23 décembre 2026 : clikme.fr mène à la nouvelle appli

Décidé par le propriétaire : la page des particuliers est la nouvelle appli (`/m`, `docs/univers/mini-clikme.md` § 3.8). Un
Mini-moi est offert par l'avis chez un pro ; par clikme.fr, il est payant (2,99 €).

- **L'ancienne appli** (`/collection`) n'est pas effacée. Son adresse : **`clikme.fr/ancien`**. Elle garde l'ancienne appli sur ce
  téléphone (cookie `clikme_ancienne`, un an) puis ouvre `/collection`, où tiennent ses notifications et son installation.
- **`/collection` tout court mène à `/m`**, sauf pour qui a déjà affaire à l'ancienne : son compte (`clikme_habitant`), une
  invitation ou une notification (une adresse avec `?…`), une page partagée (`/scene`, `/bande`…). La règle, en un seul endroit :
  `src/lib/porte-collection.ts`, appelée par `src/proxy.ts`.
- `CLIKME_COLLECTION_OUVERTE=1` retire cette porte (la CI, pour les essais de l'ancienne appli). Essai : `mini-entree.mjs`.

**L'aperçu dans WhatsApp** (24 décembre 2026) : `/api/mini/apercu?x=accueil`, dessiné par `src/lib/og/scene-partage.tsx`
(`docs/univers/mini-clikme.md` § 3.10). `public/accueil/partage.jpg` n'est plus utilisé, gardé pour les liens déjà partagés.
