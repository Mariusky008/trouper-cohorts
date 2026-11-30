# 💬 Les discussions attachées aux vidéos, et Activité

Demandé par le propriétaire le 26 novembre 2026 (son cahier des charges « Activité, notifications et discussions
communautaires ») : qu'une discussion continue après le salon, qu'on la retrouve sans revenir au salon, sans devenir une
messagerie bruyante.

- Conception (A0) validée le 26 novembre 2026 (« ok c'est bon pour moi ») : https://claude.ai/artifact/1rmoTMDdvYyFdrfTxxZxaM
  (l'avis, l'architecture, le parcours, les données, la visibilité, la matrice des notifications, les niveaux de suivi,
  les maquettes Activité et Discussion vidéo, les lots).

## Ce qui est décidé

- **Une discussion = une vidéo × un cercle.** La vidéo est identifiée par son identifiant YouTube (11 signes ;
  `videoYouTube` ramène youtu.be, /watch, /shorts, /embed, /live au même). Trois cercles, chacun avec sa couleur :
  - 👯 **Mes proches** : les réactions à la seconde, les mots, les vocaux, les réponses (`reactions-video`, existait) ;
    seulement les proches des deux côtés qui l'ont vue ; jamais filtré entre proches ;
  - 👥 **Mon groupe** : ce que le groupe en dit (lot A6) ; les membres actuels ;
  - 🌍 **Tous ceux qui l'ont vue** : les mots de fin de vidéo (`mots-video`, existait) et les mots écrits (lot A2) ;
    adultes et 15-17 ans séparés ; prénom et figurine seulement.
- **Rien ne devient public tout seul** : ce qu'on dit dans un salon reste au salon (48 h). On passe en 🌍 par un geste,
  et le bouton dit « Publier ».
- **Une cloche 🛎️ en haut**, pas un cinquième onglet : elle ouvre Activité, qui reprend « Pendant ton absence ». Le menu
  reste Découvrir · Mes groupes · Messages · Ma maison.
- **Le suivi** : 🔔 Prévenir, 🤫 Sans bruit, 🔕 Ne plus suivre. Niveaux de départ : proches et groupes gardés 🔔 ; ce que
  j'ai publié en 🌍 : 🤫, mais une réponse directe me prévient ; une vidéo juste regardée : pas suivie. Toujours
  réversible (le ⋯ de la discussion).
- **Une seule règle de bruit**, celle des groupes (#303) : rien de 22 h à 9 h ; une notification par discussion toutes
  les deux heures au plus ; la suivante remplace la précédente.
- **Les quatre autres choix de la page** (le propriétaire a validé la page sans y répondre un par un ; on suit les
  recommandations) : le mot écrit public, 90 signes, à côté des mots vocaux ; une discussion 🌍 vit 30 jours après sa
  dernière intervention ; « 🌍 Le laisser sous la vidéo » sous sa bulle dans un salon ouvert (et toujours à la fin de
  la vidéo) ; les 15-17 ans ont leur discussion 🌍 à eux, comme leurs mots.
- Pas de migration : des fichiers JSON dans le stockage, un fichier par personne et par chose.

## Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| A0 | La conception et les maquettes | ✅ validée le 26 novembre 2026 |
| A1 | L'écran Discussion vidéo, en lecture ; la fiche vidéo ; les entrées | ✅ fait |
| A2 | Écrire : le mot écrit 🌍, répondre, « Lu par… », « 🌍 Le laisser sous la vidéo » | ✅ fait |
| A3 | Suivre : les trois niveaux, les niveaux de départ, le ⋯ | ✅ fait |
| A4 | Activité et la cloche 🛎️ ; « Pendant ton absence » y passe | ✅ fait |
| A5 | Les notifications sur le téléphone (la matrice, la règle de bruit, les interrupteurs) | ✅ fait |
| A6 | Les groupes : le cercle 👥, vidéo par vidéo | ✅ fait |
| A7 | Le soin : « Ne plus voir », l'admin des mots écrits, vidéo indisponible, les cinq cas sur un iPhone | ✅ fait |

## A1, dans le code

- **L'écran** : `/univers/discussion?video=<id>[&cercle=proches|tous]` (`app/univers/discussion/page.tsx`,
  `app/collection/discussion-video.tsx`). La vidéo en haut (sa vignette, son titre, sa chaîne), « ▶ Revoir la vidéo »
  (dans mon salon si elle est encore à ma télé, `lienRevoir` ; sinon « ▶ La voir sur YouTube »). Deux cercles en onglets,
  chacun avec le nombre de ce qui y est dit (jamais un chiffre inventé). 👯 s'ouvre d'office si mes proches ont dit quelque
  chose. Ce que mes proches ont dit plus loin que là où j'en suis reste caché tant que je ne l'ai pas vue (« 🔒 … : regarde
  la vidéo d'abord »). Les vocaux et les mots s'écoutent sur place. Sans âge dit : 🌍 le demande d'abord. Pour écrire : à
  la fin de la vidéo (A2 ajoutera l'écriture ici).
- **Qui peut l'ouvrir** (`videoDeLaDiscussion`) : la vidéo est à ma télé (aujourd'hui ou hier, mes chaînes), dans mon
  historique (📼 Revoir, soixante vidéos), dans une séance où je suis ou la sélection d'un salon ouvert de ma tranche ;
  ou elle a sa fiche et j'y ai déjà réagi ou laissé un mot. Sinon 404.
- **La fiche vidéo** : `videos/<id>.json` = { id, titre, chaine, duree } (`fiche-video-serveur.ts`), notée quand on ouvre
  sa discussion et quand on y laisse un mot. Elle dit son titre quand la vidéo a quitté la télé ou le salon.
- **Les entrées** : « 💬 Toute la discussion » au bas de « 💬 Ce qui s'est dit » dans ma télé du jour ; « 💬 La
  discussion » sous chaque vidéo de la rangée 📼 Revoir (Découvrir), et 💬 au bout de chaque ligne de la feuille 📼 Revoir
  (Ma maison).
- **La route** : `GET /api/direct/discussion-video?video=<id>` → `{ discussion }` = { video, vue, aMaTele, proches,
  miennes, tous } (`tous` : `null` tant que je n'ai pas dit si j'ai 18 ans). Rien n'est rangé de nouveau pour la lire :
  elle relit `decouvrir/reactions/<vidéo>/` (`reactionsDesProches`) et `decouvrir/mots/<tranche>/<vidéo>/`
  (`suiteDeLaVideo`, qui accepte maintenant une vidéo déjà vérifiée). L'ouvrir vide la boîte « à revoir » de cette vidéo.
- **Les essais** : `scripts/essai-discussion-video-route.mjs` (sans compte, une vidéo inconnue ; la fiche notée ; 👯 Sam,
  🌍 Inès ; Inès sans les mots de Sam ; Jade 15-17 ans à part ; Noé sans âge ; une vidéo de l'historique ; une vidéo
  partie de la télé mais où l'on a réagi ; jamais un compte) et `scripts/navigateur/discussion-video.mjs` (sur un iPhone :
  « ▶ Revoir la vidéo », « 👯 Mes proches · 1 », « Sam · à 0:08 », « 🌍 Tous · 1 », le mot d'Inès ; une vidéo jamais
  croisée ; rien ne déborde).

## A2, dans le code

- **✍️ Écrire sous la vidéo** (🌍, dans l'écran de la discussion) : le champ dit qui lira (« 🌍 Lu par tous ceux qui la
  regardent », ou les 15-17 ans) ; 90 signes ; la modération des salons ouverts (`refusDuMessage` : liens, numéros,
  réseaux, questions personnelles, mots interdits, alcool) ; un toutes les trois secondes, trente par personne et par
  vidéo ; quelqu'un d'exclu des salons ne publie pas. **La première fois, l'accord** : « Tous ceux qui regardent cette
  vidéo verront ta figurine et ce mot. Tu pourras l'effacer quand tu veux. » (retenu sur le téléphone,
  `clikme-accord-ecrit-v1` ; le serveur exige `accord: true` à chaque fois). Le bouton dit « Publier ».
- **↩ Répondre** à un mot écrit ou à un mot dit (`mot:<q>`) : la réponse se place juste après (`filDeTous`). Une réponse
  dont le mot a été effacé reste, seule.
- **Effacer** le sien (partout, tout de suite) ; **Signaler** celui d'un autre : il ne passe plus chez moi, caché pour
  tous à trois personnes différentes, copié pour l'administrateur avec les signalements des salons (`motif: "ecrit"`,
  `salon: "ecrit:<vidéo>"`). Gardé 30 jours.
