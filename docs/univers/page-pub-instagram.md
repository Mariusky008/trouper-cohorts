# 📣 La page d'accueil de la pub Instagram (12 décembre 2026)

La demande de marius : « une page d'accueil hyper simple mais très efficace pour convertir depuis Instagram quand ils
cliqueront sur la pub ». La conversion = créer sa figurine (le selfie).

## Où on en est

- Maquette faite, **à valider par marius avant tout code** : https://claude.ai/artifact/FXxcweCk8pm99fGbg6kdNp
- Sources de la maquette et images dans `docs/univers/maquettes/page-pub-instagram/` (`Main.dc.html` = premier écran,
  `Suite.dc.html` = ce qu'on voit en faisant défiler ; les `/_blob/...` des fichiers correspondent aux `.webp` du dossier :
  hero, fabiano-choc, aurelia-rit, selfies-fabiano, visages-fabiano).
- Les animations : vrais rushes v2 (`/mnt/project-files/demo-figurines/v2/<nom>/`) détourés (ffmpeg
  `colorkey=0x18e018:0.32:0.08,despill=type=green`) et posés sur les décors vides de la scène du jour
  (`/mnt/project-files/scenes-photo/decors-vides/`), en webp animés de 3 s. Gratuit, aucune génération.

## Ce que propose la maquette

1. Premier écran : Elodie qui accuse et Kilian qui rit (décor soirée), « Qui a raison ? », titre « Ta vie sociale devient
   une série. », sous-titre, UN seul bouton rose « Créer ma figurine », « Gratuit · dans ton navigateur · rien à
   télécharger ».
2. En dessous, trois temps : selfie → figurine ; elle réagit aux vidéos du jour (camps, « Qui a raison ? ») ; ta bande
   entre dans ta scène. Bouton répété, « Ton selfie sert seulement à faire ta figurine. Tu supprimes ton compte quand tu
   veux. », liens Confidentialité et Mentions légales.
3. Le bouton ouvre directement le selfie (on saute la bienvenue de 40 s) ; adresse courte proposée `clikme.fr/go` ;
   sans son (le navigateur d'Instagram le coupe) ; premier écran sous 1 Mo.

## Version 2 (16 décembre 2026), après les retours de marius du 12/12

Ses retours : « elle réagit aux vidéos du jour » montrait une terrasse, pas une vidéo ; « ta bande entre dans ta journée »
incompréhensible ; il faut montrer et expliquer la page Découvrir et la page Figurines ; mettre la vidéo de présentation
(qu'il trouve meilleure que la page) pour qui préfère regarder ; il doute de « Ta vie sociale devient une série ».

Faites : titre proposé « Réagis aux vidéos du jour avec ta figurine. » (choix du titre demandé par carte), bouton
secondaire « Voir la présentation » (la démo de Pablito, `/collection?demo=bienvenue`), deux téléphones : le canapé de
Découvrir (vraie vidéo du fil, 5 places, la réaction qui jaillit, « pense le contraire · Défier ») et le fil Figurines
(scènes des proches en haut, la scène d'Aurelia où Fabiano entre), trois phrases sous chacun, la carte « Tu préfères
regarder ? ». À VALIDER.

## Reste à faire

- Attendre le retour de marius sur la maquette (rien n'est validé).
- Après son « ok on code » : la page (route publique légère, hors `/collection`), les images dans `public/`, le bouton
  vers l'inscription qui ouvre directement le selfie, `clikme.fr/go` dans `src/proxy.ts`. Une PR vers `main`.

## Version 3 (16 décembre 2026, 16 h) : sur la nouvelle promesse

marius : « il va falloir refaire la page d'accueil je pense basé sur notre nouvelle promesse » (la photo commentée,
`docs/univers/figurines-photo.md`). Premier écran : la photo d'Élodie, sa figurine assise au bord qui parle, et les invités
qui viennent s'asseoir à côté un par un (Kilian, Aurélia, le démon de Kilian, Fabiano ; images de la maquette validée
GMLRHEjmWVJ8PsLpf31XYy). Titre proposé « Poste une photo. Ta figurine la commente. » (choix par carte). Dessous : selfie →
figurine ; les 5 tons, écrire ou l'IA ; les potes qui s'assoient (public ou privé, ange et démon). La démo de Pablito ne
montre pas encore la photo commentée : à refaire, ou à retirer de la page. À VALIDER.

## Version 4 (16 décembre 2026, 16 h 20) : sa promesse

marius choisit la promesse « Ta photo prend vie. Tes amis entrent dans la scène. », avec « Ici, les commentaires prennent
vie » en signature secondaire, et veut une démonstration visuelle de 6 à 8 s plutôt qu'une image avec du texte : la photo
apparaît avec la figurine de son propriétaire assise au bord, elle parle, une deuxième figurine arrive et s'assoit à côté,
les deux se répondent. Fait en boucle de 8 s (CSS) sur le premier écran ; bouton « Entrer dans la scène » ; trois repères
(poste une photo ou une vidéo · ta figurine prend la parole · tes amis répondent). À VALIDER.
- Même jour, 16 h 25 : marius veut qu'on comprenne que c'est un fil d'actualité (photos, vidéos, vidéos YouTube du jour)
  commenté de manière originale et visuelle, et voir l'ange et le démon. Partie à faire défiler refaite : le fil dans un
  téléphone (photo d'Élodie + vidéo du jour commentée par Kilian), les 3 repères détaillés (5 tons, écrire ou IA, public ou
  privé), « Et ton ange et ton démon s'en mêlent ». Premier écran inchangé (sobre, d'après son accord).

## Version 5 (16 décembre 2026, 16 h 35)

marius : il faut un VRAI fil (messages écrits, réagir à un commentaire ; quelqu'un qui voit les deux figurines se glisse
brièvement entre elles avec sa réaction ; plus bas Réagir, lire les messages…) ; « Comment ça marche » trop ennuyeux, à
refaire entièrement (personne ne lira) ; l'ange et le démon sur un selfie avec la question « Je vais la voir ou pas ? ».
Fait : premier écran = un post du fil (Élodie), boucle de 10 s où Aurélia se glisse entre Élodie et Kilian puis repart,
boutons Réagir / Venir m'asseoir / Lire, deux messages écrits ; « Trois gestes, c'est tout. » en trois images ; le post de
Kilian (son selfie, « Je vais la voir ou pas ? », ange et démon qui répondent, Team ange / Team démon). À VALIDER.
- 16 h 37 : ange et démon animés (rushes « assis-bouche » de Kilian détourés, ailes qui bougent) ; échange en 4 bulles où le démon bouscule (« Doucement ?! T'attends quoi, qu'elle se marie ? », « Il respirera dans le métro. COURS ! »).

## Version 6 (17 décembre 2026) : l'ordre de l'analyse

Analyse des fonctions (Claude Doc https://claude.ai/artifact/Re4nSPvKxgB7Q1mtaqNnP9) : 1 la photo commentée, 2 l'ange et le
démon, 3 le selfie → figurine ; la voix et la balade dans la vidéo de la pub ; jamais la rencontre, la boutique ni les potes
IA sur la page. Maquette : en haut la photo commentée (inchangé), puis l'ange et le démon (« Même seul, ils te
répondent. »), les démos de Pablito découpées par fonction (l'autre fil les fait), et l'avant/après selfie → figurine
collé au bouton. « Trois gestes » retiré. À VALIDER.
