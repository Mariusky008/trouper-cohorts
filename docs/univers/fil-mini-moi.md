# 📰 Le fil Mini-moi refait : un vrai fil, répondre avec son Mini-moi, lire une discussion

Décidé par le propriétaire le 19 décembre 2026. Il l'emporte sur `figurines-photo.md` pour **ce qui est montré** dans le
fil de l'onglet Figurines (la carte d'un post, la façon de répondre, la lecture des échanges) et sur
`inviter-ajouter-partager.md` pour le Mini-moi de l'invitation.

- Maquette (8 écrans, retouchée à 8 h 15 sur ses retours) : https://claude.ai/artifact/ARe4cXWFDoM64Lor6oR22u

## 1. Ce qu'il a dit (19 décembre 2026, 8 h)

« Ça ne fait pas du tout fil d'actualité, les boutons et les CTA sont quasi absents ; quand je veux répondre je n'ai aucun
Mini-moi avec une réaction possible, ni l'ange ni le démon ; pas de zone de messagerie ; quand on répond plusieurs fois à
la même personne on est complètement perdu. » Puis, sur la maquette : « c'est mieux », avec trois demandes : des bulles
qui ne cachent plus la photo ou la vidéo, pouvoir répondre en lisant une conversation, et savoir qu'il y a un nouveau
message.

## 2. Les décisions

1. **Une carte de fil** : en tête, le rond de son Mini-moi, son prénom, l'heure, et « À toi de répondre » (or) quand
   c'est mon tour. Sous la photo, une barre de gros boutons toujours visibles. Dessous, les deux derniers messages, puis
   un champ « Réponds à X… ».
2. **Les bulles restent DANS la photo sans la cacher** (8 h 25 : sous la photo, « on ne les voit plus au premier regard,
   or c'est l'essentiel ») : en verre dépoli (à moitié transparentes, la photo floutée derrière) ; une seule à la fois,
   les autres réduites à « … » au-dessus de la tête (un toucher la fait parler) ; posées dans la zone la plus calme de la
   photo (le haut ou le milieu, jamais le bas des Mini-moi) ; un toucher sur la photo efface toutes les bulles, un second
   les remet.
7. **Où lire quoi** (8 h 28) : la photo montre le moment (le dernier échange, la tête de qui s'installe sur le bord) ; les
   deux derniers messages écrits sont dessous ; « Discussion » ouvre toute la conversation écrite, dans l'ordre. On ne
   clique pas personnage par personnage pour lire.
3. **Répondre = choisir qui parle** : Moi, une de mes attitudes, mon Ange, mon Démon, ou les deux ; l'IA propose ;
   public ou privé ; ma voix. Le Mini-moi choisi vient s'asseoir sur la photo pendant que j'écris.
4. **Lire une discussion comme une messagerie** : une conversation par personne (puces « Avec moi · Fabiano · Teddy ·
   Tout »), bulles à gauche et à droite dans l'ordre, séparateur « Nouveau », « ↩︎ Répondre » sur chaque message, la
   photo en petit en haut qui rejoue le message touché. La conversation publique de deux autres : « Entrer dans leur
   conversation » et « Me prévenir ».
5. **Savoir qu'il y a du nouveau** : la notification (« Le Démon d'Élodie te répond » et sa phrase, un toucher ouvre ce
   message) ; un bandeau rose en haut du fil tant que ce n'est pas lu ; des pastilles (rose = nouveau, or = à toi).
