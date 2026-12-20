# 🤝 La rencontre du jour

## 1. D'où ça vient

Le 12 décembre 2026, le propriétaire : « je veux qu'on présente chaque jour une nouvelle personne dans le fil d'actualité,
où les deux figurines discutent pendant une dizaine de secondes d'un sujet d'actualité basé sur les vidéos du jour ».

La maquette animée : https://claude.ai/artifact/EkDgeB4rr8zJ7mNnPs2FeM (sources dans le dossier `rencontre-du-jour/` des
fichiers du projet). Il l'a trouvée « top », puis a demandé si la vidéo est bien une des vidéos du fil, d'une passion
commune : oui, c'est la règle. Sur carte, le même jour, il a choisi d'où viennent les mots : **leurs vrais mots du jour**.

## 2. Ce qui est décidé

- **Une carte en haut du fil 🎭 Figurines**, au format épuré du fil (FR2) : « 🤝 Ta rencontre du jour », le prénom, la scène,
  une barre (« 🎤 Répondre », « ▶ »), « ⋯ ».
- **Le sujet** : toujours une des vidéos du jour de son fil, dans une passion que les deux ont. Le décor : un des seize
  décors photo vides, choisi par le thème (`DECOR_DU_THEME`).
- **La scène, une douzaine de secondes** : le carton du sujet (le titre, la passion commune, la question des camps) ; la
  figurine de l'autre dit sa réplique (rush « parle vers la gauche ») ; la tienne répond (« parle vers la droite ») ; vos
  deux rushes « rit » avec « 🤝 Du même avis » ou « ⚖️ Pas du même avis » ; puis les répliques ajoutées, à la suite.
- **Les mots sont leurs vrais mots du jour** (choisi sur carte) : sa vraie voix s'il a commenté un moment avec, sinon sa
  pancarte, son commentaire écrit, et enfin son camp, dit avec une phrase écrite par nous (`PHRASES_DU_CAMP`). Rien que ce
  que la maison voit déjà dans la salle de la vidéo. Jamais une IA ne fait parler quelqu'un, jamais de voix de synthèse.
- **Pas encore réagi ?** La scène s'arrête sur « Et toi, t'en penses quoi ? » : un toucher sur un camp choisit son VRAI
  camp dans la salle de la vidéo, et sa figurine le dit.
- **Répondre** : une phrase (proposée ou la sienne, 70 signes) et sa vraie voix si on veut (4 s au plus). L'autre est
  prévenu (« 🤝 Zoé t'a répondu »), voit la carte chez lui, et peut répondre à son tour (huit répliques par rencontre).
  Une réplique chauffe le lien (le geste « 👋 » de Mes bandes).
- **Qui** : un majeur de sa maison qui a réagi aujourd'hui à cette vidéo. D'abord un futur pote qui se rapproche, puis deux
  camps différents, puis quelque chose d'écrit ou de dit, puis une vidéo qu'on a vue tous les deux (`scoreRencontre`).
  Jamais un proche, jamais quelqu'un qu'on a masqué, jamais deux fois en trente jours, jamais chez les 15-17 ans.
  Personne ne colle : pas de carte (jamais de carte vide, jamais un pote IA à la place).
- **« ⋯ »** : « 🙈 Ne plus voir Léa » (comme dans les salles), « Ne plus me faire rencontrer » (ni montré aux autres, ni
  de carte ; « 🤝 Me faire rencontrer à nouveau » reste en bas du fil).

## 3. Comment c'est fait

- **Rien n'est généré** : les rushes de chacun (tournés une fois), les décors vides, la fiche de la vidéo. Le calcul :
  le choix, une fois par jour, à la première ouverture de l'onglet (pas de cron) ; ensuite la carte relit les fiches des
  salles (gardées 30 s par serveur). Seules les voix des répliques sont rangées (quelques secondes).
- **Le seau** (`lib/direct/rencontre-serveur.ts`) : `<h>/rencontre-du-jour/<jour>.json` (avec qui, quelle vidéo ; ou
  `aucun`, recherché deux heures après), `deja.json`, `reglage.json`, `recues/<jour>.<q>.json` ; les répliques
  `rencontres-du-jour/<jour>/<paire>.json` et leurs voix à côté.
- **La route** `/api/direct/rencontre-du-jour` : GET (sa rencontre, celles où on lui a répondu) ; POST `repondre`, `camp`,
  `masquer`, `couper`, `remettre`.
- **L'écran** : `app/collection/rencontre.tsx`, posé en haut de l'onglet (`OngletFigurines`).
- **Les essais** : `scripts/verifier-rencontre.mjs` (la règle, en CI) ; `scripts/navigateur/rencontre.mjs` (contre le faux
  Supabase : qui on rencontre, les vrais mots, « Et toi ? », répondre des deux côtés, masquer, couper ; la carte dans la
  page).

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| RJ1 | Le choix du jour, la carte (sujet, répliques, « Et toi ? », rire ensemble), répondre (phrase, voix), la carte « t'a répondu », masquer, couper | fusionné (#539) |
| RJ2 | 😂 « Vous avez ri à la même seconde · 2:40 » (§ 5) | fait le 20 décembre 2026 |

## 4. Ce qui n'est plus à faire

- **La rencontre dans le clip de 21 h** : le clip du soir a été effacé avec l'ancien onglet Figurines (lot PC16 de
  `figurines-photo.md`, 18 décembre 2026). Il n'y a plus de clip où la mettre.

## 5. Le lot RJ2 : ri à la même seconde (20 décembre 2026)

Demandé par le propriétaire le 20 décembre 2026 (« la rencontre du jour enrichie ») ; c'était le quatrième temps de la
maquette validée le 12 décembre.

- **Leurs vraies réactions** : celles laissées dans le fil des vidéos (et les salons ouverts), à leur seconde
  (`decouvrir/salons-vus/<maison>/<vidéo>/<q>.json`, lu par `reactionsVuesDe` de `salons-ouverts-serveur.ts`, la
  dernière séance du jour). Rien n'est inventé : sans deux vrais 😂, rien ne s'affiche.
- **La règle** (`rireALaMemeSeconde`, `rencontre.ts`) : deux réactions « rire », à une seconde près
  (`RENCONTRE.memeSecondeEcart`) ; s'il y en a plusieurs, la plus tôt ; la seconde rendue est la plus tôt des deux.
- **À l'écran** (`rencontre-assise.tsx`) : la pastille rose « 😂 Vous avez ri à la même seconde · 2:40 » prend la place
  de « 🤝 Du même avis » / « ⚖️ Pas du même avis » (`data-rire-ensemble`). Le choix de la personne ne change pas.
- **Les essais** : `verifier-rencontre.mjs` (la règle) ; `navigateur/rencontre.mjs` (Zoé et Léa rient à 2:40, un cœur
  contre un rire ne compte pas).
