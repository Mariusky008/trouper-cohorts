# 🏪 ClikMe Pro : l'Ange et le Démon du commerçant, et le Mini-moi qu'il offre

Idée du propriétaire, 18 décembre 2026 (ses six points, repris ici). **Proposition : rien n'est codé.** La maquette du
parcours « cadeau du commerçant » attend sa validation ; pas de code avant.

**En pause (le propriétaire, 18 décembre 2026, 16 h 11)** : on ne code pas encore la plateforme du commerçant. D'abord
sécuriser l'appli et la tester pour voir comment tout fonctionne ; ClikMe Pro reprend ensuite.

- Maquette (8 écrans, § 10) : https://claude.ai/artifact/A6kGWofL2JmJrQFbQJQPV2 (sources dans le dossier du projet
  `clikme-pro/`).

> Pas un générateur de vidéos : **deux personnages qui deviennent les ambassadeurs vivants de son commerce**, et une
> invitation à ses clients à venir leur répondre.

## 1. Le vocabulaire (décidé le 18 décembre 2026)

On dit **Mini-moi** à l'écran, jamais « figurine » (sauf pour les figurines à collectionner des commerçants).

- **Créer mon Mini-moi** : création du personnage.
- **Mon Ange et mon Démon** : les deux versions de mon Mini-moi.
- **Faire parler mes Mini-moi** : créer une scène.
- **Inviter ton Mini-moi** : faire venir un ami (ou un client) dans une scène.
- **Les Mini-moi entrent en scène** : la signature de ClikMe.
- L'accroche du commerçant : « Ton commerçant t'offre ton Mini-moi. Crée-le gratuitement et viens le faire discuter avec
  son Ange et son Démon ! »

## 2. Les quatre piliers

1. Le commerçant **a quelque chose à offrir** à ses clients : leur Mini-moi.
2. Chaque photo déclenche **une scène originale**, jamais la même blague.
3. Les clients **entrent dans la scène** avec leur propre Mini-moi, et **leurs vrais mots**.
4. L'Ange et le Démon du commerçant **ont une mémoire** : celle de son commerce d'abord.

Et une question commerciale qui passe avant tout : **pourquoi il paie encore le mois suivant ?** (§ 8).

## 3. Ce qui existe déjà et sert de base

Rien n'est à inventer de zéro :

- **Le comptoir du commerçant** (`src/app/autour-de-moi/assistante/`) : son espace, ouvert par son lien pro. On y a déjà
  le mème du jour du commerçant (`meme-comptoir.tsx`), le Studio du comptoir (`studio-comptoir.tsx`, voir
  `outils/clikme-studio/LISEZ-MOI.md` § 14 et 15) et le cadeau offert avec ses codes (`components/direct/cadeau-offert.tsx`,
  `lib/direct/cadeaux.ts`).
- **L'Ange et le Démon de chacun** (`ange-demon.md`) : de base pour tous, fabriqués à l'inscription (le jeu « essentiel »,
  4 images et 4 rushes assis, `lib/direct/ange-demon-fabrique-serveur.ts`), qui s'assoient sur le bord bas d'une photo et
  parlent en lettres BD (`lettres-bd.tsx`).
- **La photo commentée par l'Ange et le Démon** (`ange-demon.md` § 8, `/essai-ange-demon/photo`) : l'IA regarde la photo
  et écrit les deux répliques.
- **Le vote sans compte** (`ange-demon.md` § 9, `/ange-ou-demon/<id>`) : un lien WhatsApp, on choisit son camp avec son
  prénom, un vote par téléphone, puis « Crée ton ange et ton démon ».
- **La photo où chacun vient s'asseoir** (`figurines-photo.md`) : l'auteur sur le bord bas, un invité à la fois.

ClikMe Pro, c'est ces pièces mises au service du commerçant, avec trois choses en plus : **le cadeau**, **le moteur de
variété** et **la mémoire du commerce**.

## 4. Le cadeau du Mini-moi, encadré

Le commerçant n'offre pas d'abord une réduction : il offre **le Mini-moi** et une invitation à jouer. C'est ce qui fait
venir ses clients chez ClikMe, sans pub payée par nous.

