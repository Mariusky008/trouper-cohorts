# 📷 L'onglet Figurines refait : la photo commentée

Décidé par le propriétaire le 16 décembre 2026. Il l'emporte sur `scene-du-jour.tsx` pour ce qui est montré dans l'onglet
Figurines (l'humeur du matin, « Ta scène », les chaînes, les décors « C'est ma scène » s'en vont).

- Analyse : https://claude.ai/artifact/BnesRyBV1snXfarM6BcmpJ
- Maquette VALIDÉE (16 écrans, deux rangées) : https://claude.ai/artifact/GMLRHEjmWVJ8PsLpf31XYy

## 1. Pourquoi

Personne ne se servait de la scène du jour. L'idée qui la remplace : **on poste une photo (ou un moment d'une vidéo), sa
figurine s'assoit sur le bord bas et la commente.** Les autres viennent s'asseoir à côté, un à la fois.

## 2. Les décisions (16 décembre 2026)

1. **Tout le monde est assis** sur le bord bas de la photo, les jambes dans le vide, sur tous les écrans. Le rush assis est
   `lieu-assis` (« parle sur le siège »), un des six rushes du lieu offerts avec les douze. Les attitudes (rit, choqué,
   se cache…) viennent des rushes déjà tournés et des packs de la boutique.
2. **Qui parle, 4 familles** : ma figurine ; l'ange et le démon (qui se parlent entre eux) ; les figurines à réactions ;
   un ami mis en scène. **Pas de figurines en plus.**
3. **5 tons** appliqués à la même figurine : 😏 piquant, 😂 complice, 🤔 curieux, 💪 convaincant, 🤗 soutien.
4. **Écrire soi-même, ou l'IA qui lit la photo** (une phrase par ton, la personne choisit et peut retoucher).
5. **Commenter = venir s'asseoir à côté** : choisir sa figurine, écrire ou IA, **🌍 Public ou 🔒 Privé**. Un commentaire
   privé n'est vu que des personnes autorisées ; son statut se voit (pastille « 🔒 Privé · X et toi », bulle lavande).
6. **Un seul invité visible à la fois** à côté de l'auteur, « Suivant » le remplace ; « ≡ Tout lire » montre tout.
   Ping-pong : l'auteur répond.
7. **Sans photo** : une pensée, une question ou deux choix. La phrase devient l'image sur un fond qui change (familles :
   ✨ IA, dégradés, néon, sombre, textures, animé léger ; 🎲 variante ; 📸 Là où je suis, flouté). Attitudes selon le
   contenu. Une place « Entre ici » qui invite un ami. « ✨ L'IA met en scène » (duel, décalé). Pas un générateur de
   citations.
8. **Ami mis en scène** en trois temps : la demande, puis en pointillés « X le fait parler », puis « ✓ pour de vrai » quand
   l'ami répond lui-même. Réglage « Qui peut me mettre en scène ? ». Entre 15 et 17 ans : entre eux seulement, accord
   toujours, jamais public.
9. **Mes scènes** : retrouver et poursuivre ses scènes.
10. **La rencontre du jour reste** (deux inconnus, une par jour, entre adultes, oui des deux côtés), assise sur la photo
    ou le fond.
11. **Face à face** pour la suite d'une conversation entre proches : chacun au bout de la photo, de profil, une jambe dans
    le vide, l'autre repliée. Rush « parle de profil » ; l'autre sens est le même rush en miroir.
12. **« ＋ Créer » est le premier rond** du haut du fil (« ＋ Ma photo » disparaît). Sa feuille : photo, commenter une
    vidéo du jour, vidéo, pensée, question, deux choix, ange et démon, ami.
13. **« Commenter une vidéo du jour »** au même format : on choisit l'extrait de 6 s, sa figurine s'assoit sous la vidéo.
14. **Messages** (écrans 13-15) : deux figurines assises sur une photo de leur choix, côte à côte puis face à face au
    deuxième échange ; outils allégés (Réagir, Un geste, Ma voix, Notre photo) ; les messages écrits restent en dessous ;
    « ≡ Toute la conversation · 📌 Nos souvenirs » ; la pièce 3D derrière un interrupteur ; 🔥 « N jours sur 7 ».
15. **Ma maison** (écran 16) : moi assis sur ma photo du moment, six tuiles, « Qui peut me mettre en scène ? ».

## 3. Les lots (une PR à la fois, fusion seulement sur son accord)

