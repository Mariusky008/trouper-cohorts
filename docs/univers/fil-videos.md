# 🎞️ Découvrir : le fil des vidéos du jour

## 1. D'où ça vient

Le 28 novembre 2026, le propriétaire, sur le fil « de pièce en pièce » (`fil.md`) : « le fait de devoir rentrer et sortir des
salons est très déplaisant ! Il faudrait imaginer un autre système où on scroll juste les vidéos du jour, dans le désordre
et sans que ce soit par thème, avec peut-être un filtre en haut […] De plus, je trouve que la vidéo prend trop peu de place
par rapport aux figurines dans les salons. »

Puis, sur une première maquette : « Ça perd tout l'intérêt de voir les autres réagir en direct, et ce qu'ils disent ? »
La maquette refaite (https://claude.ai/artifact/Pv2122zaPma4XMHEM6uprL) garde les deux : la vidéo en grand, et les gens
dessus.
- **Chaque vidéo est son propre salon** : on y entre en s'arrêtant dessus, on en sort en glissant.
- **Les autres sont sur la vidéo** : leurs réactions et leurs mots passent à leur seconde.
- **La salle se déplie d'un toucher.**

Elle remplace le lot 3 de l'audit UX (les salons vides ; `docs/audit-ux.md`, section 13).

## 2. Les décisions du propriétaire

- **La règle de présence**, la sienne : « la figurine apparaît dans la salle seulement si je déplie, parce que ça voudrait
  dire que je suis intéressé pour interagir avec les autres ». Avec deux ajustements acceptés :
  - réagir ou dire un mot fait aussi entrer dans la salle ;
  - ceux qui regardent sans entrer sont comptés, sans nom ni figurine : « 🔴 12 en direct », « 9 autres regardent, sans
    entrer ».
- **Le reste de la règle** :
  - replier la salle ne fait pas sortir ;
  - glisser à une autre vidéo fait sortir, après quelques secondes ;
  - dans une salle quittée, il ne reste que ses réactions et ses mots, jamais sa figurine assise.
- **Ses cinq choix** (« Oui pour les cinq ») :
  - le fil remplace les salons par thème, et la séance entre proches et Mes groupes restent ;
  - les vidéos partent sans le son, et une fois activé, le son reste pour la visite ;
  - la vidéo est en pleine largeur par défaut, « ⤢ Plus grand » au choix ;
  - l'ordre : ce que ses proches ont aimé, puis ses passions, puis le plus regardé du jour, mélangés ;
  - les vidéos en hauteur prennent tout l'écran.
- **D'abord pour lui et les comptes de test**, puis pour tous, une fois qu'il l'a essayé sur son téléphone.

## 3. Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| FV1 | Les vidéos : le fil, le filtre, la vidéo en grand, les autres à leur seconde, réagir, « Dis un mot » | fait (section 4) |
| FV2 | La présence : « 🔴 12 en direct », entrer et sortir, la salle qui se déplie, ceux qui regardent sans entrer | à faire |
| FV3 | La mesure, sans nom : pour chaque vidéo vue, qui déplie, qui réagit, qui écrit ; à lire dans l'admin | à faire |

## 4. Le lot FV1 : ce qui est fait

**L'allumer** : `?fil=videos` (par exemple `https://www.clikme.fr/collection?fil=videos#decouvrir`) l'allume sur ce
téléphone, et `?fil=pieces` remet le fil « de pièce en pièce ». Le choix est gardé sur le téléphone seulement
(`clikme-fil-videos`), rien n'est rangé ailleurs. Ce n'est pas une protection : n'importe qui connaissant le lien peut
l'allumer chez lui, et ce n'est qu'un autre écran sur les mêmes données.

**L'écran** (`app/collection/fil-videos.tsx`) :
- **En haut, le filtre** : « Tout », ses passions, puis les autres thèmes qui ont des vidéos aujourd'hui.
- **Une vidéo par carte**, en pleine largeur :
  - le thème, et pourquoi elle est là (« Léa a réagi », « Pour toi : ⚽ Foot et sport », « Tendance aujourd'hui ») ;
  - la vidéo ; « ⤢ Plus grand » la recadre au centre en 4:5 ; une vidéo en hauteur prend l'écran en hauteur ;
  - la rangée : les têtes de ceux qui ont réagi (ses proches bordés d'or, toi en rose), « Léa, Hugo et 9 autres ont
    réagi » ;
  - les six réactions des salons (😂 ❤️ 😱 😠 😢 👏), et « 💬 14 », qui ouvre la discussion de la vidéo ;
  - « Dis un mot sur cette vidéo… » ;
  - le titre, la chaîne, les vues.
- **La vidéo à l'écran joue**, une seule à la fois, sans le son au départ (`apercu-video.tsx` : un seul lecteur pour tout
  le fil, et le son donné une fois reste pour les suivantes).
- **Les autres, à leur seconde** :
  - ceux qui l'ont vue avant : leur figurine et leur émoji passent à droite, au moment où ils ont réagi ;
  - ce qu'ils ont dit pendant la vidéo passe en bas à gauche, trois mots au plus ;
  - le lecteur dit sa seconde (`secondeDeLApercu`), et un seul métronome sert tout le fil ;
  - la première seconde vue, un saut ou la vidéo qui recommence ne font pas de rafale.
- **Réagir** :
  - sa figurine prend la scène, avec le grand moment des salons ;
  - sa réaction est gardée à sa seconde ;
  - la première fois : « Ta figurine a réagi : ceux qui la regarderont après toi le verront. » Si « Ma figurine peut
    réapparaître » est coupé, l'écran dit que personne d'autre ne le verra.
- **« Dis un mot »** : l'accord la première fois sur ce téléphone, celui de la discussion (« 🌍 Lu par tous ceux qui la
  regardent »). Le mot passe tout de suite sur la vidéo, et il est publié dans la discussion de la vidéo, avec sa seconde.
- **Ce qui vit sur une vidéo** (ceux d'avant, les mots) n'est chargé que quand elle approche de l'écran (800 px avant).
- **Sans âge dit** : la question « as-tu 18 ans ou plus ? » d'abord, celle du fil « de pièce en pièce ».

**L'ordre** (`ordreDesVideos`, partagé, essayé sans téléphone par `scripts/verifier-fil-videos.mjs`) :
- trois réserves :
  - ce que ses proches ont aimé aujourd'hui, le plus de proches d'abord ;
  - ses passions, les thèmes à tour de rôle, chacun par vues décroissantes ;
  - le reste, le plus regardé d'abord ;
- mélangées selon un motif : un de ses proches, deux de ses passions, un du plus regardé, et on recommence ;
- jamais deux vidéos du même thème de suite, quand on peut l'éviter ; une vidéo dans deux thèmes n'y est qu'une fois.

## 5. Le code

- `lib/direct/fil-videos.ts` (partagé) : les types (`CarteVideo`, `FilVideos`, `DetailsVideo`), `ordreDesVideos`,
  `themesDuFiltre`, les phrases (`PHRASES_FIL_VIDEOS`), les réactions (`REACTIONS_FIL` : celles des salons).
- `lib/direct/fil-videos-serveur.ts` : il lit ce qui existe déjà.
  - **La sélection de la nuit**, thème par thème (`decouvrir/selection/<jour>/<thème>[-jeunes].json`), celle d'hier si la
    nuit n'est pas passée. Les 15-17 ans ont la leur, sans le thème des jeunes parents : les deux maisons ne se croisent
    pas.
  - **Ceux qui l'ont vue avant** : la mémoire des salons ouverts (« salon toujours rempli »,
    `decouvrir/salons-vus/<maison>/<vidéo>/<q>.json`). Le fil et les salons la partagent : une réaction dans l'un se voit
    dans l'autre. `spectateursDeLaVideo` (dans `salons-ouverts-serveur.ts`) en est le cœur, commun aux deux.
  - **Les mots** : ceux de la discussion de la vidéo (`ecritsDeLaVideo`), qui ont une seconde (`t`). Un mot dit depuis le
    fil la garde.
  - **Ce que ses proches ont aimé aujourd'hui** (`lib/direct/fil-aimees-serveur.ts`) :
    - chacun a une fiche par jour, `decouvrir/fil-aime/<jour>/<maison>/<q>.json` = { h, prenom, videos } ;
    - elle est écrite quand il réagit, dans le fil comme dans un salon ouvert (`noterVuAuSalon`) ;
    - le fil de ses proches la lit, une fiche par proche, quarante au plus ;
    - elle n'est écrite, et relue, que si « Ma figurine peut réapparaître dans les salons » est allumé.
- `GET /api/direct/fil-videos` → `{ fil }` ; `GET ?video=<id>` → `{ details }` ; `POST { action: "reagir", id, t, cle }`
  → `{ ok, garde }` (douze réactions par minute au plus) ; `POST { action: "dire", id, t, texte, accord }` → `{ ecrit }`
  (la modération de la discussion). Sans figurine : 401 ; sans âge : 403 avec `age`.
- **La sélection de la nuit note les vidéos en hauteur** (`hauteur`, dans `selection-serveur.ts`) : avec `maxWidth`,
  YouTube donne la taille du lecteur, et une vidéo plus haute que large est en hauteur.
- `ma-collection.tsx` : l'onglet Découvrir montre `FilVideos` à la place de `FilDecouvrir` sur les téléphones où il est
  allumé.

**Les essais** :
- `scripts/verifier-fil-videos.mjs`, sans téléphone : l'ordre, le filtre, les phrases ;
- `scripts/essai-fil-videos-route.mjs` :
  - la nuit qui note les vidéos en hauteur ;
  - l'ordre et le filtre de Léa ; Inès (16 ans), qui ne voit que les vidéos des 15-17 ans ; 401 et l'âge ;
  - Hugo réagit : « Hugo a réagi » en tête du fil de Léa, ses réactions à leur seconde, avant celles de Zoé ;
  - doucement (429) ;
  - Léa réagit et dit un mot : l'accord, un lien refusé, le mot dans la discussion ;
  - « réapparaître » coupé : Hugo n'est plus montré, ni en tête du fil, et ce qu'il fait n'est plus gardé ;
- `scripts/navigateur/fil-videos.mjs`, sur un iPhone, avec un faux lecteur qui avance d'une seconde par seconde :
  - `?fil=videos`, la vidéo en pleine largeur, « Hugo a réagi » ;
  - à 0:01 la figurine de Hugo et son 😂, à 0:01,5 le mot de Zoé ;
  - ❤️ et le grand moment, « Toi » dans la rangée ;
  - « Dis un mot » et l'accord, puis 💬 2 ;
  - le filtre, « ⤢ Plus grand » en 4:5, la vidéo en hauteur ;
  - `?fil=pieces`.
