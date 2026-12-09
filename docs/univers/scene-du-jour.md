# 🎭 La scène du jour

## 1. D'où ça vient

Le 9 décembre 2026, le propriétaire trouve l'humeur du jour sous-exploitée. Il propose une spec, « Ton quotidien prend vie » :
des scènes animées de figurines, des relations, « Viens dans mon mood », un film de 90 scènes. Elle a été analysée puis
resserrée, avec lui, toute la matinée :

- l'analyse : https://claude.ai/artifact/KQPgsLksumLmsrdya7Y9MC ;
- la maquette animée (v6) et le prototype soigné d'une scène et du clip : https://claude.ai/artifact/V5drYvgkLxEdAkgjG13FbG.

Le 9 décembre 2026, vers 13 h 30, il donne son feu vert : « ok on code, c'est bon, on tente comme ça pour voir ».

L'idée, en une phrase : **ton humeur du matin devient une scène de ta figurine, envoyée à tes amis ; tes amis y entrent
dans la journée ; à 21 h, la scène se ferme en un clip de ta journée.**

## 2. Les règles de l'habitude (décidées le 9 décembre 2026)

1. **Faire sa scène prend moins de 10 s.** Un toucher sur l'humeur, et elle part chez tous tes amis. Le reste est
   facultatif et se fait après coup : le décor, la photo, 🎲, les envies, « seulement… ».
2. **Entrer dans la scène d'un ami prend moins de 15 s.** Un geste, en un toucher. Le studio ＋ Créer est un bonus.
3. **Si personne n'est entré, il n'y a pas de clip à 21 h.** Pas de notification, aucun message triste, et la scène est
   gardée.
4. **Il faut au moins 3 amis actifs.** L'invitation WhatsApp sans compte est donc soignée en premier.

**Le test** : deux semaines avec 5 à 10 potes. La question qui décide : refont-ils une scène le 3e jour, sans rappel ?

## 3. Ce qui est décidé

- **Le rituel.** Le matin, ta scène s'ouvre. Dans la journée, tes amis y entrent. À 21 h, elle se ferme en clip.
- **Tout de suite.** Chaque ami qui entre se voit aussitôt : une notification, et la scène rejouée avec lui. Seul le clip
  attend 21 h. Personne ne le déclenche soi-même, c'est la surprise.
- **L'annonce.** Sous sa scène : « 🎬 Ce soir à 21 h, ta journée devient un clip ». Chez les amis : « 🎬 Entre dans sa
  scène avant 21 h pour être dans son clip ».
- **Qui la voit.** Par défaut, tous tes amis, c'est-à-dire les proches qui se sont ajoutés tous les deux. Après coup :
  « Seulement… », d'une à cinq personnes. Chez elles, la carte porte « 🔒 Rien que pour toi » (neutre : ni « seul » ni « seule »). Chez les 15-17 ans, c'est
  toujours entre proches.
- **Le 5e onglet, « 🎭 Figurines »** (Découvrir · Figurines · Mes bandes · Messages · Ma maison). Il montre d'abord ta
  scène et celles de tes amis, puis les vidéos ＋ Créer des gens que tu connais, puis celles des autres figurines de ta
  maison.
- **Entrer.** En un toucher, avec un geste du salon du duo. Ou, en bonus, avec le studio de ＋ Créer tel quel (Parler,
  Pancarte, Gags) : ce qu'on filme reste dans la scène et ne part pas dans le fil.
- **Une scène à plusieurs reste privée.** La partager plus loin demande le oui de chacun.
- **Le clip de 21 h** : 10 s à la verticale, fabriqué dans le téléphone (canvas et MediaRecorder, comme la vidéo des grands
  moments), avec une musique faite par le téléphone et la fin « Ma journée sur ClikMe ». Il part en story ou sur WhatsApp.
- **Sans ClikMe.** Le lien WhatsApp joue la scène sans compte. On y entre d'un geste avec une figurine de départ ; le
  selfie n'est jamais obligatoire. La figurine de départ est dessinée (`public/collection/figurine-de-depart.svg`) : ni le visage de
  quelqu'un, ni un genre.
- **Recommandations retenues, modifiables plus tard.** Le clip est à 21 h. La figurine de départ est une figurine ClikMe
  neutre.