Le prototype (écrans 1 à 4) d'abord, derrière l'interrupteur `?photos=1` (gardé sur le téléphone, `?photos=0` l'enlève).
L'ancien onglet reste pour les autres, puis il est retiré après son essai sur iPhone.

| Lot | Contenu | État |
|-----|---------|------|
| PC1 | Publier une photo : « ＋ Créer », choisir ou prendre la photo, sa figurine assise au bord, IA (5 tons) ou « J'écris », le fil des proches (2 jours), les ronds | fusionné (#574) |
| PC2 | S'asseoir et commenter (sa figurine, IA ou écrire, public ou privé) | fusionné (#575) |
| PC3 | Suivant, réponse de l'auteur (ping-pong), « ≡ Tout lire » — fin du prototype | fusionné (#577) |
| PC1b | Retour de son essai (16/12 21 h) : la feuille « ＋ Créer » à huit choix, « Qui parle ? » (moi, ange et démon, une réaction avec ses attitudes), debout sur le bord tant que le rush assis n'est pas tourné | fusionné (#579) |
| PC4 | Sans photo (pensée, question, deux choix, fonds, place « Entre ici »), § 13 | codé |
| PC5 | Commenter une vidéo du jour (extrait de 6 s), § 14 | codé |
| PC6 | Ange et démon, figurines à réactions (attitudes) | fait avec PC1b (#579) |
| PC7 | Ami mis en scène (3 temps, réglage, règles des 15-17 ans) | codé (§ 15) |
| PC8 | Mes scènes ; rencontre du jour assise | codé (§ 16) |
| PC9 | Face à face : le rush de profil demandé au deuxième échange (≈ 0,14 $ par personne, décidé le 17 décembre) | codé (§ 17) |
| PC10 | Messages (écrans 14-15) au format photo, § 11 ; la liste en vignettes (écran 13) = PC10b | fusionné (#585) |
| PC11 | Ma maison (écran 16), § 12 ; le retrait de l'ancien onglet vient avec l'ouverture à tous | fusionné (#585) |
| PC12 | Garder une place (écran 17, validé le 16/12 à 16 h 32) : inviter l'ami qui aura la meilleure réplique, place gardée 24 h, notif ou lien WhatsApp qui l'assoit directement | fusionné (#581) |
| PC13 | Ta vraie voix (écran 18) : 3 à 5 s, sous-titres automatiques corrigeables, jamais de synthèse, rush « parle » pendant la voix | fusionné (#583) |
| PC14 | Pousser du rebord (écran 19) : glisser l'invité, sortie gentille, « Suivant 2/4 » reste, file « N attendent » | fusionné (#584) |

## 4. Le lot PC1 dans le code

- `src/lib/direct/photo-commentee.ts` : les tons, les limites (140 signes, 10 photos et 30 propositions par jour, 2 jours
  de fil), `RUSH_ASSIS`, `ASSISE_DANS_LE_RUSH` (0,72 : le haut du cube dans le rush 9:16), les phrases.
- `src/lib/direct/photo-commentee-serveur.ts` : `proposer` (photo en brouillon `<h>/photo-commentee/brouillon.jpg` ; le
  modèle de Google écrit une phrase par ton), `publier` (`photos-commentees/<id>.json` + `.jpg`), `filDesPhotos` (soi et
  ses proches réciproques), `moiAssis`.
- `src/app/api/direct/photo-commentee/route.ts` : `GET` (le fil), `POST proposer`, `POST publier`.
- `src/app/collection/photo-commentee/fil-photos.tsx` : le fil, les ronds, la feuille « Publier une photo ». Sans rush
  assis tourné, la figurine debout est posée sur le bord.
- `scripts/verifier-photo-commentee.mjs` (dans la CI).

## 5. Le lot PC2 dans le code

- Sous chaque photo d'un proche, « 🪑 M'asseoir à côté » ouvre une feuille : la photo, l'auteur assis à gauche, sa
  figurine assise à droite ; « ✨ L'IA me propose » (le modèle lit la photo ET la phrase de l'auteur, une phrase par ton)
  ou « ✏️ J'écris » ; 🌍 Public (tous ceux qui voient la photo) ou 🔒 Privé (seulement l'auteur et lui).
- Les commentaires : `photos-commentees/<id>-commentaires.json` (60 au plus). Seulement chez un proche réciproque, sur une
  photo encore dans le fil. Un privé n'est jamais envoyé au téléphone des autres (filtré côté serveur).
- Dans le fil, le dernier venu est assis à droite avec sa bulle (lavande et « 🔒 Privé · X et toi » s'il est privé).
  « Suivant », la réponse de l'auteur et « ≡ Tout lire » arrivent avec PC3.

## 6. Le lot PC3 dans le code

- « Suivant › 2/3 » : un seul invité assis à droite à la fois (les plus anciens d'abord), le suivant le remplace.
- « ↩︎ Répondre » (sous sa propre photo) : l'auteur répond à l'invité affiché ; sa bulle prend la place de sa phrase, avec
  « ↩︎ à X ». Une réponse à un commentaire privé est privée entre eux deux (`pour`). Écrite seulement pour l'instant (pas
  de propositions de l'IA pour une réponse).
- « ≡ Tout lire » : la phrase de l'auteur, puis chaque invité suivi des réponses de l'auteur, privés en lavande.
- Fin du prototype : son essai sur iPhone avec `?photos=1`, puis l'interrupteur s'enlève et l'ancien onglet s'en va.

## 7. Le lot PC1b (retour de son essai du 16 décembre au soir)

- « ＋ Créer » ouvre la feuille à huit choix (écran 11). Prêts : une photo, commenter une vidéo du jour (la page qui existe),
  une vidéo (la page qui existe), ange et démon. Marqués « bientôt » : pensée, question, deux choix, avec un ami (PC4, PC7).
- « Qui parle ? » dans la feuille de publication : 🙂 Moi ; 😇😈 Ange et démon (leurs rushes assis du lot AD1 ; l'IA écrit
  leurs deux répliques avec `faireParlerSurLaPhoto`, ou on les écrit) ; 🎭 Une réaction (ses rushes déjà tournés, debout
  sur le bord) ; 👯 Un ami (bientôt).
- Sans rush assis tourné, sa figurine se tient DEBOUT sur le bord avec son rush « parle debout » (plus l'image du
  fauteuil). Choisir une photo pose la demande de ses rushes du lieu (comme « Ma vidéo ») : la fabrique de l'administrateur
  les tourne, rien ne se dépense tout seul.

## 8. Le lot PC12 : garder une place (écran 17)

- Sous sa propre photo, « 🪑 Garder une place » : on choisit un proche (réciproque), puis « 🔔 Lui garder la place » (une
  notification part) ou « WhatsApp » (un message avec le lien). La place est gardée 24 h (`photos-commentees/<id>-place.json`),
  une par photo ; les autres peuvent quand même venir.
- L'auteur voit la place en pointillés « 🪑 Gardée pour X » tant que personne n'est assis ; l'ami voit « 🪑 X te garde une
  place » au-dessus de la photo et un « M'asseoir » en avant. Personne d'autre ne la voit. Elle disparaît dès qu'il s'assoit.
- Le lien et la notification ouvrent `/collection?photos=1&place=<id>` : le fil s'ouvre sur la photo, la feuille pour
  s'asseoir déjà ouverte. Pas encore pour quelqu'un sans compte ni hors des proches (il voit « Cette place n'est plus là… »).

## 9. Le lot PC13 : ta vraie voix (écran 18)

- Dans « Publier », « S'asseoir » et « Répondre », « 🎙 Ma voix » : on s'enregistre 1 à 5 s (MediaRecorder, arrêt tout seul
  à 5 s), on peut réécouter, refaire ou l'enlever. Jamais de voix de synthèse, jamais de bouche générée : la figurine garde
  son rush « parle ».
- Le son part en action `voix` (250 Ko max, m4a/webm/ogg/mp3) et se range dans `<h>/photo-commentee/voix/<id>` ; le serveur
  le sous-titre (Gemini, en français, compté dans les propositions du jour) et le sous-titre remplit la bulle, qu'on peut
  corriger. Si le sous-titre rate, on écrit soi-même.
- Dans le fil, la bulle porte un ▶ avec une petite onde : on touche pour entendre, le texte reste lisible sans le son.

## 10. Le lot PC14 : pousser l'invité du rebord (écran 19)

- Quand plusieurs se sont assis, on glisse la figurine de l'invité vers la droite (ou on touche « Suivant › 2/4 ») : elle
  salue (« 👋 À plus ! », « 👋 Je file ! »…) et saute gentiment du rebord, la suivante entre et s'assoit. Jamais une
  éjection : rien n'est retiré, l'invité reste dans « ≡ Tout lire » et revient dans la boucle.
- Sur le bord droit de la photo, la file : les têtes des deux suivants et « N attendent ». Un geste plutôt vertical laisse
  défiler le fil. Sans animation si le téléphone demande moins de mouvement.

## 11. Le lot PC10 : Messages au format photo (écrans 14 et 15)

- Derrière le même interrupteur `?photos=1` : toucher un proche ouvre `ConversationPhoto`
  (`src/app/collection/photo-commentee/conversation-photo.tsx`) à la place de la pièce. Vous deux assis sur le bord bas de
  votre photo (lui à gauche, toi à droite), la dernière phrase de chacun en bulle au-dessus de sa figurine, les messages
  écrits en dessous (les six derniers, « ≡ Toute la conversation » pour tout). Les vocaux, photos, vidéos et mèmes sont
  nommés dans la liste (« 🎙️ un vocal de 0:04 »).
- 🔥 « N jours sur 7 » = les jours (heure de Paris) où vous vous êtes écrit tous les deux ; rien si zéro.
- Outils : 😂 Réagir (ta figurine joue une de tes attitudes tournées et une réaction part sur son dernier message), 💌 Un
  geste (coucou, bisou, check, câlin, café : les gestes du salon), 🎙️ Ma voix (ouvre la pièce, avec le talkie), 🖼️ Notre
  photo. « 🏠 La pièce en 3D » ouvre l'ancienne conversation : rien n'est effacé.
- Notre photo (écran 15) : une de vos photos commentées (les six dernières de chacun) ou une nouvelle ;
  `duos-photo/<paire>.json` + `.jpg`, une pour les deux ; chacun peut la changer, l'autre voit « X a changé votre photo »
  pendant trois jours. Route : `GET /api/direct/photo-commentee?duo=<clé>`, `POST { action: "notre-photo", cle, id | photo }`.
- Le face-à-face au deuxième échange : lot PC9 (§ 17). « Là où je suis », les fonds, le bonus à 7 jours sur 7 et
  📌 Nos souvenirs : lot PC10c (§ 18).
- PC10b (écran 13) : dans Proches, « Vos conversations » en vignettes : votre photo (ou un fond), vos deux figurines
  dessus, son dernier message, la pastille des non-lus (`GET ?duos=<clés>`). Ceux en attente ou à ajouter restent en
  cartes. Pas de 🔥 dans la liste : il faudrait lire chaque conversation (on la voit en l'ouvrant).

## 12. Le lot PC11 : Ma maison au format photo (écran 16)

- Derrière `?photos=1`, en haut de Ma maison (`photo-commentee/ma-photo-du-moment.tsx`) : moi assis sur ma photo du moment
  (ma dernière photo commentée, `GET /api/direct/photo-commentee?moment=1`) avec ma phrase ; « ✏️ Ma photo du moment »
  ouvre « Publier » dans Figurines (`?creer=photo`). Sans photo : une invitation à en publier une.
- Six tuiles : 🎭 Mes scènes (Figurines), 😂 Mes attitudes (la boutique), ⭐ Mes moments forts et ⚖️ Mes « Qui a raison ? »
  (descendent jusqu'à leur partie de Ma maison), 😇😈 Mon ange et mon démon (« Publier » avec eux, `?creer=ange-demon`),
  📌 Nos souvenirs (« Bientôt », désactivée).
- Le reste de Ma maison reste dessous, rien n'est effacé. Pas encore : « Qui peut me mettre en scène ? » (avec PC7, la
  scène d'un ami), et le retrait de l'ancien onglet Figurines (lot suivant, avec l'ouverture à tous).

## 13. Le lot PC4 : sans photo (écran 6)

- « ＋ Créer » ouvre « 💭 Une pensée », « ❓ Une question », « ⚖️ Deux choix » (`photo-commentee/sans-photo.tsx`). La phrase
  (ou les deux choix, 40 signes chacun) fait l'image, sur un fond : « ✨ Mise en scène auto » (selon le genre : rêverie au
  calme, ambiance décalée, duel — des règles, pas de modèle), ou une famille (dégradés, néon, sombre, textures, animé) ;
  « 🎲 Une autre variante » tourne la teinte. Son attitude : assise, ou une de ses attitudes tournées (le genre en
  propose une). Ce que dit sa figurine est en bulle, la place « 🪑 Entre ici » attend un ami.
- La fiche garde `sans: { genre, phrase, a, b, fond, variante }` et pas d'image ; la liste de ses publications la marque
  `sans: true` (« Notre photo » et « Ma photo du moment » la sautent).
- Deux choix : celui qui s'assoit choisit son camp (`camp` 1 ou 2), affiché « ⚖️ <choix> » dans sa bulle. Sans photo,
  l'IA ne propose pas de phrase pour s'asseoir (rien à regarder) : on écrit.

## 14. Le lot PC5 : commenter une vidéo du jour au format photo (écran 12)

- « ＋ Créer » › « 🎬 Commenter une vidéo du jour » ouvre la même feuille que « Une photo » (plus l'ancienne page
  `/collection/commenter`), et le lien `?creer=video-du-jour` aussi.
- En haut, la rangée des vidéos du jour (celles de son fil de Découvrir, sans les vidéos de figurines). Le moment proposé
  part du tiers de la vidéo ; « Le moment que tu commentes » : la frise (glisser), ◀ 1 s, ▶ Revoir le moment, 1 s ▶.
- Le cadre garde le format de la photo (4 / 5) : le moment tourne en boucle en haut (6 s, sans le son tant qu'on ne touche
  pas 🔇), sa vignette floutée derrière, et la figurine s'assoit dessous, sur le bord. Un Short reste en hauteur.
- La vidéo n'est jamais copiée : c'est le lecteur de YouTube, de la seconde choisie à six secondes plus loin ; hors de
  l'écran, le lecteur s'en va (sa vignette reste). La fiche garde `extrait` (identifiant, titre, départ, durée).
- Les mêmes choix qu'une photo : qui parle (moi, ange et démon, une réaction), les cinq tons, sa vraie voix ; l'IA
  REGARDE ces six secondes (le modèle de Google lit la vidéo YouTube entre `startOffset` et `endOffset`), comptée dans les
  propositions du jour. Pour venir s'asseoir à côté, l'IA regarde le même moment.
- Un moment de vidéo n'est jamais repris comme image (Notre photo, Ma photo du moment), comme une publication sans photo.
- Le fil est celui des photos : les proches (le 🌍 viendra avec l'ouverture à tous).

## 15. Le lot PC7 : l'ami mis en scène (écran 7)

- « Qui parle ? » › « 👯 Un ami » : on choisit un proche (réciproque), on écrit sa phrase à soi, puis « Ce que tu fais dire
  à X ». Un proche qui ne le permet pas est grisé (« ne veut pas »).
- « Qui peut me mettre en scène ? » (Ma maison, sous les tuiles) : avec mon accord à chaque fois (par défaut), sans me
  demander, personne. `<h>/photo-commentee/reglages.json`.
- Les trois temps : la DEMANDE (vue de l'auteur et de l'ami seulement ; l'ami a « Accepter », « Le dire à ma façon »,
  « Refuser », et une notification) ; la MISE EN SCÈNE (bulle en pointillés et en italique, « 🎭 X le fait parler ») ;
  POUR DE VRAI (l'ami répond lui-même : bulle pleine, « ✓ X, pour de vrai » ; la phrase de l'auteur reste dans « ≡ Tout
  lire »). Refusée, la photo reste sans sa figurine. Sans demander, la scène part tout de suite en pointillés.
- L'ami s'assoit à droite comme le premier invité (Suivant passe aux autres) ; l'auteur ne « répond » pas à une phrase
  qu'il a écrite lui-même.
- 15-17 ans : seulement entre 15-17 ans, toujours avec l'accord (même réglé « sans me demander »), jamais en public (le
  fil des photos est celui des proches ; la fiche garde `jeunes`). Un âge inconnu compte comme 15-17 ans.

## 16. Le lot PC8 : Mes scènes (écran 8) et la rencontre du jour assise (écran 9)

- En haut de l'onglet, « Le fil · Mes scènes ». Mes scènes : chaque publication (deux semaines, `SCENES_JOURS`) où ma
  figurine a parlé — les miennes, celles où je me suis assis, celles où l'on me met en scène — avec la dernière phrase
  et « À toi de répondre » quand c'est mon tour ; filtres Toutes, À toi de répondre, Mes publications. Un toucher la rouvre
  en entier, à sa place : on s'assoit, on répond, et ça repart chez l'autre (on peut commenter pendant ces deux semaines).
- La rencontre du jour (même choix, mêmes vrais mots, `rencontre-serveur.ts`) est posée en haut du fil, au format photo :
  le décor de la passion fait la photo, le carton du sujet en haut, l'autre assis à gauche avec sa réplique, ma figurine à
  droite (ou sa place en pointillés et « Et toi, t'en penses quoi ? » : un toucher sur un camp). « 🎤 Répondre » (phrase),
  « ≡ Tout lire ».
- « On continue, X et toi ? » (🤝 Continuer / Pas cette fois) : `rencontres-du-jour/<jour>/<paire>-suite.json`. Oui des
  deux côtés : la rencontre va dans « Mes scènes » de chacun (`<h>/rencontre-du-jour/suites.json`, trente jours, 60
  répliques). Le non de l'autre ne se voit jamais. Toujours une par jour, entre adultes.
- Sa vraie voix aussi : « 🎤 Répondre » ouvre la même feuille que l'ancienne carte (une phrase, le micro 3-4 s,
  réécouter, refaire) ; une réplique dite se réécoute dans sa bulle (▶).

## 17. Le lot PC9 : face à face (écran 10)

Décidé le 17 décembre 2026 (carte « À la demande + essai jean philippe ») : le rush de profil n'est PAS fait pour tout le
monde. Il est demandé au deuxième échange d'une conversation, et la fabrique le tourne ensuite (≈ 0,14 $ par personne :
une image à 0,067 $, un rush à 0,076 $). Le premier essai, sur jean philippe, est lancé par le propriétaire.

- **La fabrique** (`rushes-serveur.ts`) : une base `profil` (`base-vert-profil.png`, faite depuis la debout : assise de
  côté au bout d'un cube vert, une jambe dans le vide, l'autre repliée, le pied sur le cube, tournée vers la droite) et un
  rush `profil-parle` (« parle de profil », tourné vers la droite, ne se tourne jamais vers la caméra). Les deux ne sont
  voulus que si `profil-demande.json` est là (`demanderLeProfil`), ou s'ils sont déjà commencés.
- **Admin › 🎬** : le bouton « 👥 Face à face (≈ 0,14 $) » le demande pour la figurine choisie et fait un premier passage ;
  « ▶ Continuer » finit le travail, comme pour les autres rushes.
- **La conversation** (`conversation-photo.tsx`) : dès que chacun a écrit au moins deux messages
  (`FACE_A_FACE_MESSAGES`), le téléphone demande les deux profils (`POST { action: "face-a-face", cle }`, une fois par
  ouverture). Si les deux rushes sont tournés, chacun s'assoit au bout de la photo, de profil, tourné vers l'autre : celui
  de droite est le même rush joué en miroir. Sinon on reste côte à côte. Une attitude (😂 Réagir) reprend la place le temps
  qu'elle dure.

## 18. Le lot PC10c : les petits bouts de Messages (écrans 14 et 15)

Demandé le 17 décembre 2026 (« Là où je suis », les fonds, le bonus à 7 jours sur 7, « Nos souvenirs »).

- **📸 Là où je suis, maintenant** (feuille « Notre photo ») : l'appareil photo s'ouvre, la photo devient la vôtre, et
  pendant un jour elle porte « 📸 Là où est X, maintenant » (fiche `ici: true`).
- **🎨 Un fond** : à la place d'une photo, une des familles de « sans photo » (dégradés, néon, sombre, textures) ; 🎲 tire
  une autre famille et une autre variante. La fiche du duo garde `fond: { fond, variante }` et pas d'image.
- **🔓 À 7 jours sur 7** : quand vous vous êtes écrit tous les deux chacun des sept derniers jours (compté par le serveur
  sur les cent derniers messages, `joursSurSept`), le fond animé s'ouvre. Il se garde tant que ça dure ; ensuite il
  redevient un dégradé. Fermé, la carte dit où vous en êtes (« Vous en êtes à N »). La « place pour une 3e figurine le
  temps d'une soirée » de l'écran 15 n'est PAS faite : elle demande de savoir qui peut lire la conversation ce soir-là
  (à décider avec le propriétaire).
- **📌 Nos souvenirs** (à côté de « ≡ Toute la conversation ») : toucher un message écrit propose « 📌 Épingler » ;
  la feuille montre vos messages épinglés (30 au plus, chacun peut en retirer) et vos photos d'avant (12 au plus : la
  photo qu'on quitte y entre, on peut la reprendre). Rangé dans `duos-photo/<paire>-souvenirs.json`.
- Route : `POST { action: "notre-photo", cle, fond, variante | photo, ici | avant }`, `POST { action: "epingler", cle,
  message, oui }`. `?duo=` rend aussi `fond`, `ici`, `bonus`, `souvenirs`.

## 19. Le lot PC15 : ouvert à tout le monde, l'ancien Figurines retiré

Demandé le 17 décembre 2026 (« Ouvrir à tout le monde et retirer l'ancien Figurines »).

- **Un interrupteur côté serveur** : `photosPourTous()` (`interrupteurs-serveur.ts`), allumé ; `CLIKME_PHOTO_COMMENTEE=0` le freine
  sans déployer. (Depuis le lot PC16, § 20, il ne sert plus que pour **Messages et Ma maison** au format photo : l'onglet
  Figurines est la photo commentée pour tout le monde, freiné ou non, et `?photos=0` ne remet plus l'ancien.) La page le passe à `MaCollection`, qui le donne à tout l'arbre (`PhotosPourTous`). Un téléphone peut
  toujours choisir : `?photos=0` remet l'ancien, `?photos=1` le nouveau (gardé sur le téléphone).
- **L'ancien onglet n'est plus montré** (humeur du matin, Ta scène, chaînes, décors « C'est ma scène ») : son code reste,
  derrière `?photos=0`, le temps de vérifier que rien ne manque ; on l'effacera dans un lot à part. (Effacé au lot PC16, § 20.)
- **La CI tourne freinée** (`CLIKME_PHOTO_COMMENTEE: "0"`) : les essais d'avant ouvrent l'ancien Figurines et l'ancienne
  conversation, comme pour Ma maison et le salon du duo.
- Les liens des notifications et de Ma maison n'ont plus `?photos=1` (qui aurait gardé le choix sur le téléphone).
- (Le nom `CLIKME_PHOTOS` était déjà pris : c'est le frein des photos envoyées dans une conversation, `photo-serveur.ts`.)

## 20. Le lot PC16 : l'ancien Figurines effacé

Fait le 18 décembre 2026 (tout le monde voit le nouveau onglet depuis #594).

- **L'onglet Figurines rend seulement `<FilPhotos />`** (`OngletFigurines`, `scene-du-jour.tsx`), quel que soit
  l'interrupteur. `scene-du-jour.tsx` ne garde que la scène elle-même (`Fig`, `ScenePlateau`, `Scene`,
  `STYLES_SCENE_DU_JOUR`, élagués de leurs règles que plus rien n'utilise), pour la page d'une scène partagée
  (`/scene/[id]`). Le serveur de la scène du jour (`src/lib/direct/scene-du-jour*.ts`) et ses routes ne bougent pas.
- **Effacés** (plus rien ne les importait) : l'ancien fil des scènes (humeur, « Faire ma scène », la mise en scène,
  le partage, le clip de 21 h), « Qui a fait ça ? » (`qui-a-fait-ca.tsx`), « Envoie ta figurine » (`envoyer-ma-figurine.tsx`,
  `figurine-gif.ts`), les répliques en chaîne (`chaine.tsx`), les questions de l'ange et du démon dans le fil
  (`ange-ou-demon/carte-fil.tsx`), le clip du soir (`clip-du-soir.ts`), l'ancienne carte de la rencontre (`Rencontres` ;
  `rencontre.tsx` garde `Repondre` et ses styles pour la rencontre assise).
- **« 🎭 Sa scène » retiré** de la conversation (`proches.tsx`) et du salon du duo (`vers-le-salon.tsx`, `salon.tsx`) :
  il menait à l'ancienne scène (`scene-conversation.ts` effacé).
- **L'humeur** : « Ton humeur » mène à l'onglet Figurines ; l'ancienne feuille du matin reste fermée (`HumeurDuMatin`
  avec `versScene`).
- **Les essais** qui ouvraient l'ancien onglet : `rencontre.mjs` essaie la rencontre assise de la photo commentée ;
  `choisis-ta-piece.mjs` et `scene-du-jour.mjs` vérifient que l'onglet est la photo commentée, sans l'ancienne feuille
  (la page du lien `/scene/[id]` reste essayée) ; `qui-a-fait-ca.mjs` garde ses routes (l'interface essayée est effacée).