- **Un quota de Mini-moi offerts** compris dans l'abonnement (nombre à fixer, § 6).
- **Un compteur** : offerts, créés, restants, visible à l'accueil du comptoir.
- **Des cadeaux en plus** à acheter quand le quota est vide (prix à fixer). Quota vide : le lien reste valable, le client
  crée son Mini-moi normalement, sans « offert par ».
- **Un lien et un QR code personnels** (affichette à imprimer, lien à coller dans sa bio ou sur WhatsApp).
- **Un cadeau n'est décompté que quand le Mini-moi est vraiment créé** (pas au scan). Un cadeau par téléphone et par
  compte, jamais deux fois à la même personne, même chez deux commerçants : un client qui a déjà son Mini-moi entre
  directement dans la scène, sans rien coûter.
- Les réductions restent possibles, **en option** (le cadeau offert qui existe déjà, pour les clients qui reviennent).

**Ce que coûte un cadeau** (ce qui est fabriqué pour un nouveau client) :

| Quoi | Coût | Source |
| --- | --- | --- |
| Son Mini-moi de base (figurine, têtes, image debout, bonjour, 12 rushes) | ≈ 2 à 2,35 $ | `mini-serie.md` § 3 ; dont 1,21 $ mesuré (12 rushes 0,92 $, bonjour 0,29 $), le reste estimé |
| Son Ange et son Démon, jeu « essentiel » (4 images, 4 rushes assis), ce que l'appli fait aujourd'hui | ≈ 0,57 $ | `ange-demon.md` AD1, estimé |
| Son Ange et son Démon complets (4 images, 24 rushes, les 12 gestes) | ≈ 2,20 $ | `ange-demon.md` § 3, pas fabriqués aujourd'hui |

Le chiffre de 2,20 $ donné le 18 décembre concernait l'Ange et le Démon complets. Aujourd'hui, un cadeau coûterait donc
**le Mini-moi de base plus le jeu essentiel**, soit autour de 2,6 à 2,9 $ (une somme d'estimations, **à mesurer** sur
de vrais cadeaux avant de fixer un quota). Deux leviers pour baisser ce coût, à trancher :

- **Étaler** comme la mini-série : 4 rushes à la création, le reste seulement pour ceux qui reviennent.
- **Ne pas fabriquer l'Ange et le Démon du client au cadeau** : pour jouer chez le commerçant, il n'a besoin que de son
  Mini-moi assis. Son Ange et son Démon partent à sa deuxième visite.

## 5. Les coûts à mesurer avant de fixer un prix

Aucun prix n'est fixé. On mesure chaque élément séparément, puis on calcule combien de vidéos et de cadeaux un abonnement
peut financer en gardant une marge.

| Coût | Ce qu'on mesure | Ce qu'on sait déjà |
| --- | --- | --- |
| Création du Mini-moi | par nouveau client | ≈ 2 à 2,35 $ (§ 4), en partie estimé |
| L'Ange et le Démon du commerçant, une fois | par commerçant | 0,57 $ (essentiel) à 2,20 $ (complets), estimé. Pour varier les poses (§ 7), il lui faut les 12 gestes |
| Une scène (les répliques écrites par l'IA) | par publication | quelques fractions de centime : l'essai du 15 décembre a fait 14 questions pour ≈ 2 c |
| La vidéo de la scène | par publication | 0 $ de génération : le téléphone la monte avec les rushes déjà faits et les lettres BD |
| Stockage et diffusion | par commerçant et par client | à mesurer (photos, clips ; voir `stockage-vercel.md` pour la limite actuelle) |
| Cadeaux | par commerçant | coût d'un cadeau × nombre de cadeaux créés |
| Paiement | par abonnement | Stripe (comme la boutique), TVA |

Une conséquence importante : **une scène ne coûte presque rien une fois les personnages faits**. Le gros du coût, ce sont
les personnages (une fois) et les cadeaux. Le principe retenu : **abonnement mensuel avec un quota de scènes et un quota de
Mini-moi offerts**, des crédits en plus pour les mois chargés, et un essai pour découvrir. Pas de paiement à chaque vidéo.

## 6. Le moteur de variété

Le point qui décide si le commerçant continue après trois semaines. Pas d'interdiction absolue (elle finirait par donner
des scènes forcées) : **un choix pondéré, avec l'historique sous les yeux**.