- **🌍 Le laisser sous la vidéo** (salon ouvert, pas une séance entre proches) : après avoir écrit au salon pendant une
  vidéo, un bouton reste dix secondes au-dessus du champ ; l'accord la première fois ; puis « ✓ Ton mot est sous la
  vidéo. » et « 💬 Voir la discussion ». Le mot dit d'où il vient (« vu dans ⚽ Le salon du foot ») seulement si l'on y est
  assis.
- **La suite de la vidéo** (la feuille de fin) a « 💬 Toute la discussion › », qui ouvre 🌍 (avec la séance, s'il y en a
  une).
- **Rangement** : `decouvrir/ecrits/<tranche>/<vidéo>/<ms>-<q>-<x>.json` = { id, h, q, prenom, texte, le, repond?, de? } ;
  `decouvrir/ecrits-signales/<tranche>/<vidéo>/<id>/<q>.json`.
- **La route** : `POST /api/direct/discussion-video` `{ action: "publier", id, texte, repond?, accord, salon?, seance? }`
  → `{ ecrit }` (400 `refus`, 403 `age`, 429) ; `{ action: "effacer", id, ecrit }` ; `{ action: "signaler", id, ecrit }`
  → `{ cache }`. `GET` rend aussi `ecrits`.
- **Les essais** : la suite de `essai-discussion-video-route.mjs` (l'accord, un lien, 90 signes, trois secondes ; Inès
  répond à Léa ; Léa répond au mot dit d'Inès ; depuis un salon ; Jade à part ; signaler, trois fois, l'administrateur ;
  effacer) et de `navigateur/discussion-video.mjs` (l'accord, « Publier », répondre à Inès, le fil, un lien refusé,
  effacer).

