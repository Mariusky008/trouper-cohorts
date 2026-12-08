# 🪑 Mes bandes

Décidé par le propriétaire le **8 décembre 2026** : l'onglet « Mes groupes » avait trop de choses (« Proposer », « Avec
mes proches », « Tous mes groupes » se chevauchaient, les cartes étaient petites, la page semblait inachevée). Il devient
**« Mes bandes »**, avec seulement **trois grandes cartes**.

- Maquette validée : https://claude.ai/artifact/4kCg88EYbREGS3D6WeG3wY (sources : dossier `mes-bandes/` du projet).
- L'adresse ne change pas : `/collection#groupes`.

## Ce qui est décidé

- **Trois bandes distinctes, de cinq places chacune, moi compris** (le propriétaire, 8 décembre : « pour que ce soit plus
  clair, 3 bandes distinctes ») :
  1. **🤖 Tes potes IA** : moi et les 4 potes IA (`potes-ia.md`). Ils restent toujours là.
  2. **Tes futurs potes** : l'ancien « baromètre ClikMe », renommé (le propriétaire le trouvait incompréhensible). Les
     quatre inconnus qui rient aux mêmes moments que moi, de la plus loin (floue, grise) à la plus proche (nette, son
     prénom). **Ils ont leurs propres places** : un futur pote tout près ne prend plus celle d'un pote IA (fin de la
     règle du lot P3). Quatre tout près : la proposition et le salon de la bande, comme avant (`suite.md`, 0.1).
  3. **🪑 Ta bande de potes** : mes vrais amis, invités par un lien. Une table ronde, ma figurine au centre, les chaises
     libres qui s'illuminent ; un ami qui arrive s'assoit dans sa chaise.
- Plus aucun mot « baromètre », « chaleur » ou « brûlant » à l'écran.
- **Mis de côté, pas supprimé** : « ＋ Proposer », « Avec mes proches », « Tous mes groupes », les groupes actifs, les
  propositions, « Ce que mes proches ont aimé ». Interrupteur `NEXT_PUBLIC_CLIKME_MES_GROUPES_COMPLET=1` pour tous ;
  `?groupes=complet` sur un téléphone.
- La règle du 5 décembre « une seule bande à la fois » est remplacée par les trois bandes.

## La bande de potes

- **L'invitation** : « Inviter mes 4 amis » (puis « Inviter 2 amis »…) ouvre une feuille : ma table telle que mes amis la
  verront, mon mot (facultatif, 90 signes, modéré), WhatsApp, SMS ou « Copier le lien ». **Un seul lien pour tous** :
  les premiers arrivés prennent les places.
- **Ce que reçoit l'ami** (`/bande/<id>`, sans compte ; l'aperçu du lien dans WhatsApp montre la même table) : « Kilian
  te garde une place dans sa bande », celui qui invite au centre, ceux qui sont déjà là, les places qui restent, sa chaise
  libre qui s'allume.
- **La raison de rejoindre** : un groupe WhatsApp meurt quand plus personne ne sait quoi dire ; ici, **chaque soir il y a
  un truc à vivre ensemble** (la vidéo du jour, même pas à la même heure : vos figurines rient aux mêmes secondes ; des
  duels entre vous ; un salon rien qu'à vous). Et **sa place l'attend déjà** : un selfie suffit.
- « Prendre ma place » : avec une figurine, il s'assoit tout de suite ; sans, l'invitation est gardée sur son téléphone
  le temps qu'il crée la sienne, puis Mes bandes le fait asseoir.
- Dès deux à table : **« 💬 Le salon de la bande »**, le même salon que celui de la bande des inconnus (messages, talkie,
  mèmes, télé), sans rien y changer.
- Une seule bande de potes par personne : rejoindre celle d'un ami range la mienne si j'y suis seul ; sinon refusé.
  Quitter libère ma place ; l'hôte qui part passe la main au plus ancien.
- Visible dès le premier jour (hors du tableau `DEBLOCAGE` des premiers pas).

## Dans le code

- `src/lib/direct/mes-bandes.ts` : les interrupteurs (`MES_GROUPES_COMPLET`, `TROIS_BANDES`), ce que l'écran voit, les
  phrases.
- `src/lib/direct/bande-amis-serveur.ts` : la bande de potes. Même fiche que les autres bandes (`bande/bandes/<id>.json`,
  `sorte: "amis"`, `qui` : l'habitant et le prénom de chacun), mêmes accords (`bande/accords/<id>/<q>.json`, oui d'office) ;
  rangée à part : `bande/amis/miennes/<q>.json` = { id } (jamais dans `bande/miennes/`, celle des inconnus).
- `GET|POST /api/direct/bande-amis` (`creer`, `rejoindre`, `quitter`, `?invitation=<id>`). Le salon passe par la route de
  Mes groupes, comme celui de la bande des inconnus (`vueDeBande` lit le prénom et la figurine dans la fiche).
- `src/app/collection/table-bande.tsx` (la table, partagée), `bande-amis.tsx` (la carte et la feuille),
  `src/app/bande/[id]/` (la page de l'invité et son aperçu `opengraph-image.tsx`).
- `bande-ia.tsx` (la grande carte des potes IA), `barometre.tsx` (« Tes futurs potes »), `mes-groupes.tsx` (l'onglet).
- Essai navigateur : `scripts/navigateur/bande-potes.mjs`.

## Pas encore fait

- La bande de potes dans la liste de Messages (seule celle des inconnus y est).
- La voix de Pablito dans la démo de la bienvenue dit encore « le baromètre ClikMe » : c'est un enregistrement, à refaire
  par le propriétaire s'il le veut (le texte affiché, lui, est à jour).
