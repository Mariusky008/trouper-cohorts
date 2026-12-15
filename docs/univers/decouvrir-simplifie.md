# 🛋️ Découvrir simplifié : le canapé, et des duels qu'on voit

## 1. D'où ça vient

Le 14 décembre 2026, le propriétaire envoie deux captures (« le fil », « le canapé ») et demande de simplifier Découvrir
pour coller aux figurines d'aujourd'hui (figurines vivantes, rushes, scène du jour, ＋ Créer › Ma vidéo), avec deux
contraintes : **au plus une figurine IA sur les 5 places**, et **les duels, qui passent totalement inaperçus**.

Maquette validée le 14 décembre 2026 (« ok ») : https://claude.ai/artifact/92hG9majy2XBhBJrBbbSDb.

## 2. Ce qui a été trouvé dans le code

- Les têtes de sa capture (Jojo, Gus, Titi) sont les habitués de la salle (`habitues-salle.ts`) : seul, on en avait 4,
  puis un de moins par vraie personne.
- Le fil mêlait sept sortes de cartes : vidéos, séances des proches, rendez-vous, débats, vidéos de figurines, moments
  commentés, chaînes de la semaine.
- Un duel se lançait depuis la fiche d'une figurine, le camp choisi en partant ou la salle dépliée ; un duel en cours ne se
  voyait que salle dépliée ; tout ce qui touche aux duels attend le jour 2 ou 3 (`premiers-pas.ts`).

## 3. Les décisions (maquette validée)

- **Le fil** : les vidéos du jour seulement (et les débats terminés). Chaque carte : la vidéo, le canapé en une ligne, une
  petite pastille « 🛋️ M'asseoir ». Les réactions se font une fois assis.
- **Le canapé** : 5 places. Moi, ceux qui sont là en direct, puis ceux qui ont réagi aujourd'hui. **Un habitué au plus**,
  s'il reste une place ; il la laisse au premier qui arrive, ne se défie pas, ne compte jamais.
