# 👥 Mes groupes

> **8 décembre 2026 : l'onglet devient « Mes bandes »** (`mes-bandes.md`). Tout ce qui suit est mis de côté derrière
> l'interrupteur `NEXT_PUBLIC_CLIKME_MES_GROUPES_COMPLET` (`?groupes=complet` pour un essai) : rien n'est supprimé.

L'onglet « Mes groupes » a pris la place d'« Autour » dans le menu le 26 novembre 2026 (décision du propriétaire, après
une discussion avec un ami : les salons sont vides quand on arrive le premier ; les rendez-vous concentrent les gens).

- Maquette validée (G0) : https://claude.ai/artifact/Syeeh2D6NSQTSiKYA9RuE1 (planches Mes groupes, ＋ Proposer, l'intérieur
  d'un groupe).
- Plan de développement : https://claude.ai/artifact/V2kVBjXJz1pVNdx4kFEM4N
- **Le baromètre et la bande des 5** (5 décembre 2026, lots L4 et L5) arrivent en haut de cet onglet : leur déroulé est dans
  `suite.md`, section 0.1 (« la bande sort du brouillard »).

## Ce qui est décidé

- **Menu** : Découvrir · Mes groupes · Messages · Ma maison. Autour devient une tuile 📍 de Ma maison ; son écran et son
  adresse (`#autour`) ne changent pas, et « Ma maison » reste allumé dans le menu quand on y est.
- **Découvrir**, c'est rencontrer par hasard, tout de suite. **Mes groupes**, c'est retrouver, à une heure. Les salons
  ouverts à tous restent seulement dans Découvrir ; le fil montrera parfois une pièce « On se retrouve ? » (lot G2).
- **Les quatre rangées** (noms validés) : Mes groupes actifs · Propositions de groupes · Avec mes proches · Tous mes
  groupes. Une rangée sans rien dedans n'est pas montrée : jamais une rangée vide, jamais un chiffre inventé.
- **Avec mes proches** : seulement l'existant, déplacé — ma télé du jour (ma séance à 4 places), les invitations devant la
  télé d'un proche, les séances en cours chez mes proches, les demandes de proche.
- Groupes ouverts aux inconnus : adultes seulement. Pas de votes chiffrés, pas de points. Le mot « famille » est déjà pris
  dans le code (les fantômes des commerces) : ne pas l'employer pour les groupes.
- Pas de migration : comme les salons, tout est rangé en fichiers JSON dans le stockage.

## Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| G0 | Maquette | ✅ validée le 26 novembre 2026 |
| G1 | L'onglet, « Avec mes proches » (l'existant), Autour en tuile | ✅ fait (#295) |
| G2 | ＋ Proposer, Propositions de groupes, la pièce « On se retrouve ? » du fil | ✅ fait (#296) |
| G3 | Les rappels (cron toutes les 5 minutes) | ✅ fait (#297) |
| G4 | « On garde ce groupe ? », Tous mes groupes | ✅ fait (#298) |
| G5 | Rendez-vous (Je viens / Absent / Plus tard) et Discussion | ✅ fait (#299) |
| G6 | La sélection du jour, les rôles qui tournent | ✅ fait (#300) |
| G7 | Le journal | ✅ fait (#301) |
| G8 | Le groupe qui grandit | ✅ fait (#302) |

## G1, dans le code

- `src/app/collection/mes-groupes.tsx` : l'écran (`#groupes`, `#mes-groupes`). « ＋ Proposer » ouvre ma séance
  (`/univers/salons?chez=moi`) en attendant le lot G2.
- `GET /api/direct/mes-groupes` → `{ invitations, demandes, seances }` (`mesInvitations`, `mesDemandes`,
  `seancesDesProches` de `salons-ouverts-serveur.ts`). Les gestes passent par la route des salons, comme avant
  (`pas-maintenant`, `repondre-proche`, `rejoindre`).
- La pastille de l'onglet : les invitations et les demandes qui attendent un geste (préparée en douce, `prechauffer`).
- Le haut du fil de Découvrir ne montre plus les invitations ni les demandes (seulement la surprise d'une visite). La
  page « Tous les salons » les garde encore, le temps que les essais navigateur suivent.
- La séance chez un proche reste aussi une pièce du fil (« Demander à les rejoindre »).

## G2, dans le code

- `src/lib/direct/groupes.ts` (partagé) : la proposition telle que l'écran la voit, l'heure de Paris (`aParis`,
  `quandLisible` : « Ce soir 21 h », « Demain 20 h 30 », « Samedi 21 h »), l'entrée (dix minutes avant, deux heures
  après), la modération du nom et du mot (celle des salons), les phrases. Vérifié sans téléphone :
  `node scripts/verifier-groupes.mjs`.
- `src/lib/direct/groupes-serveur.ts` : un fichier par personne dans le seau — `groupes/propositions/<id>.json`,
  `groupes/places/<id>/<q>.json`, `groupes/horaires/<id>/<q>.json`, `groupes/signalements/<id>/<q>.json`.
- La route `/api/direct/mes-groupes` : `GET` ajoute `propositions` et `adulte` ; `POST` `proposer`, `confirmer`,
  `laisser`, `autre-heure` (celui qui propose : il prend l'heure), `retirer`, `signaler`, `entrer`. Essai :
  `scripts/essai-mes-groupes-route.mjs`.
- L'écran « ＋ Proposer » : `src/app/collection/proposer-groupe.tsx` (la carte en aperçu pendant qu'on la fait). La
  rangée « Propositions de groupes » et la feuille « 🕘 Un autre horaire ? » : `mes-groupes.tsx`.
- Le fil de Découvrir : une pièce `rdv` (« 📣 On se retrouve ? »), la prochaine proposition ouverte à tout le monde
  d'un autre, où il reste une place, ses passions d'abord ; « Je confirme ma place » sans quitter le fil.

Les règles :

- **Qui voit quoi.** Tout le monde : les adultes seulement (celui qui propose et celui qui regarde). Entre proches : les
  proches de celui qui propose, des deux côtés. Les 15-17 ans ne proposent et ne voient qu'entre proches.
- **Jamais de zéro.** Celui qui propose a sa place : une proposition montre au moins « 1/8 ».
- **Maintenant et pour tout le monde** : pas de proposition, on va au salon de la passion.
- **À l'heure dite** (dix minutes avant, deux heures après), « ▶ Entrer » : tout le monde → le salon de la passion dans
  Découvrir ; entre proches → la séance de celui qui propose (`preparerLeRendezVous` dans `salons-ouverts-serveur.ts` :
  ceux qui ont leur place y sont invités, la télé se cale sur la vidéo choisie quand l'hôte entre).
- Trois propositions à venir par personne ; trois signalements et la proposition disparaît ; `CLIKME_GROUPES_OUVERTS=0`
  met en pause les propositions ouvertes à tout le monde (celles entre proches restent).
- Les rappels (« Ta Soirée foot commence dans 10 minutes ») : voir G3.

## G3, dans le code

- `rappelerLesGroupes` (`lib/direct/groupes-serveur.ts`) : pour chaque proposition dont l'heure tombe entre quinze minutes
  avant et trente minutes après (`RAPPEL_AVANT_MS`, `RAPPEL_APRES_MS`), une notification « 🔔 Soirée foot commence dans
  10 minutes » à chacun de ceux qui ont leur place, une seule fois par heure de rendez-vous (`groupes/rappels/<id>.json`
  garde l'heure déjà rappelée ; si l'heure change, un nouveau rappel partira). Le toucher ouvre `/collection#groupes`.
- Une autre heure proposée : celui qui propose l'apprend tout de suite (« 🕘 Zoé propose demain 21 h à la place »).
  Celui qui propose prend une autre heure : ceux qui ont leur place l'apprennent (« 🕘 Soirée foot passe à … »), leur
  place est gardée.
- La route `GET /api/cron/groupes-rappels` (garde `CRON_SECRET`). Elle est appelée toutes les cinq minutes par GitHub
  (`.github/workflows/clikme-groupes-rappels.yml`), parce que Vercel en offre gratuite n'accepte qu'une tâche par jour.
  Le secret `CRON_SECRET` du dépôt GitHub doit être le même que sur Vercel ; la variable `CLIKME_URL` change l'adresse
  du site si besoin (par défaut `https://www.clikme.fr`). En offre Pro, on pourra passer la tâche dans `vercel.json`.
- Essai : `scripts/essai-groupes-rappels-route.mjs` (de vrais téléphones abonnés au faux service de notifications ;
  `?dans=<minutes>` fait comme si le temps avait passé, seulement pour les essais ou avec `CRON_SECRET`).

## G4, dans le code

- **« On garde ce groupe ? »** : quarante-cinq minutes après l'heure d'une proposition, et pendant deux jours
  (`GARDER_DES_MS`, `GARDER_JUSQUA_MS`), la carte devient la carte de fin pour ceux qui y avaient leur place (deux au
  moins) : leurs figurines, une coche ✓ pour ceux qui ont gardé, « 💛 Garder ce groupe ». Ceux qui gardent forment le
  groupe : il naît au deuxième (`MEMBRES_MIN`), il garde le nom, le mot et la passion de la proposition
  (`idDuGroupe` : « g-<id de la proposition> »). Celui qui garde le premier voit « ✓ Gardé · Le groupe naît dès qu'un
  autre le garde aussi. »
- **Un groupe avec mes proches** (« ＋ Créer », ou la carte ＋ au bout d'« Avec mes proches » tant que je n'ai aucun
  groupe) : un nom, une passion, des proches (ceux avec qui je parle), un mot. Le groupe existe tout de suite pour moi ;
  mes proches le voient dans « Tous mes groupes » (« 👥 Léa te propose ce groupe ») avec une notification, et le gardent
  ou disent « Non merci ».
- **Trois groupes au plus** par personne pour commencer (`GROUPES_MAX`), dit seulement quand on l'atteint.
- **Rangées** : « Mes groupes actifs » (seulement ceux où quelqu'un est dans le salon, cachée sinon), « Tous mes
  groupes » (la table de chacun, ses membres autour ; « ● 2 dans le salon » ou « 🕑 Passage de Zoé à 14 h »). Un groupe
  n'est visible que par ses membres.
- **Son espace** (`groupe-espace.tsx`) : son identité (passion, nom, mot), son salon attitré (qui y est, sinon le dernier
  passage, « Entrer »), puis ses onglets (G6 : 🎬 Aujourd'hui ; G5 : 📅 Rendez-vous, 💬 Discussion ; G7 : 📖 Journal ; 👥
  Membres).
- **Son salon** : `/univers/salons?groupe=<id>` (action `entrer-groupe` de la route des salons, `entrerAuGroupe`). C'est
  un salon privé (« groupe-<id> », dans `decouvrir/salons/prives/`), à ses membres seulement, comme un salon ouvert de
  sa passion : le gradin, les vidéos de la passion, huit places, la conversation. Il ne dépend pas de l'interrupteur
  des salons ouverts. En entrant, on laisse son passage.
- **Stockage** (`groupes-chemins-serveur.ts`) : `groupes/groupes/<id>.json` (l'identité, écrite une fois),
  `groupes/membres/<id>/<q>.json` (chacun écrit la sienne), `groupes/miens/<q>.json` (mes groupes),
  `groupes/invites/<id>/<q>.json` et `groupes/invitations/<q>/<id>.json` (les proches invités),
  `groupes/passages/<id>/<q>.json`.
- Route : `GET /api/direct/mes-groupes` renvoie aussi `groupes` ; `POST` `garder`, `creer-groupe`, `garder-groupe`,
  `non-merci`. Essai : `scripts/essai-groupes-gardes-route.mjs`.

## G5, dans le code

- **📅 Rendez-vous** (`groupe-vie.tsx`, `groupes-vie-serveur.ts`) : les habitudes du groupe — chaque jour (« 🌙 Le
  rendez-vous du soir · chaque soir · 21 h »), chaque semaine (« La découverte du mercredi ») — et les séances
  exceptionnelles (une seule fois, ⭐). N'importe quel membre en pose un (« ＋ Un rendez-vous » : son nom, chaque jour /
  chaque semaine et son jour / une seule fois et son jour, l'heure) ; six au plus (`RDV_MAX`) ; celui qui l'a posé le
  retire. Pour sa prochaine fois (`prochaineFois`, ouverte jusqu'à deux heures après l'heure), chacun répond ✓ Je viens,
  Absent ou Plus tard (« Tu retrouveras la séance et ses réactions plus tard ») ; on voit les têtes de ceux qui
  viennent, jamais un nombre. À l'heure (dix minutes avant), la carte a « Entrer » vers le salon du groupe.
- **Le rappel** : la tâche des cinq minutes (G3) prévient aussi ceux qui ont dit « Je viens » : « 🔔 Le rendez-vous du
  soir commence dans 10 minutes », une fois par fois (`groupes/rappels-rdv/<groupe>/<rdv>.json`).
- **La table** d'un groupe, dans Tous mes groupes, dit « 📅 Prochain : Le rendez-vous du soir · Ce soir 21 h ».
- **💬 Discussion** : quelques mots entre deux rencontres, 90 signes, la modération des salons (liens, numéros, questions
  personnelles…). Le nom d'un rendez-vous peut dire « rendez-vous » (refusé dans les salons ouverts) : c'est le mot du
  groupe.
- **💡 Une idée de séance** (dans la discussion) : son nom, son jour, son heure. Elle arrive dans la discussion (« Une
  séance « … » ? », « Partant ! ») ; à deux partants (`PARTANTS_MIN`), elle entre dans les rendez-vous (« ⭐ « … » arrive
  dans les rendez-vous »).
- **Stockage** : `groupes/rdv/<id>/<rdv>.json` (écrit par celui qui le pose), `groupes/reponses/<id>/<rdv>/<q>.json`
  (chacun la sienne, avec la fois à laquelle elle répond), `groupes/discussion/<id>/<message>.json`. Une séance
  exceptionnelle passée s'efface à la lecture suivante.
- Route : `GET /api/direct/mes-groupes?groupe=<id>` → `{ vie }` (membres seulement) ; `POST` `rdv-ajouter`,
  `rdv-repondre`, `rdv-retirer`, `ecrire-groupe`. Essai : `scripts/essai-groupes-vie-route.mjs`.

## G6, dans le code

- **🎬 Aujourd'hui** (le premier onglet de l'espace d'un groupe ; `groupe-jour.tsx`, `groupes-jour-serveur.ts`) :
  « Aujourd'hui : ⚽ foot ». La sélection du jour : la vidéo que chaque membre propose aujourd'hui (« ＋ Proposer la
  mienne » : de sa télé du jour, ou un lien YouTube, et « Pourquoi elle ? »), sa tête sur la vignette et son mot ; puis
  les nouveautés de la passion (la sélection du jour des salons : trois quand personne n'a rien proposé, deux sinon).
- **🙋** : chacun lève la main pour celles qu'il veut ce soir ; on voit les têtes, jamais un nombre. À deux mains
  (`ENVIES_RETENUE`), « ✓ Ce soir » : la vidéo ouvre la télé du salon du groupe (`videosRetenues`, lue par
  `entrerAuGroupe`), avant les vidéos de la passion. Celui qui propose a la main levée d'office.
- **Ce soir, chacun son rôle** (`rolesDuJour`) : 🎬 La vidéo, 💬 Le sujet, 🔎 La découverte, 📅 La prochaine — autant
  de rôles que de membres (quatre au plus) ; chaque jour, chacun prend le suivant (l'ordre des membres est fixe). Pas de
  points. « C'est ton tour » : 🎬 ouvre « Ma vidéo du jour », 🔎 la même avec un lien, 💬 la discussion, 📅 « ＋ Un
  rendez-vous ».
- **Stockage** : `groupes/jour/<id>/<jour>/<q>.json` (ma vidéo du jour et mon mot), `groupes/envies/<id>/<jour>/<q>.json`
  (mes 🙋, avec les fiches des vidéos pour que le salon puisse les passer).
- Route : `GET /api/direct/mes-groupes?groupe=<id>` renvoie aussi `aujourdhui` ; `POST` `jour-proposer`,
  `jour-retirer`, `jour-envie` (`{ video, oui }` → `retenue` quand ma main est la deuxième). Essai :
  `scripts/essai-groupes-jour-route.mjs`.

## G7, dans le code

- **📖 Journal** (`groupe-journal.tsx`, `groupes-journal-serveur.ts`) : notre histoire sur une ligne de temps, du plus
  récent (en haut) à la naissance du groupe (tout en bas, en rose), rangée par jour (« Aujourd'hui », « Hier »,
  « Mardi », « Le 12 novembre »). Seulement ce qui s'est vraiment passé, lu dans ce que le groupe a déjà rangé :
  - ✨ « Le groupe est né » (« après « Soirée foot » », ou « créé par Léa ») ; 👋 « Sam a rejoint le groupe » (les
    fiches des membres, sans les fondateurs) ;
  - 📅 « Nouveau rendez-vous : … » (« chaque soir · 21 h · posé par Léa ») ; 💡 « L'idée de Zoé est devenue une
    séance » (à son deuxième « Partant ! ») ;
  - 🎬 « La vidéo de Léa, choisie pour la séance » (deux 🙋, les sept derniers jours ; sa vignette, son mot) ;
  - 🛋️ les séances : le nom du rendez-vous, « Ils étaient là » et leurs têtes.
- **Qui était là** : en entrant dans le salon du groupe à l'heure d'un rendez-vous (dix minutes avant, deux heures
  après), `entrerAuGroupe` appelle `noterPresence`, qui écrit `groupes/journal/<id>/<fois>-<q>-<rdv>.json` (une fois par
  séance et par personne). C'est le seul fichier propre au journal ; tout le reste est relu.
- Les moments de la séance (le fou rire, le débat, celle qui a tout fait réagir) viendront quand le salon les
  retiendra : rien n'est inventé en attendant.
- Route : `GET /api/direct/mes-groupes?groupe=<id>&journal=1` → `{ journal }` (membres seulement ; lu à l'ouverture de
  l'onglet). Essai : `scripts/essai-groupes-journal-route.mjs`.

## G8, dans le code

- **🌱 ＋ thème** (dans son identité ; `groupe-grandir.tsx`, `groupes-grandir-serveur.ts`) : un membre ajoute un thème
  (les passions de Découvrir ; adultes seulement pour un groupe d'adultes), trois de plus au plus
  (`THEMES_EN_PLUS_MAX`). Le groupe le voit tout de suite ; Aujourd'hui prend un thème par jour, à tour de rôle
  (`themeDuJour` : l'en-tête, les nouveautés, et les vidéos de la télé du salon du groupe). Dans le journal :
  « Nouveau thème : musique · proposé par Sam ».
- **👥 Membres** (l'onglet) : chacun avec sa tête et l'emoji de son rôle du jour.
  - « ＋ Accueillir quelqu'un » : un membre propose un de ses proches (ceux avec qui il parle, de l'âge du groupe,
    huit membres au plus). « Le groupe décide ensemble » : dès qu'un autre membre est « Partant ! », le proche est
    invité (« 👥 Le groupe « … » t'accueille », dans Mes groupes : il le garde, ou « Non merci »). Pas de vote chiffré :
    les têtes des partants.
  - « Quitter le groupe » : « Tu peux partir quand tu veux, sans rien expliquer. » Sa fiche de membre et sa place au
    salon s'en vont ; rien dans le journal.
  - « 🚩 Signaler » : la personne, pourquoi (les motifs des salons), et son message si on veut. On ne voit plus ses
    messages (la liste « ne plus voir » des salons, `{h}/salons-caches.json`) ; le signalement est rangé avec ceux des
    salons (`signalerHorsSalon` : l'administrateur le voit ; trois en une heure, 24 h hors des salons ouverts).
- **Stockage** : `groupes/themes/<id>/<thème>.json`, `groupes/accueils/<id>/<q>.json`,
  `groupes/accueils-partants/<id>/<q de l'accueilli>/<q>.json` ; l'invitation reprend celle de « Un groupe avec mes
  proches » (`groupes/invites`, `groupes/invitations`).
- Route : `GET ?groupe=<id>` renvoie aussi `accueils` ; `POST` `theme-ajouter`, `accueil-proposer`,
  `accueil-partant`, `quitter-groupe`, `signaler-groupe`. Essai : `scripts/essai-groupes-grandir-route.mjs`.

## Les notifications des nouveaux messages (« à faire avec soin », après G8)

- Un message (ou 💡 une idée de séance) dans la discussion d'un groupe prévient les autres membres (`prevenirLeGroupe`,
  `groupes-vie-serveur.ts`) : « 💬 Les copains · Sam : On regarde quoi ce soir ? », ou « 💡 Zoé propose une séance ».
- Avec soin :
  - pas celui qui écrit, pas ceux qui sont dans le salon du groupe ;
  - jamais la nuit (de 22 h à 9 h, heure de Paris : `heureCalme`) — rien n'est rattrapé au matin ;
  - une vague toutes les deux heures au plus pour tout le groupe (`NOTIF_DISCUSSION_MS`,
    `groupes/notifs-discussion/<id>.json`) ;
  - la suivante remplace la précédente sur le téléphone (`groupe-msg-<id>`).
- Essai : `scripts/essai-groupes-notifs-route.mjs` (la nuit, il vérifie que personne n'est prévenu).

## Les retours du 26 novembre (sur l'appli en ligne)

- **La carte d'une proposition, refaite** (maquette validée : https://claude.ai/artifact/DoBKsMzJLrmMuTpBceMgoR,
  `CarteProposition` dans `app/collection/mes-groupes.tsx`) : la vidéo en grand (16:9, toute la largeur), son ▶
  « Voir la vidéo » la lance dans une feuille (le lecteur officiel) ; l'heure et la passion posées dessus ; le mot de celui
  qui propose dans une bulle, à côté de sa tête ; les places en fauteuils (4 ou 8), les têtes de ceux qui viennent, le
  suivant qui brille ; un seul gros bouton, « 🛋️ Je viens ce soir à 20 h » ; puis le bandeau « ✓ Ta place est gardée · Le
  salon ouvre à 19 h 50 » ; « 20 h ne te va pas ? Propose une autre heure » (la feuille dit ce qui se passe) ; « Je ne peux
  plus venir » ; « Signaler », « Retirer » rangés dans ⋯. Les cartes défilent de côté. Essai :
  `scripts/navigateur/propositions-carte.mjs`.
- **« Proposer » : le lien d'une vidéo YouTube toujours en vue**, sous la rangée des vidéos du jour (il était caché au
  bout de la rangée) ; sa vignette passe dans l'aperçu.
- **Le salon de Découvrir** : sans gradin validé, les fauteuils remplissent toute la pièce sous la télé.

## 👯 « Ce que mes proches ont aimé » (30 novembre 2026)

Le propriétaire : « Il faut améliorer la page Mes groupes : on doit pouvoir voir les vidéos que mes amis ont vues. J'aurais
la liste de mes amis, et pour chaque ami les vidéos sur lesquelles il a réagi, pas celles où il n'a rien fait. C'est la
clé de cette page. Et quand j'ouvre leur fil, je vois seulement ces vidéos, en mode scroll comme la page Découvrir, pour
que ça y ressemble et qu'on ait la même expérience. »

**Tout en haut de « Mes groupes »** (`proches-ont-aime.tsx`), au-dessus des groupes actifs : « 👯 Ce que mes proches ont
aimé ». Une carte par proche qui a réagi ces **sept derniers jours** (le plus récent d'abord, vingt au plus) : la vignette
de sa dernière vidéo, sa figurine, son prénom, « 4 vidéos », le titre. Personne n'a réagi : la rangée n'est pas là.

**Un toucher : son fil**, par-dessus tout (menu compris) — le fil des vidéos de Découvrir (`FilVideos` avec `proche`),
seulement les vidéos auxquelles il a réagi, la plus récente d'abord (trente au plus) : les mêmes cartes (« 🛋️ Entrer »,
les réactions, « Dis un mot »), sa figurine qui passe à la seconde de sa réaction, la salle. En haut : « ← » et « 👯 Ce
que Sam a aimé · Ses réactions, ces sept derniers jours ». Ni « Quoi de neuf ? », ni filtre, rien de gardé en mémoire.
Échap le referme (sur un ordinateur).

**Le serveur** (`fil-videos-serveur.ts`) :
- `mesProchesQuiOntAime` (`GET /api/direct/fil-videos?proches=1`) et `filDUnProche` (`GET ?proche=<sa clé>` ; pas un
  proche : 404) lisent ses fiches du jour des sept derniers jours (`decouvrir/fil-aime/<jour>/<maison>/<q>.json`) et
  retrouvent chaque vidéo dans la sélection de son jour (ou de la veille) ; rien de nouveau n'est rangé pour les lister ;
- pas ceux qu'il ne veut plus voir ; « Ma figurine peut réapparaître dans les salons » coupé : il n'y est pas, son fil
  est vide ; les adultes et les 15-17 ans ne se croisent pas (une maison chacun) ;
- **une vidéo d'un jour d'avant reste regardable** : quand son fil la montre, une petite fiche
  (`decouvrir/fil-connues/<maison>/<vidéo>.json`, huit jours) la garde au fil — sa fiche, sa salle, ses réactions et les
  miennes marchent comme pour une vidéo du jour (`videoDuFil` la lit quand elle n'est pas dans la sélection du jour).

**Les essais** :
- `essai-proches-ont-aime-route.mjs` : personne n'a réagi : rien ; Sam seul (pas Hugo, qui n'a réagi à rien ; pas Zoé,
  pas une proche), deux vidéos, la plus récente en vignette ; son fil : ses deux vidéos, la plus récente d'abord, « Sam a
  réagi » ; celle d'il y a trois jours retrouvée, gardée, regardable (sa réaction à sa seconde), et Léa peut y réagir ;
  pas le fil de Zoé ; Sam coupe « réapparaître » : il part, son fil est vide ;
- `navigateur/proches-ont-aime.mjs` (un iPhone) : la rangée tout en haut, la carte de Sam ; son fil par-dessus tout, ses
  deux vidéos, les cartes de Découvrir, la première joue, sa réaction passe à sa seconde ; « ← » : retour.

**Le soir même (le propriétaire : « la liste de mes amis avec les vidéos auxquelles ils ont réagi n'apparaît nulle
part »)** : la rangée ne se montrait que si un proche avait réagi ces sept derniers jours, et elle n'était lue qu'à la
première ouverture de l'onglet. Maintenant :
- **tous ses proches y sont, toujours** : ceux qui ont réagi cette semaine d'abord (le plus récent d'abord), puis les
  autres par prénom, avec leur figurine et « Pas de réaction cette semaine » (leur carte ne s'ouvre pas) ;
- la rangée est **relue chaque fois qu'on revient sur « Mes groupes »** (un proche vient peut-être de réagir) ;
- « Ma figurine peut réapparaître » coupé : il reste dans la liste, sans ses vidéos.
Les essais : `essai-proches-ont-aime-route.mjs` (personne n'a réagi : Hugo et Sam quand même ; puis Sam d'abord, Hugo
ensuite ; Sam coupe « réapparaître » : il reste, sans vidéos).

## L4, le baromètre ClikMe, dans le code (5 décembre 2026)

Le déroulé : `suite.md`, section 0.1 (« la bande sort du brouillard ») ; la maquette : https://claude.ai/artifact/Wy6hjyqGX2Hsjh5t3Qx7xz.

- `src/lib/direct/bande.ts` (partagé) : les gestes qui font chauffer et leur poids (duel, épisode, réponse en vidéo,
  soutien ❤️, rire à la même seconde, geste, même camp), la chaleur d'une paire (les deux côtés comptent davantage, une
  demi-vie de six jours sans geste commun), les quatre niveaux, les quatre places, les phrases. Vérifié sans téléphone :
  `node scripts/verifier-bande.mjs`.
- `src/lib/direct/bande-serveur.ts` : `bande/liens/<q>.json` (mes gestes avec chacun, moi seul l'écris) et
  `bande/vers/<autre>/<q>.json` (une marque à mon nom chez l'autre, pour qu'il me retrouve). `noterGesteBande` ne fait
  jamais échouer le geste ; `monBarometre` ne donne ni prénom ni visage de qui est encore flou.
- Les gestes notés aujourd'hui (`fil-videos-serveur.ts`) : une réaction à la même seconde qu'un autre de la salle (à 1,5 s
  près), un geste à quelqu'un de la salle, un duel (accepté, ou un tour joué). Pas encore : l'épisode, la réponse en vidéo,
  le soutien ❤️ dans la salle d'un duel, le même camp.
- L'écran : `src/app/collection/barometre.tsx`, en haut de Mes groupes ; `GET /api/direct/mes-groupes?barometre=1`.
  Les quatre temps sans attendre : `/collection?apercu-bande=0` (à `4`) `#groupes` (les figurines de la démo).

## L5, la bande et son salon, dans le code (5 décembre 2026)

- **La naissance** (`bande-serveur.ts`, `fairenaitreBande`) : quand mes quatre places sont brûlantes et que chaque paire
  entre elles chauffe aussi (`BAROMETRE.seuilEntreEux`), et qu'aucune n'a déjà une bande, la bande naît :
  `bande/bandes/<id>.json` (l'identité, écrite une fois ; `idDeBande` donne le même identifiant aux cinq), une marque
  `bande/miennes/<q>/<id>.json` chez chacun, et « 🔥 Ta bande de cinq » à ceux qu'on peut prévenir.
- **La proposition** (`bande-proposition.tsx`, « Voir » sur la carte « 🔥 Ta bande ») : les cinq têtes et leur pastille,
  la passion commune, ce qu'on a partagé, « ✓ J'en suis » / « Pas maintenant », puis l'étiquette du générique.
  `bande/accords/<id>/<q>.json` (ma réponse, écrite par moi). `POST { action: "bande", bande, reponse }`.
- **Le salon** (`salon-bande.tsx`) : en haut les cinq assis (les absents pâles, les bulles du direct, les gestes qui
  s'envolent), en dessous tout l'historique (« Nouveau depuis ton passage »), « ▾ Replier ». `bande/messages/<id>/`,
  `bande/passages/<id>/<q>.json`, `bande/ici/<id>/<q>.json`. `GET ?salon-bande=<id>&apres=&lu=1` (relu toutes les 4 s),
  `POST { action: "bande-ecrire", bande, texte? | geste? }`. Ouvert seulement à ceux qui ont dit oui.
- **Rien encore** (aucun geste avec personne, pas de bande) : le baromètre se fait petit (son titre, « Ris, réagis, lance
  un duel : ta bande sortira du brouillard. », « Voir » le déplie), pour que les soirées proposées restent à l'écran à
  l'ouverture et que la vidéo de la première se lance (`scripts/navigateur/apercu-video.mjs`).
- **Dans Messages** : `LigneBandeMessages` en tête de « Mes conversations » (`GET ?ligne-bande=1`).
- **Choix validés par le propriétaire le 5 décembre 2026** (les trois questions de `suite.md`, 0.1) : une seule bande à la fois ; le salon s'ouvre
  entre ceux qui disent oui (dès deux), la place d'un « Pas maintenant » ne se rouvre pas ; la bande formée reste au
  centre du baromètre ; quitter la rouvre pour celui qui part.
- **Les outils du salon** (`salon-bande-outils.tsx`, même jour) : 🎙 Talkie (le micro du salon du duo, `app/salon/micro.tsx` :
  gardé appuyé, sa vraie voix, une minute au plus ; `bande/sons/<id>/`), 🎭 Vidéo (une de mes vidéos de figurine du fil
  des figurines, ces deux jours, ou « ＋ Filmer une vidéo » ; relue chaque fois par `videoARepondre`), 🙌 Geste, 🖼️ Mème
  (écrit, 120 signes, sa tête, les mèmes prêts en idées ; la modération), 📺 Télé (une vidéo du jour ou un lien YouTube,
  `bande/tele/<id>.json` ; la télé du salon montre sa vignette, un toucher la lit). Repliés, le dernier mème et la
  dernière vidéo sont aux murs. Le direct : l'écrit en bulle, le reste s'envole (🎙 🖼️ 🎭 📺).
- **La vidéo filmée pour la bande seule** (décidé le 5 décembre 2026 : un salon privé ne fuit pas dans le fil) :
  « ＋ Filmer une vidéo pour ta bande » ouvre le studio avec `/collection/creer-video?bande=<id>` ; « 🔥 Envoyer à ma
  bande » publie avec `{ action: "publier", …, bande }` : relue et contrôlée comme les autres, mais rangée dans
  `bande/films/<id>/` sans ligne dans `clik_videos_figurines` (ni le fil, ni le compte des vidéos du jour), puis posée en
  message du salon (`envoyerFilmABande`). Le retour du studio rouvre le salon (`/collection?salon-bande=1#groupes`).
  On peut toujours envoyer une des siennes déjà dans le fil.
- **Pas encore** : la transcription des vocaux, le bandeau qui résume l'absence en une phrase, signaler depuis « ⋯ ».

## L6, le générique de la bande, dans le code (5 décembre 2026)

Maquette validée par le propriétaire le 5 décembre 2026 : https://claude.ai/artifact/8rKNkCj6y3HuLZPBF3Prob (décision 7
de `suite.md` : « façon série, chacun surgit avec son prénom et l'étiquette qu'il a choisie »).

- **Le plan** (`src/lib/direct/generique-bande.ts`, pur) : ceux qui ont dit oui (pas partis), dans l'ordre de leur oui,
  moi en dernier (« TOI ») ; chacun son fond, le mien rose ; « Mon prénom seul » : le prénom, sans étiquette. Puis
  « LA BANDE » : les têtes qui sautent, la passion commune (`passionDuGenerique`). 1,3 s par personne, 2,8 s pour
  « LA BANDE » : environ 8 s à quatre. Sans musique (un jingle seulement si le propriétaire fournit le fichier).
- **Quand il se joue** (`planDuGenerique`) : tout seul à ma première entrée dans le salon (le générique entier) ; ensuite,
  si quelqu'un a dit oui depuis, son entrée seule (« ＋ Nouveau dans la bande »), puis « LA BANDE » au complet ; sinon rien.
  Ce téléphone retient qui était dans le dernier générique vu (`localStorage` `clikme-generique:<bande>`) ; s'il ne peut
  rien retenir (navigation privée), le générique ne se joue pas tout seul, pour ne pas revenir à chaque entrée.
  « 🎬 Le générique », en haut du salon, le rejoue en entier ; « Passer » (ou Échap) l'arrête.
- **L'ordre du oui** (`bande-serveur.ts`) : `ouiLe` dans `bande/accords/<id>/<q>.json`, posé au premier oui (ou au retour
  après avoir quitté), qui ne bouge plus ensuite (changer d'étiquette ne le change pas) ; une fiche d'avant le lot le prend
  de sa date. `MembreBande.ouiLe` le donne à l'écran.
- **« 🎬 Teddy rejoint la bande »** : un nouveau oui, quand quelqu'un est déjà dans le salon, écrit un message `arrivee`
  (par le serveur, une seule fois) ; le salon le montre au milieu de l'historique avec l'étiquette du moment
  (« 🎬 Teddy rejoint la bande · Le fou rire », « 🎬 Tu rejoins la bande » chez lui), 🎬 s'envole au-dessus de sa tête, et
  Messages dit « Teddy · 🎬 rejoint la bande ».
- **« 🏷️ Mon étiquette »** (`generique-bande.tsx`, `FeuilleEtiquette`) : la liste du lot L5, la mienne cochée ; un toucher
  en change (`POST { action: "bande", reponse: "etiquette" }`), « ✓ « … » · au prochain générique ».
- **Essais** : `scripts/verifier-bande.mjs` (l'ordre, les plans, les phrases), `scripts/navigateur/generique-bande.mjs`
  (Elodie : le générique à sa première entrée, rien à la deuxième, « 🎬 Le générique », « Passer », son étiquette ; Teddy
  dit oui plus tard : son entrée seule chez Elodie, le générique entier chez lui).