## A3, dans le code

- **Le suivi, chez moi** : `<h>/suivis-videos.json` = { suivis: { "<cercle>:<vidéo>": { niveau?, lu?, depuis?, titre? } } }
  (deux cents au plus, les plus anciens partent) ; et, pour qu'A5 sache qui prévenir sans lire tous les comptes, un
  fichier par suiveur : `discussions/<cercle>/<tranche|->/<vidéo>/suiveurs/<q>.json` = { h, niveau } (retiré quand on
  choisit 🔕) (`suivis-video-serveur.ts`).
- **Les niveaux de départ** (`niveauDeDepart`) : 👯 🔔 si je l'ai vue ou si j'y ai parlé, sinon pas suivie ; 🌍 🤫 si j'y ai
  publié (mot écrit ou mot dit), sinon pas suivie. Un choix fait à la main gagne toujours.
- **L'écran** : le bouton du suivi en haut de la discussion ouvre la feuille 🔔 Prévenir · 🤫 Sans bruit · 🔕 Ne plus
  suivre (`data-suivi`, `data-niveau`). Après ma première publication en 🌍 : « Te prévenir quand on te répond ? »
  (`data-proposer-suivre`). Ce qui est arrivé depuis ma dernière visite porte « Nouveau » (`lu`, noté à chaque ouverture).
- **La route** : `POST { action: "suivre", id, cercle, niveau }` ; `GET` rend `suivi` et `luAvant`.
- **Les essais** : la suite des deux scripts (niveaux de départ, le choix gardé, 🔕 retire le suiveur, « Nouveau »).

