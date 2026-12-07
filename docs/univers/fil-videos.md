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
- **D'abord pour lui et les comptes de test**, puis pour tous, une fois qu'il l'a essayé sur son téléphone : « Ouvre le
  nouveau fil à tous » (29 novembre 2026), avec ce que le fil « de pièce en pièce » portait déjà (section 8).

## 3. Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| FV1 | Les vidéos : le fil, le filtre, la vidéo en grand, les autres à leur seconde, réagir, « Dis un mot » | fait (section 4, PR #356) |
| FV2 | La présence : « 🔴 12 en direct », entrer et sortir, la salle qui se déplie, ceux qui regardent sans entrer | fait (section 6, PR #357) |
| FV3 | La mesure, sans nom : pour chaque vidéo vue, qui déplie, qui réagit, qui écrit ; à lire dans l'admin | fait (section 7, PR #358) |
| FV4 | Pour tous : « Quoi de neuf ? » et la surprise d'une visite en haut, les séances des proches et un rendez-vous de Mes groupes entre les vidéos ; `?fil=pieces` en secours | fait (section 8, PR #359) |
| FV5 | Les retours du 29 novembre, première partie : l'attente au démarrage, le menu collé en bas, la salle qui se refermait, la réaction déformée, « Envoyer ta réaction » | fait (section 9) |
| FV6 | Les retours du 29 novembre, seconde partie : la salle en plein écran, l'ordinateur | fait (section 10) |
| FV7 | La fiche d'une figurine de la salle, comme dans les salons (passions, gestes, proche, maison, mots, ne plus voir, signaler) | fait (section 11) |
| FV8 | Les retours du 29 novembre après-midi : la vidéo en hauteur visible dans la salle (téléphone), la réaction qui ne s'étire plus, les figurines plus grandes, les thèmes à gauche (ordinateur), la discussion dans une feuille | fait (section 12) |
| FV8b | ⏸ La pause : un toucher sur la vidéo la met en pause, un autre la relance | fait (section 13) |
| FV9 | Les jeux des salons dans la salle du fil (🙋 « Qui est d'accord ? », 🎯 « Je te mets au défi ») | fait (section 14) |

## 4. Le lot FV1 : ce qui est fait

**L'allumer** (jusqu'au lot FV4 ; depuis, c'est le fil de tous, section 8) : `?fil=videos` l'allumait sur ce téléphone,
et `?fil=pieces` remettait le fil « de pièce en pièce ». Le choix est gardé sur le téléphone seulement
(`clikme-fil-videos`), rien n'est rangé ailleurs. Ce n'est pas une protection, seulement un autre écran sur les mêmes
données.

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
- `ma-collection.tsx` : l'onglet Découvrir montre `FilVideos` (depuis le lot FV4, partout, sauf sur un téléphone où
  `?fil=pieces` a remis `FilDecouvrir`).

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

## 6. Le lot FV2 : la salle de la vidéo, en direct

**À l'écran** (`fil-videos.tsx`), sur la vidéo qui joue :
- **« 🔴 12 en direct »** en haut, à la place de la raison : tous ceux qui la regardent en ce moment, soi exclu.
- **La rangée nomme ceux qui sont dans la salle**, leur tête cerclée de rose, et compte les autres : « Léa, Hugo et Karim
  sont dans la salle · 9 autres regardent, sans entrer ». Avec personne dedans : « 4 la regardent en ce moment, personne
  dans la salle ». Avec personne du tout : la phrase du lot FV1 (« Léa, Hugo et 9 autres ont réagi »).
- **La rangée est un bouton** : « Entrer ▾ » tant qu'on n'y est pas, « La salle ▾ » une fois dedans, « Replier ▴ »
  quand elle est dépliée.
- **Déplier, c'est entrer** : la salle se déplie sous la vidéo, qui continue au-dessus, en gradin.
  - Toi au premier rang ; ceux qui sont là maintenant brillent (« là maintenant ») ; ceux qui l'ont vue plus tôt disent
    quand (« il y a 2 h »).
  - Les autres fauteuils restent vides : personne d'inventé.
  - « 👀 9 autres regardent, sans entrer » ; « ▲ Replier la salle ».
- **Réagir ou dire un mot fait aussi entrer.**
- **Replier ne fait pas sortir.** Glisser à une autre vidéo fait sortir 4 s après (un retour rapide ne fait pas
  clignoter) ; l'appli en arrière-plan fait sortir tout de suite.
- **Ce qui se passe dans la salle arrive en direct** : leurs réactions et leurs mots passent sur la vidéo, avec un
  liseré rose, et leurs mots en bulle au-dessus de leur fauteuil.
- **Une seule salle à la fois** : celle de la vidéo qui joue sur l'écran.

**Le rythme** (`FIL_PRESENCE`) :
- « je regarde » toutes les 12 s tant que la vidéo joue ;
- ce qui se passe dans la salle, relu toutes les 4 s ;
- sans nouvelle depuis 35 s, on est parti.

Le premier coup d'œil sur une salle ne rejoue pas les deux dernières minutes : seulement ce qui arrive ensuite.

**Côté serveur** (`fil-videos-serveur.ts`, `decouvrir/fil-salles/<maison>/<vidéo>/`) :
- `regardent/<q>.json` : il la regarde ; `dedans/<q>.json` : il est entré, avec son prénom et sa figurine, écrits une
  fois ; `direct/<ms>-<q>-<hasard>.json` : ce qui vient de s'y passer, gardé deux minutes ;
- présent : sa fiche a moins de 35 s (la date que le seau garde, comme les salons ouverts) ;
- ceux qui regardent sans entrer ne sont jamais nommés, seulement comptés ; ceux qu'on ne veut plus voir ne sont ni
  nommés, ni leurs réactions et leurs mots reçus ;
- exclu des salles (des signalements) : on ne peut plus entrer, mais on peut toujours regarder ;
- les adultes et les 15-17 ans ont chacun leur maison : ils ne se croisent jamais ;
- la suppression du compte retrouve ces fichiers : ils portent sa clé dans leur nom ;
- `GET ?salle=<id>&depuis=<ms>` → `{ salle }` ; `POST { action: "regarder" | "entrer" | "sortir", id }`.

**Les essais** :
- `scripts/essai-fil-salle-route.mjs` :
  - regarder n'est pas entrer ; Hugo compté, puis nommé une fois entré, son proche d'abord ;
  - Zoé réagit et dit un mot : elle est dans la salle, et Léa le reçoit, depuis la dernière fois, jamais ce qu'elle fait
    elle-même ;
  - Sam compté, jamais nommé ; Hugo qui sort ;
  - « ne plus voir » ; exclu des salles ; Inès (16 ans) ; 401 ;
- `scripts/navigateur/fil-salle.mjs`, sur un iPhone :
  - « 🔴 1 en direct », déplier, assise au premier rang ;
  - le mot de Hugo en direct et en bulle, sa réaction en direct ;
  - « 👀 1 autre regarde, sans entrer » ;
  - replier sans sortir ; glisser, et sortir quelques secondes après ; l'appli en arrière-plan.

## 7. Le lot FV3 : la mesure, sans nom

**Pourquoi** : le 28 novembre 2026, à « la plupart des gens ne déplieront pas », le propriétaire a demandé si ce n'était
pas un souci, puisque le concept repose sur l'interaction. Réponse : c'était une intuition, pas une mesure. On compte
donc, dès le nouveau fil.

**Ce qui se compte**, jour par jour (heure de Paris), sur la page des mesures (`/admin/humain/memes`, « 🎞️ Le fil des
vidéos, sur 14 jours ») :
- **une vue** : une vidéo regardée au moins 12 s d'affilée (le deuxième « je regarde »), ou sur laquelle on a fait
  quelque chose. Un passage en glissant n'en est pas une. Elle compte une fois par personne, par vidéo et par jour ;
- **déplié, réagi, écrit** : une fois par personne, par vidéo et par jour. La page donne leur part des vues ;
- **les personnes** : celles qui ont vu au moins une vidéo dans la journée, et parmi elles, celles qui ont déplié, réagi
  ou écrit au moins une fois ;
- **le chiffre à suivre** : la part des personnes qui ont réagi au moins une fois dans la journée. On compte par
  journée, pas par « visite » : une journée de fil est plus simple à lire, et ne demande rien de plus sur personne.

**Rien de qui** :
- les compteurs vont dans la table `clik_stats_messages`, une ligne par jour et par compteur, ajoutée en une requête
  (`compter_stats_messages`). Ce sont les mêmes que les mesures des messages ; les clés du fil commencent par `fil` et
  ne s'y mélangent pas. Tant que la migration n'est pas appliquée : `stats/fil-videos/<jour>.json` ;
- pour ne pas compter deux fois, ce qui a déjà été compté pour quelqu'un aujourd'hui est rangé dans son propre dossier
  (`<habitant>/fil-mesure.json`, des identifiants de vidéos), qui part avec son compte ;
- le compte se fait après la réponse (`after`) : il ne ralentit jamais un geste, et une panne de la mesure ne le gêne
  pas.

**Le code** : `lib/direct/fil-mesure-serveur.ts` (`mesurer`, `mesureDuFil`). Les définitions sont dans `fil-videos.ts` :
`CLES_MESURE_FIL`, `COMPTEURS_DU_GESTE`, `partsDeLaMesure`.

**Les essais** :
- `scripts/verifier-fil-videos.mjs` : les clés, les parts, rien à diviser ;
- `scripts/essai-fil-mesure-route.mjs` :
  - le premier « je regarde » ne compte pas, le deuxième compte une vue, une seule ;
  - déplier, réagir deux fois, dire un mot : une fois chacun ;
  - une autre vidéo : une vue de plus, mais toujours une seule personne ;
  - Hugo réagit sans avoir « regardé » : sa réaction compte comme une vue ;
  - les compteurs sans qui ; ce qui a déjà été compté, dans le dossier de chacun ;
  - la page des mesures.

## 8. Le lot FV4 : le nouveau fil, pour tous

**La demande** (29 novembre 2026) : « Ouvre le nouveau fil à tous ». Le fil « de pièce en pièce » portait des entrées
que le propriétaire avait validées, et que le nouveau fil n'avait pas. Il a accepté de les y ramener d'abord, dans la
même PR :
- « Quoi de neuf ? » et la surprise d'une visite restent en haut, au-dessus du filtre ;
- les séances de ses proches et les rendez-vous de groupe se glissent entre les vidéos ;
- les maisons ouvertes restent dans « Quoi de neuf ? » (quand aucun proche n'a dit son humeur), et les cartes Autour
  partent : Mes groupes a remplacé Autour ;
- les salons par thème partent du fil ; l'ancienne page reste joignable par les anciens liens (`#salons`) ;
- `?fil=pieces` remet le fil « de pièce en pièce » sur un téléphone, comme roue de secours, et `?fil=videos` remet le
  nouveau.

Les invitations devant la télé d'un proche et les demandes de proche ne sont plus dans le fil depuis le lot G1 de Mes
groupes (26 novembre 2026) : elles restent dans Mes groupes. Une invitation se voit aussi sur la carte de la séance
(« Tu es invité : ta place t'attend », « 🛋️ M'asseoir avec eux »).

**À l'écran** (`fil-videos.tsx`), de haut en bas :
- **le haut de l'écran**, sous la barre de l'appli, reste sombre : rien n'y passe en glissant (`.fv-masque`) ;
- **la surprise d'une visite** : « 🎁 Léa t'a laissé un cadeau », « 🚪 Sam a frappé à ta porte » (vers Proches) ;
- **« Quoi de neuf ? »** (`quoi-de-neuf.tsx`, le même que dans l'ancien fil) : « Ton humeur », puis l'humeur du jour de
  ses proches ; sans proche qui l'a dite, des maisons ouvertes de ceux qui partagent une de ses passions. Il s'en va en
  glissant ;
- **le filtre**, qui reste collé sous la barre de l'appli. Changer de thème remonte au début des vidéos, sans remonter
  jusqu'à « Quoi de neuf ? » ;
- **les vidéos** ; dans « Tout » seulement, entre elles (`filAvecAutour`) :
  - le fil s'ouvre toujours sur une vidéo qui joue ; la première carte d'autour vient juste après, puis une toutes les
    trois vidéos ;
  - d'abord les séances de ses proches (trois au plus, une invitation en premier) : « Chez Hugo, en direct », sa télé,
    les figurines de ceux qui la regardent devant, « 🙋 Demander à rejoindre Hugo » → « 🙋 Demande envoyée » ; invité :
    « 🛋️ M'asseoir avec eux » ;
  - puis un rendez-vous de Mes groupes ouvert à tous, où il reste de la place (ses passions d'abord) : « 📣 On se
    retrouve ? », le nom, l'heure, les places, le mot, « Je confirme ma place » → « ✓ Ma place est prise », « Voir dans
    Mes groupes » ;
  - ce qui ne trouve pas de place (peu de vidéos, ou pas encore celles du jour) vient à la fin.
- Ce qui vit autour des vidéos est chargé à l'ouverture, à côté du fil, et à chaque retour sur l'onglet (les séances
  bougent). Sans âge dit, rien de tout ça : la question d'abord.

**Le code** :
- `autourDesVideos` (`fil-decouvrir-serveur.ts`) : les mêmes lectures que le fil « de pièce en pièce » (humeurs des
  proches, maisons ouvertes, surprise, séances des proches, la proposition de Mes groupes), sans les salons ni Autour ;
- `GET /api/direct/fil-videos?autour=1` → `{ autour }` ;
- `AutourDesVideos`, `ElementDuFil`, `filAvecAutour`, `SEANCES_DANS_LE_FIL` (`fil-videos.ts`) ;
- `filVideosChoisi()` : vrai, sauf sur un téléphone où `?fil=pieces` a été ouvert ;
- le réveil (`clikme-reveil.yml`) garde chaudes `fil-videos` et `fil-videos?autour=1`, à la place de `fil-decouvrir`.

**Les essais** :
- `scripts/verifier-fil-videos.mjs` : où glisser les séances et le rendez-vous ;
- `scripts/essai-fil-autour-route.mjs` :
  - « Quoi de neuf ? » (Sam d'abord, puis Hugo ; pas Zoé, qui ne lui parle pas), sa figurine ;
  - la séance chez Hugo, puis invitée ; la soirée de Zoé, puis plus proposée une fois sa place prise ;
  - « 🚪 Sam a frappé à ta porte » ; jamais un compte ;
  - Noé (15 ans) : ni la proposition des adultes, ni la séance ; sans compte : 401 ;
  - le fil « de pièce en pièce » répond toujours ;
- `scripts/navigateur/fil-autour.mjs`, sur un iPhone :
  - le fil des vidéos sans rien allumer ; la surprise, « Quoi de neuf ? », le filtre, la première vidéo, dans cet ordre ;
  - la séance après la première vidéo, le rendez-vous trois vidéos plus loin ; demander, confirmer ;
  - en glissant, le filtre collé sous la barre de l'appli ; le filtre « ⚽ » sans les cartes d'autour ;
  - toucher Sam dans « Quoi de neuf ? » ;
- `scripts/navigateur/fil-videos.mjs` ouvre désormais Découvrir sans rien allumer, puis essaie `?fil=pieces` (gardé
  sur le téléphone) et `?fil=videos` ;
- les essais du fil « de pièce en pièce » (`fil-decouvrir`, `maisons-ouvertes`, `proches-en-direct`, `apercu-video`)
  passent par `?fil=pieces` ; `bascule-univers` attend le fil des vidéos à l'ouverture de l'appli.

## 9. Le lot FV5 : les retours du 29 novembre, première partie

Le propriétaire, sur son iPhone et sur un ordinateur, le lendemain de l'ouverture à tous :
- **« un écran vide pendant 7 ou 8 secondes »** à l'arrivée, avec une petite animation marrante en attendant ;
- **« le menu du bas n'est pas collé au bas de l'écran »** ;
- **« la salle s'ouvre mais se referme parfois au bout de 1 ou 2 secondes »** ;
- **« la réaction est déformée et s'allonge »** (sur une vidéo en hauteur) ;
- **« il manque le bouton, quand j'ai réagi, pour envoyer sur WhatsApp, TikTok ou Instagram »**.
La salle en plein écran et l'ordinateur viennent au lot FV6.

**L'attente**, mesurée en production avec le compte de test, sans rien écrire :
- serveur endormi, la première vidéo à 8,4 s : `fil-videos` répond en 5,3 s, et la page met environ 2,6 s avant de le
  demander ; serveur réveillé : 1,3 à 1,6 s ;
- le réveil toutes les cinq minutes (`clikme-reveil.yml`) n'a tourné que deux fois dans la nuit : GitHub ne tient pas
  ce rythme. On ne compte donc pas dessus.

Ce qui est fait (`fil-videos.tsx`, `ma-collection.tsx`, `memoire-locale.ts`) :
- **le fil de la dernière fois, tout de suite** : il est gardé sur le téléphone (`MEMOIRE_FIL_VIDEOS`, 20 heures, par
  compte) et se montre dès l'ouverture, pendant que le serveur répond. La réponse le remplace si elle commence par les
  mêmes vidéos, ou s'il n'a pas encore glissé ; sinon, elle sera là à la visite suivante (on ne change pas les vidéos sous
  ses doigts). Ce qui vit autour aussi (`MEMOIRE_AUTOUR_VIDEOS`), sans les séances, qui sont en direct ;
- **le fil part plus tôt** : dès le premier affichage de l'appli, s'il s'ouvre sur Découvrir (`prechargerFilVideos`),
  sans attendre que l'onglet se monte ;
- **le fil « de pièce en pièce » ne se prépare plus en douce** : la route de l'ancien fil était encore appelée au
  démarrage, pour rien. Elle ne l'est plus que sur un téléphone où `?fil=pieces` l'a remis ;
- **la toute première attente** (sans rien en mémoire) : une petite télé où le pop-corn saute, trois spectateurs qui
  réagissent tour à tour (😂 😱 👏), et une phrase qui change toutes les 1,6 s (« On allume la télé… », « On fait chauffer
  le pop-corn… », « Les figurines s'installent… », « Les vidéos du jour arrivent… »).

**Le menu du bas**, sur un téléphone : il tient tout le bas de l'écran, la barre de l'iPhone comprise, d'un bord à
l'autre, les coins du haut arrondis. Avant, il flottait 10 points au-dessus, et le fil passait dessous.

**La salle qui se refermait** : une réponse partie juste avant « Entrer » (le pouls toutes les 4 s, le battement toutes
les 12 s) revenait sans lui dedans, et l'écran repliait la salle. Désormais, une fois entré, il y reste (`dedansIci`)
jusqu'à ce qu'il en sorte : une autre vidéo, l'appli en arrière-plan.

**La réaction déformée** : sur une vidéo en hauteur, le grand moment prenait les deux tiers de sa hauteur. Sa figurine
grandissait jusqu'à couvrir la vidéo. Elle reste maintenant à la mesure de la largeur (`hMoment`).

**« Envoyer ta réaction »** :
- après son grand moment, la pastille des salons passe sur la vidéo (6 s) : « Envoyer ta réaction à 0:12 » ;
- son image se prépare pendant le moment (le brouillon du lot 4 de l'audit, `preparerMoment`) ;
- un toucher ouvre la feuille des salons (`EnvoyerMoment`) : l'image, la vidéo de 4 s, « Dis-le », WhatsApp, Story, TikTok,
  Autre, Enregistrer, Copier le lien ;
- pendant la pastille, les mots qui passent sur la vidéo remontent au-dessus d'elle.

**Les essais** :
- `navigateur/fil-videos.mjs` :
  - le serveur lent : l'attente (la télé, trois spectateurs, une phrase) ;
  - le menu collé au bas de l'écran ;
  - après ❤️, « Envoyer ta réaction », le brouillon, la feuille (son image, WhatsApp, Story, TikTok, le lien), ✕ ;
  - 😂 sur la vidéo en hauteur : sa figurine à la mesure de la largeur ;
  - en revenant, le serveur lent : le fil de la dernière fois, tout de suite, sans l'attente ;
- `navigateur/fil-salle.mjs` : deux pouls reviennent comme s'ils étaient partis avant « Entrer » ; la salle reste
  ouverte, elle y reste assise.

## 10. Le lot FV6 : la salle en plein écran, et l'ordinateur

Le propriétaire, le 29 novembre :
- « la salle et les figurines sont toutes petites, et quand je réagis, au lieu que ma figurine prenne la forme de
  l'animation, j'ai juste une émoticône, et l'animation va sur la vidéo » ;
- son idée : « quand on clique sur Entrer, la vidéo et la salle prennent tout l'écran. Pour sortir de la salle, on glisse
  vers le bas : la salle se replie et on retombe sur le fil » ;
- « sur un ordinateur, l'UX est très très mauvaise ».

Ce qui est fait (`fil-videos.tsx`) :

**Sur un téléphone, « Entrer » ouvre la salle en plein écran** :
- la vidéo en haut, puis la salle qui prend la place qui reste, puis les réactions et « Dis un mot », sans défiler ;
- le menu du bas et le reste du fil s'effacent (`fv-plein`) ; l'appli garde l'endroit où il était dans le fil ;
- les fauteuils sont plus grands : sa figurine passe de 62 à 96 points ;
- la vidéo continue sans couper : c'est le même lecteur, qui suit sa nouvelle place.

**Sa réaction, depuis son fauteuil** :
- en plein écran, quand il réagit, sa figurine quitte son fauteuil et prend la scène de la salle, en grand (le grand moment
  part de sa place, `MomentToi.salle`) ;
- son fauteuil se vide le temps du moment ; rien ne passe sur la vidéo ;
- dans le fil, sans la salle ouverte, le grand moment reste sur la vidéo, comme au lot FV5 ;
- « Envoyer ta réaction » passe ensuite sur la vidéo, comme au lot FV5.

**Revenir au fil** :
- il glisse vers le bas (plus de 90 points), depuis la vidéo ou le haut de la salle : la salle se replie, il retombe sur le
  fil, à l'endroit où il était ;
- la petite barre en haut de la salle et « Replier » le font aussi ; sur un ordinateur, la touche Échap ;
- replier ne le fait pas sortir de la salle : il y reste assis, comme quand il la repliait dans le fil.

**Sur un ordinateur** (1000 points de large et plus) :
- le fil tient en une colonne de 660 points au milieu, sous la barre du haut ; les vidéos en hauteur ne dépassent plus
  l'écran ;
- « Entrer » ouvre la salle comme au cinéma : la vidéo en grand à gauche, et à droite la salle, les réactions et
  « Dis un mot », dans l'écran ; le menu ne passe plus dessus.

**Les essais** (`navigateur/fil-salle.mjs`) :
- sur un iPhone : la salle prend tout l'écran (une seule carte, rien dessous, le menu effacé), les réactions et « Dis un
  mot » visibles sans défiler, sa figurine à 85 points au moins, la vidéo qui continue ; « Replier » ramène au fil ;
- 😂 en plein écran : sa figurine prend la scène de la salle (plus de 150 points), son fauteuil vide, rien sur la vidéo ;
- glisser vers le bas : la salle se replie, il retombe sur le fil, toujours dans la salle ;
- sur un ordinateur (1280 × 860) : la colonne au milieu ; la vidéo à gauche, plus de 650 points, la salle à droite ; les
  réactions dans l'écran ; le menu qui ne passe pas dessus ; Échap.

## 11. Le lot FV7 : la fiche d'une figurine de la salle

Le propriétaire, le 29 novembre, devant la maquette de la bienvenue : « quand on clique sur une figurine, je ne vois pas
toutes les options (voir sa maison, ses passions, les jeux…) ». Dans les salons ouverts, toucher une figurine ouvre sa
fiche ; dans la salle du fil, rien. La bienvenue (le lot 2 de l'audit) montre ce geste : il fallait qu'il existe.

**À l'écran** (`fil-videos.tsx`, `FeuilleFiche`) : dans la salle, chaque figurine (sauf la sienne) se touche. Sa fiche
monte du bas, comme dans les salons :
- sa figurine en grand, son prénom, « Dans cette salle · prénom et figurine seulement » (ou « A vu la vidéo il y a 2 h »
  pour quelqu'un qui l'a vue plus tôt) ; « 🔊 Le bonjour de Hugo » s'il l'a enregistré (sa propre voix) ;
- ses passions ;
- les gestes 👋 Coucou, 👏 Bravo, 😂 Rire, vers ceux qui sont là maintenant (« Les gestes, c'est pour ceux qui sont là
  maintenant » sinon) ;
- « 👯 Ajouter en proche », ou « 💬 Lui écrire » quand ils sont déjà proches ;
- « 🏠 Voir sa maison » si elle est ouverte à tous, sinon « Sa maison est fermée aux visites » ;
- ses mots sous la vidéo (écrits), et ses mots dits avec sa voix (« Dis-le ») ;
- « 🙈 Ne plus voir » (son fauteuil se vide tout de suite) et « 🚩 Signaler » (les quatre motifs des salons).

**Un geste** : il passe tout de suite au-dessus de son fauteuil chez celui qui l'envoie, puis, en direct, chez ceux de la
salle : sur la vidéo (« Léa → Zoé 👋 ») et au-dessus du fauteuil de Zoé ; chez Zoé, au-dessus du sien (« Léa → Toi »).
Faire un geste, c'est entrer dans la salle, comme réagir ou dire un mot.

**Échap** ferme la feuille ouverte (la fiche, ou « Envoyer ta réaction »), pas la salle en plein écran dessous.

**Côté serveur** (`fil-videos-serveur.ts`) :
- la fiche ne vaut que pour quelqu'un qu'on voit dans cette salle : là maintenant (sa fiche « dedans », fraîche), ou qui a
  vu la vidéo plus tôt (sept jours, ses réactions, « réapparaître » allumé) ; jamais soi-même, jamais quelqu'un qu'on ne
  veut plus voir ; jamais son compte ;
- ses passions et sa maison : comme les salons (`sonProfilDeSalon`) ; son bonjour (`bonjourDe`) ; « c'est ton proche » et
  la clé de leur conversation, pour soi seul ;
- un geste : vers quelqu'un qui est là maintenant ; douze par minute au plus, un toutes les 0,7 s ; écrit dans `direct/`
  (`sorte: "geste"`, `a`, `aPrenom`), gardé deux minutes comme le reste ; pas reçu par ceux qui ne veulent plus voir
  celui qui l'envoie, ni montré quand il va vers quelqu'un qu'on ne veut plus voir ;
- « Ajouter en proche » : la même demande que les salons (`demanderProcheA`) : « Léa (le fil des vidéos) veut t'ajouter
  en proche » ; dix par jour ;
- « Signaler » : le même signalement que les salons (`signalerHorsSalon`) : trois personnes en une heure, et il ne peut
  plus entrer dans les salles ni les salons pendant 24 h ; « Ne plus voir » : la même liste que les salons ;
- `GET ?fiche=<clé>&id=<vidéo>` → `{ fiche }` ; `POST { action: "geste" | "proche" | "signaler" | "ne-plus-voir" }`.

**Pas encore** : « 🎯 Je te mets au défi » et « 🙋 Qui est d'accord ? » sont de vrais jeux (un minuteur, des points, le
moment de vérité), construits pour les salons ; ils viendront dans la salle du fil au lot FV9.

**Les essais** :
- `scripts/essai-fil-fiche-route.mjs` :
  - la fiche de Hugo (passions, maison ouverte, bonjour, proche, clé de conversation, jamais son compte), de Zoé (ni
    maison, ni proche), de Sam (vue plus tôt) ; personne hors de la salle, ni soi-même ;
  - 👋 vers Zoé : elle le reçoit (pour elle), Hugo le voit passer ; doucement ; pas vers Sam ; Tom entre par son geste ;
  - « Ajouter en proche » : la demande part (« le fil des vidéos »), puis les voilà proches ;
  - trois signalements : Sam ne peut plus entrer ; « ne plus voir » Zoé : plus de fiche, plus dans la salle ;
- `scripts/navigateur/fil-fiche.mjs`, sur un iPhone : la fiche de Hugo, entière et dans l'écran ; 👋 au-dessus de son
  fauteuil, et Hugo le reçoit ; son 👏 en retour ; la fiche de Zoé (ajouter en proche, maison fermée) ; Échap (la salle
  reste) ; signaler ; ne plus voir.

## 12. Le lot FV8 : les retours du 29 novembre, l'après-midi

Le propriétaire, sur son iPhone et sur un ordinateur, une fois FV6 en ligne :
- téléphone : **« quand je clique sur Entrer, il n'y a que les figurines, on ne voit plus du tout la vidéo. Il ne faut pas
  oublier que l'idée essentielle, c'est de voir les réactions des autres en live quand on regarde la vidéo »** ;
- ordinateur : **« quand je réagis, la figurine est allongée »** ; **« les thèmes (Tout, télé-réalité…) prennent trop
  d'espace, ce n'est pas beau »** ; **« quand je clique sur les messages, j'arrive sur une toute nouvelle page qui n'a pas
  été dessinée, et ça me fait sortir de l'endroit où je suis, au lieu d'avoir les messages qui s'ouvrent dans une pop-up
  comme sur Instagram, en mode téléphone et ordinateur »** ; **« les figurines sont toutes petites par rapport à l'espace
  qu'il y a »**.
(« Quand je clique sur une autre figurine, rien ne s'ouvre » : c'était avant la mise en ligne de FV7, section 11.)

Ce qui est fait (`fil-videos.tsx`, `discussion-video.tsx`, `grand-moment.tsx`) :
- **la vidéo en hauteur, en plein écran** : la plupart des vidéos du fil sont en hauteur. Centrée dans la colonne de la
  salle, son cadre n'avait plus de largeur : il s'écrasait à rien, et le lecteur avec. Sa hauteur est maintenant donnée
  (46 % de l'écran au plus), sa largeur en découle ; la salle prend ce qui reste dessous. (Les essais d'avant passaient avec
  une vidéo en largeur : l'essai de FV8 prend une vidéo en hauteur.) ;
- **la réaction qui ne s'étire plus** : une règle générale du site borne la largeur des images ; dans la salle haute et
  étroite d'un ordinateur, la figurine gardait sa hauteur et perdait sa largeur. Elle garde ses proportions (`max-width:
  none`), et sa scène reste à la mesure de la largeur de la salle, posée au-dessus de son fauteuil ;
- **les figurines plus grandes** sur un ordinateur : la salle passe à 460 points de large, les fauteuils à 100 points, les
  figurines à 128 (96 avant) ;
- **les thèmes** sur un grand écran (1180 points et plus) : en colonne, à gauche du fil, au lieu de trois lignes de
  boutons au-dessus des vidéos ; entre 1000 et 1180 points, une seule ligne qui glisse, comme sur un téléphone ;
- **la discussion dans une feuille** (💬), comme les commentaires d'Instagram : sur un téléphone, elle monte du bas (les
  trois quarts de l'écran, la vidéo continue au-dessus) ; sur un ordinateur, une fenêtre au milieu ; son titre, ✕ (et
  Échap) pour fermer, l'écriture en bas. C'est la même discussion que la page (`DiscussionVideoEcran`, `enFeuille`), sans
  l'image de la vidéo en haut. Un clic du milieu, ou avec ⌘, ouvre encore la page.

**Les essais** (`scripts/navigateur/fil-hauteur.mjs`, une vidéo en hauteur) :
- sur un iPhone : « Entrer » — la vidéo est là, en haut, à ses proportions, le lecteur posé dessus, la salle dessous, les
  réactions à l'écran ; 💬 — la feuille monte du bas, sans changer de page, ✕ la ferme ;
- sur un ordinateur : les thèmes en colonne à gauche, la vidéo en haut ; 💬 — une fenêtre au milieu, Échap ; la salle — la
  vidéo en grand, les figurines à 120 points au moins ; 😂 — sa figurine sans s'étirer, dans la salle.

## 13. La pause : un toucher sur la vidéo (29 novembre 2026)

Le propriétaire : « il manque le bouton pause si on veut mettre en pause la vidéo qu'on regarde en cliquant sur la vidéo ».

**Ce qui est fait** (`app/collection/fil-videos.tsx`, `app/collection/apercu-video.tsx`) :
- dans le fil comme dans la salle en plein écran, sur un téléphone comme sur un ordinateur, **un toucher (un clic) sur la
  vidéo la met en pause** : ❚❚ passe au milieu un instant, puis un grand ▶ reste au milieu de l'image ;
- **un toucher sur ▶, ou sur la vidéo, la relance** (▶ passe un instant) ;
- les boutons posés sur la vidéo gardent leur toucher : 🔊, « Envoyer ta réaction », ▶ ;
- le tout premier toucher sur une vidéo encore sans le son donne d'abord le son (comme « 🔇 Touche pour le son ») ; les
  suivants mettent en pause ;
- **mise en pause, rien ne la relance tout seul** : ni un toucher ailleurs (qui essayait de redonner le son, et relançait
  la vidéo), ni la boucle de fin. Elle repart quand on la relance, ou quand une autre vidéo prend le lecteur (on glisse) ;
- en pause, les réactions et les mots des autres s'arrêtent avec elle (ils suivent la seconde de la vidéo).

**Les essais** (`scripts/navigateur/fil-hauteur.mjs`) :
- sur un iPhone, dans la salle en plein écran : un toucher sur la vidéo la met en pause, ▶ au milieu ; un toucher ailleurs
  ne la relance pas ; ▶ la relance ; un toucher, puis un autre : pause, reprise ;
- sur un ordinateur : un clic, puis un autre.

## 14. Le lot FV9 : les jeux des salons, dans la salle (29 novembre 2026)

Le propriétaire : « il manque aussi les 2 jeux ». Les jeux des salons ouverts (`docs/univers/decouvrir.md`, section 41 ;
`jeux-salon.ts`) se jouent désormais dans la salle d'une vidéo du fil, avec les mêmes écrans et les mêmes règles.

**Ce que voit celui qui est dans la salle (en plein écran)** :
- **🎮** dans la barre de la salle, à côté de 💬 : « 🙋 Qui est d'accord ? » ou « 🎯 Je te mets au défi » ; 🎮 attend la fin
  du jeu en cours (un seul jeu à la fois) ;
- dans **la fiche d'une figurine** qui est là maintenant : « 🎯 Je te mets au défi » (la fiche se ferme, la feuille du défi
  s'ouvre, la personne déjà choisie) ;
- **la carte du jeu**, sous le gradin : on vote 👍 / 👎 (trente secondes, la barre du temps), puis « La salle a parlé », les
  têtes de chaque camp, sans chiffre ; pour un défi : « Tu défies Hugo », « Hugo te met au défi » (Oui, Non, Pas
  maintenant), le moment de vérité (« Qu'avez-vous vu ? »), « Hugo a trouvé ! » ;
- **les pancartes** au-dessus des fauteuils : 👍 / 👎 pendant le vote, 😎 / 🤷 au résultat ; 🎯 au-dessus de qui défie,
  🔒 au-dessus de qui a répondu (en secret), « +10 », « +5 » au résultat.

Dans la salle, les jeux disent « la salle » (« Toute la salle vote », « La salle a parlé »), pas « le salon ».

**Les règles** (celles des salons) : jouent ceux qui sont entrés dans la salle ; un seul jeu à la fois ; pas deux défis à
la même personne dans l'heure ; ce qui s'écrit est relu, comme ce qu'on dit sous la vidéo ; les points d'un défi comptent
chez chacun, jamais en public ; le jeu de quelqu'un qu'on ne veut plus voir n'apparaît pas. **Une différence** : dans un
salon, la vidéo change, et chacun lance un jeu par vidéo ; dans la salle du fil, la vidéo ne change jamais — chacun peut
lancer **un jeu de chaque sorte** (un 🙋 et un 🎯).

**Le code** :
- `jeux-salon-serveur.ts` : les jeux ne dépendent plus que d'un **lieu de jeu** (`LieuDeJeu` : son dossier, qui y est, ce
  qu'on sait de chacun, relu ou non, un jeu par sorte ou non) ; les salons passent par `iciAuSalon`, sans rien changer
  pour eux ;
- `fil-videos-serveur.ts` : la salle est un lieu de jeu (`decouvrir/fil-salles/<maison>/<vidéo>/jeu.json`, `jeux/`,
  `jeux-lances/`) ; son pouls rapporte le jeu en cours et ma clé (`SalleVue.jeu`, `SalleVue.cle`) ;
- la route `api/direct/fil-videos` : `jeu`, `jeu-voter`, `jeu-pas-maintenant`, `jeu-temoigner` ;
- `fil-videos.tsx` : 🎮, la carte, les pancartes, la feuille, « 🎯 » dans la fiche — les écrans des salons (`jeux.tsx`).

**Les essais** :
- `essai-fil-jeux-route.mjs` (nouveau) : 🙋 (pas entré : non ; un lien : refusé ; un seul jeu à la fois ; les votes, on
  change d'avis ; le résultat ; un jeu de chaque sorte) ; 🎯 (pas à soi, pas à quelqu'un qui n'est pas entré ; le défié
  répond d'abord ; les réponses cachées ; le moment de vérité ; +10, +5, comptés chez chacun ; « Pas maintenant ») ; celui
  qu'on ne veut plus voir ;
- `navigateur/fil-jeux.mjs` (nouveau, sur un iPhone) : 🎮, la feuille, la carte, les pancartes, le résultat ; le défi
  depuis la fiche, 🔒, 🎯, le moment de vérité, « Hugo a trouvé ! », « +10 » ;
- les essais des salons (`essai-jeux-salon-route`, `essai-defi-salon-route`, `jeux-salon`, `defi-salon`) passent
  toujours.


## 15. Le lot FV10 : les retours du 30 novembre (la tête, l'écran noir, la carte)

Le propriétaire, avec trois captures (le fil, une publication Instagram, un écran tout noir) :

**Deux défauts** :
- « Quand je réagis dans la salle, j'ai bien l'animation, mais ma tête est toujours la même quelle que soit la réaction. »
  La salle posait l'image de ma figurine. Elle pose maintenant **ma figurine vivante** (son corps et ses têtes
  d'expression), comme les salons : la tête de l'émotion, avec sa couleur. Elle est demandée une fois pour la page, un
  peu après l'arrivée, ses têtes chargées d'avance (`chargerMaVivante`, `MaFigurineDuMoment`). Sans elle (pas encore
  faite) : l'image, comme avant. Au passage, les classes de la figurine vivante s'appellent `fvv-` (elles étaient en
  `fv-`, comme celles du fil : `.fv{position:relative}` aurait cassé `.fv{position:fixed}`).
- « Quand je change de page et que je reviens sur ClikMe, la page est toute noire ; il faut rafraîchir. » En arrière-plan,
  on sort de la salle (voulu : personne ne voit une figurine qui n'est plus là) ; le plein écran restait, et il cache tout
  sauf la carte ouverte — qui ne l'était plus. Maintenant, le plein écran ne vaut que si sa carte est vraiment ouverte ;
  et de retour sur ClikMe, on rentre dans la salle qu'on avait quittée, en plein écran, sans rafraîchir.

**La carte** :
- plus d'en-tête au-dessus de la vidéo (« 🎵 Musique · Pour toi : 🎵 Musique » : « ce genre de titre ne sert à rien ») ;
  les cartes des séances et des rendez-vous gardent le leur ;
- **le titre et la chaîne juste sous la vidéo** (ils étaient tout en bas, sous « Dis un mot ») ;
- à côté du titre, **« 🛋️ Entrer »** : un vrai bouton (rose, 44 points), avec « 🔴 3 dedans » quand il y a du monde ;
  « 🛋️ La salle » quand on y est ; « Replier ▴ » quand elle est ouverte ;
- **plus de « Sois le premier à réagir »** : la rangée (les têtes, « Léa et Hugo ont réagi ») ne paraît que s'il y a
  quelqu'un ; la toucher ouvre toujours la salle ;
- **chaque carte, un bloc à elle** (comme Instagram) : un fond un peu plus clair que le fil, un filet en haut et en bas,
  un espace avant la suivante. Sur un ordinateur, elles l'étaient déjà.

**Les essais** :
- `navigateur/fil-salle.mjs` : « 🔴 1 dedans » sur « Entrer » ; plus d'en-tête ; 😂 puis 😢 en plein écran, chacune avec sa
  tête (la figurine vivante) ; en arrière-plan, l'écran n'est jamais noir ; de retour, la salle revient en plein écran ;
- `navigateur/fil-videos.mjs` : le titre juste sous la vidéo, avant les réactions et « Dis un mot » ; « Entrer » à côté
  du titre ; plus de « Pour toi » ni de « Sois le premier » ; deux cartes séparées ;
- `fil-hauteur`, `fil-jeux`, `fil-fiche` entrent par « Entrer » ; `verifier-fil-videos` : la rangée vide ne dit rien.

## 16. « Quoi de neuf ? » : les réactions du moment (30 novembre 2026)

Le propriétaire : « Est-ce que c'est mieux de mettre les humeurs en haut de la page Quoi de neuf, ou les extraits des
réactions des utilisateurs ? » — et sa réponse : **les réactions**. « Sur ClikMe, ce qui doit donner envie de rester,
c'est de découvrir ce qu'ils regardent, ce qui les fait réagir, et leur personnalité à travers leurs réactions. […] Il faut
que l'on comprenne à quelle vidéo la personne a réagi : c'est ce lien entre la vidéo, l'émotion et la personne qui peut
rendre ClikMe intéressant. » Les humeurs restent, mais dans « Ma maison ».

**En haut de Découvrir, « Quoi de neuf ? · Les réactions du moment »** (`reactions-du-moment.tsx`) :
- une rangée qui glisse de côté ; une carte par personne : la vignette de la vidéo, sa figurine qui fait **la tête de
  l'émotion** (sa figurine vivante), l'émoji, « **Sam** à 0:12 », le titre de la vidéo ; ses proches ont un liseré doré ;
- **un toucher rejoue le moment** dans une feuille : la vidéo quatre secondes avant, sa figurine qui prend la scène à
  sa seconde, quatre secondes après, « ↻ Revoir » (la scène de la page d'un moment envoyé, `RejouerLeMoment`, qui accepte
  maintenant une miniature, une figurine et un départ tout de suite) ; la vidéo du fil se tait le temps de la feuille ;
- **« 🛋️ Réagis toi aussi »** referme la feuille et emmène à la vidéo, dans le fil (le filtre revient sur « Tout ») ;
- personne n'a réagi aujourd'hui : la rangée n'est pas là (jamais une rangée vide).

**Qui** (`reactionsDuMoment`, `fil-videos-serveur.ts`) : ceux qui ont réagi aujourd'hui à une vidéo du fil — **ses
proches d'abord**, puis les autres de sa maison (les adultes entre eux, les 15-17 ans entre eux), les plus récents ; la
réaction la plus récente de chacun, à sa seconde ; douze au plus. Jamais lui, jamais ceux qu'il ne veut plus voir, jamais
ceux qui ont coupé « Ma figurine peut réapparaître dans les salons ». Lu dans les fiches du jour
(`decouvrir/fil-aime/<jour>/<maison>/`) et la mémoire des salons (`decouvrir/salons-vus/…`), rien de nouveau n'est rangé.
Il arrive avec « ce qui vit autour des vidéos » (`GET ?autour=1`, `reactions`).

**Les humeurs du jour, dans « Ma maison »** (`HumeursDuJour`, `quoi-de-neuf.tsx`) : la même rangée qu'avant (« Ton
humeur », ses proches qui l'ont dite, sinon des maisons à découvrir), titrée « Les humeurs du jour », juste avant
l'étagère ; « Lui répondre » ouvre la conversation dans Proches. Sa route : `GET /api/direct/fil-videos?humeurs=1`.

**Les essais** :
- `essai-fil-autour-route.mjs` : personne n'a réagi, pas de rangée ; Sam (un proche) avant Zoé ; jamais Léa ; la vidéo,
  la seconde, l'émotion ; Noé (15-17 ans) ne les voit pas ; Zoé coupe « réapparaître » : elle part ; les humeurs pour
  « Ma maison » ;
- `navigateur/fil-autour.mjs` : en haut, la carte de Sam (😂 à 0:12, la vignette, sa figurine, le liseré doré) ; plus les
  humeurs dans Découvrir ; un toucher, le moment rejoué ; « Réagis toi aussi » emmène à la vidéo.

## 17. Les retours du 30 novembre 2026 : l'ouverture, la surprise, ma dernière réaction, la vidéo qui part seule

Le propriétaire, après la mise en ligne de « Quoi de neuf ? » :

- **« Quand j'arrive sur Découvrir, plusieurs écrans se superposent une seconde avant l'écran normal »** : l'appli
  montrait « Créer » (son premier onglet) le temps de lire où elle s'ouvre, puis Découvrir. Maintenant, tant qu'elle n'a
  pas choisi (son adresse, sinon sa figurine lue, quatre secondes au plus), aucun onglet ne se montre, ni le gros bouton
  du menu : trois points roses au milieu (`ma-collection.tsx`, `decide`). L'essai `navigateur/bascule-univers.mjs`
  regarde, à chaque image dès le début de la page, que « Créer » ne passe jamais avant le fil.
- **« En haut de Découvrir, "Jean Philippe a frappé à ta porte", qui m'amène sur la messagerie : sûrement un bug »** :
  c'était la surprise d'une visite (lot F2), restée tant que la visite n'avait pas été découverte dans Messages. Elle
  n'est plus en haut du fil ; elle attend dans Messages (sa pastille sur l'onglet). La route la donne toujours.
- **« Quand il n'y a aucune réaction de quiconque, laisse ma carte avec ma dernière réaction personnelle »** : personne
  d'autre n'a réagi aujourd'hui, la rangée garde **ma** dernière réaction des sept derniers jours (`maDerniereReaction`),
  « Toi à 0:03 », un liseré rose, « Personne n'a encore réagi aujourd'hui ». Sa feuille la rejoue (« Ta réaction à 0:03 ») ;
  « 🛋️ La revoir dans le fil » seulement si la vidéo y est. Dès que quelqu'un d'autre réagit, elle laisse la place.
- **« Il me faut appuyer sur play pour que la vidéo se lance »** : un téléphone ne laisse partir seule qu'une vidéo
  muette (le toucher sur la carte est passé quand le lecteur YouTube est prêt). La feuille la lance muette, et
  « 🔊 Le son » le remet d'un toucher (`RejouerLeMoment`, `auto`) ; « ↻ Revoir », touché, repart avec le son.

**Les essais** : `essai-fil-autour-route.mjs` (Léa réagit la première : sa carte à elle, puis Sam et Zoé la remplacent) ;
`navigateur/fil-autour.mjs` (plus de surprise en haut ; la vidéo part seule, muette, « 🔊 Le son ») ;
`navigateur/bascule-univers.mjs` (rien ne se superpose à l'ouverture).

## 18. La salle du fil, les pastilles (retours du 30 novembre 2026, suite)

- **« Ma figurine sur le salon n'apparaît pas, ni les réactions » (un « T » à sa place, sa photo) ; « je ne vois pas mon
  ami, un autre compte que je gère, qui vient de réagir »** : la salle ne savait montrer que la figurine assise du nouveau
  style (`figurineDeLaMaison`) ; un compte qui ne l'avait pas encore (une figurine d'avant, ou son fauteuil pas encore
  détouré) avait son initiale chez lui, et **n'apparaissait pas du tout chez les autres** (ni là maintenant, ni plus tard
  à la seconde de sa réaction). `figurineDesSalles` (`ma-maison-serveur.ts`) prend alors son image de « Ma collection »
  (`clik_ma_figurine.neutre`) : son fil, sa place, ses réactions, ceux qui le voient — et ceux qui ont vu la vidéo avant
  moi, dans les salons ouverts aussi (`spectateursDeLaVideo`). Sans aucune figurine : son initiale, comme avant.
- **« Quand je veux créer un moment : Il faut d'abord ta figurine »** (alors qu'il a sa figurine assise) : l'image du
  moment se fait avec son corps sans tête et la tête de l'émotion ; quand ce corps ne se lisait pas, il n'y avait rien
  derrière. Sa figurine assise, d'une seule pièce, reste maintenant toujours là en secours (`vueDuDouble`, `image`), et en
  dernier secours sa figurine des salles (`figurineDesSalles`, `imageEnPng`). Le fil gardé en mémoire ne garde plus non
  plus une ancienne place sans figurine : ses vidéos restent, sa figurine est toujours la nouvelle.
- **« Quand j'appuie sur une émotion, c'est toujours la même figurine assise »** : sa tête prend l'émotion seulement si ses
  têtes d'expression sont faites pour sa figurine assise d'aujourd'hui (`figurineVivante`) ; sinon, sa figurine habituelle.
  Où le voir : `/admin/humain/visage`, « Les expressions des habitants » (et « ▶ Rattraper maintenant »).
- **« Quand je touche quelqu'un, j'ai juste son prénom, "ne plus voir" et "signaler" ; le reste n'arrive que 10 ou 20
  secondes plus tard, et je n'ai pas toutes les options »** : la fiche attendait le serveur pour tout montrer, et le
  serveur refaisait sa figurine (l'écran l'a déjà). Maintenant les gestes (👋 👏 😂, et 🎯 le défi) sont là tout de
  suite ; pour quelqu'un qui n'est plus dans la salle, ils restent visibles, éteints, avec pourquoi (« Plus dans la salle :
  les gestes, c'est pour ceux qui sont là maintenant. Écris-lui, ou ajoute-le en proche. ») ; « Lui écrire » / « Ajouter
  en proche » et sa maison arrivent dans deux cases qui battent en attendant. Côté serveur (`ficheDansLaSalle`) : ses
  proches lus pendant qu'on cherche qui c'est, ses deux fiches (« dedans », « l'a vue ») lues ensemble, sa figurine plus
  recalculée.
- **« Messages : 8 alors que je n'ai pas reçu de nouveaux messages »** (`proches.tsx`, `mesVisites`) : la pastille de
  Messages comptait, en plus des messages non lus, tous les cadeaux qui attendent d'être posés — même déjà découverts.
  Elle ne compte plus que le nouveau : les messages non lus, qui a frappé depuis la dernière fois, et les cadeaux pas
  encore découverts (`nouveau`) ; un cadeau découvert attend dans sa maison sans compter.
- **La cloche** (« 2 nouvelles notifs alors que je les ai déjà regardées », et une page lente) : en fenêtre, et l'ouvrir,
  c'est avoir vu (`discussions-video.md`, la cloche en fenêtre).

**Les essais** : `essai-fil-ancienne-figurine-route.mjs` (nouveau : Max, une figurine d'avant — son fil a sa figurine ;
dans la salle, Léa le voit avec elle ; plus tard, à la seconde de sa réaction ; sa fiche s'ouvre ; son moment se fait ;
Noa, sans figurine : rien) ; `essai-visites-route.mjs` (des cadeaux découverts attendent sans être nouveaux) ; `navigateur/discussion-video.mjs`
(la cloche en fenêtre).

## 19. Les retours du 30 novembre 2026, le soir : ce qui se perdait en silence

Le propriétaire, à trois sur l'appli : « ça fait beaucoup de problèmes ». Plusieurs venaient du même défaut : une réponse
ratée du serveur (une lecture lente, une fonction qui se réveille) était gardée comme une vérité jusqu'au bout, sans que
rien ne se voie.

- **« Sur tous les comptes, ma tête reste la même ; dans le fil, ça marche parfois »** (`chargerMaVivante`) : une seule
  réponse vide pour ma figurine vivante, et la page s'en souvenait jusqu'au bout — plus jamais de tête d'émotion. Une
  réponse vide ne se garde plus : elle se redemande, au plus tôt 15 s après (`VIVANTE_REDEMANDER`). Les autres figurines
  de la salle, elles, ne changent pas encore de tête (seulement leur émoji) : c'est à faire.
- **« Deux comptes sur la même chanson : je suis seul » ; « Entre dans la salle pour jouer » alors qu'il y est**
  (`regarderLaVideo`, `jouerPoster`) : un battement perdu, et sa fiche « dedans » passait les 35 s ; le serveur le sortait
  pour de bon, son écran le montrait encore dedans. Son téléphone redit maintenant à chaque battement qu'il y est
  (`dedans: true`) : il y est remis (sauf exclu des salles). Et un geste de jeu refusé pour cette raison le fait rentrer,
  puis repart, une fois.
- **Son moment disait « à 0:00 »** : le lecteur ne répondait pas à cet instant ; la dernière seconde vue de la vidéo prend
  la place de zéro (réagir, dire un mot).
- **WhatsApp montrait le logo de ClikMe sous le lien** (`app/api/direct/moment/route.ts`) : la carte « Et toi ? » se
  faisait après la réponse, et WhatsApp venait la chercher avant (puis s'en souvient). Elle se fait maintenant avant que le
  lien parte (quatre secondes au plus ; plus longue, elle finit juste après).
- **« L'image n'a pas pu se faire. Réessaie. »** : la feuille redemande une fois avant de le dire ; et la raison d'un
  échec est maintenant écrite dans le journal du serveur (`[moment] …`), au lieu de se perdre.
- **« La démo de la bienvenue » (admin) menait à Découvrir** (`BienvenueDemo`) : sans réponse du serveur, la démo
  revue ne montrait rien, et l'appli continuait derrière. Elle se redemande une fois, puis dit « La démo n’a pas pu se
  charger », avec « Réessayer ».
- **Mes groupes : 30 à 50 s** : la lenteur ne se voit qu'en production (le faux Supabase répond en quelques
  millisecondes). Les deux routes écrivent maintenant, dans le journal de Vercel, combien chacune de leurs parties a pris
  quand elles dépassent 2,5 s (`lenteur-serveur.ts`, `[lenteur] …`) : de quoi corriger la bonne.

**Les essais** : `essai-fil-salle-route.mjs` (le serveur perd Léa : Hugo ne la voit plus, elle ne peut plus jouer ; son
battement « je regarde » ne la remet pas ; son battement « j'y suis » la remet, Hugo la revoit, elle joue) ;
`navigateur/bienvenue-demo.mjs` (le serveur muet : redemandée une fois, puis « La démo n’a pas pu se charger » ;
« Réessayer » : elle se joue).

## 20. Les têtes des autres figurines, dans la salle du fil (30 novembre 2026, le soir)

Le propriétaire : « les têtes des autres figurines ne changent pas » (seul leur émoji passait) ; « OK fais le ».
Comme dans les salons : la figurine vivante de chacun de la salle — son corps sans tête, sa tête habituelle et ses têtes
d'expression — est demandée une fois, quand la salle s'ouvre (`GET ?vivante=<clé>&id=<vidéo>`, `vivanteDansLaSalle` :
quelqu'un qu'on y voit, là maintenant ou qui l'a vue avant ; sinon 404 ; sans têtes faites, `null` et son image telle
quelle). Dans son fauteuil (`AssiseVivante`, à la taille du fauteuil, mesurée), elle a sa tête habituelle ; quand il
réagit — en direct, ou rejoué à la seconde de sa réaction — sa tête prend l'émotion du moment, avec sa couleur, trois
secondes (`TETE_DU_MOMENT_MS`), puis reprend la sienne.

**Les essais** : `navigateur/fil-salle.mjs` (Hugo rit : dans son fauteuil, sa tête du rire se voit, puis il reprend la
sienne) ; `essai-fil-ancienne-figurine-route.mjs` (une figurine d'avant : `null` ; quelqu'un qu'on ne voit pas : 404).

## 21. La salle vivante (lot L1 de `suite.md`, 5 décembre 2026)

Le premier lot du nouvel ordre (`suite.md`, section 0), sur la maquette validée par le propriétaire le 5 décembre
(https://claude.ai/artifact/8ZYGnbxUNQdaFqxc9nqe9c, « ok c'est validé, passe au code ») : la salle du fil refaite sur le
modèle de la bienvenue en 40 s. La logique, sans écran : `lib/direct/salle-vivante.ts` ; l'écran : `fil-videos.tsx`.

**Ce qui change** :
- **dans le fil** : quand quelqu'un de la salle réagit, sa tête saute dans la rangée, avec son émoji ;
- **les places libres** : un vrai fauteuil vide (plus de pointillés), « ＋ Inviter » sur la première (le lien de la vidéo, par
  le partage du téléphone, sinon copié — depuis le 5 décembre, il ouvre la vidéo et sa salle, `?salle=<vidéo>`, au lieu de
  sa discussion : section 22) ; en haut à droite, « 🛋️ 4 ici · 1 place libre » — de vraies personnes, soi compris ;
  jamais les habitués ni ceux d'avant ;
- **une arrivée se voit** : « 👋 Aurelia vient d'entrer dans la salle », sa figurine se pose dans son fauteuil (pas à la
  première ouverture de la salle : seulement ceux qui arrivent ensuite) ;
- **les mots de la salle** aussi en liste, sous les fauteuils (les deux derniers) ; en plein écran, ils ne passent plus sur la
  vidéo (toujours en bulle au-dessus du fauteuil) ;
- **la réaction d'un autre prend la scène**, comme la mienne (le même `GrandMoment`, sa figurine vivante avec la tête et la
  couleur de l'émotion), une seule à la fois : jamais pendant mon grand moment, au plus une toutes les 3,5 s ; ma réaction
  efface la sienne. À son retour, **la salle se tourne vers lui** (chacun se penche de son côté) ; ceux qui ont réagi à
  l'opposé, au même moment, font non de la tête ;
- **au même moment** : la même réaction, à deux secondes près dans la vidéo, reçue il y a moins de huit secondes. Avec moi :
  nous montons ensemble (« 🫶 Au même moment · à 0:22 », le grand moment à deux des salons), puis un fil de lumière relie nos
  fauteuils et « 😂 Hugo a ri avec toi, à la même seconde ». Deux autres : ils montent ensemble, puis le fil de lumière ;
- **ça divise** : des réactions opposées au même moment (😂 contre 😠, ❤️ contre 🤔, 👏 contre 😠 — la règle de la frise) :
  « ⚡ 0:40 · la salle se coupe en deux » sur la vidéo, les têtes de chaque côté (6,5 s) ; si j'en suis, « 🔥 Tu as réagi à un
  passage qui divise · Hugo n'est pas d'accord avec toi » et « ⚔️ Lancer un duel » (le duel depuis la fiche : sans camp,
  l'écran des camps d'abord ; sur une vidéo sans camps, pas de bouton). Au plus un toutes les vingt secondes. Depuis le 6
  décembre 2026 (section 28), la carte « 🔥 Tu as réagi… » attend la fin de la vidéo.

**Rien n'est inventé** : seules de vraies réactions comptent (en direct, ou celles d'avant, rejouées à leur seconde). Une
figurine ne prend jamais une émotion qu'elle n'a pas eue : dans la maquette, Kilian riait de la réaction de Teddy ; dans
l'appli, les autres **se tournent** vers celui qui réagit (un geste d'attention, sans émotion), et seule leur propre réaction
change leur tête (la règle 4 du cahier : personne ne parle à ta place). « Au même moment » compare la seconde de la vidéo :
chacun la regarde de son côté — la réaction en direct porte donc sa seconde (`t`, ajoutée au direct de la salle,
`fil-videos-serveur.ts`).

**Les essais** :
- `scripts/verifier-salle-vivante.mjs` (sans téléphone) : au même moment (la seconde, la fraîcheur, jamais soi-même) ; ça
  divise (les trois paires, une personne une fois, la seconde où le passage commence) ; les phrases ;
- `scripts/essai-fil-salle-route.mjs` : la réaction en direct dit sa seconde ;
- `scripts/navigateur/fil-salle.mjs`, sur un iPhone : « 🛋️ 2 ici · … », le fauteuil vide et « ＋ Inviter » ; la réaction de
  Hugo prend la scène, son fauteuil se vide, puis la salle se tourne vers lui ; « 👋 Sam vient d'entrer dans la salle »,
  « 🛋️ 3 ici » ; Hugo et elle rient à 0:22 : ils montent ensemble, le fil de lumière, « 😂 Hugo a ri avec toi » ; elle
  applaudit à 0:40, il s'énerve à 0:41 : « ⚡ 0:40 · la salle se coupe en deux », la carte, ✕.

## 22. Le duel en direct dans la salle (lot L2 de `suite.md`, 5 décembre 2026)

Le deuxième lot du nouvel ordre (`suite.md`, section 0, décision 2), sur la maquette validée par le propriétaire le
5 décembre (https://claude.ai/artifact/G6J9zVXWpPCS1GF5DMu84n ; il a d'abord rappelé « on avait pas dit qu'il n'y aurait
qu'une seule réplique de maximum 30 secondes ? » — la maquette a été refaite ainsi —, puis « ok c'est validé, passe au
code »). La logique, sans écran : `lib/direct/duel-direct.ts` ; le serveur : `duel-eclair-serveur.ts` et
`fil-videos-serveur.ts` ; l'écran : `app/collection/duel-direct.tsx`, posé dans `fil-videos.tsx`.

**C'est le duel éclair, joué tout de suite** : le même fichier (`decouvrir/duels/<maison>/<vidéo>/<id>.json`, avec
`direct` = { lance, accepte? }), les mêmes tours, les mêmes tribunes, le même épisode. Il se lance en direct **quand les deux
sont dans la salle** de la vidéo (leur fiche « dedans », fraîche) : depuis la fiche d'une figurine (« ⚔️ Le défier en duel »),
la carte « ça divise » (« ⚔️ Lancer un duel ») ou l'écran des camps. Sinon, c'est le duel éclair, comme avant. Il faut
toujours deux camps opposés sur la vidéo. Un seul duel en direct à la fois dans une salle.

**Les règles** (validées avec la maquette) :
- **le défi arrive dans la salle, 20 s pour accepter** : chez le défié, en haut de l'écran, « ⚔️ Fabiano te lance un
  duel ! », le camp de celui qui lance (« « Ça m'a fait rire » »), le rond des secondes, « Accepter » et « Pas aujourd'hui »
  (il s'éteint, sans rien de blessant) ; chez les autres, « ⚔️ Fabiano défie Elodie · 16 s pour accepter ». Pas de
  notification : ils sont là. Sans réponse en 20 s, il redevient **un défi à distance** (le duel éclair : jusqu'à 20 h,
  dans Activité) ;
- **un seul tour chacun, 30 s au plus**, le défié d'abord, puis celui qui a lancé (l'ordre du duel éclair) ; une arme au
  choix : 🎙 sa voix (enregistrée, elle part dès qu'elle est dite), 🪧 une pancarte (40 signes, « 🪧 Lever »), ⏪ une preuve
  (3 s de la vidéo, « ⏪ Montrer ces 3 s ») ; une pancarte écrite part toute seule à la fin du chrono. Le serveur attend 15 s
  de plus que le chrono (la voix met un peu de temps à partir) ; un tour qui ne vient pas : **le duel continue à distance**
  (« ⏱️ Le temps est passé : le duel continue à distance, jusqu'à 20 h ») ;
- **chaque tour passe ensuite devant toute la salle, en entier** (le temps de l'épisode : la voix entière et une seconde,
  la pancarte 6 s, la preuve 4 s) : celui qui parle s'avance dans la lumière, l'onde de sa voix dessous, ses sous-titres
  s'écrivent pendant qu'il parle (sa transcription, telle quelle) ; la pancarte se lève au-dessus de sa figurine ; la preuve
  se rejoue sur la vidéo, en haut (« ⏪ La preuve de Fabiano · 0:12 → 0:15 »). Pendant qu'il prépare son tour, les autres
  voient « ✍️ Elodie prépare son tour… » (pas de voix en direct : elle passe une fois dite) ;
- **la salle vote en direct** : « Tu es avec qui ? », deux gros boutons ; un toucher, et sa tête traverse la bande (« 🚶
  Teddy passe chez Fabiano », « 🚶 Teddy revient chez toi ») ; la jauge VS penche vers la tribune la plus pleine, sans
  chiffres ; le ❤️ sous chaque figurine, à part du vote (« ❤️ à Elodie · personne d'autre ne voit combien » ; chez elle,
  « ❤️ Teddy t'envoie un cœur ») ;
- **10 s de dernier mot** après les deux tours (« 🗳️ Le dernier mot à la salle : 10 s », « 🗳️ 10 s pour te décider ») : on
  peut encore traverser ;
- **le verdict tout de suite** (plus d'attente jusqu'à 21 h) : « 🏁 La salle a basculé chez toi » (ou « est restée
  partagée ») ; **les trois mentions** se donnent encore deux minutes (« Donne une mention (un toucher) », puis « ✓ Merci !
  Demain, dans le fil : « ⚔️ Qui avait raison ? » et leur épisode ») ; les joueurs les voient arriver, et l'épisode du débat
  (celui du lot E1, en attendant les meilleurs moments du lot L3) ; « ↩ La salle » ramène les fauteuils.

**Ce qui compte, en direct** : l'heure ne compte pas (ni 20 h, ni 21 h : un duel en direct se joue à toute heure ; le vote
finit au verdict) — `phaseDirect` l'emporte sur l'heure dans `etatDuel`, `voteOuvert` et `mentionsOuvertes`. La salle du
duel, ce sont **ceux qui l'ont regardé** (leur place dans sa salle, écrite à leur première lecture) : de leur côté, sinon
celui de leur camp, sinon au milieu (ils ne comptent pas). Elle se relit toutes les 2 s pendant le duel (15 s sinon). Les
textes « 21 h » de l'épisode, de la carte du lendemain et de la page du débat disent « en direct » pour un duel joué en direct.

**Validé par le propriétaire le 5 décembre** (« Partons sur mes choix faits seuls », puis « Ok ») : le duel en direct à
toute heure ; seuls ceux qui ont la salle ouverte comptent ; la voix passe une fois dite (pas de son en direct). Et **les
potes qu'un joueur appelle votent dans « Et tes potes ? »** (lot L3), jamais dans le verdict du salon. « ＋ Inviter »
ouvre maintenant la vidéo et sa salle (`lienSalle` : `/collection?salle=<vidéo>#decouvrir` ; la salle s'ouvre toute seule à
l'arrivée, sauf pour un visiteur sans figurine) : celui qui le suit pendant un duel en devient un spectateur comme les
autres.

**Le direct** : chaque geste du duel (le défi, l'acceptation, un tour, une traversée, un ❤️, le refus) est noté dans la salle
de la vidéo (`clik_salle_evenements`, sorte « duel ») ; ceux qui y sont relisent le duel tout de suite (le canal de la salle,
sinon le pouls de 4 s). La salle donne aussi son duel en direct à celui qui arrive (`SalleVue.duelDirect`). Pendant le duel,
chaque téléphone de la salle relit l'état toutes les 3 s (`POST { action: "duel-direct" }` → { duel, salle } ; l'heure du
serveur cale le chrono), puis toutes les 6 s le temps des mentions, puis plus rien.

**Les essais** :
- `scripts/verifier-duel-direct.mjs` (sans téléphone) : 20 s, 30 s, 10 s, deux minutes ; chaque étape ; un temps passé ; un
  tour joué pendant le défi (il vaut acceptation), trop tard, ou pendant que l'autre passe ; l'heure qui ne compte pas ; le
  vote et les mentions ; le chrono, les sous-titres, la bande, la jauge ; les phrases (jamais « exemple », jamais un chiffre) ;
- `scripts/navigateur/duel-direct.mjs`, sur deux iPhone : Fabiano défie Elodie dans la salle ; elle accepte, lève sa
  pancarte ; Teddy choisit, envoie un ❤️, traverse, revient pendant le dernier mot ; Fabiano montre sa preuve ; le verdict
  tout de suite, la mention, l'épisode ; un défi à quelqu'un qui n'est pas dans la salle reste un duel éclair.

## 23. La scène du duel à distance, dans la salle (lot L2, suite, 5 décembre 2026)

La fin du lot L2 (`suite.md`, section 0 : « le duel éclair reste pour le différé, sa scène refaite sur le même modèle »),
sur la maquette validée par le propriétaire le 5 décembre (https://claude.ai/artifact/8VBYrfRnNkq1o7ditj8z26, « Ok
parfait »). La logique, sans écran : `lib/direct/duel-distance.ts` ; l'écran : `app/collection/duel-distance.tsx` (qui
reprend les morceaux de la scène en direct, `duel-direct.tsx` : les figurines, la jauge, la bande, les armes, les
mentions) ; posée dans `fil-videos.tsx`, à la place des fauteuils.

**Les règles du duel éclair ne changent pas** : un seul tour chacun, le défié d'abord, jusqu'à 20 h ; la salle traverse
jusqu'à 21 h ; le verdict, c'est la tribune où l'on est à 21 h ; les trois mentions jusqu'à 21 h. **Ce qui change, c'est la
scène** (elle remplace la feuille du bas, `SceneDuel`, retirée) :
- **elle s'ouvre dans la salle de la vidéo** (la salle s'ouvre toute seule) : le lien d'une notification, « ▶ Regarder »
  (l'écran des camps, ou la carte en haut de la salle), le défi qu'on vient de lancer ; le passage disputé se cale sur la
  vidéo, en haut ;
- **en haut de la salle**, une carte : « ⚔️ Sam te défie sur ton 😐 à 1:14 · Jusqu'à 20 h pour répondre · Relever le défi »,
  « ⚔️ Léa a relevé ton défi · Jouer mon tour », ou « ⚔️ 2 « Qui a raison ? » sur ce moment · Sam contre Léa · ▶ Regarder »
  (✕ pour la fermer) ; un duel qui se joue en ce moment en direct a sa propre scène ;
- **l'entrée « Sam ⚔️ Léa »** (1,5 s), puis le face-à-face, les figurines dans leur fauteuil ;
- **les tours joués se rejouent tout seuls, comme une petite émission** (« ▶ En différé · Le tour de Léa »), le défié
  d'abord : la pancarte levée le temps de la lire, la voix entière et ses sous-titres qui s'écrivent, la preuve rejouée sur
  la vidéo ; ensuite, chaque tour laisse sa trace sous la figurine (la pancarte, « 🎙 0:04 » à réécouter, « ⏪ Revoir 3 s ») ;
  « ↻ Revoir les tours » ;
- **à mon tour**, pas de chrono : « Ton tour, le seul · jusqu'à 20 h » ; le défié voit le camp de l'autre en bulle (« Le
  camp de Sam : « Ça m'a fait rire » »), la case d'accord de partage et « Pas aujourd'hui » ; les trois armes (la voix se
  réécoute avant « Jouer mon tour ») ; mon tour passe aussitôt devant la salle, puis « ✓ Ton tour est joué · Sam a jusqu'à
  20 h pour répondre » et « 🗳️ La salle vote jusqu'à 21 h : chacun verra ta pancarte » ;
- **les spectateurs** : « Tu es avec qui ? » (leur camp, au départ), leur tête traverse la bande, « 🚶 Tu passes chez Léa ·
  ta traversée s'ajoute à la salle » ; la jauge VS sans chiffres ; le ❤️ sous chaque figurine ; « 🏅 Tes mentions (jusqu'à
  21 h) » (ouvertes d'elles-mêmes au premier choix, une fois les deux tours joués), « ✓ Merci ! Le verdict tombe à 21 h ;
  demain, dans le fil : « ⚔️ Qui avait raison ? » » ; « ↓ Duel suivant sur cette vidéo » ;
- **à 21 h, le verdict par-dessus la scène** : « 🏁 À 21 h, la salle a basculé chez toi », ses mentions, et pour les joueurs
  seuls « 🚶 Tu as fait traverser » (des visages), combien l'ont vu et leurs ❤️ (personne d'autre ne voit ces chiffres),
  l'épisode, l'accord de partage.

**Les essais** :
- `scripts/verifier-duel-direct.mjs` (la partie « à distance ») : l'entrée, le défié d'abord, le temps de chaque tour,
  « ↻ Revoir » sans l'entrée, les phrases ;
- `scripts/navigateur/duel-eclair.mjs`, refait pour la scène dans la salle : Sam lance, la scène s'ouvre dans la salle ; le
  lien de Léa, l'entrée « Sam ⚔️ Léa », sa pancarte qui se lève ; Sam rouvre, la pancarte de Léa se rejoue, il joue sa voix ;
  Tom choisit, traverse, donne un ❤️ et une mention ; le duel d'hier, le verdict de 21 h par-dessus la scène, l'épisode.

## 24. L'épisode des meilleurs moments (lot L3 de `suite.md`, 5 décembre 2026)

Décision 3 de `suite.md` : « Pas de montage » — ClikMe garde les trois moments du débat où la salle a le plus réagi, et en
fait l'épisode. Maquette validée par le propriétaire le 5 décembre 2026 (« Parfait »),
https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1 (la scène « Vu par Elodie, juste après le duel »). La logique pure est
dans `src/lib/direct/moments-duel.ts` ; l'écran, dans `episode-duel.tsx`.

**Les phrases du débat** :
- une pancarte, une preuve : une phrase ;
- une voix : ses phrases, telles que sa transcription les a horodatées (les segments de Whisper, déjà demandés pour les
  sous-titres ; `TourDuel.phrases`, gardées au moment où le tour est joué), recollées jusqu'à une fin de phrase (. ! ? …) :
  **une voix n'est jamais coupée au milieu d'une phrase**. Chaque phrase se joue de sa fenêtre : 0,2 s avant elle, 0,4 s
  après, sans mordre sur la voisine (les fenêtres se touchent dans le silence entre deux phrases) ;
- une voix sans transcription (pas de service, plus de place ce jour-là, ou un tour joué avant le 5 décembre) reste une
  seule phrase.

**Ce que la salle y a fait, à la seconde** : quand un spectateur traverse (🚶) ou donne un ❤️ pendant un tour, son
téléphone envoie le tour regardé et la seconde de son passage (`moment: { de, s }` avec `duel-bouger`) ; relue sans
confiance, sinon, en direct, la seconde du tour qui passe pour tout le monde ; rien en dehors d'un tour. Elle est gardée
dans sa place de la salle (`rx`, 24 au plus). Une réaction compte pour la phrase dite une seconde avant elle. Les gestes
des joueurs ne comptent pas.

> Les 😂 de la maquette : la rangée « Réagis » pour la salle pendant les tours est venue ensuite (section 26).

**Les trois moments** : les phrases où le plus de gens ont réagi (une personne compte une fois par phrase), **au moins
une de chaque joueur**, dans l'ordre du débat. Rien n'est jugé : jamais une IA qui note les arguments. Si le débat n'a pas
plus de trois phrases, ou si la salle a fait moins de trois réactions, pas de moments : l'épisode garde les deux tours
entiers, comme avant. Calculé à la lecture, après le verdict (`SalleDuel.montage`), sans rien écrire.

**L'épisode** : le générique, le passage disputé, puis « ✨ Moment 1/3 » … à la place des deux tours — la phrase entière,
sous-titrée, la voix jouée de sa fenêtre seulement, et ce que la salle y a fait (« 🚶 Kilian passe chez Elodie », « ❤️
Aurelia · à Elodie ») ; puis la salle qui bascule et le verdict. Un moment dure sa fenêtre et une respiration (1 s) ; une
pancarte, 6 s ; une preuve, 4 s. La vidéo verticale qui part (E5) joue les mêmes moments, la voix de chacun coupée à sa
fenêtre (`start(quand, depuis, durée)`).

**La fabrication**, la première fois qu'on ouvre l'épisode sur un téléphone (et jamais si on a demandé moins
d'animations) : « ✨ ClikMe garde les 3 meilleurs moments », « Le débat · 0:19 · ce que la salle a fait, à la seconde »,
les phrases et leurs 🚶 ❤️ qui apparaissent, les trois gardées qui s'allument et tombent dans « 🎬 L'épisode · 0:32 · il
se fait tout seul », « ✂️ Coupé entre deux phrases, jamais au milieu », « Rien n'est jugé : seulement ce que la salle a
fait. » ; environ 5 s, « Passer » à tout moment. Ensuite l'épisode s'ouvre direct.

**Hors de ClikMe** (la page du lien, `/debat/…`, et la vidéo qui part) : les règles d'E4 à E6 restent — ce que la salle
a fait sans nom ni visage (« 🚶 passe chez Fabiano », une silhouette), un joueur sans accord en silhouette, sans sa voix.

**Les essais** :
- `scripts/verifier-episode-duel.mjs` : les phrases d'une transcription (recollées, bornées, 12 au plus), les fenêtres qui
  ne mordent jamais sur la voisine, la phrase d'une réaction, les trois moments (au moins un de chaque joueur, une personne
  une fois, trop peu de réactions, pas plus de trois phrases), les plans et leurs durées, les phrases à l'écran ;
- `scripts/navigateur/episode-moments.mjs` : pendant un duel en direct, les gestes de Teddy gardent leur seconde (celle
  de son téléphone, sinon celle du tour qui passe ; ceux d'un joueur ne comptent pas) ; le débat d'hier par le lien, sans
  compte : la fabrication une fois, « ✨ Moment 1/3 » … chacun sa phrase, sa voix partie de sa fenêtre (3,7 s, 0 s, 4,4 s),
  ce que la salle y a fait sans nom.

## 25. « Et tes potes ? » (lot L3 de `suite.md`, 5 décembre 2026)

Décision 4 de `suite.md` : l'épisode partagé ouvre un second verdict, à part de celui de la salle (qui ne bouge pas).
Maquette validée par le propriétaire le 5 décembre 2026 (« Parfait »), https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1
(scènes « Vu par Inès, une pote d'Elodie, sans compte » et « Le lendemain, chez Elodie »). La logique pure est dans
`src/lib/direct/potes-duel.ts` ; l'écran, dans `debat-ouvert.tsx` (la page du lien) et `potes-duel.tsx` (le bloc des
joueurs).

**La règle** :
- les potes votent par le lien du débat (`/debat/<a|j>.<vidéo>.<duel>`, lot E6), sans compte, **pendant 24 h après le
  verdict** : en direct, 24 h après lui ; à distance, de 21 h au lendemain 21 h (l'heure de Paris, même la nuit du
  changement d'heure) ;
- **un vote par téléphone** (la clé de visiteur, ou celle de sa figurine ; le garder, c'est le changer) ; **les deux joueurs
  ne votent pas** (« Tu joues ce duel : ce sont tes potes qui votent. ») ;
- les votes sont ceux d'E6 (`apres-<duel>/<clé>.json` = { cote, le }), relus au plus toutes les 10 s par serveur ;
- **on ne voit où penchent les potes qu'après avoir voté** (des silhouettes, jamais un chiffre), pour ne pas suivre le
  mouvement ;
- **le compteur (« 🗳️ 47 votes ») n'est vu que par les deux joueurs** ; aux autres, rien tant que les potes votent ;
- à la fin des 24 h : « 🏁 Les potes ont basculé chez Fabiano » (ou « sont restés partagés »), pour tous, sans le nombre ;
- pas de notification à la fin : la carte du lendemain suffit (le calcul reste bas).

**La page du lien** : la vignette joue les meilleurs moments en silence (« ✨ Moment 2/3 », la tête, la phrase, « 🚶 passe
chez Fabiano » ; un toucher : l'épisode avec les voix ; sans moments, la vignette d'avant) ; « 🗳️ Et tes potes ? Qui a
raison ? · Pas besoin de compte · jusqu'à demain 18 h 42 » ; deux gros boutons, un camp chacun (« 🪤 C'est un piège ·
avec Fabiano ») ; « La salle a déjà rendu son verdict ; celui des potes compte à part. Un toucher, et ta silhouette
s'assoit. » ; après le vote, « ✓ Ta silhouette s'assoit chez Fabiano » et les silhouettes des deux côtés ; les deux verdicts
côte à côte (« 🏁 La salle · chez Elodie · son verdict ne bouge pas », « 🗳️ Les potes · jusqu'à demain 18 h 42 ») ; « ✨
Créer ma figurine · 1 minute, un selfie », « ▶ Voir d'autres « Qui a raison ? » du jour ». Un des deux joueurs qui ouvre
son lien y voit le compteur, sans boutons. Une fois fermé : « Le vote des potes est fermé. », les deux verdicts.

**Les deux joueurs, dans l'appli** (le verdict de la scène, en direct ou à distance ; la carte « ⚔️ Qui avait raison ? »
du lendemain) : « 🗳️ Et tes potes ? · 7 votes », la jauge (sans chiffre de côté), « 🔒 Fabiano et toi seuls voyez ce
chiffre · jusqu'à demain 18 h 42 », « ↗ Partager encore » (l'épisode s'ouvre sur sa feuille de partage) ; à la fin,
« 🏁 Les potes ont basculé chez Fabiano · 47 votes » et les deux verdicts côte à côte. Dans « ⭐ Mes moments forts » : le
compteur du dernier épisode. Les autres voient, sur la carte du lendemain, le verdict des potes une fois fermé.

**Le partage** : « ↗ Partager l'épisode · À tes potes, pour récolter des votes », « 🗳️ « Et tes potes ? » : leur vote à
eux, pendant 24 h » ; sur la feuille : « Tes potes le voient et votent, sans compte · jusqu'à demain 18 h 42 ».

**Les essais** :
- `scripts/verifier-episode-duel.mjs` : la fenêtre (à distance, le changement d'heure, en direct), ouverte puis fermée, qui
  voit quoi (le pote qui a voté, celui qui n'a pas voté, un joueur, tous une fois fermé), « jusqu'à demain 21 h », les
  phrases ;
- `scripts/navigateur/potes-duel.mjs` : deux duels en direct (verdict il y a 1 h, et il y a 26 h, pour ne pas dépendre de
  l'heure) ; Inès vote sans compte, ne voit rien avant, sa silhouette après, son vote gardé ; une joueuse ne vote pas ;
  Elodie voit le compteur sur la page et sur le verdict, « ↗ Partager encore » ; Teddy jamais le nombre ; le vote fermé ;
- `scripts/navigateur/duel-eclair.mjs` : la page du lien refaite (avant ou après 21 h), la carte du lendemain avec le
  compteur de la joueuse et aucun autre chiffre.

## 26. « Réagis » pour la salle, pendant un duel (5 décembre 2026)

Pour que les rires comptent dans les meilleurs moments (section 24). Maquette validée par le propriétaire le 5 décembre
2026 (« Parfait »), https://claude.ai/artifact/DGNqymG9Z37NsmGGTjdgVN. Le reste de la scène ne change pas (lot L2).

- **La rangée** : pendant un tour (en direct, le tour qui passe ; à distance, le tour rejoué), sous « Tu es avec qui ? »,
  « Réagis : 😂 😱 😠 👏 🤔 » (`REACTIONS_DUEL`, `moments-duel.ts`). Pas de ❤️ : le cœur à un joueur reste sous sa
  figurine. Hors des tours (le défi, le dernier mot, le verdict), la rangée disparaît. Les joueurs ne l'ont pas.
- **Un toucher** : `duel-bouger` avec `reaction` et `moment` (le tour regardé, sa seconde) ; gardée dans la place de la
  salle (`rx`, avec son heure). Pendant un tour seulement (sinon « On réagit pendant un tour. »), pas les joueurs, **douze
  par minute au plus** (sinon « Doucement : douze réactions par minute au plus. »), comme dans le fil.
- **L'envol** : la salle renvoie les réactions de ces 20 dernières secondes (`SalleDuel.reactions`) ; chacune s'envole
  une fois de sa tête dans la bande, chez tout le monde (`useEnvols`, `BandeDuel`). En direct, la salle des autres se relit
  aussitôt (l'annonce « bouge »).
- **Les joueurs** voient la salle réagir pendant leur tour : « 😂 Teddy, Kilian et Aurelia rient » (un message par
  réaction ; des verbes sans accord de genre : rit, sursaute, proteste, applaudit, réfléchit).
- **Les moments** : une réaction compte comme une traversée (une personne, une fois par phrase). Dans l'épisode, les têtes
  qui rient et « 😂 Teddy, Kilian et Aurelia ont ri » (`lignesDuMoment`) ; dans la fabrication, les 😂 à côté de la
  phrase ; hors de ClikMe (la page du lien, la vidéo qui part), « 😂 La salle a ri », sans nom ni nombre.

**Les essais** : `scripts/verifier-episode-duel.mjs` (les réactions, les verbes, « Teddy, Kilian et d'autres », le
regroupement, « La salle a ri », les rires qui choisissent un moment) ; `scripts/navigateur/episode-moments.mjs` (la
réaction gardée avec sa seconde et son heure, renvoyée pour l'envol, un joueur refusé, la treizième de la minute refusée ;
« 😂 La salle a ri » dans le moment, sur la page du lien) ; `scripts/navigateur/duel-direct.mjs` (pendant la preuve de
Fabiano, Teddy a sa rangée, son 😂 s'envole, Elodie lit « 😂 Teddy rit »).

## 27. « Qui a raison ? » (R3) : celui qui écoute réagit, « ✋ Répondre à … » (6 décembre 2026)

La scène du duel éclair (section 23) gagne ce que la ligne R3 de `suite.md` demandait encore. Maquette validée par le
propriétaire le 6 décembre 2026 (« ok parfait »), https://claude.ai/artifact/NHRazBCj4k2QjP7NNHBP6u, sur ses trois choix du
même jour. En deux PR : R3a (celui qui écoute, « ✋ »), puis R3b (« ❓ Une question » et la réponse du joueur).

**👂 Celui qui écoute réagit pour de vrai** (`duel-distance.ts`, `duel-distance.tsx`) :
- un joueur qui regarde le tour de l'autre (avant de jouer le sien, ou « ↻ Revoir les tours » ensuite), jusqu'à 21 h, a sa
  rangée « Réagis à son tour : 😂 😱 😠 🤔 👏 » ; un toucher : sa figurine fait la tête de cette émotion tout de suite, et
  « Tes réactions se rejouent pour la salle, à la seconde où tu les as eues » ;
- `duel-bouger` avec `reaction` et `moment` : refusé pendant son propre tour (« Tu réagis pendant le tour de l'autre. »), en
  direct, ou sans adversaire ; douze par minute au plus ; gardé dans sa place de la salle à part (`ecoute`, pas `rx`) :
  **les réactions des joueurs ne comptent pas pour les meilleurs moments** et ne s'envolent pas de la bande ;
- la salle renvoie `ecoutes` (par tour écouté : `ecoutes.b`, ce que « a » a fait pendant le tour de « b ») ; à
  l'ouverture de la scène, `vivantes` (la figurine vivante des deux joueurs : `duel-salle` avec `vivantes: true`, une fois) ;
- quand un tour se rejoue, la figurine de celui qui écoute prend sa vraie réaction à sa seconde (`reactionDeLEcoute` :
  2,2 s), l'émoji s'envole au-dessus d'elle ; sans réaction, elle écoute, sans émotion inventée.

**✋ « Répondre à … »** : pour un spectateur, hors des tours, avant 20 h (la règle du défi), sous « Tu es avec qui ? » :
« ✋ Répondre à Léa » vise le joueur de l'autre camp (`joueurARepondre`, d'après `SalleDuel.monCamp`, lu dans les fiches de
camp sans toucher à `camps.ts`) ; sans camp, « ✋ Je veux répondre » le demande d'abord (`action: "camp"`). La feuille
« ✋ Tu veux répondre ? » : « Défie Léa sur ce moment… », la case d'accord de partage, « ⚔️ Défier Léa » (`duel-lancer` avec
`contre` et la seconde du duel) ; le nouveau duel rejoint la liste de la vidéo (« ↓ Duel suivant sur cette vidéo »). Les
règles du défi ne changent pas : un seul duel en cours par vidéo, les 15-17 ans défient un proche.

**❓ Une question** (R3b) :
- les deux tours joués, jusqu'à 21 h, un spectateur a « ❓ Une question » à côté de « ✋ » : « ❓ Ta question, à qui ? »
  (l'un des deux joueurs), 90 signes, la modération des salons (`texteDeQuestion`) ; **une par duel** ; « ✓ Ta question
  s'affiche dans la scène · Léa peut y répondre jusqu'à 21 h » ; un joueur ne pose pas de question ;
- `duel-question` (`questionAuDuel`) : gardée dans la place de celui qui la pose ; le joueur est prévenu à la première
  question qu'on lui pose (« ❓ Tom te pose une question »), pas à chacune ;
- elle s'affiche dans la scène, du côté du joueur, pour tous (« ❓ Tom demande à Léa », « ❓ Tom te demande » chez elle) :
  `SalleDuel.questions` (les plus récentes d'abord, six au plus par joueur), `maQuestion` ;
- le joueur : « ❓ La salle te pose des questions » ; il en choisit une et répond **une seule fois**, 🎙 sa voix (30 s, sa
  transcription en sous-titres, refaite si un mot interdit y passe) ou 🪧 écrit (90 signes), jusqu'à 21 h :
  `duel-reponse` (`reponseAuDuel`), gardée dans sa place (sa voix dans `son/<duel>-<côté>-reponse.<ext>`) ; « ✓ Ta réponse
  passe après les tours, pour toute la salle » ; `SalleDuel.reponses` (la question choisie, le texte, la voix signée) ;
- l'émission la rejoue après les tours, le défié d'abord : « ❓ La question de Tom » (la carte mise en avant, 2,6 s), puis
  la réponse (« 🪧 Léa répond à Tom » / « 🎙 … », il s'avance, sa voix et ses mots qui s'écrivent) ; la salle a « Réagis »
  et l'autre joueur « Réagis à son tour » pendant la réponse (`moment.r` : gardé, mais **hors des meilleurs moments** —
  le montage ignore ce qui s'est fait pendant une réponse ; `SalleDuel.ecoutesReponses`) ;
- « ↻ Revoir les tours » relit la salle (les questions et réponses arrivées depuis) ;
- la question et sa réponse n'entrent pas dans l'épisode (R4).

**Les essais** : `scripts/verifier-duel-direct.mjs` (`reactionDeLEcoute`, `joueurARepondre`, les phrases) ;
`scripts/navigateur/duel-eclair.mjs` (Sam réagit 😱 pendant la pancarte de Léa ; la salle reçoit `ecoutes.b`, rien dans la
bande ; un joueur refusé pendant son propre tour ; Tom revoit les tours : la tête de Sam à sa seconde, l'émoji, Léa sans
émotion pendant la voix de Sam ; à la fin, « ✋ Répondre à Léa » lance un nouveau duel, ou rien après 20 h ; ❓ Tom pose
sa question à Léa, elle s'affiche de son côté, une seule, ni lien ni joueur ; Léa répond par écrit, une seule fois ; Tom
revoit les tours : « ❓ La question de Tom », puis « 🪧 Léa répond à Tom », la salle peut réagir) ; la partie R3b de
`scripts/verifier-duel-direct.mjs` (l'émission avec les réponses, `texteDeQuestion`).


## 28. La salle respire, la cartouche du moment, la carte de la fin (la partie 1 du 1er décembre, 6 décembre 2026)

La partie 1 du 1er décembre (`suite.md`, 4.4), pour la salle du fil, sur la maquette validée par le propriétaire le 6
décembre 2026 (https://claude.ai/artifact/HyJUNXPXDiGintX39fACXN, « ok parfait »). Trois PR à la suite : celle-ci (la
respiration, la cartouche, la carte de la fin), puis la courbe des émotions, puis l'ambiance autour des fauteuils. La
logique, sans écran : `lib/direct/salle-vivante.ts` ; l'écran : `fil-videos.tsx`.

**🌬️ La salle respire** (le texte du propriétaire du 30 novembre : « l'œil sait immédiatement qui vient de dire quelque
chose et où regarder, sans cacophonie visuelle ») :
- au calme, chaque figurine de la salle respire à peine, chacune à son rythme (`respiration(clé)` : entre 3,8 et 4,9 s,
  décalé, toujours le même pour la même personne ; `fv-respire`) ; pas de clignement d'yeux, nos têtes n'en ont pas ;
- une réaction qui ne prend pas la scène passe **dans son fauteuil**, une seule à la fois, 1,5 s (`siegeMs`, au lieu des
  3 s d'avant) : sa tête de l'émotion, un geste selon l'émotion (😂 sautille, ❤️ se balance, 😱 recule, 😠 tremble, 😢
  baisse la tête, 👏 hoche la tête, 🤔 penche la tête ; une pancarte plantée : il hoche la tête) et le badge « 😱 0:19 »
  (l'émoji et sa seconde dans la vidéo), à la place de son émoji ;
- les suivantes attendent leur tour : après mon grand moment, celui d'un autre (revenu à sa place, il garde la tête de son
  émotion le temps d'un tour), ou un habitué qui parle ; une réaction qui attend plus de 4 s ne passe plus dans son
  fauteuil (`attenteMaxMs` ; son émoji reste dans la rangée) ; une seule par personne, sa dernière ; ma réaction passe
  avant (celle qui jouait s'arrête) ;
- le grand moment d'un autre, la salle qui se tourne vers lui, « au même moment » et le fil de lumière (section 21) ne
  changent pas.

**🗂️ La cartouche du moment** : sous les fauteuils, les mots de la salle (les deux derniers) et maintenant les pancartes,
chacun avec sa seconde et « ⏪ 0:24 » ; le toucher relance la vidéo deux secondes avant (`retourS`), « ⏪ 0:24 » passe sur
la vidéo, l'écran des camps se range s'il la cachait. Pour cela :
- le mot dit en direct porte sa seconde (`EvenementFil` « mot », `t`, comme la réaction depuis L1) ;
- une pancarte plantée par quelqu'un de la salle y est annoncée (`EvenementFil` « pancarte », son texte et sa seconde ;
  `pancarteAuFil`) : sa cartouche « 🪧 Hugo Trop fort · ⏪ 0:05 », il hoche la tête dans son fauteuil, et elle se lèvera
  à sa seconde pour qui repassera (elle rejoint les pancartes de la vidéo) ; la mienne aussi a sa cartouche ; celles d'avant,
  levées à leur seconde, aussi (pas deux fois de suite la même) ;
- les pancartes ne passent pas en plus sur la vidéo (elles y sont déjà levées, P3) ; l'envoi d'un moment (📤) n'est pas
  annoncé à la salle : il reste privé.

**🔥 La carte de la fin** (le propriétaire, le 1er décembre : « on veut voir la vidéo sans être dérangé, et pas débattre
pendant la vidéo ») : « 🔥 Tu as réagi à un passage qui divise » ne s'ouvre plus pendant la vidéo — seule la cartouche ⚡
« 0:40 · la salle se coupe en deux » passe 6,5 s sur l'image. Les passages qui divisent où j'étais sont gardés
(`ajouterCoupe` : le même passage une fois, avec tous ceux d'en face) ; quand la vidéo se termine (`finDeLaVideo`), la
carte s'ouvre dans la salle sur celui où le plus de monde était en face (`coupeDeLaFin` ; à égalité, le premier) :
« À 0:40, Hugo n'était pas d'accord avec toi », « ⏪ Revoir 0:40 » et « ⚔️ Lancer un duel » (sur une vidéo à camps).
Elle reste jusqu'à ✕, au duel lancé, ou à la salle repliée. L'écran des camps (R2) n'a pas changé.

Sans migration ; rien de plus calculé sur le serveur (la file, la respiration et la carte de la fin se font sur le
téléphone).

**🔁 Trouvé en chemin, corrigé** : le battement « je regarde » (toutes les 12 s) renvoie aussi les deux dernières minutes
de la salle (`regarderLaVideo` lit la salle depuis zéro), et le téléphone les rejouait — chaque réaction, chaque mot des
autres repassait toutes les 12 s pendant deux minutes (un grand moment rejoué, un mot qui revenait). Un événement ne passe
plus qu'une fois sur le téléphone (`vus`, ses identifiants) ; le serveur n'a pas changé.

**Les essais** :
- `scripts/verifier-salle-vivante.mjs` : la respiration (la même pour la même personne, jamais toute la salle d'un bloc),
  un geste par réaction, la carte de la fin (le plus de monde en face ; à égalité le premier ; personne en face : rien ; le
  même passage une fois), les phrases ;
- `scripts/essai-fil-salle-route.mjs` : le mot en direct dit sa seconde ; une pancarte plantée arrive dans la salle, avec
  sa seconde ;
- `scripts/navigateur/fil-salle.mjs`, sur un iPhone : au calme, chacun respire à son rythme ; le mot de Hugo sous les
  fauteuils, « ⏪ 0:03 » relance la vidéo deux secondes avant ; sa pancarte « 🪧 Hugo Trop fort · ⏪ 0:05 », il hoche la
  tête (« 🪧 0:05 ») ; Hugo rit et prend la scène, Sam s'étonne juste après : rien chez Sam pendant le grand moment, puis
  « 😱 0:09 » dans son fauteuil, une seule réaction à la fois, 1,5 s ; « ça divise » à 0:40 : la cartouche ⚡, pas de
  carte, et le mot et la pancarte de Hugo ne repassent pas (🔁) ; à la fin de la vidéo, la carte, « À 0:40, Hugo n'était pas d'accord avec toi », « ⏪ Revoir 0:40 » (la vidéo
  repart à 0:38, l'écran des camps se range), ✕.

## 29. La courbe des émotions (la partie 1 du 1er décembre, 7 décembre 2026)

La deuxième des trois PR de la partie 1 (section 28), sur la même maquette validée
(https://claude.ai/artifact/HyJUNXPXDiGintX39fACXN). Mon texte du 1er décembre : « chaque réaction dessine la courbe des
émotions de la vidéo, à la seconde près ».

**Où** : seulement la salle ouverte, sous la vidéo (jamais dessus), à la place de la barre de lecture de la frise (le
bandeau des premières secondes reste) ; la carte du fil, salle repliée, garde sa frise.

**Ce qu'elle montre** (`calculerFrise`, `frise.ts` : `courbe`, `unite`) :
- chaque passage (trois secondes) où **au moins deux personnes** ont réagi fait une bosse par réaction, ses deux plus
  partagées, à la couleur de l'émotion (celle des grands moments), haute de sa part rapportée au passage le plus fourni :
  une forme, **jamais un chiffre ni un axe** ; un passage d'une seule personne n'y est pas (la règle des repères) ;
- sans au moins trois personnes sur la vidéo, pas de frise, donc pas de courbe : la barre, comme avant ;
- les repères de la frise (😂 ⚡ ❤️…) et les 🪧 au-dessus de leurs bosses ; le ⚡ se touche une fois vu (il ouvre les camps,
  comme sur la barre) ;
- ce qui est lu, plus clair ; le point de lecture avance avec la vidéo ;
- **ma réaction et celles de la salle, en direct, y poussent** à leur seconde (une petite bosse qui grandit, la hauteur
  d'une personne, `unite`, au moins visible) ; celles d'avant y sont déjà ;
- **un toucher rejoue ce moment** (« ⏪ 1:15 » sur la vidéo, deux secondes avant, comme la cartouche du moment ; au
  clavier, le moment qui joue).

Rien de plus sur le serveur : la frise, déjà lue pour la carte (une requête, gardée 30 s par serveur), donne aussi la courbe.

**Les essais** : `scripts/verifier-frise.mjs` (la courbe : une bosse par réaction de chaque passage, rapportée au plus
fourni ; pas le passage d'une seule personne ; les deux réactions les plus partagées ; tous les passages, pas seulement les
douze repères ; trois personnes jamais ensemble : une courbe plate) ; `scripts/navigateur/fil-salle.mjs` (trois personnes
ont déjà réagi : la salle ouverte, la courbe sous la vidéo, trois bosses, plus de barre ; le point de lecture avance ; un
toucher au milieu rejoue 1:15 ; sa réaction et celle de Hugo y poussent ; repliée, la barre revient).

## 30. L'ambiance autour des fauteuils (la partie 1 du 1er décembre, 7 décembre 2026)

La troisième et dernière PR de la partie 1 pour la salle du fil (sections 28 et 29), sur la même maquette validée
(https://claude.ai/artifact/HyJUNXPXDiGintX39fACXN). Le propriétaire, le 1er décembre : « la salle qui change : oui, aussi
dans la salle du fil. Seulement la lumière et l'ambiance autour des fauteuils, rien par-dessus la vidéo ».

**La règle** (`ambianceDeLaSalle`, `salle-vivante.ts`) : la réaction la plus fréquente des 15 dernières secondes, vue dans
la salle ouverte — de vraies réactions seulement, la mienne comprise (seul, mon 😂 allume déjà la salle ; les répliques
des habitués ne comptent pas) ; à égalité, l'ambiance ne change pas (sans ambiance d'avant : la plus récente) ; sans
réaction pendant 15 s, la salle revient au calme ; repliée, elle repart du calme. Calculée sur le téléphone : rien de plus
sur le serveur.

**Les ambiances**, derrière les fauteuils (`.fv-ambiances`, dans le gradin ; jamais sur la vidéo), en fondu d'1,2 s :
- 😂 la lumière monte (une lueur dorée en haut et au sol, de petites lumières qui montent) ;
- ❤️ une lueur rose, quelques cœurs qui montent ;
- 😢 bleu, une fenêtre au fond où il pleut ;
- 😱 un éclair, puis une lumière froide ;
- 😠 la lumière rougit, au sol, et bat doucement ;
- 👏 deux projecteurs qui balaient la salle ;
- 🤔 violet, le tableau au fond, qui montre la seconde de la dernière réflexion (« 🤔 0:31 »), rien d'autre.

Seule l'ambiance de la salle se voit et s'anime (les autres restent à l'arrêt) ; rien de flou ni de mêlé ne bouge, pour que
les téléphones restent fluides ; sans animation pour qui les a coupées (`prefers-reduced-motion`).

**Les essais** : `scripts/verifier-salle-vivante.mjs` (la plus fréquente des 15 dernières secondes ; seul ; à égalité, pas
de changement ; sans ambiance d'avant, la plus récente ; le calme après 15 s ; le tableau et sa seconde) ;
`scripts/navigateur/fil-salle.mjs` (le 😂 de Hugo allume la salle, une seule lumière, rien sur la vidéo ; repliée puis
rouverte, la salle est au calme).

## 31. Voir la courbe et les cartouches en vrai (retour du propriétaire, 7 décembre 2026)

Le propriétaire, après les trois PR de la partie 1 : « la courbe des émotions comme le dessin sur "la salle qui respire",
je ne la vois pas sur les vidéos ; il n'y a que la pancarte qui apparaît ; et les messages, comme sur la maquette,
n'apparaissent pas non plus ».

- **La courbe attendait trois personnes** : elle venait de la frise de la maison (au moins trois personnes sur la vidéo,
  la table `clik_reactions_secondes`) ; avec peu de monde, jamais — il ne restait que la barre et son 🪧. Maintenant, la
  salle ouverte a **toujours** sa courbe, à la place de la barre (`friseDeLaSalle`, `frise.ts`) : celle de la maison quand
  elle existe ; sinon dessinée sur le téléphone avec ce qu'il a déjà — les réactions de ceux qui l'ont vue avant (déjà
  rejouées à leur seconde) et les miennes —, dès la première, six repères au plus ; personne n'a réagi : la bande seule,
  où ma première réaction pousse. Jamais une réaction inventée. Chaque passage où quelqu'un a réagi y fait une bosse (même
  d'une seule personne ; les repères de la frise de la carte gardent leur règle). La carte du fil, salle repliée, garde sa
  frise et sa règle des trois personnes.
- **Les cartouches s'effaçaient avec le mot sur la vidéo** (6,5 s) : les deux dernières restent maintenant sous les
  fauteuils 25 s (`cartoucheMs`) ; et le mot de quelqu'un qui l'a vue avant, rejoué à sa seconde, passe aussi **en bulle
  au-dessus de son fauteuil**, comme celui de quelqu'un qui est là (la maquette).

**Les essais** : `scripts/verifier-frise.mjs` (la salle : la frise de la maison quand elle existe ; sinon celle de ceux
d'avant et de moi, dès la première réaction ; personne : rien ; la carte garde sa règle) ; `scripts/navigateur/fil-salle.mjs`
(une vidéo où personne n'a encore réagi : la salle ouverte a sa courbe, sans bosse, plus de barre ; ma ❤️ y pousse).