**Les familles de scènes** : le débat ; la tentation ; les coulisses (une anecdote vraie donnée par le commerçant) ; la
provocation (« Qui oserait ? ») ; le défi aux clients (un vote, un pari) ; la mémoire (« Tiens, encore ce burger ! »).

**Les mécanismes de dialogue** : l'Ange commence, le Démon répond ; le Démon interpelle le commerçant ; ils se disputent et
le commerçant tranche ; l'un pose une question au public ; ils tombent d'accord contre toute attente ; l'un reconnaît que
l'autre avait raison ; une anecdote et une chute.

**Avant d'écrire, le moteur choisit** une famille et un mécanisme, en tenant compte de :

- les familles et mécanismes récents (une idée « se repose » quelques publications, puis revient) ;
- les produits déjà présentés (et combien de fois) ;
- les nouveautés et évènements que le commerçant a notés ;
- le ton qu'il a choisi (5 réglages, comme `figurines-photo.md` : piquant, complice, curieux, convaincant, soutien) ;
- les réactions obtenues par les publications passées (votes, clients venus jouer, partages).

Puis l'IA écrit **avec ce choix imposé et la liste des répliques déjà dites** : elle ne doit pas remplacer « burger » par
« pizza » dans une blague existante. Le commerçant voit le choix (« 🎲 La tentation · le Démon t'interpelle »), peut
demander **« Une autre idée »** et **réécrire** chaque réplique. Rien ne part sans lui.

**Les poses changent aussi** : les 12 gestes de chaque côté (`ange-demon.md` § 4) sont choisis selon la famille (le Démon
qui se frotte les mains pour la tentation, l'Ange qui désapprouve du doigt pour la provocation…).

**Rien d'inventé** (règle du Studio) : pas de prix, de promo ni d'horaire que le commerçant n'a pas écrit lui-même.
L'IA ne dit que ce qu'elle voit sur la photo et ce que le commerçant a noté.

## 7. Le client qui entre dans la scène

Le jeu : « Départage mon Ange et mon Démon ». Une **place libre** est laissée entre les deux sur la photo.

1. Le client choisit son camp : **😇 avec l'Ange**, **😈 avec le Démon**, **🙃 aucun des deux**, ou **💬 je leur réponds**.
2. Il **écrit sa réplique ou l'enregistre avec sa vraie voix**. Un bouton « 💡 Des idées » peut proposer des répliques,
   qu'il choisit et peut réécrire, comme partout dans ClikMe. **Rien ne part sans son appui sur « Publier »**, et jamais
   une phrase n'est inventée puis présentée comme la sienne.
3. Son Mini-moi s'assoit **entre l'Ange et le Démon**, ses mots en lettres BD, avec la pastille « ✍️ écrit par Élodie » (son
   prénom : pas d'accord en genre).
4. L'Ange ou le Démon **réagit à sa réplique** (une ligne écrite par l'IA, relisible par le commerçant s'il le veut).
5. Il partage la scène (WhatsApp, son fil). Le commerçant reçoit « Élodie a rejoint ta scène ».

Sans compte, il peut déjà **voter** (comme `/ange-ou-demon/<id>`). Pour **entrer dans la scène**, il crée son Mini-moi :
c'est là que le cadeau sert. Pendant la fabrication, sa réplique est déjà écrite ; son Mini-moi s'assoit dès qu'il est
prêt (la cloche 🛎️ le prévient).

La formule récurrente : « Le Démon a un problème avec toi… Viens lui répondre ! »

## 8. La mémoire du commerce (d'abord), celle des clients (plus tard)

**D'abord, la mémoire des Mini-moi du commerçant** :

- les photos déjà publiées, avec ce que l'IA y a vu (une courte description, gardée en texte) ;
- les produits et services présentés, et combien de fois ;
- les répliques déjà dites ;
- les anecdotes que le commerçant a notées (« Ce que mes Mini-moi savent de mon commerce ») ;
- les familles, mécanismes et tons utilisés ;
- les publications qui ont le plus fait réagir.

**Une photo déjà publiée est reconnue** (la description comparée aux précédentes) et devient une occasion : « Démon : On
l'a déjà présenté trois fois, celui-là ! — Ange : Et pourtant, il continue à attirer les regards. »

Le commerçant voit cette mémoire, peut la corriger et l'effacer.

**Plus tard, la mémoire des clients** (« C'est toi qui avais défendu l'Ange la dernière fois ! ») : seulement les
interactions faites dans les scènes publiques du commerce, jamais ses conversations privées, avec l'accord du client et
un bouton pour tout effacer. Pas dans la première version.

## 9. Les rendez-vous : pourquoi il continue à payer

ClikMe doit devenir un rendez-vous dans son activité, pas un outil sorti pour une pub. Ses clients attendent le prochain
épisode de ses deux personnages, comme une petite série.

- **Le duel de la semaine** (son jour, son nom : « Le duel du vendredi », « L'avis sans filtre du Démon »).
- **La tentation du jour** ou **le Mini-moi du jour**.
- **Le nouveau produit** présenté par ses deux Mini-moi.
- **Le défi aux clients**, et **la réponse aux clients venus jouer** (le dimanche : « La moitié d'entre vous a défendu l'Ange… »).
- **Les épisodes spéciaux** : fêtes, saisons, évènements du commerce.

Le comptoir lui rappelle son rendez-vous (« C'est vendredi : ton duel ? ») et lui propose une photo à prendre.

**À suivre dès le début** : scènes créées par commerçant, scènes partagées, clients qui créent leur Mini-moi grâce à un
cadeau, clients qui reviennent jouer.

## 10. La maquette (parcours « cadeau du commerçant »)

Huit écrans, à valider avant tout code :

1. **Mes Mini-moi offerts** (comptoir) : compteur, QR code, lien, affichette.
2. **Faire parler mes Mini-moi** : la photo du jour, le choix du moteur (famille et mécanisme), la mémoire qui se
   souvient, « Une autre idée ».
3. **La scène publiée** : l'Ange et le Démon du commerçant assis sur sa photo, la place libre « Entre ici ».
4. **Le rendez-vous et la mémoire** (comptoir) : le duel de la semaine, ce que ses Mini-moi savent, les quatre chiffres.
5. **Le client scanne** (page web, sans compte) : « Chez Kilian t'offre ton Mini-moi », la scène, voter tout de suite.
6. **Créer mon Mini-moi** : le selfie, « offert par Chez Kilian ».
7. **Choisir son camp et écrire sa réplique** (ou sa voix).
8. **Les Mini-moi entrent en scène** : son Mini-moi entre l'Ange et le Démon, leur réponse, partager.

## 11. La première version (après validation de la maquette)

| Fonction | V1 |
| --- | --- |
| Photo du commerçant, son Ange et son Démon assis dessus | oui |
| Plusieurs familles et mécanismes, choisis par le moteur | oui |
| Vidéo verticale prête à partager | oui |
| Historique des photos et répliques, photo déjà publiée reconnue | oui |
| Cadeau du Mini-moi (quota, compteur, QR code) | oui |
| Client qui rejoint la scène (camp et vraie réplique) | oui, simple |
| Mémoire des clients | non (plus tard) |
| Rendez-vous récurrents et défis | phase suivante |
| Abonnement et paiement | une fois les coûts mesurés et les prix fixés par le propriétaire |

Les lots seront écrits ici une fois la maquette validée (une PR à la fois).

## 12. Questions ouvertes (au propriétaire)

- Le cadeau fabrique-t-il tout de suite l'Ange et le Démon du client, ou seulement son Mini-moi (§ 4) ?
- Le quota de cadeaux et de scènes par abonnement, et les prix : après la mesure du § 5.
- Le commerçant a-t-il son Ange et son Démon complets (les 12 gestes, ≈ 2,20 $) compris dans l'abonnement ?
