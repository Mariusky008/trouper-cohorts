# 🌟 Le Super Mini-moi

Idée du propriétaire, 28 décembre 2026 : « un super Mini-moi, beaucoup plus quali que les autres, qui ferait des choses que les autres
seraient bien incapables de faire ». Maquette v5 validée (« ok on code ») : https://claude.ai/artifact/XqsGNm5ipgEkKmcagEwue6.

## 1. Ce que c'est

Noir et or, soleil sur la poitrine, longue cape. Dans une conversation, on touche un message : il quitte sa place, vole derrière les
messages, se pose devant celui-là, puis :

| Pouvoir | Sur | Ce qui se passe | Ce qui reste |
| --- | --- | --- | --- |
| **Soulever** | tous | il le porte au-dessus de sa tête jusqu'à l'ami | un liseré d'or, chez les deux |
| **Casser** | ceux de l'ami | un coup de poing, de vrais morceaux | « Recoller » ; seulement sur ce téléphone, jusqu'à ce qu'on revienne |
| **Gnagnagna** | ceux de l'ami | en perruque, il répète ses mots en les tordant, se fait griller, prend une tomate et tombe | rien |

L'ami voit la même chose en ouvrant la conversation, depuis l'autre place. Toucher la petite tête posée sur le message la rejoue.

## 2. Les règles

- **Jamais un message grave** (`comprendre()` de `mini-mots.ts`) : rien n'est proposé, et le serveur refuse aussi.
- On ne casse pas **son propre message** (retour du propriétaire : « c'est étrange, non ? »).
- Casser et Gnagnagna sont des **coups** : un à la fois, à l'ami de répondre ; les mêmes droits que la tomate (âge, « Plus de gestes ici »).
- **Un geste se filme**, il ne se fait pas en tournant une image. **Un objet lancé est un seul objet**, d'un bout à l'autre de l'écran.
- L'écran dit très peu : quand il est sur la scène et n'a jamais servi, « Touche un message, je m'en occupe. »
- Rejeté : « Gonfler » (pas assez marrant), la trompette à la place d'une voix.
- « Gnagnagna » est à essayer **chez les jeunes** : le propriétaire n'est pas sûr que les plus âgés s'en servent.

## 3. Le prix

**40 crédits (10 €), une fois** (`CREDITS_SUPER`, `mini-clikme.ts` ; `album.md` § 22 ter) ; c'était 9,99 € (le propriétaire, 28 décembre 2026,
11 h 11), avant que tous les prix passent en crédits. Vendu seul : ni dans « Tous ceux qui manquent », ni gagné par un cadenas, ni offert par un
avis, ni le tout premier. Les codes gratuits ne l'ouvrent pas, sauf pour les Mini-moi du propriétaire (`?gestes=1`).

## 4. Ce qu'on fabrique

Son image assise se fait quand il l'ouvre. Puis il **s'entraîne** tout seul (`entrainerSuper`) : deux images (debout, en perruque) et sept
vidéos de 3 s en 360p. **≈ 0,75 $ en tout, une seule fois**, pour tous ses amis. Quatorze vidéos par jour pour toute l'appli (deux Super
Mini-moi) : au-delà, la suite se tourne le lendemain.

**Le vrai délai se dit avant de payer** (`super-delai`, `delai-super.tsx`), sur la carte et au-dessus du bouton « Prendre », qui attend de le connaître :
les vidéos déjà tournées aujourd'hui, plus celles des gens qui attendent, plus les siennes, à quatorze par jour. Chacun passe à son tour
(`mini/_super/attente/<id>.json`) ; qui ne revient pas pendant deux jours ne retient plus la place. Pour augmenter : `PRISES_SUPER_PAR_JOUR`.

| Prise | Elle part de | Elle sert à |
| --- | --- | --- |
| `envolee` | assis | se lever ; à l'envers, se rasseoir |
| `vole` | debout | tous les trajets |
| `atterrit` | debout | se poser |
| `porte` · `poing` | debout | soulever · casser |
| `gna` · `splatch` | en perruque | se moquer · la tomate et la chute |

Rangées dans `mini/<id>/gestes/super-<prise>.mp4`. Chaque passage de son téléphone fait avancer ce qui manque ; une prise ratée se refait,
quatre fois au plus. Un pouvoir se montre dès que ses prises sont là.

## 5. Le jeu, dans le téléphone

- `src/lib/direct/mini-super.ts` : les pouvoirs, les consignes, et `POSES`, où il est dans la première image de chaque prise.
- `src/app/m/super-jeu.ts` : le jeu. Deux toiles posées sur la conversation (lui, puis les éclats), une couche pour ce qu'il porte. Tout est
  chargé et **mesuré avant qu'il parte** : quand son poing arrive au plus loin, quand ses mains passent au-dessus de sa tête, quand la
  tomate touche, quand il tombe. Chaque Mini-moi a ses propres vidéos, donc ses propres instants.
- `src/app/m/super.tsx` : ce qu'un message propose, et quand le jeu se lance. Quoi qu'il arrive, tout est remis en place à la fin.
- Trois voix de dessin animé (`public/mini/super/gna-*.mp3`), à tour de rôle, les mêmes pour tout le monde. **Exception à la règle des
  voix**, demandée par le propriétaire pour ce seul gag (28 décembre 2026, 10 h 34).
- Moins d'animations demandé sur le téléphone : seulement le résultat.

L'essai : `scripts/navigateur/mini-super.mjs` (0 $). Avec `ESSAI_RUSHES=<dossier>`, il joue de vraies vidéos et garde les images.

## 6. Pas vérifié

Un vrai iPhone ; les sons à l'oreille ; de vraies vidéos fabriquées par l'appli (celles de la maquette ont servi à l'essai).
