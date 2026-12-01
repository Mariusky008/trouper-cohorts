# Reprise du 1er décembre 2026 : ce qui est fait, ce qu'il reste

À lire en premier par la session qui reprend. La session précédente (30 novembre 2026) s'est arrêtée faute de crédit.

## 1. Où on en est

### Fusionné et en production (déploiements Vercel réussis)

- **#372 à #376** (30 novembre) : Mon Moment M3, Découvrir, la cloche en fenêtre, les pastilles, Mes groupes, la fiche.
- **#377** : l'essai de la fiche du fil attend la fiche ; `main` est de nouveau vert.
- **#378 « Ce qui se perdait en silence »** (`docs/univers/fil-videos.md` section 19) :
  - la figurine vivante redemande au lieu de garder un `null` (`chargerMaVivante`, 15 s) ;
  - la présence dans la salle du fil : le téléphone envoie `regarder { dedans: true }` et le serveur le remet dedans ; un jeu refusé par un 409 « Entre dans la salle » fait rentrer, puis rejoue une fois ;
  - « à 0:00 » : quand le lecteur ne répond pas, on prend la dernière seconde vue ;
  - la carte WhatsApp du moment se fait **avant** la réponse (4 s au plus, `app/api/direct/moment/route.ts`) ; la feuille redemande une fois ; les échecs s'écrivent au journal (`[moment] …`) ;
  - la démo revue qui ne charge pas : « La démo n'a pas pu se charger », avec « Réessayer » ;
  - `lenteur-serveur.ts` : Mes groupes et « Ce que mes proches ont aimé » écrivent `[lenteur] …` dans le journal Vercel quand la route dépasse 2,5 s.
- **#379 Les têtes des autres figurines dans la salle du fil** (fil-videos.md section 20) : `GET /api/direct/fil-videos?vivante=<clé>&id=<vidéo>`, `AssiseVivante` ; la tête prend l'émotion 3 s quand la personne réagit, en direct ou rejouée à sa seconde.

### En cours : la PR #380 (brouillon), la démo de la bienvenue dans le vrai fil

