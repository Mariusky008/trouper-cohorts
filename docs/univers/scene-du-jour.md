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

## 6. La mise en scène (10 décembre 2026)

Le 10 décembre au matin, sur son iPhone, le propriétaire juge l'écran livré « un formulaire » : tous les boutons ont la
même importance, le décor n'est qu'un pictogramme dans un coin, la figurine reste assise sans rien vivre, les étapes ne
se distinguent pas, et rien ne donne envie de découvrir. Sa règle : **« On ne choisit pas des options pour décorer sa
figurine. On choisit une situation dans laquelle sa figurine va vivre une scène. »**

La maquette animée, trois versions dans la matinée : https://claude.ai/artifact/UnzWfM4ahNrZtwm1YSgs5y. La v3 est
validée à 8 h 08 (« ok »).

**Le parcours, en quatre temps, une seule action principale par écran :**

1. **Ton humeur.** « Comment tu te sens aujourd'hui ? », huit grandes tuiles. Un toucher choisit l'humeur, l'univers de
   départ (`UNIVERS_DE_L_HUMEUR` : la joie au parc, le fou rire dans sa pièce, l'euphorie et la grimace en fête, l'amour
   sous les étoiles, « Oh non » et la colère au bureau, la tristesse sous la couette), la lumière et l'animation.
