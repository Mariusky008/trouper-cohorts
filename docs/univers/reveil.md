# « Qui te réveille demain ? »

Décidé le 2 janvier 2027. Maquette validée (v3) : https://claude.ai/artifact/VwEkECpWEqFVCxfNVWAqiF. 0 $ : ni IA, ni voix fabriquée.

## 1. L'idée

On choisit l'heure et LE MINI-MOI qui réveille, parmi tous les siens. Chacun a son caractère et son pouvoir, qui arrive si on repousse.
Et un ami peut laisser un mot le soir, avec sa vraie voix : il reste scellé jusqu'au réveil.

Trois entrées, sans nouvel onglet : une place sur le muret de Messages (celui qui réveillera dort à côté de lui, l'heure dessous), « Réveiller
Élodie demain » en tête du « + » d'une conversation, le pouvoir sur la fiche de chaque Mini-moi.

## 2. La limite, dite à l'écran

**Un site ne sonne pas quand il est fermé.** Le réveil sonne parce que la page reste ouverte toute la nuit : l'écran presque noir est gardé
allumé (`wakeLock`), et un souffle inaudible garde le son ouvert (`bruits.ts`, `veiller`). « Bonne nuit » est le toucher qui ouvre le son ; sur
iPhone, `audioSession = playback` le fait entendre même en mode silencieux. L'écran dit de laisser ClikMe ouvert, et de garder son réveil
habituel pour un rendez-vous important. Une vraie alarme, application fermée, demande une appli iPhone / Android.

Donc un réveil réglé = la table de nuit à l'écran. La quitter, c'est « Arrêter le réveil » ; une page rechargée, ou un message lu pendant la nuit, y
revient (`reveilEnRoute`, dans `petit.tsx`). Le muret montre l'heure choisie, jamais une promesse de sonner.

## 3. Ce qui se passe

1. `regle` : l'heure (de cinq en cinq minutes, ou la roue du téléphone), qui réveille, « Essayer son pouvoir ». Un Mini-moi pas encore à lui
   s'essaie aussi, puis « Le garder » (l'achat de `collection.tsx`).
2. `nuit`, puis `sonne` : tout doux, de plus en plus fort pendant une minute ; il dit ses trois phrases en bulles.
3. « Je suis debout » : c'est fini. « Encore 5 minutes » : cinq VRAIES minutes, une sirène, « C'est bon, c'est bon… », puis son pouvoir, une seule fois.
4. Une heure après l'heure dite, il ne sonne plus pour rien.

Gardé sur le téléphone (`clikme-reveil-<jeton>`) ; le serveur ne connaît que l'heure (§ 7). Rien n'appelle le serveur la nuit ; à l'heure dite seulement, la page va chercher les
mots des amis (§ 6).

## 4. Les pouvoirs (`src/lib/direct/mini-reveil.ts`, `src/app/m/reveil/pouvoirs.ts`)

Moi : il se rendort, on le secoue · Ange : le soleil se lève · Démon : une tomate à essuyer · Héros : la couette arrachée · Détective :
l'interrogatoire · Showman : l'entrée en scène · 80 ans : il fait répéter · Bébé : à bercer · Zombie : à repousser · Diva : l'écran éclate ·
Super : il casse le bouton.

Ils se jouent sur la simple image de chacun, avec la bouche et les yeux du live (`MiniQuiParle`) : aucune vidéo. Un pouvoir rend toujours la main
(la tomate s'essuie d'un coup au bout de 9 s).

## 5. Les lots

- **Lot 1, codé** : son réveil, la place sur le muret, les onze pouvoirs. `MuretDesAmis` a maintenant `places` : chaque chose à côté de lui y est un
  `button.pm-siege` (le rendez-vous de 21 h s'y pose aussi).
- **Lot 2, codé** : réveiller un ami (§ 6).
- **Lot 3, codé** : le pouvoir sur la fiche de l'onglet Mini-moi, la notification en secours (§ 7).

Essai : `scripts/navigateur/mini-reveil.mjs`. PAS vérifié : une vraie nuit, sur un vrai iPhone.

## 6. Réveiller un ami (lot 2)

`src/app/m/reveil/ami.tsx` (l'écran et la carte), `src/lib/direct/mini-reveil-serveur.ts`. C'est un message de la conversation (`quoi: "reveil"`).

1. **Le soir**, en tête du « + » : « Réveiller Tom demain ». Un de SES Mini-moi à soi, puis un mot (120 lettres) ou sa vraie voix. Un seul mot en
   attente par ami : le nouveau remplace l'ancien. « Changer » et « Retirer » tant que l'autre dort.
2. **Scellé.** Celui qui dort voit « Lina te réveille demain », jamais ce que ça dit : le serveur ne lui donne ni les mots ni la voix (pas seulement
   caché à l'écran). Elle voit son propre mot. La tête de l'ami se pose sur la place du réveil.
3. **Le matin**, `mes-reveils` ouvre tous les mots : chaque ami à son tour, avec SON Mini-moi et, pour une voix, la bouche qui la suit. On repousse : le
   pouvoir est celui du Mini-moi de l'ami. Une page rechargée les redit pendant 20 minutes, tant qu'il n'est pas debout.
4. **Debout** : trois réponses toutes prêtes par ami (de simples messages), ou « Plus tard ». L'ami voit s'il a repoussé, et qu'il s'est levé.
5. Il ne règle pas de réveil : au bout de 20 h, le mot s'ouvre tout seul dans la conversation (`SCELLE_MS`).

Les droits sont ceux des vocaux : entre un adulte et un mineur, des mots, pas de voix. Sans réseau le matin, c'est son propre Mini-moi qui réveille.
Une notification part le soir à celui qui dort (« Lina te réveille demain »).

Essai : `scripts/navigateur/mini-reveil-ami.mjs`.

## 7. L'onglet Mini-moi, et la notification en secours (lot 3)

- La fiche de chaque Mini-moi (`DePres`, `collection.tsx`) dit son pouvoir au réveil : « Essayer » le joue tout de suite (même s'il n'est pas
  encore à soi), « Réveiller un ami » ouvre l'écran du § 6 avec lui.
- **La page s'est fermée pendant la nuit** : une notification part une minute après l'heure, sur les téléphones qui les ont acceptées. Une ligne par
  réveil réglé (`clik_mini_reveils`) ; la page qui sonne l'efface. La base compte les minutes et n'appelle `/api/cron/mini-reveils` QUE si un
  réveil est dû : Vercel n'est jamais réveillé chaque minute (le site a déjà été mis en pause pour ça).
- **À faire une fois, à la main** : passer `supabase/migrations/20270102140000_clik_mini_reveils.sql` dans Supabase (SQL Editor). Sans elle, tout
  marche, sauf cette notification.