## A4, dans le code

- **Les événements** : `<habitant>/activite/<ms>.<cercle>.<vidéo>.<q>.<sorte>.<x>.json` = { prenom, titre, texte?, vocal? }
  (`activite-serveur.ts`), un fichier par événement, écrit par celui qui intervient. `sorte` : `r` (↩ on me répond,
  toujours, même si je ne suis plus la discussion) ou `n` (💬 du nouveau dans une discussion que je suis, 🔔 ou 🤫 ; cent
  suiveurs au plus, lus dans l'index d'A3). Jamais pour soi. Tout se lit dans le nom : la cloche compte sans ouvrir un
  fichier. Effacés après trente jours. Écrits par `publierEcrit` (mot écrit) et `publierMot` (mot dit).
- **👯 Les proches** : leur boîte « à revoir » (`tele-revoir.json`, qui existait) devient une ligne d'Activité.
- **Lu** : une ligne est « Nouveau » si quelque chose est arrivé après mon dernier passage dans la discussion (`lu`
  d'A3) et après « Tout marquer lu » (`<habitant>/activite-lu.json`). 🔕 : seulement les réponses directes.
- **L'écran** : `/univers/activite` (`app/collection/activite.tsx`) : une ligne par discussion (la vignette, « ↩ Inès
  t'a répondu » et sa phrase, ou « Léa et Sam ont écrit », combien de nouveaux, le titre et le cercle, sa couleur) ; les
  réponses directes en haut ; « Nouveau » puis « Déjà vu » ; les filtres Tout · ↩ Réponses · 👯 Proches · 🌍 Tous ;
  « Tout marquer lu ». En bas, « 🏠 Pendant ton absence, chez toi » ouvre la feuille de Ma maison
  (`/collection?absence=1#maison`) : Ma maison garde son bouton.
- **L'écran revu (27 novembre 2026)**, maquette validée https://claude.ai/artifact/Nk8H4Huct2t4yned3KTp79 : une phrase
  entière par ligne (« Marius a réagi à « … » », « Inès t'a répondu sur « … » »), la figurine de la personne (son
  initiale sinon) avec la pastille du cercle, ce qui a été dit en bulle, une vignette de 96 px (168 px sur ordinateur)
  avec « +2 » ; « Chez toi pendant ton absence » en carte dorée en haut ; les filtres comptent leurs lignes et sont
  cachés s'ils sont vides ; d'un bord à l'autre sur téléphone, deux colonnes sur ordinateur (dès 900 px). La figurine :
  les fiches d'événement gardent `h` (qui a parlé) et la boîte « à revoir » garde `dh` (le dernier ami) ; les lignes plus
  anciennes montrent l'initiale.
- **La cloche 🛎️** : en haut de l'appli (`ma-collection.tsx`, l'univers allumé), avec le vrai nombre de discussions où
  il y a du nouveau ; relue en arrivant, en revenant sur la page, et toutes les cinq minutes.
- **La route** : `GET /api/direct/activite` → { lignes, nouveau } ; `?compter=1` → { nouveau } ; `POST { action: "lu" }`.
- **Les essais** : la suite des deux scripts (Inès répond à Sam ; rien chez Léa qui ne suit plus ; Jade à part ; ouvrir
  la discussion ou « Tout marquer lu » remet à zéro ; trente jours ; sur l'iPhone, la cloche dans l'appli allumée, la
  ligne, un toucher, « Déjà vu »).

