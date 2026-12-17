# ⚖️ La question à la sortie du salon (ton ange, ton démon, puis un duel)

## 1. D'où ça vient

Le 15 décembre 2026, le propriétaire envoie une capture de la carte « Ton avis ? » (`CampEnPartant`, 4 décembre 2026) :
elle monte par-dessus la vidéo suivante, souvent pendant qu'on fait défiler, et « on ne comprend pas bien ce que c'est ».
Il la juge très importante. Son but, redit le même matin : **recueillir un avis pour proposer un duel**.

Maquette validée le 15 décembre 2026 à 7 h 33 (« ok », v8) : https://claude.ai/artifact/DVh62f2caSCLx3poFDEPvz.
Elle est passée par huit versions ; ce qui a été écarté est au § 5.

## 2. Les règles

- **Quand** : seulement **en sortant du salon** (replier la salle), jamais en faisant défiler le fil.
- **Sur quoi** : la vidéo qu'on vient de voir, sur sa propre carte. Plus de carte par-dessus la suivante.
- **Tu as réagi dans le salon** : en sortant, **rien ne se passe**. Le défi t'a été proposé dedans, ou viendra plus tard.
- **Tu as déjà ton camp sur cette vidéo** : rien non plus.
- **Tu sors sans avoir réagi** (vue au moins `CAMP_EN_PARTANT.minS` secondes, une fois par vidéo) :
  1. un **voile noir transparent** couvre la vidéo qu'on vient de voir ;
  2. ton ange et ton démon **se lèvent sur le rebord** (pieds sur le bord bas de la vidéo, l'ange à gauche, le démon à
     droite) ;
  3. **la question du thème s'écrit en grand** en blanc sur la vidéo (`camps.ts` : écrite par nous, jamais l'IA), avec
     « Réponds, on te trouve un adversaire ⚔️ » dessous ;
  4. **deux gros boutons sous leurs pieds** : le camp 1 (or) sous l'ange, le camp 2 (rouge) sous le démon.
- **Tu touches** : ton camp est pris, ce côté jaillit en grand (onde, gerbe d'émojis du camp, cri BD), l'autre se rassoit ;
  puis **le duel t'est proposé** contre une vraie personne de l'autre camp (la proposition « Qui a raison ? », visage
  contre visage). Lancer un duel reste au jour 2 (`DEBLOCAGE.lancerDuel`) : avant, on garde juste son camp.
- **Tu fais défiler sans toucher** : le voile s'en va, ils se rassoient. Rien d'autre.
- **Sur chaque vidéo du fil**, ton ange et ton démon sont assis sur le rebord, petits, immobiles : on les voit avant
  qu'ils se lèvent (« on va vite, l'animation ne serait jamais vue »).

## 3. L'ange et le démon en attendant leurs images

Les images de l'ange et du démon de chacun ne sont pas encore tournées (`ange-demon.md`, lots AD). En attendant, c'est
**sa figurine** qui se tient des deux côtés, au-dessus de chaque réponse. Quand les images existent, elles prennent sa
place sans rien changer d'autre.

## 4. Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| QS1 | À la sortie du salon seulement, sans réaction ni camp : sur la carte quittée, le voile, la question en grand, les deux réponses sous la figurine ; toucher → camp + proposition de duel ; défiler → tout s'en va. `CampEnPartant` retiré | en cours |
| QS2 | Assis sur le rebord de chaque vidéo du fil, ils se lèvent pour la question | fait le 16 décembre 2026 (essai `question-sortie.mjs`) |
| QS3 | Le choix qui jaillit (onde, gerbe, cri BD, l'autre se rassoit) | fait le 17 décembre 2026 (maquette AD2 https://claude.ai/artifact/2W8vpJLnXvyTvf49VmK3tH) : le côté touché grandit, onde et gerbe de l’émoji du camp, il crie « <mots du camp> ! » en lettres BD (`lettres-bd.tsx`) ; l’autre se rassoit (rush calme) ; la question reste le temps du cri, puis le duel est proposé |
| QS4 | Les images de l'ange et du démon à la place de la figurine (après les lots AD) | fait le 16 décembre 2026 : leurs rushes assis (AD1), détourés ; calme sur le rebord, bouche ouverte pour la question ; sa figurine tant qu’ils ne sont pas faits |

## 5. Ce qui a été écarté (pour ne pas y revenir)

- Une carte en bas de l'écran (tiroir) avec une vignette : toujours détachée de la vidéo.
- Ouvrir la question en faisant défiler, même rarement : intrusif.
- Une dispute entre l'ange et le démon, des cas « déjà applaudi » ou « camp déjà choisi » : « trop confus ».
- Une petite bulle BD pour la question : « la question en UX est pas bonne ».

## 6. Reprise (15 décembre 2026, 13 h 10, crédits épuisés)

- Fait et en ligne : QS1 (#561). Découvrir simplifié D1 à D4 tous fusionnés (#550 à #568).
- QS2 codé sur la branche `claude/project-thread-6qs37c` (`fil-videos.tsx` : `rebord`, `div.fv-rebord[data-rebord]` juste
  sous `.fv-video`, ma figurine 2 fois, 😇 à gauche, 😈 à droite, CSS `.fv-rebord*`). Vérifié : `tsc` et `eslint`. Pas fait :
  construire, regarder une capture (cuisses à ~74 % sur le bord, jambes qui pendent, pas sur le titre), ajouter un essai
  dans `scripts/navigateur/question-sortie.mjs` (`[data-rebord]` présent carte repliée, absent salon ouvert ou question
  affichée), puis PR, CI verte et tap du propriétaire.
- Reste ensuite : QS3 (le choix qui jaillit), QS4 (vraies images ange/démon, après les lots AD de `ange-demon.md`) ; dans
  `decouvrir-simplifie.md` : packs sous cadenas (D2e), « scène partagée » (D4, image composée) pas faits.
