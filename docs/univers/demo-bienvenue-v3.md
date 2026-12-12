# Démo de bienvenue v3 (12 décembre 2026) : où on en est

- **Le scénario du propriétaire (11/12, à suivre à la lettre)** : 1 selfie → figurine ; 2 Découvrir, on réagit à une vidéo ;
  3 quelqu'un n'est pas d'accord et lance un duel, accepté ; 4 fin du duel en fou rire ; 5 il entre dans Mes bandes (5 potes :
  discuter, réagir, rigoler) ; 6 Figurines : un ami raconte sa journée, on entre dans sa scène ; 7 conclusion : « on garde le
  contact avec ses proches grâce à une nouvelle forme de communication visuelle, et on se fait de nouveaux amis en réagissant
  aux news qui nous intéressent ». Rejeté : « Ma série » et l'épisode unique de 21 h comme fil rouge.
- **Maquette v3** (animée, sans son) : https://claude.ai/artifact/445W5H44r4Y3brkV6Ty1Re ; sources dans
  `docs/univers/maquettes/demo-bienvenue-v3/` (rushes verts détourés en canevas dans la page). Kilian héros (son vrai selfie),
  Elodie lance le duel, Fabiano et Aurelia à la table, Aurelia en terrasse dans Figurines. **À faire valider** par le
  propriétaire avant tout code.
- **Les figurines** : celles de la page Admin → Visages (bonne chaîne). Rushes faits le 12/12 chez Google seul (5 chacun : rit,
  choc, d34, marche, debout ; 360p, 3 s, fond vert) dans le dossier du projet `demo-figurines/v2/<nom>/`, aperçu
  https://claude.ai/artifact/9YeNbPrd7iQtUNrsYx2GRE. NE PAS utiliser `demo-figurines/<nom>/` (première fournée, « marionnettes »).
  Leçon : toujours partir de la figurine de l'appli, jamais re-sculpter ; aucune génération payante sans son oui.
- **Reste à faire** : sa validation ; les 7 phrases de Pablito (sous le téléphone dans la maquette) à enregistrer par lui
  (voix ElevenLabs) ; puis coder la démo dans `/collection?demo=bienvenue` (`bienvenue-demo.ts`, `bienvenue-demo.tsx`) avec ces
  rushes (copier les rushes dans `public/` ou les servir depuis le stockage).
- La page d'accueil pour la pub Instagram a son propre fil (« Convertir les visiteurs de la pub Instagram »), pas ici.
