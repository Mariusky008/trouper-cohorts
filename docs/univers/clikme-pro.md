# 🏪 ClikMe Pro : votre commerce devient une série

**Cahier de concept, 20 décembre 2026.** Document de décision et de prototypage, repris d'une proposition validée comme
base par le propriétaire, avec trois corrections de l'ingénieur (§ 4 et § 9). Il remplace, pour ce qui est montré et testé,
toutes les pistes des 18 et 19 décembre, gardées en archives en bas de page.

**On code (le propriétaire, 20 décembre 2026, 15 h 59)** : la pause du 18 décembre est levée. On construit l'appli complète
et utilisable pour la présenter aux commerçants ; le test du § 8 se fera avec elle. Ce qui est montré et codé suit les § 10
à 12.

> **Une photo de votre activité. Vos Mini-moi en font le spectacle.**
> Votre commerce devient une série. Votre équipe en est la star.

## 1. L'idée centrale : le cinéma miniature du commerce

Le professionnel photographie un produit, un service, un objet ou un lieu réel. En quelques secondes de manipulation, son
propre Mini-moi transforme cette photo en une courte scène comique ou surprenante, prête à partager. Ses employés peuvent
devenir des partenaires de jeu récurrents, avec leur propre visage. L'Ange et le Démon restent une signature de ClikMe
(invités spéciaux), pas imposés à chaque épisode.

- **Valeur pour le pro** : un contenu personnel et reconnaissable, sans se filmer, écrire un scénario ni monter une vidéo.
- **Valeur pour ClikMe** : le pro diffuse le résultat à ses propres clients, même s'ils ne connaissent pas ClikMe.
- **La magie existe avant le clic**, le QR code, le cadeau ou la participation du client. D'abord le spectacle ; la
  participation n'est qu'une conséquence.

Règles visuelles :

- **Les Mini-moi sont des figurines 3D réalistes à grosse tête, reconnaissables, à l'échelle miniature** (le style de
  l'appli). Ni mascottes génériques, ni dessins animés plats. *(Correction : le texte d'origine disait « photoréalistes ».)*
- Deux mises en scène : **intégrés dans la photo** (posés sur la table, le comptoir) ou **assis sur le rebord inférieur**,
  jambes pendantes devant le cadre.
- **Un événement visuel, une réaction expressive, une chute.** On comprend l'essentiel **sans le son et sans les bulles**.
- La photo reste authentique, son sujet reconnaissable. On ne déforme pas un produit, on n'invente pas de caractéristique
  commerciale.

## 2. L'expérience : trois gestes, aucun paramétrage

Une fois les Mini-moi créés et validés (temps de fabrication à part) :

1. **Photographier** : caméra directe, accès à la galerie. Aucun formulaire de scénario.
2. **Découvrir** : ClikMe choisit l'action, les personnages et le ton selon la photo et les scènes précédentes. « Autre
   idée » relance. Pas de menu de styles obligatoire.
3. **Partager** : vidéo verticale plein écran, bouton principal « Partager ». Le pro valide avant diffusion. Export du
   fichier, texte de publication facultatif ; vérifier ce que permet vraiment chaque réseau sur téléphone.

Objectif : moins de 5 secondes de manipulation active (hors photo et configuration). **Aperçu immédiat** : la photo avec
les Mini-moi assis au bord s'affiche tout de suite ; **la scène animée arrive ensuite** (voir § 4 : une scène générée prend
de l'ordre d'une à deux minutes, à mesurer). Afficher l'état du rendu et permettre de quitter l'écran. *(Correction : le
texte d'origine visait un aperçu en 5 s, impossible pour une scène générée.)*

## 3. Les prototypes vidéo, pas des maquettes

De vrais fichiers vidéo 9:16 de 8 à 12 s, publiables tels quels. Visages autorisés, et si possible photos de vrais
professionnels volontaires.

**Décision du propriétaire (20 décembre 2026, 7 h 50) : un seul prototype d'abord, le boulanger (B).** A et C attendent.

- **B — L'équipe entre en scène (fait)** : Kilian le patron présente son croissant, Élodie l'employée en croque un morceau
  dans son dos, Kilian se prend la tête. 8 s animées + carton final « Chez Kilian ». Livré avec la version sans bulles et un
  **témoin** (même image fixe, bulles statiques) pour mesurer l'apport du mouvement. Page :
  https://claude.ai/artifact/CcadTzrP3Qz8b2GPPhsgBK (sources dans le dossier du projet `clikme-pro/sitcom/`).
  Coût : ≈ 0,60 $ (une image de départ + 8 s en 720p). Défaut connu : les tabliers demandés ne sont pas apparus.
- **A — Le produit et l'Ange et le Démon (en attente)** : les deux surgissent au bord, le Démon fonce sur le produit,
  l'Ange l'arrête, puis craque à son tour. Si l'interaction n'est pas crédible, les garder au bord.
- **C — Sans produit à vendre (en attente)** : un indépendant seul (cabinet, chaise vide), son Mini-moi s'assoit au bord,
  observe, invite le spectateur à prendre la place. Accroche validée possible. Aucune promesse de résultat.

Toujours : ne pas inventer de vraie dispute, ni de propos non validés d'une personne réelle.

## 4. Faisabilité technique : deux modes de fabrication

*(Correction : le texte d'origine partait de l'inventaire des rushes. Or des rushes filmés seuls sur fond vert ne permettent
aucune interaction physique.)* Il existe deux modes, et ce choix décide du prix et du quota :

| Mode | Ce qu'il permet | Coût mesuré | Attente |
|---|---|---|---|
| **Montage de rushes** (Mini-moi détourés, posés au bord ou dans la photo) | parler, rire, réagir, entrer, sortir ; **pas** toucher l'autre ni le produit | presque nul en génération | quasi immédiat |
| **Scène entière animée par l'IA** (image de départ intégrée, puis vidéo) | vraies interactions : casser le croissant, se bousculer, prendre le produit | ≈ 0,35 $ (5 s) à ≈ 0,60 $ (8 s + image), 720p | ≈ 1 à 2 min, à mesurer |

À tester : détourage, ombres, échelle, perspective, occlusions, stabilité du visage, jambes qui dépassent vraiment le cadre
au bord. Pour chaque action absente : montage, nouvelle animation réutilisable ou génération à la demande, coût et délai
mesurés. **Ne jamais simuler une interaction réussie si le mode choisi ne la permet pas.** Export 9:16 avec zones de
sécurité ; lecture et partage testés sur iOS et Android. Pas de voix de synthèse (règle du dépôt) : bulles, ou voix
enregistrées.

### La variété

Pas de choix de style par le pro. Un moteur interne croise : **le sujet photographié** (produit, objet, détail, rue, saison,
situation) × **le casting disponible** (patron seul, Ange/Démon, équipe autorisée) × **le ressort narratif** (surprise,
quiproquo, inversion, découverte, défi, autodérision ; bibliothèque écrite par des humains). Il évite les répétitions
récentes, sans calendrier imposé.

**Mémoire minimale, invisible** : sujet, scène, actions utilisées, date, répliques réellement validées. Un rappel n'est
possible que si l'événement existe dans l'historique ; **jamais d'anecdote inventée**. Tester au moins dix créations sur
des photos proches : le changement doit se voir, pas seulement se lire. Pas de page « Paramétrer la mémoire ».

## 5. Modèle économique et passerelle client

- Priorité : **l'usage répété par le pro**, pas l'inscription des clients. Tester un abonnement avec quota de vidéos, plus
  des crédits. Aucun prix arrêté (29,90 € n'est qu'une hypothèse).
- Chiffres déjà cités (Ange/Démon complet ≈ 2,20 $, jeu essentiel ≈ 0,57 $, cadeau ≈ 2,6-2,9 $) : **en partie seulement
  mesurés**, ni coût par création ni preuve de rentabilité. **Réutiliser un rush ne rend pas l'épisode gratuit.**
- Mesurer séparément : création des personnages, scène réussie (relances comprises), rendu, stockage, diffusion, frais de
  paiement, cadeau client. Coût mensuel calculé sur l'usage observé avant tout prix ou quota.
- Une fois la vidéo attractive : un lien ClikMe pour voir la scène sur le web et réagir sans compte. Le Mini-moi cadeau,
  s'il existe, est une invitation facultative qui n'interrompt jamais le visionnage.

## 6. Prototype d'abord, MVP ensuite

Le prototype = les vidéos (et au besoin un écran caméra/aperçu non branché). Si le test est concluant, le MVP tient en
trois entrées :

- **Créer** : appareil photo, proposition automatique, aperçu, autre idée, validation, partage.
- **Mes scènes** : publiées et brouillons ; retrouver, supprimer, repartager ; réactions réellement observées.
- **Mon identité** : Mini-moi du patron, déclinaisons facultatives, invitation d'un collaborateur, autorisations,
  abonnement et crédits.

À différer : espace client complet, fil social avancé, messages, mémoire fine des clients, épisodes programmés, codes
cadeaux, fidélité.

## 7. Règles de représentation

Chaque personne représentée accepte l'usage de son visage et des scènes prévues (accord écrit, retirable ; un salarié qui
part sort de la série). Validation ou retrait de son personnage. Aucun faux témoignage, jugement physique, propos attribué
sans validation, ni plaisanterie humiliante envers un salarié. Les scènes fictives sont identifiables comme telles. Faire
vérifier les conditions avant commercialisation.

## 8. Décision de poursuivre : les preuves

Test exploratoire avec **10 professionnels** (au moins 3 indépendants sans équipe, 3 commerces de produits ou
restauration, 2 activités de service), si possible sur leur propre photo et leur visage. Montrer les vidéos sans expliquer
ClikMe, l'IA ni les cadeaux ; alterner l'ordre. Questions : « Qu'avez-vous compris ? », « La publieriez-vous aujourd'hui ? ».
Puis observer le geste réel (photo, création, partage). Proposer un pilote, puis un vrai engagement payant à un prix fondé
sur les coûts observés.

Seuils indicatifs fixés avant le test : **8/10** comprennent la promesse sans explication ; **6/10** veulent publier leur
vidéo ; **4/10** partagent vraiment ou s'engagent dans le pilote ; **la moitié** des pilotes actifs recréent une vidéo sous
7 jours. Petit échantillon : une direction, pas une certitude.

Mesures techniques (série d'essais sur téléphone, réseau mobile ordinaire) : temps du premier aperçu, rendu médian et au
90e percentile, taux d'échec, relances, fidélité des visages, coût d'une vidéo acceptée, taux de partage réussi. Mesures
commerciales ensuite : vues, réactions, clics, demandes, ventes **seulement si réellement traçables**.

## 9. Livrables de l'ingénieur

- La vidéo du boulanger finie, sans bulles, et son témoin (fait). Les suivantes seulement à la demande du propriétaire.
- Inventaire des rushes réutilisables, actions manquantes, limites visuelles, coût et temps mesurés par vidéo, pour les
  **deux modes** du § 4.
- Compte rendu des tests et recommandation motivée : poursuivre, simplifier, modifier ou arrêter.

**La question de validation** : « Est-ce que le professionnel veut publier cette vidéo parce qu'elle lui ressemble, qu'elle
valorise son activité et qu'il n'aurait pas pu la produire aussi facilement autrement ? » Si la réponse n'est pas assez
forte, on n'ajoute ni tableau de bord, ni jeu, ni mémoire pour compenser : on revient au résultat visuel.

## 10. La bible ClikMe : identité, personnages, feuilleton, son (20 décembre 2026)

Texte du propriétaire du 20 décembre 2026, avec les ajouts qu'il a acceptés. Il fixe le ton de tous les épisodes.

### L'identité : une sitcom irrévérencieuse

**« ClikMe Pro. La comédie de votre quotidien. Sans langue de bois. »** On doit reconnaître un épisode ClikMe en quelques
secondes, même sans le logo (comme les Simpson, South Park ou les Guignols, sans les copier). Cinq signatures :
personnages immédiatement identifiables (voix, tempérament, expressions, défauts) ; dialogues qui s'opposent (jamais des
phrases publicitaires) ; une dose de mauvaise foi ; un humour décalé (l'ordinaire tourne à la petite catastrophe) ; un
feuilleton (les histoires ont des conséquences).

Codes audiovisuels fixes : un jingle de 2 à 3 s avec un « clic » sonore ; l'Ange et le Démon assis sur le bord, narrateurs
du « Précédemment » ; le **confessionnal** (un personnage seul face caméra qui commente) ; la **fiche d'identité** à la
première apparition d'un personnage (nom, rôle, une jauge de caractère) ; le **gros mot bipé** (« BIIP » et `#@%!` dans
la bulle) ; le **comique silencieux** (regard, soupir, zoom sur le visage avec un « dun dun »).

