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
- **Validée par le propriétaire le 12 décembre 2026.** Il fixe les lots, une PR par lot vers `main`, dans cet ordre :

| Lot | Quoi | État |
| --- | --- | --- |
| L1 | Menu à 4 (« Messages » quitte le menu du bas) ; 💬 à côté de 🛎️ en haut de chaque onglet, avec la pastille des non-lus (messages + cadeaux et visites à découvrir) ; 💬 ouvre « Vos conversations » (l'écran de `proches.tsx`, tel quel, titre renommé) ; `#proches` et `?parler=<clé>` mènent toujours aux conversations ; les conversations allument « Figurines » dans le menu ; avant le jour 2 (`DEBLOCAGE.sceneDuJour`), le menu est à trois | fait (PR #533) |
| L2 | Figurines relié aux conversations : ronds façon stories en haut (ma scène, celles de mes proches), le fil des figurines dessous ; « 💬 Lui parler » sur la scène d'un proche, « 🎭 Sa scène » dans la conversation ; « Lui répondre » (humeur du matin) ouvre toujours la conversation. Les ronds et le fil existaient déjà ; « 🎭 Sa scène » ne se montre que s'il a une scène que je peux voir aujourd'hui (`GET /api/direct/scene?de=<clé>`), sinon « 🏠 Chez lui » reste | fait (PR #534) |
| L3 | Une seule liste d'amis, un seul lien : « ＋ Ajouter un proche » = proche réciproque ET place à ma table (« Ta bande de proches ») ; `bande-amis-serveur.ts` et le carnet repris ; `/bande/<id>` déjà envoyé marche toujours ; le mot « proches » partout. Décidé par le propriétaire (carte, 12/12) : la table reste PARTAGÉE, cinq places. Codé : « ＋ Ajouter un proche » (vos conversations, le carnet, la dernière étape de l'inscription, Mes bandes) envoie le lien de ma table, créée au besoin (`lien-ajouter-proche.ts`) ; l'ouvrir rend proches réciproques avec l'hôte et assoit (table pleine ou déjà à une autre table : proches seulement, vers 💬) ; deux personnes qui deviennent proches réciproques par un autre chemin (« L'ajouter aussi », l'ancien lien `?proche=`, une réponse par WhatsApp, une demande dans un salon) s'assoient à la même table s'il reste une place (`asseoirLesProches`, `bande-amis-serveur.ts`) ; jamais de table quittée quand d'autres y sont. Pas branché : le mème en duo (qui rend proches sans le vouloir) et la place réservée devant une télé | fait (PR #535) |
| L4 | Ma maison = moi : garder ma figurine (✨ La préparer), mes rushes, la boutique, mes moments forts, mes « Qui a raison ? », ce que j'ai gardé avec mes proches ; retirer derrière un interrupteur, sans rien effacer, l'humeur en en-tête, « Frapper à la porte » / visites, « Pendant ton absence » (son contenu va dans la cloche), « Mes proches ». Codé : l'interrupteur `MA_MAISON_COMPLETE` (`lib/direct/ma-maison-moi.ts`, éteint) et la roue de secours d'un téléphone `?maison=complete` (`?maison=moi` l'enlève) ; tuiles « 🎬 Mes rushes » (le montage avec mes rushes, dès ＋ Créer, jour 3) et « 🛍️ La boutique » (vente ouverte) ; « ⚔️ Mes duels » devient « Mes « Qui a raison ? » » ; « Pendant ton absence » s'ouvre depuis la cloche (« Chez toi pendant ton absence », `?absence=1`) ; « 🏠 Chez lui » quitte la conversation. Les pages `/univers/chez/<clé>` restent pour les anciens liens | en cours |

- Garder les adresses existantes (`#proches`, `?parler=`, `/bande/<id>`) : elles doivent mener au bon endroit.
- La démo de la bienvenue (en pause) montre encore l'ancien menu (`bienvenue-intro.ts`, `onglets`) : à refaire quand
  elle reprendra.
