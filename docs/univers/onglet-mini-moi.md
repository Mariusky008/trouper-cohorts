# L'onglet « Mini-moi » : créer le sien, prendre celui d'un autre, le concours du mois

Décidé par le propriétaire le 28 décembre 2026. Maquette validée : https://claude.ai/artifact/Fcgf12Cu5fMvdfEuhy6ypG
Il est dans le petit ClikMe (`/m/<jeton>`), quatrième onglet du menu, entre Messages et Moi.

## 1. L'idée, avec ses mots

- « il obtient son mini moi personnalisé et ensuite il décide s'il le met public » : personne n'accepte ni ne refuse un Mini-moi.
- « comme on utiliserait un smiley » : celui d'un autre se touche dans la conversation, surgit **entre les deux Mini-moi** quelques secondes.
- « qu'il fasse quelque chose de spécifique que l'autre utilisateur a créé, autrement le Mini-moi n'aura aucun intérêt » : le geste est
  la moitié de la création. C'est toujours lui qu'on voit, jamais une image fixe.

## 2. Les prix et les gains

| Quoi | Prix | Ce que ça nous coûte |
| --- | --- | --- |
| Créer le sien | 40 crédits (10 €) | une image et une vidéo de 3 s, ≈ 0,15 $ |
| Prendre celui d'un autre en émoticône | 1 crédit (0,25 €) | rien, il est déjà filmé |
| L'avoir avec sa tête | 4 crédits (1 €) | ≈ 0,15 $ |

Tout se paie en crédits (`album.md` § 22 ter) ; créer le sien coûtait 9,99 € chez Stripe jusqu'au 28 décembre 2026 au soir, et ces commandes-là
se vérifient et se remboursent toujours. S'il manque des crédits, l'écran « Avoir des crédits » s'ouvre, et l'on revient à ce qu'on voulait
prendre (`#mini-…`), ou à son idée déjà vérifiée (`#creer-mini`).