### Les personnages : des rôles, pas des apparences

Les Mini-moi représentent de vraies personnes : visage, coiffure, couleur de peau, âge apparent, morphologie et tenue
viennent de leur photo, avec leur accord explicite. On ne remplace jamais une personne par un personnage générique.
L'Ange et le Démon ont le visage du propriétaire. La personnalité n'est jamais déduite de l'apparence : elle est proposée,
puis acceptée, modifiée ou refusée par la personne.

| Rôle | Caractère | Moquerie | Vulgarité |
| --- | --- | --- | --- |
| Ange | raisonnable, ironique, pique avec élégance, sarcastique quand il perd patience | 2 | 0 |
| Démon | provocateur sans filtre, mauvaise foi assumée, adore provoquer l'Ange | 5 | 3 |
| Patron | fier, susceptible, veut le dernier mot, dépassé par ses personnages | 3 | 1 |
| Employé | franc-parler, répond du tac au tac, connaît les manies du patron | 4 | 2 |
| Client | imprévisible, exigences particulières, héros involontaire | 3 | 1 |
| Trouble-fête | joueur, retourne une situation | réglable | réglable |

Le client récurrent est **fictif par défaut** ; un vrai client seulement avec son accord.

### Les réglages de caractère

Chaque Mini-moi a ses réglages, envoyés **séparément** au moteur : le Démon à 5 en provocation ne rend pas Thomas (à 1)
provocateur. Le commerçant en voit **quatre** (Moquerie, Provocation, Vulgarité, Énergie, de 0 à 5) et des caractères tout
prêts ; le moteur garde aussi Ironie, Susceptibilité et Spontanéité. Chaque fiche porte aussi la voix, les expressions,
les défauts, les tics de langage et les relations. Le commerçant choisit l'ambiance de sa série : Familial (aucune
vulgarité), Décalé, Irrévérencieux, Sans filtre ; les réglages individuels priment, dans les limites suivantes.

**Limites** : vulgarité plafonnée à **2 par défaut** (la série passe sur le compte public du commerce) ; « Sans filtre »
lève ce plafond et ne bipe plus les gros mots : le pro le choisit seul, sans accord écrit supplémentaire (décidé par le
propriétaire le 20 décembre 2026 ; l'accord de chaque personne pour son visage reste obligatoire) ; jamais de vulgarité ni d'humiliation visant un client, un
employé ou une personne identifiable ; jamais de propos, d'opinion ou d'action attribués à une personne réelle sans sa
validation (§ 7).

### Les relations font l'histoire

Le moteur garde qui connaît quoi de qui : l'Ange sait que le Démon dit n'importe quoi, le Démon sait faire sortir le
patron de ses gonds, l'employé connaît ses manies, le patron prétend tout maîtriser. Il garde aussi les événements passés,
les plaisanteries déjà faites, les rivalités, les ressorts déjà utilisés et les **suites promises**. La mémoire sert la
continuité, jamais à inventer un événement.

### Le feuilleton

| Séquence | Durée | Contenu |
| --- | --- | --- |
| Générique | 2-3 s | logo, jingle, aperçu des personnages |
| Précédemment | 3-5 s | l'Ange et le Démon rappellent le dernier fait marquant, sur une capture de l'épisode d'avant |
| L'épisode du jour | 8-15 s | les personnages se répondent, un événement, un rebondissement |
| À suivre… | 2-3 s | une phrase d'accroche, **seulement si la suite est réellement prévue** dans l'épisode suivant |

Un épisode de lancement (8 à 12 s) présente le casting ; il évolue quand un nouvel employé rejoint la série. Rappel et
annonce se font sans générer de vidéo (capture, rushes, montage).

### L'identité sonore

Une voix fixe par personnage, d'un épisode à l'autre (voix IA, exception du 20 décembre 2026 dans `CLAUDE.md` ; les vrais
employés pourront enregistrer la leur). Essais : Ange posé et ironique, Démon énergique et rauque, Patron, Employée, voix
off du feuilleton. Une petite signature sonore par personnage, une musique d'ambiance qui baisse sous les voix, des
bruitages discrets sur les chutes. Les bulles restent pour ceux qui regardent sans le son. Dialogues naturels :
interruptions, silences, réactions, changements de rythme.

Coûts mesurés le 20 décembre 2026 : voix ≈ 0,01 $ par épisode (Gemini TTS) ; musique et jingle ≈ 0,04 $ chacun, une fois
par série (Lyria) ; bruitages dessinés en code, gratuits.

## 11. Cahier des charges de l'appli Pro (20 décembre 2026)

Demandé par le propriétaire le 20 décembre 2026 (12 h 42) : réunir tout ce qui a été choisi jusqu'ici, avec une maquette.
**Maquette cliquable** : https://claude.ai/artifact/RandLkmhLbpae1FfXgzZ8a (sources dans le dossier du projet
`clikme-pro/cahier-maquette/`). C'est l'appli à construire (décidé le 20 décembre 2026).

### 11.1 Le parcours d'ensemble

1. **Inscription, une fois** : le commerce, son métier, le ton de la série, la troupe (un selfie par personne), le
   caractère de chacun, la fabrication, l'épisode de lancement.
2. **Chaque semaine** : une photo, quatre épisodes liés (lundi à jeudi), validés un par un, publiés à heure fixe.
3. **En option, quand il veut** : une annonce dite par ses Mini-moi.
4. **En option, payant** : un nouveau personnage qui entre dans la série.

Barre du bas, quatre entrées : **🎬 Ma série** · **＋ Créer** (feuille : épisode de la semaine, annonce, nouveau
personnage) · **👥 Ma troupe** · **⚙️ Compte**. Pas d'onglet résultats en V1 (voir § 5 : rien d'attribué sans trace réelle).

### 11.2 L'inscription

| Écran | Ce que fait le pro |
| --- | --- |
| Le commerce | nom du commerce, métier en puces (boulangerie, café, restaurant, coiffure, vêtements, fleuriste, garage, bien-être, autre). Le métier règle les familles de scènes et les accessoires. |
| Le ton | Familial, Décalé, Irrévérencieux (gros mots bipés), Sans filtre (rien n'est bipé, sans accord supplémentaire). |
| La troupe | la liste des personnages et l'état de chacun : patron (son selfie), son Ange et son Démon (faits automatiquement avec son visage), ses employés (＋), un client fidèle **inventé** par défaut. **5 personnages compris** (proposition) : le patron, son Ange, son Démon et 2 au choix (employés ou client inventé) ; au-delà, chaque personnage est payant (§ 11.5). Le compteur s'affiche sur l'écran. |
| Le selfie | visage dans un ovale, caméra frontale. Pour un employé : **selfie sur place** sur le téléphone du pro, ou **lien WhatsApp** : l'employé fait son selfie et règle lui-même son caractère. |
| Le caractère | pour chaque personnage : des caractères tout prêts (puces), les quatre jauges de 0 à 5 (Moquerie, Provocation, Vulgarité, Énergie), sa voix : deux voix décrites par leur caractère (« Grave et fière », « Douce et ironique », « Rauque et moqueuse »…) avec ▶ pour les écouter, ou « Ma vraie voix » / « Sa vraie voix » (la personne enregistre ses répliques), **la case d'accord** (« J'accepte que mon visage joue dans la série. Retirable à tout moment. »). |
| L'Ange et le Démon | leurs deux fiches sur un écran, réglées par défaut selon le § 10 (Ange 2/1/0/2, Démon 5/5/2/5), vulgarité 2 au plus hors Sans filtre. |
| La fabrication | un personnage par ligne avec son état (✓, en cours, attend son selfie). On peut quitter l'appli, une notification prévient. |
| Le lancement | le **générique** (8 à 12 s) : l'Ange et le Démon seuls, assis sur le bord bas de la photo, jambes dans le vide, qui se répondent ; puis, si le pro veut, la présentation de la troupe à quatre. Ensuite l'entrée dans « Ma série ». |

Règles : un employé qui n'a pas encore envoyé son selfie ne bloque pas l'inscription (il entre plus tard, avec sa fiche
d'identité) ; personne n'apparaît sans son accord coché par lui-même ; la personnalité est proposée, jamais déduite de
l'apparence (§ 10).

### 11.3 L'épisode de la semaine

1. **La photo** : caméra arrière ou galerie, une seule photo pour la semaine.
2. **Ta semaine** : l'histoire en quatre épisodes (titre, jour, personnages), le premier marqué ★ spectacle (scène animée
   par l'IA), les trois autres montés (rushes, effets dessinés, Précédemment et À suivre, § 10). « ↻ Autre histoire »
   réécrit le plan (texte seul, presque gratuit).
3. **Chaque épisode** : lecture plein écran, « ↻ Refaire » (nombre limité, deux par épisode dans la maquette, à fixer
   selon les coûts mesurés), « ✓ Valider » passe au suivant.
4. **Tes 4 épisodes sont prêts** : les quatre sont là en même temps, chacun avec **📤 Partager** (WhatsApp, Instagram,
   TikTok, Facebook, copier le lien) et **⬇️ Enregistrer**. **Le pro décide quand et où il les publie** (décidé par le
   propriétaire le 20 décembre 2026) ; l'ordre conseillé est celui de l'histoire. Un rappel quotidien est facultatif
   (désactivé par défaut, heure réglable dans Compte).

« Ma série » montre la semaine en cours (quatre vignettes : partagé, prêt ; un toucher la relit avec Partager et
Enregistrer), la prochaine photo à prendre avec la suite annoncée, et les annonces.

### 11.3 bis Qui parle : toujours le voir

Retour du propriétaire (20 décembre 2026) : à quatre, on ne savait pas qui parlait, et celui qui parlait « bougeait
bizarrement ». Règles de montage, pour tous les épisodes :

- **La bulle part de celui qui parle** : au-dessus de la tête pour les personnages dans la photo, à côté pour l'Ange et
  le Démon assis au bord, avec une pointe vers lui et son nom en tête de bulle.
- **À partir de trois personnages, ceux qui écoutent sont assombris** (≈ 60 % de lumière) ; celui qui parle reste en
  pleine lumière. À deux, personne n'est assombri : on s'y retrouve sans (le propriétaire, 20 décembre 2026).
- **Plus de rebond** de l'image au rythme de la voix. Seule la bouche bouge (rush « bouche » de l'Ange et du Démon, face
  caméra) ; les personnages sans rush de bouche restent calmes.
- **L'Ange et le Démon tournent la tête** vers celui qui parle quand ils écoutent (rushes « regarde » existants).
- **Les ailes de l'Ange ne sont jamais coupées** : ni sur les côtés, ni sous le bord ; elles peuvent dépasser de la photo.
  Les rushes de l'Ange se tournent avec une marge autour de lui (comme `MARGE_AILES` dans l'appli), pour tous les gestes
  (calme, parle, regarde, rit, se cache le visage) et toutes les poses ; de profil, l'image de départ met l'aile qui pend
  **devant** le rebord, jamais derrière. Les rushes des essais du 20 décembre 2026 restent tels quels (choix du
  propriétaire).
