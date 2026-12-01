# 🔎 L'audit UX du 28 novembre 2026, et ses corrections

Demandé par le propriétaire le 28 novembre 2026 : « agis comme un auditeur UX/UI senior, un Product Manager exigeant et un
testeur QA […] teste réellement et intégralement mon application comme le ferait un véritable utilisateur, en
commençant par la création de compte ». Puis, sur le rapport : « Oui, continue l'audit » (attaquer les priorités).

## 1. Comment il a été fait

- **En production** (www.clikme.fr), avec un compte de test à part, « Testeur » (Bordeaux), dans un navigateur sans
  écran séparé de la session du propriétaire : un iPhone 14 émulé, puis un ordinateur (1366 × 860).
- Le selfie : une illustration de visage fictive (jamais le visage d'une vraie personne).
- Ce qui n'a pas pu être vu : la lecture des vidéos (le lecteur YouTube et ses serveurs vidéo étaient bloqués dans la
  session), la carte d'Autour (ses tuiles aussi), le code reçu par e-mail (pas de boîte), tout ce qui demande un second
  compte (proches, messages, visites). Rien n'a été écrit dans les salons et les groupes publics.
- Le compte « Testeur » existe toujours ; son réglage « Ma figurine peut réapparaître dans les salons » est coupé.

## 2. Le rapport, en bref (note : 6/10)

**Ce qui porte la note** : la figurine sculptée en 41 s (bluffante) ; le grand moment dans un salon (au niveau de
TikTok) ; la vitesse une fois le serveur réveillé (environ 1 s pour le fil et pour entrer dans un salon) ; une console
sans erreur.

**Ce qui la retient** :

- la bienvenue de Pablito : 43 s au minimum avant le bouton, sur l'univers commun et l'étagère, plus sur le produit
  d'aujourd'hui (Découvrir, salons, réactions) ; aucune entrée « J'ai déjà une figurine » ;
- la fin de l'inscription : trois feuilles en cascade, dont l'humeur ouverte sous le choix de la pièce (un toucher sur
  « Joie » partait dans une pièce invisible) ; « tes proches t'écrivent un mot » sans un seul proche ; des boutons sous le
  bas de l'écran ;
- le fil : la scène du salon écrasée (« Ta place » coupée), la consigne posée dessus, « Quoi de neuf ? » vide qui mange le
  premier écran, dix salons vides sur douze ; un premier chargement de 7,4 s (serveur endormi) ;
- le salon : la barre « Réagis » sous le bas de l'écran d'un iPhone 14 ; l'image du moment en 7,8 s ;
- la confiance : ni « Se déconnecter » ni « Supprimer mon compte » ; « Lien copié » muet ; le champ e-mail coupé ; deux
  questions d'âge ; une page d'inscription dans un autre design ; une page 404 des commerçants ; pas d'écran hors ligne.

## 3. Les cinq priorités, et leurs lots

L'avis du propriétaire sur le rapport (section 6) : les quatre lots 2 à 5 sont tous de priorité « très élevée » ; le lot 5
ne passe pas après les autres (la déconnexion et la suppression du compte manquent bel et bien) ; le lot 1 est « validé
sous réserve » tant qu'il n'est pas vérifié en production, sur les principaux parcours et appareils.

