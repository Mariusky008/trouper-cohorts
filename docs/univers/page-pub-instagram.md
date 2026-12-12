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

## Reste à faire

- Attendre le retour de marius sur la maquette (rien n'est validé).
- Après son « ok on code » : la page (route publique légère, hors `/collection`), les images dans `public/`, le bouton
  vers l'inscription qui ouvre directement le selfie, `clikme.fr/go` dans `src/proxy.ts`. Une PR vers `main`.
