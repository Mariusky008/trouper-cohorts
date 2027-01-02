# 3 minutes avec quelqu'un

Maquette validée puis « on code » du propriétaire, le 2 janvier 2027 : https://claude.ai/artifact/Rb2Cb7iUKboNyHDwtzX4gb (v2). Se faire des
amis sans montrer sa tête : chaque soir à 21 h, un inconnu s'assoit à côté de toi, vous vous parlez trois minutes de vive voix derrière vos
Mini-moi, puis chacun dit en secret s'il veut continuer. De l'amitié, pas de la drague. Aucune IA, 0 $.

**État : en ligne, FERMÉ AU PUBLIC** (`TROIS_OUVERTES` dans `src/lib/direct/mini-trois.ts`). Ce qu'il faut avant d'ouvrir : § 7.

## 1. L'essayer

`/m/<jeton>?minutes=1`, une fois sur chaque téléphone, avec deux Mini-moi différents (les six premiers à l'ouvrir seulement). En essai, on
n'attend pas 21 h, on peut recommencer autant qu'on veut, et on peut retomber sur la même personne. Un signalement, lui, compte pour de
vrai : on le relit dans `/admin/humain/signales`.

## 2. Où c'est

Pas de nouvel onglet : une place vide sur le muret de Messages, juste après « Moi », éclairée par la lune. Elle dit « Ce soir, 21 h »,
« Gardée, 21 h », « Assieds-toi » (de 20 h 55 à 21 h 10), puis « Demain, 21 h ». Elle se pose dans le paramètre `places` de `MuretDesAmis`,
partagé avec le réveil entre amis (le réveil d'abord). Elle n'existe pas pour les moins de 18 ans, ni pour qui n'a pas de Mini-moi. Qui n'a
jamais dit son âge la voit : on le lui demande, et elle disparaît s'il a moins de 18 ans.

## 3. Ce qui se passe

1. **Garder sa place** (facultatif) : une notification à 20 h 55. On peut aussi venir à 21 h sans l'avoir gardée.
2. **S'asseoir** ouvre le micro. L'autre arrive en ombre, sans prénom. 3, 2, 1 : il s'éclaire, avec son prénom seulement. Sa voix ne
   s'entend qu'à ce moment-là.
3. **Trois minutes** : la lune s'éteint. « Partir » et le drapeau sont toujours là ; la voix est coupée aussitôt, des deux côtés.
4. **Un blanc de 7 s** : ton Ange et ton Démon arrivent chacun avec une question ; celle que tu choisis s'affiche sur les deux téléphones.
   « Une question ? » les appelle quand on veut.
5. **Le choix secret** : « Tu veux reparler à Aurélia ? » Deux « oui » : amis, et leur conversation s'ouvre. Un « non », un silence d'une
   minute ou un départ : « Ça s'arrête là, et c'est très bien. », le même écran pour les deux, sans dire qui a dit non.
6. **Personne de libre** (75 s) : « Ce soir, tout le monde parle déjà. » Demain, il passe en premier.

Une seule rencontre par soir. On ne retombe jamais sur quelqu'un qu'on a déjà rencontré, ni sur un ami. Une liaison qui n'a jamais marché ne
compte pas (trois essais par soir).

## 4. Les protections

- 18 ans et plus des deux côtés, vérifié par le serveur à chaque demande. **L'âge est une déclaration** (mois de naissance), pas une preuve.
- Signalé une fois comme mineur, ou par deux personnes différentes : la place disparaît tout de suite, jusqu'à ce que le propriétaire relise
  (`/admin/humain/signales` : « cette personne peut revenir » ou « lui fermer pour toujours »).
- Aucune voix ne passe par nos serveurs, aucune n'est gardée. Conséquence : un signalement ne donne que la raison et qui, pas ce qui a été dit.
- « Tout effacer » efface aussi cela, sauf les signalements reçus.

## 5. Le serveur (`mini-trois-serveur.ts`)

Action `trois` de `/api/mini`. Celui qui attend redemande toutes les 2,5 s : c'est ce qui dit qu'il est encore là (15 s sans demande : il n'y est
plus). Asseoir deux personnes, c'est écrire deux fichiers « pris » que le stockage refuse d'écrire deux fois, toujours dans le même ordre :
personne ne peut être assis avec deux personnes, même si cent arrivent à la même seconde. Chacun écrit sa réponse dans son fichier à lui. Les
soirées passées s'effacent au rappel suivant.

Le rappel de 20 h 55 part de `/api/cron/groupes-rappels`, que Supabase appelle déjà toutes les cinq minutes : rien à régler.

## 6. L'écran (`src/app/m/trois.tsx`)

La liaison et les bouches sont celles du live (`live.md`). Essais : `scripts/navigateur/mini-trois.mjs` (deux téléphones, puis deux autres apps
ouvertes à tous par `CLIKME_TROIS_ESSAI=HH:MM`, réservé aux essais).

## 7. Avant d'ouvrir à tout le monde

1. Le live essayé sur deux vrais téléphones (iPhone, wifi et 4G), et cet écran aussi.
2. **Un relais (TURN)**, obligatoire ici : sans lui, chaque téléphone apprend l'adresse internet de l'autre, ce qui ne va pas entre inconnus,
   et certains réseaux refusent la liaison. Avec lui, tout passer par le relais (`iceTransportPolicy: "relay"`).
3. L'avis du juriste : inconnus en direct, 18 ans et plus, signalements.
4. L'âge : rester sur la déclaration, ou payer un contrôle. À décider par le propriétaire avec le juriste.
5. Quelqu'un qui lit les signalements chaque soir.
6. Assez de monde à 21 h : avec trois personnes, c'est vide et ça déçoit.
7. Mesurer ce que coûtent les demandes toutes les 2,5 s chez Vercel (offre gratuite) quand il y a du monde.
