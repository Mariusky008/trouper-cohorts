# La Chasse : le jeu, et l'essai en vraie rue

Idée du propriétaire, le 2 janvier 2027 : mêler le virtuel et le réel. Une proie, des chasseurs, une vraie rue, et la messagerie
au milieu. Maquette jouable (à quatre, à douze, regarder une partie) : https://claude.ai/artifact/Sc97WCX2bB1UcD77uU3dN9.

Ce document décrit surtout **l'essai** : la page `/essai-chasse`, liée de nulle part et reliée à rien dans l'appli. Elle répond à une
seule question : **est-ce amusant, dehors, à quatre ?** Aucune IA, 0 $, aucune table, aucune migration.

## 1. Les règles de la partie courte

- 3 à 6 amis, **18 ans et plus**, partis du même endroit. Un lien (`/essai-chasse?s=<code>`), chacun donne son prénom et son accord.
- Le sort désigne une **proie**. À partir de quatre joueurs, l'un des chasseurs est **la taupe** : il est avec la proie, qui le sait.
- 15 minutes, dans un cercle de 300 m autour du départ, qui se resserre à 150 m entre la 10e et la 12e minute. La proie a 2 min d'avance.
- **La ville s'allume** dix secondes à 3, 6, 9, 12, 13 et 14 min : les chasseurs voient la proie, et elle les voit.
- **Qui court se voit** : plus de 2,6 m/s tenus dix secondes. La proie se voit aussi hors du cercle (15 s) ou immobile trois minutes.
- **Les phrases par terre** : la proie en laisse, le chasseur qui passe à moins de 20 m la lit.
- **Le talkie-walkie** : on garde le doigt, on parle 8 s au plus. Les chasseurs entre eux ; la proie et la taupe tout bas.
- **Une seule accusation** pour tous les chasseurs. Juste : la ville montre la proie une minute, et la taupe ne leur parle plus. Fausse :
  leurs téléphones s'éteignent deux minutes.
- À moins de 30 m, « C'est toi ! » apparaît chez le chasseur. Il touche, la partie est finie.
- À la fin : la taupe est révélée, **le film** de trente secondes (les vrais chemins, les vraies voix), et la partie suivante **s'en souvient**.

## 2. Comment c'est fait

- `src/lib/direct/chasse.ts` : les règles, pures. `src/app/essai-chasse/` : `moteur.ts` (la partie vue d'un téléphone), `secret.ts` (le
  chiffrement), `micro.ts`, `film.tsx`, `essai.tsx` (les écrans).
- Les téléphones se parlent par un canal du direct (Supabase Realtime, « broadcast »), comme `/essai-live`. Rien n'y est gardé.
- **Tout est chiffré de téléphone à téléphone** (ECDH P-256, AES-GCM), sauf la présence : prénom, Mini-moi, « position trouvée ».
- **La position de la proie ne quitte son téléphone que quand une règle la dénonce.** C'est lui qui mesure les distances et décide qu'un
  chasseur est assez près. À la fin, chacun envoie son chemin aux autres, pour le film.
- Les chemins sont en mètres autour du départ : ni carte, ni nom de rue, ni coordonnées dans le film. « Arrêter » efface tout de suite.
- La voix voyage en 8 000 sons par seconde, un octet chacun : 8 s tiennent dans un message (limite de l'offre gratuite : 256 Ko), et tous les
  téléphones savent la lire. C'est le son d'un vrai talkie-walkie.
- La mémoire est sur le téléphone seulement : des prénoms, qui a menti, qui a gagné. Jamais un lieu.
- Une page rechargée reprend la partie. Les autres sont prévenus quand quelqu'un quitte l'écran ou ne répond plus.

## 3. Ce que seul un vrai essai dira

La précision du GPS entre des immeubles ; les accords demandés par l'iPhone (micro, position, boussole) ; le volume du haut-parleur quand le
micro est ouvert ; la batterie ; l'envoi du film sur iPhone. **Écran verrouillé, la page ne reçoit plus la position** : elle garde l'écran
allumé quand le téléphone le permet, et le dit.

## 4. Jouer seul, sans sortir (2 janvier 2027)

Son retour : « je n'ai pas 3 amis qui seraient prêts à jouer ». « Jouer seul, maintenant » : une ville vue du ciel, on touche une rue, son
Mini-moi y va. Trois Mini-moi tenus par le jeu prennent les autres places. Ni micro, ni GPS, ni réseau, 0 $.

- **Les mêmes règles, le même moteur** : chaque Mini-moi est une vraie `Partie` (`seul.ts`) et ne sait que ce que son écran lui montre. Il
  cherche là où la ville a montré la proie, croit ou non ce qu'on lui dit, accuse après deux mensonges pris sur le fait.
- Une seconde vaut cinq secondes de partie (`VITESSE`) : trois minutes en tout. L'écran compte le temps de la personne.
- On ne parle pas, on écrit : « La proie est au nord ! ». La taupe peut aussi parler tout bas à la proie. (jamais de voix de synthèse)
- À moins de 45 m, on se voit, comme dans la rue. Un rôle après l'autre : proie, chasseur, taupe.
- La ville : `chasse-ville.ts` (huit avenues, quatre rues en cercle, la caméra de l'image). L'image vient de Blender
  (`/mnt/project-files/chasse/blender/ville.py`, format carré).
- Les cinq Mini-moi (Aurélia, Kilian, Élodie, Fabiano, Jean Philippe) servent aussi à la partie entre amis.

## 5. Avant d'en faire une fonction

18 ans et plus avec des inconnus (15-17 ans : entre amis seulement), un avis juridique, signaler et bloquer, l'accord de chacun pour être
regardé et écouté (un seul refus : la partie n'est pas diffusée), des canaux privés. La partie à douze du samedi et « Regarder une partie » ne sont
que dans la maquette.

Vérifier : `node scripts/verifier-chasse.mjs`, et à l'écran `node scripts/navigateur/chasse.mjs faux` puis `juste` (quatre téléphones simulés).

Après une mise en ligne : `node scripts/verifier-classes-en-ligne.mjs https://www.clikme.fr/essai-chasse src/app/essai-chasse` (le 2 janvier
2027, la page est partie sans ses couleurs : `scripts/styles-toujours-frais.cjs`).
