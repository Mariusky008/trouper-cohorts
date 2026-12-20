# 📍 Les bons plans des figurines

Décidé par le propriétaire le 17 décembre 2026. Les figurines ne parlent plus seulement dans le vide : une photo commentée
peut être accrochée à un lieu réel (un café, un resto, un bar, un marché), et la fiche de ce lieu rassemble ce que les
proches en ont vraiment dit. L'ange met en avant, le démon prévient, et ils ne disent rien que personne n'ait dit.

- Maquette VALIDÉE (17 décembre, carte « Valider, OpenStreetMap chez nous ») : https://claude.ai/artifact/C3JZEMrfu8eurpimGu5B7E
- Ajouté le 17 décembre, maquette (écrans 7 et 8) VALIDÉE le même jour (« c'est parfait ») : « 📤 Partager ce bon plan », une petite vidéo verticale (photo du
  lieu, sa figurine ou son ange et son démon, leurs bulles, le nom du lieu, clikme.fr) pour WhatsApp ou une story ; celui qui
  la reçoit arrive sur la fiche du lieu avec « Crée ta figurine pour donner ton avis ». C'est TON avis, mis en scène par l'IA.

## 1. Les règles

1. **Jamais un avis inventé.** Sans scène posée sur un lieu, l'ange et le démon disent « Personne n'est encore venu ici ».
2. **Le démon cite, il n'accuse pas.** Chaque bulle dit d'après qui (« Kilian : vingt minutes d'attente »). Jamais « c'est
   un piège » au nom de ClikMe. Les phrases d'origine sont à un toucher.
3. **Pas d'étoiles ni de note** : seulement « Tu y retournerais ? » 👍 🤷 👎, facultatif.
4. **La position n'est jamais montrée ni envoyée** : elle sert, sur le téléphone, à lire la liste des lieux, puis elle est
   oubliée. Seuls le nom du lieu, son type et son identifiant partent avec la photo.
5. **🌍 Tout le monde = sans prénoms** (« d'après 3 personnes »), seulement les scènes publiques des adultes ; les 15-17 ans :
   leurs lieux restent entre proches.
6. **⚑ Signaler** : une scène ou un résumé peut être retiré ; un commerçant qui se plaint, on retire.

## 2. D'où vient la liste des lieux

OpenStreetMap, rangé chez nous (0 €, aucune limite, aucun calcul sur Vercel) :

- Le travail GitHub télécharge l'extrait France d'OpenStreetMap chez Geofabrik (un fichier, mis à jour chaque jour), le
  filtre avec `osmium`, puis `scripts/lieux-osm.mjs` garde les lieux qui ont un nom : cafés, restaurants, restauration rapide, bars et pubs, glaciers,
  boulangeries et pâtisseries, marchés. (Le 18 décembre 2026, les serveurs publics d'Overpass, interrogés carré par
  carré, n'ont pas tenu deux soirs de suite : on ne s'en sert plus.)
- Il écrit `public/lieux/<i>_<j>.json` (une tuile de 0,05° : `{ v: 1, l: [[id, nom, type, lat, lon], …] }`) et
  `public/lieux/a-propos.json` (date, nombre de lieux).
- Il tourne dans GitHub : `.github/workflows/clikme-lieux-osm.yml` (à la main, puis le 1er de chaque mois). Il pousse une
  branche `lieux-osm-<date>` et ouvre une PR : rien n'arrive sur main sans la fusion du propriétaire.
- Les fonctions n'emportent pas ces fichiers (`next.config.ts`, `outputFileTracingExcludes`).
- Données © les contributeurs d'OpenStreetMap (ODbL) : l'écran le dit sous la liste.

## 3. Les lots (une PR à la fois, fusion seulement sur son accord)

| Lot | Contenu | État |
|-----|---------|------|
| BP1 | « 📍 Où es-tu ? » et « Tu y retournerais ? » en publiant une photo, la pastille du lieu sur la photo dans le fil, les lieux d'OpenStreetMap en tuiles | codé |
| BP2 | La fiche du lieu (les scènes des proches, puis 🌍), la pastille qui l'ouvre | codé sans 🌍 ni pastille (§ 8) |
| BP3 | L'ange et le démon qui résument (Gemini, refait à chaque nouvelle scène), le lieu vide, ⚑ Signaler | à faire (en attendant, ils citent les proches, § 8) |
| BP4 | L'onglet « 📍 Bons plans » de Figurines, « Me prévenir quand un proche vient ici » | onglet codé (§ 8), « Me prévenir » à faire |
| BP5 | « 📤 Partager ce bon plan » (vidéo verticale) et l'arrivée sur la fiche du lieu sans compte | maquette validée (écrans 7 et 8) |
| DV1 | 📸 Le Double Verdict : une photo, l'ange et le démon en font une scène, on tranche, on publie (§ 5) | codé |
| DV2 | « 🤔 Vous feriez quoi ? » : les proches tranchent à leur tour, puis l'auteur (§ 6) | fusionné (#606) |
| DV2b | « Vous feriez quoi ? » depuis WhatsApp, sans compte (écran 15, § 7) ; la vidéo de 8 s viendra avec BP5 | codé |
| DV3 | Les produits (Open Food Facts) | à faire |

## 4. Le lot BP1 dans le code

- `src/lib/direct/bons-plans.ts` : les types de lieux, l'avis, `lieuRecu` (un lieu écrit à la main a pour identifiant
  `x-<nom simplifié>`), les tuiles (`tuilesAutour` lit aussi la voisine quand le bord est à moins de 300 m),
  `lieuxProches` (300 m, six au plus, les plus près d'abord), les phrases.
- `src/app/collection/photo-commentee/ou-es-tu.tsx` : `OuEsTu` dans la feuille « Publier une photo » (pas pour une vidéo
  du jour ni sans photo) ; la position est demandée au toucher, une fois ; sans position, sans lieu connu tout près ou sans
  tuile, on écrit le nom. `PastilleLieu` : « 📍 nom » et l'avis, en haut à gauche de la photo dans le fil.
- `photo-commentee-serveur.ts` : `publier` garde `lieu` et `avis` dans la fiche (seulement avec une vraie photo ; un nom
  passe le filtre des mots) ; `filDesPhotos` les renvoie.
- `scripts/verifier-bons-plans.mjs` (dans la CI).
- Tant que la PR des lieux n'est pas fusionnée, la liste est vide : on écrit le nom à la main.

## 5. Le Double Verdict (lot DV1, validé le 17 décembre 2026)

La porte d'entrée des bons plans : « ＋ Créer › 📸 Le Double Verdict ». Une scène, pas une fiche : « la fiabilité ne doit
jamais tuer le spectacle » (maquette, écrans 9 et 12).

- Parcours (`src/app/collection/photo-commentee/double-verdict.tsx`) : la photo (prise ou choisie), « 📍 Où es-tu ? »
  (facultatif), « 😇😈 Qu'en pensent-ils ? », puis la scène deux bulles à la fois (« La suite › »), l'amie passée au même
  lieu qui entre dans la scène, les trois camps (😇 l'ange a raison, 😈 avec le démon, 🤤 les deux), « Publier ».
- Publié comme une photo « ange-demon » (dernière réplique de chacun), avec le lieu, l'avis et le camp ; la pastille du
  camp se lit sous la photo dans le fil.
- Serveur (`src/lib/direct/double-verdict-serveur.ts`, action `double-verdict` de `/api/direct/photo-commentee`) :
  Gemini (`ANGE_DEMON_MODEL`) lit la photo et ce que les proches ont publié au même lieu (3 au plus) ; 10 verdicts par
  jour et par personne (≈ 0,001 $ l'un) ; ange et démon prêts exigés.
- Règles (`src/lib/direct/double-verdict.ts`, `lireScene`) : six répliques, chacun son tour ; étiquettes 👀 je vois,
  ✓ je sais, 💭 j'en pense, — je ne sais pas ; « je sais » sans source redevient « j'en pense » ; un chiffre (note, prix,
  calories, « 3 sur 5 ») qui n'est dans aucune source refuse toute la scène ; jamais de note Google ; moins de 18 ans :
  ni alcool, ni tabac, ni dépense poussée.
- Vérification : `node scripts/verifier-double-verdict.mjs` (aussi dans la CI).

## 6. « Vous feriez quoi ? » (lot DV2, maquette validée le 18 décembre 2026, écrans 13, 14, 10 et 16)

- Après la scène du Double Verdict, au lieu de trancher : « 🤔 Vous feriez quoi ? ». La question est préremplie (modifiable),
  on coche ses proches (10 au plus), « 📨 Demander à … » publie la photo SANS camp, avec la question.
- Une seule notification par proche (`tag` question-<id>) ; elle ouvre la photo, prête à s'asseoir (`?place=<id>`).
- La question ne se voit que de l'auteur et des proches cochés. Les autres proches voient la photo comme une autre.
- Répondre (feuille « M'asseoir à côté ») : le camp d'abord (😇 / 😈 / 🤤), puis une des trois phrases toutes faites du camp
  ou la sienne ; jamais l'IA ; toujours en public ; une fois ; pendant 24 h et tant que l'auteur n'a pas tranché.
  L'auteur est prévenu (même `tag` : la notification d'avant est remplacée).
- Vu de l'auteur, sous la photo : les têtes rangées dans les trois camps (jamais de score), « Pas encore répondu : … », et les
  trois boutons pour trancher (action `trancher`, une fois). Ceux qui ont répondu sont prévenus ; la pastille dit
  « 😈 Tu es avec le démon comme Sami et Inès ».
- Coût : 0 € (pas d'IA, de petits fichiers dans le stockage).
- Code : `double-verdict.ts` (QUESTION_HEURES, PHRASES_TOUTES_FAITES, QuestionVue, comme), `photo-commentee-serveur.ts`
  (publier `demander` + `question`, commenter `choix`, `trancher`, `questionVue`), `double-verdict.tsx` (`ReponsesQuestion`,
  `ChoixDuCamp`), `fil-photos.tsx` (Carte, Asseoir). Vérification : `scripts/verifier-double-verdict.mjs`.

## 7. « Vous feriez quoi ? » depuis WhatsApp, sans compte (lot DV2b, maquette validée le 18 décembre 2026, écran 15)

- Chez l'auteur, sous sa question ouverte : « 💬 Demander aussi sur WhatsApp ». Le lien `/vous-feriez-quoi/<id>` (w + 11
  lettres ou chiffres) est fait une fois : redemandé, c'est le même. Seulement l'auteur, et seulement 18 ans et plus (rien
  d'un 15-17 ans ne sort de ClikMe).
- L'aperçu WhatsApp : la photo, « Lou hésite. Tu ferais quoi ? », sa question, les trois camps.
- La page, sans compte ni appli : la photo, les bulles de son ange et de son démon (ses deux dernières répliques), sa
  question, son prénom (facultatif) et les trois camps. Un toucher : « Merci ! 😈 Tu es avec le démon », puis « 📸 Crée ton
  Mini-moi ». Un seul toucher par téléphone (cookie `clikme_vote`, le même que le vote de l'ange et du démon), jamais
  changé ; fermé après 24 h ou dès que l'auteur a tranché (la page dit alors ce qu'il a tranché) ; 60 réponses au plus.
  Jamais de score.
- Chez l'auteur, les réponses venues de WhatsApp se rangent dans leur colonne : l'initiale du prénom, en vert. L'auteur est
  prévenu à chaque réponse (même `tag` que ses proches : la notification d'avant est remplacée).
- Coût : 0 € (pas d'IA).
- Code : `double-verdict.ts` (`ID_QUESTION_WA`, `PHRASES_WA`, `QuestionWaVue`, `QuestionVue.whatsapp`),
  `photo-commentee-serveur.ts` (`lienQuestionWa`, `questionWaVue`, `repondreWa` ; `question-wa/<id>.json` et
  `question-wa/<id>-reponses.json`), `api/direct/vous-feriez-quoi`, `app/vous-feriez-quoi/[id]` (page, `repondre.tsx`,
  `opengraph-image.tsx`), `double-verdict.tsx` (`DemanderSurWhatsApp`). Essais : `scripts/verifier-double-verdict.mjs`,
  `scripts/navigateur/vous-feriez-quoi.mjs`.


## 8. L'onglet « 📍 Bons plans » et la fiche du lieu (lots BP2 et BP4, 20 décembre 2026)

Le propriétaire, le 20 décembre : « l'onglet Bons plans n'apparaît pas à côté de Mes scènes ».

- Dans Figurines, un troisième onglet à côté de « Le fil » et « Mes scènes » : les lieux où mes proches et moi avons posé
  une photo depuis deux mois (`BONS_PLANS_JOURS`), le plus récent d'abord : trois vignettes, le nom, qui y est passé, le
  nombre de passages, les 👍 🤷 👎 (jamais une note). Sans lieu : « Publier une photo » et l'aide « 📍 Où es-tu ? ».
- Un toucher ouvre la fiche du lieu : l'Ange cite un proche qui y retournerait, le Démon cite celui qui n'y retournerait
  pas (sinon « bof »), toujours « Prénom : « sa phrase » ». Sans avis, ils le disent (« Personne ne s'en est plaint. Pour
  l'instant. »). Rien d'inventé, pas d'IA (0 €). Puis chaque passage : la photo, qui, quand, sa phrase, son avis.
- Seulement entre proches : pas de « 🌍 Tout le monde », pas de « Me prévenir », pas de partage du bon plan (BP5) pour
  l'instant.
- Code : `bons-plans.ts` (`LieuVu`, `PassageVu`, `ditLAnge`, `ditLeDemon`, `PHRASES_ONGLET_BONS_PLANS`),
  `photo-commentee-serveur.ts` (`mesBonsPlans`), `GET /api/direct/photo-commentee?bonsplans=1`,
  `photo-commentee/bons-plans-onglet.tsx` (`BonsPlans`, `FicheDuLieu`). Essai : `scripts/navigateur/partage-post.mjs`.
