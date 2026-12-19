# 🎬 Les trois démos courtes de Pablito

Décidées par le propriétaire le 17 décembre 2026 : « découper et faire plusieurs démos pour chaque fonctionnalité pour que
ça ne soit pas trop long d'un seul coup ». Maquette validée le 17 décembre 2026 au soir :
https://claude.ai/artifact/X15SAXVfykLCEzt1mEfqAs. Voix validées le 18 décembre 2026 (« ok tout est bon »).

## 1. Ce qu'on voit

Trois démos de 18 à 27 secondes, au compte d'Élodie, dans les vrais écrans de l'onglet Figurines. Pablito parle (sa voix
ElevenLabs, fournie par le propriétaire en fichiers : l'exception du 4 décembre 2026 dans `CLAUDE.md`), et sa phrase est
écrite sous la scène : on comprend sans le son. Un premier toucher « ▶ Regarder (avec le son) » ouvre le son (sur iPhone,
il ne part qu'après un toucher). « Passer » à tout moment ; le bouton d'action n'apparaît qu'à la fin (16/12 : « au lieu de
voir plutôt un bouton Créer, autrement on est perdu »), avec « ↻ Revoir ».

| Démo | Quand | Durée | Le bouton de la fin |
| --- | --- | --- | --- |
| 📷 La photo commentée | à l'arrivée, avant l'inscription, à la place de l'intro de 40 s | ≈ 27 s | « Créer mon Mini-moi » |
| 😇😈 L'ange et le démon | la première fois qu'on touche ＋ Créer › 😇😈 Ange et démon (puis on publie) | ≈ 23 s | « 😇😈 À mon tour » |
| 🤳 Le selfie devient Mini-moi | au début de l'inscription, par-dessus le selfie (pas quand on refait sa figurine) | ≈ 18 s | « 📸 Prendre mon selfie » |

Les démos 2 et 3 passent une fois par téléphone (`MEMOIRE_DEMO_PABLITO`, dans le `localStorage`).

## 2. Où c'est

- Les données (les temps, les voix, les phrases, les durées) : `src/lib/direct/demo-pablito.ts`.
- Le lecteur : `src/app/collection/demo-pablito.tsx` (la scène dessinée pour 390 × 700 points, mise à l'échelle).
- Les images : `public/collection/demo-pablito/*.webp` ; les voix : `public/collection/pablito/demo-{photo-1..4, ange-1..3, figurine-1..3}.mp3`.
- Les branchements : `ma-collection.tsx` (l'arrivée, `?demo=`), `photo-commentee/fil-photos.tsx` (＋ Créer › Ange et démon),
  `univers/figurine/nouvelle-figurine.tsx` (le selfie).

## 3. Revoir, freiner

- `/collection?demo=photo|ange|figurine` rejoue une démo ; `?demo=bienvenue` est la démo de l'arrivée (la photo commentée) ;
  `?demo=intro` garde l'ancienne intro de 40 s, `?demo=longue` sa version longue.
- `DEMOS_PABLITO_ALLUMEES` : allumées. Une appli construite avec `NEXT_PUBLIC_CLIKME_DEMO_PABLITO=0` ne les montre jamais
  d'elle-même : c'est le cas de la CI, où les essais d'avant passent l'ancienne bienvenue, le selfie et ＋ Créer comme avant.

## 4. Les essais

- `scripts/verifier-demo-pablito.mjs` (sans téléphone, dans la CI) : chaque temps a sa voix enregistrée et sa phrase, chaque
  image existe, jamais « exemple », jamais la voix du téléphone, les démos restent courtes, le frein est lu.
- `scripts/navigateur/demo-pablito.mjs` : `?demo=` ouvre chaque démo, le départ, une phrase, « Passer » ; freinée, l'arrivée
  garde l'ancienne bienvenue.

## 5. L'état

| Lot | Quoi | État |
| --- | --- | --- |
| DP1 | Les images, les voix, les données, le lecteur | fait le 18 décembre 2026 |
| DP2 | Les trois branchements, `?demo=`, le frein, les essais, ce cahier | fait le 18 décembre 2026 |

## « Mini-moi » (18 décembre 2026)

Les textes à l'écran disent « Mini-moi » et « Ange / Démon » (`docs/univers/mini-moi.md`). Les voix enregistrées
(`demo-*.mp3`) ont été faites avant : les trois qui disaient « figurine » (`demo-photo-2`, `demo-figurine-1`,
`demo-figurine-3`) ont été réenregistrées par le propriétaire le 19 décembre 2026 (7,0 s, 4,2 s et 2,0 s).
