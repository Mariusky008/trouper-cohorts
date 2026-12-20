# 🎬 La mini-série de ta bande

## 1. D'où ça vient

Le 10 décembre 2026, le propriétaire trouve que les humeurs deviennent banales. Il veut « inventer une histoire, même
fausse, une excuse pour se voir avec les autres au travers d'un récit », à la manière des micro-séries IA (vidéo
verticale, cliffhangers). La journée d'essais, avec lui :

- maquettes v1 et v2 dessinées (figurines SVG) : jugées « peu modernes » face aux micro-séries, et trop pareilles pour tous ;
- un vrai final en vidéo IA avec les vraies figurines (grosse tête, petit corps, dans un fauteuil) : « les figurines en
  action sont top », mais 2 à 3 € par bande et par semaine, « 100 fois trop cher » ;
- d'où l'idée retenue : **une bibliothèque de rushes muets par figurine, tournés une seule fois, puis des épisodes montés
  sur le téléphone, sans rien générer, avec les vraies voix de la bande.**

Maquette validée (v3.1, 10 décembre 2026, 13 h 16 : « ok ça marche pour moi ») :
https://claude.ai/artifact/FQ5Cp136CmVnhWh6XtQyxH. Les essais vidéo (rushes, épisodes muets, dialogue en champ /
contre-champ) sont dans les fichiers du projet, dossier `mini-serie/`.

## 2. Ce qui est décidé

1. **La figurine prend vie à l'inscription** : une vidéo de bonjour de 4 s en 720p, en boucle sans couture
   (`<FIRST_FRAME>@Image1 <LAST_FRAME>@Image1`). Elle sert sur le profil, la fiche, Ma maison.