- **La photo est encadrée** (bord blanc) avec une bande sombre dessous, pour que l'Ange et le Démon soient vraiment assis
  sur le bord, jambes dans le vide, sans être coupés.

Essais à 0 $ (rushes existants, voix déjà générées) : le générique Ange et Démon et la troupe à quatre, dans la maquette
(écran « Ton épisode de lancement »). La pose demandée par le propriétaire, **assis de profil, face à face, à cheval sur
le bord** (une jambe derrière contre la photo, l'autre qui pend dehors), n'existait dans aucun rush. Fabriquée le 20 décembre 2026 avec son
accord (≈ 0,57 $ : 2 images gemini-3-pro-image + 4 rushes de 3 s en 360p, « calme » et « parle » pour chacun) : assis
de profil sur le bord, face à face, jambes qui pendent devant le bord ; c'est le générique retenu dans la maquette (onglet
« Face à face »). Les deux jambes pendent du même côté : la jambe « derrière la photo » n'est pas rendue.

### 11.4 Les annonces (option)

Le pro veut dire quelque chose (nouveauté, horaires, fermeture, événement) par ses Mini-moi.

1. **Quoi et qui** : il tape ou dicte son annonce ; il choisit **un à trois** Mini-moi (un seul = un message, plusieurs =
   une discussion ; un 4e toucher remplace le plus ancien).
2. **Où** : **au bord de la photo** (assis, jambes dans le vide, immédiat) ; **dans la scène** (posés sur le comptoir avec
   leur ombre, image intégrée) ; **dans la scène, animée** (ils bougent, ≈ 2 min, 1 crédit).
3. **Ce qu'ils disent** : « ✨ L'IA écrit » propose trois dialogues **à partir des seuls mots du pro** (jamais un prix, une
   promotion, une date ou un ingrédient qu'il n'a pas écrit) ; ou « ✍️ J'écris » : une ligne par Mini-moi. **La voix** :
   leurs voix (IA, § 10), **ma voix** (le pro enregistre), ou bulles seules.
4. **Aperçu** puis **Partager** (mêmes réseaux, Télécharger, épingler 7 jours dans « Ma série »).

Les annonces ne cassent pas le feuilleton : elles ne racontent pas d'histoire et la mémoire ne les compte pas comme un
épisode (elle garde seulement ce qui a été annoncé, pour ne pas le répéter).

### 11.5 Un nouveau personnage (option payante)

Types : **nouvel employé**, **client du mois**, **fournisseur**, **partenaire**, **actionnaire**, **autre** (le pro décrit,
l'IA propose). Chaque type a un caractère tout prêt (le nouveau plein d'énergie, l'habitué exigeant, le livreur pressé,
le voisin complice, le patron du patron), toujours modifiable par la personne.

1. Nom et rôle ; puis **selfie sur place**, **lien envoyé** (la personne fait son selfie, son caractère, son accord) ou
   **personnage inventé** (sans vraie personne, obligatoire pour un client qui n'a pas donné son accord).
2. Sa fiche (jauges, voix, accord).
3. Paiement : **xx €, prix à fixer** (question ouverte ci-dessous).
4. **Son entrée** : la fiche d'identité animée (« NOUVEAU PERSONNAGE », nom, rôle, une jauge), son premier épisode prévu
   (le moteur écrit une arrivée), le générique mis à jour.

Un personnage retiré (départ, accord retiré) sort de la série : plus aucun nouvel épisode avec lui ; les épisodes déjà
publiés restent sur les réseaux du pro, ClikMe retire ses copies.

### 11.6 Coûts (estimés à partir des mesures du 20 décembre 2026)

| Poste | Coût | Quand |
| --- | --- | --- |
| Un personnage (image de base + 2 à 3 rushes 5 s 720p) | ≈ 0,80 à 1,20 $ (estimé) | une fois |
| Troupe de départ (patron, Ange, Démon, 1 employé, client inventé) | ≈ 4 à 5 $ (estimé) | une fois, à l'inscription |
| Épisode de lancement monté (voix, jingle) | ≈ 0,05 $ | une fois, puis à chaque arrivée |
| La semaine (1 spectacle 8 s 720p + 3 montés + voix) | ≈ 0,85 $ (comparatif du 20 déc.) | chaque semaine |
| Annonce au bord | ≈ 0,01 $ (voix) | à la demande |
| Annonce dans la scène, fixe | ≈ 0,05 à 0,15 $ (image intégrée) | à la demande |
| Annonce dans la scène, animée | ≈ 0,60 $ | 1 par mois comprise, puis crédits |

Mois type : 4 semaines (≈ 3,40 $) + 1 annonce animée (≈ 0,60 $) + annonces au bord ≈ **4,1 $**, sous le plafond de 5 € d'IA
par mois. L'inscription (≈ 4 à 5 $) se paie sur les premiers mois ou par des frais d'entrée : à décider. Les relances
(« Refaire ») sont le poste à surveiller : chacune d'un épisode spectacle coûte ≈ 0,60 $.

### 11.7 Les réglages commerciaux (20 décembre 2026)

Décidé par le propriétaire : l'employé (et tout personnage réel) passe par **un simple lien, gratuit**, sans compte.
Proposé par l'ingénieur et validé par le propriétaire (« parfait », 20 décembre 2026, 16 h) :

- **Nouveau personnage : 9,90 €**, payé une fois (coût ≈ 1 $).
- **5 personnages compris** : le patron, son Ange, son Démon et 2 au choix.
- **« Refaire »** : illimité pour les 3 épisodes montés (presque gratuits) ; 1 par semaine compris pour l'épisode spectacle.
- **Annonces** : au bord, illimitées ; dans la scène fixe, 10 par mois ; animée, 1 par mois puis crédits.
- **Pas de frais d'inscription** : l'abonnement absorbe la troupe (≈ 4 à 5 $ une fois).

## 12. Partie technique (20 décembre 2026)

Écrite à la demande du propriétaire (« tout est prêt à coder ? »). Elle s'appuie sur ce qui existe déjà dans le dépôt.
Décidé le 20 décembre 2026 : on code tout (lots P1 à P7) avant le test ; le lot P0 (outil de démo) n'est pas fait.

### 12.1 Où ça vit

Dans **l'espace pro existant** (le comptoir du commerçant, `src/app/autour-de-moi/assistante/`, son jeton pro et son
lien court `/p/`), comme le Studio du comptoir (`outils/clikme-studio/LISEZ-MOI.md` § 14) : une nouvelle entrée
**🎬 Ma série** qui ouvre les quatre onglets du § 11 (Ma série, ＋ Créer, Ma troupe, Compte). Derrière un interrupteur
`CLIKME_PRO_SERIE`, éteint par défaut ; la CI le teste allumé.

### 12.2 Trois moteurs, deux endroits

| Travail | Où | Avec quoi (existe déjà) |
| --- | --- | --- |
| Fabriquer un personnage (image de base, rushes) | serveur | `imageDeBase` (`rushes-serveur.ts`), `commanderUneVideoGoogle` / `suivreChezGoogle` (`pieces-vivantes-serveur.ts`), modèle de `ange-demon-fabrique-serveur.ts` (marque de demande, passages qui avancent, 3 ratés = arrêt, `MARGE_AILES`) |
| Écrire la semaine, les annonces, les répliques | serveur | Gemini texte (JSON), la bible du § 10, la mémoire, la bibliothèque de ressorts |
| Les voix | serveur | Gemini TTS, une voix fixe par personnage, chaque réplique gardée en fichier (rejouée sans payer) |
| L'épisode spectacle (scène animée) | serveur | image de départ intégrée + vidéo 8 s 720p (Gemini, comme les essais) |
| **Le montage** (cadre, Mini-moi au bord, bulles, assombrir, générique, Précédemment, À suivre, voix, musique, bruitages) | **téléphone** | comme le Studio du comptoir et `video-du-post.ts` : toile 720×1280, `detourer()` de `detourage-vert.ts`, Web Audio, `MediaRecorder` (MP4 sur iPhone, WebM ailleurs) |

**Pourquoi le montage dans le téléphone** : pas de serveur vidéo à louer ni de fonction Vercel de plusieurs minutes, et
c'est déjà ainsi que l'appli monte ses films. Le prix : chaque épisode se joue une fois à l'écran pendant qu'il
s'enregistre (≈ 20 s par épisode). Le pro le voit « se faire », et l'épisode est ensuite gardé sur le serveur pour
Partager et Enregistrer. Les essais Python du 20 décembre (`clikme-pro/outil/` dans le dossier du projet) servent de
référence image par image.

### 12.3 Les données

Comme le reste de l'appli : des fichiers JSON et des médias dans le stockage, sous le dossier du commerce
(`<pro>/serie-pro/`).

- `serie.json` : nom, métier, ton, plafond du mois, compteurs de coûts.
- `personnages/<id>.json` : type (patron, ange, démon, employé, client inventé, fournisseur…), nom, rôle, les 7 réglages
  (4 visibles + 3 internes), voix choisie ou enregistrée, **accord** (date, qui l'a coché, depuis quel appareil, retrait),
  état de fabrication et coût ; ses médias à côté (selfie, image de base, rushes).
- `semaines/<date>.json` : la photo, le plan des 4 épisodes, chaque épisode (répliques, effets, rushes utilisés, état,
  « Refaire » restants), ce qui a été partagé ou enregistré.
- `annonces/<id>.json` : texte du pro, Mini-moi choisis, placement, texte final, voix.
- `memoire.json` : la bible vivante (faits validés, relations, fils ouverts, suites promises, ressorts utilisés, arc du
  mois). Seuls des faits **montrés dans un épisode validé** y entrent.

### 12.4 Le lien de l'employé (et de tout nouveau personnage réel)

Un lien signé, à usage unique, envoyé par WhatsApp. Il ouvre une page **sans compte** : selfie, caractère (jauges), voix
(choisie ou enregistrée), accord coché par la personne elle-même. Le même lien, gardé, permet de **se retirer** : plus
aucun nouvel épisode avec elle, ses médias effacés chez ClikMe.

### 12.5 Le paiement

Stripe Checkout, comme la boutique (`boutique-serveur.ts`) : un paiement unique par nouveau personnage (prix à fixer).
L'abonnement : § 12.11.

### 12.6 Le plafond d'IA

Chaque appel payant ajoute son coût mesuré au compteur du mois de `serie.json`. Au-delà du plafond (5 € par mois), les
générations payantes (épisode spectacle, annonce animée, « Refaire » d'un spectacle) attendent un crédit ; le montage, les
annonces au bord et la relecture restent libres.

### 12.7 Les lots

| Lot | Contenu | Coût IA de l'essai |
| --- | --- | --- |
| P0 (facultatif) | **Outil de démo** pour le propriétaire : photo d'un pro sur place + métier → une semaine jouée par la troupe fictive (Kilian, Élodie, Ange, Démon), sans compte pro. Sert au test du § 8. | ≈ 1 $ par démo |
| P1 | 🎬 Ma série + inscription (commerce, ton, troupe, selfies, fiches, accords, lien employé) + fabrication des personnages | ≈ 4 à 5 $ par troupe |
| P2 | Écriture de la semaine + montage dans le téléphone des épisodes montés (cadre, bord, bulles, voix, musique) | ≈ 0,05 $ |
| P3 | Épisode spectacle + Précédemment / À suivre + mémoire | ≈ 0,60 $ |
| P4 | « Tes 4 épisodes sont prêts » : Partager, Enregistrer, rappel facultatif | 0 $ |
| P5 | Annonces (au bord, dans la scène, animée) | ≈ 0,01 à 0,60 $ |
| P6 | Nouveau personnage + Stripe | ≈ 1 $ |
| P7 | Compteurs de coûts et plafond mensuel | 0 $ |

Chaque lot : une PR, un essai navigateur sur le faux Supabase (`scripts/faux-supabase.mjs`), aucune génération payante
dans la CI (réponses enregistrées).

### 12.8 Où on en est

- **P1 codé (20 décembre 2026)**, derrière l'interrupteur `CLIKME_PRO_SERIE=1` (éteint en production tant qu'il n'est
  pas allumé sur Vercel) :
  - données : `src/lib/direct/serie-pro.ts` (rôles, jauges, voix, tons, réglages commerciaux, consignes) ; serveur :
    `serie-pro-serveur.ts` (seau privé des Mini-moi, `serie-pro/<id du commerce>/`) ;
  - route pro `api/site-internet/pro/serie` (jeton pro) ; lien employé `api/serie-pro/invitation` et page
    `/serie-pro/<jeton>` (sans compte : selfie, accord, caractère, voix, « Sortir de la série » qui efface son Mini-moi) ;
  - écrans : `/autour-de-moi/assistante/serie?site=&k=` (carte « 🎬 Ma série » en tête du comptoir) : les six étapes de
    l'inscription, puis Ma série · ＋ Créer · Ma troupe · Compte ;
  - fabrication : le selfie fait l'image de base tout de suite (≈ 0,067 $, le selfie n'est jamais gardé, 3 essais par
    jour et par personne) ; l'Ange, le Démon et les personnages inventés partent du Mini-moi du patron ; puis deux rushes
    par personnage (« calme » et « parle », 360p 3 s, ≈ 0,076 $ chacun), assis avec la marge des ailes (`MARGE_AILES`).
    Une troupe de 5 ≈ **1,10 $** (mesuré sur les fausses réponses : 5 images + 10 rushes). Les gestes de plus (regarder,
    rire, se facepalmer) viendront avec P2 s'ils servent au montage ;
  - le coût de chaque génération est compté par mois dans `serie.json` (`couts`) dès qu'elle part ; le plafond : P7 ;
  - au-delà de 5 personnages : refusé (402) en attendant P6 (Stripe, 9,90 €) ;
  - essai : `scripts/navigateur/serie-pro.mjs`.