- **La vidéo reste propre** : rien ne passe dessus. Ma réaction jaillit de ma place, en grand, par-dessus le canapé (mon
  vrai rush, une onde, une gerbe d'émojis), 3 s, puis je me rassois. Celles des autres s'allument sur leur place.
- **5 réactions par vidéo**, 10 s au moins entre deux, des points ●●○○○ (aujourd'hui : 12 gestes par minute seulement).
- **Les duels se voient** : un bandeau ⚔️ sur la vidéo dans le fil, « ⚔️ en duel » sur les places, ⚔️ sur la frise, une
  carte « Le duel du moment ». Le duel naît des camps du thème, **écrits par nous** (`camps.ts`) : « X pense le contraire.
  ⚔️ Défier ». Jamais l'IA. Regarder un duel et choisir un camp : dès le jour 1 ; en lancer un : jour 2.
- **Après ma réaction** : « 📤 WhatsApp » (l'envoi qui existe, lot FV5) et « 🎭 Dans mon fil » (la scène devient une carte
  du fil Figurines). La technique de « Ma vidéo » pose ma figurine dans l'image de la seconde, seulement à l'envoi.

## 4. Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| D1 | Le fil épuré (`DECOUVRIR_SIMPLE`, `filSimple`) ; un habitué au plus (`combienDHabitues`), partout | fait (#550) |
| D2a | 5 réactions par vidéo et par jour, 10 s entre deux, les points ●●○○○ (`LIMITE_REACTIONS`) | fait (#553) |
| D2b | Le canapé : 5 places sur une rangée, « 🛋️ M'asseoir », rien sur la vidéo une fois assis | fait (#554) |
| D2c | Réagir depuis la carte du fil fait s'asseoir ; la réaction jaillit de sa place | fait (#556) |
| D2d | La carte du fil comme la maquette : une ligne pour le canapé (têtes, places, « 🛋️ M'asseoir »), plus de réactions ni de « Dis un mot » sur la carte repliée | fait (#563) |
| D2e | Dans le canapé, « Réagis avec ta figurine » : les têtes de sa figurine au lieu des émojis (les packs sous cadenas : plus tard) | fait (#565) |
| D3a | Les duels visibles : le bandeau ⚔️ qui bat sur la vidéo du fil, « ⚔️ en duel » sur les places, regarder dès le jour 1 | fait (#557) |
| D3b | « pense le contraire · ⚔️ Défier » sous les places (camps du thème), ⚔️ sur la frise | fait (#558) |
| D3c | La carte « Le duel du moment » dans le fil | en cours |
| D4 | Un seul toucher : WhatsApp s'ouvre et la réaction part aussi dans son fil Figurines (case « Aussi dans mon fil » cochée) | en cours |

## 5. Le lot D1

- `DECOUVRIR_SIMPLE = true` (`lib/direct/fil-videos.ts`) : « Tout » ne glisse plus que les débats terminés entre les vidéos
  (`filSimple`). Les séances des proches et le rendez-vous restent dans Mes bandes, les vidéos de figurines et les moments
  commentés dans 🎭 Figurines, les chaînes de la semaine dans leur pastille. `false` remet le fil d'avant.
- `combienDHabitues` vaut 1, toujours : dans la salle du fil et dans les salons ouverts. Il ne s'assoit que s'il reste un
  fauteuil après les vraies personnes. Essayé par `scripts/verifier-habitues.mjs` et `scripts/verifier-fil-videos.mjs`.

## 6. Le lot D2a

- `LIMITE_REACTIONS` (`lib/direct/fil-videos.ts`) : 5 réactions par vidéo et par jour, 10 s au moins entre deux ;
  `etatDesReactions` (pur) dit ce qui reste et combien attendre, `pointsDesReactions` dessine « ●●○○○ ».
- Gardé sur le téléphone (`localStorage`, une clé par jour et par vidéo) : la limite est là pour qu'on ne tape pas vingt fois,
  pas contre un tricheur. La route garde son frein contre les rafales (12 par minute).
- Sur la carte : les boutons pâlissent pendant l'attente ; un toucher dit « Encore 7 s avant ta prochaine réaction. » ; les
  cinq faites, « Tu as tout dit sur cette vidéo. Tu peux encore choisir ton camp ou l'envoyer. » Les points s'affichent
  au-dessus des réactions dès la première, sans rien pousser (posés en absolu : la scène de la salle ne bouge pas).
- Essais : `scripts/verifier-fil-videos.mjs` ; `fil-salle.mjs` et `fil-hauteur.mjs` attendent dix secondes entre deux réactions.

## 7. Le lot D2b

- `FIL_PRESENCE.fauteuils` passe à 5 : le canapé de cinq, sur une seule rangée, moi au milieu (`fv-rang cinq`, deux à
  gauche, deux à droite) ; sur un téléphone, les places se partagent la largeur.
- Le bouton à côté du titre dit « 🛋️ M'asseoir », puis « 🛋️ Le canapé » une fois assis.
- Assis (la salle ouverte), rien ne passe plus sur la vidéo : ni les émojis des autres (`fv-pops`), ni leurs mots
  (`fv-dits`). Ils vont au-dessus de leur place, comme avant ; la vidéo reste propre. Carte repliée, rien ne change.
- Essais : `fil-salle.mjs` et `fil-fiche.mjs` vérifient la bulle au-dessus de la place et rien sur la vidéo.

## 8. Le lot D2c

- Une réaction touchée sur la carte repliée (la rangée des réactions, ou « Réagir » sur une vidéo de figurine) fait s'asseoir : le canapé s'ouvre, puis, le
  temps qu'il se déplie (`ASSEOIR_PUIS_REAGIR_MS`, 450 ms), ma figurine jaillit de sa place, en grand, par-dessus le
  canapé (le grand moment de la salle, lot FV6). Plus rien sur la vidéo. Seulement avec une figurine : sans elle, l'émoji
  passe comme avant.
- Pendant mon moment, les autres places s'assombrissent (`fv-gradin.projecteur`).
- Si la salle refuse de me faire entrer, le canapé se replie et la réaction se joue comme avant, sur la vidéo.
- La pastille « Envoyer ta réaction » reste où elle est ; « 🎭 Dans mon fil » vient avec D4.
- Essai : `fil-videos.mjs` (le canapé s'ouvre, le moment est dans la salle, rien sur la vidéo, « Replier » ramène au fil).

## 9. Le lot D3a

- `duelALaUne` (`lib/direct/fil-videos.ts`, pur) choisit le duel de la vidéo à montrer : celui qui se joue en direct, puis
  celui qui m'attend, puis un duel à deux qui se joue, puis un fini, enfin un défi que personne n'a relevé. Jamais un éteint.
- Sur la carte du fil (pas assis : assis, la vidéo reste propre), un bandeau ⚔️ qui bat en haut de la vidéo :
  « Sam contre Léa · Regarder », « Léa te défie · Jouer », « À toi de jouer · Jouer », « Ton défi attend quelqu'un ». Un
  toucher : on s'assoit et le duel se joue dans le canapé. Aucun verrou de jour : regarder est ouvert dès le premier jour
  (lancer un duel attend toujours le jour 2, `lancerDuel`).
- `enDuel` : sur le canapé, la place de ceux qui sont dans un duel qui se joue dit « ⚔️ en duel ».
- Essais : `scripts/verifier-fil-videos.mjs` ; `duel-eclair.mjs` (Tom voit le bandeau dans le fil, le touche, le duel s'ouvre).

## 10. Le lot D3b

- `pensentLeContraire` (pur) : ceux qui ont choisi l'autre camp du thème que le mien (`camps.ts`, écrits par nous, jamais
  l'IA). Rien tant que je n'ai pas choisi. Sous leur place du canapé : « pense le contraire », et, à partir du jour 2
  (`lancerDuel`), un petit bouton « ⚔️ Défier » qui lance le duel comme depuis la fiche (`duelDepuisFiche`). L'habitué
  n'a jamais de camp : il ne se défie pas.
- `duelsSurLaFrise` (pur) : les duels de la vidéo, à leur seconde disputée (un par seconde, trois au plus, jamais un éteint
  ni un duel sans seconde). Un ⚔️ au-dessus des repères, sur la barre de la carte et sur la courbe du canapé ; un toucher
  et on le regarde.
- Essais : `scripts/verifier-fil-videos.mjs` ; `fil-fiche.mjs` (Hugo, de l'autre camp, « pense le contraire » ; Zoé, du
  même camp, rien).

## 11. Le lot D2d

Le 15 décembre 2026, le propriétaire : « ça ressemble pas à la maquette ». La carte repliée gardait la rangée d'avant, le
bouton « Le canapé » à côté du titre, la barre d'émojis et « Dis un mot ». Corrigé (`DECOUVRIR_SIMPLE`, sauf les vidéos
de figurines) :

- sous le titre, une seule ligne (`data-ligne-canape`) : les têtes, la phrase de la rangée et « Il reste N places. »
  (`P.ligneDuCanape`), puis « 🛋️ M'asseoir » (« 🛋️ Le canapé » si on y est, « N dedans » ou le duel en direct dessous) ;
- les places : 5, moins la mienne si j'y suis, moins ceux qui sont là ou ont réagi aujourd'hui ; un habitué laisse
  toujours sa place, il ne compte pas ;
- plus de réactions, de 🪧, de ⏱, de 💬 ni de « Dis un mot » sur la carte repliée : tout est dans le canapé. Assis, mon
  mot passe au-dessus de ma place.

## 12. Le lot D2e

- Assis (`reagirAvecMaFigurine` : salle ouverte, une figurine, pas une vidéo de figurine), la barre devient « Réagis avec
  ta figurine » avec « ●●○○○ encore 3 sur 5 » : une rangée qui glisse, une case par réaction avec la tête de ma figurine
  qui la fait (ses têtes d'expression, `momentDeReaction(cle).tete` ; pas encore prête, sa tête de tous les jours), son
  émoji en petit et un nom court (MDR, J'adore, Choc, Grr, Snif, Bravo, Hmm). Le champ devient « Écris, ta figurine le
  dit… ».
- Les packs de la boutique sous cadenas, dans la même rangée, viendront quand leurs rushes pourront servir de réaction.

## 13. Le lot D3c

- Serveur : `duelDuMoment` (`duel-eclair-serveur.ts`) relit la liste des duels du jour (`cheminJour`, une minute au plus
  tard), garde les huit plus récents qui ont deux joueurs, ni refusés, ni éteints, ni d'une personne cachée, et prend
  celui qui vit le plus (en direct d'abord, puis le plus de tours). Il arrive avec « autour des vidéos »
  (`AutourDesVideos.duelDuMoment`), jamais gardé en mémoire sur le téléphone.
- Le fil (`filSimple`) : la carte « ⚔️ Le duel du moment » juste après la première vidéo, seulement si sa vidéo est
  dans mon fil du jour. La question du thème, le titre de la vidéo, les deux figurines face à face, la vraie phrase de
  chacun s'il a joué (sinon « attend son tour »), son camp ; « ⚔️ Regarder le duel » ouvre la vidéo et le duel.
- Sans duel aujourd'hui : pas de carte, rien d'inventé.

## 13. Le lot D4

Le 15 décembre 2026 (10 h 41), le propriétaire : « est-ce qu'on peut cliquer sur les deux en même temps ? comme ça ça part
dans le fil et ça ouvre WhatsApp ». Décidé à 10 h 42 : les deux boutons de la maquette deviennent un seul toucher.

- La feuille « Envoie ta réaction » (pastille « 📤 Envoyer ta réaction » après son grand moment) garde WhatsApp, Story,
  TikTok, Copier le lien. Au-dessus, une case `data-aussi-dans-mon-fil` « Aussi dans mon fil 🎭 », **cochée d'office**.
- Le premier envoi (n'importe quelle appli) publie aussi, une fois, sa réaction dans son fil Figurines : un moment
  commenté (lot R9) de la nouvelle sorte `reaction`, sans un mot, sa figurine et sa réaction à leur seconde. La case dit
  alors « ✓ Dans ton fil 🎭 ». Décochée, rien ne part dans le fil.
- Seulement dans Découvrir (`DECOUVRIR_SIMPLE`), pas pour une vidéo de figurine ni un invité sans compte.
- Pas fait : la « scène partagée » (sa figurine posée dans l'image de la seconde par la technique de Ma vidéo) ; l'image
  envoyée reste celle du grand moment.
- Essai : `fil-videos.mjs` (la case cochée, WhatsApp s'ouvre, Hugo voit la réaction ❤️ de Léa).