2. **Le bonjour se dit avec sa propre voix.** La phrase est écrite en grand dans un cadre « À dire avec ta voix », avec le
   ton et la durée ; 3 phrases au choix (« Salut ! Bienvenue chez moi. », « Hey ! Entre, fais comme chez toi. »,
   « Coucou, c'est moi ! Installe-toi. ») ou la sienne. Les mots s'allument pendant l'enregistrement ; on peut réécouter
   et refaire. Ensuite la phrase passe en sous-titre sous la vidéo. Pas de bulle de BD.
3. **12 rushes muets de 3 s en 360p par figurine**, tournés une fois :
   - de face : hurler, rire, choqué, pleurer de rire, se cacher, faire le malin ;
   - orientés : parler tourné de ¾ vers la gauche, de ¾ vers la droite (accuser du doigt), se lever et partir de dos ;
   - debout (à partir d'une image de base debout, faite une fois) : marcher vers la caméra et s'arrêter, parler debout de
     ¾, partir de dos.
   - **depuis le 13 décembre 2026, six rushes « du lieu » en plus**, offerts à tous (trottiner devant, reculer, s'asseoir
     sur un cube vert, parler assis, parler et rire vus d'en haut) : voir `docs/univers/ma-video-scene.md`.
4. **Les têtes de réaction et les 6 poses restent faites en image**, comme aujourd'hui. Essai du 10 décembre : une tête
   tirée d'un rush 360p (≈ 150 px) est floue à la taille des salons ; en 720p elle irait, mais coûterait plus cher que
   les têtes actuelles.
5. **Les répliques sont dites avec la vraie voix de chacun**, enregistrée dans l'appli (la réplique du jour, 3 s, même
   cadre « À dire avec ta voix », avec la scène et le ton). Elles sont posées en doublage sur les rushes muets. **Pas de
   clonage de voix, pas de voix de synthèse.** Une réplique non enregistrée passe en sous-titre seul.
6. **Le montage se fait sur le téléphone** : les plans de chacun coupés au rythme des répliques, en champ / contre-champ
   (l'un tourné vers la droite, l'autre vers la gauche), et en écran partagé (deux rushes côte à côte, au besoin l'un en
   miroir, une barre rose au milieu). Aucune vidéo n'est générée chaque semaine.
7. **La saison est tirée de la vraie semaine de la bande** (« Qui a raison ? », scènes du jour…), pour que deux bandes
   n'aient jamais la même histoire. L'IA n'écrit que du texte : la saison le lundi, les répliques du jour.
8. **La voix off de Pablito** : une bibliothèque de phrases passe-partout (« Vingt minutes plus tôt », « Et puis… »,
   « À suivre… ») enregistrées une fois par le propriétaire (voix ElevenLabs de Pablito, exception du 4 décembre 2026).

## 3. Les coûts (mesurés le 10 décembre 2026)

| Par personne, une seule fois | Coût |
| --- | --- |
| La figurine | ≈ 0,12 $ (estimé) |
| 9 têtes de réaction + 6 poses | ≈ 0,60 à 0,95 $ (estimé) |
| L'image de base debout | ≈ 0,09 $ (≈ 1 450 jetons d'image à 60 $ le million) |
| Le bonjour, 4 s en 720p | 0,29 $ (mesuré) |
| 12 rushes, 3 s en 360p | 0,92 $ (mesuré, ≈ 0,076 $ le rush) |
| **Total** | **≈ 2 à 2,35 $** |

Étalé : 4 rushes à l'inscription, les 8 autres au 7e jour pour ceux qui restent (≈ 0,61 $). Chaque semaine : 0 $ de
vidéo, quelques centimes de texte.

Moteurs : vidéo `gemini-omni-1.2-flash` par l'API Interactions (Veo est fermé dans l'API Gemini), voir
`src/lib/direct/pieces-vivantes-serveur.ts` (`commanderUneVideoGoogle`, `suivreChezGoogle`, aujourd'hui en 720p) ;
image `gemini-3.1-flash-image`. Prix de la vidéo : 12 $ le million de jetons de sortie (3 s en 360p = 5 793 jetons ;
4 s en 720p = 23 168 jetons). La clé `GEMINI_VIDEO_API_KEY` est celle de la production : ses crédits prépayés se sont
épuisés deux fois pendant les essais (erreur 402) ; à surveiller.

Attention au calcul sur Vercel (offre gratuite, `vercel-compte-bloque`) : pas de tâche planifiée qui relit Google en
boucle ; la vidéo est suivie quand le téléphone revient la demander.

## 4. Les questions encore ouvertes (mes réponses par défaut)

- **Qui joue** : la bande seulement ; s'il manque des rôles, les potes IA de la bande les tiennent. *(par défaut)*
- **Une réplique oubliée** : sous-titre seul, l'épisode sort quand même. *(par défaut)*
- **L'heure de l'épisode** : dimanche 20 h, heure de Paris, calculée à la lecture. *(par défaut)*
- **Les 15-17 ans** : répliques choisies parmi celles proposées, pas de texte libre. *(par défaut)*

## 5. Les lots

| Lot | Contenu |
| --- | --- |
| MS1 | La fabrique des rushes : image de base debout, 12 consignes, commande Omni en 360p (et 720p pour le bonjour), suivi à la lecture, rangement `<h>/serie/rushes/<n>.mp4`, page d'admin pour les voir. |
| MS2 | Le bonjour vivant : la boucle sur le profil, le cadre « À dire avec ta voix », karaoké, réécouter / refaire, sous-titre. Livré (10/12) dans « Mon double du jour », onglet Bonjour : la vidéo `<h>/serie/bonjour/video.mp4` (muette, en boucle, `double.vivant`) prend la scène, l'image reste en secours ; trois phrases ou la sienne (60 signes), gardée dans `bonjour.json` (`phrase`) et écrite en sous-titre quand on l'écoute. Ce que les autres voient (fiche, salons) vient avec FJ1. |
| MS3 | Lundi, la saison : l'intrigue tirée de la semaine de la bande, le casting, les répliques de la semaine (texte IA). **Abandonné le 20 décembre 2026 (décision du propriétaire).** |
| MS4 | La réplique du jour : enregistrement 3 s avec le cadre, qui l'a déjà fait dans la bande. **Abandonné le 20 décembre 2026 (décision du propriétaire).** |
| MS5 | Dimanche, l'épisode : le lecteur qui enchaîne rushes, voix, sous-titres, champ / contre-champ, écran partagé ; partager. **Abandonné le 20 décembre 2026 (décision du propriétaire).** |
| MS6 | La voix off de Pablito : la bibliothèque de phrases (fichiers fournis par le propriétaire). **Abandonné le 20 décembre 2026 (décision du propriétaire).** |

Règle des premiers pas (`premiers-pas.md`) : le bonjour vivant dès l'inscription ; la mini-série s'ouvre avec une bande
d'au moins 3 personnes.

## 6. Les rushes ailleurs que dans l'épisode (décidé le 10 décembre 2026)

Le propriétaire trouve l'épisode seul « un peu banal ». Les rushes servent donc tous les jours, en petits morceaux.

Retenus (13 h 28) :

- **Les réactions vivantes** : dans un salon, la réaction 😂 ou 😱 montre 2 s du rush (rire, choqué) au lieu de la tête
  figée. Les têtes restent pour les petites tailles.
- **« Qui a raison ? » en face-à-face** : un clip de 10 s en écran partagé, chacun dit son argument avec sa voix, puis
  le verdict de la bande avec leurs rushes.
- **Sa figurine en GIF** : un rush avec sa voix ou un mot, à envoyer dans Messages ou sur WhatsApp, marqué ClikMe.
- Pas retenu : doubler la figurine d'un autre avec sa voix.

L'onglet 🎭 Figurines, maquette validée le 10 décembre 2026 à 13 h 51 (« Parfait ») :
https://claude.ai/artifact/VBt9qZkmZWLiJ6wEqSkNwj

1. **La réplique en chaîne** (le moteur de l'onglet). Quelqu'un lance une phrase avec un plan ; chacun répond avec un
   plan tourné vers celui qui vient de parler et 3 s de sa vraie voix (cadre « À dire avec ta voix », 3 phrases
   proposées ou la sienne). La chaîne se joue comme un seul petit film en champ / contre-champ.
2. **« Qui a fait ça ? », l'interrogatoire du jour.** Une affaire par jour pour la bande (catalogue écrit et relu par
   nous, rien de méchant). Chacun choisit son rôle en un toucher (j'accuse, je me cache, je fais le malin, je suis
   choqué), rien à enregistrer. À 21 h, l'interrogatoire sort, commenté par la voix off de Pablito ; la bande vote, le
   verdict en têtes, sans chiffres.
3. **Entrer dans la scène d'un ami avec son rush** (la scène du jour, `scene-du-jour.md`) : on arrive en marchant, on se
   moque, on le chambre ; face à face en écran partagé, il le voit tout de suite ; le clip de 21 h devient un vrai petit
   film avec tous ceux qui sont passés.
4. **Réagir avec sa figurine** sous une publication : 2 s de rush au lieu d'un emoji.

Réponses par défaut aux questions de la maquette : on répond aux chaînes de ses amis, et chez les adultes la chaîne
peut partir dans « 🌍 Tout le monde » comme les scènes ; 8 répliques au plus, puis la chaîne se ferme en petit film à
partager ; chez les 15-17 ans, chaînes entre proches et phrases proposées seulement.

| Lot | Contenu |
| --- | --- |
| FJ1 | Réagir avec sa figurine (sous les publications) et les réactions vivantes des salons. Fait (10/12) sous les scènes du fil : « 😂 Réagir avec ma figurine » propose ses rushes de face tournés (rit, larmes, choc, hurle, cache, malin), un par personne et par scène (`<h>/scene/<jour>/reactions/<id>.json`), mêmes droits que les mots, personne n'est prévenu ; leurs rushes bouclent dans des ronds (« Ils ont réagi avec leur figurine »). Dans les salles et les salons (grands moments) : 😂 joue son rush « rit » et 😱 son rush « choqué » à la place de sa figurine figée, pour tous (`FigurineVivante.rushes`, `FigurineVivanteVue moment=`) ; les autres émotions gardent les têtes. |
| FJ2 | La réplique en chaîne. Fait (10/12) : « 🔗 Lancer une chaîne » dans l'onglet Figurines (dès qu'on a ses plans), ses amis des deux côtés répondent (plan conseillé tourné vers celui qui vient de parler, phrase proposée ou la sienne, 3 s de voix ou le sous-titre seul) ; 8 répliques puis fermée ; vit 2 jours après sa dernière réplique ; rangée `<h>/chaines/<id>.json` (+ `<id>-voix/`) ; `GET/POST /api/direct/chaine` ; le lanceur prévenu à chaque réponse, ses amis une fois par jour au lancement ; 15-17 ans : phrases proposées seulement. « 🌍 Tout le monde » pour les chaînes : pas encore. |
| FJ3 | Entrer dans la scène d'un ami avec son rush, écran partagé, clip de 21 h en rushes. Fait (10/12) : sous les gestes, « 🎬 Ou entre en vrai » propose ses rushes tournés parmi J'arrive (marche), Je lui parle (¾ gauche), Mort de rire, Le malin, Choqué, Je hurle ; l'entrée garde un geste (celui qui va avec) et range `rush` dans `entrees/<id>.json` ; l'ami est prévenu comme pour un geste (une fois). Sous la scène, le face à face en écran partagé : lui à gauche (son rush « parle debout », sinon « parle vers la droite », sinon sa tête), l'ami à droite avec son rush (plusieurs : chacun son tour, 4 s ; `SceneVue.face`). Le clip de 21 h : à son tour, l'ami arrive en vrai, son rush dans une carte face à lui (le téléphone filme la vidéo dans le canevas), puis reste en petit. Pas de rushes sur le lien WhatsApp sans compte. |
| FJ4 | « Qui a fait ça ? » (catalogue d'affaires, rôles, interrogatoire, vote). Fait (10/12) dans l'onglet Figurines, pour sa bande de potes (Mes bandes, deux à table au moins) : seize affaires écrites dans `qui-a-fait-ca.ts` (rien de méchant), la même pour toute la table chaque jour (tirée de la bande et du jour) ; quatre rôles en un toucher (👉 J'accuse = rush ¾ droite, 🙈 Je me cache, 😏 Je fais le malin, 😮 Je suis choqué), changeables jusqu'à 21 h, rangés `bande/affaires/<bande>/<jour>/roles/<q>.json` ; avant 21 h les autres voient seulement ✓ (la surprise est pour l'interrogatoire) ; la bande est prévenue une fois par jour quand quelqu'un entre dans l'affaire. À 21 h (`CLIKME_SCENE_HEURE`) : « ▶ Voir l'interrogatoire » (le carton, chacun son rush ou sa tête, la phrase de Pablito en sous-titre, sans voix tant qu'il n'a pas de phrases enregistrées), puis le vote (`votes/<q>.json`, jamais pour soi, seulement ceux qui ont joué, changeable) et le verdict en têtes, sans aucun chiffre (« La bande accuse Léa ! », égalité possible). Essai : `scripts/navigateur/qui-a-fait-ca.mjs` (`ESSAI_JOUR=1` + `CLIKME_SCENE_HEURE=23` pour essayer la journée le soir). |
| FJ5 | « Qui a raison ? » en face-à-face, et sa figurine en GIF. Fait (10/12). Dans la scène du duel à distance (`duel-distance.tsx`), avec les vivantes : celui qui parle joue son rush tourné vers l'autre (« a », à gauche : accuse vers la droite ; « b », à droite : parle vers la gauche), et au verdict de 21 h le côté où la salle a basculé fait le malin, l'autre se cache (`SalleDuel.rushes`, `JoueurDeScene rush=`) ; sans rush, la figurine reste. « 📤 Envoie ta figurine » dans l'onglet Figurines (dès un rush tourné, `GET /api/direct/mes-rushes`) : un plan, un mot (40 signes) et/ou sa vraie voix (4 s), et le téléphone fabrique une petite vidéo 9:16 de 3 à 5 s marquée ClikMe (`figurine-gif.ts`, rien sur le serveur), à envoyer par la feuille de partage (Messages, WhatsApp la lisent en boucle) ou à garder. Le clip de 10 s en écran partagé reste à faire avec l'épisode (MS). |

Ordre proposé : MS1 (la fabrique des rushes) d'abord, puisque tout en dépend, puis MS2 (bonjour vivant), FJ1, FJ2, FJ3,
FJ4 ; l'épisode du dimanche (MS3 à MS6) peut devenir le best-of de la semaine.

## 7. Le moteur vidéo de secours (10 décembre 2026)

Le Niveau 1 de Google limite Gemini Omni à 8 vidéos par minute et ≈ 50 par jour (les échecs comptent) : ≈ 3 figurines
par jour. À lever en passant au Niveau 2. Essai à l'aveugle (https://claude.ai/artifact/FzCffpJdhQPZ37C4Lm5FUu) : le
propriétaire préfère Google (B) ; en secours, **Hailuo 2.3 Fast** (MiniMax, par fal.ai, ≈ 0,19 $ le rush), avec les
émotions dites plus fort (il garde sinon le sourire de l'image de départ) et les secondes 1,5 à 4,5 gardées
(`coupe.json`, à respecter par tout lecteur de rushes). Seedance refuse les visages réels. Wan 3.0 : correct mais lent
(≈ 3 min) et des larmes de dessin animé. `FAL_KEY` (Vercel) l'allume, `RUSHES_SECOURS=0` l'éteint ; le bonjour reste chez
Google.
