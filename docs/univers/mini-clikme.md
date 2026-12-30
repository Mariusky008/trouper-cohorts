# De l'avis à l'appli simplifiée (« Le petit ClikMe »)

Décidé par le propriétaire les 22 et 23 décembre 2026, codage demandé le 23 décembre à 9 h 24. Maquette validée écran par
écran, 57 écrans, un parcours cliquable (« Essaie ici ») : https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW. Les numéros
entre parenthèses, « (15) », sont ceux de la maquette. **Pour tout ce qui part d'un avis chez un pro, ce cahier l'emporte
sur `clikme-pro.md` § 12.10 (côté client).** L'appli actuelle (`/collection`) ne change pas.

## 1. L'idée en trois phrases

Un client laisse son avis chez un pro et repart avec **son Mini-moi**. Il joue avec sur une version très simple de ClikMe :
un lien, trois onglets (**Jouer, Messages, Moi**), pas de compte, pas de fil, pas de profil public. Pour débloquer la
suite il **fait venir un ami chez le pro**, revient lui-même, ou paie : le pro gagne des clients.

## 2. Les règles qui ne bougent pas

- **Très visuel, très peu de texte.** Une idée par écran. Pas d'émoji en guise d'icône : des tracés simples.
- La bulle est **juste au-dessus de la tête** de celui qui parle, avec sa pointe.
- On dit « Mini-moi », jamais « figurine » ; jamais le mot « exemple » ; jamais de voix de synthèse pour un client.
- **L'avis est libre** : le Mini-moi est offert quelle que soit la note, jamais « mets 5 étoiles ».
- La ville est **celle donnée à l'inscription** : partout où l'on dit « commerçants de… », c'est elle.
- Le selfie n'est jamais gardé : les autres rôles partent du Mini-moi déjà fait.
- L'adresse d'un petit ClikMe est secrète (jeton long) ; elle ne part ni chez Stripe, ni dans un partage.
- « Tout effacer » marche à tout moment et efface vraiment (images, messages, souvenirs, coordonnées).

## 3. Le parcours

### 3.1 Chez le pro (1 à 6 bis)

1. L'invitation du pro, sa place vide (déjà codée).
2. **Il choisit son rôle avant le selfie** : Moi, mon Ange, mon Démon, mon Héros, mon Détective, mon Showman (des
   costumes sans visage). Une seule image payée, dans ce rôle.
3. Son selfie et son accord. 4. Ses étoiles et ses mots, pendant que son Mini-moi se prépare. 5. Sa vidéo.
6. **« Garder mon Mini-moi »** : prénom, téléphone, ville, et une case à part pour les cadeaux du commerce.
6 bis. **« Tu veux bien jouer pour d'autres commerçants de <sa ville> ? »** Non / Oui, à partir de 18 ans.

### 3.2 La place réservée (7 à 13)

Il a 3 places à offrir par WhatsApp. Il envoie **lui-même** ; jamais nous, jamais son répertoire. L'ami réserve (selfie,
prénom, téléphone, case des offres facultative) ; son Mini-moi l'attend, endormi, **au comptoir** ; il scanne le QR sur
place, le réveille et entre dans la scène. Alors seulement, celui qui l'a invité **ouvre un cadenas**. Le pro voit : avis,
amis invités, places réservées, venus au comptoir, et « Aurélia est venue grâce à Kilian ». Ce sont de vrais comptes.

### 3.3 Jouer (14 à 29)

**Refait le 26 décembre 2026 : l'onglet s'appelle « Créer », voir `album.md` § 33, qui l'emporte.**

- L'accueil (15) : « Salut Kilian, qui joue ? », son Mini-moi parle, ses six rôles (cadenas), ses trois mouvements.
- « Qu'est-ce que tu veux faire ? » (16) : une photo, une vidéo, la vidéo du jour, une pensée, une question, deux choix ;
  et trois idées à ouvrir : une balade (un mouvement), Ange et Démon, Double Verdict (avoir les deux).
