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

## 26 décembre 2026 : la messagerie où vos Mini-moi vivent ensemble

Nouvelle direction du propriétaire (25 décembre) : clikme.fr montre la messagerie, où chaque proche a son décor vivant, et les
films tournés à deux. Maquette validée le 26 décembre (« tu peux mettre en ligne ») : https://claude.ai/artifact/CC6rWDngU6zmCuFCrtP7a4
(sources dans les fichiers du projet, `accueil-clikme/s1/` : `page.html`, `footer.html`, `legal/build.py`).

- **Cinq sections** dans `public/accueil/index.html` (styles `commun.css` et `footer.css`, images et vidéos dans `img/`) :
  1. « Vous deux. En Mini-moi. » : les selfies d'Élodie et Kilian reliés à leurs Mini-moi, qui passent de normal à Ange puis Démon.
  2. « Ce que tu ne dis pas, ton décor le montre. » : trois téléphones (Élodie met la pluie, Kilian change le ciel, Élodie remet son Ange).
  3. « Les grands jours, tournez votre film à deux. » : le film de 8 s, qui reste ensuite en haut de la conversation (Revoir, Partager).
  4. « Chaque proche, son décor. Chaque jour, sa scène. » : six lieux avec rebord, six personnages, six réactions.
  5. « Un selfie. Trois Mini-moi. » : 2,99 € une fois pour les trois, ou un code ; les films en plus (2 € les 8 s).
- Les vidéos repartent du début quand elles apparaissent. « Créer mon Mini-moi » → `/m` ; « J'ai un code » → `/m#selfie` ;
  « Se connecter » → `/m/retrouver` ; ClikMe Pro → pro.clikme.fr, seulement en pied de page.
- **Pied de page et pages légales** (statiques, `public/accueil/legal/`, au nom de Popey Coffee Shop SAS) servies par
  `src/proxy.ts` (`PAGES_LEGALES`) : `/legal/mentions`, `/legal/cgu`, `/legal/cgv`, `/legal/confidentialite`, `/contact`, et pour
  ClikMe Pro `/legal/pro-cgv`, `/legal/pro-cgu` (aussi sur pro.clikme.fr). Les anciennes adresses (`/legal/terms`, `/legal/privacy`,
  `/collection/confidentialite`) y mènent ; les anciennes pages (Popey Academy) restent dans `src/app/legal/` sans être servies.
- **À compléter** : le médiateur de la consommation (obligatoire, CGV § 8, à choisir par le propriétaire) ; la case de renonciation
  à la rétractation avant le paiement (CGV, article L221-28 13° du Code de la consommation).
- Pour changer une page légale : modifier `legal/build.py` dans les fichiers du projet, puis recopier ici en gardant les adresses
  absolues (`/accueil/img/…`, `/legal/…`).

## 28 décembre 2026 : « Tes messages prennent vie. »

Demandé par le propriétaire, maquette validée le même jour : https://claude.ai/artifact/Pbf5PdGdbPSncBGouAr77k. Ce qui l'emporte sur la
liste du 26 décembre. La page : `index.html`, `accueil.css`, `jeu.js` (et `commun.css`, `footer.css`, partagés avec les pages légales).

1. **« Tes messages prennent vie. »** : les deux Mini-moi sur leur nuage, et leurs messages qui sortent en bulles (`DIT`, calé sur la vidéo).
2. **« Une dispute ? Faites-en une scène. »** : western, film policier, telenovela. **Trois messages, huit secondes**, comme l'appli le permet
   (`docs/univers/album.md` § 37). Le western et la telenovela sont tirés des essais de quinze secondes, sans rien tourner. Tribunal et espace
   n'ont jamais été tournés : pas montrés.
3. **« Montre ce que tu ressens. Sans un mot. »** : une seule conversation jouée, trois étapes qui s'allument. Élodie n'écrit rien : elle met
   l'orage et son Démon. Kilian l'invite à prendre un café (l'attention de l'appli, `cafe.mp4`, filmée avec son vrai code, qui se joue toute
   seule). « Ça me ferait vraiment du bien. », et le soleil revient. Histoire du propriétaire, 28 décembre 2026, 17 h 14. Elle remplace les
   trois téléphones filmés (« on a du mal à comprendre en quelques secondes »). Rejeté : « Elle écrit Ça va, son décor dit le contraire ».