- **P2 codé (20 décembre 2026)** : « ＋ Créer » ouvre la semaine.
  - la photo de la semaine (`semaines/<lundi>/photo.jpg`) ; une autre photo recommence la semaine tant qu'aucun épisode
    n'est validé ;
  - l'histoire : le moteur de texte (`gemini-3.8-flash`, ≈ 0,004 $) reçoit la photo et la bible
    (`serie-pro-semaine.ts`, `consigneSemaine` : la troupe avec ses jauges, le ton, aucun fait réel inventé, jamais
    rien d'humiliant pour une vraie personne) et rend 4 épisodes liés (lundi, mercredi, vendredi, dimanche), 3 à 6
    répliques chacun, un « À suivre » sauf le dimanche ; « ↻ Autre histoire » et « ↻ Refaire l'épisode » (un seul) ;
    un épisode validé n'est jamais réécrit ;
  - les voix : Gemini TTS (`gemini-3.8-flash-tts`, ≈ 0,0015 $ par réplique), la voix fixe de chaque personnage, gardée
    en WAV et rejouée sans payer ; un gros mot (`^…^`) est bipé : « #@%! » à l'écran, « bip » à la voix (sauf Sans
    filtre) ;
  - le montage, dans le téléphone (`montage-episode.ts`) : carton d'ouverture, photo encadrée de blanc, la troupe assise
    sur le bord (rushes « parle » / « calme » détourés), bulle qui part de celui qui parle avec son nom, écoutants
    assombris à partir de trois, « À suivre… » ; filmé avec le son (MediaRecorder), déposé par une adresse signée,
    puis validé.
- **P3 codé (20 décembre 2026)** : le spectacle, Précédemment, la mémoire.
  - l'épisode 1 en spectacle (« 🎬 Tourner la scène animée », 1 par semaine, `SPECTACLES_PAR_SEMAINE`) : la vraie photo
    et les Mini-moi de la distribution font une image (`gemini-3-pro-image`, ≈ 0,134 $, réglable par
    `CLIKME_PRO_SPECTACLE_IMAGE_MODEL`), puis une scène animée de 8 s en 720p (≈ 0,56 $), rangée dans
    `semaines/<lundi>/spectacle/` ; l'écran la suit toutes les 15 s ; une 2e la même semaine est refusée (429) ;
    le montage la passe en plein écran, bulles en haut ;
  - « PRÉCÉDEMMENT CHEZ … » au début des épisodes 2 à 4 (et du 1er quand la mémoire a déjà une semaine) : l'Ange puis le
    Démon, assis au bord d'une image tirée de la vidéo de l'épisode d'avant, rappellent les seuls faits joués (écrits
    avec l'histoire, voix comprises) ;
  - la mémoire (`serie-pro/<id>/memoire.json`) : chaque épisode validé y laisse son résumé, ses fils ouverts et ses
    ressorts (16 derniers gardés) ; elle est relue avant chaque nouvelle histoire pour suivre les fils et ne pas répéter.
- **P4 codé (20 décembre 2026)** : « Tes 4 épisodes sont prêts ».
  - chaque épisode validé a **📤 Partager** (la vidéo par la feuille du téléphone pour Instagram, TikTok… ; WhatsApp,
    Facebook, « 🔗 Copier le lien ») et **⬇️ Enregistrer** ; les quatre prêts : la liste avec les deux boutons, dans
    l'ordre de l'histoire ; le pro publie quand il veut, on note seulement où (« ✓ Partagé ») ;
  - le lien public `/serie-pro/episode/<jeton>` (`serie-pro/_episodes/<jeton>.json`) : la vidéo en grand, le titre ; il
    suit l'épisode s'il est remonté ;
  - « Ma série » : les quatre vignettes de la semaine (À monter, Prêt, ✓ Partagé ; un toucher ouvre l'épisode),
    « 🔔 Aujourd'hui : l'épisode n » le jour venu, « Prochaine photo : lundi » ;
  - le rappel (Compte, éteint par défaut, 9 h, 12 h, 18 h ou 20 h) : « 📅 Ajouter le rappel à mon agenda » donne un
    fichier d'agenda qui sonne lundi, mercredi, vendredi et dimanche (le comptoir n'a pas de notifications à lui).
- **P5 codé (20 décembre 2026)** : les annonces (`serie-pro-annonce.ts`, `serie-pro-annonce-serveur.ts`, `annonce.tsx`).
  - « ＋ Créer » ouvre une feuille : l'épisode de la semaine, une annonce, un nouveau personnage ;
  - quoi et qui : ses mots (300 caractères), un à trois Mini-moi (un 4e toucher remplace le plus ancien), où (au bord :
    illimité ; dans la scène : 10 par mois ; animée : 1 par mois), la voix (leurs voix IA, sa voix enregistrée réplique
    par réplique, ou les bulles seules), la photo de la semaine ou une autre ;
  - « ✨ L'IA écrit » trois dialogues à partir de ses seuls mots (jamais un prix, une date, une promotion qu'il n'a pas
    écrits, ≈ 0,004 $) ou « ✍️ J'écris » (une ligne par Mini-moi) ;
  - dans la scène : une image (photo + Mini-moi, `gemini-3.1-flash-image`, ≈ 0,067 $, réglable par
    `CLIKME_PRO_ANNONCE_IMAGE_MODEL`) ; animée : cette image puis 8 s en 720p (≈ 0,56 $) ;
  - l'aperçu monté dans le téléphone (même montage, carton « 📣 Annonce »), « ✓ Garder » : épinglée 7 jours en haut de
    « Ma série » avec Partager ; le même lien public que les épisodes ; « 🗑️ Effacer » ;
  - rangé sous `serie-pro/<id>/annonces/<id>/`, l'index `annonces.json`, les quotas du mois dans `serie.json`
    (`annoncesMois`) ; la mémoire garde seulement ce qui a été annoncé (« Déjà annoncé », pas une histoire).
- **P6 codé (20 décembre 2026)** : un personnage de plus (`serie-pro-paiement-serveur.ts`).
  - au-delà des 5 compris, « Ajouter un personnage » devient « 💳 Payer 9,90 € et l'ajouter » : Stripe Checkout (comme la
    boutique, sans webhook) ; la commande attend sous `serie-pro/_commandes/<id>.json` ;
  - le retour se fait sur `/serie-pro/paye` : on demande à Stripe que la session soit payée pour cette commande, puis le
    personnage entre dans la troupe (une seule fois, hors des 5 compris) ; l'adresse privée du pro ne part jamais chez
    Stripe (le téléphone la garde et y revient, puis reprend : selfie, lien ou personnage inventé) ;
  - son arrivée : arrivé après le lancement, depuis moins de 8 jours, la semaine écrit son entrée (« NOUVEAU DANS LA
    SÉRIE ») ;
  - essais : un faux Stripe Checkout dans le faux Supabase (`CLIKME_PRO_STRIPE_BASE`, essais seulement).
- **P7 codé (20 décembre 2026)** : les compteurs et le plafond.
  - chaque génération compte dans `serie.json` : `couts` (tout, par mois) et `usage` (sans la fabrication de la troupe :
    c'est lui qui se compare au plafond) ;
  - le plafond : 5 € (≈ 5,40 $, `CLIKME_PRO_PLAFOND_DOLLARS`) par commerce et par mois ; au-delà, le spectacle et les
    scènes d'annonce (image, animée) sont refusés (402) jusqu'au 1er ; l'écriture, les voix, le montage et les annonces
    au bord restent libres ; rien ne part avant la vérification ;
  - Compte : « Ton crédit d'IA : n % utilisé » et les annonces qui restent ce mois-ci ;
  - `/admin/humain/serie-pro` : chaque commerce, sa troupe, ses personnages payés, l'IA du mois, l'usage face au
    plafond, le total depuis le début.
- **pro.clikme.fr (20 décembre 2026)** : la racine sert l'inscription (la page d'arrivée des pros depuis le 21 déc.), `pro.clikme.fr/<code>` le lien privé du pro (comme
  `clikme.fr/p/<code>`), le reste de l'appli répond comme sur clikme.fr (`src/lib/hote-pro.ts`, `src/proxy.ts`). Côté
  propriétaire : le domaine ajouté sur Vercel et sa ligne DNS. Les liens montrés au pro restent en clikme.fr.
- **⭐ Le client guest et 🏘️ le voisin (21 décembre 2026, maquette validée par le propriétaire :
  https://claude.ai/artifact/8r4E2gLUkHN1hRBUQfor5H)** : `serie-pro-invites.ts`, `serie-pro-invites-serveur.ts`,
  `serie/invites.tsx`. Dans l'épisode spectacle (le 1), deux boutons. « Inviter 1 client guest » (un par semaine) : un
  prénom et un rôle, un lien WhatsApp (`/serie-pro/guest/<jeton>`, sans compte) ; le client fait son selfie avec son
  accord, son Mini-moi (une image ≈ 0,067 $, comptée dans la série du pro) joue dans l'épisode ; il peut dire non, ou se
  retirer (ses répliques s'en vont ; épisode déjà sorti : son lien public est coupé). « Inviter un voisin » (un par
  semaine) : un commerce de sa ville qui a sa série, et un sujet de quartier ; la demande arrive dans la série du voisin
  (Ma série, en haut) : Oui / Non merci. Avec son oui, son patron et son Démon (ses Mini-moi, déjà faits : 0 $) entrent
  dans l'épisode ; il relit (et peut changer) leurs répliques, et rien ne se tourne ni ne se valide avant (« ✓ Ça me
  va »). Vannes bon enfant, jamais contre son commerce. L'épisode validé lui revient (« ▶ Voir et partager »). Les
  invités ne jouent que dans l'épisode 1 ; « ↻ Réécrire l'épisode avec… » les y fait entrer.