| Lot | Contenu | État |
| --- | --- | --- |
| 1 | La fin de l'inscription sans accroc (sections 4 et 5, PR #352) | ✅ fait, vérifié en production sur un iPhone SE et un Pixel 7 (section 11) |
| 5 | La confiance : se déconnecter, supprimer son compte (vraiment : ses données et ses images), la confidentialité (section 10) ; puis (lot 5b) « Lien copié ✓ », le champ e-mail, une seule question d'âge, l'inscription dans le design de l'appli, la 404 de l'appli | ✅ 5a fait (section 10, PR #353) ; ✅ 5b fait (section 12, PR #354), sauf l'inscription dans le design de l'appli, avec le lot 2 |
| 3 | Le fil et les salons vides : un problème d'activité, pas d'affichage (section 7) ; puis la place aux figurines, plus rien de coupé ni posé sur la scène, « Quoi de neuf ? » masqué quand il est vide, un squelette de chargement | remplacé par le nouveau fil de Découvrir (section 13) : maquette validée le 28 novembre 2026, lots FV1 à FV3 (PR #356 à #358), ouvert à tous au lot FV4 |
| 4 | Le salon : aucune interaction cachée — la barre de réactions visible dès l'arrivée ; « Touche pour le son » / « Pause » sur ordinateur ; l'image du moment préparée pendant le grand moment (section 8 : 12 s d'attente côté serveur) | ✅ fait (section 14) |
| 2 | La bienvenue, conçue autour de la vraie promesse de ClikMe (section 7) : le bouton dès la première seconde, « J'ai déjà une figurine » ; décidé le 29 novembre 2026 : une démo muette de l'appli (section 15) | ✅ fait (section 15) : le fil, la vidéo à huit, les figurines entre elles, la fiche, l'envoi sur WhatsApp ; maquette validée : https://claude.ai/artifact/R67u7nGnvyLxxAi42EuXmB ; reste l'inscription dans le design de l'appli |

Trois décisions restaient au propriétaire (pas des bugs) : repousser l'humeur du jour après la première visite ; « Mes
proches seulement » par défaut sans poser « Qui peut venir voir ta pièce ? » ; une vraie étape « Inviter un proche » à la
fin de l'inscription. Il les a confiées (« fais ce que tu penses qui est le mieux ») : elles sont tranchées et faites au
lot 1 (section 5).

## 4. Le lot 1 : la fin de l'inscription sans accroc (validé sous réserve)

- **L'humeur attend que la maison soit installée** : tant que la maison n'est pas lue, que sa première pièce est à
  choisir, ou que « Qui peut venir voir ta pièce ? » est posée, la feuille « Comment tu te sens aujourd'hui ? » ne s'ouvre
  pas (`useMaisonQuiSInstalle`, `maison-catalogue.tsx` ; `ma-collection.tsx`). Si quelque chose passe devant pendant
  qu'elle est ouverte, elle se cache et revient après (`rituel.tsx`). Elle attend aussi 1,2 s que la page soit posée
  (`REPIT_MS`), et vérifie de nouveau chaque fois que la voie se libère ; elle ne revient ni après « Pas maintenant », ni
  une fois l'humeur dite. L'ordre est donc : la pièce, la porte, puis l'humeur — une feuille à la fois.
- **« Les figurines de tes proches t'écrivent un mot… »** : seulement avec au moins un proche (`attente`,
  `rituel-serveur.ts`). Sans proche : « Quand tu auras des proches sur ClikMe, leurs figurines te laisseront un mot ».
- **Le bouton grisé dit ce qui manque** : sous « Créer ma figurine », « Il manque : ton selfie, ton prénom, ta ville,
  « C'est bien moi », « J'ai 15 ans ou plus ». » (`nouvelle-figurine.tsx`).
- **« 🏠 Choisis ta pièce » se voit sans défiler** : après « C'est moi ! », il reste en bas de l'écran (collé), et la
  figurine est moins haute (58 % de l'écran au plus).
- **Les essais** :
  - `navigateur/choisis-ta-piece.mjs` (Zoé, l'interrupteur allumé, sa figurine prête, l'humeur pas encore dite sur ce
    téléphone) : le bouton visible sans défiler ; pendant « Choisis ta pièce », pas de feuille de l'humeur ; « Qui peut
    venir », seule ; puis l'humeur ; « Joie » arrive à l'humeur ; jamais « t'écrivent un mot » sans proche. Sur l'ancien
    code, il échoue là où était le bug (la feuille de l'humeur ouverte sous le choix de la pièce).
  - `navigateur/nouvelle-figurine.mjs` : « Il manque : … », puis plus rien quand tout est rempli.

## 5. Le lot 1, suite : les trois décisions de l'inscription (confiées par le propriétaire)

- **Pas d'humeur du jour le jour de l'inscription.** Ce téléphone retient le jour de sa première figurine validée
  (`CLE_INSCRIT_LE` = `clikme-inscrit-le`, posé à « C'est moi ! », `nouvelle-figurine.tsx` ; le premier jour gardé :
  refaire sa figurine ne le change pas). Ce jour-là, la feuille « Comment tu te sens aujourd'hui ? » ne s'ouvre pas
  d'elle-même (`rituel.tsx`) ; la carte « Ton humeur » de « Quoi de neuf ? » l'ouvre toujours. Elle viendra le
  lendemain, au bon moment : quand il y a une raison de revenir.
- **« Qui peut venir voir ta pièce ? » quitte l'inscription.** D'office, ses proches seulement. La question vient quand
  sa pièce reçoit sa première chose (de 0 à 1), précédée de « Ta pièce commence à se remplir. », et seulement s'il n'a
  jamais répondu (`porteChoisie` dans `MaMaisonVue`, `porteDeLaMaison`, `ma-maison-serveur.ts` ; `QuestionPorte
  apresAjout`, `maison-catalogue.tsx`). À l'inscription, la pièce est vide : on ne demande pas qui peut venir voir rien.
- **Une vraie dernière étape « Tes proches ».** Le chemin de la bienvenue l'annonçait (« Ton selfie › Ta figurine › Ta
  pièce › Tes proches »), elle n'était jamais venue. Juste après « Je m'installe ici » : « Étape 4 sur 4 · 💬 Dernière
  étape : tes proches », son lien de proche (celui du carnet), « 📲 Inviter sur WhatsApp », « 🔗 Copier mon lien » (qui
  dit « ✓ Lien copié »), « Plus tard » (qui devient « C'est bon » une fois le lien parti) — `DerniereEtapeProches`,
  `ajouter-chez-moi.tsx` ; `PHRASES_TES_PROCHES`, `ma-maison.ts`. Pendant cette étape, l'humeur attend aussi
  (`useMaisonQuiSInstalle`).
- **L'ordre, désormais** : la figurine, « 🏠 Choisis ta pièce », « Je m'installe ici », « Tes proches » — et c'est tout
  pour le premier jour.
- **Les essais** :
  - `navigateur/choisis-ta-piece.mjs` : Léa et Marc, « Tes proches » après le premier choix, sans « Qui peut venir » ;
    Zoé, « Tes proches » seule (l'humeur attend derrière) ; le jour de l'inscription, pas d'humeur après « Plus tard » ;
    un autre jour, l'humeur s'ouvre, sa maison installée, et « Joie » arrive bien à l'humeur.
  - `navigateur/ma-maison-catalogue.mjs` : « Étape 4 sur 4 », le lien WhatsApp (avec `proche=`), « ✓ Lien copié » (le
    lien bien dans le presse-papiers), « C'est bon » ; puis sa première chose (un livre) : « Ta pièce commence à se
    remplir. » « Qui peut venir voir ta pièce ? » ; la deuxième : plus de question.
  - `navigateur/nouvelle-figurine.mjs` : « C'est moi ! » retient le jour de l'inscription sur ce téléphone.

## 6. L'avis du propriétaire sur le rapport (28 novembre 2026)

« Un audit solide, mais encore incomplet. » Ce qu'il demande en plus :

- **La promesse, avant l'interface** : un nouvel utilisateur comprend-il vite pourquoi ClikMe est différent, et ce qu'il
  peut y faire (les salons vidéo, les rencontres autour des passions, les groupes, les discussions attachées aux vidéos,
  les réactions et les échanges entre figurines) ? « Une application peut être techniquement parfaite et perdre ses
  utilisateurs si ceux-ci ne comprennent pas pourquoi ils devraient revenir. »
- **Les salons vides** : un problème central, pas une correction visuelle — éviter de donner l'impression que ClikMe est
  vide quand peu de monde est connecté (section 7).
- **La performance**, mesurée plusieurs fois et décomposée : serveur, images, réseau, lecteur vidéo (section 8).
- **Une note étayée par une grille** (section 7).
- **Une deuxième phase** : les parcours social, vidéo et confiance, et les cas d'erreur ; puis **un audit de la
  fidélisation**, en cinq questions (section 9). Y intégrer les vidéos du jour, les discussions et les groupes, sans
  tester ce qui n'est pas encore développé.
- **L'ordre** : terminer les corrections de fiabilité et d'ergonomie, puis l'audit de la découverte et de la fidélisation.

## 7. La promesse, les salons vides, et la grille de notation

**La promesse, telle que le premier audit l'a vue** : la bienvenue (43 s au moins) parle de l'univers commun, des
endroits secrets et de l'étagère — le produit d'avant. Rien, dans les trente premières secondes, ne dit « on regarde des
vidéos ensemble, nos figurines réagissent, on se retrouve autour de ses passions ». Le premier écran après l'inscription
est Ma maison, pas les salons. Verdict provisoire : **la promesse d'aujourd'hui ne se découvre pas en moins de 30 s**. Le
lot 2 la met au premier plan ; la vérification se fera avec la question 1 de la section 9.

**Les salons vides, ce qu'on sait déjà** :

- dans un salon, la salle est « toujours remplie » depuis le 27 novembre (#347) : ceux qui ont vu la vidéo avant moi
  s'assoient, avec leurs vraies réactions à leur seconde (sept jours, rien d'inventé) ;
- mais **sur sa carte du fil, le même salon se dit vide** (« Sois le premier », ou les traces des dernières 24 h, #276).
  Le fil annonce un désert, la salle est pleine : c'est le fil qui ment par omission ;
- **trois sortes de salons, à distinguer partout** : 🔴 **en direct** (du monde maintenant : on le rejoint en cours) ;
  📅 **programmé** (le rendez-vous d'un groupe à une heure, « Mes groupes » : « ce soir, 21 h ») ; 🛋️ **permanent** (le
  salon d'une passion, toujours ouvert, avec ceux qui y sont passés) ;
- **l'ordre** : en direct d'abord, puis les rendez-vous qui approchent, puis les salons permanents les plus vivants (le
  plus de réactions récentes) ; jamais les mots « vide » ni « personne » ; des chiffres vrais (« 12 réactions
  aujourd'hui »), les figurines de ceux qui y sont passés, ses proches d'abord ;
- la limite honnête : le design ne crée pas l'activité, et la règle « rien d'inventé » tient. Il montre toute l'activité
  qui existe vraiment (passée, à venir, celle de ses proches), au lieu de seulement « maintenant ».

Le lot 3 commence par une maquette de ces cartes, à faire valider.

**La grille de notation** (la note sur 10 de chaque critère, appuyée sur des faits observés ; la note globale est la
moyenne pondérée des critères testés, et dit quelle part du poids a été testée) :

| Critère | Poids | Premier audit | Ce qui fonde la note |
| --- | --- | --- | --- |
| 1. Comprendre la promesse en moins de 30 s | 15 | 3 | la bienvenue sur le produit d'avant ; 43 s avant le bouton |
| 2. L'inscription et la figurine | 10 | 6 | la figurine en 41 s, bluffante ; trois feuilles en cascade à la fin (lot 1) |
| 3. La première impression : un lieu vivant | 15 | 4 | dix salons « vides » sur douze ; la scène écrasée ; « Quoi de neuf ? » vide |
| 4. Le cœur : regarder et réagir ensemble | 15 | 7 | le grand moment au niveau de TikTok ; « Réagis » sous le bas de l'écran ; l'image du moment lente |
| 5. Le social : proches, messages, visites | 10 | non testé | il faut deux comptes (section 9) |
| 6. Une raison de revenir le lendemain | 10 | non testé | section 9, question 4 |
| 7. Retrouver personnes, vidéos, discussions | 5 | non testé | section 9, question 5 |
| 8. La vitesse | 5 | 6 | 1,4 s réveillé, 10,2 s endormi (section 8) |
| 9. La fiabilité : erreurs, hors ligne, cas limites | 5 | 6 | console propre ; pas d'écran hors ligne ; une 404 |
| 10. La confiance : compte, données, sécurité | 10 | 2 | ni déconnexion ni suppression du compte ; deux questions d'âge |

Appliquée au premier audit : **4,7 / 10, sur 75 % du poids** (les critères 5 à 7 n'ont pas pu être testés). Le « 6/10 »
du rapport était donc généreux. La même grille servira à chaque audit, pour suivre la note dans le temps.

## 8. La performance, mesurée et décomposée (28 novembre 2026, 12 h)

En production, iPhone 14 émulé, le compte « Testeur ». Le cache du navigateur est coupé, sauf pour « en revenant ».
Script : `e30-perf.mjs` (outils de l'audit, hors du dépôt). **Une réserve** : cette session sort sur Internet depuis les
États-Unis (le CDN qui répond est celui de Cleveland, `cle1`) ; un aller-retour y coûte 113 ms en médiane (5 mesures).
Depuis la France, chaque requête serait plus rapide d'environ 70 à 90 ms. Les fonctions tournent bien à Dublin (`dub1`),
à côté de la base (#336).

| Situation | Mesures | Médiane | D'où vient l'attente |
| --- | --- | --- | --- |
| Le fil, serveur endormi | 10,2 s (1 mesure, le premier tour) | — | **le serveur** : les 13 appels de la page démarrent à froid, 1 à 3,5 s d'attente chacun ; la page elle-même est servie en 24 ms |
| Le fil, serveur réveillé | 1,37 · 1,40 · 1,40 · 1,50 s | 1,4 s | **le serveur** : `fil-decouvrir` répond en 0,9 à 2,6 s (le plus lent, et le plus variable) ; les images sont déjà en mémoire (moins de 50 ms) |
| Le fil, en revenant | 0,65 · 0,75 · 0,80 s | 0,75 s | — |
| Entrer dans un salon | 3,8 · 3,4 · 4,9 · 3,1 s | 3,6 s | **le téléphone** : les données arrivent en moins de 0,8 s, les images en quelques ms ; le reste se passe dans la page (à suivre avec `?chrono=1`) |
| L'image du moment | 13,9 · 8,8 · 8,3 s | 8,8 s | **le serveur** : sa fabrication (`POST /api/direct/moment`) prend 11,9 s à froid, 6,9 s réveillé, étape après étape (la figurine, l'image 1080 × 1920, trois dépôts) ; puis **l'image** : un PNG de 2,2 Mo (1,1 à 1,5 s) |
| La pastille « Envoie ta réaction » | 3,3 s, à chaque fois | — | voulu : elle arrive à la fin du grand moment (#339) |
| Le lecteur YouTube | non mesuré | — | les vidéos (googlevideo.com) sont bloquées dans cette session |

**Ce qu'il faudrait faire, par ordre d'effet** :

1. **Le réveil** (10,2 s → environ 1,5 s ; la première moitié faite, section 13) : garder les fonctions de l'accueil éveillées (un appel toutes les cinq minutes),
   et ne lancer au premier écran que ce qu'il montre (le fil d'abord ; l'activité, les groupes, la pièce, la télé du jour
   ensuite).
2. **L'image du moment** (8,8 s → moins de 2 s) : la fabriquer dès le « 😂 », pendant le grand moment (le lot 4), faire les
   dépôts en même temps, et l'envoyer en JPEG (environ dix fois plus léger que le PNG).
3. **L'entrée au salon** (3,6 s) : trouver ce qui attend dans la page.
4. **`fil-decouvrir`** (0,9 à 2,6 s réveillé) : voir ce qui le rend lent et variable.

Une seule mesure à froid : on ne peut pas endormir le serveur à la demande. Elle sera refaite au début de chaque audit.

## 9. La suite : la phase 2, puis l'audit de la fidélisation

**L'ordre** : fusionner le lot 1 → le vérifier en production → la phase 2 (des bugs plus graves que les finitions peuvent
en sortir) → les corrections (lot 5, lot 3, lot 4, lot 2, et ce que la phase 2 aura trouvé) → l'audit de la fidélisation.

**Le lot 1 en production, sur trois appareils** : deux nouveaux comptes de test, créés par la vraie inscription, sur un
iPhone SE (petit écran) et un Android (Pixel 7) ; plus le compte « Testeur » sur l'iPhone 14. Ces comptes servent ensuite
à la phase 2.

**Les règles de la phase 2** (des comptes de test, en production, au milieu de vrais utilisateurs) : « Ma figurine peut
réapparaître dans les salons » coupé sur chacun ; rien d'écrit dans les cercles publics (🌍 Tous, les groupes ouverts) —
les messages, les commentaires et les réponses se testent entre comptes de test (👯 Mes proches) ; dans les salons,
seulement entrer, réagir et sortir. Les comptes de test seront supprimés avec la suppression du compte, une fois le lot 5
fait : ce sera son premier essai.

**Les parcours de la phase 2** (le parcours idéal, puis ses cas d'erreur) :

- **Social** : deux comptes deviennent proches (le lien, WhatsApp, le carnet) ; un message envoyé, reçu, relu ; la visite
  de la maison de l'autre ; « Qui peut venir voir ta pièce ? » et « Qui peut entrer » (vérifier ce que voit un inconnu) ;
  rejoindre un salon à deux ; le quitter, et ce qui reste accessible.
- **Vidéo** : une vidéo regardée jusqu'au bout, dans la mesure du possible depuis cette session (googlevideo.com est
  bloqué : à autoriser, ou à faire sur un vrai téléphone) ; les réactions ; un commentaire publié entre proches ; les
  réponses, et leur persistance ; reprendre la discussion après avoir quitté le salon (Activité, la cloche 🛎️) ; le
  rattrapage d'une séance ratée.
- **Confiance** : la déconnexion, la suppression du compte, le blocage et le signalement (le signalement existe dans les
  discussions des vidéos) ; ce qu'on voit sans être connecté (les liens publics des moments, les maisons) ; sans réseau.
- **Les cas d'erreur** : le réseau coupé au milieu d'une action, un réseau lent (3G simulée), le micro ou l'appareil photo
  refusés, un selfie refusé, le double toucher, le retour arrière, la session expirée, les textes très longs ou vides.

**L'audit de la fidélisation, en cinq questions** (chacune avec sa méthode et sa mesure) :

1. **La valeur en moins de 30 s ?** Les 30 premières secondes filmées, image par image ; ce qui est dit et montré,
   comparé aux cinq piliers (salons vidéo, passions, groupes, discussions des vidéos, réactions des figurines). Un vrai
   test demande de vraies personnes : un protocole court, pour cinq personnes de l'entourage du propriétaire (« à quoi
   sert cette appli ? », « qu'est-ce que tu ferais ensuite ? »).
2. **Trouver un salon intéressant, et des personnes avec qui partager une vidéo ?** Le temps et le nombre de touchers,
   de l'arrivée jusqu'à un salon de sa passion, puis jusqu'à quelqu'un à qui envoyer une vidéo.
3. **Aucun salon actif ?** Le même parcours à une heure creuse (entre 4 h et 6 h), en production ; et en local, avec zéro
   activité.
4. **Une bonne raison de revenir le lendemain ?** Les comptes de test, le lendemain : ce qui les rappelle (les
   notifications, l'humeur et les mots des figurines, la télé du jour, le rendez-vous d'un groupe, une réponse dans une
   discussion), et ce qui a changé.
5. **Retrouver les personnes, les vidéos et les discussions de la veille ?** Le nombre de touchers pour chacune
   (« 📼 Revoir », Activité, les proches, les groupes).

**Ce qui entre dans cet audit, et ce qui n'y entre pas** : il porte sur ce qui existe dans l'appli. Les vidéos du jour
(la sélection des salons, « Ma télé du jour », « Ma vidéo du jour » des groupes), les discussions attachées aux vidéos et
« Mes groupes » y entrent. Les « familles ClikMe » aussi : le propriétaire, le 28 novembre 2026, « Les familles c'est
mes groupes ».

## 10. Le lot 5 : se déconnecter, supprimer son compte, la confidentialité

Le propriétaire, le 28 novembre 2026, sur les choix proposés : « Oui, ces choix me vont, commence le lot 5 ».

- **« Mon compte »**, dans la page Moi (`mon-compte.tsx`, `page-moi.tsx`) : « 🛡️ Confidentialité », « 🚪 Se
  déconnecter », « 🗑️ Supprimer mon compte ».
- **Se déconnecter** (`POST /api/direct/mon-compte { action: "deconnecter" }`) : ce téléphone oublie sa figurine (le
  cookie, et tout ce qu'il retenait de ClikMe, `clikme-…`), puis l'accueil.
  - Figurine sauvegardée (une adresse prouvée) : « Pour revenir, touche « J'ai déjà une figurine » : on t'enverra un
    code à h…@… ».
  - Pas sauvegardée : « Ta figurine n'est pas sauvegardée. Sans adresse e-mail, tu ne pourras plus la retrouver… » ;
    « 🔒 Sauvegarder d'abord » (dans la même feuille), ou « Me déconnecter quand même ».
- **Supprimer mon compte** (`POST /api/direct/mon-compte { action: "supprimer", confirme: true }`,
  `supprimer-compte-serveur.ts`) : ce qui part, « C'est définitif », la case « Je comprends que c'est définitif » (le
  bouton reste grisé sans elle), puis « Ton compte est supprimé. Merci d'être passé par ClikMe. » et l'accueil. Définitif
  et immédiat, en deux temps :
  1. **tout de suite** : il quitte les listes de ses proches (dans les deux sens), qui gardent sept jours « Léa a supprimé
     son compte : votre conversation n'existe plus. » en haut de leurs conversations ; leurs conversations (les messages
     des deux) ; son lien de proche ; son dossier (selfie, figurine, maison, humeur…) ; sa maison privée ; ses lignes dans
     la base, puis son compte (le reste part en cascade) ;
  2. **le balayage** des espaces partagés, juste après la réponse, puis chaque nuit à 3 h 20 UTC jusqu'au bout
     (`/api/cron/comptes-supprimes`) : tout fichier dont le nom le désigne (son identifiant, sa clé de profil, sa marque
     courte) — ses mots et écrits sous les vidéos, ses passages dans les salons (« toujours rempli » ne le rassoit plus),
     ses places dans les groupes, ses figurines posées « Autour »… — et ses moments partagés (la fiche lue). Les dossiers
     des autres habitants ne sont pas parcourus. Un témoin sans donnée personnelle (`comptes-supprimes/<id>.json`) garde
     où le balayage en est, et part à la fin.
  - L'ancien « Tout supprimer » du Direct (`DELETE /api/direct/donnees`) fait désormais la même suppression complète (il
    n'effaçait que la ligne du compte).
- **La confidentialité** (`/collection/confidentialite`) : la seule politique en ligne (`/legal/privacy`) était celle de
  Popey Academy (février 2026), sans un mot des selfies, des figurines ni des mineurs. La page ClikMe dit, sans jargon,
  ce qui est gardé, pourquoi, qui le voit (dont les services : Vercel, Supabase, OpenAI et Google Gemini, ElevenLabs,
  Resend, YouTube), combien de temps, les plus jeunes, les droits et comment tout effacer. **Texte légal : relu et validé
  par le propriétaire avant la fusion** (le responsable et l'adresse de contact viennent des mentions légales).
- **Les essais** :
  - `essai-mon-compte-route.mjs` : sans la case, rien ; « Se déconnecter » (le cookie part, le compte reste) ; la
    suppression (son dossier, son lien, leur conversation, ses lignes ; Hugo ne l'a plus, dans aucun sens, et voit
    l'avis ; ses fichiers et ceux de Zoé restent) ; le balayage (ses mots, écrits, passage au salon, place de groupe,
    figurine posée, moments — tout ce qui est à Zoé reste ; le témoin part).
  - `navigateur/mon-compte.mjs` : « Mon compte » dans Moi ; Léa (pas sauvegardée) prévenue, « Sauvegarder d'abord »,
    « Annuler » ; Hugo (sauvegardée) se déconnecte (cookie et `clikme-…` partis, l'accueil, son compte gardé) ; Zoé
    supprime son compte (le bouton grisé sans la case ; « Ton compte est supprimé » ; plus de compte ni de figurine ;
    l'accueil) ; la page « Confidentialité ».
- **Restent pour le lot 5b** (une PR à part) : « Lien copié ✓ » partout, le champ e-mail coupé, une seule question
  d'âge, l'inscription dans le design de l'appli, la page 404 de l'appli, un écran hors ligne.

## 11. Le lot 1, vérifié en production (28 novembre 2026, 12 h 45)

Deux vraies inscriptions, avec deux nouveaux comptes de test (« Testeuse » sur un iPhone SE de 320 × 568, « Testine »
sur un Pixel 7 de 412 × 839 ; « Ma figurine peut réapparaître dans les salons » coupé sur les deux). Script :
`e32-lot1.mjs` (outils de l'audit, hors du dépôt).

| Ce qui est vérifié | iPhone SE | Pixel 7 |
| --- | --- | --- |
| Plus de « Il manque » une fois tout rempli | ✅ | ✅ |
| La figurine sculptée | ✅ 39 s | ✅ 38 s |
| « 🏠 Choisis ta pièce » visible sans défiler | ❌ coupé (555 pt sur 568) → corrigé ici | ✅ |
| Le jour de l'inscription retenu | ✅ | ✅ |
| Pas de feuille de l'humeur sous « Choisis ta pièce » | ✅ | ✅ |
| « Je m'installe ici » visible sans défiler | ✅ | ✅ |
| « Tes proches » seule, ses trois boutons à l'écran, le lien WhatsApp, « ✓ Lien copié » | ✅ | ✅ |
| Pas d'humeur d'elle-même le jour de l'inscription | ✅ | ✅ |
| Rien ne déborde, aucune erreur | ✅ | ✅ |

**Le bouton coupé sur le petit écran** : le bouton « collé » ne collait jamais, parce que la page
(`overflow-x: hidden`) était devenue son propre conteneur de défilement. `overflow-x: clip` coupe sans défiler
(`nouvelle-figurine.tsx`) ; vérifié en production en l'injectant dans la page : le bouton reste entre 504 et 556 pt.
En ligne avec le lot 5 (#353), revérifié sur l'iPhone SE, sans rien injecter : le bouton entre 504 et 556 pt sur 568. **Le lot 1 est fait.**

## 12. Le lot 5b : les petits riens de la confiance

- **« Lien copié » se voit** : « ＋ Nouveau », « Ajouter un proche » fermait sa feuille et copiait le lien sans rien dire
  (le « Lien copié ✓ » s'affichait dans la feuille fermée). Maintenant : « ✓ Lien copié : colle-le dans WhatsApp ou un
  SMS », par-dessus la page (`proches.tsx`).
- **Le champ e-mail** de « Ne perds jamais ta figurine » : coupé à côté de son bouton, il prend toute la largeur, le
  bouton dessous (`connaitre.tsx`).
- **Une seule question d'âge** : à l'inscription, « Ton âge » — « J'ai 15 à 17 ans » ou « J'ai 18 ans ou plus » (« ClikMe
  est ouvert à partir de 15 ans ») — au lieu de la case « J'ai 15 ans ou plus », puis « Avant d'entrer dans les salons :
  as-tu 18 ans ou plus ? » dans Découvrir. Ses 18 ans sont rangés dès l'inscription (`direSesDixHuitAns`,
  `nouvelle-figurine-serveur.ts`) : les salons, les discussions et les pièces ne les redemandent plus. (Un « 15 à 17 ans »
  ne devient pas « 18 ans » d'un toucher, comme avant.)
- **La page introuvable de l'appli** : une adresse inconnue sous `/collection` ou `/univers` montrait la page 404 des
  commerçants (fond blanc, « l'annonce que vous cherchiez »). Elle a maintenant celle de ClikMe, « Cette page n'existe
  pas », « Revenir à ClikMe » (`page-introuvable.tsx`) ; le code reste 404. Le proxy pose le chemin demandé
  (`x-clikme-chemin`, jamais repris du client), et la page 404 du site choisit son décor (`app/not-found.tsx`).
- **Pas de connexion** :
  - dans l'appli, quand le réseau tombe : « 📡 Pas de connexion : ClikMe reprend dès qu'elle revient. », en haut ; il part
    quand le réseau revient (`hors-ligne.tsx`) ;
  - l'appli installée (lancée depuis l'écran d'accueil) pose son service worker dès le lancement ; sans réseau, il montre
    « 📡 Pas de connexion » et « Réessayer » au lieu de l'écran d'erreur du téléphone (`collection-sw.js` : il ne met
    toujours rien en cache, il ne prend que l'ouverture d'une page, et seulement quand le réseau ne répond pas).
- **Reste, avec le lot 2** : l'inscription dans le design de l'appli (aujourd'hui crème et orange, l'appli prune et rose) —
  une maquette à faire valider, en même temps que la nouvelle bienvenue.
- **Les essais** : `navigateur/confiance.mjs` (la page introuvable, le bandeau, le service worker qui tient la page et
  laisse passer l'appli, « ✓ Lien copié », l'adresse sur toute la largeur) ; `essai-hors-ligne-sw.mjs` (le service
  worker lui-même, réseau en panne : « Pas de connexion » et « Réessayer » ; réseau qui répond : la vraie page ; le reste,
  pas touché — hors navigateur, parce que la coupure simulée par Playwright ne s'applique pas toujours à ses requêtes) ; `navigateur/nouvelle-figurine.mjs` (« Ton âge », « Il manque : …
  ton âge », ses 18 ans rangés) ; `navigateur/bascule-univers.mjs`.

## 13. La suite décidée le 28 novembre 2026 au soir : le réveil, puis le nouveau fil

**Le nouveau fil de Découvrir remplace le lot 3.** Le propriétaire n'aimait pas devoir entrer dans un salon puis en
ressortir, et trouvait la vidéo trop petite face aux figurines. La maquette du nouveau fil
(https://claude.ai/artifact/Pv2122zaPma4XMHEM6uprL) répond aux deux, et aux salons vides :
- on fait défiler les vidéos du jour, tous thèmes mélangés, avec un filtre par thème en haut ;
- chaque vidéo est son propre salon : en grand, avec les réactions et les mots des autres à leur seconde ;
- la salle se déplie d'un toucher.

**La règle de présence**, proposée par le propriétaire :
- on entre dans la salle en la dépliant, en réagissant ou en écrivant ; replier la salle ne fait pas sortir ;
- on sort en glissant à une autre vidéo (après quelques secondes), ou quand l'appli passe en arrière-plan ;
- ceux qui regardent sans entrer sont comptés, sans nom ni figurine : « 🔴 12 en direct », « 9 autres regardent, sans
  entrer » ;
- dans une salle qu'on a quittée, il ne reste que ses réactions et ses mots, rejoués à leur seconde (si « Ma figurine
  peut réapparaître » est allumé), jamais sa figurine assise.

**Ses cinq choix** (« Oui pour les cinq ») :
- les salons par thème sont remplacés par le fil ; on garde la séance entre proches et Mes groupes ;
- les vidéos partent sans le son, et une fois activé, le son reste pour la visite (à vérifier sur un vrai iPhone) ;
- la vidéo en pleine largeur par défaut, « ⤢ Plus grand » (recadrée en 4:5) au choix ;
- l'ordre : ce que ses proches ont aimé, puis ses passions, puis le plus regardé du jour, mélangés ;
- les vidéos en hauteur (Shorts) prennent tout l'écran.

**L'ordre de travail** : avant toute chose, deux petites choses indépendantes du fil : le réveil du serveur, et l'essai
YouTube. Puis le fil en trois lots :
- F1, les vidéos : le premier écran ne charge que le fil, le reste ensuite ;
- F2, la présence ;
- F3, la mesure : sans nom, pour chaque vidéo vue, qui déplie, qui réagit, qui écrit.

Il sera d'abord visible pour le propriétaire et les comptes de test. Ensuite viendront la bienvenue (lot 2, sa
démonstration montrera le nouveau fil), le salon (lot 4), puis la phase 2 et l'audit de la fidélisation, sur l'appli
telle qu'elle sera.

**Ouvert à tous le 29 novembre 2026** (lot FV4, `docs/univers/fil-videos.md`, section 8), après les lots F1 à F3
(PR #356, #357, #358). Avant de l'ouvrir, il a repris ce que l'ancien fil portait : « Quoi de neuf ? » et la surprise
d'une visite en haut, les séances des proches et un rendez-vous de Mes groupes entre les vidéos. `?fil=pieces` remet
l'ancien fil sur un téléphone, en secours. Le réveil garde désormais chaudes les routes du nouveau fil.

**Le réveil** (la section 8, point 1, sa première moitié). Toutes les cinq minutes, `.github/workflows/clikme-reveil.yml`
appelle une fois chaque route du premier écran. L'offre gratuite de Vercel n'accepte qu'une tâche par jour : c'est donc
GitHub qui appelle, comme pour les rappels de Mes groupes.
- **Les appels** partent sans cookie. Chaque route répond tout de suite qu'il n'y a pas de figurine sur ce téléphone,
  sans rien lire ni écrire pour personne. Seul compte le démarrage de sa fonction.
- **La réserve** : GitHub ne garantit pas l'heure exacte, et un passage peut arriver avec quelques minutes de retard.
- **La mesure à froid** sera refaite en production après la fusion, au début du prochain audit.
- **L'autre moitié** (ne charger au premier écran que ce qu'il montre) se fera avec le lot F1.
- **L'essai** `essai-reveil-route.mjs` lit la liste dans le fichier du travail, et fait les mêmes appels. Il vérifie que
  personne n'est reconnu, que rien n'est écrit dans la base, qu'aucun appel ne tombe en erreur, et que tous répondent en
  moins de 5 s.

**L'essai YouTube**. Le 28 novembre 2026, en CI, `navigateur/discussion-video.mjs` a échoué sur un message du lecteur
YouTube, chargé depuis Internet : « Permissions policy violation: compute-pressure is not allowed in this document. »
L'appli ne se sert jamais de cette permission. `duLecteurYouTube` (dans `navigateur/commun.mjs`) reconnaît les messages
du lecteur, à l'adresse de leur script ou à leur texte, et l'essai ne les compte plus comme des erreurs de l'appli. Les
autres essais qui comptent les erreurs de la console peuvent s'en servir, si le message revient chez eux.

## 14. Le lot 4 : le salon, sans interaction cachée (29 novembre 2026)

Ce que l'audit avait vu dans un salon : sur un iPhone 14, la barre « Réagis » sous le bas de l'écran ; sur un ordinateur,
« 🔊 Touche pour le son » sous ❚❚ Pause et ⏭ Vidéo suivante (`cap/25-pc-salon.png`) ; l'image du moment en 8,8 s.

**La barre de réactions, visible dès l'arrivée** (`salon-ouvert.tsx`, les styles) :
- sur un téléphone, dans un salon ouvert, les réactions flottent en bas de l'écran dès l'arrivée, comme sur un
  ordinateur. Le reste (les jeux, « Écris au salon ») reste dessous, en défilant ; la page garde de la place pour que
  rien ne passe sous la barre ;
- sur l'essai, le gradin sans décor est court et la barre tenait déjà ; avec le décor validé, plus haut, elle passait
  sous le bas de l'écran. Désormais, elle est en bas quel que soit le décor ;
- la séance entre proches n'est pas touchée : elle tient déjà dans l'écran sans défiler (26 novembre).

**Sur un ordinateur**, « 🔊 Touche pour le son » va en bas à gauche de la télé, ❚❚ Pause et ⏭ restent à droite. La note
du salon (« Tu t'assois… ») passe au-dessus de la barre du bas au lieu de la couvrir, sur un ordinateur comme sur un
téléphone.

**L'image du moment** (8,8 s → l'image est là au toucher ; `docs/univers/grands-moments.md`, section 8) :
- **préparée pendant le grand moment** : dès ma réaction, le salon demande l'image au serveur (un brouillon). Mon grand
  moment dure 3,3 s, puis la pastille « Envoyer ta réaction » reste 6 s : quand je la touche, l'image est prête, et la
  feuille la garde d'un appel ;
- **le serveur, plus rapide** : tout ce qui ne dépend de rien part ensemble ; la carte est dessinée sans la figurine,
  posée ensuite ; les dépôts partent ensemble ;
- **en JPEG** : environ 120 Ko au lieu d'un PNG de 2,2 Mo, servi tel quel. Le PNG passait en WebP au dépôt et redevenait
  un PNG de 2,2 Mo à chaque lecture.

En local, contre le faux Supabase : garder le brouillon prend 16 ms ; une image entière, environ 2 s ; sur iPhone,
l'image est dans la feuille moins de 2,5 s après le toucher (l'essai le vérifie). La mesure en production se fera avec
la phase 2.

**Les essais** :
- `essai-moment-brouillon-route.mjs` (nouveau) :
  - le brouillon ne se montre à personne (ni image, ni aperçu, ni page) et ne compte pas dans les vingt du jour ;
  - un seul brouillon par personne : le précédent s'efface ;
  - Hugo ne peut pas garder celui de Léa ;
  - une fois gardé : un JPEG de 1080 × 1920, sa figurine posée dessus, sa page, son aperçu, compté ;
  - sans brouillon, comme avant, en JPEG ; un moment d'avant garde son PNG ;
  - un brouillon de plus d'une heure ne se garde plus ; vingt par jour, toujours ; quarante brouillons par jour au plus.
- `navigateur/salons-ouverts.mjs` :
  - sur iPhone, les réactions en bas dès l'arrivée, la note au-dessus d'elles ;
  - touché deux fois : un seul brouillon ; l'image là moins de 2,5 s après le toucher, en JPEG ;
  - sur ordinateur, « Touche pour le son » et les commandes ne se croisent plus, la note ne couvre plus la barre.

## 15. Le lot 2 : la bienvenue, une démo muette de l'appli (29 novembre 2026)

**Les décisions du propriétaire** (29 novembre 2026) :
- « cette petite présentation doit être entièrement tournée vers une démo de l'application » : ce qu'on fait à partir
  d'une vidéo marrante, les figurines entre elles, le toucher sur une figurine et ce qu'il ouvre, l'envoi d'une réaction
  à un ami sur WhatsApp ;
- « fais défiler le fil d'actu : deux ou trois vidéos, swipe vers le bas, arrête-toi à la troisième et la démo commence » ;
- les figurines : la sienne, assise dans son fauteuil, et celles de l'essai du visage (`/admin/humain/visage`) — « ils
  sont d'accord » ; **sans voix** ;
- **une vraie vidéo** YouTube, lue sans le son ;
- « famille, c'est groupe » : la fin dit « 👥 Retrouve ton groupe » ;
- la fiche d'une figurine montre tout ce qu'elle ouvre : ses passions, les gestes, Je te mets au défi, Ajouter en proche,
  Voir sa maison, Ne plus voir, Signaler.

**Ce que voit un nouveau venu** (`app/collection/bienvenue-demo.tsx`, environ 37 s, jouée toute seule, un doigt qui
montre chaque toucher, une phrase de Pablito par étape, six points en haut) :
1. Pablito dans son fauteuil : « Salut ! Moi, c'est Pablito. Viens, je te montre. » ;
2. le fil : deux vidéos du jour passent, la troisième, « Entrer » ;
3. la vidéo, à huit : la vraie vidéo, sans le son, et le gradin ; au moment drôle, les têtes rient ou sursautent, les
   émojis jaillissent, des mots s'écrivent ;
4. les figurines entre elles : un 👏 qui s'envole d'un fauteuil à l'autre, un ❤️, des réponses ;
5. le toucher sur une figurine : sa fiche monte, « 👋 Coucou », elle répond ;
6. l'envoi : Pablito prend la scène, « Envoyer ta réaction à 0:0x », la feuille d'envoi (WhatsApp, Story, TikTok), le
   message part chez Sami, qui répond « Mdr 😂 j'arrive dans le salon ! » ;

puis « À toi ! Crée ta figurine et rejoins-nous. », ce qui l'attend (🎬 Regarde ensemble, 👥 Retrouve ton groupe, 📸
Partage tes moments), le bouton qui appelle, et « ↻ Revoir la démo ». « Passer », « Créer ma figurine » et « J'ai déjà une
figurine » sont là dès la première seconde. Le mouvement réduit : la démo s'arrête sur sa fin. Sur un ordinateur : au
milieu, à la taille d'un téléphone.

Tout ce qui s'y dit est écrit d'avance (`lib/direct/bienvenue-demo.ts`) : la démo ne se fait jamais passer pour une vraie
conversation.

**« J'ai déjà une figurine »** : la bienvenue s'en va, « Créer » s'ouvre avec « Retrouve ta figurine » déjà ouvert (son
adresse, puis le code à six chiffres).

**Les figurines et la vidéo** (`lib/direct/bienvenue-demo-serveur.ts`) :
- les figurines prêtes (découpées) de l'essai du visage, huit au plus, la sienne d'abord, **nommée « Pablito »** (son
  prénom de l'essai ne sort pas) ; leur corps, leur tête et leurs expressions passent par une route publique
  (`/api/direct/bienvenue-demo/image/<id>/<nom>`, en WebP, gardés une journée) — le nouveau venu n'a pas de compte ;
  **jamais une photo**, ni la figurine entière, ni ses repères ;
- la vidéo : celle que l'administrateur choisit sur `/admin/humain/visage` (« 👋 La démo de la bienvenue » : un lien
  YouTube, son début, la seconde du moment drôle), sinon la première vidéo animaux du jour de la sélection des 15-17 ans
  (on ne sait pas encore l'âge du nouveau venu), le moment drôle six secondes après ; elle part trois secondes avant ;
- le fil : deux autres vidéos du jour, de deux thèmes, puis celle de la démo ;
- **si la démo ne peut pas se jouer** (moins de trois figurines prêtes, pas de vidéo, le serveur muet), l'ancienne
  bienvenue la remplace ;
- **la revoir** : « ▶ Voir la démo » sur la page de l'essai du visage ouvre `/collection?demo=bienvenue` : la démo se joue,
  même pour qui a déjà sa figurine, sans rien retenir ni rien changer.

Une figurine effacée de l'essai peut rester visible un jour au plus dans la démo (les images sont gardées une journée).

**Les essais** :
- `essai-bienvenue-demo-route.mjs` (nouveau) : la démo vide sans personne ni vidéo ; la première vidéo animaux des
  15-17 ans (jamais la sélection des adultes), le fil de deux autres thèmes ; les figurines prêtes seulement, la sienne
  d'abord et nommée Pablito, leurs fichiers par la route publique, jamais une photo ; la route des images (le corps,
  420 points ; une expression, 260 ; tout le reste refusé) ; le réglage de l'administrateur seul (un lien illisible
  refusé ; watch, youtu.be, shorts, l'identifiant ; le début borné à dix minutes ; vide : retour aux vidéos du jour).
- `navigateur/bienvenue-demo.mjs` (nouveau, huit figurines d'essai, de simples formes de couleur) : les six étapes, le doigt
  sur « Entrer », la vraie vidéo sans le son, le gradin qui réagit, le geste qui s'envole, la fiche entière, Pablito en
  grand sans s'étirer, le message et la réponse de Sami, la fin ; « Revoir » ; « Passer », une seule fois ; « J'ai déjà
  une figurine » ; « Créer ma figurine » au milieu de la démo ; le mouvement réduit ; l'ordinateur ; rien ne déborde,
  jamais le mot interdit, aucune erreur.
- Les essais qui passent la bienvenue (`navigateur/commun.mjs`, `fermerPablito`) touchent aussi « Passer » de la démo.
  Sans figurines d'essai (le faux Supabase), l'ancienne bienvenue la remplace : `tuto.mjs` et les autres la voient
  toujours.

### 15 bis. Refaite dans le vrai fil (30 novembre 2026, le soir)

Le propriétaire, de la démo ci-dessus : « ça ne ressemble pas à la réalité qu'on a, qui est beaucoup mieux. Il faudrait
la refaire en mettant les figurines déjà créées dans le vrai fil d'actualité, à la troisième ou quatrième vidéo du jour,
et de là on les fait interagir avec leur figurine qui réagit réellement […] Peut-être faudra-t-il que Pablito soit dans
un rond quelque part et qu'il commente la scène dans des bulles de discussion au-dessus de lui, comme une BD. »

La démo (`app/collection/bienvenue-fil.tsx`, `lib/direct/bienvenue-fil.ts`) joue maintenant le **vrai** fil de Découvrir
(`FilVideos`, en mode `demo` : ni mémoire, ni réponse préchargée, ni « Quoi de neuf ? »), environ 32 s, sans le son :

1. Pablito, dans un rond en bas à gauche, se présente dans une bulle de BD (sa tête change avec ce qu'il dit) ;
2. le vrai fil des vidéos du jour défile tout seul : la deuxième, puis la troisième (celle de la démo), « 🔴 dedans » sur
   son bouton — « Sur celle-là, il y a du monde ! » ;
3. un doigt touche « 🛋️ Entrer » : la vraie salle, en plein écran, les figurines de l'essai du visage assises (pas Pablito,
   qui commente) ; « Toi » : une silhouette, sa place ;
4. au moment drôle (la seconde choisie par l'administrateur), leurs vraies têtes rient ou sursautent dans leur fauteuil
   (`AssiseVivante`, fil-videos.md section 20), les émojis passent sur la vidéo, un mot à sa seconde ; si la vidéo ne joue
   pas, leurs réactions arrivent quand même, en direct ;
5. ils se parlent : un mot au-dessus d'un fauteuil, un 👋 d'une figurine à l'autre ;
6. le doigt touche une figurine : sa vraie fiche (ses passions, les gestes, « Ajouter en proche ») ;
7. « À toi ! Crée ta figurine et viens t'asseoir avec eux. » : sa place brille ; « Créer ma figurine », « J'ai déjà une
   figurine », « ↻ Revoir ». « Passer » et « Créer ma figurine » sont là du début à la fin.

Ce que le fil demande au serveur pendant la démo reçoit les réponses du scénario (`scenarioDeLaDemo`, `salleDeLaDemo`) :
rien ne part au serveur, rien ne s'enregistre ; ce qui s'y dit est écrit d'avance. L'étape « envoyer sur WhatsApp » de la
démo d'avant n'y est plus (la démo reste courte, sur la salle). Revue depuis l'administration (`?demo=bienvenue`), l'appli
s'ouvre dessous sur « Messages » (le vrai fil ne joue pas en même temps).

**L'essai** : `navigateur/bienvenue-demo.mjs`, réécrit (le fil, la troisième vidéo, le doigt sur « Entrer », la salle en
plein écran, chaque figurine à sa place, leurs têtes qui rient, le mot, le 👋, la fiche, la fin, rien parti au serveur,
« Revoir », « Passer », `?demo=bienvenue`, le serveur muet, « J'ai déjà une figurine », « Créer ma figurine », l'ordinateur).

## 16. Le réveil et les rappels de Mes groupes, par Supabase (29 novembre 2026)

Le propriétaire : « le réveil par GitHub n'a tourné que deux fois cette nuit ; sans lui, la toute première ouverture
attend encore environ 5 s ». Vérifié dans GitHub :
- **le réveil** (`.github/workflows/clikme-reveil.yml`, « toutes les cinq minutes ») n'a fait que **trois passages** depuis
  sa création (le 28 à 23 h 39, le 29 à 3 h 55 et à 12 h 57, heure UTC) ;
- **les rappels de Mes groupes** (`clikme-groupes-rappels.yml`, eux aussi « toutes les cinq minutes ») n'ont fait que
  **dix passages en trois jours**. Un rappel part entre quinze minutes avant et trente minutes après l'heure : « 🔔 …
  commence dans 10 minutes » n'est donc presque jamais parti.

GitHub ne garantit pas ses tâches planifiées (sous charge, il en saute beaucoup) ; Vercel (offre gratuite) n'en accepte
qu'une par jour.

**La solution : c'est la base qui appelle le site** (`supabase/migrations/20261129160000_clik_reveil.sql`), avec deux
extensions de Supabase incluses dans l'offre gratuite, `pg_cron` (l'horloge) et `pg_net` (les appels, en arrière-plan) :
- **« clikme-reveil »**, toutes les 4 minutes : chaque route du premier écran, sans cookie — la même liste que le travail
  GitHub (l'essai `essai-reveil-route.mjs` vérifie qu'elles ne divergent pas) ;
- **« clikme-groupes-rappels »**, toutes les 5 minutes : la route des rappels, avec le secret des tâches planifiées lu dans
  le coffre de Supabase (Vault), jamais écrit dans le dépôt ;
- **« clikme-reveil-menage »**, chaque nuit : l'historique des passages de plus de 7 jours s'efface.

Les deux travaux GitHub restent en secours (un rappel déjà parti ne repart pas : la route s'en souvient).

**À faire par le propriétaire, une fois** (Supabase → SQL Editor) :
1. coller et lancer le fichier `supabase/migrations/20261129160000_clik_reveil.sql` (il se rejoue sans casser) ;
2. pour les rappels, coller cette ligne en remplaçant le texte entre guillemets par la valeur de `CRON_SECRET` (Vercel →
   Settings → Environment Variables) — elle reste dans Supabase :
   `select vault.create_secret('<la valeur de CRON_SECRET>', 'clikme_cron_secret');`
3. dix minutes plus tard, vérifier les passages :
   `select j.jobname, d.status, d.start_time from cron.job_run_details d join cron.job j using (jobid) order by d.start_time desc limit 10;`

Le coût : environ 4 600 appels par jour au site (quelque 140 000 par mois), qui ne lisent ni n'écrivent rien ; c'est ce
que le travail GitHub aurait dû faire. À surveiller dans Vercel → Usage les premiers jours (les fonctions restent
allumées plus longtemps). La migration a été rejouée deux fois sur une base d'essai, avec des doublures de `pg_cron`, `pg_net`
et du coffre : les trois tâches, les douze routes, le secret lu dans le coffre.

