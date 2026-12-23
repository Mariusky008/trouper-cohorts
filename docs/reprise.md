# Reprise — où on en est, et ce qu'il reste à faire (12 novembre 2026 : lots 0 à 2 « Univers » faits, la figurine validée ; la conversation (lot 3) et la création de l'univers (lot 4a) sont à l'adresse d'essai du propriétaire)

Pour la session qui reprend si celle-ci s'arrête. **Mettre ce fichier à jour à chaque étape terminée** (et le dire au
propriétaire). L'ancienne passation (`docs/passation.md`, 28 octobre) parle d'un autre chantier (la démo humaine).

## 0 quindecies. Le ménage du 26 novembre 2026 : la visite sous le logo, la page sous son prénom

- **La visite de Pablito sous le logo est partie** (PR #307) : la feuille « Je te fais visiter ? », ses six pages et
  leurs 19 enregistrements. Le logo ramène au fil de Découvrir ; la bienvenue de la première arrivée reste (`tuto.tsx`).
- **La page sous son prénom est refaite** (`app/collection/page-moi.tsx`, maquette validée :
  https://claude.ai/artifact/YZMMFvuTP8CYSzDhR9puCk) : sa figurine et « ✨ Ma figurine » en haut, puis ses réglages par
  thème (Ma figurine, Ce que j'aime, Qui me voit, Quand je ne suis pas là, Mon téléphone, Mes données). Partis : la carte
  de personnage (la page `/carte/<id>` reste pour les liens déjà envoyés), le « ! », le cadenas du haut (devenu une
  ligne), les raccourcis vers le studio des mèmes (leurs écrans restent).

## 0 quattuordecies. « Ma figurine », au centre de Ma maison (25 novembre 2026)

Après le fil de Découvrir (F1 à F4), le chantier « Ma figurine » : `docs/univers/ma-figurine.md` (les lots 0 à 5, et
« Elle change toute seule » juste après le lot 1). **Lot 0 (la maquette) validé ; lot 1 codé** (Ma maison épurée, le
bouton « ✨ Ma figurine », l'écran « Mon double du jour », la même tête et la même pancarte partout) : sa PR suit celle
de F4.

## 0 terdecies. La messagerie d'abord ; une seule session (18 novembre 2026)

**L'autre session (les messages et la bienvenue) s'est arrêtée après le lot S2** (le salon du duo : l'écran, les
bulles, le pouls, l'arrivée, la pièce du duo — `salon-du-duo.md`, 11.8 à 11.10) et le lot M3 (« Choisis ta pièce »).
**La session de l'univers reprend tout.** L'ordre, décidé par le propriétaire :

1. **finir la messagerie** (`salon-du-duo.md`, section 9) : S3 (les gestes et la vie), S6 (les objets et l'étagère),
   S4 (le talkie-walkie), S5 (les mèmes), S7 (la lumière et la météo), puis **S8, la bascule** (les essais sur vrais
   téléphones, l'avis du propriétaire, `SALON_DU_DUO` allumé, l'ancien écran `proches.tsx` retiré, et la notification
   qui dit tout ce qui attend : « un bisou, un mème, 2 messages… ») ; **S9 (le temps réel)** seulement si le
   propriétaire trouve le délai du pouls gênant ;
2. **puis « Ma maison »** (`ma-maison.md` : M2, M4, M5) — **M2, première partie, faite** (section 15 : la pièce montre
   ce qu'on a gardé — les photos aux cadres, la chanson sur la platine, la vidéo à la télé, le reste sur l'étagère — et
   « ✨ 2 choses gardées avec Sam » à l'arrivée) ; **M2, deuxième partie, faite** (section 16 : « ＋ Ajouter chez moi » —
   une photo, un film, une chanson, un livre… — et l'appui long « L'enlever de chez moi »), **M4 fait** (section 17 : 🚪 qui
   peut entrer, la maison en visite — tout pour les proches, ce qu'on a ajouté soi-même pour les autres —, frapper,
   « Les univers à visiter »), **M5 fait** (sections 18 et 19 : l'humeur du jour, « Pendant ton absence », la surprise
   emballée sur la table basse, les nouveautés du jour en visite, la question du jour dont on découvre la réponse après
   la sienne ; seul **le défi à deux attend le propriétaire**, 19.1) ; **le propriétaire teste maintenant tout** (le
   salon avec `/collection?salon=1` sur ses deux téléphones, et la maison) ;
3. **puis « Découvrir »** (`decouvrir.md`, re-imaginée le 17 novembre ; ses décisions reportées le 18) — **la maquette
   cliquable est faite** (19 novembre, `decouvrir.md` section 12 ; `docs/univers/maquettes/decouvrir.html`) : elle
   a été jouée et ajustée avec le propriétaire (`decouvrir.md`, section 13 : partager le moment, sans défi ni score ; le
   grand écran) ; **D0 fait** (section 14 : « Tes passions », la sélection YouTube de chaque nuit, l'administration) — il
   attend la clé YouTube (`YOUTUBE_API_KEY`, dans Vercel) ; **D1 fait** (section 15 : ma télé du jour à l'adresse
   d'essai `/univers/tele` — le grand écran, ma pièce et ma figurine, Suivante, Garder, Envoyer à un proche) ; **D1b
   fait** (section 16 : la télé dans l'onglet Découvrir ; l'ancienne page est partie — le fil des mèmes de la ville,
   « Mon vœu », « Mes vœux », les tâches du soir ; `#jour` ouvre « Créer » sur le thème du jour ; trois bulles du tuto
   à enregistrer par le propriétaire, `tuto-decouvrir-tele-1..3`) ; **D1c, D3 et D4 faits le 20 novembre** (section
   18 : l'accueil comme la maquette — la carte « Ma télé du jour », les salons ouverts par passion ; les salons ouverts
   avec leur modération, `/univers/salons?theme=…`, l'administration `/admin/humain/salons`, le frein
   `CLIKME_SALONS_OUVERTS=0`) ; **D2 et D5 faits le 20 novembre** (sections 19 et 20 : la séance chez moi —
   `/univers/salons?chez=moi`, trois proches invités, la télé menée par l'hôte ; l'étagère des salons, « Mes salons » en
   fanions dans ma maison, « 👯 Ajouter en proche », « 🏠 Voir sa maison ») ; **D2b, première partie, faite le 20 novembre**
   (section 21 : jamais seul devant une vidéo — « Réagis : 😂 ❤️ 😮 😱 😴 », les gestes sans viser, ce que l'appli comprend
   seule, notés à la seconde ; mes proches qui l'ont vue assis à côté de moi, qui réagissent à leur seconde ; « 🫶 En même
   temps que Sam ! ») ; **D2b, deuxième partie, faite le 20 novembre** (section 22 : écrire à la seconde, répondre à un
   proche au moment même, « 💬 Ce qui s'est dit », les notifications « ↩ Léa t'a répondu » et « 🎬 Léa a regardé « … » :
   revois-la avec ses réactions ») ; restent la suite de D2b (les vocaux à la seconde, « 📌 Garder ce moment », « 📷 Ta
   figurine fait ta tête », le clip « 🎬 Nos réactions »), D2c (les
   expressions du visage), les mèmes dans un salon ouvert, les vocaux et les mèmes dans la séance, D7 (les potins de ma
   ville) ; **la télé du jour refaite comme la maquette, avec 🎙️ les vocaux à la seconde** (20 novembre, section 25) ; et,
   décidés le 20 novembre (section 23), **D8 (📺 mes chaînes YouTube, 10 au plus) — fait le 20 novembre (section 24) —,
   puis D9 (✨ ma passion à moi, une par personne) — fait le 20 novembre (section 26) —, puis D6 (TikTok et Instagram par le partage, en
   portrait)**.

**Une seule image, celle de la messagerie (20 novembre 2026, au soir ; `ma-maison.md`, section 22)** : le panorama de Ma
maison (trois images qui se chevauchaient) n'est plus servi. Ma maison, la télé du jour, la séance chez moi et les salons
ouverts montrent l'image en hauteur de la messagerie (`pieces-duo/<pièce>/decor.png`, ses lumières, son relevé), centrée
comme la messagerie, sa figurine à la place de gauche du relevé. Les essais posent la pièce avec
`scripts/piece-en-hauteur.mjs`.

**Ma maison comme la maquette (21 novembre 2026 ; `ma-maison.md`, section 23)** : l'en-tête (médaillon, « Ma maison »,
pièce · moment, humeur, ⚙️), la pièce en carte (ce qui se touche entouré jusqu'au premier toucher), « Aujourd'hui, si
tu veux » et trois grands boutons (🛎️ Pendant ton absence, ＋ Ajouter chez moi, 👀 Comme la voient tes proches). En
visite : d'abord la porte et « ✊ Toc toc », puis « Nouveau aujourd'hui », 🎁 Une surprise et 💬 Votre salon (proches).
Pas encore : « 🎬 Film à deux » (le défi à deux attend le propriétaire).

**🎬 Regarder à deux (21 novembre 2026 ; `ma-maison.md`, section 24)** : le propriétaire a choisi B. En visite chez un
proche : une vidéo (ma télé du jour, ou un lien YouTube) à regarder avec lui ; ma séance est prête, il est invité, sa
maison le dit (« Pendant ton absence »). Vue ensemble (les deux dans la séance, vingt secondes) : un souvenir commun chez
les deux, « Gardé avec Sam · 🎬 Vu ensemble, le … ».

**👥 Inviter sans quitter sa télé, 👯 le carnet (21 novembre 2026 ; `ma-maison.md`, section 25)** : dans ma télé du
jour, « 👥 Inviter » ouvre une feuille sur place (mes proches à cocher, trois au plus ; WhatsApp ; ma télé) ; dans Ma
maison, « 👯 Mes proches » : le carnet (leur maison, notre conversation, « L'ajouter aussi », ajouter un proche par
WhatsApp ; « Comme la voient tes proches » dedans).

**⚡ La vitesse (21 novembre 2026, au soir)** : le propriétaire, « j'aimerais que ça soit quasi automatique quand j'arrive
sur l'application et quand je change de page, comme WhatsApp […] sur ClikMe ça prend 3 à 4 secondes ». Mesuré (le faux
Supabase sait attendre : `FAUX_LATENCE=60` ms par aller-retour, et compter : `/__compte`, `FAUX_JOURNAL=1`) : l'ouverture
faisait 152 allers-retours, en chaînes (une route attendait la précédente). Fait :
- **ce que chaque écran a montré la dernière fois revient tout de suite** (`app/collection/memoire-locale.ts`) — sa
  figurine, Découvrir (sa télé du jour, les salons, ses vidéos déjà vues, les maisons à visiter), Messages, Ma maison —
  puis le serveur le remplace ; gardé 20 heures (images signées, elles valent au moins 24 heures) ou trois jours (adresses
  stables), **rangé par compte** (une empreinte donnée par la page : un autre compte sur le même téléphone ne voit rien
  du premier) ; avant : 45 minutes, presque toujours périmé ;
- **les autres onglets se préparent en douce** une fois l'écran ouvert (`prechauffer`) : changer d'onglet est immédiat ;
- **« Ma télé du jour » ouvre la séance sans recharger l'appli** (préparée dès que Découvrir est là) ;
- côté serveur : l'adresse stable d'une image (`imageSalon`) lit la version de sa source et son index en même temps, et la
  figurine de la maison lit sa fiche et sa note en même temps — sur chaque écran.
Mesures (60 ms par aller-retour, en local) : première ouverture 1 056 → 846 ms ; réouverture 328 ms (la mémoire) ; Ma
maison 287 ms, Messages 77 ms, retour à Découvrir 62 ms ; la séance d'un toucher 1 299 → 826 ms. **À faire ensuite** :
raccourcir les chaînes des routes les plus longues (Messages : 37 allers-retours en 13 étapes ; les salons : 51 ; la
séance : une dizaine d'étapes).

**⚡ Le serveur à côté de la base (27 novembre 2026)** : le propriétaire, « quand je clique sur « Ta place » […] ça prend
une éternité ». La base Supabase est en Irlande (`eu-west-1`, voir `supabase/.temp/pooler-url`) ; sans réglage, Vercel
fait tourner les pages à Washington (`iad1`) : chaque aller-retour vers la base traversait l'Atlantique (≈ 75 ms), et
entrer dans un salon en enchaîne des dizaines. `vercel.json` fixe maintenant `"regions": ["dub1"]` (Dublin, à côté de
la base, et plus près des téléphones français). **Ne pas l'enlever.**

**🟢 Les salons par passion, version B (21 novembre 2026, au soir ; `decouvrir.md`, section 32)** : la maquette B choisie
par le propriétaire — sur l'accueil de Découvrir, « En direct maintenant » (la vitrine : le salon le plus vivant, sa télé,
les figurines de ceux qui y sont, « Entrer »), puis « Tes passions » et « À découvrir » en rangées qui défilent, une
couleur et un grand émoji par passion.

**🎞️👥 La séance entre amis (21 novembre 2026, au soir ; `decouvrir.md`, section 33)** : l'invitation garde sa vidéo
(l'invité la regarde à son rythme ; ensemble tant que l'hôte est dessus ; sinon la figurine de l'hôte la rejoue en
souvenir) ; l'invité invite un de ses proches à une place libre (proche de lui seulement) ; la fiche entière pour tous.
**📷⏱💬🎙️ « Tout pour tous » (section 34)** : dans la séance, pour l'hôte et l'invité, la carte de la caméra de la
maquette (« 📷 » en haut, la pastille), la tête copiée en direct entre ceux qui regardent ensemble, la ligne du temps,
« 💬 Ce qui s'est dit » (toucher une ligne revoit le moment) et la voix à la seconde.

**🛠️ Les retours du 21 novembre 2026 (au soir)** : plus de rectangles blancs dans Ma maison (`ma-maison.md`, section 23) ;
la vidéo de la télé ne passe plus sur la tête des figurines (`salon-du-duo.md`, 11.26) ; l'invitation WhatsApp a son
propre aperçu, et ses émojis arrivent intacts (`decouvrir.md`, section 30). À suivre, dans l'ordre : la maquette des
miniatures des salons, la vitesse de l'appli, la séance entre amis (l'invitation garde sa vidéo, l'invité invite, tout
pour tous).

**📷 V2 : ma figurine fait ma tête (21 novembre 2026 ; `decouvrir.md`, section 28.7)** : dans ma télé du jour, « 📷 Ma
figurine fait ma tête » (proposé une fois, rangé sur le téléphone) ; ma figurine vivante fait mon expression ; mes
expressions notées à la seconde (source « visage ») et rejouées par ma figurine chez mes proches. Reste V3 (en direct).

**📷 V1 : les expressions pour tous (21 novembre 2026 ; `decouvrir.md`, section 28.6)** : chaque figurine du nouveau
style reçoit ses cinq expressions (la tête seulement) et son corps sans sa tête — après « C'est moi ! », à l'ouverture de
l'appli s'il en manque, la nuit (huit au plus) ; refaites avec une nouvelle image. Rien ne change encore à l'écran (pour
V2 et V3). Le propriétaire les voit sur `/admin/humain/visage` (« Les expressions des habitants »).

**🎭 Les salons comme l'essai, ⭐ ma télé du jour en salon (21 novembre 2026 ; `decouvrir.md`, sections 29 et 30)** :
le gradin partout (le décor validé, sinon le fond sombre), la vidéo qui part seule en silence (« 🔊 Touche pour le
son »), plus de « Allumer » ; « Ma télé du jour » ouvre ma séance à quatre places — mes amis qui l'ont vue y rejouent
leurs réactions, une place libre « ＋ » ouvre mes proches ou un lien WhatsApp qui la réserve (et rend proches).

**📼 Revoir (21 novembre 2026 ; `decouvrir.md`, section 31)** : l'historique de mes vidéos vues — une rangée sur
l'accueil de Découvrir, une puce et une feuille dans Ma maison ; « 💬 Sam a réagi » quand un proche a réagi depuis (aussi
dans « Pendant ton absence ») ; un toucher la rouvre dans ma séance, où leurs réactions repassent à leur seconde.

**🎭 Les gradins des salons ouverts (20 novembre 2026, au soir ; `decouvrir.md`, section 27)** : un décor par lieu (onze
lieux pour les douze passions), huit emplacements sur deux marches, fabriqués et validés par le propriétaire sur
`/admin/humain/salons` ; seul un gradin validé va dans les salons (sinon, la pièce). **À faire par le propriétaire, en
ligne** : « Tout fabriquer », regarder chaque décor, valider.

**📷 Ta figurine, c'est ton visage (20 novembre 2026, au soir ; `decouvrir.md`, section 28)** : le « détail » que
cherchait le propriétaire — la caméra lit le visage sur le téléphone, la figurine fait sa tête à la seconde, en direct
et en différé, sur toutes les vidéos. Les cinq expressions (la tête seulement) se font dès « C'est moi ! », avec un
rattrapage. **Le lot V0 est fait** (section 28.5) : l'atelier `/admin/humain/visage` (jusqu'à six personnes, leur
figurine, leurs cinq expressions) et le salon d'essai `/univers/visage` (la vidéo, les amis qui réagissent, sa figurine
qui fait sa tête, « Revoir avec mes réactions »). **À faire par le propriétaire, en ligne** : ajouter ses amis (avec leur
accord) et lui-même, « Tout fabriquer », ouvrir le salon d'essai sur son téléphone. **Ensuite**, selon son avis : V1 à
V4. Accepté aussi : 🎁 la vidéo offerte (une par jour et par proche).

**Allumés le 19 novembre 2026** : « Ma maison » (`MA_MAISON_CATALOGUE` : après la figurine, « Choisis ta pièce » dans
l'onglet, plus de conversation avec Pablito pour fabriquer un univers) et le salon du duo (`SALON_DU_DUO` : les
conversations s'ouvrent dans le salon). Freins sans déployer : `CLIKME_MA_MAISON=0`, `CLIKME_SALON_DU_DUO=0`
(`interrupteurs-serveur.ts` ; `ma-maison.md` section 20, `salon-du-duo.md` 11.24). La CI tourne freinée. À enregistrer
par le propriétaire : `tuto-univers-6b` (la dernière bulle de la bienvenue, « …puis tu choisis ta pièce… »).

**À savoir (19 novembre 2026)** : (le soir même, le propriétaire a pris le plan Pro : Supabase répond de nouveau.) Le
projet Supabase de production était **bridé** — plan gratuit, 39 Go de données
sortantes pour 5 Go permis (cycle du 8 novembre au 8 décembre) : il répond 402 à tout, d'où les « Ton compte n'a pas pu
être créé » de la création de la figurine. Le propriétaire décide (plan payant, ou attendre le 8 décembre). La
consommation est montée d'un coup le 12 novembre (4 à 9 Go par jour), avec les lots « Univers ». Ce qui a été réduit le
même jour :
- **les adresses signées sont stables** (`signer`, `ma-figurine-serveur.ts`) : une adresse neuve à chaque demande faisait
  retélécharger chaque image (la liste « Chez moi », relue toutes les 45 s, retéléchargeait la figurine de chaque
  proche). Le serveur garde l'adresse de chaque fichier (24 h, resservie tant qu'il en reste la moitié) et l'oublie
  quand le fichier est redéposé (`deposer`) ;
- **les relectures régulières ne listent que les 100 derniers messages** d'un fil (`nomsRecents`, `talkie-serveur.ts`),
  au lieu de mille noms : la liste « Chez moi » (45 s), « là maintenant » (60 s), la poussière de l'étagère.

À regarder ensuite si la consommation reste haute : les vidéos des univers vivants (plusieurs Mo, relues à chaque
ouverture par Safari), et les figurines en PNG pleine taille dans les petites vignettes. Le faux Supabase signe
désormais ses adresses sans mémoire, comme le vrai (le serveur de l'appli les garde d'un essai à l'autre).

Le même jour, la création de la figurine demande **« Ton prénom »** quand il n'est pas connu (`feuille-de-route.md`,
section 5).

**Où on en est (18 novembre 2026)** : **S3, première partie, faite** (`salon-du-duo.md`, 11.11) — la barre des gestes
(💌 / 🛋️), neuf gestes mis en scène, les huit panneaux brandis, les six réactions avec le corps, la table (quatre
objets, gardés par le serveur), les gestes en direct avec le pouls et rejoués à l'arrivée, 💬 qui les montre. **Ensuite :
S3, deuxième partie** (la vie propre des figurines, le chat — faite aussi, 11.12), puis S6 (première partie faite :
📌 Garder et l'étagère dans la pièce, 11.13 ; ＋ Envoyer une photo, une vidéo, un lien, 11.14 ; la télé dans la pièce et
« 📺 La mettre à la télé ? », 11.15 ; les cadres, 🖼️ Accrocher, 📺 Un clip, 📸 Photo à deux et les films, 11.16 ; reste
les réactions de la télé ; les PDF, 11.17, décidés par le propriétaire : sans contrôle, entre proches, en téléchargement),
**S4 fait** (le talkie-walkie, 11.18 : 🎙️ gardé appuyé, les niveaux, le talkie dans la tête, sur la table, « en direct »
= le vocal joue tout de suite chez l'autre, la transcription après coup), **S5, première partie, faite** (les mèmes
joués dans le salon, 11.19 : l'onglet 🎭, le projecteur, la bulle de BD, « ✍️ Le mien », en direct et à l'arrivée,
« ▶ Revoir », 😂 ❤️ 🔥), **S5, deuxième partie, faite** (11.20 : 🎙️ Ma voix, « Je le range ? » et « Nos fous rires »,
la vidéo 📤 pour WhatsApp dans le décor du salon), **S7 fait** (11.21 : la nuit éclairée par les lampes et la télé, le ciel
étoilé, la météo dans les carreaux — Open-Meteo par ville, une fois par heure —, la puce « Pluie fine · 9° »), **S8, la
notification de ce qui attend, faite** (11.22 : « 😘 Léa t'a laissé un bisou, un mème, 2 messages et un vocal » ; un
geste du salon prévient aussi), **l'interrupteur `SALON_DU_DUO` fait, éteint** (11.23 : allumé, toutes les portes de
l'appli ouvrent le salon ; en attendant, **`/collection?salon=1`** l'essaie sur un téléphone, `?salon=0` revient),
**ensuite** : le propriétaire le joue sur ses vrais téléphones, son avis, la vitesse réelle, puis `SALON_DU_DUO = true`,
puis l'ancien écran retiré de `proches.tsx`.

## 0 duodecies. Un catalogue de pièces, les figurines posées, « Ma maison » (16 novembre 2026, au soir)

**À lire : `docs/univers/ma-maison.md`, puis la section 12 de `docs/univers/salon-du-duo.md`.** Après les maquettes
« Ma maison » (la chambre de Camille, 15 ans ; la maison d'un adulte avec sa vraie figurine), le propriétaire a
simplifié les univers :

- **un catalogue de neuf pièces, le même pour tous** (les huit du salon du duo, et la chambre musicale de Camille) :
  on choisit la sienne à l'inscription, l'âge donne l'ordre ; **plus de conversation avec Pablito pour fabriquer un
  univers**, plus de décor généré pour chacun (le code reste, éteint) ;
- **une seule pièce par personne**, en largeur, qu'on parcourt au doigt, la figurine au centre ; **la même pièce, en
  hauteur, sert au salon du duo**, dont **les images sont refaites** aux proportions et avec les éléments de la maquette
  du salon ;
- **les figurines sont posées** (plus de découpe de l'image du duo ; le contrat `salon.ts` ne change pas) ;
- **la maison se remplit toute seule** avec ce qu'on garde dans ses conversations (📌 Garder…), et à la main
  (« ＋ Ajouter chez moi ») ;
- **rien ne part dans « Découvrir » sans un geste.**

**Qui fait quoi** : la session des messages et de la bienvenue — **S1 change** (les calques de chaque figurine, et leur
pose), et l'inscription « Choisis ta pièce » (**M3**) ; la session de l'univers — les images du catalogue (**M0**), puis
« Ma maison » (**M1, M2, M4, M5**).

**M0 est codé** (`ma-maison.md`, 2.4) : la page `/admin/humain/univers-essais` fabrique les neuf pièces, en hauteur
(les éléments de la maquette, `fabrique.json` version 3 ; les anciennes sont signalées) et en largeur (un panorama de
3584 × 1024 dans `pieces-duo/<pièce>/large/`), en trois lumières ; la chambre musicale d'après l'image que le
propriétaire y dépose. **Reste au propriétaire** : lancer la fabrication (environ 2 € la pièce), juger, tracer les zones
à la main.

**M1 est codé** (`ma-maison.md`, section 13) : l'écran « Ma maison » (`app/collection/maison-catalogue.tsx`), à
l'adresse d'essai `/univers/maison` ; la route `/api/direct/ma-piece` (⚠️ `/api/direct/ma-maison` est une autre route,
plus ancienne : la mémoire de la maison et le dressing) ; derrière `MA_MAISON_CATALOGUE` (éteint). **Ensuite** : M2, la
maison qui se remplit (📌 Garder → chez moi ; ＋ Ajouter chez moi).

## 0. Le chantier qui s'ouvre : « Univers » (11 novembre 2026)

Le propriétaire a donné une nouvelle ambition à ClikMe : **chacun a sa figurine et son univers personnel, et les
autres peuvent y entrer**. Ses deux textes sont dans `docs/univers/vision.md`. Le plan est dans
`docs/univers/feuille-de-route.md` : **le lire en entier avant de toucher au code**.

- **Où on en est** : la feuille de route est écrite. Le propriétaire a dit « oui pour tout, on commence le lot R
  maintenant » : **le lot R1 (l'humeur du jour, et le mot des figurines sur cette humeur) est construit**, sur l'appli
  d'aujourd'hui (`docs/figurines.md`, 9.0 quinvicies ☀️), **puis le lot R2 (le mot de la fin)** (9.0 sexvicies 🌙).
  **Le lot 0 (les essais de style) a commencé** : le propriétaire a donné quatre selfies de volontaires d'accord et du
  crédit OpenAI. L'étape 1 est construite : la page `/admin/humain/univers-essais` (la figurine du nouveau style en
  trois variantes, sa constance, les avis ; voir la feuille de route, lot 0). Les selfies ne sont pas dans le dépôt :
  il les dépose lui-même sur la page. **L'étape 2 aussi** : les univers (trois fiches, trois directions, la variété,
  la retouche), la scène composée (une ou deux figurines posées dans le décor, le mouvement), la vedette générée, et
  une note pour la vraie 3D.
- **Ce qui est décidé** (le détail : section 2 de la feuille de route) :
  - plus de ressort ni de socle : la figurine est assise dans un fauteuil, dans le style de sa photo de référence
    (`docs/univers/references/`) ; les anciennes consignes restent dans le code, éteintes ;
  - l'ordre de l'inscription : la figurine, la conversation, l'univers, puis le premier message ;
  - la conversation est libre, **à l'écrit, et on peut dicter** : pas de voix de synthèse ;
  - la solution mixte (on compose les scènes à partir d'images de référence, on génère rarement), et un essai de vraie
    3D en parallèle ;
  - la première fonction : le proche qui entre dans mon univers ;
  - l'appli d'aujourd'hui est gardée et rhabillée.
- **Une précision du propriétaire, le même jour : le rituel du jour** (le lot R de la feuille de route) : l'humeur du
  jour choisie parmi ses visages, ce que les figurines de ses proches en disent (écrit par l'IA, signalé comme tel), et
  le mot de la fin que deux figurines se laissent après une journée de conversation. **Accepté** (« oui pour tout »),
  avec nos propositions : le mot de la fin s'écrit la nuit et se découvre le matin ; trois figurines au plus
  réagissent ; celui dont la figurine parle voit tout, efface, et peut la faire taire ; toujours « écrit par la
  figurine de … · IA ».
  - **R1, construit** : `app/collection/rituel.tsx`, `lib/direct/rituel.ts`, `rituel-serveur.ts`,
    `app/api/direct/rituel`, l'essai `scripts/navigateur/rituel.mjs`. Les autres essais navigateur passent la feuille
    du matin d'office (`lancer()` dans `scripts/navigateur/commun.mjs`).
  - **R2, construit** : le mot de la fin. Le matin (à la première ouverture, ou par l'envoi de 8 h 40,
    `/api/cron/rituel-matin` et `rituel-matin-ete`, dans `vercel.json`), pour chaque paire de proches qui se sont
    parlé hier : une réplique par figurine, tirée de leurs messages d'hier, et rien quand le sujet est sensible.
    « 🌙 Cette nuit, vos figurines se sont parlé » : fermé, puis leurs deux répliques, « Lui répondre », « Effacer ».
  - **À regarder avec le propriétaire** : les vrais mots écrits par le modèle (le ton, la longueur), sur ses propres
    proches ; l'heure de l'envoi du matin (8 h 40) ; et si l'envoi doit passer en plusieurs fois quand il y aura
    beaucoup d'abonnés (aujourd'hui : 50 secondes, puis il s'arrête).
- **Le premier verdict** (feuille de route, lot 0) : la figurine recopiait la photo (il veut la tête re-sculptée,
  en caricature de collection) ; les univers doivent ressembler à un film d'animation riche et magique ; la scène de
  deux figurines doit être mise en scène par le moteur, pas composée dans le téléphone. **La deuxième série est sur la
  page.** À chaque série qui change les boutons, augmenter `VERSION_PAGE_ESSAIS` (`lib/direct/univers-essais.ts`) :
  une page restée ouverte d'avant affiche alors « Recharger la page » au lieu d'envoyer des choix disparus (le 12
  novembre, « Diorama miniature » refusé sur l'iPhone du propriétaire).
- **Le verdict (12 novembre 2026) : le lot 0 est fermé** (le tableau : feuille de route, lot 0). La figurine :
  « Sculptée, détourée » (la tête re-sculptée, réglage fidèle) ; la constance : validée ; les univers : « Film,
  chaleureux » ; la scène générée par le moteur : validée ; la vraie 3D : reportée.
- **Le lot 1 (le socle) est construit** (12 novembre 2026 ; le propriétaire : « oui, lot 1 puis lot 2 », et le
  fauteuil « de départ, puis aux couleurs de son univers ») : `perso.ts`, `monde.ts`, `scene.ts` (les formats),
  `fiches-serveur.ts` (rangement `<habitant>/perso/` et `<habitant>/monde/`, versions, retour, validation ; la
  version 0 se lit dans `clik_ma_figurine`), `signature-serveur.ts` ; la fabrication d'aujourd'hui garde ses traits
  et la signature de ses images ; `GET /api/direct/perso`, `/api/admin/direct/fiches`. Détail : `docs/figurines.md`,
  9.0 duodetricies.
- **Le lot 2 (la nouvelle figurine) est construit à l'adresse d'essai** `/univers/figurine`, réservée au propriétaire
  (une session d'administrateur) : selfie, atelier, découverte dans son fauteuil, retouches avec ses mots, « C'est
  moi ! » (sa fiche, puis bouche ouverte et debout). Les consignes validées vivent dans `perso-consignes.ts` ;
  l'appel au moteur dans `moteur-images-serveur.ts`. Détail : `docs/figurines.md`, 9.0 undetricies.
- **Son verdict sur la figurine (12 novembre)** : « c'est bon, la figurine est ok ».
- **Le lot 3 (la conversation avec Pablito) est construit à l'adresse d'essai** `/univers/conversation` : la
  transition, la conversation écrite (et la dictée), l'esquisse, les trois colonnes, la proposition, les corrections,
  « C'est mon univers ! » (la fiche de son univers), les garde-fous (le sujet sensible non gardé, le message d'aide et
  les numéros). Ses trois décisions déléguées : feuille de route, lot 3. Détail : `docs/figurines.md`, 9.0 tricies.
- **Le lot 4a (la création de son univers) est construit à l'adresse d'essai** `/univers/monde` : le décor d'après sa
  fiche, les places, l'image vedette, la découverte (la brume, sa figurine chez elle), les clés, les retouches,
  revenir en arrière. Détail : `docs/figurines.md`, 9.0 untricies.
- **Le lot 4b est construit à l'adresse d'essai** : son fauteuil aux couleurs de son univers (pendant la création),
  et **« Mon univers », l'accueil, à `/univers`** (le menu de demain ; sinon l'étape où il en est : c'est l'adresse
  unique du parcours). Détail : `docs/figurines.md`, 9.0 duotricies 🪑.
- **Le lot 5a (le proche qui entre chez moi) est construit** : la conversation du talkie-walkie se joue dans mon
  univers quand il est créé (la règle « chez qui ? » tranchée : chacun chez soi). Détail : `docs/figurines.md`, 9.0
  tretricies 🚪. **5b et 5c aussi** : la vidéo WhatsApp se passe chez moi, le lien d'invitation ouvre mon univers et
  l'invité y répond (9.0 quattuortricies 🎬🔗). Le lot 5 est construit.
- **Sa figurine à l'échelle de la pièce** (relevée sur l'image vedette) et **ses visages du nouveau style** (faits sur
  sa figurine assise, à la demande) : `docs/figurines.md`, 9.0 duotricies 🪑 et 9.0 quinquatricies 🎭.
- **Le lot 6 (les visites et les souvenirs) est construit** : `docs/figurines.md`, 9.0 sexatricies 🚪.
- **Le lot 7, première partie** : les mèmes dans l'univers, « Découvrir » montre les univers à visiter (9.0
  septatricies 🎬🏡). **La saison** : son décor du mois et sa tenue du mois (« les deux », 9.0 quadragies 🍂).
  **La bascule « Univers pour tous »** (le feu vert du 12 novembre) : construite derrière un seul interrupteur
  (`UNIVERS_POUR_TOUS`, 9.0 unquadragies 🔀), **allumé le 13 novembre** — les portes, le pont vers l'appli, le menu de
  demain, les figurines refaites, Pablito au nouveau style (à adopter depuis `/admin/humain/univers-essais`). Le frein :
  `CLIKME_UNIVERS_POUR_TOUS=0` chez l'hébergeur. Les essais d'avant tournent freinés ; ceux de la bascule, allumés.
  **Remettre l'appli à zéro** (les comptes de l'appli étaient fictifs) : `/admin/humain/remise-a-zero` (9.0
  duoquadragies 🧹) — les commerçants restent intacts.
  **« Chez moi »** (le 13 novembre, ses retours sur « Mon univers » et « Proches ») : une seule page, mon univers en
  haut, mes conversations comme WhatsApp, le reste derrière « ＋ » ; menu à quatre (9.0 tresquadragies 🏡).
  **Les visites refaites** (le 13 novembre, « une vraie expérience de découverte ») : en visite, les figurines à
  l'échelle, « 🚪 Toc toc » et « 🎁 Offrir » tout de suite ; chez moi, le paquet et la porte à ouvrir, en arrivant
  (9.0 quaterquadragies 🎁🚪).
  **La nouvelle interface** (la maquette validée le 13 novembre : « Chez moi » au centre, une nouvelle façon de se parler) :
  lot 1 fait — le menu à trois, « ＋ Nouveau », « Moi » reprend « Créer » (9.0 quinquadragies 📐) ; lot 2 fait — Chez moi
  rangé par personne, les demandes des inconnus (9.0 sexquadragies 👋) ; lot 3 fait — la conversation range visites et
  cadeaux, 🎭 et 🎁 à côté de « Lui répondre » (9.0 septquadragies 💬) ; lot 4 fait — le mème envoyé à un proche, dans
  la conversation (9.0 octoquadragies 🎭). La nouvelle interface est complète ; la suite : ses retours sur son iPhone.
- **La suite** : son avis sur le parcours complet (figurine, conversation, univers, accueil) ; puis le feu vert pour
  tout le monde (les figurines
  d'aujourd'hui refaites, Pablito au nouveau style, les visages du nouveau style) ; puis le lot 5 (le proche qui entre). Les sessions de travail n'ont pas de clé de moteur d'image (l'accès à OpenAI y est bloqué) : les essais
  tournent dans l'appli en ligne, il les regarde sur son iPhone.
- **Un piège de vocabulaire** : dans le code d'aujourd'hui, « univers » désigne le métier ou la passion qui habille la
  figurine (`<habitant>/univers.json`, `universValide`). Le nouvel univers se range dans `<habitant>/monde/`.

## 0 ter. Le rituel du jour, la suite : R3 et R4 (12 novembre 2026)

Deux lots validés par le propriétaire (feuille de route « Univers », lot R, points 4 et 5) :

- **R3, ma figurine me répond** : son humeur du matin choisie, SA figurine lui dit une phrase (écrite d'avance,
  validée) et un geste utile la suit ; la veille, le 3114 au troisième jour difficile, « Ta semaine en visages » le
  dimanche. **Fusionné** (#141 ; `docs/figurines.md`, 9.0 octatricies ☀️).
- **R4, la conversation vivante** : les figurines vivantes (silences, « il prépare un message », réactions avec le
  corps), les panneaux, et l'aparté des deux figurines (IA, visible des deux, sans demande d'accord). **Fusionné**
  (#143 ; `docs/figurines.md`, 9.0 novatricies 🎭).

## 0 quinquies. Les tutos : la bienvenue refaite pour l'univers (13 novembre 2026)

Le propriétaire : « le concept a beaucoup évolué » (ClikMe, c'est un peu comme WhatsApp, mais ça crée des univers
communs entre les gens qui se parlent). **La bienvenue est refaite** (`docs/figurines.md`, 9.0 duoquinquagies 👋) : une
conversation avec Pablito, et un univers dessiné qui grandit au-dessus ; ses six bulles validées et enregistrées.

- **Pour la session de « l'univers qui grandit »** : la scène de la bienvenue est dessinée en attendant vos pièces. Le
  propriétaire veut y voir son univers de départ (une pièce comme son univers d'automne), puis la maison qui s'agrandit
  dans tous les sens, avec de nouvelles pièces dans le même style (le bureau avec les photos, les vinyles avec la
  chanson préférée, la télé avec le film préféré) ; et, pour l'univers partagé, l'univers de départ et les étagères qui
  se remplissent. Ses mots exacts : 9.0 duoquinquagies. Quand les pièces existeront, elles remplaceront la scène
  (`Scene`, dans `app/collection/bienvenue.tsx`).
- **🏠 Le salon en panorama** (14 novembre) : le propriétaire veut parcourir sa maison à hauteur d'yeux, pièce par pièce
  (des panoramas qu'on fait glisser, des portes qu'on touche, les objets à leur place, un « i » discret) — la maquette
  « Chez toi en panorama », puis l'essai d'une vraie pièce dans le style de son univers, à `/admin/humain/univers-essais`
  (`docs/figurines.md`, 9.0 tresquinquagies). À reprendre avec « l'univers qui grandit ».
- **La suite** : un tuto par fonctionnalité (« ensuite, on fera des tutos pour chaque feature ») ; aujourd'hui, le logo
  ouvre encore la visite d'avant (`tuto.tsx` : Créer, Découvrir, Autour, Mes mèmes, Proches, Moi), qui ne suit plus le
  menu à trois.
- **👋 « Entre chez Pablito »** (15 novembre) : la bienvenue refaite DANS l'univers du propriétaire (son univers devient
  celui de Pablito, adopté depuis l'admin) ; le nouveau venu est son invité et vit chaque chose d'un toucher (ses clés,
  « Je le range ? » et le rappel, un souvenir, « Qui peut entrer »). Son adresse directe : `/bienvenue`. Derrière
  l'interrupteur `BIENVENUE_CHEZ_PABLITO`, **éteint** jusqu'à ce que le propriétaire l'ait regardée. Le détail :
  `docs/figurines.md`, 9.0 tresseptuagies. **Son chat, Moustache** (les boucles validées de l'essai C0) y vit : il dort,
  se réveille, dresse l'oreille, saute de joie, renifle le souvenir, et vient ronronner sur les genoux de Pablito quand
  rien ne se passe (9.0 quattuorseptuagies).

## 0 sexies. « Ma maison », vivante (14 novembre 2026)

Le propriétaire, sur la maquette des pièces en panorama : c'est « une jolie photo sans âme » — il faut que ça vive, que
l'œil soit attiré par ce qui bouge ; sur le téléphone on ne voit qu'une tranche de la pièce ; l'univers est difficile
d'accès ; les ados voudront des univers funky (New York, néons), pas la mer ou la montagne. Ses choix :

- **La vue** : les deux — la **maison de poupée** (toute la maison en coupe, vivante, sa figurine qui va d'une pièce à
  l'autre) pour l'ensemble, le **panorama** en entrant dans une pièce (regarder en tournant le téléphone, dézoomer, et
  tout bouge). Maquette : `Chez toi en panorama` (artefact), version « Maison de poupée vivante ».
- **L'accès** : un 4ᵉ onglet « Ma maison » — **fait** (9.0 quinquinquagies 🏠), avec « 🏠 Chez Léa » dans la conversation.
- **Les ambiances** : Pablito en propose une d'après l'âge et la conversation (cosy, urbaine New York, néon et gaming,
  pastel), trois vignettes pour changer — **l'essai est fait** (9.0 septquinquagies 🎨, « Les ambiances de ton
  univers » dans la page d'essais) : son monde réinterprété dans chaque ambiance, celle de Pablito en grand. **Et elles
  sont branchées dans la création** (9.0 octoquinquagies) : Pablito en propose une avec sa proposition, on en choisit
  une autre d'un toucher, la fiche garde `decor_ambiance`, le décor est peint dedans ; dans `/univers/monde`, on change
  d'ambiance (une retouche). Le frein : `CLIKME_AMBIANCES=0`.
- **Puis, sur la maquette « Maison de poupée vivante »** : « je n'aime vraiment pas du tout », et le panorama en
  entrant dans une pièce non plus (on n'en voit toujours qu'une tranche). Ce qu'il veut : **chaque pièce ENTIÈRE à
  l'écran**, comme l'image de son univers, mais **dézoomée** (plus de choses visibles) ; **deux ou trois gros objets
  animés** par pièce (la télé, une valise…), **le reste sur des étagères** ; et une animation « bien plus wow et
  immersive » — **plus d'étoiles** (« très années 2000 »). La maison de poupée et les panoramas sont donc abandonnés.
  **L'essai** (9.0 sexquinquagies 🎬, `/admin/humain/univers-essais`, « Une pièce entière, vivante ») : la pièce entière
  en hauteur, vue de loin, ses trois vedettes et ses étagères ; les vedettes repérées par un modèle qui voit les
  images ; puis sa **photo vivante** — huit secondes de vidéo faites par le moteur vidéo d'OpenAI d'après l'image (la
  caméra immobile, seules les vedettes vivent), jouées en boucle ; on y entre en plein écran, on touche une vedette, on
  s'en approche ; la télé passe un lien YouTube. **À juger par le propriétaire sur son téléphone.** Et dans l'onglet
  « Ma maison » (9.0 novoquinquagies) : quand on a des pièces, son univers puis ses pièces défilent, on glisse, on entre
  en plein écran. **À décider par le propriétaire** : qui reçoit des pièces, et quand (coût : environ 0,45 $ la
  pièce — 0,25 $ d'image, 0,40 $ de vidéo chez Google, Gemini Omni Flash, quatre secondes ; Sora d'OpenAI a fermé, et
  Veo dans l'API Gemini aussi, le 22 octobre 2026).
  **Son univers, vivant** (9.0 tresexagies 🌟) : son décor du moment en photo vivante (Gemini Omni, environ 0,40 $), posée par-dessus
  dans « Ma maison » et chez ses visiteurs ; d'abord par l'essai de l'administrateur — à décider : la faire pour chacun.
- **Une autre session** construit l'étagère E5 (`docs/univers/etagere-accord.md`) puis les messages écrits
  (`docs/univers/messages-ecrits.md`) : la barre du bas et le fil de `proches.tsx`, les fichiers de l'étagère sont à
  elle ; l'en-tête de la conversation, le menu et « Ma maison » sont à celle-ci.

## ⚠️ Qui touche à quoi (15 novembre 2026)

**Le propriétaire a confié à la session de l'univers les points 4, 6 et 7 de la conversation** (« fais les chantiers
4, 6 et 7 ») : la scène de la conversation, le fil (`proches.tsx`) et l'étagère dans la scène (`etagere.tsx` :
`MurEtagere`, `PastilleEtagere`), et le moment du duo (`moment-du-duo.tsx`). **L'autre session n'y touche pas sans le
dire au propriétaire d'abord** : une seule session à la fois sur ces fichiers.

## 0 nonies. La pièce du duo : la décision, et l'essai des cinq pièces (15 novembre 2026)

**À lire d'abord : `docs/univers/piece-du-duo.md`.** Le propriétaire, après la bienvenue « Entre chez Pablito » : « on
termine la bienvenue et on n'a pas compris grand-chose, c'est très brouillon » ; une analyse de fond, sans coder, puis
sa décision : chaque conversation se passe dans **une pièce choisie à deux, selon l'humeur** (salon, cuisine, terrasse,
chambre vue mer, café), faite une fois pour tous, avec **les mêmes emplacements** (télé, platine, cadres, étagère,
fenêtre, deux places, coin du chat). **Fait** : l'essai des cinq pièces (en tête de `/admin/humain/univers-essais`,
« 🛋️ La pièce du duo ») : chaque pièce dessinée sans personne, puis ses emplacements relevés par un modèle qui voit et
dessinés par-dessus. Le propriétaire les a faites le 15 novembre (le salon : très réussi, 7 emplacements sur 7, la
télé relevée un peu à côté). **Puis l'essai de l'effet « collage »**, juste en dessous : deux figurines dans une pièce,
posées par l'écran contre générées avec la pièce. **Son verdict : la générée** (« très bien ») — une image du duo par
pièce et par lumière, peinte avec un masque et recollée sur la pièce (`piece-du-duo.md`, section 10). **Puis la
maquette** : `/admin/humain/piece-du-duo` (section 12) — l'arrivée, le glissé vers les places, le zoom sur les objets,
l'invitation à changer de pièce. Ses essais : têtes coupées et pieds dans le sol, puis la pièce refaite en gros plan, puis les
meubles changés — l'image du duo se fait maintenant d'après un collage (les figurines posées à leurs places, tracées à
la main comme la figurine entière, de la tête aux pieds), et le moteur ne peint que leur silhouette ; leurs places
s'ajustent du doigt sur les posées (« ✋ Ajuster leurs places », dans « 🧩 L'effet collage »), et les poses sont
tournées de trois quarts l'une vers l'autre ; plus de figurines en changeant de pièce (elles se faisaient : les images se font
maintenant d'avance, une à la fois), « L'heure » éteinte (les lumières se font depuis la maquette), « 👆 Les objets » qui
n'allumait que la télé (la cuisine n'a pas d'autres zones posées : la maquette le dit) — section 10 et 12. La télé de
la maquette prend ses quatre coins (`coins={emplacements.teleCoins}`, la #194). **À faire** : l'avis du propriétaire sur la maquette ; puis les objets branchés (la
session de l'univers) et la vraie conversation dessus ; **puis seulement** refaire la bienvenue (« elle ne va pas du tout » : l'interrupteur `BIENVENUE_CHEZ_PABLITO` reste éteint).

## 0 undecies. Le salon du duo : le cahier des charges commun (16 novembre 2026)

**À lire avant de toucher à la conversation : `docs/univers/salon-du-duo.md`.** La maquette « messagerie visuelle »
(une page privée du propriétaire) est validée : « c'est super tout ça, maintenant il va falloir le faire exactement pareil
sur l'appli », rapide et sans à-coups. Le cahier dit ce qu'on voit (l'écran, l'arrivée, les bulles, les gestes, le
talkie-walkie, les mèmes joués dans la pièce, la télé, les cadres, l'étagère et son 📌 Garder, la nuit, la météo), comment
les figurines vivent dans l'image du duo (ses calques, section 5), le moteur de la scène, le budget de vitesse et ses
règles (des URL stables en cache, rien sur le réseau pendant une animation, un « pouls » rapide), les routes, et les lots
S0 à S9 avec la session de chacun — **validés par le propriétaire le 16 novembre 2026**, avec ses réponses (section 10 :
les panneaux deviennent des petites attentions, le chat est celui de l'essai C0, on choisit sa pièce au départ et on en
change, le temps réel seulement si le pouls lui paraît lent).

**Fait, lot S0a (la session des messages)** : le contrat commun `src/lib/direct/salon.ts` (les types, l'API du moteur,
les 12 gestes et les 20 puces, le registre des mises en scène), le moteur `src/app/salon/moteur.ts` (repris de la
maquette : les ressorts, les effets, les sons, la caméra, une seule boucle), et l'adresse d'essai `/univers/salon`
(administrateur) avec son essai navigateur `scripts/navigateur/salon-moteur.mjs` — section 11 du cahier. **La session de
l'univers peut écrire ses gestes (S3)** : un fichier `src/app/salon/gestes.ts`, et une ligne dans
`src/app/salon/mises-en-scene.ts` ; elle les essaie sur `/univers/salon`. **Fait, lot S0b** : les images de la scène
à adresse stable (gardées un an par le téléphone), `GET /api/direct/proches?ouvrir=<clé>` (le fil, la vie et la scène
en une requête), le préchargement, les mesures de vitesse (« ⚡ La vitesse du salon ») — section 11.4 du cahier. **Fait, lot S1
(première partie)** : les calques des figurines découpés dans l'image du duo du collage (la tête au cou, le corps
dessous, le pivot), à adresse stable, pris par l'adresse d'essai — section 11.5. **Fait, lot S1 (seconde
partie)** : les carreaux de la fenêtre et les fentes de l'étagère, tracés à la main sur l'adresse d'essai (la table et
les lampes : le lot M0) — section 11.6. **Les décisions du soir** (section 12 du cahier, `ma-maison.md`) : les figurines
sont posées, plus d'image du duo par paire. **Fait, lot S1 (troisième partie)** : les calques de chaque figurine, faits
une fois (après « C'est moi ! », sinon après la première ouverture), à adresse stable, et leur pose aux deux places
(`calques-figurine-serveur.ts`, `figurine-calques.ts` ; « Ma maison » peut les prendre pour le centre) — section 11.7.
**Fait, M3** (`ma-maison.md`, section 14) : « Choisis ta pièce » après « C'est moi ! » et à l'accueil `/univers`
(l'administrateur : `?piece=1`), Pablito ne fabrique plus (l'interrupteur allumé), la carte pour ceux qui ont déjà un
univers ; **à enregistrer par le propriétaire avant d'allumer** : la bulle `tuto-univers-6` de la bienvenue. **Fait, S2 (première partie)** :
l'écran de la conversation, à `/univers/salon?avec=<clé>` — l'en-tête, une bulle par figurine, écrire (la bulle tout
de suite, l'autre figurine qui réagit), 💬 Messagerie — section 11.8. **Fait, S2 (deuxième partie)** : le pouls
(`?pouls=`, l'autre en direct, « … », sa présence) et l'arrivée (ce qu'il a laissé, rejoué) — section 11.9.
**Fait, S2 (troisième partie)** : la pièce du duo (« Où vous installez-vous ? » la première fois, 🚪 en changer à
tout moment, l'invitation « Venir » / « Pas maintenant » quand l'autre est là, toute pièce tout de suite), l'en-tête
📚 🔥 📅, l'ombre au sol et la teinte du moment — section 11.10 (le contrat `salon.ts` complété).
**Ensuite** : la bascule (S8, avec la notification qui dit tout ce qui attend) ; S9 seulement si le propriétaire trouve
le pouls trop lent.

## 0 decies. Les poses de la figurine : l'essai P0 (16 novembre 2026)

**À lire : `docs/univers/poses-figurine.md`.** Après la maquette de la messagerie visuelle (une page privée : la scène
du duo vivante), le propriétaire : « attaque aussi les figurines ». Une figurine n'existe que dans une image, assise dans
son fauteuil : elle ne peut pas se lever. **Construit** (la session de l'univers) : dans `/admin/humain/univers-essais`,
« 🧍 Les poses de ta figurine (P0) » — neuf poses de la figurine du téléphone (debout d'abord, puis les autres d'après
elle), puis la scène dans une pièce du duo vide (se lever, aller à la télé, danser, l'étagère, rejoindre l'autre,
coucou, une tasse, s'asseoir), et son avis. **À juger par le propriétaire** : est-ce bien sa figurine d'une pose à
l'autre ? Rien d'autre ne commence avant. À trancher ensuite avec la session des messages : l'image du duo (peinte une
fois, fixe) et une figurine qui se lève.

## 0 septies. La conversation à revoir : l'univers commun du duo (15 novembre 2026)

Le propriétaire, sur la conversation avec un proche : « pas mal de choses qui ne fonctionnent pas suffisamment bien pour
être utilisables » — sept points (9.0 septuagies). Fait : les figurines plus grandes, au premier plan ; « Tout
rejouer » et « Juste le son » dans le menu ⋯ ; plus rien qui saute en entier (une figurine sans son visage respire) ;
l'ouverture (ce que l'écran montrait la dernière fois, tout de suite). **À juger** : la maquette « L'univers commun du
duo » (artefact Design, quatre écrans) — la scène devient l'univers commun du duo, leur étagère au centre toujours
visible, ce qui vient de s'y passer joué à l'arrivée (un souvenir posé, « Je le range ? », un commentaire de figurine),
les messages vocaux en bulles du fil. **Fait ensuite** (9.0 duoseptuagies 🎬) : l'étagère toujours là, le fil en grand, le moment du duo à l'arrivée.

## 0 octies. Le compagnon : l'essai du chat (lot C0, 15 novembre 2026)

Le cahier : `docs/univers/compagnon.md` (lot C). **C0 est construit** (9.0 unseptuagies 🐾) : dans `/admin/humain/univers-essais`,
« 🐾 Le compagnon : l'essai du chat » — l'image de référence (dans le style de la figurine du propriétaire), huit
boucles (une pose, puis quatre secondes de vidéo sur fond vert chez Google), le vert retiré dans le téléphone, l'aperçu
chez lui. **À juger par le propriétaire sur son iPhone** : le style, la constance, s'il vit bien à côté de sa figurine.
Rien d'autre (C1 à C4) ne commence avant son verdict.
**Ses premiers retours** (9.0 septiesseptuagies) : il marche sur place → il traverse la pièce ; « qu'on l'entende
ronronner » → un vrai son enregistré par boucle (à déposer par lui) ; le liseré kaki → la pose sans ombre, des consignes
plus strictes, un détourage qui s'adapte (refaire les vidéos touchées).

## 0 quater. L'étagère : les figurines se souviennent (13 novembre 2026)

Le propriétaire cherchait « l'utilité » de l'appli, ce qui fera revenir. Sa réponse, sur une maquette : **oui, on la
construit** — vos deux figurines notent ce qui compte entre vous, le rangent sur votre étagère, et te le rappellent au
bon moment. Le cahier (`docs/univers/etagere.md`) et la maquette (`docs/univers/maquettes/etagere.html`) ont été écrits
par une autre session, mise en pause ; le propriétaire a confié tout le chantier à la session « Univers ».

- **Où on en est** : **E1 « Noté ! » est construit** (`docs/figurines.md`, 9.0 novoquadragies 📚) : noter, ranger,
  montrer (le mur, l'envol, la carte, la page, la fiche), retirer, la pause, le frein `CLIKME_ETAGERE=0`. **E2 « Plus
  tard » aussi** (9.0 quinquagies 📅) : les rappels du matin et la notification, la fierté, les promesses et leurs
  relances, la ligne de « Chez moi ».
  **E3 « La poussière et les idées » aussi** (9.0 unquinquagies 🕸️) : la poussière, se rallumer, les idées de
  cadeau, le mème de la blague, la page des mesures. **Tout le cahier est construit.**
  **E4 « Mon étagère »** (14 novembre, demandé par le propriétaire ; 9.0 quaterquinquagies 📚) : ce qui me concerne
  dans toutes mes conversations, rangé aussi chez moi (la planche sous la fenêtre de mon univers, sa page) ;
  « ＋ Déposer » sur la mienne et sur la nôtre ; « 👀 Montrer à mes visiteurs ». Reste : ces souvenirs sur les étagères
  de la maison en panorama (avec la session de « l'univers qui grandit »).
- **Validé** (13 novembre) : toutes les phrases des figurines, et tous les choix des sections 16 et 16 bis du cahier.
- **La suite** : ses retours sur son iPhone ; les mesures, le 20 novembre (un rappel est programmé dans cette session) :
  la page admin des mèmes, « 📚 L'étagère » — il copie les chiffres, on règle la consigne du modèle et les seuils.
- **À côté** : il a dit de l'étagère « très bien comme feature, mais ça ne fera pas venir les gens ». Il cherche
  encore ce qui fera parler de l'appli. Une première proposition (des épisodes de dessin animé tirés de leurs vrais
  vocaux) est **écartée** : « les messages que les gens s'envoient sont épisodiques et souvent courts ». La leçon : ne
  pas compter sur ce que les gens se disent ; l'appli doit fournir la matière. Une deuxième piste lui a été proposée
  (les figurines vivent leur vie : chaque jour, une petite scène chez soi avec la figurine d'un proche, et une réponse
  en un toucher) — **sans réponse encore, rien de décidé**.

## 0 quinquies. « Je le range ? » et les messages écrits (14 novembre 2026)

Deux demandes du propriétaire, discutées puis validées (« oui pour les trois, fais le cahier des charges ») :

- **« Je le range ? »** (lot E5 de l'étagère) — **construit** (`docs/figurines.md`, 9.0 sexagies 📌) : la
  figurine demande avant de ranger ce qu'elle a entendu. Celui que ça concerne décide seul ; pour ce qui est commun, le
  premier qui répond ; sans réponse en 48 heures, rien n'est rangé. Le cahier : `docs/univers/etagere-accord.md`.
- **Écrire, partager** (lots M1 à M3) : les messages écrits et les liens, puis les photos, puis les vidéos (30 s), dans
  la conversation. Un message écrit est dit par la figurine, sans voix ; les photos passent par la modération avant de
  partir. Le cahier : `docs/univers/messages-ecrits.md`. **M1 est construit** : le serveur (`docs/figurines.md`, 9.0
  unsexagies ✍️ : `ecrit.ts`, `ecrit-serveur.ts`, `POST /api/direct/proches` `ecrire`, `effacer`) et l'écran (9.0
  duosexagies : `app/collection/ecrire.tsx` — la barre « Écrire… », la bulle sans son, l'aperçu dans le fil,
  « Effacer »). **M2, le serveur, est construit** (9.0 quattuorsexagies 📷 : `photo.ts`, `photo-serveur.ts`, `photo-depot`
  et `photo`, la modération) et son écran (9.0 quinquesexagies : `app/collection/photos.tsx`). **M3, le serveur, est
  construit** (9.0 sexsexagies 🎬 : `video.ts`, `video-serveur.ts`, `video-depot` et `video`) et son écran (9.0
  septsexagies : `app/collection/videos.tsx`). **Le nettoyage du stockage aussi** (9.0 octosexagies 🧹 : chaque nuit,
  les dépôts jamais envoyés et les fichiers qu'aucun message ne cite). « 🎵 Le ranger dans mon univers ? »
  et « 🖼️ La mettre dans mon univers ? » **sont construits** (`docs/figurines.md`, 9.0 quinquiesseptuagies : la question sous
  ce qu'il a envoyé, la copie dans son univers, sur son étagère « Ce que j'aime »). **Reste** : la page de
  confidentialité (au propriétaire).
- **Écart repéré, à décider par le propriétaire** : le cahier (section 7) dit qu'« un proche retiré, un compte effacé :
  la conversation, ses photos et ses vidéos sont effacées ». Ce n'est pas fait : retirer un proche (`retirerProche`)
  ne touche pas à leur conversation.
- **Avant de coder** : les deux touchent `proches.tsx` et `conversation-vivante.tsx`, comme l'étagère et la maison en
  panorama — une seule session à la fois sur ces fichiers.

## 0 septies. Le compagnon : un animal dans l'univers (15 novembre 2026)

- **Proposé, pas encore validé** : chacun peut avoir un compagnon (chat, chien, perroquet…), choisi et nommé en créant
  son univers ; chez soi, c'est le sien qui accueille, l'invité vient avec le sien ; ils vivent avec la conversation
  (les messages, les fous rires, le calme : sur les genoux). Offert à tous. La maquette :
  `docs/univers/maquettes/compagnon.html` ; le cahier : `docs/univers/compagnon.md`. **Pour la session de l'univers** ;
  le premier lot (C0) est un essai de fabrication des animations, avant tout le reste.

## 0 bis. « Mon vœu » (11 novembre 2026) — retiré le 19 novembre 2026

*Retiré avec l'ancienne page de Découvrir (décision du propriétaire du 17 novembre ; `docs/univers/decouvrir.md`,
sections 11 et 16). Ce qui suit est l'histoire.*

« Réalise mon vœu » remplacera la question du jour : je dépose un vœu avec ma figurine, les autres l'encouragent avec
leur tête (la mission du jour : trois vœux), quelqu'un peut m'aider. Tout est dans `docs/figurines.md`, 9.0 septvicies ✨ « Mon vœu »
(les décisions du propriétaire, ce que fait le lot 1, la suite).

- **Où on en est** : le lot 1 est fusionné (#126), la migration appliquée par le propriétaire ; ses retouches du 12
  novembre (son vœu en grand, la mission vide, les vœux d'ailleurs, l'aide → proches) sont fusionnées (#129), le lot 2
  aussi (#130 : répondre avec sa tête, les retours, les notifications de 11 h 30 et 19 h). Le lot 3 est en PR
  (« Exaucé » et sa fête, le mème de la victoire, « Mes vœux » dans « Moi », le badge sur la carte, l'idée de Pablito,
  le retour d'un vœu reformulé, la question du jour retirée). Pas de nouvelle migration.
- **À faire par le propriétaire** : enregistrer une bulle du tuto pour « Mon vœu » s'il en veut une.
- **La suite** : les trois lots prévus sont faits ; ce qui viendra, ce sont les retours du propriétaire après ses essais.
- **Pas sans son accord** : ouvrir l'inscription à toutes les villes (il a dit « je lance partout » ; la distribution
  des vœux le permet déjà, l'inscription non).

**🛠️ La messagerie, les retours du 22 novembre 2026 (`salon-du-duo.md`, section 11.27)** : la tête ne double plus quand
elle bouge, la télé passe sous les bulles, le chat devant / sur les genoux / ronron au toucher / détourage net, les objets
de la table à leur taille. **Deuxième série (section 11.28)** : la tête entière (sa boîte élargie à sa silhouette, les
calques d'avant et les expressions se refont une fois, sans le moteur), le masque de la télé en union, les objets au milieu
de la table, l'invitation dans une autre pièce seulement si l'autre est dans la conversation, « ‹ Proches », le chat sans
ombre kaki (le ronron : un enregistrement à déposer par le propriétaire, boucle « Sur les genoux »).

**🧭 Le menu du bas (22 novembre 2026)** : le gros bouton rond est désormais l'onglet où l'on est (« Découvrir »,
« Messages », « Ma maison » ou « Autour ») ; « Ma maison » garde sa figurine, en petit, quand on n'y est pas — le
propriétaire : « pour qu'on sache où l'on est ; pour l'instant, on a l'impression d'être toujours sur "Ma maison" »
(`ma-collection.tsx`, `mc-nav-centre` suit `onglet` ; essai : `bascule-univers.mjs`). **🖥️ La messagerie sur un
ordinateur** : la pièce entière, ses côtés floutés (`salon-du-duo.md`, section 11.30).

**🎞️ Découvrir devient un fil « de pièce en pièce » (23 novembre 2026, le lot F1 ; `docs/univers/fil.md`)** : le
propriétaire ne trouvait pas « ce sentiment de simplicité […] dès la première seconde ». L'onglet Découvrir s'ouvre sur un
fil plein écran : on glisse de pièce en pièce (les salons où il y a quelqu'un, la musique, les figurines posées dans
Autour, l'humeur de ses proches), sa figurine au bord ; toucher deux fois, elle réagit (dans un salon, pour de vrai).
L'ancienne page est derrière « Tous les salons » (`#salons`). Suivent F2 (les maisons ouvertes), F3 (mes proches en
direct), F4 (l'ordre du fil).

**🎞️ L'appli s'ouvre sur le fil de Découvrir (25 novembre 2026, décision du propriétaire ; `fil.md`, section 5)** :
plus sur « Messages ». Sauf pendant que sa figurine se fabrique, et à la première ouverture de l'appli posée sur l'écran
d'accueil (« Messages », pour proposer les notifications). Essai : `bascule-univers.mjs`.

**🧹 Le mème du jour est parti (23 novembre 2026)** — le propriétaire : « le mème du jour n'existe plus, c'est l'humeur du
jour maintenant ». Partis : la notification de 11 h 30 (ses deux tâches planifiées, `vercel.json`), le thème du jour en
haut de « Créer », le lien « 🔥 Le mème du jour › » de « Moi » (il mène au fil), l'essai `meme-du-jour.mjs`. Restent les
notifications des proches (paroles, écrits, réponses, invitations, le mot du matin) : elles se proposent à la première
ouverture de l'appli posée, dans « Messages » (« Tes proches te parlent : je te préviens ? »), et se coupent dans « Moi ».
`#jour` (le lien des notifications déjà reçues) ouvre « Créer ». La phrase qui change chaque jour, dans « Pas d'idée ? »,
s'appelle « L'idée du jour ». Le « mème du jour » des commerçants (au comptoir) n'est pas touché.

## 1. Lire d'abord

1. `CLAUDE.md` (racine) : les règles communes.
2. `docs/figurines.md`, section 9.0 (de « duovicies » à « septvicies ✨ », « Mon vœu ») : tout ce qui a été fait sur « Ma figurine »,
   les mèmes, « Découvrir », le mème du jour, l'appli et la notification de 11 h 30, « Autour de moi », « Rencontres »
   effacé, la figurine réservée aux 15 ans et plus.
3. Ce fichier, en entier.
4. Pour le chantier « Univers » : `docs/univers/vision.md`, puis `docs/univers/feuille-de-route.md`.

## 2. La façon de travailler (celle de cette session)

- Répondre **en français, en vouvoyant le propriétaire** (il essaie sur iPhone et sur Mac). L'interface de l'appli
  **tutoie** l'utilisateur.
- **Une branche, une PR par lot**, vers `main` : branche `claude/artisan-website-outreach-ilipbf`.
  - Avant chaque commit : `rm -rf src/app/zz-* public/zz-* .next/dev/types`.
  - Commits en français, terminés par les deux lignes d'attribution que la session donne.
  - Pas d'identifiant de modèle dans les commits, les PR ou le code.
- **La CI** (`.github/workflows/clikme-verifications.yml`) a 4 vérifications : Human Suite, Types et lint, Essais SQL,
  Route et navigateur.
  - **Depuis le 15 novembre 2026, « Route et navigateur » joue ses essais en quatre groupes, sur quatre machines en
    même temps** (« Route et navigateur 1/4 » à « 4/4 », puis le bilan « Route et navigateur », vert seulement si les
    quatre le sont). Avant : 76 essais à la suite, environ 34 minutes ; maintenant, une douzaine. La construction garde
    aussi sa mémoire (le cache de webpack) d'un passage à l'autre.
    **Cinq groupes depuis le 23 décembre 2026** : à quatre, le dernier finissait ses essais juste après la limite de 30
    minutes et GitHub l'arrêtait.
  - **Ajouter un essai** : l'ajouter à la liste `ESSAIS=(…)` de `scripts/navigateur/lancer-essais.sh`, rien d'autre
    (il tombe tout seul dans un groupe).
  - **Rejouer un groupe en local** : `ESSAIS_GROUPES=5 ESSAIS_GROUPE=2 bash scripts/navigateur/lancer-essais.sh` (sans
    ces variables, tous les essais, comme avant).
  - On l'attend avec un `sleep 1260` **en arrière-plan**, puis on lit `get_check_runs` de la PR.
  - On fusionne en `merge`, avec `expectedHeadSha` (le SHA complet, `git rev-parse HEAD`).
  - Puis on réaligne la branche :
    `git fetch -q origin main && git checkout -q -B claude/artisan-website-outreach-ilipbf origin/main && git push -q -f -u origin claude/artisan-website-outreach-ilipbf`.
- **Les essais en local** :
  - le faux Supabase : `node scripts/faux-supabase.mjs` ;
  - l'app : `npx next dev --webpack -p 3821`, avec les variables de la CI (`env:` du job « Route et navigateur ») ;
  - les clés VAPID d'essai se fabriquent à chaque fois :
    `node -e "const k=require('web-push').generateVAPIDKeys();console.log(k)"` ;
  - un essai : `node scripts/navigateur/<essai>.mjs` (faux Supabase neuf pour chaque essai) ;
  - tous les essais : `bash scripts/navigateur/lancer-essais.sh`.
- **Pièges connus** :
  - `pkill -f "next dev"` doit être **seul dans sa commande**. Dans une commande composée qui contient le motif, il tue
    le shell (sortie 144).
  - Le Chromium des essais répond toujours « denied » à `Notification.permission` : les essais font semblant (voir
    `appli-notif.mjs`).
  - Pablito ouvre une fenêtre la première fois sur chaque onglet : `fermerPablito(page, "#o-…")` avant de toucher.
  - Le site défile en douceur (`scroll-behavior: smooth`) et le menu du bas est fixe : centrer un bouton avant de le
    toucher (`toucher()` dans `appli-notif.mjs`).
  - Playwright n'est pas dans `node_modules` sur le poste : `PLAYWRIGHT_MODULE=/opt/node22/lib/node_modules/playwright/index.js`.
  - La carte d'« Autour » a besoin de WebGL : Chromium est lancé avec `--enable-unsafe-swiftshader` (voir
    `scripts/navigateur/autour.mjs`), et l'essai sert lui-même le style de la carte (le réseau ne sort pas).
  - Avant d'écrire un nouveau fichier, **vérifier que le nom est libre** : deux fichiers ont déjà été écrasés par
    erreur.
- **Règles produit** :
  - Jamais de voix de synthèse (une seule exception, celle de CLAUDE.md).
  - Jamais le mot « exemple » à l'écran.
  - Rien d'alcoolisé (loi Évin).
  - Ne jamais prêter des mots ou des prix inventés à un vrai commerçant.
  - Tournures neutres pour celui qui parle (pas d'accord de genre deviné d'un prénom).
  - Ne jamais créer de vraies fiches par l'API de production dans un essai.
  - Ne jamais demander de clé, de jeton ou de mot de passe dans la conversation.

## 3. Ce qui est fait (fusionné sur `main`)

| PR | Quoi |
|---|---|
| #87 | Les mèmes des clients dans « Découvrir », sur leur accord |
| #88 | « 🎲 Surprends-moi ! » (un mème écrit d'après sa carte de personnage) |
| #89 | Le premier mème pendant la fabrication, et la mesure du parcours |
| #90 | Le concours de regard (`/duel`) — **le propriétaire le juge raté : à retravailler plus tard** |
| #91 | L'expression amour 😍 |
| #92 | ⚡ Mes réactions (stickers et gags avec sa tête) |
| #93 | Lot 2 : le mème du jour au centre, 😂 ❤️ 🔥, les proches d'abord, la carte sobre des commerçants |
| #94 | Lot 3 : l'appli sur l'écran d'accueil (jeton d'installation iPhone) et la notification du mème du jour à 11 h 30 |
| #95 | Ce fichier ; l'essai de 11 h 30 qui passe à toute heure ; « Autour de moi », lot A (le serveur) |
| #96 | « Autour de moi », lots B et C : l'écran (la carte, le lieu, le swipe, le dépôt, le profil), ses essais, la doc |
| #97 | Ce fichier : #96 fusionnée, et la décision d'effacer « Rencontres » |
| #98 | « Rencontres » effacé (la figurine du mois en 10 jours sur ClikMe) ; la figurine réservée aux 15 ans et plus |
| #99 | « Autour » : répondre avec sa tête ; le profil (ajouter en proche, lui répondre ; « Mes proches » suit la liste de l'auteur) ; la photo du lieu |
| #100 | La modération des mèmes signalés (vus comme les gens les ont vus ; retirés de la carte aussi) |
| #101 | « Hugo t'a répondu ! » : la notification des réponses, et son interrupteur dans « Moi » |
| #102 | « Autour » : les lieux publics nommés, placés par l'admin sur la vraie carte (`/admin/humain/lieux-publics`) |
| #103 | « Créer » refait, « le studio et ses tiroirs » (l'avis d'un ami) : sa figurine toujours en vue, Visage / Animer / La refaire, deux onglets, son mème dans une feuille, le cadenas doré — `docs/figurines.md`, 9.0 decitricies |
| #104 | 🔐 La faille des routes admin fermée : seule une session vérifiée par Supabase compte ; deux routes admin sans garde gardées ; leurs redirections restent dans l'admin (`scripts/essai-admin-garde-route.mjs`) |
| #105 | Le retour du 8 novembre, lot A : « Créer » sans premiers pas ni mème du jour ; 🗑️ effacer un mème ; la bonne tête sur les vignettes ; de vraies fenêtres à la place de celles du navigateur — `docs/figurines.md`, 9.0 undecitricies |
| #105 | Le retour du 8 novembre, lot B : « Autour » — chercher « la gare » (la carte y va, on y dépose), le lieu refait (à la une, le mur, « Juste à côté », « Continuer »), le dépôt clair (le mème choisi en grand, « Ton mème apparaîtra ici ») — `docs/figurines.md`, 9.0 duodecitricies |
| #106 | Le retour du 8 novembre, lot C : « Découvrir » en swipe plein écran (une page par mème, le mème du jour d'abord, « Tu as tout vu ») — `docs/figurines.md`, 9.0 tredecitricies |
| #107 | Le retour du 8 novembre, lot D : « ✨ Trois façons de le dire » — sous sa phrase, six intentions facultatives (sans phrase, elles en proposent une) ; trois vignettes 😂 BD, 🎭 cinéma, 🌀 affiche, chacune avec SON visage de la figurine et son cadrage, choisies par un petit modèle de texte (les règles d'abord) ; un toucher : le mème part dans ce graphisme — `docs/figurines.md`, 9.0 quattuordecitricies |
| #108 | Les attitudes de la figurine (l'étape 2 des « Trois façons de le dire ») : 🤦 la tête dans les mains, 🤭 le rire en douce, 🙅 les bras croisés, 🙌 la victoire, 🤫 le chut, 🫶 le cœur — fabriquées à la demande comme ses visages ; une rangée « Son attitude » dans le tiroir « Visage » ; proposées par les trois façons de le dire — `docs/figurines.md`, 9.0 quindecitricies |
| #109 | Au comptoir, « En épisode » : 🎞️ « J’ai déjà mes vidéos » à côté de « Placer mon téléphone » — il dépose une à dix vidéos déjà tournées, les range dans l’ordre de sa fabrication ; le téléphone les regarde en accéléré (×4, ce qui bouge), garde les meilleurs moments, ne découpe que ceux que les films prendront, puis monte l’épisode comme après une session (le Reel aussi). Ses vidéos ne quittent pas son téléphone — `src/lib/direct/episode-videos.ts`, essai `scripts/navigateur/episode-videos.mjs`, règles vérifiées par `scripts/verifier-episode.mjs` (désormais dans la CI) |
| #110 | 🎙️ Le talkie-walkie des figurines, étapes 1 à 4 (le propriétaire et son ami : « laisser un message à quelqu'un, et la mascotte agit comme traducteur visuel ») : l'onglet « Proches » remplace « Moi » dans le menu (« Moi » passe sous son prénom, en haut) ; « 🎙️ Lui parler » (20 s, naturellement) ; « Ta figurine a compris ça » (ses phrases écrites, trois têtes proposées par réplique, il décide) ; chez l'autre, sa figurine le dit avec la tête de chaque réplique au bon moment ; la conversation en petite pièce de théâtre ; « Là maintenant » (il peut le couper dans « Moi ») ; son lien de proche ; la mesure chaque semaine — `docs/figurines.md`, 9.0 sedecitricies, essai `scripts/navigateur/talkie.mjs` |
| #111 | 📲 Le talkie-walkie, étape 5 : un message par WhatsApp, à quelqu'un qui n'a pas ClikMe — « Lui parler par WhatsApp » dans « Proches », son message devient un lien (`/t/<id>`, trois par jour, effacé au bout de 30 jours) ; chez l'autre, sa figurine lui parle sans rien installer ; pour répondre, un selfie et deux cases, sa figurine se fabrique pendant qu'il dit sa réponse ; ils deviennent proches, « Karim t'a répondu avec sa figurine ! », « Nouveau, grâce à toi » — `docs/figurines.md`, 9.0 septendecitricies, essai `scripts/navigateur/talkie-whatsapp.mjs` |
| #112 | Le retour du 9 novembre : le tiroir « Visage » passe par-dessus le menu du bas et s'arrête au bas de l'écran (« Son attitude » se touche enfin) ; à l'ordinateur, les têtes et attitudes vont à la ligne au lieu de défiler de côté ; le logo reste dans l'appli (« Créer ») au lieu de ramener à clikme.fr, et « Retour » revient à l'onglet d'avant (chaque onglet touché, et la conversation ouverte, prend une page d'historique) ; l'écran de fabrication de la figurine allégé (« En attendant ton premier mème » retiré) ; sa photo choisie, la page descend seule à l'étape suivante ; les fabrications ratées sont notées (`fabrication/erreurs.json`) et montrées dans `/admin/humain/figurines-clients#erreurs` — essais `attitudes.mjs`, `talkie.mjs`, `ma-figurine.mjs` |
| #113 | 🧭 Le tuto (le patron : « le logo devrait ouvrir un tuto des pages ; les Pablito par page peuvent disparaître et libérer de la place » ; « la première fois, juste une bienvenue ») : la bienvenue, une seule fois, trois bulles, la dernière éclaire le logo ; le logo ouvre la visite (six pages, « Vue », un point rose jusqu'à la première fois) ; Pablito montre chaque page sur la vraie page, l'écran assombri sauf ce dont il parle ; ses voix enregistrées (`tuto-*.mp3`) ; plus aucune fenêtre de Pablito dans les pages ; et le moteur d'image qui répond 429 : il attend et rejoue s'il y a trop de demandes, et dit « en pause de notre côté » s'il n'a plus de crédit — `docs/figurines.md`, 9.0 duodevicies, essai `scripts/navigateur/tuto.mjs` |
| #114 | 🎙️ La dernière voix du tuto : « Je te fais visiter ? Touche une page : je te la montre sur place. » (`tuto-visite-1`, en haut de la visite) — toutes les bulles du tuto ont maintenant la voix du patron |
| #115 | 🎨 Le moteur d'image qui refuse faute de crédit : « You have no credits remaining » à chaque figurine, alors que le compte du patron avait 8 € ; un refus de crédit fait désormais passer au modèle suivant (`moteurRefuse`, `lib/direct/moteur-image.ts`), gpt-image-2.6 entre dans la liste, et chaque fabrication ratée dit dans l'admin à quelle organisation et quel projet OpenAI elle a été facturée. LA CAUSE, trouvée grâce à ça : la clé posée sur Vercel venait d'un autre compte OpenAI (l'organisation `votre-legende`), à court de crédit ; une clé du bon compte a tout réparé — si « plus de crédit » revient, lire d'abord l'organisation entre crochets dans l'admin |
| #116 | 💶 Le prix d'une figurine (le patron : « 3 ou 4 créations, 50 centimes ») : sa joie n'est plus fabriquée d'office (2 images par figurine au lieu de 4), et seule l'image qui crée (sa figurine à partir de sa photo, sa figurine du mois) reste en qualité « high » ; sa bouche ouverte, ses visages, ses attitudes et ses réactions passent en « medium », environ quatre fois moins cher (`qualiteFigurine`, `qualiteSuite`, `FIGURINE_QUALITE_SUITE=high` pour revenir en arrière) — `docs/figurines.md`, 9.0 undevicies ; et 🛠️ l'atelier de Pablito (le patron : « une pop-up vraiment marrante, pour les faire patienter avec le sourire ») : un visage ou une attitude pas encore faits, touchés, ouvrent une fenêtre où Pablito fabrique sa tête — ses grimaces, ses outils qui tournent, ce qu'il fait phrase après phrase, une barre, on peut le chatouiller ; « une fois faite, elle est à toi pour toujours » ; puis « Tadaaa », sa nouvelle tête et des confettis (`app/collection/atelier.tsx`) — `docs/figurines.md`, 9.0 vicies |
| #117 | 🪜 « Créer » en trois étapes (l'ami du patron : trop de boutons, on ne voit pas à quoi la page sert ; puis ses trois derniers ajustements) : deux onglets « 💬 Faire un mème » / « ⚡ Répondre vite » ; ① ce qu'elle dit, avec un seul « 🎲 Pas d'idée ? » (une feuille : Surprends-moi, le mème du jour, les phrases prêtes) ; ② comment elle le dit (le ton, « En BD · En film · En affiche », et « Ou je choisis son visage moi-même », un lien à part qui ouvre la feuille des visages et attitudes) ; ③ sa voix et « Elle danse en parlant » ; le but sur le bouton, « 🎬 Créer mon mème », sans écoute obligée ; au téléphone, la figurine se fait vignette sous la barre en défilant ; « Répondre vite » montre tout de suite qu'un toucher a marché (un bandeau) ; « Refaire ma figurine » passe dans « Moi » ; une bulle du tuto à enregistrer (`tuto-creer-4b`) — `docs/figurines.md`, 9.0 unvicies |
| #118 | 🎬 Le message par WhatsApp, en vidéo (le patron : « ça ne donne pas envie de cliquer ; aucun moyen que ça s'ouvre directement dans WhatsApp ? ») : au téléphone, sa figurine qui dit son message devient une vidéo (sa voix, la tête de chaque réplique, ses mots), fabriquée sous ses yeux dès que le lien est prêt, et le partage du téléphone l'envoie — elle se joue dans WhatsApp, le lien dans sa légende sert à répondre ; sinon le lien, avec d'autres mots (« Karim ! 🎙️ Ma figurine a un message pour toi, écoute 👇 ») et une vraie carte d'aperçu (1200 × 630, JPEG : sa figurine, « Zoé t'a laissé un message », ▶) au lieu de la carte grise — `docs/figurines.md`, 9.0 duovicies |
| #119 | 🎬 La vidéo du message WhatsApp, retouchée après l'essai sur iPhone (« les textes sortent de leur espace et cachent le visage », « la vidéo est sous un voile blanc ») : sa propre mise en page — un bandeau droit « 🎙️ Message de Zoé · pour Karim » qui tient dans le cadre, sa figurine entière, l'emoji à côté du visage, ses mots sur son corps au-dessus de la légende de WhatsApp — et une première image nette (plus de flash ni de zoom : c'est la vignette) — `docs/figurines.md`, 9.0 duovicies ; et 🪜 « Créer » écran par écran (une étape à la fois, la barre 1 · 2 · 3, « Suivant », « ‹ Retour ») — 9.0 tervicies |
| #120 | 📄 « ClikMe, l'appli en bref » (`docs/clikme-l-appli.md`) : un document sans jargon, pour qui découvre l'appli (le patron, pour un ami) ; et « Ta figurine du mois » quitte le bas de « Créer » (« elle encombre ») : elle se suit dans « Moi » — `docs/figurines.md`, 9.0 tervicies |
| #121 | ✏️ « Créer » sur un seul écran (la maquette du patron) : sa figurine en direct et sa bulle, la rangée de ses visages, ce qu'elle dit — sa phrase écrite ou SA voix, jamais une voix de synthèse —, « Créer mon mème », « Réagir en un toucher » ; sur son mème prêt, « Sa version » (vidéo, BD, film, affiche) le refait à la même place, avec une animation ; avec sa voix, « Elle danse en parlant » — `docs/figurines.md`, 9.0 quattervicies |
| #122 | 🎙️ La dernière bulle du tuto de « Créer » a sa voix (« Touche « Créer mon mème »… », enregistrée par le patron : `tuto-creer-4c`) |
| #126 | ✨ « Mon vœu », lot 1 : déposer son vœu (huit tuiles, « Surprise » écrit par l'IA d'après sa carte), la mission du jour en tête de « Découvrir » (trois vœux à encourager avec ses têtes, « Je peux aider », passer, signaler), « Mission accomplie » et la série, sa page « Mon vœu » et « Faire évoluer » ; « As-tu 18 ans ou plus ? » (les 15-17 ans entre eux) ; l'appli s'ouvre sur « Découvrir » — `docs/figurines.md`, 9.0 septvicies ✨ « Mon vœu », essai `scripts/navigateur/voeu.mjs`, migration à appliquer à la main |
| #129 | ✨ « Mon vœu », après le premier essai du patron : son vœu en grand en haut de la page ; la mission vide dit vrai et propose « 📲 Inviter mes amis » ; les vœux « sur place » d'ailleurs, pour encourager seulement ; « ✋ Marius peut t'aider » → « Lui répondre avec ma figurine » (ils deviennent proches, leur conversation s'ouvre dans « Proches ») ou « Pas pour moi » ; « Je peux aider » après sa tête — `docs/figurines.md`, 9.0 septvicies ✨ |
| #130 | ✨ « Mon vœu », lot 2 : « Réponds avec ta tête » (Merci !, Mort de rire, Grave, Trop bien) et ses retours (« ↩️ Léa t'a répondu ») ; la notification de 11 h 30 parle de la mission ; celle de 19 h des réponses du jour (nouvelle tâche planifiée `voeu-soir`) ; leur lien ouvre les réponses en grand ; « Parler à Marius » ouvre le micro — `docs/figurines.md`, 9.0 septvicies ✨ |
| (cette PR) | ✨ « Mon vœu », lot 3 : « 🎉 Il est exaucé ! » (grâce à qui, la fête de la maquette 5, « Merci ! » qui ouvre la conversation, le mème de la victoire écrit, les compteurs) ; chez celui qui a aidé, « VŒU EXAUCÉ ! » et la notification de 19 h ; « 🌟 A exaucé un vœu » sur sa carte de personnage (qu'il peut éteindre) ; « Mes vœux » dans « Moi » à la place de la question du jour ; l'étape « ✨ Faire un vœu » ; l'idée de Pablito après 5 jours sans aide ; un vœu reformulé revient chez ceux qui l'avaient passé il y a plus de 30 jours — `docs/figurines.md`, 9.0 septvicies ✨ |

Après #94, l'essai `appli-notif.mjs` a échoué sur `main` : la CI tournait entre 11 h et midi (heure de Paris), et
l'appel « sans forcer » de l'essai avait vraiment fait l'envoi. Ce n'est pas un défaut de l'appli. L'essai le fait
maintenant en dernier, et vérifie qu'il ne part jamais deux fois le même jour (#95).

## 4. Le chantier en cours : « Autour de moi » (les mèmes laissés dans la ville)

### 4.1 Ce que le propriétaire a validé (7 novembre 2026, « ok c'est bon »)

La maquette est privée et appartient au propriétaire : https://claude.ai/artifact/U97aYSUZi9sBJrZdR5awvA (7 écrans
iPhone). Elle remplace l'onglet **« Rencontres »**, jugé trop compliqué et ennuyeux : c'est lui qui l'a demandé (« à la
place du duo ou des jeux de la page Rencontres »).

Le parcours : **carte → lieu → swipe des mèmes → J'aime ou réponse avec sa figurine → dépôt de son mème.**

1. **La carte « Autour de moi »** : un fond de carte sombre.
   - Les épingles sont des visages de figurines (fond rose), avec le nombre de mèmes sur chacune.
   - Plusieurs créations au même endroit se regroupent (« +9 »).
   - On y trouve la recherche d'un lieu, « Ma position » et « ＋ Déposer mon mème » (rose).
   - En bas, une feuille « Les derniers mèmes autour de toi » (vignettes).
   - **« Ailleurs »** (la rue, une soirée, chez un ami) : une **zone floue en pointillés** « quelque part par ici »,
     jamais une épingle ni une adresse.
   - Le point « Toi » n'est vu que par soi.
2. **La page d'un lieu** :
   - en haut, une photo, le nom, « 📍 quartier · distance » et « 12 mèmes déposés ici · ❤️ · conversations » ;
   - au centre, **un éventail de mèmes** et « ▶ Découvrir les 12 mèmes » ;
   - « La conversation du moment », puis « Déposer mon mème ici » (rose, collé en bas) ;
   - **pas d'étoiles, pas d'avis, pas d'horaires** : ce ne doit pas ressembler à Google Maps.
3. **Le swipe** (le cœur de l'expérience) : une grande carte de mème à la fois, et la suivante en dessous.
   - **Glisser à droite = J'aime** (tampon « J'AIME »), **à gauche = passer** (« SUIVANT »).
   - Les boutons : ✕ Passer, ❤ J'aime (rose, le plus gros), « Répondre avec ma figurine » (sa tête et une flèche
     jaune), Partager.
   - Discrètement : le prénom et l'avatar (vers le profil), « il y a 2 h », le petit mot, ❤️ n, 💬 n (vers la réponse),
     et « ↳ Réponse à Thomas » si c'en est une.
   - Une barre de progression « 3 / 12 » ; le menu ⋯ sert à signaler.
   - **Le swipe porte sur les mèmes, pas sur les lieux.**
4. **Répondre avec sa figurine** :
   - la conversation en vignettes (Thomas → Julie → « Ta réponse ») ;
   - un grand aperçu de son mème, le choix de sa tête (rire, louche, clin d'œil, raconte) ;
   - sa phrase, « 🎲 Surprends-moi », puis « Publier ma réponse ».
   - Les deux mèmes sont **liés** : on voit le mème d'origine et ses réponses.
5. **Déposer mon mème** (un seul écran) :
   - 1 · Où ? (le lieu tout près, un autre lieu, « ✨ Ailleurs ») ;
   - 2 · Quel mème ? (« ＋ Nouveau » ou un des siens) ;
   - 3 · Un petit mot, si on veut ;
   - 4 · Qui le voit ? (Tout le monde / Mes proches / Moi seul) ;
   - puis « Publier ». Écran suivant : « C'est publié ! », « Voir mon mème », « Partager hors de ClikMe ».
6. **Le profil d'un créateur** :
   - sa figurine en grand, sur le rose ;
   - « Dax · n mèmes · n lieux », « 👯 Ajouter en proche », « Lui répondre » ;
   - ses lieux et ses mèmes publics ; **jamais sa position**.

**Le style, impératif** (le propriétaire a fourni une image de référence) :
- Les mèmes sont **fond fuchsia** (`#FF2E9A`, en dégradé radial), avec **la vraie figurine à ressort en grand**.
- Le texte est en capitales épaisses (Poppins 900), blanc cerné de noir, **un mot en jaune `#FFE14D`**, légèrement
  incliné. C'est le style du vrai moteur de mème (`src/lib/direct/meme.ts`).
- L'interface est sombre et premium (`#0E0A10`), avec du rose fuchsia pour l'action et des boutons en pilule.
- Pas de mascottes, rien d'enfantin, pas de pastel, rien qui ressemble à une application de tourisme.

**Les règles** (une note de la maquette) :
- Jamais la position de quelqu'un en direct : la carte montre des lieux, pas des gens.
- « Ailleurs » n'apparaît que comme une zone floue du quartier.
- Le lieu d'un mème n'est pas une preuve de passage : on ne l'écrit nulle part comme tel.
- Pas de note, pas d'étoiles.
- Qui le voit : tout le monde, mes proches, moi seul.
- Signaler en deux touchers ; les mots interdits sont refusés ; rien d'alcoolisé.
- Trois mèmes par personne, par lieu et par jour, au plus.
- Le commerçant répond avec sa figurine ; il ne supprime rien.

### 4.2 Les décisions (confirmées par le propriétaire le 7 novembre 2026)

1. **Le fond de carte : MapLibre et OpenFreeMap, oui.** Le détail : MapLibre GL JS (npm `maplibre-gl`) avec les tuiles **OpenFreeMap**
   (`https://tiles.openfreemap.org/styles/liberty`) : gratuit, sans clé, sans compte, sans limite affichée.
   - L'attribution est obligatoire (MapLibre l'affiche).
   - Le service est fourni « tel quel » : on peut l'héberger soi-même plus tard.
   - Un style sombre n'est pas confirmé : il faudrait repeindre les couches aux couleurs ClikMe, en JS.
   - Les autres choix ont une clé et un coût : Google Maps (la clé Places existe déjà côté serveur), Mapbox.
2. **Le nom : « Autour » dans le menu du bas, « Autour de moi » en titre de l'écran, oui.** « Autour de moi » est déjà
   le nom de l'appli des fantômes (`/autour-de-moi`) : l'onglet a une autre adresse (`#autour`).
3. **Les mèmes réels sont des vidéos** (la figurine qui parle). La maquette montrait des images : dans l'appli, la
   carte du swipe joue la vidéo (muette, en boucle, comme « Découvrir »).

**Les lieux de la première version** : la session ne peut pas joindre OpenStreetMap, donc pas de lieux publics aux
coordonnées devinées. On a :
- les **commerces clients** qui ont leurs coordonnées en base ;
- les **zones « Ailleurs »**, avec le petit nom libre de celui qui dépose (« Les Arènes », « Soirée chez Max ») ; une
  adresse est refusée.

Les lieux publics nommés viendront plus tard, avec des positions vérifiées (par le propriétaire, ou une page admin).

### 4.3 Le plan de réalisation

**Où on en est** :
- **Lot A (le serveur) : fusionné** (#95). Complété avec le lot B : on peut répondre dans une zone « Ailleurs » qui a
  déjà des mèmes, par son identifiant (`scripts/essai-autour-route.mjs`, 29 vérifications).
- **Lots B et C (l'écran, ses essais, la doc) : fusionnés** (#96, le 7 novembre, CI verte). Le détail :
  `docs/figurines.md`, section 9.0 untricies.
  - `src/app/collection/autour.tsx` (la carte, le lieu, le swipe, le dépôt, « C'est publié ! », le profil) et
    `autour-carte.tsx` (MapLibre) ; branchés dans `ma-collection.tsx` (« Autour » dans le menu, `#autour`).
  - « Rencontres » n'est plus dans le menu mais reste à son adresse `#rencontre` (le lien d'un ami, sa figurine du
    mois). **Le propriétaire a décidé de l'EFFACER (7 novembre)** : voir la section 5 bis.
  - L'essai : `scripts/navigateur/autour.mjs` (35 vérifications), dans `lancer-essais.sh`. Les essais qui vérifiaient
    « Rencontres » dans le menu (`ma-figurine.mjs`, `famille-page.mjs`, `personnage-rencontre.mjs` — devenu
    `personnage.mjs` depuis, voir la section 5 bis) ont été ajustés.
- **La suite d'« Autour »** (le propriétaire, le 7 novembre : « dans l'ordre prévu ») :
  1. **fait** — la réponse « avec sa tête » : « ＋ Nouveau mème » ouvre le studio pour ce lieu, et le mème prêt revient
     au dépôt, déjà choisi (`docs/figurines.md`, section 9.0 quatertricies) ;
  2. **plus tard** (le propriétaire, le 7 novembre) — les regroupements sur la carte (« +9 »), quand il y aura beaucoup
     de lieux ;
  3. **fait** — « 👯 Ajouter en proche » et « ↩️ Lui répondre » depuis le profil ; « Mes proches » suit désormais la
     liste de l'AUTEUR (s'ajouter ne donne rien à voir) : `docs/figurines.md`, section 9.0 quintricies ;
  4. **fait** — la photo du lieu en haut de sa page (sa couverture ClikMe, sa devanture, sa salle ou Google) :
     `docs/figurines.md`, section 9.0 sextricies ;
  5. **la modération : faite** (9.0 septtricies) ; **« Hugo t'a répondu ! » : fait** (9.0 octotricies : la notification,
     son interrupteur à part dans « Moi », allumé d'office) ; **à faire** : la réponse du commerçant depuis son comptoir ;
  6. **fait** — les lieux publics nommés (9.0 novotricies) : **le propriétaire doit les placer lui-même** sur
     `/admin/humain/lieux-publics` (noms suggérés pour Dax, aucune position écrite d'avance).

Ce que le lot A fournit :
- `src/lib/direct/autour.ts` : les types (`Lieu`, `MemeAutour`, `ProfilAutour`), la zone floue (`zoneDe`, une maille
  d'environ 500 m), la distance, `emojiDuCommerce`, `nomLieuPropre` (pas d'adresse).
- `src/lib/direct/autour-serveur.ts` :
  - `commercesDe`, `deposer`, `retirer` ;
  - `carteDe` : les lieux avec ce qu'il peut voir, et les derniers mèmes ;
  - `memesDuLieu` : pour le swipe ;
  - `profilDe` : par une clé publique, `cleProfil`.
  - Rangement : `autour/<ville>/<lieu>/<mème>.<qui>.<habitant>.json` (qui le voit est dans le nom),
    `<h>/autour/<mème>.json`, `<h>/autour-jour/<jour>.json`, `profils/<clé>.json`.
- La route `src/app/api/direct/autour/route.ts` :
  - `GET ?ville=` (la carte), `GET ?lieu=&ville=`, `GET ?profil=` ;
  - `POST deposer` (`meme`, `lieu` ou `ici:{lat,lng}`, `qui`, `mot`, `nomLieu`, `reponseA`), `POST retirer`.
- Dans `ma-figurine-serveur.ts` : `cartesDeMemes` (le fil sans exiger « Découvrir ») et `memeDeposable`.
- J'aime = la réaction `coeur` de la route `ma-figurine` (`action: "reagir"`) ; signaler = `action: "signaler"`.

**Le plan d'origine, gardé pour mémoire :**

**Ce qui existe déjà et qu'on réutilise :**
- les mèmes vidéo des clients et leur fiche (`<h>/m-<id>.json`, `apercuMeme`, `memesPublics` dans
  `src/lib/direct/ma-figurine-serveur.ts`) ;
- les réactions (`src/lib/direct/reactions-memes-serveur.ts` : J'aime = la réaction `coeur`) ;
- les proches (`prochesDe`) ;
- le signalement (`signalerMessage`) et les mots interdits (`mots-interdits.ts`) ;
- le studio (`src/app/collection/ma-figurine.tsx`, et `versLeStudio` pour l'ouvrir sur un mode) ;
- les commerces et leurs coordonnées (`human_vitrine_sites.latitude/longitude`, remplies par le cron
  `direct-geocoder`, `est_client`, `city`).

**Lot A — le serveur** (nouveaux fichiers : vérifier que les noms sont libres) :
- `src/lib/direct/autour.ts` (partagé) :
  - les types ;
  - les **lieux publics** de chaque ville, une liste écrite à la main (Dax : les Arènes, les Halles, la Fontaine
    Chaude, les berges de l'Adour… **coordonnées à vérifier**) ;
  - la distance ;
  - la **zone floue** : coordonnées arrondies à environ 500 m.
- `src/lib/direct/autour-serveur.ts`, rangé dans le seau, **pas de table** :
  - les lieux d'une ville : les commerces clients qui ont des coordonnées, plus les lieux publics, avec leur nombre de
    mèmes ;
  - `autour/<ville>/<lieu>/<memeId>.json` = `{ id, h, le, qui: "tous"|"proches"|"moi", mot, reponseA? }`, et le sien
    `<h>/autour/<memeId>.json` ;
  - au plus 3 par personne, par lieu et par jour ;
  - les mèmes d'un lieu, filtrés par visibilité ; les réponses liées ;
  - le profil public (ses dépôts « tous » seulement).
- La route `src/app/api/direct/autour/route.ts` :
  - `GET ?ville`, `GET ?lieu=`, `GET ?profil=` ;
  - `POST deposer`, `POST retirer` ; le signalement réutilise l'existant.
- Le **profil** ne doit pas exposer l'identifiant interne de l'habitant : une clé publique dérivée (empreinte).

**Lot B — l'écran** (dans `/collection`) :
- l'onglet « Autour » à la place de « Rencontres », dans `MENU` de `src/app/collection/ma-collection.tsx` ; les anciens
  liens `#rencontre` y mènent ;
- la carte (MapLibre, chargée à la demande), avec une **liste de repli** si la carte ne se charge pas ;
- la page du lieu, le swipe, le dépôt, la réponse (le studio en mode « réponse à », comme le mode mème du jour) et le
  profil.
- Le swipe est déjà écrit dans la maquette (`Swipe.dc.html` : glisser au pointeur, seuil de 100 px, tampons,
  rotation). On peut en reprendre la logique.

**Lot C — les essais et la doc** :
- `scripts/navigateur/autour.mjs`, ajouté à `lancer-essais.sh` ;
- les fichiers nouveaux dans la liste du lint de la CI ;
- `docs/figurines.md`, une section 9.0 de plus ;
- puis PR, CI, fusion.

Plus tard : prévenir « on a répondu à ton mème », la réponse du commerçant depuis son comptoir, une page admin de
modération des dépôts.

## 5 bis. « Rencontres » effacé (décidé par le propriétaire le 7 novembre 2026) — fait, fusionné (#98)

Sa réponse à « l'effacer, ou lui garder une entrée ailleurs ? » : **effacer**. Le détail : `docs/figurines.md`,
section 9.0 duotricies. En bref :
- **Parti** : l'onglet, l'épisode du jour (personnages, commerçants, amis, membres de la ville), les impressions entre
  inconnus, les cartes souvenirs, la figurine relookée d'un épisode, « Fais-en un mème » d'un épisode, le petit mot du
  jour ; `rencontre.tsx`, `api/direct/rencontre/`, `rencontre.ts`, `rencontre-serveur.ts`, `scenarios.ts`, `reseau.ts` ;
  les voix de Pablito sur « Rencontres » et les bulles 5 à 7 de son accueil.
- **Ses anciennes adresses** (`#rencontre`, le lien d'un ami `?ami=`) ouvrent « Créer ».
- **Sa figurine du mois** se mérite en **10 jours sur ClikMe dans le mois** (sa présence, `joursDePresence`,
  `etapes-serveur.ts`), et s'affiche dans **« Moi »**, sous sa carte (`#mois` y mène). Choix par défaut, accepté par le
  propriétaire.
- **Ses premiers pas** : les quatre étapes des Rencontres partent ; celles déjà franchies comptent encore (`anciennes`).
- **« Moi »** garde sa carte, la question du jour et « Ce que ta figurine sait de toi » ; ce qu'il dit de lui passe par
  `ce-qu-il-a-dit-serveur.ts` (toujours rangé dans `<habitant>/rencontres.json`, pour ne rien perdre).
- **Les essais** : `scripts/navigateur/personnage.mjs` remplace `personnage-rencontre.mjs` ; `ma-figurine.mjs`,
  `famille-page.mjs`, `autour.mjs` ajustés ; la liste du lint de la CI mise à jour.
- Les données déjà rangées dans le seau (rencontres, cartes souvenirs) ne sont pas effacées.

## 5 ter. L'âge : la figurine réservée aux 15 ans et plus (décidé par le propriétaire le 7 novembre 2026) — fait, fusionné (#98)

Rien ne demandait l'âge, alors qu'« Autour » montre des visages rattachés à des lieux de la ville. Sa décision : **15 ans
pour tout** (création, « Autour », « Découvrir »), en sachant que des jeunes de 15 ans poseront leur visage sur la carte
de la ville. Le détail : `docs/figurines.md`, section 9.0 tertricies. En bref :
- un seul nombre, `AGE_MINIMUM` (`lib/direct/ma-figurine.ts`) ;
- à la création, la case « J'ai 15 ans ou plus. » (jamais cochée d'avance ; la route refuse sans elle), notée dans
  `<habitant>/majeur.json` ;
- ceux qui avaient déjà leur figurine : la question leur est posée une fois, au premier geste qui montre un de leurs
  mèmes dans la ville (déposer dans « Autour », montrer dans « Découvrir », poster sa réponse au mème du jour) — le
  serveur répond 403 `age: true`, l'écran demande (`app/collection/age.ts`), puis le geste repart.

Le propriétaire a demandé **l'âge seulement** (« pas le reste ») : la mention « fabriquée par IA » sur les mèmes et
l'effacement de sa photo d'origine après la fabrication ne sont pas faits ; ne pas les lancer sans lui.

## 5. Les autres sujets en attente

- **✅ La faille des routes admin est fermée (8 novembre, sur l'accord du propriétaire)** :
  `getServerUserIdWithProxyFallback` (`src/lib/supabase/server.ts`), qui sert à toutes les gardes admin, ne croit plus
  que deux sources vérifiées : l'en-tête que pose le middleware après `getUser()`, et `getUser()` lui-même. Les replis
  sur `getSession()` et sur le `sub` du cookie (sans signature vérifiée) sont partis : un cookie fabriqué portant
  l'identifiant d'un administrateur ouvrait `/api/admin/*` et la page `/admin`. Deux routes n'avaient **aucune** garde
  (`/api/admin/rejoindre/prospect`, `/api/admin/humain/site-internet/prospect` : n'importe qui pouvait supprimer une
  fiche de commerce, en faire un client, libérer un emplacement) ; elles sont gardées, et leur redirection reste dans
  l'admin (`cheminAdmin`, `lib/admin-guard.ts`). Le prix : pendant une panne de Supabase, l'admin dit « connexion
  requise ». L'essai : `scripts/essai-admin-garde-route.mjs`.
- **Le talkie-walkie, la suite** (`docs/figurines.md`, 9.0 sedecitricies et septendecitricies) : l'étape 5 (WhatsApp)
  est faite. **À décider avec le propriétaire** : effacer pour de bon, au bout de 30 jours, les comptes nés d'un lien
  et jamais sauvegardés (`<habitant>/provisoire.json` les marque ; rien ne les efface encore, et l'écran ne promet
  rien). Restent : le « mode express » (toucher une tête pendant qu'il parle), en option ; « Écrire » (une voix le dit)
  dans la conversation ; l'interrupteur des notifications de paroles dans « Moi ». Les appels : pas avant longtemps,
  peut-être jamais. À regarder en ligne : la transcription (`whisper-1`) sur de vraies voix, les têtes proposées, et
  l'aperçu du lien dans WhatsApp (l'image de sa figurine).
- **Le retour du 9 novembre, la suite** : au téléphone, « Ta figurine n'a pas pu être faite — Le moteur d'image a répondu
  429 », à chaque essai. 429, c'est le moteur (OpenAI) qui refuse : soit le compte n'a plus de crédit
  (`insufficient_quota` : seul le patron peut recharger, sur platform.openai.com), soit trop d'images dans la minute.
  La raison exacte est notée dans `/admin/humain/figurines-clients#erreurs` (depuis #112) ; depuis le tuto, le serveur
  attend et rejoue quand c'est « trop de demandes », et dit « en pause de notre côté » quand il n'y a plus de crédit.
  Le relevé disait « You have no credits remaining » (`insufficient_quota`) ; le patron a refait la clé (organisation
  « Personal », 3,47 $ de crédit) et l'a mise sur Vercel le 9 novembre vers 11 h 15 : à vérifier au prochain essai.
- **Le point 5 d'« Autour », fin** : la réponse du commerçant depuis son comptoir (pas commencée).
- **Les attitudes de la figurine : faites** (`docs/figurines.md`, 9.0 quindecitricies). À regarder sur de vraies
  figurines, une fois en ligne : que le moteur garde bien la personne quand ses bras bougent, et qu'elle reste entière
  dans l'image (la victoire, les poings levés). Si une attitude rate trop souvent, on retouche sa consigne
  (`figurine-expressions-serveur.ts`).
- **La page personnalité « double numérique »** (la figurine répond aux questions des visiteurs) : le propriétaire a dit
  « on verra plus tard ». Avis donné : commencer par des questions toutes faites, puis une boîte à questions validées
  par l'utilisateur. La voix est réservée aux réponses qu'il valide (à confirmer avec lui).
- **Le duel `/duel`** : le format ne lui plaît pas, à retravailler.
- **Le lot 4** : les commerçants qui jouent le jeu, les tendances.
- La charte (`Charte graphique Clikme`, une maquette de design system) écrit « Clikme » ; l'appli `/collection` écrit
  « ClikMe ». À harmoniser un jour, sur sa décision.