- **🛡️ Les garde-fous du spectacle animé (21 décembre 2026, leçons de la série investisseur)** : la vidéo générée est
  muette au montage (c'était déjà le cas : les voix fixes sont posées par-dessus, jamais un son inventé) ; la consigne
  demande des bouches FERMÉES (tout passe par les gestes et les visages : pas de bouche qui parle sans sa voix ni à la
  place d'un autre) et des regards vers les autres ou l'objet, jamais dans le vide ; un contrôle regarde la vidéo avant
  que le pro la voie (`consigneControleSpectacle`, ≈ 0,001 $ ; `CLIKME_PRO_CONTROLE_SPECTACLE=0` l'éteint) : raté, la
  scène n'est pas montrée et se retourne sans rien lui prendre.
- **La page d'arrivée des pros (refaite le 27 décembre 2026, § 12.17) et « Créer ma série » (21 décembre 2026, maquette validée par le propriétaire :
  https://claude.ai/artifact/WAAffWxUt1oh3Jt2gGsqju)** : la racine de pro.clikme.fr sert maintenant `/commerce` (et non
  plus l'ancienne inscription, son logo et ses questions d'un autre concept) : l'épisode 1 de Kilian, « Votre commerce
  devient une série. », comment ça marche, une semaine chez Kilian, « Vous gardez la main ». « Créer ma série » pose
  trois questions (le nom du commerce, le métier, la ville) ; `/api/serie-pro/creer` crée en silence la page (sans fiche
  Google, rien de payant), le jeton pro et la série, puis le pro arrive directement dans Ma série au selfie
  (`&depart=selfie`). Garde-fous : 3 séries par IP et par jour, 150 par jour. Ces pros ont `metadata.serie_pro` : leur
  lien `/p/<code>` (et `pro.clikme.fr/<code>`) ouvre Ma série, pas le comptoir. Le téléphone garde le lien
  (« J'ai déjà ma série ») ; l'onglet Compte l'affiche avec « Copier le lien ». Le renvoyer par SMS ou e-mail : pas fait.
- **La fiche d'identité animée (21 décembre 2026)** : un personnage arrivé après le lancement reçoit sa fiche
  « ✨ NOUVEAU PERSONNAGE » (portrait, nom, métier, sa jauge la plus forte qui se remplit, tampon « ENTRÉE ») juste avant
  sa première réplique, dans le premier épisode de la semaine où il parle (2,6 s, `FICHE` dans `montage-episode.ts`).
  À la validation, l'épisode est noté dans `presente` (« <lundi>#<n> ») : la fiche ne repasse plus ailleurs. La troupe du
  lancement n'en a pas (le générique la présente). Règle : `fichesDeLEpisode` (`serie-pro.ts`).
- **▶ Écouter chaque voix (21 décembre 2026)** : dans la fiche d'un personnage, ▶ à côté de chaque voix joue son extrait
  (« Salut ! C'est moi qui vais jouer dans ta série. Alors, on tourne quand ? »), tourné une fois avec l'accord du
  propriétaire (≈ 0,01 $ les 8) et rangé dans `public/serie-pro/voix/<voix>.mp3` ; gratuit à écouter. Pour une voix de
  plus : `scripts/serie-pro-echantillons.mjs <Voix>` (génération payante : demander).
- **Refaire le spectacle et crédits (21 décembre 2026, décidé par le propriétaire)** : le spectacle de la semaine est
  compris ; le refaire prend un des **2 Refaire gratuits du mois** (`REFAIRE_GRATUITS_PAR_MOIS`, comptés dans le
  plafond, remonté à 5,70 $), puis un **crédit acheté** (packs de **5 crédits à 4,90 €**, Stripe Checkout comme un
  personnage de plus, `acheter-credits` ; un crédit = un spectacle refait, hors plafond). Un tournage raté se retente sans
  rien prendre ; un épisode validé ne se refait plus. `serie.json` : `refaits` (par mois), `credits`, `commandesCredits`.
  Compte : « 🎟️ Refaire le spectacle ».
- L'abonnement 29,90 € HT : codé le 22 décembre 2026, éteint par défaut (§ 12.11).

### 12.10 L'option avis et le parrainage (22 décembre 2026)

**La suite côté client (son rôle, garder son Mini-moi, y jouer) : `mini-clikme.md`, qui l'emporte pour ce que voit le client.**

Maquette validée par le propriétaire le 22 décembre 2026 : https://claude.ai/artifact/EmRFP67BAtkrKZin9DyMAY. Prix choisi
par lui : **un pack de 30 clients avec leur Mini-moi pour 9,90 €, sans date limite** (précisé le 22 décembre 2026, 9 h 14 :
« 9,90 pour 30 clients plutôt que par mois ») ; pack vide, rien n'est bloqué, le client s'assoit en silhouette ; le pro
reprend un pack quand il veut. Un pack acheté une fois garde l'invitation et les vidéos-messages ouvertes. Pour essayer sans payer, l'admin offre 5 Mini-moi de clients au commerce de son choix (`/admin/humain/serie-pro`, « Offrir 5 »). Code : `serie-pro-avis.ts` (réglages, consignes), `serie-pro-avis-serveur.ts`, `avis.tsx` (le
pro), `avis-montage.ts`, `/serie-pro/avis/[jeton]` (le client), `/serie-pro/message/[jeton]` (la vidéo-message), route
client `/api/serie-pro/avis`, gestes `avis-*` de la route pro. Essai : `scripts/navigateur/serie-pro-avis.mjs`.

- **L'invitation** (＋ Créer → « ⭐ Inviter à laisser un avis », ou la carte « ⭐ Mes avis ») : 1. la photo à mettre en
  avant, 2. qui parle (1 ou 2 Mini-moi), 3. le scénario (le verdict, le procès, l'interview, le pari), 4. la phrase
  (l'IA en propose trois, « ↻ Une autre », « ✎ J'écris moi-même » ; jamais de prix, de cadeau ni de « mets 5 étoiles »).
  Leurs voix, puis le montage dans le téléphone : la place vide (silhouette en pointillés) ENTRE ses Mini-moi. Le lien
  reste le même d'une invitation à l'autre. Diffuser : story avec l'autocollant « Lien » (vidéo partagée ou enregistrée,
  lien copié), WhatsApp, QR pour le comptoir.
- **Le client** (sans compte, son téléphone garde son avis) : « ✨ Faire mon Mini-moi » → prénom, selfie, son accord →
  UNE image (≈ 0,067 $) et UN rush de 3 s, assis de face, clin d'œil (≈ 0,076 $), jamais les 12. Trois selfies par
  téléphone, par commerce et par jour. Sans selfie, ou pack vide : la silhouette. Il met 1 à 5 étoiles et
  dit ce qu'il a à dire ; les Mini-moi du pro le couvrent de compliments écrits sur SES mots (jamais son physique,
  aucun fait inventé, merci pour sa franchise si la note est basse), dits avec leurs voix. Sa vidéo se monte dans son
  téléphone. « Recevoir ma vidéo » (e-mail ou téléphone) et, case à part, son accord aux cadeaux du commerce. « Tout
  effacer » à tout moment. Coûts comptés en fabrication (hors crédit d'IA du mois : l'option est payée à part).
- **Mes avis** : tous (même les moins bons), les plus récents d'abord. Le pro coche un, plusieurs ou tous ceux qui ont
  dit oui aux cadeaux → une vidéo-message (son premier Mini-moi de l'invitation remercie) avec un cadeau : son
  Mini-moi, sa vidéo en scène, ou une promo (SES mots). Chacun a sa page (`/serie-pro/message/<jeton>` : son prénom, la
  vidéo, son cadeau, « Ne plus rien recevoir ») ; le pro l'envoie par WhatsApp ou e-mail depuis son téléphone (rien ne
  part de nos serveurs).
- **🤝 Parrainage** (Compte → « Fais venir un pro ») : son lien `pro.clikme.fr/?p=<son slug>` ; quand le pro venu par
  ce lien lance sa série, le parrain reçoit **3 personnages offerts** (`offerts`, ajoutés aux 5 compris), une seule
  fois par filleul.
- Paiement : Stripe Checkout payé une fois (comme un personnage de plus), commande `quoi: "avis"` ; `verifierAchat`
  ajoute 30 Mini-moi à `serie.avis.restants`, une seule fois par commande. Chaque selfie de client en prend un.

---


### 12.11 L'abonnement (22 décembre 2026)

Décidé par le propriétaire le 22 décembre 2026 :

- **29,90 € HT par mois** (35,88 € TTC), par Stripe Checkout en mode abonnement, reconduit chaque mois, sans engagement.
  Sa SAS facture la TVA : **tous les prix de ClikMe Pro sont HT** (personnage en plus 9,90 €, 5 crédits 4,90 €, pack avis
  9,90 €) et Stripe encaisse le TTC. Le taux est réglé une seule fois : `TVA_POURCENT` (20) dans `serie-pro.ts`.
- **Une semaine gratuite** (`JOURS_ESSAI = 7`), comptée depuis « Entrer dans ma série », sans carte bancaire.
- Après l'essai, sans abonnement (ou résilié, ou impayé plus de 3 jours après la fin de la période) : **la série est en
  pause**. Plus rien de neuf n'est fabriqué (spectacle, épisodes écrits, voix, annonces, invitation et Mini-moi des
  clients, personnages, achats) : la route répond 402. Ses épisodes, ses avis et ses liens restent visibles et
  partageables ; tout repart dès qu'il s'abonne.
- Pas de webhook : au retour du paiement, on demande à Stripe la session et l'abonnement (`verifierAchat`) ; ensuite
  l'abonnement est relu chez Stripe au plus toutes les 6 heures (`relireAbonnement`). « Gérer mon abonnement » ouvre le
  portail client de Stripe (carte, factures, résilier) : il doit être activé une fois dans le tableau de bord Stripe.
- À l'écran : « 📅 Mon abonnement » en haut de ⚙️ Compte ; dans Ma série, un bandeau les 3 derniers jours de l'essai et
  pendant la pause.
- **Éteint tant que `CLIKME_PRO_ABONNEMENT=1` n'est pas posé sur Vercel** : rien ne se montre, rien ne se bloque. Les
  prix HT (encaissés TTC) valent dès la fusion.
- Essai : `scripts/navigateur/serie-pro-abonnement.mjs`.


### 12.12 Tous les métiers, pas seulement les commerces (23 décembre 2026)

Demandé par le propriétaire le 23 décembre 2026 (« il n'y a pas mon métier : hypnothérapeute, et il manque tout un tas de
métiers autres que commerçant ») :

- Le métier reste un **texte libre** : il part tel quel dans chaque consigne de l'IA (tenues des Mini-moi, semaine,
  invitation à laisser un avis, compliments, annonces). Écrire « Hypnothérapeute » marchait déjà.
- `src/lib/direct/serie-pro-metiers.ts` : cinq familles (commerce et restauration, bien-être et santé, artisans, services
  et conseil, sport et loisirs) de six métiers chacune, proposées d'un toucher dans « Créer ma série » ; la famille devinée
  d'un métier écrit à la main (`familleDuMetier`, « commerce » par défaut).
- Ce que la famille change dans les consignes : ce que la photo de la semaine peut montrer (le cabinet, un chantier, la
  salle… au lieu d'« un produit ») et le lieu de l'invitation à laisser un avis.
- **Bien-être et santé** : deux règles ajoutées à chaque consigne : aucune promesse de résultat ou de guérison, aucun
  conseil médical, aucun symptôme ni traitement ; et **le secret** : jamais un mot sur la raison pour laquelle un client ou
  un patient consulte (un client joué ne parle jamais de son problème).
- À l'écran, « commerce » devient « entreprise » ou « pro » là où il désignait le pro (formulaire, première étape, invités,
  QR « à ton accueil », « Montre ce message en arrivant »). Le titre de pro.clikme.fr devient « Votre activité devient une
  série. » (convient aussi à un indépendant).
- Essai : `scripts/navigateur/serie-pro-metiers.mjs`.

### 12.13 Le Mini-moi fait avec la recette de ClikMe (23 décembre 2026)

Le propriétaire, 23 décembre 2026, après avoir fait le sien : le Mini-moi « n'a plus rien à voir avec nos réglages
d'OpenAI pour la construction de nos Mini-moi ». La cause : ClikMe Pro le faisait avec le moteur d'image de Google
(`imageDeBase`) et une consigne courte qui ne décrit pas le visage ; le cube vert sous lui revenait parfois en gris, et le
détourage le laissait.

- `src/lib/direct/serie-pro-mini-moi-serveur.ts` : la recette de « C'est moi ! » (`decrireTraits`, la tête re-sculptée,
  OpenAI en fidélité et qualité hautes, fond transparent), assis sur un bord invisible, jambes dans le vide, dans la tenue
  de son métier (`consigneSculpteeAuBord`, `perso-consignes.ts`). Le Mini-moi est ensuite posé sur le vert pur : `base.png`
  (sur le vert) et `assis.webp` (détouré) gardent leur nom et leur rôle, sans siège à effacer.