**La cloche en fenêtre (30 novembre 2026)**. Le propriétaire : « quand j'appuie sur la cloche, je change de page et ça
prend du temps ; je préférerais, comme pour les messages, une fenêtre » ; « la cloche affiche 2 nouvelles notifs alors
que je les ai déjà regardées plusieurs fois ». La cloche est maintenant un bouton : Activité s'ouvre **en fenêtre**,
par-dessus l'appli (une feuille qui monte du bas sur un téléphone, une fenêtre au milieu sur un ordinateur ; ✕, Échap,
un toucher à côté la ferment) — `ActiviteEcran` avec `fenetre`, `activite.tsx`. Et **l'ouvrir, c'est avoir vu** : tout
passe lu dès qu'elle s'ouvre (la cloche s'éteint), ce qui était nouveau reste marqué « Nouveau » le temps de cette
ouverture ; « Tout marquer lu » n'a plus lieu d'être. La page `/univers/activite` reste, pour les anciens liens (elle
marque lu de la même façon). L'essai `navigateur/discussion-video.mjs` : la cloche « 1 », la fenêtre sans changer de page,
la réponse d'Inès en « Nouveau », la cloche éteinte, ✕, rouverte en « Déjà vu », un toucher ouvre la discussion.

## A5, dans le code

- **La règle de bruit, commune** : `regle-de-bruit.ts` (`heureCalme` : rien de 22 h à 9 h, heure de Paris ;
  `NOTIF_DISCUSSION_MS` : deux heures), sortie de `groupes-vie-serveur.ts` (#303), qui la reprend.
- **Le téléphone d'une discussion** (`sonnerLeTelephone`, dans `activite-serveur.ts`, après l'événement d'Activité) :
  ↩ une réponse directe sonne en 🔔 et en 🤫 (pas en 🔕 : Activité seulement), « ↩ Inès t'a répondu », sa phrase et le
  titre ; 💬 du nouveau sonne seulement en 🔔, « 💬 4 nouveaux mots sur « … » » (compté sur les vrais fichiers). Une vague
  par discussion toutes les deux heures (`<habitant>/vagues/<cercle>.<vidéo>.json` = { le, rep }) ; une réponse directe
  peut passer devant la vague, une fois par vague ; le même `tag` (`discussion-<cercle>-<vidéo>`) : la suivante remplace
  la précédente. Pas si je viens de l'ouvrir (deux minutes). Le toucher ouvre la discussion.
- **👯 Les proches** (`reactions-video-serveur.ts`) : « 🎬 Léa a regardé « … » » sonne seulement chez ceux qui suivent en
  🔔 (🤫 et 🔕 : Activité) ; « Léa t'a répondu » pas en 🔕.
- **Les trois interrupteurs** : dans « Moi » (`mon-telephone.tsx`), sous les notifications, là où sont déjà les
  réglages du téléphone (la maquette les mettait dans ⚙️ de Ma maison) : 💬 « Quand on me répond », 👯 « Mes proches et
  mes groupes » (aussi les messages des groupes, #303), 🔔 « Les discussions que je suis » (éteint d'office pour les
  15-17 ans). Rangés avec l'abonnement (`notif/abonnes/<h>.json`, `discussions`) ; route `ma-figurine`, actions
  `notif-etat` (rend `discussions`) et `notif-discussions` { genre, oui }.
- **Les essais** : la suite de `essai-discussion-video-route.mjs` (les interrupteurs, Jade éteinte d'office, la réponse
  qui sonne, la vague qui attend, « 💬 … nouveaux mots » qui remplace, l'interrupteur coupé ; la nuit : rien).

## A6, dans le code

- **Le cercle d'un groupe** (`discussion-groupe-serveur.ts`) : un fichier par mot, rangé par groupe et par vidéo,
  `groupes/videos/<groupe>/<vidéo>/<ms>-<q>-<x>.json` = { id, h, q, prenom, texte, le, repond?, de? }. Lu seulement par
  les membres (mon index `groupes/miens/<q>.json`, vérifié par ma fiche de membre) : celui qui a quitté le groupe ne
  le voit plus. 90 signes, la modération des salons, pas d'accord à donner (ce sont les membres, pas tout le monde) ;
  un toutes les trois secondes, sauf au salon.
- **L'onglet 👥** (`discussion-video.tsx`) : un par groupe où l'on a parlé de la vidéo, et celui d'où je viens
  (`/univers/discussion?video=…&cercle=groupe&groupe=<id>`, même vide). « 👥 Lu par Les Footeux », répondre, effacer
  le sien ; « Nouveau » depuis ma dernière lecture. La vidéo s'ouvre aussi quand mon groupe en a parlé, même partie de
  ma télé.
- **Le salon du groupe** (`salons-ouverts-serveur.ts`, `ecrireAuSalon`) : un mot écrit au salon du groupe pendant une
  vidéo (l'écran envoie la vidéo qui passe) va aussi dans le cercle 👥 de cette vidéo, « au salon du groupe » — si la
  vidéo est bien à la télé du groupe. Le bouton « 🌍 Le laisser sous la vidéo » n'est pas montré au salon d'un groupe.
- **Suivre** : 🔔 d'office pour les membres ; le niveau est rangé dans mes suivis sous `<groupe>:<vidéo>` ; route
  `suivre` { cercle: "groupe", groupe, niveau }.
- **Activité et le téléphone** : les membres sont prévenus (pas ceux qui sont au salon du groupe à ce moment) ; la ligne
  porte « 👥 Les Footeux » (bord vert, filtre « 👥 Groupes », montré seulement s'il y a une ligne de groupe) ; la vague
  du téléphone : « 👥 Les Footeux · 3 nouveaux mots », sous l'interrupteur 👯 « Mes proches et mes groupes ».
- **Pas fait** : le lien depuis le journal du groupe vers ces discussions (à voir avec Mes groupes).
- **Les essais** : `essai-discussion-video-route.mjs` (le cercle venu du groupe, Noé non membre, la modération, rien
  sous 🌍, la ligne 👥 d'Activité, une réponse, 🔕, effacer, quitter le groupe) ; `essai-groupes-jour-route.mjs` (un mot
  au salon du groupe arrive sous la vidéo ; pas une vidéo hors de sa télé) ; `navigateur/discussion-video.mjs` (l'onglet
  ouvert d'office, « 👥 Lu par … », écrire sans accord).

## A7, dans le code

- **🙈 Ne plus voir** : sous le mot (dit ou écrit) d'une personne qui n'est pas une proche, en 🌍. La même liste que
  dans les salons (`<habitant>/salons-caches.json`, `nePlusVoir`) : ses mots disparaissent chez moi dans toutes les
  discussions (🌍 et 👥), dans Activité, et mon téléphone ne sonne plus pour elle. Jamais entre proches. Route
  `discussion-video`, action `ne-plus-voir` { q, revoir? }.
- **🚩 Signaler au groupe** : comme en 🌍 — le mot ne passe plus chez moi, à trois membres chez personne
  (`groupes/videos-signales/<groupe>/<vidéo>/<id>/<q>.json`) ; l'administrateur le voit (motif `ecrit-groupe`).
- **🗑️ L'administrateur** (`/admin/humain/salons`) : un signalement de mot écrit (🌍 ou 👥) garde le chemin du mot ;
  « 🗑️ Effacer ce mot » l'efface pour tout le monde (action `effacer-ecrit`, seulement un chemin de mot écrit).
- **📼 La vidéo partie de YouTube** : YouTube rend alors une vignette grise de 120 × 90 ; l'écran le voit, retire
  « ▶ Revoir » et dit « Cette vidéo n’est plus sur YouTube. Ce qui s’en est dit reste ici. » La discussion reste.
- **Sur un iPhone** : l'essai `navigateur/discussion-video.mjs` passe tout sur un iPhone (390 × 844) : 👯, 🌍, écrire,
  suivre, Activité, 👥, 🙈, la vidéo partie ; rien ne déborde ; jamais le mot « exemple ».
- **Les essais** : `essai-discussion-video-route.mjs` (🙈 Inès, chez Léa et pas chez Sam, Activité, « revoir » ;
  🚩 au groupe) ; `navigateur/discussion-video.mjs` (le bouton, l'administrateur qui efface, la vidéo partie).
