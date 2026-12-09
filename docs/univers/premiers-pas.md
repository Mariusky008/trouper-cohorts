# 👣 Les premiers pas : le premier jour simplifié (décidé le 7 décembre 2026)

À lire par toute session qui touche à ce qu'un nouveau venu voit le premier jour, ou à ce qui s'ouvre jour après jour.

## 1. La demande et la décision

Le propriétaire, le 7 décembre 2026 : « supprimer ou mettre de côté tout ce qui n'est pas nécessaire, qui crée de la
confusion et ne donne pas une bonne expérience, surtout pour ceux qui l'utilisent pour la première fois, et renforcer les
fonctionnalités qui pourraient l'être ». Puis : « quelle est la fonctionnalité qui va remporter le plus de succès […] quel
est le but de ClikMe qui fera revenir quelqu'un ? » et « ok on essaie ton plan, et si je n'aime pas on peut toujours
revenir à ce qu'on avait ».

**Le but, en une phrase** : chaque jour une vidéo, tu choisis ton camp avec ta figurine, et tu découvres qui était avec toi
ou contre toi. **La mesure** : une vraie réaction reçue d'une autre personne le premier soir (celle du cahier, `suite.md`,
section 1).

La page validée (« Oui, tout ») : https://claude.ai/artifact/LYhNAm2rVbxN5GFLiDJsvm. On y voit le parcours en six écrans,
les 55 fonctions comptées avec leur sort, ce qu'on renforce et le déblocage jour après jour.

Ses précisions, le même jour : le menu du bas reste ; Messages ne montre que « Invite un pote » tant qu'il n'y a pas de
proche ; Ma maison ne montre que la figurine le premier jour ; « ＋ Créer » arrive au jour 3. **Rien n'est effacé** : tout est
derrière l'interrupteur, pour revenir en arrière facilement.

## 2. Le premier jour, en six écrans

1. La bienvenue de 40 s, telle quelle.
2. Le selfie qui devient sa figurine (« C'est moi ! »).
3. Ses passions, à la place de « Choisis ta pièce » et de « Qui peut venir voir ta pièce ? » : la pièce est choisie d'après
   ses passions, « Mes proches seulement » par défaut.
4. Sa première vidéo, dans la salle la plus pleine : la vidéo, la salle, les réactions, rien d'autre.
5. La fin de la vidéo : l'écran des camps, qui reprend la carte « X n'était pas d'accord avec toi » (une fin, pas deux) ;
   « 📤 Envoie ce moment à un pote » et « ⚔️ T'entraîner contre un pote IA ».
6. Sa bande des quatre potes IA (Mes groupes) : « Demain, de vraies figurines vont apparaître derrière tes potes. »

## 3. Ce qui s'ouvre, et quand (`DEBLOCAGE`, `src/lib/direct/premiers-pas.ts`)

| Quand | Ce qui s'ouvre |
| --- | --- |
| Jour 2 | Le bandeau ⚡, la pancarte, la courbe et la cartouche de la salle, dire un mot, la fiche d'une figurine, lancer un duel, les tribunes, ✨ Ma figurine, l'humeur, la scène du jour (le 5e onglet 🎭 Figurines, `scene-du-jour.md`) |
| Jour 3 | Le duel en direct, « Quoi de neuf ? », 🎭 Figurines, ＋ Créer, la question du jour, le portrait |
| Jour 7 | Mes camps |
| Avec un proche | Messages, la discussion des vidéos, ce que mes proches ont aimé, le carnet et les visites |
| Après un duel | Mes duels |
| Après un moment gardé | ＋ Ajouter chez moi, Mes moments forts |
| Mis de côté (« quand il y aura du monde ») | Les jeux de la salle, Tous les salons et ma télé du jour, les groupes à une heure, la séance à quatre, Mon bonjour, Ma collection du mois, ma figurine du jour à partager |

Ceux qui avaient déjà une figurine avant les premiers pas voient tout, comme avant : rien ne leur est repris.

## 4. L'interrupteur et le jour d'inscription (lot 1)

- `PREMIERS_PAS` (`premiers-pas.ts`), freiné sans déployer par `CLIKME_PREMIERS_PAS` sur Vercel : « 0 » remet tout comme
  avant pour tout le monde, « 1 » allume.
- Le jour de l'inscription = le jour de Paris de sa toute première figurine validée (« C'est moi ! », version 1), noté une
  fois dans le seau, `<habitant>/premiers-pas.json` (sans migration ; `noterInscription`, `premiers-pas-serveur.ts`,
  appelé par `valider` dans `nouvelle-figurine-serveur.ts`). Refaire sa figurine ne le change pas.