4. **« Kilian a écrit sur ta vitre. »** : la buée des attentions (§ 36), à essuyer du doigt. De haut en bas, le doigt fait défiler la page.
5. « Les grands jours, tournez votre film à deux. » : le film sur la Lune, en trois étapes.
6. **« Chaque proche, son décor. »** : trois vraies conversations de Kilian, l'une après l'autre (il le demande le même jour, 17 h). Élodie, sur le
   toit : le **Super Mini-moi** soulève son message et le lui porte. Fabiano, au pont : le zombie du matin, réveillé par la promesse d'un gâteau. Aurélia, au théâtre : l'ovation.
7. **« Invente un Mini-moi. »** : créer le sien, ce qu'il rapporte, le concours du mois. **Des crédits, jamais « un revenu » ni de l'argent.** Elle
   suit l'interrupteur de l'onglet (`minisPourTous`, `docs/univers/onglet-mini-moi.md`) : `src/proxy.ts` pose un témoin d'une minute
   (`clikme_minis`), que `jeu.js` lit.
8. « Un selfie. Trois Mini-moi. » : 2,99 €. **Le prix d'un film (« dès 1,50 € ») n'est écrit que là.**

- La phrase de Jade, 21 ans, une testeuse : avec son accord, confirmé par le propriétaire le 28 décembre 2026.
- `conversations.js` joue ces deux parties : une histoire par conversation (`HISTOIRES`), en boucle, seulement quand on la voit ; sur
  ordinateur, les trois ensemble, jamais une qui attend sans bouger (« rien ne se passe », le propriétaire). Tout le monde est assis. Les
  Mini-moi sont filmés (`img/v-*.webp`) ; décors et boucles viennent de `/presentation/`. `super.js` est le vrai jeu du Super Mini-moi
  (`src/app/m/super-jeu.ts`), le même fichier que la présentation privée : fabriqué, ne pas le modifier à la main. Il se charge en approchant.
- Moins d'animations demandé sur l'appareil : la fin de chaque conversation, sans rien jouer.
- Pas montrés tant qu'ils sont éteints : les abonnements.
- Essai : `mini-entree.mjs`.

## 29 décembre 2026 : le trio offert aux 50 premiers

Demandé par le propriétaire (« offrir les 50 premières inscriptions avec les 3 Mini-moi »), automatique, sans code. Maquette validée le même jour :
https://claude.ai/artifact/LX5Vf5nEJmmCfW5sEw5n2Z (sources dans les fichiers du projet, `accueil-clikme/cinquante-premiers/`).

- **Où ça se voit** : seulement en bas de l'accueil, à la place du prix (« je veux que ce soit juste à la fin, pas au début »), avec le vrai nombre
  de places restantes (`/api/mini/premiers`, gardé vingt secondes). Puis à l'entrée de `/m`. Toutes prises, le prix revient partout, tout seul.
- **Une place se prend selfie en main**, sans écran de paiement : regarder la page n'en bloque aucune. Un numéro posé sans jamais écraser, comme les
  codes à plusieurs : jamais une de trop. Trois par connexion et par jour au plus.
- **Qui y a droit** : une personne sans Mini-moi. Aussi l'ami invité depuis une conversation (« Prendre ma place »), et qui était parti avant de payer.
- **Une place pour un ami** : chacun des 50 en reçoit une, en plus des 50, à envoyer par un lien. Elle sert une fois, à qui n'a pas encore de
  Mini-moi ; tous deux sont amis dans Messages dès qu'elle sert.
- **Ce que ça coûte** : ≈ 0,15 $ par trio (trois images), 100 trios au plus, puis leurs gestes filmés avec le temps (`COUT_TRIO`), sous le plafond de
  20 par jour. Les Mini-moi sont des images : la limite de vidéos de Google ne les retarde pas.
- **L'arrêter ou changer le nombre** : `CLIKME_PREMIERS` sur Vercel (`0` : plus d'offre). Qui a pris une place : `/admin/humain/codes`.
- Les conditions : CGV § 2, « Offre de lancement ». Code : `mini-premiers-serveur.ts`. Essai : `mini-premiers.mjs`.
