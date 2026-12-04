# 🎯 Choisir ses thèmes : des sujets qui font choisir un camp (4 décembre 2026)

Le propriétaire, le 4 décembre 2026 : « les thèmes qui font le plus parler seront peut-être la politique, les youtubeurs,
instagrameurs ou tiktokeurs, donc les personnalités, le sport (mais il faudrait choisir quel sport on aime), la
littérature, les sciences… ». Puis : « et si mon sport c'est le basket ou le ping-pong ? », « c'est pareil pour une
personnalité qu'on veut suivre ? », et « cet écran vient après la confection de la figurine : il faut que ça soit là aussi
un effet wow ». Maquette validée le 4 décembre 2026 (« Parfait ») : https://claude.ai/artifact/5xmm9xnYLjdZrkhAK7xjiT

## 1. Le critère

Un thème est en vitrine s'il fait choisir un camp (« Qui a raison ? »). Chaque thème a sa question et ses deux camps,
écrits par nous (`camps.ts`), jamais par une IA. Cible jeune au départ.

## 2. Le catalogue (`decouvrir.ts`)

- **La vitrine** (trois recherches YouTube chaque nuit) : 📱 Influenceurs (nouveau), 🏅 Sport (l'ancien « Foot et sport »,
  même identifiant `foot`), 🎵 Musique, 📺 Télé-réalité et people, 💬 La vie, la société (nouveau), 🎬 Séries et films,
  😂 Humour, 🎮 Jeux vidéo, 🍥 Manga et anime, 👗 Mode et beauté, 🍳 Cuisine.
- **« ＋ Plus de thèmes »** (`plus`, une seule recherche) : 🔬 Sciences (nouveau), 📖 Livres (nouveau), 🐾 Animaux,
  📚 Révisions et études, 👶 Jeunes parents (adultes seulement). Ceux qui les avaient choisis les gardent.
- **Pas de politique** : jamais chez les 15-17 ans ; plus tard peut-être chez les adultes, par l'angle « société »,
  jamais les partis.
- **Le quota YouTube** : 11 × 2 × 3 + 5 + 4 = 75 recherches la nuit (7 500 unités sur 10 000) ; « Ma passion à moi »
  passe de 20 à 14 recherches la nuit (`PASSION_PERSO.budgetNuit`), 10 dans la journée : 9 900 en tout, comme avant.
- **Les 40 vidéos du jour** restent les mêmes pour toute la maison (phase 1 de `suite.md`).

## 3. Les écrans (la maquette)

1. **Juste après la figurine** : « Touche ce qui te fait réagir ». La figurine au centre ; les thèmes de la vitrine
   flottent autour, arrivent un par un ; un toucher : le thème s'envole vers elle et se range dans un des trois ronds
   sous elle ; elle saute et répond dans une bulle écrite (jamais de voix) ; au troisième, des éclats et « On y va,
   ensemble ». Trois exactement (on en ajoute jusqu'à cinq plus tard).
2. **« Tes camps »** : 🏅 ton sport (n'importe lequel, liste ou écrit), puis ton équipe ou ton joueur ; ⭐ « Qui tu
   suis ? » (créateurs, artistes, sportifs, ou « Écris un nom ») ; 🎵 ton son. Chaque choix va se poser dans « Mes
   camps », à côté de la figurine, qui le commente. « Passer » toujours possible.
3. **Tes passions** (Ma maison) : la vitrine, « ＋ Plus de thèmes », ses camps à changer, « Ma passion à moi ».
4. **Le fil** : une vidéo de son équipe, de son joueur ou d'une personnalité suivie arrive de temps en temps, en plus des
   40 vidéos du jour ; les camps restent ceux du thème.

Équipes, joueurs et personnalités : par leur chaîne YouTube officielle (« Mes chaînes », le lot D8, `chaines.ts`). Un
nom écrit à la main : la recherche de « Ma passion à moi ».

## 4. Les lots

- **T1 — le catalogue** : les nouveaux thèmes, « Plus de thèmes », un camp pour chacun, le budget de « Ma passion à
  moi ».
- **T2 — l'écran « wow »** juste après la figurine.
- **T3 — « Tes camps »** : sport, équipe ou joueur, personnalités, son.
- **T4 — leurs vidéos dans le fil**, de temps en temps.
- **T5 — Tes passions dans Ma maison** comme la maquette.

## 5. Ce qui est fait

- **T1** (PR #432) : le catalogue, « Plus de thèmes », un camp par thème, le budget de « Ma passion à moi ».
- **T2 et T3** : à l'inscription, dans `MaisonDuCatalogue` (`maison-catalogue.tsx`), quand la maison n'a pas encore de
  pièce et qu'il n'a pas ses passions (pas pour qui garde son univers d'avant) : `TaFigurineChoisit`
  (`ta-figurine-choisit.tsx`, les phrases `PHRASES_FIGURINE_CHOISIT` de `decouvrir.ts`), puis, s'il a choisi,
  `TesEquipes` (`tes-equipes.tsx`, `mes-equipes.ts`), puis « Choisis ta pièce ». La maison reste « en train de
  s'installer » pendant ce temps (l'humeur attend).
  - Les idoles proposées (`SPORTS`, `PERSONNALITES`) : des chaînes certifiées relevées sur YouTube le 4 décembre 2026.
    Une touchée : `POST /api/direct/chaines { action: "suivre", lien: "UC…" }` (« Mes chaînes », 10 au plus).
  - « Écris un nom » : `{ action: "suivre", nom }` ; un nom qui n'est ni un lien ni un @nom est cherché
    (`search.list type=channel`, 100 unités) dans le budget de la journée de « Ma passion à moi » (429 s'il est vide).
  - Son sport et son style : `POST /api/direct/passions { action: "equipes", sports, styles }`, rangés dans
    `<h>/equipes.json` (`mes-equipes-serveur.ts`) ; `GET` les rend (`equipes`). Les artistes de ses styles passent devant.
  - Essais : `scripts/verifier-mes-equipes.mjs` ; `navigateur/choisis-ta-piece.mjs` (Léa : les onze thèmes, la bulle,
    « Trois, pas plus », un rond rendu, « On y va, ensemble », ses passions gardées ; « Tes camps » : le basket, le rap,
    « C'est mon équipe » ; Zoé : « Passer ») ; `navigateur/ma-maison-catalogue.mjs` (« Plus tard » : ni thèmes ni camps).
