# 🧭 Le menu à 4 (Messages et Ma maison reliés au concept)

## D'où ça vient

Le 12 décembre 2026, le propriétaire demande si la messagerie et « Ma maison » sont en lien avec le cœur du concept
(Découvrir et Figurines) : « je ne veux surtout pas que les gens soient trop perdus ». Avis donné : pas assez.

Doublons relevés dans le code (`src/app/collection/ma-collection.tsx`, `MENU_UNIVERS`, 5 onglets) :

- les amis existent trois fois : « Mes proches » (Messages et le carnet de Ma maison), « Ta bande de potes » (Mes bandes,
  avec son propre lien d'invitation), « tes amis » (la scène du jour = proches réciproques) ;
- Messages (`proches.tsx`) n'est relié à aucune scène de Figurines (`scene-du-jour.tsx`) ;
- l'humeur est montrée trois fois : pastille de Messages (`chez-moi.tsx`), en-tête de Ma maison (`maison-catalogue.tsx`),
  point de départ de la scène du jour ; « ✨ Ma figurine » (tête du jour, pancarte) concurrence la scène ;
- passer chez quelqu'un existe deux fois : la visite de Ma maison (frapper, surprise) et entrer dans une scène ;
- « Pendant ton absence » (🛎️ de Ma maison) refait la cloche Activité.

## Les trois recommandations (maquette demandée le 12/12, 10 h 27 : « Oui, les 3 recommandations »)

1. **Messages entre dans Figurines.** Ajusté le 12/12 à 11 h 37 (« oui ») pour garder le fil au centre : en haut, une bande
   de ronds façon stories (ma scène, puis celles de mes proches) ; dessous, le fil des figurines en plein écran, comme
   aujourd'hui ; les conversations (le talkie tel quel) derrière un bouton 💬 en haut, avec la pastille des non-lus. La scène d'un proche a « 💬 Lui parler », la conversation a « 🎭 Sa scène ».
   Menu : Découvrir · Figurines · Mes bandes · Ma maison.
2. **Une seule liste d'amis, un seul lien.** « ＋ Ajouter un proche » : il devient proche ET s'assoit à ma table de Mes
   bandes (« Ta bande de proches »). Le lien à part de la bande de potes disparaît.
3. **Ma maison = moi.** Ma figurine (✨ La préparer), mes rushes, la boutique, mes moments forts, mes « Qui a raison ? »,
   ce que j'ai gardé avec mes proches. Partent : l'humeur (scène du jour), la visite (entrer dans la scène), « Pendant ton
   absence » (cloche), « Mes proches » (Figurines). La page sous le prénom pourrait s'y fondre (à confirmer).

4. **💬 et 🛎️ en haut de chaque onglet** (le propriétaire, 12/12 11 h 39 : « le logo messages on pourrait l'avoir en haut
   sur toutes les pages ») : les conversations et la cloche Activité, toujours à un toucher, avec leurs pastilles.

## Où on en est

- Maquette cliquable (canvas Design) : https://claude.ai/artifact/7JYqv6m4KLy3ndWHvagu2u — sources dans
  `docs/univers/menu-a-4/` (`canvas.json` + un `.dc.html` par écran ; `Nav.dc.html` = le menu commun).
- **À valider par le propriétaire. Rien n'est codé.**

## Reste à faire (après sa validation seulement)

- Ses retours sur la maquette (noms, ce qui part de Ma maison, page sous le prénom).
- Plan de lots : L1 conversations dans Figurines (+ liens scène ⇄ conversation, `#proches` redirigé) ; L2 lien unique
  d'ajout (proche réciproque + place à la table, reprise de `bande-amis-serveur.ts`) ; L3 Ma maison épurée (humeur,
  visite, absence, carnet retirés derrière un interrupteur, rien effacé) ; L4 menu à 4 + premiers pas (`DEBLOCAGE`).
- Garder les adresses existantes (`#proches`, `?parler=`, `/bande/<id>`) : elles doivent mener au bon endroit.
