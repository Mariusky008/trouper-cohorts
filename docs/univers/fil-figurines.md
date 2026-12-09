# 🎭 Découvrir : le fil des figurines

## 1. D'où ça vient

Le 2 décembre 2026, après l'essai « Ma figurine à l'écran » (`/essai-video`, PR #386, #390, #394), le propriétaire demande
comment on verrait « le fil d'actualité annexe au fil d'actualité des figurines ». La réponse : un deuxième onglet du fil,
« Figurines », où chaque vidéo est filmée par quelqu'un, mais où l'on ne voit que sa figurine, dans son vrai décor, avec sa
vraie voix.

La maquette : https://claude.ai/artifact/BTGsCDeC2vkmqMQToMQSHG. Il l'a validée telle quelle le 3 décembre 2026 au matin
(« non c'est ok »).

## 2. Ce qui est décidé

- **Un deuxième onglet en haut de Découvrir** : « Vidéos du jour » (le fil d'aujourd'hui, `fil-videos.md`) et « Figurines ».
- **Une vidéo = une personne qui parle, mais on ne voit que sa figurine**, à sa place, dans son vrai décor (ou sa pièce),
  avec sa vraie voix. Une minute au plus, en plein écran, on glisse pour la suivante. Son visage n'apparaît jamais.
- **Le sujet est libre**. Quatre puces aident à se lancer, chacune avec une question du jour écrite par nous (jamais par
  une IA) : 😅 Une anecdote, 🤔 Un avis, 😤 Un coup de gueule, 📍 Ma rue (`SUJETS_VIDEO`, `lib/direct/videos-figurines.ts`).
- **« ＋ Créer »**, le seul nouveau bouton, en haut à droite de l'onglet : il ouvre la caméra (le studio de l'essai).
- **La même salle que le fil d'aujourd'hui** : réactions à la seconde, pancarte, camps, duel éclair. En plus :
  « ↩ Répondre en vidéo ».
- **Répondre en vidéo** : la même caméra, « ↩ En réponse à … ». La réponse se colle à la suite de la vidéo, comme un
  épisode ; une seule conversation qui s'allonge ; l'auteur est prévenu ; dans le fil, la conversation n'apparaît qu'une
  fois.
- **Au début**, les vidéos de figurines se glissent aussi dans le fil principal (une toutes les 3 ou 4 vidéos), celles des
  proches et de la maison d'abord, avec l'étiquette « 🎭 Une figurine de ta maison ». On arrête quand l'onglet tient seul.
- **Jamais d'onglet vide** : tant qu'il n'y a aucune vidéo de figurine du jour, l'onglet ne s'affiche pas.
- **Le décor** (décidé le 3 décembre 2026, revu l'après-midi après l'essai du propriétaire sur son iPhone) : « ＋ Créer »
  ouvre directement la **caméra de derrière**, sa figurine au milieu, et on filme ce qu'on a devant soi (« 🎥 Filmer un
  lieu » de l'essai) : avec la caméra de devant, on était soi-même derrière la figurine. « 🏠 Ma pièce » et « 📷 Là où je
  suis » (avec le conseil « 📸 Fond vide ») restent en option. Pas de traitement de la vidéo côté serveur pour l'instant.
  Puis, au deuxième essai (3 décembre 2026, 15 h) : « trop de boutons ». L'écran de « ＋ Créer » n'a plus qu'**un seul
  bouton, enregistrer** : plus de choix du décor, plus de puces de sujet, plus de plan large ni de « Ma caméra », plus de
  compteur d'images. La caméra s'allume sans attendre le suivi du visage (il se charge derrière, seulement pour la bouche
  de la figurine). Les options restent dans l'essai `/essai-video`.
- **Qui voit** : sa maison (les adultes entre eux, les 15-17 ans entre eux, comme les salons).

Les propositions de la maquette (nom « Figurines », 15 à 60 s, conversation linéaire, une toutes les 3 ou 4 vidéos) sont
retenues avec la validation.

## 3. Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| F1 | Publier sa vidéo : la caméra « Créer » (`/collection/creer-video`), les sujets, le dépôt, le contrôle, la table | fait (section 4) |
| F2 | L'onglet Figurines dans Découvrir, « ＋ Créer », la vidéo en grand, une par écran | fait (section 5) |
| F2b | La salle d'une vidéo de figurine (réactions à la seconde, présence, mots, pancartes, camps) | fait (section 7 bis) |
| F3 | Répondre en vidéo, la conversation à la suite, la notification | fait (section 6) |
| F4 | Les vidéos de figurines glissées dans le fil principal | fait (section 7) |
| R8 | Parler, la pancarte, les gags ; la carte toutes les cinq vidéos ; la colonne de réponses | fait (section 7 ter) |
| R9 | Commenter un moment d'une vidéo du jour ; « ＋ Créer » à deux choix | fait (section 7 quater) |

## 4. Le lot F1 : publier sa vidéo

- **La page** `/collection/creer-video` : le studio de l'essai (`src/app/essai-video/studio.tsx`) avec `publication`. Il
  faut sa figurine vivante (sinon, retour à l'appli). Avant de filmer, les quatre puces de sujet ; la question du jour
  s'affiche au-dessus. Une minute au plus, enregistrée à 1,5 Mbit/s (environ 11 Mo la minute). On revoit, puis
  « Publier » ou « ↺ Recommencer ».
- **Le chemin** (comme les vidéos entre proches, `video-serveur.ts`) : le téléphone tire trois images (début, milieu,
  fin), demande une adresse signée (`POST /api/direct/videos-figurines { action: "depot" }`) et dépose la vidéo tout droit
  dans le seau privé des figurines (`videos-figurines/brut/…`) ; Vercel ne la voit pas passer. Puis
  `{ action: "publier" }` : le serveur relit la vidéo une fois, lit sa durée dans son en-tête (2 s à 1 min), fait contrôler
  les trois images par le service de modération (l'iPhone écrit 0 s dans l'en-tête du MP4 qu'il enregistre, Chrome rien
  dans son WebM : alors le serveur prend la durée que le studio a mesurée en filmant, si le fichier est bien une vidéo), la range (`videos-figurines/<maison>/<id>.<ext>` et sa vignette) et pose
  sa ligne dans `clik_videos_figurines`.
- **La lecture** : `GET /api/direct/videos-figurines`, les vidéos de sa maison d'aujourd'hui et d'hier (40 au plus), en
  UNE requête, seulement quand on ouvre l'onglet. Rien ne relit en boucle (le calcul de Vercel en offre gratuite).
- **Les limites** : 5 vidéos par personne et par jour ; 30 Mo au plus ; `{ action: "effacer" }` pour effacer la sienne.
- **Le frein** : `CLIKME_VIDEOS_FIGURINES=0` chez l'hébergeur (plus de publication).
- **La migration** `supabase/migrations/20261203090000_clik_videos_figurines.sql` est à appliquer à la main (SQL Editor),
  en production et en préproduction. Tant qu'elle ne l'est pas, rien ne casse : le fil est vide et « Publier » répond
  « Les vidéos de figurines arrivent bientôt ».

## 5. Le lot F2 : l'onglet

- **Dans la barre des thèmes** (`fil-videos.tsx`, `fil-figurines.tsx`), qui reste collée en haut : « ＋ Créer » en tête
  (pour qui a sa figurine), qui ouvre `/collection/creer-video`, puis « Tout », « 🎭 Figurines », les thèmes. On n'a pas
  ajouté une deuxième barre : le fil garde sa place (« Quoi de neuf ? » au-dessus, la barre collée sous celle de l'appli,
  les thèmes en colonne sur un ordinateur). « 🎭 Figurines » n'apparaît que s'il y a au moins une vidéo (jamais d'onglet
  vide) ; « ＋ Créer » est toujours là, sinon personne ne pourrait publier la première. Un thème ou « Tout » ramène aux
  vidéos du jour.
- **La liste est lue une fois**, un peu après l'ouverture du fil ; relue en revenant sur l'onglet, deux minutes après au
  plus tôt. Jamais en boucle.
- **Une vidéo par écran**, on glisse pour la suivante (aimantée). Elle ne se télécharge qu'une fois à l'écran
  (`preload="none"`, sa vignette avant), joue quand elle est aux trois cinquièmes visible, s'arrête sinon. Sans le son au
  départ (« 🔇 Touche pour le son ») ; le son mis reste pour la visite ; ensuite un toucher met en pause.
- **Dessus** : la tête de l'auteur, son prénom (« Toi » pour la sienne), depuis quand, la question du jour s'il en a
  choisi une ; la sienne : « 🗑 Effacer » (deux touchers).
- **Après une publication**, « Retour à Découvrir » ouvre l'onglet Figurines (`/collection?figurines=1#decouvrir`).
- En bas de la liste : « C'est tout pour aujourd'hui » et « ＋ Créer ma vidéo ».

## 6. Le lot F3 : répondre en vidéo

- **« ↩ Répondre »** à droite de chaque vidéo : la caméra (`/collection/creer-video?reponse=<id>`), avec en haut la
  vignette et « ↩ En réponse à Inès » (et sa question du jour). Pas de puces de sujet pour une réponse.
- **Une seule conversation qui s'allonge** : la réponse est rangée sous la PREMIÈRE vidéo de la conversation
  (`reponse_a` = la première), on répond toujours à la dernière. 20 réponses au plus. Seulement dans sa maison.
- **Dans l'onglet**, chaque conversation n'apparaît qu'une fois, à la place de sa première vidéo ; la plus vivante (la
  dernière réponse) d'abord. Les réponses s'enchaînent à la fin de chaque vidéo, les petits traits en haut disent où on
  en est ; « ↓ 2 réponses en vidéo » saute à la suivante, « ↑ Depuis le début » revient. Sous le prénom : « ↩ répond à
  Inès ».
- **La lecture** : trois requêtes au plus à l'ouverture (les vidéos récentes, les premières plus anciennes d'une
  conversation encore vivante, toutes leurs réponses).
