# « Qui te réveille demain ? »

Décidé le 2 janvier 2027. Maquette validée (v3) : https://claude.ai/artifact/VwEkECpWEqFVCxfNVWAqiF. 0 $ : ni IA, ni voix fabriquée.

## 1. L'idée

On choisit l'heure et LE MINI-MOI qui réveille, parmi tous les siens. Chacun a son caractère et son pouvoir, qui arrive si on repousse.
Ensuite (lot 2), un ami peut laisser un mot le soir, avec sa vraie voix : il reste scellé jusqu'au réveil.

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

Gardé sur le téléphone seulement (`clikme-reveil-<jeton>`). Rien n'appelle le serveur la nuit.

## 4. Les pouvoirs (`src/lib/direct/mini-reveil.ts`, `src/app/m/reveil/pouvoirs.ts`)

Moi : il se rendort, on le secoue · Ange : le soleil se lève · Démon : une tomate à essuyer · Héros : la couette arrachée · Détective :
l'interrogatoire · Showman : l'entrée en scène · 80 ans : il fait répéter · Bébé : à bercer · Zombie : à repousser · Diva : l'écran éclate ·
Super : il casse le bouton.

Ils se jouent sur la simple image de chacun, avec la bouche et les yeux du live (`MiniQuiParle`) : aucune vidéo. Un pouvoir rend toujours la main
(la tomate s'essuie d'un coup au bout de 9 s).

## 5. Les lots

- **Lot 1, codé** : son réveil, la place sur le muret, les onze pouvoirs. `MuretDesAmis` a maintenant `places` : chaque chose à côté de lui y est un
  `button.pm-siege` (le rendez-vous de 21 h s'y pose aussi).
- **Lot 2** : réveiller un ami depuis le « + » (texte ou vraie voix, scellé jusqu'au réveil). Mêmes droits que les vocaux. L'heure reste à celui qui dort.
- **Lot 3** : le pouvoir sur la fiche de l'onglet Mini-moi ; une notification à l'heure, en secours. L'horloge sera dans la base (`pg_cron`), qui
  n'appelle le site que si un réveil est dû : Vercel n'est jamais réveillé chaque minute (le site a déjà été mis en pause pour ça).

Essai : `scripts/navigateur/mini-reveil.mjs`. PAS vérifié : une vraie nuit, sur un vrai iPhone.