- La scène (17 à 19) : dans la photo, sur le bord, avec un ami. Il écrit ce que dit son Mini-moi ou **le dit avec sa
  vraie voix**. « Changer » de Mini-moi à tout moment (20). Le badge « Offert par <le pro> » reste en haut à droite.

### 3.4 Avec les Mini-moi de ses amis (30 à 41)

- « Mes amis » à côté de « Mes Mini-moi ». Deux amis au plus par scène. On n'y voit que ce qu'ils prêtent.
- **La surprise** : il écrit tout ce que dit le Mini-moi de son ami, sans lui demander. L'accord, c'est d'avoir prêté.
  L'ami la découvre **en premier** (lien WhatsApp à l'image floutée, ou accueil), puis « Me venger », « Partager » ou
  « Retirer ». **Tant qu'il ne l'a pas vue, l'auteur ne peut pas la partager partout** ; retirée, elle disparaît.
- « Prêter mes Mini-moi » (41) : un interrupteur par Mini-moi, et un pour « Les commerçants de <sa ville> ».

### 3.5 Messages et Moi (42 à 46)

> La suite de ces deux onglets (l'album, le lien public, la conversation à trois, le compte) : `album.md`, cahier du
> 23 décembre 2026, pas encore codé. Ce qui suit est ce qui est en ligne.

- **Messages** : les discussions en scènes et les notifications au même endroit, une pastille sur l'onglet.
- **Moi** : son Mini-moi et ses **souvenirs**. Chaque scène en devient un (lieu, amis, phrase, date). Les souvenirs ne s'achètent jamais.

### 3.6 Un commerçant cherche un figurant (47 à 51)

Côté pro, « Trouver un figurant » : Mes clients / Tout <sa ville>, recherche par prénom. Seuls apparaissent ceux qui ont dit
oui. Il montre la scène et la phrase exacte ; le client reçoit la demande dans Messages : **Oui ou Non, à chaque fois**.
Sans réponse, c'est non. Majeurs seulement. Pas de cachet.

### 3.7 Ouvrir un cadenas (52 à 55)

**L'écran est refait depuis le 26 décembre 2026 (`album.md` § 33) ; les règles et les prix restent.**

| Façon | Prix | Règle |
|---|---|---|
| Un ami vient au comptoir | gratuit | toujours en premier, un cadenas par ami venu |
| Je reviens au comptoir | gratuit | un cadenas par semaine au plus |
| Tout de suite | **2,99 €** le trio ; **12 crédits** le reste | (tout en crédits depuis le 28 décembre 2026, `album.md` § 22 ter) ce qui manque du trio (lui, son Ange, son Démon) en euros ; un autre Mini-moi, **ou** un mouvement, 12 crédits ; **40** tous ceux qui restent, quand il y gagne ; à vie |

Prix TTC. Avant de payer : « J'ai 18 ans ou plus » ou « Un parent est d'accord », et une case obligatoire
(il le veut tout de suite et perd son délai de 14 jours). Payé, un e-mail le confirme avant que rien se fabrique.

### 3.8 Arriver par clikme.fr, sans avis (23 décembre 2026)

Le Mini-moi n'est offert que par l'avis chez un pro. Par clikme.fr, le trio coûte **2,99 €** (décidé par le propriétaire, § 3.11).

1. `/m` (`src/app/m/entree.tsx`) : ce téléphone a déjà un Mini-moi, il est chez lui. Sinon « Créer mon Mini-moi » ou « J'ai déjà
   un Mini-moi ».
2. Son selfie, son prénom et sa ville, puis le paiement (mêmes règles qu'un cadenas : âge, case, e-mail). Avant de
   payer, le selfie reste sur le téléphone.
3. Payé, son Mini-moi se fabrique (`naissance.tsx`, `mini-naissance-serveur.ts`) : une image, puis le selfie est effacé ; son Ange et son Démon suivent tout seuls. Raté, il
   recommence sans repayer (six fois au plus). Selfie perdu (payé dans un autre navigateur) : on le lui redemande.
4. L'e-mail du paiement devient celui de son compte, s'il n'en garde pas déjà un autre : il se retrouve par un code.

Sans commerçant : pas de place à garder pour un ami (il faut un comptoir). Un avis chez un pro ouvre tout.

### 3.9 Les codes gratuits (24 décembre 2026)

Le propriétaire crée ses codes dans `/admin/humain/codes`, les envoie (WhatsApp ou copier : le lien `/m?code=…` a le code dedans)
et voit lesquels ont servi. Un code offre ce que 2,99 € achètent (le trio, un autre Mini-moi ou un mouvement), **une seule fois** ; pas le lot des six.
On le tape sur l'écran de paiement (« J'ai un code »), ou on y colle tout le message reçu : le code y est retrouvé. Vérifié, 0 €, sans Stripe, ni âge ni délai à accepter. `mini-codes-serveur.ts`.

**Plusieurs types** (26 décembre 2026, Marius : « donner différents types de crédit, pour 2 euros, pour 2,99 euros ») : en créant un code,
il choisit le trio (2,99 €), un film (1,50 €), un film en haute qualité (2,25 €), trois films (4,50 €) ou un autre nombre de crédits, et voit avant de
créer ce que ça lui coûtera chez Google. Un code de crédits se tape là où on les achète (`album.md` § 22). Les codes des commerçants sont à
part, onglet « Pros » (`clikme-pro.md` § 12.14).

**Un seul code pour plusieurs personnes** (27 décembre 2026, Marius, pour offrir des Mini-moi depuis la présentation aux
investisseurs : « 30 au total, après ça redevient payant »). En créant un trio, il coche « Un seul code pour plusieurs personnes » et
dit combien (100 au plus). Chacun a son trio, une fois ; toutes les places prises, l'écran revient à 2,99 €. L'admin montre qui s'en est
servi ; supprimer le code arrête tout de suite les places restantes. Une place = un fichier numéroté de `mini/_codes-places/<CODE>/`, posé
sans jamais écraser : deux personnes au même instant n'ont pas la même.

### 3.10 Les aperçus des liens (24 décembre 2026)

Marius, sur l'aperçu WhatsApp de son lien : « le design qui est pas bon du tout » (le fantôme, « votre commerce en direct »).
Chaque lien montre maintenant une scène : un décor, les Mini-moi assis, une bulle juste au-dessus d'une tête, et un titre qui dit
ce qu'on y trouve. Rien n'est généré : les images existent déjà.

- **Le lien à garder pour moi** : son Mini-moi en grand, « Chut, ce lien est à moi ! ». Ni son prénom, ni sa ville.
- **Les autres** : le code gratuit, la place réservée (une place vide), l'avis, l'employé, le client invité, le message d'un pro,
  clikme.fr et pro.clikme.fr. Toute page qui n'a pas le sien prend celui de l'accueil.
- Le dessin : `src/lib/og/scene-partage.tsx` ; qui est assis : `partage-serveur.ts` ; les balises : `partage.ts` (`metaPartage`) ;
  l'image : `/api/mini/apercu`. Essai : `scripts/navigateur/mini-apercus.mjs`.
- WhatsApp garde l'aperçu d'un message déjà envoyé : le nouveau se voit en renvoyant le lien.

### 3.11 Le trio à 2,99 € (24 décembre 2026)

Marius : « pour 2,99 euros […] offrir l'ange mais aussi le démon et le normal ». Un paiement (ou un code) ouvre **lui, son Ange et
son Démon**, avec un seul selfie : trois images, ≈ 0,15 $.

- **Par clikme.fr** : plus de rôle à choisir. Le premier naît du selfie ; les deux autres se font à partir de lui pendant qu'il le
  découvre, même s'il ferme la page. Raté, le droit lui reste : il l'ouvre plus tard.
- **Après un avis chez un pro** : un seul offert, au choix ; les deux autres ensemble pour 2,99 €.
- **Héros, Détective, Showman, mouvements** : 12 crédits chacun (2,99 € jusqu'au 28 décembre 2026).
- **Ceux d'avant** : `/admin/humain/codes` dit combien n'ont pas leur trio et ce que coûteraient les images. Le propriétaire
  appuie sur « Leur offrir » ; rien ne se fabrique avant que chacun les ouvre (`mini-trio-serveur.ts`).
- Le code : `TRIO`, `lotDe`, `nomLot` (`mini-clikme.ts`), `fabriquerRoles` (`mini-places-serveur.ts`).

**Offert aux 50 premiers (29 décembre 2026)** : tant qu'il reste une place, l'entrée de `/m` donne le trio sans écran de paiement, puis une place
pour un ami. Tout est dans `docs/accueil.md`, « 29 décembre 2026 » (`CLIKME_PREMIERS`, `0` pour l'arrêter).

### 3.12 Les Mini-moi pour rire (26 décembre 2026)

Quatre de plus, à part des six, dans la galerie : « Moi à 80 ans » (en survêtement : lunettes, nœud papillon et canne sont refusés par
Google, trop près d'un film connu), « Moi bébé », « Zombie du lundi », « Moi en diva ». Prix du propriétaire (8 et 28 crédits depuis le 28 décembre 2026) : **1,99 € un seul, 6,99 €
les quatre**.

- **L'essai** : gratuit, un jour, UN seul des quatre par personne, une fois (≈ 0,14 $ : une image et une vidéo) ; trente par jour pour toute
  l'appli. `par: "essai"` avec sa `fin` : passé ce moment, `lireCarnet` le retire de `c.roles` ; ses fichiers restent, et le garder ne
  refabrique rien. `c.essaiRire` se souvient qu'il l'a eu.
- **Son numéro** : la seule chose qu'il sait faire (`numero`, 3 s, filmé une fois). Il le joue en arrivant, quand on le touche, dans une
  conversation, et à la place des réactions des vidéos du jour.
- **Où ils ne sont pas** : ni dans les 40 crédits des six, ni derrière un cadenas gagné, ni au choix chez le pro, ni pour le tout premier. Celui
  d'un essai ne se prête pas. Dans « Moi », il ne se filme pas en plus : c'est son image.

Code : `RIRE_MINI` (`mini-clikme.ts`), `mini-rire-serveur.ts`, `PourRire` (`ouvrir.tsx`). Essai : `mini-rire.mjs`.

## 4. La technique

- **Interrupteur** : `MINI_OUVERT` (`mini-clikme.ts`), allumé le 23 décembre 2026 sur le oui du propriétaire, pour son
  essai. Éteint (`false`), la page de l'avis redevient celle d'avant et `/m/…` répond 404.
- **Adresses** : `/m/<jeton>` (son petit ClikMe), `/m/place/<jeton>` (la place réservée), `/m/surprise/<jeton>`,
  `/m/comptoir/<jeton du pro>` (le QR), `/m/paye` (retour de Stripe). Route : `/api/mini`.
- **Rangement**, dans le seau privé, comme ClikMe Pro (aucune migration) : `mini/<id>/carnet.json` (lui, ses rôles, ses
  cadenas, ses amis), `mini/<id>/roles/<rôle>/`, `mini/<id>/scenes/<id>/` ; les liens sous `mini/_liens/` (seulement
  l'empreinte du jeton).
- **La scène** (`mini-scene.ts`, `src/app/m/[jeton]/scene.tsx`) est dessinée dans un canvas du téléphone, en 1080 × 1350 : ce
  qu'il voit est l'image exacte qu'il partage, 0 $. Partagée, elle devient un souvenir (30 par jour, 500 en tout), avec de
  quoi « Refaire la même ». Sa photo ne quitte son téléphone que dans l'image finie. 
- **Le clip** (`src/app/m/film.ts`) : avec sa voix (10 s au plus) ou sa vidéo (15 s au plus), le téléphone filme lui-même le
  canvas : 0 $, rien n'est envoyé. Sa voix et sa vidéo restent sur son téléphone ; le souvenir ne garde que l'image. Un
  téléphone qui ne sait pas filmer ne voit pas « Le dire avec ma voix ». Pas de voix dans une surprise à un ami (une image).
- **Les mouvements** (`mini-mouvement-serveur.ts`, `src/app/m/marche.ts`) : un cadenas gagné ou 12 crédits en ouvre un, avec le
  Mini-moi qui joue à ce moment-là. Une image debout et une vidéo de 3 s sur fond vert (≈ 0,14 $) ; « À reculons » est « Il
  court vers toi » à l'envers, la même vidéo. Raté, le cadenas revient ; huit fabrications au plus par personne.
- **La vidéo du jour** : retirée de « Créer » le 26 décembre 2026, elle est dans Messages (`album.md` § 30).
- **Les places** (`mini-places-serveur.ts`) : trois à la fois chez le dernier pro où il est passé. Le Mini-moi de l'ami est
  pris dans le pack du pro (une image, pas de rush) ; un ami qui a déjà son petit ClikMe vient avec le sien (rien ne se
  fabrique). Un ami ne compte que s'il ne connaissait pas encore ce pro. Les cadenas gagnés se comptent (amis venus, moins
  les rôles ouverts grâce à eux), ils ne s'écrivent nulle part. Le QR du comptoir remplace celui de l'invitation chez le
  pro : sans Mini-moi sur le téléphone, il mène à l'invitation.
- **Ouvrir en payant** (`mini-achat-serveur.ts`) : Stripe Checkout, sans webhook. La commande garde le numéro de la session :
  payé puis la page fermée, son achat l'attend à sa visite suivante. Chaque Mini-moi payé se fabrique quand il l'ouvre. « Tous
  ceux qui restent » ne se propose que si c'est moins cher (quatre ou cinq). Revenir au comptoir : un autre jour que la
  première fois, et une semaine après le dernier cadenas gagné ainsi.
- **Le figurant** (`mini-figurant-serveur.ts`) : au oui, il entre dans l'épisode spectacle comme un client guest
  (`serie-pro-invites.ts`), donc un par semaine en tout ; son Mini-moi est copié, rien ne se fabrique. Il dit la phrase validée
  une seule fois, mot pour mot (`phrasesDesFigurants`), quoi qu'écrive la salle d'écriture. Cinq demandes par semaine au plus,
  une seule par personne ; sans réponse avant la sortie de l'épisode, c'est non ; il peut se retirer après.
- **Les amis** (`mini-amis-serveur.ts`) : on devient amis quand l'invité arrive au comptoir, ou en ouvrant le lien d'une place
  chez un pro qu'on connaît déjà (la place reste libre). Rien n'est prêté sans un oui ; pour surprendre, il faut soi-même
  prêter un Mini-moi. Une surprise est rangée une fois (`mini/_surprises/`), avec son image floutée : l'auteur ne reçoit
  l'image nette que lorsque tous l'ont vue. Retirée, ou l'ami quitté, elle disparaît des souvenirs des deux. Les messages
  se relisent toutes les 20 secondes quand la conversation est ouverte. **Pas de notification qui sonne** : on prévient sur WhatsApp, une pastille
  attend sur l'onglet Messages.
- **Coûts** : un client ≈ 0,14 $ (une image, un rush), comme aujourd'hui, dans le pack du pro. Un rôle ouvert ≈ 0,07 $
  (une image) ; un mouvement ≈ 0,14 $. Une scène = 0 $. Rien ne part sans cadenas ouvert.
- **Le lien n'est pas envoyé par SMS** (payant, aucun envoi serveur aujourd'hui) : il s'ouvre tout de suite, le téléphone
  le garde, et « M'envoyer mon lien » l'envoie sur son propre WhatsApp.
- **Essais** : `scripts/navigateur/mini-clikme.mjs` (MC1), `mini-scene.mjs` (MC2), `mini-places.mjs` (MC3), `mini-achat.mjs`
  (MC4), `mini-amis.mjs` (MC5), `mini-figurant.mjs` (MC6), `mini-clip.mjs` et `mini-balade.mjs` (MC7), sur le faux Supabase, aucune génération payante en CI.

### 4 bis. Les comptes, dans l'admin (26 décembre 2026)

`/admin/humain/comptes` (`src/lib/direct/comptes-serveur.ts`), à côté des codes gratuits : les Mini-moi, les séries de ClikMe Pro et
les comptes de l'ancienne appli. Le propriétaire en protège, libère un e-mail (le compte garde tout), ou efface ceux qu'il coche,
après confirmation. Les deux Mini-moi aux crédits offerts sont protégés d'office. Pour un pro, l'abonnement s'arrête chez Stripe
d'abord ; si Stripe ne le confirme pas, rien n'est effacé. Un commerce déjà client de ClikMe garde sa page. Rien n'est remboursé ici.
« Remettre à zéro » ne vide plus que l'ancienne appli. Essai : `scripts/navigateur/comptes.mjs`.

## 5. Les lots

| Lot | Contenu | Écrans | État |
|---|---|---|---|
| **MC1** | Le rôle avant le selfie, garder son Mini-moi, la question du figurant, `/m/<jeton>` : Jouer (six rôles), Moi | 1 à 6 bis, 15, 44 | codé (interrupteur éteint) |
| **MC2** | « Qu'est-ce que tu veux faire ? » (photo, pensée, question, deux choix, Ange et Démon), la scène dans la photo ou sur le bord, partager, les souvenirs | 16 à 18, 20, 24 à 26, 28, 46 | codé |
| **MC3** | La place réservée, le comptoir, le cadenas gagné et le rôle qui se fait, les chiffres du pro | 7 à 13, 21 | codé |
| **MC4** | Les trois façons d'ouvrir, revenir au comptoir, le paiement | 52 à 55 | codé |
| **MC5** | Mes amis, prêter, la surprise, Messages | 30 à 43 | codé |
| **MC6** | Le figurant : la recherche du pro, la demande, Oui / Non | 41, 47 à 51 | codé |
| **MC7** | Une vidéo, les mouvements, la balade, Double Verdict, la vidéo du jour, la voix | 22, 23, 27, 29 | codé |

MC1 à MC4 sont dans la même PR (#667, un commit et un essai par lot) ; ensuite, un lot = une PR et son essai. L'interrupteur s'allume quand MC1 à MC4 sont en ligne et que le propriétaire l'a essayé.

## 6. Les règles décidées par le propriétaire (23 décembre 2026)

- **L'image d'un client chez un autre commerçant** (MC6) : oui si le client est d'accord. Son Oui à chaque scène, majeurs seulement.
- **L'achat par un mineur** (MC4) : oui avec l'accord d'un parent, demandé avant de payer et gardé avec la commande. C'est une
  déclaration, pas une preuve : un parent qui conteste peut faire annuler l'achat, on rembourse.
- **Les 14 jours** (MC4) : pas de rétractation, le Mini-moi se fabrique tout de suite. La loi (code de la consommation,
  L. 221-28, 13°) y met trois conditions : sa demande, il reconnaît perdre ce droit, et une confirmation écrite avant la
  fabrication. D'où la case et l'e-mail (`confirmerParEmail`) ; sans e-mail parti, il garde ses 14 jours.

Les règles de la CNIL sur le parrainage sont suivies : l'ami est invité par le client lui-même.

## 🔄 L'appli se met à jour toute seule (30 décembre 2026)

Une page restée ouverte gardait l'ancienne version. En y revenant, le petit ClikMe demande la version en ligne (`/api/mini/version`) ; si elle a
changé, il se recharge et rouvre le même onglet. Seulement depuis Messages, Mini-moi ou Moi, sans rien d'ouvert ni d'écrit : jamais dans une
conversation, un live, « Créer », une création ou un paiement. Une fois par version. Le code : `src/app/m/a-jour.ts` ; l'essai : `mini-a-jour.mjs`.