- **🔔 La notification** « 🎭 Léa t'a répondu en vidéo » : à celui à qui on répond, et à celui qui a lancé la conversation
  (l'interrupteur « Quand on me répond »). Elle ouvre l'onglet sur la conversation (`/collection?figurines=<id>`).

## 7. Le lot F4 : dans le fil principal

- **Une vidéo de figurine toutes les trois vidéos du jour** (seulement sur « Tout », pas dans le fil d'un proche), tant
  que l'onglet en a moins de 12 (`glisseeToutesLes`, `glisseesJusqua`) : ensuite, l'onglet tient seul.
- **Sa vignette seulement**, l'étiquette ambre « 🎭 Une figurine de ta maison », l'auteur, sa question, « ↓ 2 réponses » ;
  rien d'autre ne se télécharge. « ▶ Voir les figurines » (ou un toucher sur l'image) ouvre l'onglet sur elle.
- Les conversations les plus vivantes d'abord (l'ordre de l'onglet). Les proches d'abord : pas encore (il faudrait
  savoir qui sont ses proches côté serveur pour cette liste ; à faire si le propriétaire le redemande).

## 7 bis. Le lot F2b : la salle d'une vidéo de figurine

Demandé le 3 décembre 2026 (« oui » du propriétaire, après son essai de « ＋ Créer »).

- **Chaque conversation est une carte du fil** (`Carte` de `fil-videos.tsx`, `carteDeFigurine` de `fil-figurines.tsx`),
  avec TOUTE la salle des vidéos du jour : réactions à la seconde, la rangée de ceux qui l'ont vue, « 🛋️ Entrer », les
  mots, la pancarte plantée, la frise, les camps. Rien de neuf côté salle.
- **Son identifiant de salle** : la salle range tout sous onze caractères (ceux d'une vidéo YouTube) ; une conversation y
  prend « f » et les dix premiers chiffres de sa première vidéo (`idDeSalleFigurine`). Le serveur la reconnaît dans
  `videoDuFil` (`salleDeFigurine`, `videos-figurines-serveur.ts` : seulement dans sa maison, gardée 30 s).
- **Ses secondes courent sur toute la conversation** : la première vidéo puis ses réponses, à la suite. Une réponse
  arrive au bout, donc les réactions déjà posées ne bougent pas.
- **Le lecteur** : `ApercuVideo` avec `morceaux` (son propre `<video>`, jamais le lecteur partagé de YouTube), qui se
  présente comme un lecteur YouTube (`getCurrentTime` sur toute la conversation, `seekTo` qui saute au bon morceau). Les
  mêmes règles que le fil : une seule vidéo joue, sans le son avant le premier toucher, un toucher met en pause.
- **Sur la vidéo** (`SurLaFigurine`) : les petits traits des morceaux, « ↩ Léa, en réponse à Inès », « ↓ 2 réponses en
  vidéo » / « ↑ Depuis le début », « ↩ Répondre », « 🗑 Effacer » pour la sienne.
- **Les camps d'une figurine** : « Tu es d'accord ? » 👍 D'accord / 🙅 Pas d'accord (`CAMPS_FIGURINE`, écrits par nous).

## 7 ter. Parler, la pancarte, les gags (lot R8) et la colonne de réponses (R7 revu)

Demandé le 7 décembre 2026 ; maquette validée (« ok on code cette section Créer ») :
https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT, onglets #r7 (la fin, « Ça réagit ») et #r8.

- **Trois façons sur le même format** (vidéo verticale, une minute au plus, la caméra de derrière, sa figurine au milieu) :
  « 🎤 Parler » (comme avant) et « 🪧 Pancarte », deux onglets au-dessus du bouton rouge (`MODES_CREER`, `lib/direct/creer.ts`).
  En pancarte, il écrit (70 signes au plus, relue comme la pancarte de la salle : `pancarteVideo`), sa figurine la tient
  au-dessus de sa tête, et **sa voix est coupée** (ni la sienne ni celle des gens autour ; sa bouche reste fermée). « ✎ Pancarte »
  en change, même en filmant ; le serveur relit les pancartes filmées à la publication (`pancartes`, `publierVideoFigurine`).
- **Les gags** (`lib/direct/gags.ts`) : un seul bouton de plus, « 🎭 Gags », sous les cinq têtes ; il ouvre un tiroir de 40 gags
  en quatre rayons (Gestes, Effets, Sons, Accessoires) qu'on touche pendant qu'on filme, et qu'on cumule. Ils sont dessinés sur
  la toile (`essai-video/gags-toile.ts`), donc enregistrés dans la vidéo. Les sons sont des bruitages fabriqués sur le téléphone
  avec des notes et du bruit (Web Audio), jamais une voix ; ils sont mêlés au son enregistré (`MediaStreamAudioDestinationNode`)
  et s'entendent en filmant. « Ralenti » de la maquette est devenu « 📽️ Vieux film » (on ne peut pas ralentir la caméra en direct).
- **La carte toutes les cinq vidéos** du fil (`CarteCreerVideo`, `CARTE_CREER`) : « ＋ Crée ta vidéo avec ta figurine », et
  🎤 Parler, 🪧 Pancarte, 🎭 Gags, qui ouvrent la caméra dans ce mode (`?mode=pancarte`, `?gags=1`). Seulement sur « Tout »,
  avec sa figurine, quand « ＋ Créer » est ouvert (premiers pas : jour 3). Vue puis passée sans être touchée trois fois de
  suite : toutes les dix vidéos ; touchée : le compte repart à zéro (sur le téléphone).
- **Sur la vidéo d'une figurine, la colonne de la maquette** (`SurLaFigurine`, `ActionsSurLaFigurine`) : 😂 Réagir, 🪧 Pancarte,
  💬 Un mot, ⚔️ Mon camp, ↩ Répondre. Les quatre premières ouvrent ce que la salle a déjà, chacune seulement quand elle est
  ouverte ; « Répondre » propose le même format : parler, pancarte ou gags (`FACONS_REPONDRE`, `adresseRepondre`).
- Les essais : `scripts/verifier-creer.mjs`, `scripts/verifier-gags.mjs`.

## 7 quater. Commenter un moment d'une vidéo du jour (lot R9)

Décidé le 7 décembre 2026 (maquette https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r9). Le propriétaire : « choisir une
vidéo parmi celles du jour et choisir le moment qu'on veut commenter ; au moment où l'on veut commenter on appuie sur
commenter (pancarte, voix ou écrit), la vidéo se met en pause et on apparaît sur la vidéo avec ce qu'on a à dire ».

- **« ＋ Créer » ouvre deux choix** : 🎥 Ma vidéo (le studio, section 7 ter) et 📺 Commenter une vidéo du jour
  (`/collection/commenter`). Chaque carte d'une vidéo du jour a aussi son « ⏱ » (`?video=<id>` : la vidéo déjà choisie).
- **La page** (`src/app/collection/commenter/`) : choisir la vidéo (celles de son fil, sans les vidéos de figurines) ; la
  vidéo joue en petit, la frise dessous (les repères et la courbe de la salle), un curseur pour la seconde ; « 💬 Commenter
  ce moment » arrête la vidéo ; 🪧 pancarte (70 signes), ✍️ écrit (140) ou 🎤 sa voix (30 s, `VoixDuel`), et jusqu'à
  5 gags du tiroir de R8 ; « ▶ Voir l'aperçu » rejoue les deux secondes d'avant et montre ce que les autres verront.
- **La vidéo YouTube n'est jamais copiée** : on garde sa figurine, ce qu'elle dit, ses gags et la seconde
  (`decouvrir/commentaires/<maison>/<vidéo>/<qui>.json`, la voix à côté ; `lib/direct/commentaires-serveur.ts`). Un
  commentaire par personne et par vidéo ; on l'efface pour en faire un autre. La voix est relue par sa transcription
  (comme celle d'un duel) ; trois signalements et il ne passe plus.
- **À la lecture** (la carte du fil, `fil-videos.tsx`) : à sa seconde, la vidéo s'arrête (`pauserPourCommentaire`), sa
  figurine surgit au milieu avec sa pancarte, sa bulle ou sa voix, ses gags autour, leurs bruitages (jamais une voix), puis
  la vidéo reprend (4,5 s, ou le temps de la voix ; `commentaire-moment.tsx`). Effacer le sien, signaler celui d'un autre.
- Les premiers pas : comme « ＋ Créer », au jour 3 (`useDebloque("creer")`).
- Pas encore : les commentaires d'un moment dans l'onglet Figurines.
- Vérifié sans téléphone : `scripts/verifier-commentaires.mjs`.

## 7 quinquies. Retours du 8 décembre 2026 (iPhone) : immédiat, bulle de pensée, vraies têtes

- **« ＋ Créer » immédiat** : le bouton tient son état (`choix-creer.tsx`), ses deux choix s'ouvrent dans une feuille ;
  les pages sont demandées d'avance au toucher, et ont un écran d'attente (`loading.tsx`). Tout lien de l'appli fait filer
  une barre en haut de l'écran (`toucher.ts`).
- **💭 La pancarte devient une bulle de pensée** (sa clé reste `pancarte`) : nuage à bords ronds au-dessus de la tête, du
  côté où il y a de la place, trois petits ronds depuis la tête (`penseeSurLaFigurine`) ; en commentaire, plus petite, dans
  le coin.
- **Vraies têtes** : un geste prend une des vraies têtes de la figurine (`GESTES_EN_TETE`), avec l'aura de sa couleur et
  ce qui jaillit autour ; rien n'est posé sur le visage. En commentant : « 😂 Ta réaction » (les grands moments des
  salons), rejouée avec sa figurine vivante (`CommentaireVu.vivante`, `reaction`).
- **📤 Où tu l'envoies ?** après un commentaire : le fil (fait), WhatsApp, le partage du téléphone, le lien — un moment
  `/moment/<id>` préparé dès l'envoi.
- **Détourage** de la figurine debout nettoyé sur le téléphone (`nettoyer-detourage.ts`, `scripts/verifier-detourage.mjs`).

### La carte du moment commenté dans le fil (9 décembre 2026)

Maquette validée par le propriétaire le 9 décembre : https://claude.ai/artifact/UetjtRK7KBaZWxRHr21UWm. Un commentaire
fait aussi une carte « Marius a commenté un moment · 1:14 » : la vignette de la vidéo (« ⏸ arrêtée à 1:14 »), sa figurine,
sa bulle (ou « 🎤 sa voix »), ses gags ; « ▶ Voir le moment » mène à la vidéo dans « Tout », qui repart trois secondes
avant (sa figurine y surgit à sa seconde) ; « 😂 Réagir » mène à la vidéo. Ses réponses aux quatre questions :
- toute la maison la voit (comme le commentaire), le sien et ceux de ses proches d'abord ;
- dans « Tout », une carte après la 2e vidéo puis toutes les quatre ; dans « 🎭 Figurines », une toutes les deux conversations ;
- elle vit 24 h ; ensuite le commentaire reste seulement dans la vidéo, à sa seconde ;
- seulement si sa vidéo est au fil d'aujourd'hui.

Côté serveur : une copie de chaque commentaire (sans sa voix) dans `decouvrir/commentaires/<maison>/_jour/<jour>/<vidéo>.<q>.json`,
effacée ou marquée avec lui ; `GET /api/direct/fil-videos?commentaires=1` lit aujourd'hui et hier (deux dossiers, gardés
30 s par serveur), une fois à l'ouverture du fil. `MOMENTS_COMMENTES` dans `lib/direct/commentaires.ts`,
`app/collection/carte-moment-commente.tsx`.

## 8. Ce qui coûte

Chaque vidéo regardée est téléchargée depuis Supabase (la sortie du stockage, qui a déjà coupé le service le 19 novembre
2026). D'où le débit bas, la vidéo qui ne se charge qu'à l'écran (lot F2), et les adresses signées gardées 24 h (le
téléphone garde la vidéo en cache).