- Son Ange, son Démon (`consigneMemeAuBord`) et les personnages inventés (`consigneAutreAuBord`) partent de son Mini-moi
  avec le même moteur. Le client invité et le client de l'avis (rôle normal) aussi.
- Les rôles du client (Ange, Démon, Héros… : `tenueDuRole`), l'ami d'une place réservée et les cadenas du petit ClikMe
  (`changementDeRole`, à partir d'un Mini-moi déjà à lui) y sont passés aussi.
- Restent chez Google : la pose debout des mouvements (petit ClikMe), les scènes et le spectacle. Sans clé
  OpenAI, l'ancien chemin sert encore.
- Coût d'une image : ≈ 0,05 $ au lieu de 0,067 $ (`COUTS`, `COUT_AVIS`) ; les rushes ne changent pas.
- Le même jour, après son premier essai : le Mini-moi est cadré assis à 72 % de la hauteur (là où sa largeur retombe sous
  les genoux), les deux tiers de la hauteur au plus ; le rond montre sa tête (`Rond`, 38 %). Un personnage « raté » (ses
  vidéos) se relance d'un bouton « ↻ Relancer » sur l'écran de la fabrication : son image est gardée et recadrée, seules
  ses vidéos repartent ; la raison de l'échec s'affiche sous son nom ; un rush n'est compté que si Google l'accepte.
  L'attente du Mini-moi devient un écran animé (`AttenteMiniMoi`).
- 24 décembre 2026 (son essai du matin) : un bandeau « On fabrique en ce moment » (étape réelle, 2 à 4 minutes, on peut
  fermer l'appli) sur les écrans 3/6 et 4/6 ; le vrai état de chacun sur 3/6 ; le bouton Valider toujours visible ; les
  voix rangées en voix d'homme et voix de femme. Puis, maquette validée le même jour
  (https://claude.ai/artifact/VeNEFKmUed8x4hw7a2dmYK) : 4/6 devient « Ta fiche de personnage » (barre « Fiche complète »,
  caractères en badges, jauges en crans avec un mot, voix en deux onglets) ; 6/6 devient « Ta troupe arrive sur le
  plateau » (une scène où chacun monte quand il est prêt, le compte, une durée, ses trois étapes : image, vidéo 1,
  vidéo 2). Le même jour : l'écran « Ta troupe est prête » est retiré (le lever de rideau entre dans la série) ; un refus
  de Google (« guardrails ») arrête tout de suite et « Relancer » redessine le personnage ; l'accueil « Ma série » est refait
  d'après une maquette validée (https://claude.ai/artifact/7pBHj8wxqSGLAkahVK9KUq) : le plateau avec le nom du commerce
  et toute la troupe nommée (la photo de la semaine en décor), une seule grande action (la photo, puis l'épisode du jour),
  la semaine en 4 cases, puis Mes avis et Mes annonces.
- 24 décembre 2026, midi (« parfait ») : la troupe passe sur les NUAGES, à l'accueil et au 6/6 : le ciel en vidéo de
  l'espace des particuliers (`public/mini/decors/ange.mp4`), chacun assis sur son petit nuage qui flotte (l'Ange, le patron
  et le Démon devant, en grand ; les autres derrière, 4 au plus), et un nuage « ＋ Ajouter » qui dit avant « compris » ou
  « 9,90 € HT ». Rien à payer : décor et nuage existaient déjà.
- Sur ordinateur (24 décembre 2026, demande de Marius : « fais comme avec les particuliers ») : comme « Moi » des
  particuliers, le ciel et la troupe sur ses nuages occupent la moitié gauche de l'écran, en grand, avec le nom de la
  série ; le reste de chaque écran Pro (inscription, Ma série, Créer, Ma troupe, Compte, avis, annonces) est à droite.
  Plus de colonne de téléphone sur un fond clair. Les noms sur les nuages sont sur une pastille lisible ; la phrase de la
  photo de la semaine suit le métier (« le cabinet, un fauteuil… » pour un thérapeute).
- Créer, Ma troupe et Compte sur les nuages (maquette https://claude.ai/artifact/AQWr7MSR2QwdSStiKa2W8K validée par
  Marius le 24 décembre 2026) : chacun s'ouvre sous le même ciel (à gauche sur ordinateur). Créer devient un onglet
  avec quatre grandes cartes ; le Mini-moi qui s'en occupe le dit dans une bulle (le Démon pour l'épisode, l'Ange pour
  l'annonce, le patron pour les avis, le nuage « ＋ Ajouter » pour un personnage). Ma troupe : on touche un Mini-moi,
  sur son nuage ou dans la rangée, et sa fiche s'ouvre dessous (caractère, jauges, voix, « Modifier sa fiche »,
  selfie). Compte : le patron seul sur son nuage (« Tout est en ordre. »), les réglages dessous dans des cartes.
- 🔑 Retrouver son lien privé (24 décembre 2026, accord de Marius) : le pro peut donner son e-mail en créant sa série
  (facultatif) ou dans Compte (ce qui demande déjà son lien). Sur pro.clikme.fr, « J'ai déjà ma série » puis « M'envoyer
  mon lien » : le lien ne part qu'à cette adresse enregistrée (`metadata.serie_pro_email`), par e-mail seulement (pas de
  SMS, qui coûterait), trois fois par heure au plus ; la réponse est la même que l'adresse soit connue ou non
  (`src/lib/direct/serie-pro-lien-serveur.ts`, `/api/serie-pro/lien-perdu`).

### 12.14 Les codes gratuits pour les pros (26 décembre 2026)

Décidé par le propriétaire (« oui ») : dans `/admin/humain/codes`, onglet « Pros », il crée des codes qui offrent **un mois
d'abonnement**, **un pack avis** (30 clients), **5 crédits** de spectacle ou **un personnage de plus**. Chaque code sert une seule
fois ; ce qu'il coûte au plus en IA est écrit avant de le créer.

- Le pro touche « 🎁 J'ai un code » (Compte, bandeau de pause, pack avis, personnage de plus) et colle le code ou tout le message.
- **Un mois offert ne passe jamais par Stripe** : une date (`abonnement.offertJusqua`), pas de carte, donc aucun prélèvement à la
  fin. Il commence quand finit ce que le pro a déjà (essai, autre mois offert, abonnement résilié). Ensuite la série se met en
  pause, sauf s'il s'abonne lui-même ; le bouton ne revient que les 3 derniers jours, pour qu'il ne paie pas un mois déjà offert.
- Un code refusé n'est pas perdu : déjà abonné, série pas encore lancée, abonnement pas encore ouvert
  (`CLIKME_PRO_ABONNEMENT`), ou pack pendant une pause.
- Un code de pro ne marche pas chez un particulier, ni l'inverse.
- Le code : `serie-pro-codes.ts`, `serie-pro-codes-serveur.ts`, `code-pro.tsx`, et le registre commun `mini-codes-serveur.ts`.
  Essais : `serie-pro-abonnement.mjs`, `mini-codes.mjs`.

### 12.15 L'annonce express (27 décembre 2026)