2. **Ta scène prend vie.** Un clap, la caméra entre, la scène en grand. **L'humeur transforme toute la scène** : sa
   couleur, ses particules (confettis, pétales, pluie, orage…), le mouvement de la figurine et celui de la caméra (la
   colère fait trembler l'image, l'amour s'approche lentement). **La figurine est dans le décor** : un liseré de lumière
   à la couleur de la scène, une ombre au sol, un halo quand elle flotte, une traînée qui suit ses mouvements, la
   poussière quand elle retombe. **« Touche : autre surprise »** : chaque univers a ses petites aventures (la pêche aux
   étoiles sur la lune, les pigeons qui l'adoptent, le fauteuil qui décolle…). **« Change d'univers »** : huit grandes
   vignettes qui défilent, chacune montre la scène qu'on va obtenir, et « 📷 Là où je suis » (le studio ＋ Créer). 🔈 :
   une musique par humeur, facultative. Un seul bouton plein : « C'est ma scène → ».
3. **Ta touche (si tu veux)**, dans une feuille : une phrase dans une bulle, une envie, un effet (paillettes, néon).
4. **Fais-la vivre.** « Qui veux-tu faire entrer dans ta scène ? » : tous mes amis (d'office), quelqu'un en particulier
   (une à cinq personnes), quelqu'un sans ClikMe (WhatsApp). « PARTAGER MA SCÈNE ». La confidentialité tient en une ligne
   dessous. **Rien ne part avant ce toucher** : la scène part toute habillée, d'un coup, avant que ses amis ne soient
   prévenus. La règle des 10 s tient : l'humeur, « C'est ma scène », « Partager ».

Après : sa scène tourne en grand dans l'onglet, avec « ✏️ Modifier ma scène » et « Changer d'humeur ». Le clip de 21 h
ne change pas. « Rejouer » disparaît : toucher la scène la rejoue.

**Le rendu, franchement.** Une image générée par scène est écartée (15 à 40 s, une facture chaque jour, et sa tête change
d'une image à l'autre). Les décors sont dessinés et animés par le téléphone (`app/collection/scene-plateau.ts`, SVG et
CSS) ; sa figurine est l'image qu'elle a déjà (assise dans son fauteuil, la tête de son humeur). Ensuite, six poses de
corps fabriquées une fois par personne (lot SM2) : debout, assise sans fauteuil, qui danse, une tasse à la main (déjà dans
l'essai des poses, `docs/univers/poses-figurine.md`), les bras levés et affalée sur les bras (nouvelles). Faites en fond
juste après la création de la figurine (environ 2 minutes, environ 0,20 $ la pose), refaites à chaque tenue du mois
(proposé : à la première scène du mois) ; d'ici là, ou si une pose rate, le fauteuil et la tête du jour. Le propriétaire :
« oui ça ira pour le moment ».

**Tranché le 10 décembre à 8 h 33** : oui à « 🌍 Tout le monde » (la scène publiée dans le fil des figurines, jamais chez
les 15-17 ans) ; les musiques viennent d'une **bibliothèque libre de droits** (pas de musique générée). Reste ouvert : sa
voix (5 s) dans « Ta touche ».

**Les poses dans la scène (SM2).** `poseDeScene(univers, surprise, humeur)` (`lib/direct/scene-du-jour.ts`) dit la pose :
affalée au bureau ou sous la couette les jours sombres, la danse à la fête et au parc les jours joyeux, les bras levés
pour le cerf-volant, l'avalanche de dossiers ou le canon à confettis, assise sur la lune, une tasse à la cuisine.
Les poses ont un visage calme : la colère et les humeurs sombres gardent le fauteuil et la vraie tête de son humeur
quand rien ne bouge ; dans sa pièce aussi, le fauteuil reste (il décolle avec lui). Fabrication : `POST
/api/direct/poses-scene`, une pose par passage, pendant que l'onglet Figurines est ouvert (« debout » d'abord) ; une pose
qui rate deux fois n'est plus redemandée (`rates.json`). **Retirées le 14 décembre 2026** (décidé par le propriétaire :
elles mêlaient la 2D aux figurines vivantes) : ni fabriquées ni montrées, la scène retombe sur les rushes de secours puis sur
le fauteuil ; `CLIKME_POSES_SCENE=1` les remet. Les amis et la page du lien
reçoivent seulement l'adresse de la pose de la scène.

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| SC1 | La scène naît de l'humeur (un toucher) et part chez les amis ; 5e onglet « 🎭 Figurines » avec ta scène et celles des amis ; entrer d'un geste ; la notification tout de suite ; « Seulement… » après coup. Essai : `scripts/navigateur/scene-du-jour.mjs` | fait le 9 décembre |
| SC2 | L'invitation WhatsApp sans compte : « ↗ Envoyer à quelqu'un sans ClikMe » sous sa scène, `clikme.fr/scene/<id>` (le lien du jour, `scenes-liens/<id>.json`), l'aperçu WhatsApp, entrer d'un geste avec la figurine de départ et un prénom facultatif (cookie `clikme_scene_invite`) ; pas de lien chez les 15-17 ans ; prévenu une seule fois par personne | fait le 9 décembre |
| SC3 | 21 h : sous sa scène, « 🌙 Ta journée est prête », « ▶ Voir mon clip » : 10 s à la verticale fabriqués dans le téléphone (`app/collection/clip-du-soir.ts` : canevas, musique Web Audio, fin « Ma journée sur ClikMe »), puis « 📤 Story ou WhatsApp » et « 📌 Garder ». Personne n'est entré : pas de clip, aucun message. L'heure se change sans déployer : `CLIKME_SCENE_HEURE` (les phrases disent « 21 h ») | fait le 9 décembre |
| SC4 | Sous les scènes : les vidéos ＋ Créer de ses amis (et les siennes) d'abord, puis celles des autres figurines de sa maison, en vignettes (lues une fois). Une vignette touchée ouvre la vidéo dans sa salle, l'onglet Figurines de Découvrir (qui reste là pour l'instant) | fait le 9 décembre |
| SC5a | « 🎨 Décor et envie (si tu veux) » sous sa scène : six décors dessinés en CSS (Ma pièce par défaut, Sous la couette, Au parc, Au bureau, En cuisine, Sous les étoiles) + 🎲 au hasard ; une envie parmi sept (Fais-moi rire, Motive-moi, De la douceur, Écoute-moi, On fête ça, On sort ?, Tranquille), montrée aux amis et sur la page du lien. `POST { action: "decor" | "envie" }`, rangés dans `<h>/scene/<jour>.json` | fait le 9 décembre |
| SC5b | Le studio ＋ Créer tel quel, ouvert pour une scène (`/collection/creer-video?scene=moi\|<clé>`, 15 s au plus) : « 🎥 Ou entre en vidéo » sous les gestes chez un ami, « 🎥 Là où je suis » sous sa scène. La vidéo est relue et contrôlée comme les autres, rangée dans `<h>/scene/<jour>/films`, jamais dans le fil ni sur la page du lien ; elle arrive avec 🎬, se regarde sous la scène, et reste si l'ami change de geste | fait le 9 décembre |

## 6. La mise en scène (10 décembre 2026)

Le 10 décembre au matin, sur son iPhone, le propriétaire juge l'écran livré « un formulaire » : tous les boutons ont la
même importance, le décor n'est qu'un pictogramme dans un coin, la figurine reste assise sans rien vivre, les étapes ne
se distinguent pas, et rien ne donne envie de découvrir. Sa règle : **« On ne choisit pas des options pour décorer sa
figurine. On choisit une situation dans laquelle sa figurine va vivre une scène. »**

La maquette animée, trois versions dans la matinée : https://claude.ai/artifact/UnzWfM4ahNrZtwm1YSgs5y. La v3 est
validée à 8 h 08 (« ok »).

**Le parcours, en quatre temps, une seule action principale par écran :**

1. **Ton humeur.** « Comment tu te sens aujourd'hui ? », huit grandes tuiles. Un toucher choisit l'humeur, l'univers de
   départ (`UNIVERS_DE_L_HUMEUR` : la joie au parc, le fou rire dans sa pièce, l'euphorie et la grimace en fête, l'amour
   sous les étoiles, « Oh non » et la colère au bureau, la tristesse sous la couette), la lumière et l'animation.
2. **Ta scène prend vie.** Un clap, la caméra entre, la scène en grand. **L'humeur transforme toute la scène** : sa
   couleur, ses particules (confettis, pétales, pluie, orage…), le mouvement de la figurine et celui de la caméra (la
   colère fait trembler l'image, l'amour s'approche lentement). **La figurine est dans le décor** : un liseré de lumière
   à la couleur de la scène, une ombre au sol, un halo quand elle flotte, une traînée qui suit ses mouvements, la
   poussière quand elle retombe. **« Touche : autre surprise »** : chaque univers a ses petites aventures (la pêche aux
   étoiles sur la lune, les pigeons qui l'adoptent, le fauteuil qui décolle…). **« Change d'univers »** : huit grandes
   vignettes qui défilent, chacune montre la scène qu'on va obtenir, et « 📷 Là où je suis » (le studio ＋ Créer). 🔈 :
   une musique par humeur, facultative. Un seul bouton plein : « C'est ma scène → ».
3. **Ta touche (si tu veux)**, dans une feuille : une phrase dans une bulle, une envie, un effet (paillettes, néon).
4. **Fais-la vivre.** « Qui veux-tu faire entrer dans ta scène ? » : tous mes amis (d'office), quelqu'un en particulier
   (une à cinq personnes), quelqu'un sans ClikMe (WhatsApp). « PARTAGER MA SCÈNE ». La confidentialité tient en une ligne
   dessous. **Rien ne part avant ce toucher** : la scène part toute habillée, d'un coup, avant que ses amis ne soient
   prévenus. La règle des 10 s tient : l'humeur, « C'est ma scène », « Partager ».

Après : sa scène tourne en grand dans l'onglet, avec « ✏️ Modifier ma scène » et « Changer d'humeur ». Le clip de 21 h
ne change pas. « Rejouer » disparaît : toucher la scène la rejoue.

**Le rendu, franchement.** Une image générée par scène est écartée (15 à 40 s, une facture chaque jour, et sa tête change
d'une image à l'autre). Les décors sont dessinés et animés par le téléphone (`app/collection/scene-plateau.ts`, SVG et
CSS) ; sa figurine est l'image qu'elle a déjà (assise dans son fauteuil, la tête de son humeur). Ensuite, six poses de
corps fabriquées une fois par personne (lot SM2) : debout, assise sans fauteuil, qui danse, une tasse à la main (déjà dans
l'essai des poses, `docs/univers/poses-figurine.md`), les bras levés et affalée sur les bras (nouvelles). Faites en fond
juste après la création de la figurine (environ 2 minutes, environ 0,20 $ la pose), refaites à chaque tenue du mois
(proposé : à la première scène du mois) ; d'ici là, ou si une pose rate, le fauteuil et la tête du jour. Le propriétaire :
« oui ça ira pour le moment ».

**Encore ouvert** : « 🌍 Tout le monde » dans le partage (la scène publiée dans le fil des figurines, jamais chez les 15-17
ans) n'est pas codé tant qu'il n'a pas dit oui ; les vraies musiques (huit morceaux, un par humeur : ElevenLabs Music ou une
bibliothèque libre de droits) ; sa voix (5 s) dans « Ta touche ».

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| SM1 | Le parcours en quatre temps (`FaireMaScene`), le plateau (huit univers en trois plans, la direction artistique de chaque humeur, les surprises, la figurine éclairée par sa scène), les grandes vignettes, « Ta touche » (phrase, envie, effet), « Partager ma scène » (`POST /api/direct/rituel { action: "humeur", scene }` ou `POST /api/direct/scene { action: "habiller", habits }`), la musique du téléphone. La feuille du matin ouvre sa scène à l'étape 2 au lieu de l'envoyer. Les amis et la page du lien voient la même scène (même surprise, même phrase, même effet) | fusionné (#495, 10 décembre) |
| SM2 | Les six poses de scène, fabriquées en fond après la création de la figurine ; chaque univers et chaque surprise prend la pose qui va (affalée au bureau pour « Oh non », debout sur la vague…) | fusionné (#496, 10 décembre) |
| SM3 | « 📷 Là où je suis » : une feuille « 📸 Une photo » (la caméra de derrière ; la photo réduite par le téléphone, ré-encodée par le serveur sans ses données d'origine, devient le décor et la figurine se pose devant, debout si la pose est faite) ou « 🎥 15 s en vidéo » (le studio, comme avant). « 🎙 Ta voix » dans « Ta touche » : on maintient pour parler, 5 s au plus, sa vraie voix (jamais de synthèse), jouée d'un toucher sous la scène. Les deux sont déposées avant « Partager » sous un nom tiré au sort (`POST /api/direct/scene { action: "ici" | "voix" }`) et n'entrent dans sa scène qu'avec `habits.ici` / `habits.voix`. Les inconnus (« 🌍 Tout le monde ») ne voient ni la photo ni n'entendent la voix | en cours (10 décembre) |
| SM4 | « 🌍 Tout le monde » dans le partage : fait avec le fil des figurines (FA3, #499). Les vraies musiques : huit morceaux CC0 d'OpenGameArt, un par humeur (`public/collection/musiques/<humeur>.mp3`, sources dans `SOURCES.md` à côté), sous la scène (`musique-scene.ts`, la boucle du téléphone si le fichier ne passe pas) et dans le clip de 21 h | fusionné (#502, 10 décembre) |

## 7. Le fil des figurines (10 décembre 2026)

Le 10 décembre à 9 h 18, le propriétaire : l'onglet « ne fait pas du tout fil d'actualité » ; il veut y voir ses
publications et celles des autres, avec les interactions dessus. Maquette : https://claude.ai/artifact/87ZAbmMLNGGZiYhWNF29Rf,
validée à 9 h 31 (« Parfait »), avec dix publications d'inconnus par jour.

- **Une seule colonne de publications** : les scènes du jour et les vidéos ＋ Créer, les siennes et celles des autres.
- **En haut, des ronds** : sa scène, celles de ses amis avec l'emoji de leur humeur (rose : sa figurine n'y est pas
  encore ; un toucher y descend), et « ＋ Créer » (plus de grande barre rose).
- **L'ordre** : les scènes de ses amis où sa figurine n'est pas encore, puis la sienne, puis celles où elle est déjà,
  puis les vidéos de ceux qu'il connaît, puis « 🌍 D'autres figurines » (dix au plus).
- **Sous chaque scène** : qui est dedans (leurs têtes, leurs gestes), et les huit gestes tout de suite (plus de bouton
  « Entrer » à toucher d'abord). Sur la sienne, « 🔔 Inès et Sam sont dans ta scène » en tête. Rien de triste quand
  personne n'est venu.
- **Sous chaque vidéo** : 😂 Réagir, 💬 Un mot (sa salle), 🎥 Répondre en vidéo, et ses réponses à la suite.

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| FA1 | Les ronds, l’ordre, les publications (scènes et vidéos), les gestes sous les scènes, « 🌍 D’autres figurines » (dix) | fusionné (#497, 10 décembre) |
| FA2 | Les mots sous les scènes (`POST /api/direct/scene { action: "mot", cle?, texte }`, un fichier par auteur `<h>/scene/<jour>/mots/<id>.json`, ses cinq derniers mots ; jamais sur la page du lien ; l’ami prévenu) : les deux derniers visibles, « Voir les N mots », une ligne pour écrire ; « 🎥 Répondre en vidéo » = ＋ Créer pour sa scène | fusionné (#498, 10 décembre) |
| FA3 | « 🌍 Tout le monde » dans le partage (seulement avec tous ses amis, seulement entre majeurs ; `public` dans la fiche, index `scenes-publiques/<jour>/<h>.json`) : les scènes d'inconnus majeurs dans « D'autres figurines » (dix au plus, avant les vidéos), on y écrit un mot, on n'y entre pas d'un geste | fusionné (#499, 10 décembre) |

## 8. Les figurines vivantes dans la scène et les passages (11 décembre 2026)

Retour iPhone du propriétaire, le 11 décembre 2026 : « c'est ça la scène ? je croyais que c'étaient les rushes qu'on a
créés » ; « quand je rentre dans la scène c'est super moche, il n'y a pas un rush qui vient épouser la scène ? » ; « si
c'est juste la figurine qui rentre pour rien dire, c'est un peu mort ». Décidé avec lui le 11 décembre (« je ferai l'essai
quand tu auras tout codé ») :

- **Les rushes sont tournés sur fond vert** et le téléphone les détoure, image par image (`lib/direct/detourage-vert.ts`,
  rien sur le serveur). Essai validé : https://claude.ai/artifact/GyhYNFqmfBwSQ9B8Y8YxVh. Les rushes verts *remplacent*
  ceux du salon (on les pose sur un salon pour l'épisode et les réactions) : le coût à l'inscription ne change pas
  (≈ 2 $ par personne, une fois). Le bonjour reste tourné dans le salon. Un rush vert porte `fond.json`.
- **Sa figurine vivante joue dans sa scène**, dans l'univers choisi, à la place de l'image 2D (la pose reste quand ses
  rushes ne sont pas tournés).
- **Les passages** (maquette https://claude.ai/artifact/3iVBYpcZAJj7ubr9WPaecY) : un ami qui entre choisit une action
  (👉 l'accuser, 😏 faire le malin, 😱 hurler, 💬 lui parler) et ce que dit sa figurine (une bulle, et sa vraie voix 3 s
  s'il veut) ; sa figurine joue son rush dans le décor, la figurine de la scène répond avec le rush qui va avec (choqué, rit,
  se cache, parle debout). À l'ouverture, les trois derniers passages se jouent à la suite ; les autres attendent en
  public (une tête par passage, au bord) : un toucher rejoue le passage. Le propriétaire de la scène peut répondre à un
  passage (sa phrase, sa figurine). Le clip de 21 h monte tous les passages, 1 à 2 s chacun.
- **La même chose dans les vidéos ＋ Créer** : à la seconde choisie, la figurine de l'ami arrive par le bord, fait son
  action 3 s et dit sa phrase (le son de la vidéo baisse) ; le public sous la vidéo ; l'auteur répond à la fin avec son
  rush.

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| P1 | La fabrique tourne les douze rushes sur fond vert, debout sauf « se lève et part » (bases `base-vert-assise.png`, `base-vert-debout.png`, le salon `base-assise.png` pour le bonjour) ; `RushEnBoucle` détoure un rush vert (sur un salon chaud par défaut) ; le clip de 21 h aussi | livré (#515) |
| P2 | Sa figurine vivante dans sa scène : le rush vert de son humeur (`RUSHES_DE_L_HUMEUR`, `SceneVue.vivant`, `mesVivants` pour la faire) entre le décor et le premier plan (`plateauCalques`) ; la pose reste sans rush vert et sur « Là où je suis » | livré (#516) |
| P3 | Les passages : 4 actions (`ACTIONS_PASSAGE` : accuser, faire le malin, hurler, parler), le mot dit en bulle et sa vraie voix (5 s, `TaVoix`), la réaction du propriétaire (son rush), les 3 derniers joués à l'ouverture (muets), le public de têtes (toucher = rejouer avec la voix), « ↩ Répondre » (`<h>/scene/<jour>/reponses/<ami>.json`) | livré (#517) |
| P4 | Le clip de 21 h avec tous les passages (les 8 derniers, `passagesDuClip`) : chacun en écran partagé, l'ami fait son action et dit son mot (bulle + sa vraie voix, la musique baisse), elle répond avec son rush ; le clip dure 10 à 20 s (`dureeDuClip`) | livré (#518) |
| P5 | Les passages dans les vidéos ＋ Créer (`VideoAvecPassages`, `/api/direct/passages-video`, rangés `<h>/videos-passages/<id>/<ami>.json`) : un ami des deux côtés choisit la seconde, l'action, sa phrase, sa vraie voix ; sa figurine vivante apparaît 3 s sur la vidéo (la vidéo se tait pendant sa voix) ; public de têtes (toucher = saute à son passage) ; l'auteur répond, sa figurine le dit à la fin | livré (#519) |
| P6 | ＋ Créer avec sa figurine vivante (maquette validée https://claude.ai/artifact/EMaNmnbLTJwE88HtguJvWF) : 🎥 la caméra pose ses rushes verts détourés dans ce qu'il filme (plans au toucher, glisser/pincer, ⇆, bulle ; quand il parle, plan « qui parle » puis retour, décidé) ; 🎬 « Avec mes rushes » (`/collection/creer-rushes`) : décor de l'univers, 6 plans au plus de 3 s, une bulle par plan, sa voix en une prise (la musique baisse), sans voix = bulles + musique ; `plans-vivants.ts` | en cours |

## 9. « 😐 Normal » à la place d'« Euphorie » (12 décembre 2026)

marius : « il manque peut-être Normal » ; choisi sur carte : Euphorie devient Normal (Fou rire reste). « normal » n'est
pas un visage à fabriquer : c'est son visage NEUTRE (`Humeur = Sentiment | "normal"`, `visageDeLHumeur` dans
`rituel.ts`), donc jamais une génération payante. Tuile « Une journée tranquille », univers de départ « En cuisine »
(pose avec sa tasse), rushes `marche` puis `debout`, musique CC0 « Apple Cider » (`musiques/normal.mp3`), dix phrases de
sa figurine. Les scènes et humeurs d'avant gardent « euphorie » (toujours lue, plus proposée).

## 10. Les décors photo (12 décembre 2026)

marius, le 12 décembre au matin : les univers dessinés « font vraiment enfantins », puis, sur un premier essai en photo,
« ça fait trop pour plus de 40 ans ». Après quatre pistes, il choisit la direction **« Lifestyle cinématique »** : des
lieux vécus et réels, une lumière de cinéma, jamais de couleurs bonbon, d'objets géants ou de néon systématique ; la
figurine reste un peu stylisée, le décor est réaliste. Trois niveaux : le style principal (le quotidien), « Flash &
spontanéité » (soirées, vacances) et « Univers imaginaires » (l'insolite). Pages de travail : les six scènes
https://claude.ai/artifact/4di9qTBGqg5N5rJ4a6gT7P, les seize décors https://claude.ai/artifact/Q76XP6CaNRZ7RCQNo2BESX.

Décidé avec lui (cartes du 12 décembre) :

- **Seize décors**, chacun en **version vide** commune à tous (`public/collection/decors/<clé>.webp`, 9:16, faits une
  fois, ≈ 1,10 $) : coloc, chambre, bureau, café, cuisine, fac, train, salle de sport ; soirée, plage, rooftop,
  pique-nique au parc ; lune, espace, Tokyo la nuit, le salon dans le désert. « 📷 Là où je suis » reste. Les univers
  dessinés ne sont plus proposés ; une ancienne scène prend le décor photo du sien (`decorPhotoDe`). Les petites
  « surprises » dessinées ne suivent pas.
- **Les places** : chaque décor a ses places libres, repérées une fois sur sa version vide (`DECORS_PHOTO[].places`) :
  la première pour la figurine de la scène, les suivantes pour les amis qui entrent.
- **Ta scène en photo** (choisi : « Ta scène photo, amis posés dessus ») : la première fois qu'on choisit un décor, sa
  figurine y est ajoutée en photo, avec une action, en retouchant la version vide (le décor ne bouge pas, les places
  restent justes) ; l'image est gardée. 0,07 $ par décor et par personne, une seule fois (1,10 $ au plus).
- **Les amis** entrent avec leur rush (ou leur image) à une place libre, avec une ombre au sol : rien n'est généré.
- **« Avec mes rushes »** choisit parmi les mêmes décors, en version vide ; la bulle est une vraie bulle de BD (#529).
- Maquette validée (« parfait ») : https://claude.ai/artifact/8AyPhDS53bhwsvnmrWCuBH.

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| DP1 | Les seize décors photo dans la scène : catalogue `DECORS_PHOTO` (places, style), le décor de départ de chaque humeur, la scène en 9:16 sur la version vide, sa figurine (rush vert, sinon sa pose) à sa place, les amis et les passages aux places libres, la lumière de l'humeur ; « Change d'univers » en seize vignettes photo | livré (#530) |
| DP2 | Sa scène en photo : faite au premier choix d'un décor (retouche de la version vide avec sa figurine et une action), rangée `<h>/decors/<clé>.webp`, montrée au repos ; pendant un passage, la version vide avec les figurines vivantes. Déclenchée quand un décor reste choisi 1,5 s dans le studio (`photo-decor`, faite après la réponse) ; deux ratés au plus par décor, six nouvelles photos par jour au plus (`scenes-photo-serveur.ts`) | livré (#531) |
| DP3 | (14 décembre 2026, retour iPhone du propriétaire : « je ne suis pas du tout intégré à la scène » ; il choisit « la photo faite dès le choix du décor ») L'aperçu de « Ta scène prend vie » suit sa photo : `GET ?photo=<décor>` (`etatPhotoDecor`) toutes les 4 s, deux minutes au plus ; elle remplace la figurine posée dès qu'elle est faite. Pendant ce temps « ✨ Ta figurine s'installe dans le décor… » ; ratée deux fois ou six par jour : une phrase le dit | livré (#552) |
| DP4 | (15 décembre 2026, le propriétaire : « dans Ta scène du jour ma figurine se met devant la scène au lieu d'être intégrée comme convenu ») La photo ne partait que du studio : une scène posée par l'humeur du matin ne l'avait jamais. Désormais `GET /api/direct/scene` la lance en fond pour sa scène du jour (`photoAFaire`), et sa carte « Ta scène du jour » la suit (`usePhotoDeMaScene`, toutes les 5 s, deux minutes au plus, « ✨ Ta figurine s'installe… » sur la scène). Sans figurine assise du nouveau style, la photo part de sa figurine de « Ma collection » (`neutre`, le corps entier inventé). Un moteur qui refuse passe la main (`gemini-3.1-flash-image` puis `gemini-2.5-flash-image`, 90 s chacun, la route vit 120 s). Les ratés repartent de zéro chaque jour ; la dernière raison est gardée dans `<h>/decors/etat.json` (`erreur`) | ce lot |
| DP3 | « Avec mes rushes » sur les décors photo vides : seize vignettes, le décor cadré sur sa première place (la figurine du plan à sa taille), un léger flou ; la bulle BD (#529) | livré (ce lot) |

## 11. Le fil Figurines réparé (12 décembre 2026)

Retour iPhone du propriétaire, le 12 décembre à 17 h 38 : « c'est tout rose parfois », « les figurines sont toutes petites
et pas du tout intégrées à la scène », « parfois en 2D et parfois en 3D », « on est noyé dans un charabia de textes ».

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| FR1 | La couleur de l'humeur sur le décor photo seulement (jamais sur la figurine), en lumière douce et à 12 % au plus (elle était à 42 % pour Amour, 50 % pour Tristesse) ; les figurines agrandies de 1,45 dans les décors photo (`ECHELLE_PHOTO`, les pieds restent sur la place) ; une ombre au sol sous la figurine vivante et plus de liseré clair ; sans les rushes verts de son humeur, la scène prend un autre de ses rushes verts debout (`RUSHES_DE_SECOURS`) avant la pose en image | ce lot |
| FR2 | Les cartes épurées (une ligne d'en-tête, la scène, les têtes posées dedans, une barre d'icônes, le dernier mot), le reste derrière un interrupteur | maquette à valider |