- **Retirés par le propriétaire.** « Ta figurine ose pour toi » et « Tu l'as fait ? » sont jugés trop complexes : ne pas les
  reproposer. « 🎬 Faire mon clip maintenant » casse la surprise.
- **Plus tard.** La série du duo (un épisode toutes les 10 scènes) et les relations confirmées par les deux.

## 4. Comment c'est fait

- **Le calcul serveur reste bas.** Une scène est une recette de quelques lignes en JSON, et le téléphone la joue (2D, CSS).
  Le passage de 21 h se calcule à la lecture : il n'y a pas de cron. Le clip se fabrique dans le téléphone.
- **Le seau** (privé, `figurines-clients`) :
  - `<habitant>/scene/<jour>.json` = `{ jour, humeur, pour, le }` : sa scène du jour. `pour` vaut `"amis"`, ou la liste
    des identifiants choisis avec « Seulement… ».
  - `<habitant>/scene/<jour>/entrees/<ami>.json` = `{ geste, le }` : un ami est entré. Il y a un fichier par ami, donc
    deux amis qui entrent en même temps ne s'écrasent pas, et un ami qui rentre remplace son geste.
- **La scène naît avec l'humeur.** `POST /api/direct/rituel { action: "humeur" }` la pose, et elle part chez les amis
  (une notification par ami et par jour, `notif/scene-amis/…`).
- **La route** : `/api/direct/scene` (`lib/direct/scene-du-jour-serveur.ts`). La règle se trouve dans
  `lib/direct/scene-du-jour.ts`, et elle est vérifiée par `scripts/verifier-scene-du-jour.mjs`.

## 5. Les lots

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| SC1 | La scène naît de l'humeur (un toucher) et part chez les amis ; 5e onglet « 🎭 Figurines » avec ta scène et celles des amis ; entrer d'un geste ; la notification tout de suite ; « Seulement… » après coup. Essai : `scripts/navigateur/scene-du-jour.mjs` | fait le 9 décembre |
| SC2 | L'invitation WhatsApp sans compte : « ↗ Envoyer à quelqu'un sans ClikMe » sous sa scène, `clikme.fr/scene/<id>` (le lien du jour, `scenes-liens/<id>.json`), l'aperçu WhatsApp, entrer d'un geste avec la figurine de départ et un prénom facultatif (cookie `clikme_scene_invite`) ; pas de lien chez les 15-17 ans ; prévenu une seule fois par personne | fait le 9 décembre |
| SC3 | 21 h : sous sa scène, « 🌙 Ta journée est prête », « ▶ Voir mon clip » : 10 s à la verticale fabriqués dans le téléphone (`app/collection/clip-du-soir.ts` : canevas, musique Web Audio, fin « Ma journée sur ClikMe »), puis « 📤 Story ou WhatsApp » et « 📌 Garder ». Personne n'est entré : pas de clip, aucun message. L'heure se change sans déployer : `CLIKME_SCENE_HEURE` (les phrases disent « 21 h ») | fait le 9 décembre |
| SC4 | Sous les scènes : les vidéos ＋ Créer de ses amis (et les siennes) d'abord, puis celles des autres figurines de sa maison, en vignettes (lues une fois). Une vignette touchée ouvre la vidéo dans sa salle, l'onglet Figurines de Découvrir (qui reste là pour l'instant) | fait le 9 décembre |
| SC5a | « 🎨 Décor et envie (si tu veux) » sous sa scène : six décors dessinés en CSS (Ma pièce par défaut, Sous la couette, Au parc, Au bureau, En cuisine, Sous les étoiles) + 🎲 au hasard ; une envie parmi sept (Fais-moi rire, Motive-moi, De la douceur, Écoute-moi, On fête ça, On sort ?, Tranquille), montrée aux amis et sur la page du lien. `POST { action: "decor" | "envie" }`, rangés dans `<h>/scene/<jour>.json` | fait le 9 décembre |
| SC5b | Le studio ＋ Créer tel quel, ouvert pour une scène (`/collection/creer-video?scene=moi\|<clé>`, 15 s au plus) : « 🎥 Ou entre en vidéo » sous les gestes chez un ami, « 🎥 Là où je suis » sous sa scène. La vidéo est relue et contrôlée comme les autres, rangée dans `<h>/scene/<jour>/films`, jamais dans le fil ni sur la page du lien ; elle arrive avec 🎬, se regarde sous la scène, et reste si l'ami change de geste | fait le 9 décembre |