- La page `/collection` le lit avec ses villes (`lirePremiersPas`) et le passe à l'appli (`premiersPas`,
  `premiersPasAllume`). Dans l'appli, `<PremiersPas>` (`src/app/collection/premiers-pas.tsx`) le met à disposition de
  chaque écran : `useDebloque("pancarte")`.
- Un nouveau venu n'a pas de compte quand la page s'ouvre (sa figurine se fait sans recharger) : pour lui seul, le jour noté
  sur le téléphone à « C'est moi ! » (`CLE_INSCRIT_LE`) fait foi s'il est d'aujourd'hui.
- L'essai : `scripts/verifier-premiers-pas.mjs`.

## 5. Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| 0 | Le tri des PR ouvertes : les 15 PR validées réunies et fusionnées (#473), #380 et #333 fermées | fait le 7 décembre |
| 1 | L'interrupteur et le jour d'inscription, sans rien changer à l'écran | fait le 7 décembre (#475) |
| 2 | L'inscription raccourcie : après « C'est moi ! », « ✨ C'est parti » ; ses passions (sans « Tes camps »), sa pièce choisie d'après elles (`pieceDesPassions`), ni « Choisis ta pièce » ni « Tes proches », puis le fil (`#decouvrir`). Seulement le premier jour d'un nouveau venu ; il change de pièce quand il veut (⚙️) | fait le 7 décembre |
| 3 | Le fil du premier jour : la salle la plus pleine d'abord (`laPlusPleineDabord`, `mondeParVideo`) ; sur la carte, la vidéo, la salle, les réactions, la frise et le camp — la pancarte, la courbe, le bandeau ⚡, les mots de la salle, dire un mot, la fiche d'une figurine, « ⚔️ Défier » et « ⚔️ Lancer un duel », 💬, 🎮, « Quoi de neuf ? », « ＋ Créer » et 🎭 Figurines attendent leur jour (`useDebloque`) ; une seule fin : sans duel, pas de carte de la fin sur une vidéo à camps | fait le 7 décembre |
| 4 | Messages, Ma maison et Mes groupes du premier jour (devenu Mes bandes le 8 décembre 2026 : ta bande de potes se voit dès le premier jour) | fait : Ma maison = la figurine seule, Messages = « Invite un pote », Mes groupes sans « ＋ Proposer », groupes à une heure ni séance à quatre (baromètre et potes IA gardés) |
| 5 | Le déblocage jour après jour, annoncé par la figurine (« Nouveau : … », `nouveauAujourdhui`) | fait : au jour 2, 3 et 7, une bulle de sa figurine en haut du fil (`ANNONCES_PREMIERS_PAS`, `AnnonceDuJour`), une seule fois ; revenu après un jour manqué, la dernière |

À côté, ce qu'on renforce (page validée) : moins de vidéos par jour au début (10 au lieu de 40) pour remplir les salles,
une vraie réaction le premier soir, « Envoie ce moment à un pote » sans compte, un seul mot par chose (la salle, le salon,
ta pièce).

## 6. Les essais

Les essais du navigateur d'avant tournent freinés (`CLIKME_PREMIERS_PAS: "0"` dans la CI, comme les autres
interrupteurs) : ils gardent leur parcours. Les règles des premiers pas se vérifient sans téléphone
(`scripts/verifier-premiers-pas.mjs`).