Son créateur gagne 1 crédit toutes les deux personnes (chacune ne compte qu'une fois). L'écran le dit en films : le nombre de personnes suit
le prix d'un film (`PERSONNES_POUR_UN_FILM`). Le gagnant du concours reçoit 40 crédits (10 €).

## 3. Le parcours

Depuis le 29 décembre 2026, tout se passe dans un petit théâtre (maquette https://claude.ai/artifact/BoekYdEsPwPA8UGwsZJD2t, validée par le
propriétaire : l'ancien écran était « pas très immersif et gamifié »). C'est son Mini-moi d'aujourd'hui qui est sur scène, et qui parle.

1. **Créer** : « Je deviens qui ? » puis « Et je fais quoi quand on m'envoie ? » (300 lettres chacun : « plus de place pour écrire ce qu'on
   veut »). Les projecteurs prennent la dernière couleur écrite ; les boutons (« Ses cheveux »…) commencent la phrase et s'allument quand c'est
   dit. Tout sert à le fabriquer, cheveux compris (sans rien en dire : ceux de sa photo) ; l'écran montre un nom (40) et un geste (90) courts.
   Un geste impossible (un bras qui s'étire) a le droit de déformer le corps ; à l'écran on recule pour qu'il ne soit jamais coupé (`place`).
   Avant de payer, le moteur de texte vérifie : pas de vraie personne, pas de personnage connu, rien d'interdit, un geste qu'on peut filmer, et
   si ce geste existe déjà au catalogue. Ce qui est payé est exactement ce qui a été vérifié (`idees/<id>.json`). Moteur muet : on ne fait pas payer.
   **Un personnage connu** : ce qui bloque est barré dans ses mots, et une idée à lui est proposée à la place (`IdeeRefusee`), vérifiée elle aussi.
2. **Le prendre** : 40 crédits, sans page de paiement. Une idée ne donne qu'un Mini-moi : touché deux fois, il n'est payé qu'une fois.
3. **On le filme** : une image debout sur le vert à partir de son Mini-moi « moi », puis son geste. Trois prises au plus ; sinon ses crédits lui
   sont rendus tout seuls. Il peut fermer l'appli : une notification le prévient. **Les coulisses** ne montrent que du vrai, jamais de pourcentage :
   son ombre derrière le rideau, puis son costume dès que l'image existe, et la prise en cours s'il faut recommencer. **Le rideau** s'ouvre
   une seule fois par Mini-moi et par téléphone.
4. **Décider** : « Juste moi » ou « Tout le monde ». Public : 18 ans et plus, un geste que personne ne fait encore. Il peut changer d'avis ;
   ceux qui l'ont pris le gardent.
5. **Prendre** : l'émoticône arrive tout de suite, pour toujours. Avec sa tête, elle se filme, et arrive aussi dans ses émoticônes.
6. **Envoyer** : le petit visage de la conversation ouvre « Émoticônes » et « Mon Mini-moi ». Entre amis seulement, pas encore dans les
   conversations par lien. Même règle d'âge que les photos ; « Plus de gestes ici » les cache aussi.
7. **Voter** : un vote par personne, qu'on peut changer, pas pour soi. Jusqu'au 24 ; dès le 25, c'est le concours du mois d'après. Le plus de
   votes gagne, à égalité le premier arrivé ; sans aucun vote, pas de gagnant.

## 3 bis. Les parcourir : un par un

(Depuis le 31 décembre 2026, l'onglet s'ouvre sur l'immeuble : la pile est derrière « Tout le catalogue », `ma-collection.md`.)

Demandé par le propriétaire le 29 décembre 2026 : « si on en a 500 ça risque d'être confus, il faudrait peut-être faire quelque chose comme
Tinder où on swipe, mais on peut quand même revenir en arrière avec le menu », puis « deux flèches […] et une croix pour passer au suivant ».
Maquette validée : https://claude.ai/artifact/SxJNE62GEZR52AZAmrZe2Q

- **La pile** : un Mini-moi en plein écran, qui fait son geste (trois ou quatre fois ; le toucher le rejoue). Glisser à gauche, ou la flèche de
  droite : le suivant. Glisser à droite, ou la flèche de gauche : le précédent (jamais « j'aime »). Le menu reste là.
- **La croix** : le suivant, et celui-ci ne revient plus tout seul (« Recommencer », à la fin, les ramène). **Le cœur** : gardé de côté.
- **L'ordre** : les jamais vus d'abord, puis ceux vus il y a le plus longtemps. Il ne bouge pas pendant qu'on glisse.
- **« Le prendre »** ouvre une feuille : émoticône, ou avec ma tête. La ligne « Créé par… » ouvre sa page (signaler, voter, décider).
- **En haut** (31 décembre 2026, `album.md` § 39) : ses crédits, qui ouvrent la boutique, entre « Chercher » et « Créer le mien » ; dessous, ce qui
  l'attend (un cadenas, un Mini-moi à ouvrir…). Ils étaient dans « Créer », qui est passé dans Messages.
- **Chercher** : un mot, ou ce qu'on veut dire (`FAMILLES` : Rire, Dire je t'aime, Râler, Fêter, Trop fatigué, Quoi ?!). La famille est donnée par
  le moteur de texte à la vérification de l'idée ; les tout premiers sont devinés à leur geste (`familleDe`). Puis les siens, les gardés, les derniers vus.
- **Le concours** : une carte au milieu de la pile, et une ligne en haut de « Chercher ». Les candidats et son vote, **jamais les scores avant la
  fin** ; dès le 25, le gagnant et les votes des trois premiers, rangés une fois dans `gagnant.json` ; puis les gagnants d'avant.
- Vus, gardés et passés restent **sur ce téléphone** (`pm-minis-…`), pas dans son carnet. Trois cartes au plus dans la page ; 500 au catalogue au plus
  (`AU_CATALOGUE`).
- **Les mots ne touchent jamais ses pieds** (le propriétaire, 30 décembre 2026) : un nom et un geste sur deux lignes le font monter. Un
  Mini-moi filmé assis (`assise`) a ses jambes devant le muret, et c'est le muret qui monte.
- **La diva et le héros élastique refait** (le même jour) : deux Mini-moi déjà filmés (Kilian), posés une seule fois au catalogue sur le
  compte du propriétaire quand il ouvre l'onglet, hors concours : `mini-offerts-serveur.ts`, `public/mini/offerts/`. Effacés, ils ne reviennent pas.

## 4. Où c'est

- La forme, les prix, les dates : `src/lib/direct/mini-crees.ts`.
- Le serveur : `mini-crees-serveur.ts` (tout le rangement est décrit en tête), `mini-creation-achat-serveur.ts`, `mini-concours-serveur.ts`.
- La route : `/api/mini/crees`. Les écrans : `src/app/m/crees.tsx`, la pile, chercher et le concours : `pile.tsx`, et la scène : `theatre.tsx` ; dans la conversation : `src/app/m/emoticones.tsx`.
- Signalés : `/admin/humain/signales` (« L'effacer pour tout le monde »).
- Les essais, à 0 $ : `scripts/navigateur/mini-crees.mjs` et `mini-pile.mjs`.

## 4 bis. Il attrape un vrai message

Le propriétaire, 29 décembre 2026 : son héros élastique doit aller chercher un message de la conversation, pas une lettre. Maquette
https://claude.ai/artifact/FPhjPXBi5m4CeH8YZ1GRsd, validée le même jour.

- La vérification de l'idée dit si le geste attrape, tient ou montre un message (`attrape`). Si oui, il est filmé avec une **carte vierge rose
  fluo** (#FF00FF), qui sert comme le fond vert. Même prix, aucune génération en plus.
- Le téléphone la retrouve dans chaque image (`src/lib/direct/carte-attrapee.ts`) : il l'efface (le message la remplace ; peinte
  seulement l'instant où elle passe devant sa tête), et sait quels
  doigts passent devant. Le vrai message quitte sa place, vole jusqu'à elle, la suit, puis revient (`src/app/m/attraper.ts`).
- Mesuré sur une vraie vidéo le 30 décembre 2026 : le rose sort moins vif que demandé, (216, 48, 158) ; les seuils `ROSE` en viennent. La
  carte s'est retrouvée tenue debout, par le côté : le message se place donc d'après les doigts, jamais d'après la forme de la carte.
- Quel message : toucher un message propose « L'attraper » (le nom des Mini-moi s'il en a plusieurs, deux au plus). Depuis le tiroir : le
  dernier message de son ami, sinon le dernier. Son ami voit le même (`sur`, gardé avec l'émoticône). Jamais un message grave.
- Hors d'une conversation (sa fiche, le lever de rideau), ou si le message n'est plus là : la carte est du papier blanc.
- Ceux créés avant ne changent pas : ils gardent leur vidéo, il faut les refaire.

## 5. L'ouvrir

Ouvert à tous depuis le 28 décembre 2026, à la demande du propriétaire : `MINIS_OUVERTS` dans `mini-crees.ts` (`false` le referme). Ses
Mini-moi à lui (`?gestes=1`) ont six créations offertes (≈ 0,15 $ chacune, de vraies vidéos).

La page d'accueil de clikme.fr suit le même interrupteur (« Invente un Mini-moi », `docs/accueil.md`) : ses prix et ses gains y sont écrits à la main.

**Le plafond.** Google s'arrête vers 40 à 50 vidéos par jour pour toute l'appli. On en garde 8 pour cet onglet (`CREATIONS_PAR_JOUR`) ; au-delà,
« le studio est plein aujourd'hui » se dit avant de payer. À monter en même temps que le compte Google.

## 6. Ce qui reste

- Brancher le gagnant sur l'abonnement (« le Mini-moi du mois, avec ta tête ») : après la mise en ligne des abonnements.
- « Avec ma tête » arrive dans les émoticônes, pas encore parmi les Mini-moi qu'on joue assis (il lui faudrait une image assise et ses gestes).
- Le concours et le visage des gens dans un catalogue payant : vus avec le juriste (le propriétaire, 28 décembre 2026).
- Les conditions de vente (`/legal/terms`) ne parlent encore que de formations.
- Les conversations par lien (l'ami sans compte).
