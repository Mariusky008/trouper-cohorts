# 👯 Inviter, ajouter un ami, partager le post — par sa figurine, partout

## D'où ça vient

Le 17 décembre 2026, le propriétaire : « il faut que partout on ait : Inviter des amis ou ajouter des amis et partager
le post […] sur la page Figurines il faut aussi qu'on puisse partager le post de la même manière très originale sur
WhatsApp. Quant à inviter des amis ou ajouter des amis, il faut là aussi que ce soit notre figurine qui le fasse et que
ce soit super original. » Le partage des bons plans (`bons-plans.md`, vidéo de 8 s) est « parfait » : il sert de modèle.

- Maquette cliquable (canvas Design) : https://claude.ai/artifact/W7QvwAuGKRmHnqPsm3x8vi
- **Validée le 17 décembre 2026 à 13 h 29** (carte « Valider, coder AM1 à AM7 »).
- Le même jour à 17 h, il trouve l'invitation WhatsApp trop « carte de vœux » et propose une **bande-annonce** (univers
  violet et rose néon, portail, sa figurine qui accueille, la chaise à son prénom, la silhouette, le selfie, la première
  rencontre). Écrans 1 à 4 refaits (v2) : ses répliques sont celles de l'inviteur (bulles BD ou sa vraie voix), sa
  figurine bouge avec ses rushes déjà tournés (marche, montre du doigt, rit), pas d'éditeur d'apparence (le selfie).
  La v2 attend sa validation avant AM2 et AM3.

## Ce qui est décidé

- **Partout** : « 👯 Amis » en haut de chaque onglet ; « ＋ Ajouter » sur chaque figurine qu'on croise ; « 📤 Partager »
  sous chaque post 🌍. « Envoyer le moment » (Découvrir) et le partage des bons plans ne changent pas.
- **Un seul lien** : celui de ma table (`lien-ajouter-proche.ts`, lot L3 du menu à 4). L'ouvrir rend proches tous les deux
  (liste d'amis et messagerie) et fait asseoir à ma table. L'invité sans figurine garde l'invitation le temps de la créer
  (`MEMOIRE_INVITATION`) ; AM3 la fait aussi suivre dans l'adresse de l'inscription (WhatsApp puis Safari : rien ne se perd).
- Jamais de voix de synthèse ; jamais une phrase mise dans la bouche de quelqu'un d'autre ; jamais de chiffre inventé.
- 15-17 ans : ＋ Ajouter et « Tope là » seulement entre 15-17 ; le partage hors de ClikMe des répliques d'un autre
  demande son accord (« non » par défaut pour les 15-17) ; seulement les posts 🌍.

## Les lots

| Lot | Quoi | État |
| --- | --- | --- |
| AM1 | « 👯 Amis » en haut de chaque onglet (à côté de 🛎️ et 💬) ; la feuille : ma figurine « On ramène qui ? », 🪑 Inviter (son prénom, WhatsApp, SMS, copier ; le prénom part dans le lien `?pour=`), ✊ Ajouter (le même lien), 📲 Il est à côté de toi (ma figurine et une pancarte avec le code du lien). `feuille-amis.tsx`, `lib/direct/amis.ts`, `scripts/verifier-amis.mjs` | fusionné (#598) |
| AM2 | Inviter en bande-annonce (v2 validée le 17/12, couleurs ClikMe, 0 €) : son prénom en néon sur la chaise, les 5 répliques de ma figurine (réécrivables, bulles BD, filtre des mots, 20 invitations par jour), gardées 60 jours (`bande-annonce/<id>.json`) ; le lien `/bande/<table>/a/<id>` et son aperçu WhatsApp (la chaise à son prénom, ma figurine). `bande-annonce-serveur.ts`, `api/direct/bande-annonce`, `app/bande/[id]/a/[ba]`. Sa vraie voix sur les répliques : plus tard | fusionné (#601) |
| AM3 | Le portail sans compte `/bande/<table>/a/<id>` (`portail.tsx`) : 6 temps (le portail « on t'attend », il arrive, la chaise à son prénom, « ENTRER DANS SON UNIVERS », son vrai dernier post avec « ta place » au bord, la silhouette sur la chaise et « 📸 Crée ta figurine pour lui répondre »), ≈ 11 s seuls puis au toucher, Passer, ↺ Revoir, calme avec « moins d'animations ». Le post : une photo à lui de moins de 30 jours, sa phrase seule (`dernierPostPourInvite` ; ouvert aussi aux 15-17 ans depuis le 19 décembre 2026, décision du propriétaire). L'invitation suit l'inscription dans l'adresse (`/univers/figurine?invite=` puis « Rejoindre ta place »). La figurine qui marche/rit : son image animée (ses rushes plus tard) | fusionné (#604) |
| AM4 | Ajouter : ＋ sur la figurine de qui s'est assis sur ma photo (pas encore proche, même tranche d'âge) → feuille « toc toc » (ma figurine à sa porte, mots proposés, 20 par jour) ; côté reçu, la porte qui frappe à l'ouverture de l'appli, « ✋ Tope là » (proches des deux côtés) ou « Pas maintenant » (silencieux). `toc-toc-serveur.ts`, `api/direct/toc-toc`, `toc-toc.tsx` | fusionné (#599) |
| AM5 | Face à face (👯 Amis › 📲 À côté de toi) : ma figurine en grand qui tient la pancarte (le code de ma table) ; mon téléphone guette mes nouveaux proches (toutes les 5 s, 3 min au plus, `GET /api/direct/toc-toc?face=1`) et fait « TOPE LÀ ! » avec sa figurine dès qu'il a scanné ; « 📷 Scanner le sien » : le lecteur de codes du navigateur (Android), sinon l'appareil photo du téléphone (iPhone) ; seuls les liens `/bande/…` de ClikMe s'ouvrent (`lienScanne`) | fusionné (#605) |
| AM6 | 📤 Partager le post (décidé le 18/12 : seulement MES posts avec une photo, avec MA phrase ; les réponses des autres restent dans ClikMe ; les 15-17 ans partagent aussi leurs propres posts, pour le moment). « 📤 Partager » sous mes posts du fil Figurines (pas sur une phrase sans photo, un moment de vidéo, un ami mis en scène) → feuille (`partager-post.tsx`) : le partage gardé 60 jours, 20 par jour (`partage-post/<id>.json` : la photo, ma table ; ma phrase relue à chaque ouverture, retirée = lien mort), la vidéo de 8 s faite sur le téléphone (`video-du-post.ts` : ma photo, ma figurine qui s'assoit au bord, ma bulle, « TA PLACE ? » qui brille, la fin ; muette), puis WhatsApp (le lien), 📲 Story, ⬇︎ Garder, 🔗 Copier. Aperçu WhatsApp : ma photo, ma figurine, « TA PLACE ? » (`app/post/[id]/opengraph-image.tsx`). `partage-post-serveur.ts`, `api/direct/partage-post`. Les trois conteurs et sa voix : plus tard | fusionné (#623) |
| AM7 | La page sans compte `/post/<id>` (`/p/` est déjà le lien court de l'Espace Pro) : ma photo, ma figurine assise au bord avec ma phrase en bulle, une place libre qui brille, « 📸 Crée ta figurine pour t'asseoir » ; l'invitation suit jusqu'à ma table comme l'invitation (`MEMOIRE_INVITATION`, `/collection?bande-amis=<table>#groupes`) ; avec une figurine, « 🪑 M'asseoir à côté de … » la rejoint tout de suite. `app/post/[id]`, essai `scripts/navigateur/partage-post.mjs` | fusionné (#623, avec AM6) |