6. **Inviter avec le Mini-moi choisi** (Moi, Moi qui rit, mon Ange, mon Démon), le Mini-moi d'aujourd'hui (plus
   l'ancienne image dans son fauteuil) ; sur le portail, plus de rond derrière.

## 3. Les lots (une PR chacun, fusion dès que la CI est verte)

| Lot | Contenu | État |
| --- | --- | --- |
| F1 | La carte de fil (tête, barre, aperçu des 2 derniers, « Voir la discussion », champ « Réponds à X… ») ; les bulles en verre dépoli dans la photo | codé |
| F2 | Répondre : « Qui répond ? » (moi, attitudes, Ange, Démon) ; Réagir et Ange/Démon dans la barre. Pas encore : « les deux » et l'IA pour une réponse | codé |
| F3 | Lire : conversations par personne, « Nouveau », répondre à un message, entrer dans une conversation publique, bandeau et pastilles | codé (« Me prévenir » avec F5) |
| F4 | Inviter avec le Mini-moi choisi, portail sans le rond | codé |

## 4. Le lot F1 dans le code

- `fil-photos.tsx`, `Carte` : `Auteur` reçoit `sansBulles` ; la carte dessine elle-même les paroles (`paroles` : l'auteur,
  ou son Ange et son Démon ; l'invité affiché avec « + prénom » et ✊ toc toc) : celle qui parle en `.pcm-verre`, les
  autres en `.pcm-pastille-parole` (« … »). Qui parle d'abord : l'invité s'il attend une réponse, sinon l'auteur.
  `useZoneCalme` réduit la photo à 24 × 30 points et pose la bulle en haut ou au milieu, là où ça bouge le moins.
  Un toucher sur la photo (hors boutons et vidéo) efface ou remet les bulles. Les feuilles (S'asseoir, Répondre) gardent
  leurs bulles d'avant pour l'instant (F2).
- La barre `.pcm-barre` : `[data-repondre]` (sur ma photo, répondre à l'invité affiché ; ailleurs, venir s'asseoir),
  `[data-discussion]` (« ≡ Tout lire » en attendant F3), `[data-partager]`, `[data-garder]`. « Suivant › 2/3 » reste
  dessous quand plusieurs se sont assis.
- « À toi de répondre » : sur ma photo, un invité (ni moi, ni mis en scène) sans réponse de ma part ; chez un proche, son
  dernier message est une réponse à moi.

## 5. Le lot F2 dans le code

- Un commentaire (et une réponse de l'auteur) garde `qui` (`ange`, `demon`, `reaction`) et `att` (une attitude connue,
  `attitudeValide`) : `parleRecu` dans `commenter` et `repondre`, route `POST { action: "commenter" | "repondre", qui, att }`.
  Rien = son Mini-moi, comme avant.
- La vue : `CommentaireVue.parle = { qui, rush }` (le rush « calme » de son Ange ou de son Démon, ou celui de l'attitude),
  seulement s'il est tourné ; sinon son Mini-moi.
- `QuiRepond` (feuilles « S'asseoir » et « Répondre ») : Moi, ses attitudes tournées (sauf « parle debout »), Mon Ange,
  Mon Démon ; le choix s'assoit tout de suite sur la photo (`ParleAuBord`). Rien à choisir s'il n'a que son Mini-moi.
- La barre : 😂 Réagir (ouvre la feuille sur « Rit », si son attitude est tournée), 💬 Répondre, 😇😈 Ange/Démon (sur son
  Démon, s'ils sont faits), 📤 Partager, 🪑 Garder une place. « Voir la discussion » passe sous l'aperçu.
- Dans le fil, l'invité ou la réponse de l'auteur s'assoit avec ce rush ; la bulle du Démon est rose sombre, son nom dit
  « son Démon ».

## 6. Le code du lot F4 (inviter avec le Mini-moi choisi)

- `lib/direct/amis.ts` : `MINIS_INVITE` (moi, rit, ange, demon), `NOMS_MINIS_INVITE`, `BandeAnnonceVue.mini`.
- `lib/direct/bande-annonce-serveur.ts` : `minisPourInviter` (moi = rush assis, sinon debout ; rit ; Ange et Démon assis,
  calmes), la fiche garde `mini`, `lireBandeAnnonce` rend le rush choisi (sinon moi, sinon l'ancienne image).
- `GET /api/direct/bande-annonce` : mes Mini-moi qui peuvent inviter ; `POST` reçoit `mini`.
- `feuille-amis.tsx` : « Quel Mini-moi l'invite ? » (`[data-minis]`, `[data-mini]`), la vignette joue le rush choisi.
- `portail.tsx` : le Mini-moi vivant (`RushEnBoucle`), le rond lumineux (`po-anneau`) retiré.
- L'aperçu WhatsApp de l'invitation garde l'image fixe du Mini-moi (une vidéo ne s'y montre pas).

## 7. Le code du lot F3 (lire comme une messagerie)

- `fil-photos.tsx` `ToutLire` devient « Discussion » : puces par personne (`[data-puces]`, `[data-avec]` : « Avec moi »,
  chaque invité, « Tout »), bulles à gauche (les autres) et à droite (moi) dans l'ordre (`[data-messagerie]`, `.pcm-msg`),
  « Nouveau » (`[data-nouveau]`) avant le premier message pas lu, « ↩︎ Répondre » (`[data-repondre-message]`) : sur ma
  photo, répondre à ce message ; chez un proche, revenir m'asseoir (c'est aussi « entrer dans leur conversation »).
- Les nouveaux messages : mes lectures sur le téléphone (`localStorage` `pcm-lu`, la date de la dernière lecture de chaque
  photo ; la première fois, tout est lu). Pastille rose « N nouveaux » (`[data-nouveaux]`) sur la carte, bandeau rose en
  haut du fil (`[data-bandeau-nouveaux]`) qui mène au premier ; or : « À toi de répondre ».
- La notification : « 😈 Le Démon d'Élodie te répond » (`PHRASES_ACTIVITE.photoParSonCote`).
- Pas encore : « Me prévenir » sur la conversation des autres (il faut un abonnement côté serveur).

## 8. Le code du lot F5 (partager la conversation entière)

Décidé le 19 décembre 2026 : un réglage demandé une seule fois, pas un accord à chaque partage.

- `lib/direct/reglage-partage-serveur.ts` : `<h>/reglage-partage.json` { oui } ; `GET/POST /api/direct/reglage-partage`
  (`demander` : un adulte qui n'a pas encore répondu ; un 15-17 ans n'a ni question ni réglage).
- `photo-commentee/reglage-partage.tsx` : la question juste après ma réponse publique (`[data-question-partage]`), la
  ligne de Ma maison (`[data-reglage-partage]`, sous le réglage des scènes).
- `photo-commentee-serveur.ts` `conversationDuPost` : messages publics seulement (les 5 derniers) ; les miens ; un adulte
  qui a dit oui avec son prénom ; sinon une silhouette sans texte ; jamais un 15-17 ans ni un âge inconnu.
- `partage-post-serveur.ts` `changerConversation` (`POST /api/direct/partage-post { id, conversation }`) : seulement mon
  partage, seulement à 18 ans ou plus ; la conversation est relue à chaque ouverture du lien.
- La feuille « Partager » : « 💬 Avec la conversation » (`[data-avec-conversation]`) ; la vidéo s'allonge de 1,2 s par
  message (`CONVERSATION_PARTAGE_MS`) ; la page `/post/<id>` montre les bulles (`[data-conversation]`).

## 9. « Me prévenir » (avec F5)

- `photo-commentee-serveur.ts` `suivrePhoto` (`POST { action: "suivre", id, oui }`) : seulement la photo d'un proche ;
  `photos-commentees/<id>-suiveurs.json` { h } (50 au plus) et `<h>/photo-commentee/suivies.json` (mon fil : `suivie`).
- Un message public sous la photo (commentaire ou réponse de l'auteur) prévient ceux qui suivent (pas celui qui écrit, ni
  l'auteur, ni le destinataire, déjà prévenus ; seulement s'ils sont encore proches de l'auteur) : Activité « a écrit
  dans une conversation que tu suis » (`suivie`), notification « 🔔 X a écrit dans une conversation que tu suis ».
  Un message privé : personne.
- La Discussion d'une photo d'un proche : « 🔔 Me prévenir » / « 🔕 Ne plus me prévenir » (`[data-me-prevenir]`).

