# Série investisseur « ClikMe — Saison 1 : 45 secondes pour le convaincre »

Mini-série de 4 épisodes verticaux (9:16) pour convaincre une dizaine d'investisseurs. Le propriétaire écrit lui-même
le texte de chaque épisode. On lui donne la **liste des plans et le coût AVANT toute génération payante**, et on
attend son accord.

## Où sont les fichiers

- Ici (dépôt) : `scripts/` (génération et montage), `images/` (images de départ, carton), `sons/` (voix de
  l'investisseur, bruitages refaits), `prepare.sh`.
- Vidéos, rushes et plans (trop lourds pour le dépôt) : `/mnt/project-files/serie-investisseur/`
  - `v2/` = épisode 1 (plans `arrivee`, `c1`…`c8`, `episode1-v2.mp4` = version acceptée)
  - `ep2/` = épisode 2 (plans `p1`…`p9`, `p7m`, `episode2-v4.mp4` = dernière version)
  - `ep3/` = épisode 3 (plans `q1`…`q9`, `q3b`, `episode3-v2.mp4` = dernière version ; `v1/` = première version)
  - `jp/` = images de base (fond vert) et rushes du Mini-moi « Jean-Philippe » (Ange, Démon, de dos…)
  - `atelier/` = copie des scripts, polices (`polices/bangers.ttf`, `outfit.ttf`)
  - `episode1-v1.mp4` = première version REJETÉE (voir plus bas)
- Musique de fond : `/mnt/project-files/clikme-pro/outil/voix/musique.wav` (volume 0,10).

Les scripts lisent et écrivent dans `/tmp/ep1`, `/tmp/ep2`, `/tmp/ep3`. Après un redémarrage, lancer
`sh outils/serie-investisseur/prepare.sh`, qui remet tout en place.

## Outils (API Google Gemini, clé `GEMINI_VIDEO_API_KEY`)

- **Vidéo** : `gemini-omni-1.2-flash`, `POST /v1beta/interactions`, 9:16, **720p, ≈ 0,07 $ par seconde**, durées
  4, 6 ou 8 s. Voix et bouches générées par le modèle. Fonction `vid(texte, images, sortie, durée)` dans
  `scripts/v2.py`. Texte qui commence par `<FIRST_FRAME>@Image1` (et `<LAST_FRAME>@Image2` pour imposer l'image de fin).
- **Images** : `gemini-3.1-flash-image` (≈ 0,07 $ l'image), scripts `img2.py` (ép. 1), `img3.py` (ép. 2), `img4.py` (ép. 3).
- **Voix hors champ de l'investisseur** : `gemini-3.8-flash-tts`, voix **Orus** (`voix.py`). Envoyer le texte SEUL :
  une consigne de ton est lue à voix haute.
- **Contrôle des répliques** : `transcrit.py plan.mp4 …` (≈ 0,01 $) : transcription horodatée, nombre de voix, bruits.
  À lancer sur CHAQUE plan avant le montage.
- **Montage** : `monte2.py` (ép. 1) et `monte3.py` (ép. 2 et 3) : coupes serrées autour des répliques, vitesse ×1,1,
  musique, coup de cymbale, carton ClikMe « À suivre… », volume normalisé (-14 LUFS).
- Les crédits Google prépayés s'épuisent souvent (erreur 402) : demander au propriétaire de recharger.

## Règles apprises (à respecter)

1. Décor : bureau chaleureux de l'investisseur (noyer, lumière dorée). L'Ange et le Démon de Jean-Philippe sont
   debout sur le bureau, tournés vers l'investisseur à droite. On voit ses bras, mains, montre : **jamais son visage**.
2. **Un seul personnage parle par plan** (à deux, le modèle mélange qui dit quoi). Préciser « all the others keep
   their mouths CLOSED ».
3. Plan assez long pour la réplique (un plan de 4 s a coupé le Démon à « réglable »). Additionner les durées avant
   d'annoncer le prix.
4. Plans chaînés : la dernière image d'un plan est la première du suivant (`ffmpeg -sseof -0.1`).
   Arrivée d'un personnage = FIRST image sans lui, LAST image avec lui.
5. **Couper le son natif des plans sans dialogue** et le remplacer par des bruitages faits en code (argument MUET de
   `monte3.py`) : le modèle invente des phrases (« it's not gonna work », « Hello there »), du clavier, des vagues.
6. La voix hors champ de l'investisseur se pose seulement sur un plan **sans bouche qui bouge** (ép. 2 : insert en
   gros plan sur la main et le téléphone).
7. Un Mini-moi doit avoir le **style ClikMe** (très grosse tête réaliste, petit corps) : toujours donner une image
   ClikMe en référence de style (`images/ref-style-minimoi-de-dos.webp`, tirée de `jp/dos.mp4`).
8. Rejeté par le propriétaire, à ne plus proposer : la v1 « assis au bord » (rushes détourés collés, bulles BD,
   voix de synthèse) : incompréhensible, bouches désynchronisées, trop de personnages.
9. Voix des personnages : celles du modèle vidéo (décision du 20 déc. 2026 pour les vidéos ClikMe Pro). Dire
   « ClikMe » comme « click me ».

## Épisode 1 « Le crash-test » — accepté

- Fichier : `v2/episode1-v2.mp4` (32 s). Coût ≈ 3,80 $ (+ 1,15 $ pour la v1 rejetée).
- Images : `images/ep1-vide.webp` (bureau vide) → `images/ep1-depart.webp` (Ange et Démon sur le bureau).
- Plans (`v3.py`, arrivée dans `v2.py arrivee`) : arrivée 4 s (Ange en paillettes, Démon en fumée, les mains
  s'arrêtent de taper) ; c1 Ange « Bonjour Monsieur Martin. Je suis l'ange de Jean-Philippe, le créateur de ClikMe.
  Et lui, c'est son démon. » ; c2 Démon « Sa version ultimate, plutôt. » ; c3 Ange « Ou celle qu'il garde pour lui,
  habituellement. Bref, il nous a créés avec un selfie, en quelques secondes. » ; c4 Démon « Et oui… pour dire ce
  qu'il n'ose pas dire. » ; c5 Ange « Mais non, c'est pour pas avoir à se coiffer. » ; c6 Démon « Ou par peur de
  bafouiller. » + investisseur hors champ « Bon, vous voulez quoi ? » ; c7 Ange « 45 secondes de votre temps. » ;
  c8 Démon tape sur la montre « 20, ça suffira large. ».
- Montage : `python3 scripts/monte2.py` (coupes écrites dans le script).
- **Reste à faire** : personnaliser le nom par investisseur = refaire le plan c1 (≈ 0,42 $ par investisseur).

## Épisode 2 « La contagion » — dernière version, attend l'écoute du propriétaire

- Fichier : `ep2/episode2-v4.mp4` (35,5 s). Coût ≈ 3,20 $ + 0,42 $ (p2 refait en 6 s).
- Images : `images/ep2-A-bureau.webp` (Ange, Démon, téléphone) et `images/ep2-B-elodie-kilian.webp` (avec Élodie et
  Kilian, faits depuis `public/collection/demo-pablito/*-rond.webp` + selfies).
- Plans (`ep2.py`, textes et consignes dans le script) : p1 Ange « ClikMe, c'est ultra simple. Chacun crée son
  Mini-moi. » ; p2 Démon « Ils ont tous leur propre personnalité… réglable. » ; p3 Élodie et Kilian atterrissent
  (son refait : 2 atterrissages) ; p4 Élodie « Et ça sert à quoi ? » ; p5 Kilian « À faire des épisodes où chaque
  membre du staff devient un personnage auquel on s'attache. » ; p6 Ange « Le plus beau, c'est que tout est
  automatisé… Juste une minute, le lundi. » (téléphone qui vibre) ; p7m la main retourne le téléphone + investisseur
  hors champ « Et ça rapporte quoi, votre bazar ? » (son refait : vibration + choc) ; p8 Démon « Ah ! Enfin une bonne
  question. » ; p9 Ange « Et si on commençait par vous transformer en Mini-moi, histoire d'être au même niveau… ».
- `p7m.mp4` = p7 de 0,2 à 1,8 s, puis gros plan main/téléphone (source 1,8-3,3 s, `crop=380:676:200:604`), puis
  3,3-3,95 s.
- Montage :
  `python3 -I scripts/monte3.py /tmp/ep2/ '[["p1",1.28,5.33],["p2",0.65,6.0],["p3",0.45,3.95],["p4",1.1,2.5],["p5",0.48,5.58],["p6",0.1,5.93],["p7m",0,3.75],["p8",0.75,3.83],["p9",0.78,5.4]]' p7m 1.9 /tmp/ep2/episode2-v4.mp4 '{"p7m":"/tmp/ep2/p7-son.wav","p3":"/tmp/ep2/p3-son.wav"}'`
- **Reste à faire** :
  - Kilian regarde dans le vide (p5) : refaire p5 (≈ 0,42 $), en précisant qu'il regarde l'investisseur à droite.
  - Élodie et Kilian font « poupées » (images de démo) : il faut leurs VRAIS Mini-moi (images de base fond vert
    depuis clikme.fr/admin/humain/rushes, liens signés 24 h fournis par le propriétaire ; hôte de stockage
    `itzhkjfineixyndseacu.supabase.co`), puis refaire l'image B et les plans p3 à p9 où ils apparaissent
    (chiffrer avant).

## Épisode 3 « Le piège du burger » — dernière version, attend l'écoute du propriétaire

- Fichier : `ep3/episode3-v2.mp4` (41,7 s). Coût ≈ 3,57 $ (v1) + 3,03 $ (bureau refait).
- Images : `images/ep2-A-bureau.webp` (départ) → `images/ep3-D1b-minimoi-de-dos.webp` (Mini-moi ClikMe de
  l'investisseur, DE DOS en costume bleu marine : son visage change pour chaque investisseur) ;
  `images/ep3-R0-restaurant.webp` (restaurant de burgers, burger géant, QR code, Ange et Démon de Kilian = le patron,
  depuis `/mnt/project-files/ange-demon/img/vrai/kilian-{ange,demon}-debout.webp`) ;
  `images/ep3-R1-restaurant-cliente.webp` (avec le Mini-moi d'Élodie, la cliente).
- Plans (`ep3.py`) : q1 le Mini-moi apparaît en étincelles (son refait) ; q2 Ange « Voilà. Il ne vous manque plus que
  votre visage. Un selfie, et c'est vous. » ; q3 Démon « Et pour votre question, ça rapporte quoi ? Regardez. »
  (claquement de doigts, l'écran de l'ordinateur s'allume) ; q3b la caméra plonge dans l'écran jusqu'au restaurant
  (FIRST fin de q3, LAST R0 ; son refait : souffle) ; q4 Démon du patron « Ce burger est tellement énorme qu'il lui
  faut un permis de construire. » ; q5 Ange « Ce restaurateur paie 29,90 € par mois. Ses Mini-moi tournent quatre
  épisodes par semaine. » ; q6 Démon « Moins cher qu'une agence. Et beaucoup plus drôle. » ; q7 une cliente scanne le
  QR code, son Mini-moi apparaît (son refait : bip + étincelles) ; q8 Ange « Ses clients scannent, et ils entrent dans
  la série. » ; q9 Démon « Alors, patron ? Toujours sceptique ? ».
- Montage :
  `python3 -I scripts/monte3.py /tmp/ep3/ '[["q1",0.2,4.0],["q2",0.3,5.6],["q3",0.4,4.9],["q3b",0.3,4.0],["q4",1.2,4.95],["q5",0.55,7.6],["q6",0.75,5.95],["q7",0.2,4.0],["q8",0.65,3.75],["q9",0.75,3.95]]' q1 0.3 /tmp/ep3/episode3-v2.mp4 '{"q1":"/tmp/ep3/q1-son.wav","q7":"/tmp/ep3/q7-son.wav","q3b":"/tmp/ep3/q3b-son.wav"}'`
  (pas de voix d'investisseur : `investisseur.wav` est un silence).
- **Reste à faire** : retours du propriétaire sur la v2. Points à surveiller : 41,7 s (plus long que les
  20-30 s visés) ; Élodie (la cliente) vient encore de l'image de démo (même souci « poupée » qu'à l'ép. 2).

## Épisode 4 — pas commencé

- Le propriétaire écrit le texte. Il doit contenir les **arguments majeurs pour l'investisseur** :
  - le **cross-over de quartier** (la sitcom de la rue) : le Mini-moi d'un commerce voisin débarque chez l'autre ;
    co-marketing local gratuit ; feuilleton de ville ; effet de verrouillage (on ne résilie pas une série où l'on
    est un personnage) ;
  - le **client-caméo** : un client habitué devient la guest star de l'épisode du vendredi et le partage sur WhatsApp.
- Chiffres validés pour la levée (si besoin à l'écran) : 50 000 € pour 300 professionnels payants en 6 mois dans une
  région test, abonnement 29,90 €/mois.
- Donner la liste des plans et le coût avant de générer (compter ≈ 3 à 3,70 $ pour 9-10 plans).