## 7 sexies. 💌 À un proche (9 décembre 2026)

Maquette validée par le propriétaire le 9 décembre 2026 (« parfait ») : https://claude.ai/artifact/7EnQtG5rce6FDhcZtUnWGU.

- **Un quatrième choix** dans « Où tu l'envoies ? » (`creer.ts`, `studio.tsx`) : « 💌 À un proche », cumulable avec les
  autres. Le toucher ouvre la feuille « À qui ? » : les têtes de ses proches (seulement ceux avec qui on se parle, ceux à
  qui on a parlé le plus récemment d'abord ; `GET /api/direct/proches?pour-envoyer=1`, lu une fois), **de un à cinq**.
  La ligne dit à qui (« À Léa et Sam »), le bouton aussi (« Envoyer · dans Figurines et à 2 proches »).
- **Seulement des proches** : elle n'est pas publiée dans le fil ; « Ouvrir la conversation avec Léa » (un seul proche).
- **Pas pour une réponse en vidéo** (elle va à la suite de la conversation), ni quand le studio est ouvert pour la bande.
- **Le chemin** (`video-serveur.ts`) : `video-proches-depot` (déposée une fois, `fils/_creer/…-brut`), puis `video-proches` :
  contrôlée une fois (`controlerVideoDeposee`, la même relecture que les vidéos entre proches), copiée par Supabase dans
  chaque conversation (Vercel ne relit pas la vidéo pour chacun), la notification habituelle « 🎬 … t'a envoyé une vidéo ».
  Elle compte pour une vidéo du jour, à quelques proches qu'elle aille. Dans la conversation : « 🎭 Faite avec sa figurine ».
- **Les vidéos entre proches** vont jusqu'à une minute (30 Mo), comme ici (`video.ts`, PR #485).

