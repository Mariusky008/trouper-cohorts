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

### Étape 4 : le théâtre de 21 h (une à deux semaines, sur la nouvelle base Realtime)

- **Une seule séance au début, à 21 h.** On ajoutera 20 h et 22 h si elle se remplit ; pas 22 h pour les 15-17 ans.
- **Une version 1** :
  - les moments forts du jour, enchaînés (YouTube ne permet pas de montage : on joue les passages avec un début et une fin, sur une horloge partagée comme `positionSeance`) ;
  - un plan de salle selon les réactions identiques.
- **L'invitation** naît au moment de la réaction : « Même vibe que 6 personnes aujourd'hui — séance de 21 h ».
- **Plus tard** : la météo de la salle, le Maître du temps.

### Étape 4 revue : que les 7 réactions construisent quelque chose (idées du 1er décembre, à décider avec le propriétaire)

Le propriétaire : revoir ce qu'on a déjà vu n'intéressera pas forcément. Ce qui l'intéresse, c'est réagir à des extraits en en parlant avec les autres. Et chaque réaction doit servir à quelque chose : appartenir à une communauté, être identifié, obtenir quelque chose, que son avis compte, débattre.

Les réactions : 😂 ❤️ 😱 😠 😢 👏 🤔.

1. **Une trace collective visible** (son avis compte) :
   - chaque réaction dessine la courbe des émotions sur la ligne du temps de la vidéo ;
   - à la fin, le verdict de la salle : « 62 % 😂 hilarante » ;
   - une étiquette sur la carte du fil, vue par ceux qui passent après.
2. **Les points chauds** (le débat) : des réactions opposées sur les mêmes secondes ouvrent un débat accroché à ce passage.
   - Exemple : « Ça divise ! 5 😂 contre 4 😠 à 1:14. Et toi ? »
   - Chacun choisit son camp, et sa figurine change de côté dans la salle.