Maquette validée par le propriétaire (« parfait ») : https://claude.ai/artifact/CWYocWhtMX72Na7p8iSsZS. Une annonce en trois
gestes, en tête de « ＋ Créer » (« ⚡ L'annonce express », illimitée) :

1. **Une phrase toute prête** : 🕒 Une place se libère (aujourd'hui ou demain, une heure), 🚪 Fermé, ⏰ Petit retard,
   📅 Nouveaux horaires, ✍️ Autre chose. La phrase se remplit et reste modifiable. La photo : celle de la semaine, ou une autre
   (📷 Prendre, 🖼️ Mes photos). La voix : sa voix (IA, § 10), la voix du pro ou les bulles seules.
2. **Son Mini-moi la dit**, assis au bord de la photo : rien à fabriquer, aucune IA pour le texte (les mots du pro, tels quels).
   Son Démon peut ajouter une petite phrase, écrite d'avance pour chaque phrase toute prête et modifiable. Le carton
   d'ouverture porte une pastille (« ⚡ 1 place · 15 h ») tant que la phrase n'a pas été changée à la main.
3. **Partager** comme toute annonce. Elle reste épinglée dans « Ma série » **jusqu'à minuit** (heure de Paris), pas 7 jours.

Le code : `annonce.tsx` (`Express`, `MODELES_EXPRESS`), `annonce-nouvelle` avec `{express: true, etiquette, lignes}`
(`serie-pro-annonce-serveur.ts`, `minuitParis()`). Les réponses automatiques aux clients ont été refusées. Essai :
`serie-pro.mjs`.

### 12.16 La démo devant un pro (27 décembre 2026)

Maquette validée par le propriétaire (« ok ») : https://claude.ai/artifact/D7vrBxwMMzwtunPLyxKdDN. Un outil réservé au propriétaire
(un admin), sur son téléphone, chez le pro : `/admin/humain/serie-pro/demo` (lien depuis « ClikMe Pro : les séries »).

1. **Son prénom, son métier, son selfie, une photo de chez lui**, et son accord pour que son visage joue → « Tourner son épisode ».
2. **Sa troupe se fabrique** sur la photo de chez lui : lui, son Ange, son Démon (le client fidèle n'est fabriqué que s'il garde
   la série). Quelques minutes : le propriétaire le fait parler de son métier.
3. **« Tends-lui ton téléphone »** : l'épisode 1 de sa semaine (écrit sur la photo de chez lui, avec leurs voix) se monte et se
   joue sous ses yeux, et finit sur « La suite lundi… ».
4. **Son WhatsApp** → « Lui envoyer son épisode » : WhatsApp s'ouvre avec le lien de la page de l'épisode.
5. Sur cette page, sous l'épisode : « <prénom>, ta série a commencé », sa semaine (l'épisode 1, puis trois cadenas) et
   **« Je veux la suite »** : la série passe au pro, une seule fois. Il reçoit un nouveau lien privé (celui du téléphone du
   propriétaire ne marche plus), sa semaine gratuite commence à ce moment-là, le client fidèle rejoint sa troupe.

Coût d'une démo, calculé avec `COUTS` et `COUTS_SEMAINE` : 3 images (0,05 $) + 6 rushes (0,076 $) + l'écriture de la semaine et
les voix de l'épisode 1 (≈ 0,01 $) ≈ **0,62 $**. Pas de scène animée. Attente prévue : 4 à 5 minutes (à mesurer au premier essai).

Le code : `serie-pro-demo-serveur.ts` (`creerDemo`, `reclamerDemo`, `insererSitePro` partagé avec « Créer ma série »),
`/api/admin/humain/serie-pro/demo`, `/api/serie-pro/demo`, `admin/humain/serie-pro/demo/demo.tsx`,
`serie-pro/episode/[jeton]/suite-demo.tsx`. Tout le reste passe par les gestes de « Ma série ». Essai : `serie-pro-demo.mjs`.

### 12.17 Le nouvel accueil de pro.clikme.fr (27 décembre 2026)

Le propriétaire trouvait l'accueil du 21 décembre « pas vraiment top », et la section de l'Ange et du Démon « vraiment pas bonne ».
Maquette validée (« oui ») : https://claude.ai/artifact/Uc2N4V88vmxNBPtaCrtYe9. Le code : `src/app/commerce/vitrine-pro.tsx`
(`accueil-pro.tsx` garde « Créer ma série » et « J'ai déjà ma série »), les fichiers dans `public/serie-pro/vitrine/`.

1. **Le ciel** : l'épisode de Kilian et de la boulangère, avec ses voix.
2. **Vos clients laissent leur avis en entrant dans la série** : placé en deuxième, c'est ce que les commerçants utiliseront le
   plus (dit par le propriétaire). La vidéo de Fabiano vient de la page des investisseurs (épisode 3).
3. **La dispute de l'Ange et du Démon** : six métiers, trois répliques chacun, dites une fois à voix haute puis en bulles.
4. **La semaine** : quatre épisodes qui parlent et s'enchaînent.
5. **Les tons, l'accord, le prix** : le prix et « une semaine gratuite » ne s'affichent que si `CLIKME_PRO_ABONNEMENT=1`.

- **Le son** : une seule scène parle à la fois, la plus visible. La page essaie avec le son ; refusé par le navigateur (presque
  toujours), il s'allume au premier toucher, ou avec « Mettre le son ». L'ancienne vidéo (`j1.mp4`) n'avait pas de piste son.
- **Les voix** : Gemini TTS (la quatrième exception de `CLAUDE.md`), générées une fois avec l'accord du propriétaire (≈ 0,10 $
  annoncés). Changer une réplique dans `METIERS` ou `SEMAINE`, c'est refaire sa voix : demander.
- **Les ailes de l'Ange** : les rushes les coupent au bord du cadre sur certaines images ; les WebP animés ne gardent que les
  images où elles sont entières.
- **Pas montré** : la relance automatique des clients aux grandes dates du commerce. Elle n'existe pas dans l'appli
  (aujourd'hui, le pro envoie lui-même sa vidéo-message) ; le propriétaire la veut « plus tard », maquette d'abord.

# Archives : pistes explorées les 18 et 19 décembre 2026

Gardées pour mémoire ; **le cahier ci-dessus l'emporte** pour tout ce qui est montré et testé. Autres maquettes de la même
période : le casting des Mini-moi (https://claude.ai/artifact/XaDh9qf6uDzGaTGMxnM1RH), la troupe du commerce
(https://claude.ai/artifact/73ybQXpQgz7rz2hXzzFrnn), le croissant qui se réveille (https://claude.ai/artifact/2mnYK9bCoDveLYQcm59Vbd).

Idée du propriétaire, 18 décembre 2026 (ses six points, repris ici). **Proposition : rien n'est codé.** La maquette du
parcours « cadeau du commerçant » attend sa validation ; pas de code avant.

**En pause (le propriétaire, 18 décembre 2026, 16 h 11)** : on ne code pas encore la plateforme du commerçant. D'abord
sécuriser l'appli et la tester pour voir comment tout fonctionne ; ClikMe Pro reprend ensuite.

- Maquette v7 (§ 0, 19 décembre 2026, 13 h) : https://claude.ai/artifact/A6kGWofL2JmJrQFbQJQPV2 (sources dans le dossier du projet
  `clikme-pro/`).

> Pas un générateur de vidéos : **deux personnages qui deviennent les ambassadeurs vivants de son commerce**, et une
> invitation à ses clients à venir leur répondre.

### 0. Le concept du propriétaire (19 décembre 2026, 11 h 13)

> « Ne fais pas seulement parler tes Mini-moi. Fais-les vivre ! »

**C'est le commerçant qui photographie** ce qu'il veut montrer de son entreprise, pour ses réseaux. Les concepts
précédents (le vote sur un produit, puis « le client jugé au comptoir », § 0 bis) sont abandonnés.

**Les 6 Mini-moi du commerçant** (d'autres en packs) : 🙂 **Mon Mini-moi** (conseille, juge et présente), 😇 **Mon Ange**
(sage, raisonnable, bienveillant), 😈 **Mon Démon** (impertinent, provocateur, gourmand), 🕵️ **Mon Détective** (enquête,
découvre, soupçonne), 🦸 **Mon Héros** (relève des défis, défend ses produits), 🎤 **Mon Showman** (humour, spectacle,
provocations). Le Détective, le Héros et le Showman n'ont pas encore d'images (à fabriquer, coût à annoncer avant).

**Le geste : photo → Valider → l'IA fait le reste.** Aucun choix avant la photo. En coulisse :

1. elle reconnaît la photo et le métier (réglé une fois, à l'inscription) ;
2. elle range la photo dans une des **5 familles**, adaptées au métier : objets du réel, scènes de rue et saisons,
   fausses idées et mythes, détails du quotidien, rencontres et situations humaines ;
3. elle choisit **le duo** parmi les 6 (sans reprendre celui de la veille) : Mini-moi + Détective pour décrypter un objet
   ou une coulisse, Ange + Démon pour une tentation ou un dilemme, Héros + Showman pour un produit ou une nouveauté ;
4. elle monte la vidéo verticale (8 à 12 s), les deux Mini-moi **assis sur le bord bas de la photo**, les bulles, la
   musique, le nom du commerce.

**Un seul écran**, sombre néon (violet profond) : en haut « ← Refaire », le nom du commerce, le badge du duo (touché : un
autre duo) ; au centre l'aperçu 9:16 (lecture, son, une place « ＋ Réagir ») ; une ligne « 🔄 Changer de duo » et
« ✏️ Retoucher le texte » ; la famille détectée et « Anti-doublon OK » en petit ; en bas « Partager sur WhatsApp » (ou le
dernier canal utilisé), puis Instagram, TikTok, Facebook, Télécharger. Pendant la génération, la photo reste avec un
halo néon et trois étapes : lecture du sujet, choix du duo, bulles et montage. Changer de duo ne refait que la scène.
S'il manque d'idées, une phrase au-dessus du déclencheur : « Aujourd'hui, tente une photo de coulisses ».

**Trois niveaux d'action** : 🤫 **silencieuse** (une scène drôle sans texte, avec une bibliothèque d'actions
réutilisables : arriver et repartir, regarder et pointer, se pencher, s'asseoir, faire signe, s'étonner, rire, se
disputer) ; 💬 **avec des mots** (ce qu'on fait déjà) ; 🪑 **interactive** (les clients font entrer leur propre
Mini-moi dans la scène, comme les particuliers).

**La voix** : le texte de l'idée parlait de « voix ». La règle du dépôt tient : bulles BD, ou la voix du commerçant
enregistrée par lui ; pas de voix de synthèse sans une exception décidée par le propriétaire.

**À garder des versions précédentes** : le fil et les messages du commerçant (§ 0 bis), la mémoire et l'anti-redite
(§ 6, § 8), les résultats en trois colonnes (§ 9 bis), les coûts à mesurer (§ 5).

### 0 bis. Le client jugé au comptoir (19 décembre 2026, 8 h 53, abandonné à 11 h 13)

Le propriétaire a rejeté le concept des versions 1 à 4 : « trop enfantin, pas assez puissant face à TikTok ou
Instagram ; faire voter des gens pour un croissant, ça ne marchera jamais. » Le défaut de fond : le commerçant parlait de
son produit, et c'est la pub qu'on fait défiler. **On partage ce qui parle de soi.** Il a choisi, parmi trois pistes (le
client jugé au comptoir, le confident du quartier, le feuilleton de la rue), **le client jugé au comptoir** :

1. **Un QR code sur place** (le miroir du coiffeur, la table du café, la caisse) : « On juge ta coupe ? » (ton assiette,
   ta tenue…). Sans appli ni compte.
2. **Le client fait un selfie** (ou photographie son assiette, sa tenue). En quelques secondes, **le verdict** : une
   vidéo verticale animée où **l'Ange et le Démon du commerçant**, assis au bord, le jugent avec humour (« Avant : un
   mouton. Maintenant : un mouton qui a réussi. » / « Élodie a fait un miracle. »), et un tampon « Approuvé · Chez
   Élodie ».
3. **Il le met en story** (Instagram, TikTok, WhatsApp) avec la mention du commerce et un lien « juge-toi aussi ». Il
   est **remercié** tout de suite (le cadeau du commerçant, un code).
4. **Ses amis viennent** : le lien mène à la page du commerce (« À ton tour de te faire juger »), avec un cadeau pour
   la première visite « de la part de Kilian » (le parrainage), prendre rendez-vous, y aller.
5. **Le commerçant le voit** dans l'onglet 👥 Clients : qui s'est fait juger, combien d'amis l'ont vu, qui est venu
   grâce à qui (codes validés au comptoir).

Ce qui en fait la force : **le client est la star, il fait le contenu et la pub** ; le commerçant n'a rien à créer ;
ça marche avec un seul commerçant, dès le premier jour ; chaque vidéo porte le nom du commerce chez des amis du quartier.

Les règles : **ils jugent le style, jamais le corps** (ni poids, ni peau, ni âge) ; le commerçant règle leur ton
(😇 gentil ↔ piquant 😈) ; rien n'est publié sans le client, qui partage lui-même ; on reconnaît un habitué seulement
s'il l'a accepté ; entre 15 et 17 ans, ton gentil seulement et pas de story automatique (à préciser). Le Mini-moi du
client reste une option (« ajoute ton Mini-moi à côté de toi »), pas une étape.

**Toujours assis sur le bord** (le propriétaire, 19 décembre 2026) : comme dans l'appli, l'Ange et le Démon (et les
Mini-moi des clients) sont assis sur le bord bas de la photo, les jambes dans le vide, jamais posés dedans.

L'appli du commerçant, barre de menu à cinq onglets (le propriétaire : « l'idée, c'est toujours de les faire
participer ») :

- 📰 **Fil** : tous les verdicts de ses clients et ses propres posts, avec les vues chez leurs amis, les réactions, le
  nombre de personnes **entrées dans la scène** (leur Mini-moi assis sur le bord à côté), un commentaire en avant ; filtres
  Tout, Mes clients, Mes posts, À répondre. Ouvrir un post : la scène, ses chiffres, chaque réaction avec « Répondre », et
  **« 😈 Mon Démon répond »** (le Démon propose une réplique, le commerçant envoie, change ou retouche).
- 💬 **Messages** : ses clients et leurs amis lui écrivent (« je viens de la part de Kilian ») ; réponses rapides :
  proposer un créneau, envoyer l'adresse, remercier.
- **＋** : le client est devant lui, il le fait juger avec son propre téléphone et lui envoie le verdict.
- 🏆 **Défis** : le verdict de la semaine élu par le commerçant, le défi du mois.
- 😇 **Univers** : ses Mini-moi, leur ton, ses cadeaux, ses résultats en trois colonnes.

**Ce qui reste valable des sections suivantes** (écrites pour le concept précédent) : le vocabulaire (§ 1), les briques
existantes (§ 3), les coûts à mesurer (§ 5 ; un verdict coûte une réponse de l'IA qui lit la photo, et 0 $ de vidéo
générée), la variété (§ 6 : que deux verdicts ne se ressemblent pas), la mémoire et les clients reconnus (§ 8), les
résultats en trois colonnes (§ 9 bis). Les scènes publiées par le commerçant, les épisodes et le vote sur un produit
(§ 7, § 9, maquettes v1 à v4) passent au second plan.

### 1. Le vocabulaire (décidé le 18 décembre 2026)

On dit **Mini-moi** à l'écran, jamais « figurine » (sauf pour les figurines à collectionner des commerçants).

- **Créer mon Mini-moi** : création du personnage.
- **Mon Ange et mon Démon** : les deux versions de mon Mini-moi.
- **Faire parler mes Mini-moi** : créer une scène.
- **Inviter ton Mini-moi** : faire venir un ami (ou un client) dans une scène.
- **Les Mini-moi entrent en scène** : la signature de ClikMe.
- L'accroche du commerçant : « Ton commerçant t'offre ton Mini-moi. Crée-le gratuitement et viens le faire discuter avec
  son Ange et son Démon ! »

### 2. Les quatre piliers

1. Le commerçant **a quelque chose à offrir** à ses clients : leur Mini-moi.
2. Chaque photo déclenche **une scène originale**, jamais la même blague.
3. Les clients **entrent dans la scène** avec leur propre Mini-moi, et **leurs vrais mots**.
4. L'Ange et le Démon du commerçant **ont une mémoire** : celle de son commerce d'abord.

Et une question commerciale qui passe avant tout : **pourquoi il paie encore le mois suivant ?** (§ 9). Ce que le
commerçant doit se dire (le propriétaire, 19 décembre 2026) : « Si je quitte ClikMe Pro, je perds mes deux personnages,
leur mémoire, mes scènes, mes rendez-vous et toute l'animation construite avec mes clients », et non « je perds mon
générateur de vidéos ». La vidéo attire, les personnages fidélisent, la mémoire crée la continuité, les clients font
grandir le réseau.

**Validé par le propriétaire le 19 décembre 2026 (8 h 36)** : le principe des six rubriques du commerçant (l'espace et
ses cinq fonctions) et du parcours client. Sa phrase : « La vidéo est le support. Les Mini-moi sont les personnages. La
mémoire et les relations avec les clients sont ce qui donne envie de revenir. » L'interface reste extrêmement simple.

**Ce que le commerçant voit (19 décembre 2026)** : pas une suite d'écrans, un tableau de bord en cinq fonctions.

1. **📸 Créer une scène** : photo d'abord, puis **l'idée pour cette photo** proposée par l'IA (« Le procès du
   croissant ») et un seul bouton « Générer la vidéo et partager » ; « Une autre idée » en tire une autre. Clash,
   Gourmand et Coulisses restent en raccourcis, plus comme seuls scénarios. Le moteur de variété (§ 6) et la mémoire travaillent sans qu'il les voie :
   pas d'étiquettes ni de filtres.
2. **😇😈 Mon univers** : ses personnages et **leur histoire commune**, racontée en dates. La mémoire est une page à part
   entière, pas un encadré ni un réglage de chatbot. Elle apprend seule de chaque scène ; il peut ajouter une anecdote
   d'un message vocal.
3. **👥 Mes clients** : Mini-moi activés, réponses, défis, invitations.
4. **📅 Mes rendez-vous** : programmés, avec un rappel et une photo à prendre (§ 9).
5. **📈 Mes résultats** : ce qui a marché et ce qui a ramené du monde (§ 9 bis).

**L'accueil montre ses résultats à lui**, pas notre acquisition : vues, réactions des clients, retours en boutique. Le
compteur de Mini-moi offerts passe dans Mes résultats. **La vidéo verticale** s'ouvre en plein écran dès qu'elle est
prête, avec Instagram, TikTok, WhatsApp et Statut comme actions principales (« Diffuser partout »).

### 3. Ce qui existe déjà et sert de base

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

### 4. Le cadeau du Mini-moi, encadré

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

### 5. Les coûts à mesurer avant de fixer un prix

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

### 6. Le moteur de variété et l'idée du jour

**Des histoires, pas trois scénarios** (19 décembre 2026) : à chaque photo, l'IA propose une idée originale, avec un
titre, sans que le commerçant ait à réfléchir. Familles d'histoires (en plus des familles de scènes ci-dessous) : le
procès, l'enquête, le pari, la rivalité, la confession, le complot, la fausse publicité, le rebondissement, la suite d'un
épisode. Elle s'appuie sur la mémoire du commerce (§ 8) et sur les scènes déjà créées.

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
« pizza » dans une blague existante. Le commerçant ne voit pas ce choix (pas de
familles ni d'étiquettes à l'écran, 19 décembre 2026) : il choisit seulement un des trois styles, peut demander **« Une
autre »** et **retoucher** chaque réplique. Rien ne part sans lui.

**Les poses changent aussi** : les 12 gestes de chaque côté (`ange-demon.md` § 4) sont choisis selon la famille (le Démon
qui se frotte les mains pour la tentation, l'Ange qui désapprouve du doigt pour la provocation…).

**Rien d'inventé** (règle du Studio) : pas de prix, de promo ni d'horaire que le commerçant n'a pas écrit lui-même.
L'IA ne dit que ce qu'elle voit sur la photo et ce que le commerçant a noté.

### 7. Le client qui entre dans la scène

Le jeu : « Départage mon Ange et mon Démon ». Une **place libre** est laissée entre les deux sur la photo.

**D'abord un geste, sans compte ni selfie** (19 décembre 2026) : le client qui boit son café vote d'un appui et reçoit
tout de suite l'attention que le commerçant a choisie (ses mots, un code à montrer au comptoir, le cadeau offert qui
existe déjà). **Le Mini-moi est proposé ensuite**, en bonus pour s'amuser (« Et si ton Mini-moi entrait dans la
scène ? Offert par Chez Kilian »). Le tunnel selfie, fabrication, camp, réplique ne vient qu'après, pour qui le veut.