- Branche `claude/ecstatic-volta-gio0lp`, CI verte, sans conflit.
- **Le propriétaire a vu l'enregistrement : « pas encore satisfait, on regardera demain ».** Lui demander ce qui ne va pas.
- **Ne pas fusionner sans son accord.**
- Ce que contient la PR :
  - `src/app/collection/bienvenue-fil.tsx` : la démo.
    - `Scene` : le vrai `FilVideos` en mode `demo`, Pablito dans un rond avec une bulle de BD, un doigt, le minutage.
    - `installerServeur` : remplace `window.fetch` pour les routes du fil, pour que rien ne parte au serveur.
  - `src/lib/direct/bienvenue-fil.ts` : `scenarioDeLaDemo`, `salleDeLaDemo`, `MINUTAGE_BIENVENUE_FIL`, `PHRASES_BIENVENUE_FIL`.
  - `fil-videos.tsx` : la prop `demo` (ni mémoire, ni préchargement, ni « Quoi de neuf ? »).
  - `ma-collection.tsx` : `BienvenueDansLeFil`. Revue avec `?demo=bienvenue`, l'appli s'ouvre dessous sur « Messages ».
  - `bienvenue-demo.tsx` (l'ancienne démo) est effacé.
  - L'essai `scripts/navigateur/bienvenue-demo.mjs` est réécrit.
  - `docs/audit-ux.md` section 15 bis.
- Refaire un enregistrement pour le propriétaire (le script d'enregistrement était dans le dossier temporaire et il est perdu) :
  1. Playwright avec `recordVideo` (390 × 844).
  2. Router `/api/direct/bienvenue-demo` vers le JSON de production (`https://www.clikme.fr/api/direct/bienvenue-demo`), en rendant les adresses d'images absolues.
  3. Un faux `YT.Player` qui affiche la vignette `i.ytimg.com` et avance d'une seconde par seconde (YouTube est bloqué par le proxy).
  4. Convertir en MP4 avec `ffmpeg`.

## 2. Ce qu'il reste : l'ordre validé par le propriétaire

### Étape 1 : finir la démo (#380) avec lui

**La démo devra évoluer avec l'étape 4** (le propriétaire, 1er décembre).
- Aujourd'hui (#380), elle montre ce qui existe : le fil, la salle, les têtes qui réagissent, un mot, un 👋, la fiche.
- Quand l'étape 4 existera, elle devra raconter la nouvelle journée :
  - on réagit, et la salle change de lumière ;
  - un défi part sur une réaction, avec l'écriteau « ⚔️ Léa contre Hugo, à la fin » ;
  - le face-à-face à la fin de la vidéo, et le vote ;
  - pour finir : « Ce soir à 21 h : les meilleurs duels du jour ».
- Règle : la démo ne montre que ce qui existe vraiment dans l'appli. On ajoute chaque étape quand sa fonction est en ligne.
- C'est simple à faire : le scénario est écrit d'avance (`lib/direct/bienvenue-fil.ts`) et s'ajoute étape par étape.

### Étape 2 : la stabilisation (environ une semaine, gel des nouveautés)

Pourquoi : à 3 utilisateurs il y a déjà beaucoup de bugs.
- Le direct est rangé en **fichiers Supabase Storage**, relus toutes les 4 à 12 s. Par exemple `decouvrir/fil-salles/<maison>/<vidéo>/{regardent,dedans,direct}`, présence fraîche si moins de 35 s (`FIL_PRESENCE`).
- **1 412** `.catch(() => null…)` avalent les erreurs, dans `src/lib/direct` et `src/app`.
- Les essais tournent contre un faux Supabase.

Ce qu'il faut faire :
1. **Voir les erreurs** :
   - un outil de suivi (Sentry, gratuit), côté téléphone et serveur ;
   - remplacer les catch silencieux sur les chemins critiques ;
   - lire les journaux `[lenteur]` et `[moment]` de Vercel (les demander au propriétaire).
2. **Le direct dans la vraie base** : présence, salles du fil et des salons, réactions, jeux.
   - Passer en tables Postgres avec Supabase Realtime, au lieu du Storage relu en boucle.
   - Les migrations SQL : le propriétaire les applique lui-même dans Supabase, comme `20261129160000_clik_reveil.sql`. Lui donner le fichier et le chemin exact.
3. **Une préproduction**, et une liste de gestes à faire sur un vrai iPhone avant chaque mise en ligne.
4. **Un budget de vitesse** : chaque écran en moins de 2 s.

Bugs connus encore ouverts :
- **La vidéo du moment sur iPhone** : `formatVideo` ou `fabriquerVideoDuMoment` échouent en silence.
- **Mes groupes met 30 à 50 s** : lire `[lenteur]`.
- **La cause exacte de « L'image n'a pas pu se faire »** : lire `[moment]`.
- **« J'ai les mêmes vidéos qu'hier »** (le propriétaire, 1er décembre au matin) : la sélection du jour s'est bien faite (les titres de production ont changé), mais le fil garde sa mémoire de la veille.
  - Dans `fil-videos.tsx`, `lireMemoire(MEMOIRE_FIL_VIDEOS)` n'a pas de limite d'âge.
  - Si on glisse avant que la nouvelle réponse arrive (`scrollTop >= 40`), on garde l'ancien fil toute la visite.
  - Correctif à faire : ne jamais montrer ni garder une mémoire d'un autre jour (comparer `fil.jour` au jour de Paris), et toujours remplacer quand le jour a changé. Petit lot à faire en premier.
  - **Confirmé par le propriétaire** : après un rechargement forcé (Cmd + Maj + R) et 5 s sans toucher, les nouvelles vidéos sont arrivées. La cause est donc côté navigateur (la mémoire du fil, ou une page gardée en cache), pas la sélection de la nuit.
  - (Piste écartée par ce test : il l'a vu sur ordinateur. Ma vérification publique ne couvrait que les thèmes ouverts aux 15-17 ans (la démo lit `THEMES_DECOUVRIR` sans les thèmes `adultes`). Il faut aussi vérifier que la sélection des adultes du jour a bien été écrite (`decouvrir/selection/<jour>/<thème>.json`, la tâche `/api/cron/decouvrir-selection` à 2 h 07 UTC). Si elle a raté, par exemple sur le quota YouTube, le fil retombe sur la veille.)

### Étape 3 : compagnons et micro-animations (environ une semaine)

Décisions à prendre avec le propriétaire :
- les compagnons sont-ils la bande de Pablito ou quatre personnages à part ?
- laissent-ils leur place aux vrais ? Recommandé : seul, on a 4 compagnons ; au-delà de 3 vraies personnes, 1 au plus.

Règles proposées :
- **4 personnalités** : l'Enthousiaste, le Sceptique, le Chambreur, l'Analyste.
- **Un badge « Habitué du salon »**, et ils ne comptent jamais dans les compteurs. C'est aussi une obligation de transparence de la loi européenne sur l'IA. Prudence en plus chez les 15-17 ans.
- **Des répliques écrites d'avance**, pas d'IA au début.
- **Ni voix ni son** : la règle « jamais de voix de synthèse » s'applique.
- **Réutiliser le moteur scripté de la démo** (scénario et `installerServeur`).

Les micro-animations :
- **le penchement et le regard vers l'autre** : `FigurineVivanteVue` a déjà `roulis` et `lacet` ;
- **un fil de lumière entre deux réactions** proches (± 2 s sur le même passage) ;
- **la respiration de la salle** : une seule figurine animée à la fois, 1,5 s ;
- **le cartouche de moment** : le timecode et « rejouer ».

### Étape 4 : que les réactions servent à quelque chose, les duels, et le théâtre de 21 h

Ce sont les décisions prises avec le propriétaire le 1er décembre 2026 ; elles remplacent l'idée de départ (« revoir les moments forts du jour à 21 h »). Les chiffres (durées, nombre de tours) sont des propositions à confirmer avec lui. **Rien de cela n'est codé.** À faire après la stabilisation, car tout repose sur une présence fiable et le temps réel.

#### Le principe

Le propriétaire : « il faut que la réaction d'un utilisateur ait une incidence sur quelque chose, pour qu'il sache que ça sert ».

Les 7 réactions (😂 ❤️ 😱 😠 😢 👏 🤔) doivent produire quelque chose de visible.

Deux règles de fond :
- **on regarde la vidéo sans être dérangé** : pas de débat pendant la vidéo ;
- **le débat se fait à la fin de la vidéo, ou le soir au théâtre.**

#### A. Ce que les réactions construisent (retenu)

1. **Une trace collective visible.**
   - Chaque réaction s'ajoute à la courbe des émotions de la vidéo, à sa seconde.
   - À la fin, la salle rend son verdict (« 62 % 😂 hilarante, 20 % 🤔 discutable »).
   - Le verdict reste sur la carte du fil pour ceux qui passent après (« tu fais partie des 12 qui ont ri à 1:14 »).
2. **Les points chauds, repérés en silence.**
   - Le serveur repère les secondes où les réactions s'opposent (😂 contre 😠, ❤️ contre 🤔).
   - Rien ne s'affiche pendant la vidéo. Ces passages alimentent les duels et le théâtre.
   - À valider : une seule ligne discrète après la vidéo (« 🔥 Tu as réagi à un passage qui divise »).
3. **La salle qui change.**
   - Dans la salle de chaque vidéo du fil, la lumière et l'ambiance autour des fauteuils suivent les réactions : beaucoup de 😂, la lumière monte ; des 😢, il pleut à la fenêtre (la météo existe déjà) ; des 🤔, un tableau apparaît.
   - Jamais rien par-dessus la vidéo.
   - **Il faut d'abord revoir l'UX des salons pour que ce soit vraiment joli** : maquette à montrer au propriétaire avant de coder.
4. **« Les chaînes de la semaine ».**
   - Les ❤️ et les 👏 de tout le monde sur la semaine font monter des chaînes YouTube, comme un like qui aide le créateur.
   - Dans le fil, pas dans le menu du bas : une pastille « ⭐ Chaînes de la semaine » dans la rangée des filtres de thèmes, et de temps en temps une carte dans le fil.

**Écartés par le propriétaire** :
- la signature de chacun d'après ses réactions (trop changeante, ne dit pas grand-chose de soi) ;
- les récompenses (« Tu étais là », « Flair », trophées).

#### B. Les duels (le face-à-face), au cœur du système

1. **Lancer un duel.**
   - Pendant la vidéo, on touche la réaction ou le mot de quelqu'un de la salle, et on choisit « ⚔️ Le défier là-dessus ».
   - On peut aussi passer par sa fiche : « ⚔️ Débattre ».
   - Le duel est accroché à cette seconde : il s'ouvrira en rejouant le passage (environ 10 s), pour que le public comprenne.
2. **L'écriteau.**
   - Au-dessus des deux figurines, un écriteau discret que tous les participants de la salle voient : « ⚔️ Léa contre Hugo, à la fin ».
   - Il est aussi sur la carte du fil : « ⚔️ Débat en cours ».
3. **L'accord.** L'autre accepte ou refuse ; sa première réponse vaut acceptation.
4. **Quand il se joue** (le décalage : dans le fil, chacun regarde à son rythme) :
   - **En direct**, si les deux sont encore dans la salle à la fin de la vidéo.
     - Celui qui finit le premier attend dans une petite loge, avec le compte à rebours de l'autre calculé d'après sa seconde (« Hugo arrive dans 0:42 »), et peut revoir le passage disputé.
     - Le duel s'ouvre quand le second arrive au bout : 3 tours de 30 s chacun, environ 3 minutes.
     - Au-delà d'environ 2 minutes d'attente, on passe en différé.
   - **En différé**, le cas le plus fréquent avec peu d'utilisateurs.
     - Chacun répond quand il veut, chacun son tour (A, B, A, B, A, B), 3 tours chacun au plus.
     - Un tour, c'est quelques lignes relues, ou 30 s avec sa propre voix (jamais de voix de synthèse).
     - Les tours se jouent jusqu'à 20 h ; un défi lancé après 20 h passe au lendemain.
     - Un tour manquant ne bloque rien : on juge sur ce qui a été dit.
   - On écarte l'idée de caler les lecteurs l'un sur l'autre (pause forcée, saut) : elle gâche le visionnage.
5. **Le vote.**
   - Les spectateurs votent pour celui qui les a convaincus.
   - Le vote s'ouvre dès que chacun a joué au moins un tour, et se ferme à 21 h.
6. **Prévenir.** On réutilise la cloche 🛎️ (Activité), le suivi d'une vidéo et les notifications (`docs/univers/discussions-video.md`).
   - **Le défié** :
     - une notification sur son téléphone et une ligne dans la cloche (« ⚔️ Léa te défie sur ton 😠 à 1:14 de « … » : jusqu'à 20 h pour répondre ») ;
     - toucher la notification ouvre la salle de la vidéo à cette seconde, avec le duel ;
     - sans réponse, le défi s'éteint sans rien de blessant (« pas de réponse »).
   - **Les spectateurs**, par une ligne dans la cloche seulement (pas de notification sur le téléphone) :
     - ceux qui ont vu la vidéo et réagi près de ce passage, ou qui suivent sa discussion (« ⚔️ Débat sur « … » : viens voter ») ;
     - les proches des deux joueurs.
   - **Le résultat** : une notification sur le téléphone des deux joueurs, une ligne dans la cloche pour ceux qui ont voté.
7. **Les garde-fous.**
   - L'accord est obligatoire.
   - Un duel par personne et par vidéo, et un nombre limité de défis reçus par jour.
   - Les textes sont relus (la relecture existe).
   - « Ne plus voir » et « signaler » restent disponibles.
   - On peut couper les défis dans ses réglages.
   - Chez les 15-17 ans, seulement entre proches.
8. **Réutiliser l'existant.**
   - Le jeu « 🎯 Je te mets au défi » sait déjà proposer à quelqu'un de la salle, attendre son accord et jouer « à la fin de la vidéo » (`jeux-salon-serveur.ts`, `quand: "fin"`).
   - La fiche de la salle du fil existe (FV7).
   - Les compagnons (étape 3) pourront prendre l'autre camp quand on est peu nombreux.

#### C. Le théâtre de 21 h : le temps fort du soir

- **Une seule séance au début, à 21 h.** On ajoutera 20 h et 22 h si elle se remplit ; pas 22 h pour les 15-17 ans.
- **On y montre les meilleurs duels du jour et leur résultat** : le passage disputé, les arguments des deux joueurs, le vote.
- **On y rejoue aussi les points chauds du jour** en extraits (YouTube ne permet pas de montage : on enchaîne les passages avec un début et une fin, sur une horloge partagée comme `positionSeance`).
- **Le plan de salle** place côte à côte ceux qui ont réagi de la même façon au même passage.
- **Plus tard** : la météo de la salle (la posture générale selon l'humeur du public), le Maître du temps (quelqu'un qui peut figer l'image ou rejouer un passage).

#### Le fil de la journée (pour bien comprendre)

1. On regarde une vidéo tranquille. Les réactions nourrissent la trace collective, l'ambiance de la salle et les chaînes de la semaine.
2. On défie quelqu'un sur ce qu'il a dit ou fait. L'écriteau s'affiche, il est prévenu.
3. On argumente : tout de suite si les deux sont là, sinon dans la journée, jusqu'à 20 h.
4. Les spectateurs votent jusqu'à 21 h.
5. À 21 h, le théâtre montre les meilleurs duels et les points chauds du jour.

#### L'ordre de construction proposé

1. La trace collective et le repérage des points chauds.
2. La refonte de l'UX des salons, puis la salle qui change.
3. Les chaînes de la semaine.
4. Les duels : d'abord en différé, puis en direct avec la loge.
5. Le théâtre de 21 h.

### Idées du propriétaire à étudier (1er décembre, en fin de session)

1. **« Les 40 vidéos du jour » selon l'âge, comme cœur du fil, puis les filtres de thèmes.**
   - Un même lot de 40 vidéos marquantes du jour pour chaque maison (les 15-17 ans, les adultes). Le fil commence par elles ; les filtres de thèmes restent.
   - Gros avantage : tout le monde voit les mêmes vidéos. On se retrouve donc dans les mêmes salles, ce qui sert directement les duels et le théâtre (moins de salles vides).
   - Faisable avec YouTube :
     - le classement « les plus populaires » en France (`videos.list chart=mostPopular regionCode=FR`, par catégorie) ne coûte qu'une unité de quota par appel ;
     - on le mélange avec les meilleures vidéos des thèmes.
   - TikTok et Instagram n'ont pas d'API publique des tendances : rester sur YouTube.
   - L'ordre peut rester un peu personnalisé (ses passions d'abord), mais sur le même lot de 40 pour tous.
2. **L'historique** (« combien de temps garde-t-on les vidéos ? comment retrouver une vidéo où j'ai réagi, ou un débat ? »).
   - Ce qui existe, à vérifier dans le code :
     - « 📼 Revoir », l'historique des vidéos vues (Découvrir et Ma maison) ;
     - les réactions de ceux qui ont vu avant, gardées 7 jours dans la salle (`SPECTATEURS_AVANT.jours`) ;
     - « Ce que mes proches ont aimé » sur 7 jours ;
     - les moments envoyés gardés 30 jours ;
     - les sélections rangées par jour (`decouvrir/selection/<jour>/`).
   - À proposer :
     - une page « Mon historique » qui liste les vidéos où j'ai réagi ou débattu, avec mes réactions à leur seconde et le résultat des duels, et une recherche par titre ;
     - une durée claire, par exemple 90 jours pour les réactions, plus longtemps pour les duels (à décider avec le propriétaire) ;
     - la salle d'une ancienne vidéo se rouvre même quand elle n'est plus dans le fil du jour.

### Étape 5 : la phase 2 de l'audit UX

À lire d'abord : `docs/audit-ux.md`, le rapport du 28 novembre, ses cinq priorités et l'état de leurs lots.

- **Vérifier le lot 1 en production, sur 3 appareils** (iPhone, Android, ordinateur) : la fin de l'inscription, la bienvenue, la démo revue.
- **Auditer les parcours qui n'ont pas encore été passés** :
  - le social : proches, Mes groupes, la cloche, la messagerie ;
  - la vidéo : le fil, la salle, les réactions, le moment, la carte WhatsApp ;
  - la confiance : se déconnecter, supprimer son compte, signaler, « ne plus voir ».
- **Méthode** : un compte d'essai en production, des captures sur téléphone. Les constats vont dans `docs/audit-ux.md`, avec un lot par priorité.
- **Quand** : à faire de préférence juste après la stabilisation, pour auditer la version solide. On peut aussi le commencer dès l'étape 2, pour repérer les bugs à corriger pendant la stabilisation.

### Souhaits notés (après la stabilisation)

- Laisser un message vidéo à tout moment, placé à la fin de la vidéo, avec le compte des messages des figurines.

## 3. La méthode de travail (rappel)

- **En français.** Jamais de voix de synthèse. Jamais le mot « exemple » à l'écran.
- **Une PR par lot**, sur la branche `claude/ecstatic-volta-gio0lp`.
  - Autorisation permanente : fusion squash dès que la CI est entièrement verte et sans conflit. Sauf un brouillon qui attend l'avis du propriétaire.
  - Toujours annoncer la fusion et le verdict du déploiement Vercel.
- **GitHub par `gh api` REST seulement** :
  - pas de `gh pr` ni de GraphQL ;
  - fusion : `gh api -X PUT repos/Mariusky008/trouper-cohorts/pulls/{n}/merge -f merge_method=squash -f sha=<tête>`.
- **Les essais** :
  - contre le faux Supabase (`scripts/faux-supabase.mjs` ; `FAUX_LATENCE=80` et `/__compte` pour mesurer les allers-retours) ;
  - l'appli construite (`npm run build`), puis `next start -p 3821` ;
  - la liste et les variables d'environnement sont dans `scripts/lancer-essais.sh` et `.github/workflows/clikme-verifications.yml`.
- **Piège de la CI** : un nouvel essai par les routes s'ajoute dans `lancer-essais.sh` **et** dans la liste lint du workflow. Un fichier supprimé mais encore listé casse « Types et lint » (c'est arrivé sur #380).