3. **Une signature** (être identifié) :
   - les réactions de la semaine donnent une étiquette sur la pancarte et la fiche (« Le rieur », « L'éternel 🤔 ») ;
   - la posture de la figurine s'y accorde.
4. **La salle qui change** (un effet immédiat) :
   - beaucoup de 😂 : la lumière monte ;
   - des 😢 : il pleut à la fenêtre (la météo existe déjà) ;
   - des 🤔 : le tableau du débat apparaît.
5. **Une petite récompense** :
   - « Tu étais là » sur l'affiche du moment du jour ;
   - « Flair » pour celui qui a ri avant tout le monde ;
   - un trophée sur l'étagère de sa maison.
6. **Soutenir une chaîne** : les ❤️ et les 👏 font entrer une chaîne dans « Les chaînes de la semaine ».

**Retenu par le propriétaire le 1er décembre** :
- **Gardés : 1, 2, 4 et 6.**
  - **Les points chauds (2) ne dérangent jamais pendant la vidéo** (précisé par le propriétaire) : on regarde la vidéo tranquille, et on débat le soir, au théâtre conçu pour ça.
    - Pendant la journée, les réactions sont seulement recueillies ; le serveur repère en silence les passages qui divisent.
    - Le débat a lieu à 21 h, sur les points les plus chauds du jour.
    - À valider : une seule ligne discrète après la vidéo, jamais pendant : « 🔥 Tu as réagi à un passage qui divise : débat ce soir à 21 h ».
  - **La salle qui change (4)** se passe dans la salle de chaque vidéo du fil : la lumière et l'ambiance autour des fauteuils, rien par-dessus la vidéo.
    - Il faut d'abord revoir l'UX des salons pour que ce soit vraiment joli (maquette à montrer au propriétaire avant de coder).
  - « Les chaînes de la semaine » (6) s'ajoute au fil : une pastille dans la rangée des filtres de thèmes, et de temps en temps une carte dans le fil (pas un nouvel onglet du menu).
- **Écartés : la signature (3)**, trop changeante si on réagit 20 fois par jour, et qui ne dit pas grand-chose de soi ; **les récompenses (5)**.

**Idée du propriétaire, 1er décembre : le face-à-face à la fin de la vidéo** (à préférer comme première version du débat).
- Dans la fiche d'un participant de la salle : « ⚔️ Débattre ».
- L'autre accepte ou refuse.
- À la fin de la vidéo, les deux figurines se font face au milieu de la salle, les autres regardent depuis le gradin :
  - deux ou trois tours courts chacun, en mots courts relus, ou avec sa propre voix au talkie ;
  - puis le public vote pour celui qui l'a convaincu ;
  - le résultat s'affiche.
- On réutilise le jeu « 🎯 Je te mets au défi », qui sait déjà proposer à quelqu'un de la salle, attendre son accord et jouer « à la fin de la vidéo » (`jeux-salon-serveur.ts`, `quand: "fin"`).
- Garde-fous :
  - l'accord est obligatoire ;
  - un face-à-face par personne et par vidéo ;
  - « ne plus voir » et « signaler » restent là ;
  - chez les 15-17 ans, seulement entre proches.
- Il suffit de deux personnes : ça marche même avec peu d'utilisateurs, mieux qu'un rendez-vous à heure fixe.
- Il faut que les deux soient encore là à la fin : ça dépend de la présence fiable, donc de la stabilisation.
- **Le théâtre de 21 h montre les meilleurs face-à-face du jour** (validé par le propriétaire).
- **Défier sur ce qu'il a dit ou fait** (précisé par le propriétaire) : on touche la réaction ou le mot de quelqu'un, pendant la vidéo, et on choisit « ⚔️ Le défier là-dessus ».
  - Le face-à-face est accroché à cette seconde : il s'ouvre en rejouant ce passage (10 s), pour que le public comprenne.
  - Au-dessus des deux figurines, un écriteau discret que tous les participants voient : « ⚔️ Léa contre Hugo, à la fin ».
- **Le décalage** : dans le fil, chacun regarde à son rythme. La solution proposée est hybride :
  1. **Les deux sont dans la salle en même temps** (présence fiable) : celui qui finit le premier attend dans une loge, avec le compte à rebours de l'autre calculé d'après sa seconde (« Hugo arrive dans 0:42 »), et peut revoir le passage disputé. Le face-à-face s'ouvre quand le second arrive au bout. Au-delà d'environ 2 minutes d'attente, on bascule en différé.
  2. **Ils ne sont pas là en même temps** (le cas le plus fréquent avec peu d'utilisateurs) : le face-à-face se joue en différé, tour par tour, en 24 h.
     - Le défi est notifié, chacun a 2 ou 3 tours.
     - Ceux qui regardent la vidéo ensuite voient l'écriteau « ⚔️ en cours : vote » et votent.
     - Les meilleurs vont au théâtre de 21 h.
  - On écarte l'idée de caler les lecteurs l'un sur l'autre (pause forcée ou saut) : elle gâche le visionnage.
- **Quand le duel commence, et son rythme** (proposé le 1er décembre, à valider) :
  - **En différé** (le cas le plus fréquent) :
    - le duel commence quand le défié accepte (sa première réponse vaut acceptation) ;
    - chacun répond quand il veut, chacun son tour (A, B, A, B, A, B), 3 tours chacun au plus ;
    - chaque tour est court : quelques lignes relues, ou 30 s avec sa propre voix ;
    - l'heure de la journée donne le rythme : les tours se jouent jusqu'à 20 h ; un défi lancé après 20 h passe au lendemain ;
    - le vote s'ouvre dès que chacun a joué au moins un tour, et se ferme à 21 h ;
    - le théâtre de 21 h montre les meilleurs duels et leur résultat ;
    - un tour manquant ne bloque rien : on juge sur ce qui a été dit.
  - **En direct** (les deux encore dans la salle à la fin de la vidéo) : tout de suite, 3 tours de 30 s chacun, environ 3 minutes. Le duel entre ensuite dans le vote du jour et peut aller au théâtre.
- **Prévenir** (le propriétaire : « si je suis parti et qu'on me défie, il faut que je sois averti, et les autres spectateurs aussi »). On réutilise la cloche 🛎️ (Activité), le suivi d'une vidéo et les notifications (`discussions-video.md`).
  - **Le défié** reçoit une notification sur son téléphone et une ligne dans la cloche : « ⚔️ Léa te défie sur ton 😠 à 1:14 de « … » : 24 h pour répondre ».
    - Toucher la notification ouvre la salle de la vidéo à cette seconde, avec le face-à-face.
    - Sans réponse en 24 h, le défi s'éteint sans rien afficher de blessant (« pas de réponse »).
  - **Les spectateurs** sont prévenus par une ligne dans la cloche seulement, sans notification sur le téléphone pour ne pas déranger :
    - ceux qui ont vu la vidéo et réagi près de ce passage, ou qui suivent sa discussion : « ⚔️ Débat sur « … » : viens voter » ;
    - les proches des deux joueurs.
    - La carte du fil affiche « ⚔️ Débat en cours » pour tous ceux qui passent.
  - **Le résultat** : une notification sur leur téléphone aux deux joueurs, une ligne dans la cloche à ceux qui ont voté.
  - **Garde-fous** :
    - un nombre limité de défis reçus par jour ;
    - on peut couper les défis dans ses réglages ;
    - chez les 15-17 ans, seulement entre proches.

**Le rendez-vous de 21 h devient « Le débat de 21 h »** :
- 20 minutes, 5 points chauds du jour rejoués en extraits de 10 à 20 s ;
- on choisit son camp, on en parle (mots courts, et sa propre voix au talkie) ;
- on revote ; le lendemain, le fil affiche le résultat.

Les compagnons prennent l'autre camp quand on est peu nombreux. La relecture et les règles 15-17 ans s'appliquent.

Ordre proposé :
1. la trace collective, et le repérage silencieux des points chauds ;
2. la refonte de l'UX des salons, puis la salle qui change ;
3. « Les chaînes de la semaine » ;
4. le débat de 21 h.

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