Avec son Mini-moi :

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

**La relation continue** : chez chaque commerçant, le client retrouve ses scènes, peut parler à l'Ange et au Démon,
donner son avis sur un produit, relever un défi, et il est invité au prochain rendez-vous (« J'y serai ») ; la surprise
des habitués lui dit combien de visites il lui reste.

### 8. La mémoire des Mini-moi

**Une vraie mémoire, pas un historique** (19 décembre 2026). Six choses, rangées en fiches (pas un journal à relire) :
produits et services, évènements, répliques déjà dites, scènes et familles utilisées, habitudes du commerce, clients
(seulement ceux qui ont accepté, voir plus bas). **Avant chaque création**, l'IA reçoit le résumé utile de ces fiches
(les produits proches de la photo, les dernières scènes, les répliques à ne pas redire, les épisodes en cours, les
clients qui suivent l'histoire). Elle doit : ne rien redire tel quel, faire au plus un renvoi à leur histoire par scène,
**ne jamais inventer un évènement** qui n'est pas dans la mémoire. Le commerçant ne remplit rien ; la mémoire se nourrit
de chaque scène, de chaque réponse de client et des anecdotes qu'il raconte d'un message vocal. Dans « Mon univers », il la
voit en six cases et en dates (« Notre histoire »).

**Les clients reconnus** (avancé dans la V1 le 19 décembre 2026, à la demande du propriétaire) : les Mini-moi du
commerçant reconnaissent un client (« Élodie ! Toujours avec moi, depuis le 6 décembre ») **seulement s'il l'a
accepté** (« Chez Kilian peut se souvenir de mes participations publiques », réglable et effaçable à tout moment), et
**seulement pour ses participations publiques** dans les scènes de ce commerce : jamais ses messages privés, ni ce qu'il
fait ailleurs dans ClikMe. Le commerçant voit le nombre de clients qui ont accepté, pas un fichier de clients. Le client
retrouve « Mon histoire avec Chez Kilian » : ses scènes, son camp, le prochain épisode où il est attendu.

Ce qui suit vient de la première version du cahier (18 décembre).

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

**La mémoire des clients** (« C'est toi qui avais défendu l'Ange la dernière fois ! ») : voir plus haut, les clients
reconnus (dans la V1 depuis le 19 décembre, avec leur accord).

### 9. Les rendez-vous : pourquoi il continue à payer

ClikMe doit devenir un rendez-vous dans son activité, pas un outil sorti pour une pub. Ses clients attendent le prochain
épisode de ses deux personnages, comme une petite série.

- **Le duel de la semaine** (son jour, son nom : « Le duel du vendredi », « L'avis sans filtre du Démon »).
- **La tentation du jour** ou **le Mini-moi du jour**.
- **Le nouveau produit** présenté par ses deux Mini-moi.
- **Le défi aux clients**, et **la réponse aux clients venus jouer** (le dimanche : « La moitié d'entre vous a défendu l'Ange… »).
- **Les épisodes spéciaux** : fêtes, saisons, évènements du commerce.

Le comptoir lui rappelle son rendez-vous (« C'est vendredi : ton duel ? ») et lui propose une photo à prendre.

**La surprise des habitués** (pour qui revient trois fois, code validé au comptoir) est le rendez-vous qui ramène du
monde, et il se mesure.

**Des rendez-vous qui racontent une histoire** (19 décembre 2026) : un rendez-vous n'est pas une publication
programmée, c'est un épisode. Le cycle : le défi (épisode 1), les réactions et répliques des clients, la réponse des
Mini-moi qui **citent** les clients (avec leur accord), la suite de l'histoire, puis une nouvelle participation. L'IA
propose l'épisode suivant à partir de ce qui s'est passé ; le commerçant valide d'un appui. Les rendez-vous fixes (le
duel du vendredi, le produit de la semaine) restent à côté. Une histoire en cours s'affiche à l'accueil (« Lundi :
épisode 2 du procès du croissant »).

### 9 bis. Mes résultats : séparer la visibilité, l'engagement et les retombées mesurées

ClikMe ne dit jamais qu'une publication a fait vendre sans un moyen de le savoir. Trois colonnes, jamais mélangées (19 décembre 2026), et aussi par épisode :

- **👀 Visibilité** : vues des vidéos, partages, réseaux touchés.
- **💬 Engagement des clients** : réactions, clients qui ont joué, clients revenus jouer, Mini-moi activés.
- **🏪 Retombées mesurées** : codes validés au comptoir (l'attention d'après le vote, la surprise des habitués).
- **Ventes** : seulement ce qui passe par un code au comptoir. Le reste n'est pas attribué à ClikMe, et l'écran le dit.

Et une ligne qui l'aide : « Ce qui marche le mieux chez toi : les clashs du vendredi ».

Les vues des réseaux (Instagram, TikTok) ne remontent pas d'elles-mêmes : au début, on compte les vues des liens ClikMe ;
brancher les réseaux est un sujet à part, à étudier.

### 10. La maquette (v5, 19 décembre 2026)

Le trajet d'un verdict en cinq téléphones (salon de coiffure « Chez Élodie », client Kilian : le QR code, le verdict
animé, la story, la page des amis, l'onglet Clients), puis l'appli de la commerçante, cliquable, avec sa barre de menu
à cinq onglets. Les versions 1 à 4 (concept précédent) restent dans l'historique de la maquette.

### 11. La première version (après validation de la maquette)

| Fonction | V1 |
| --- | --- |
| Photo du commerçant, son Ange et son Démon assis dessus | oui |
| Plusieurs familles et mécanismes, choisis par le moteur | oui |
| Vidéo verticale prête à partager | oui |
| Historique des photos et répliques, photo déjà publiée reconnue | oui |
| Tableau de bord en cinq fonctions, résultats en trois niveaux | oui |
| Cadeau du Mini-moi (quota, compteur, QR code) | oui |
| Client qui vote en un geste et reçoit l'attention du commerçant (code au comptoir) | oui |
| Client qui rejoint la scène (camp et vraie réplique) | oui, simple |
| Clients reconnus (avec leur accord, participations publiques seulement) | oui |
| Mémoire en six fiches, relue avant chaque création | oui |
| L'idée pour chaque photo (familles d'histoires) | oui |
| Rendez-vous en épisodes, rendez-vous fixes, surprise des habitués | oui (le propriétaire en fait le moteur de fidélité) |
| Défis plus élaborés | phase suivante |
| Abonnement et paiement | une fois les coûts mesurés et les prix fixés par le propriétaire |

Les lots seront écrits ici une fois la maquette validée (une PR à la fois).

### 12. Questions ouvertes (au propriétaire)

- Le cadeau fabrique-t-il tout de suite l'Ange et le Démon du client, ou seulement son Mini-moi (§ 4) ?
- Le quota de cadeaux et de scènes par abonnement, et les prix (29,90 €/mois évoqué le 19 décembre) : après la mesure du § 5.
- Le commerçant a-t-il son Ange et son Démon complets (les 12 gestes, ≈ 2,20 $) compris dans l'abonnement ?
