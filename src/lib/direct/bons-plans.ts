/**
 * 📍 LES BONS PLANS DES FIGURINES (`docs/univers/bons-plans.md`, maquette validée par le propriétaire le 17 décembre 2026 :
 * https://claude.ai/artifact/C3JZEMrfu8eurpimGu5B7E, avec la liste des lieux d'OpenStreetMap rangée chez nous).
 *
 * Ce fichier ne dépend de rien : les règles communes au téléphone, au serveur et au script qui prépare les lieux
 * (`scripts/lieux-osm.mjs`). Lot BP1 : au moment de publier une photo, « 📍 Où es-tu ? » propose les lieux autour
 * du téléphone (cafés, restos, bars…), et « Tu y retournerais ? » (👍 🤷 👎, facultatif).
 *
 * - Les lieux sont des fichiers statiques `public/lieux/<i>_<j>.json`, une tuile de 0,05° de côté (environ 5,5 km sur
 *   3,5 km en France) : le téléphone lit la tuile où il se trouve, sans passer par une fonction (aucun calcul sur Vercel).
 * - La position du téléphone ne quitte jamais le téléphone : seuls le nom du lieu, son type et son identifiant partent avec
 *   la photo, et rien de tout cela ne montre où l'on est.
 */

/** Le côté d'une tuile, en degrés. */
export const TUILE_DEG = 0.05;
/** On propose les lieux à moins de 300 m. */
export const RAYON_M = 300;
/** Six lieux au plus dans la liste. */
export const LIEUX_PROPOSES = 6;
/** Le nom d'un lieu : 60 signes au plus. */
export const NOM_LIEU_MAX = 60;

/** Les types de lieux gardés (les étiquettes d'OpenStreetMap qui les donnent sont dans `scripts/lieux-osm.mjs`). */
export const TYPES_LIEU = {
  cafe: { e: "☕", nom: "Café" },
  restaurant: { e: "🍽️", nom: "Restaurant" },
  rapide: { e: "🍔", nom: "Sur le pouce" },
  bar: { e: "🍸", nom: "Bar" },
  glacier: { e: "🍦", nom: "Glacier" },
  boulangerie: { e: "🥐", nom: "Boulangerie" },
  marche: { e: "🧺", nom: "Marché" },
  autre: { e: "📍", nom: "Lieu" },
} as const;
export type TypeLieu = keyof typeof TYPES_LIEU;
export const typeLieuValide = (v: unknown): TypeLieu => (typeof v === "string" && v in TYPES_LIEU ? (v as TypeLieu) : "autre");

/** « Tu y retournerais ? » : facultatif, jamais une note ni des étoiles. */
export const AVIS = ["oui", "bof", "non"] as const;
export type Avis = (typeof AVIS)[number];
export const avisValide = (v: unknown): Avis | null => (AVIS.includes(v as Avis) ? (v as Avis) : null);
export const NOMS_AVIS: Record<Avis, { choix: string; pastille: string }> = {
  oui: { choix: "👍 Oui", pastille: "👍 J'y retourne" },
  bof: { choix: "🤷 Bof", pastille: "🤷 Bof" },
  non: { choix: "👎 Non", pastille: "👎 Je n'y retourne pas" },
};

/** Le lieu accroché à une photo. `id` : `n123` / `w123` / `r123` pour un lieu d'OpenStreetMap ; `x-<nom>` pour un lieu
 * écrit à la main (« Pas dans la liste »). */
export type Lieu = { id: string; nom: string; type: TypeLieu };

/** Un nom reçu : une ligne, sans signes de balise, 60 signes au plus. */
export const nomLieuRecu = (v: unknown): string =>
  (v == null ? "" : String(v)).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, NOM_LIEU_MAX);

/** L'identifiant d'un lieu écrit à la main : son nom simplifié (le même nom donne le même lieu). */
export const idLieuEcrit = (nom: string): string =>
  "x-" +
  nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

/** Un lieu reçu du téléphone, ou `null`. */
export function lieuRecu(v: unknown): Lieu | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const nom = nomLieuRecu(o.nom);
  if (!nom) return null;
  const id = typeof o.id === "string" && /^[nwr][0-9]{1,12}$/.test(o.id) ? o.id : idLieuEcrit(nom);
  if (id === "x-") return null;
  return { id, nom, type: id.startsWith("x-") ? "autre" : typeLieuValide(o.type) };
}

/** La tuile d'une position : `<i>_<j>` (les indices peuvent être négatifs). */
export const indicesTuile = (lat: number, lon: number): [number, number] => [Math.floor(lat / TUILE_DEG), Math.floor(lon / TUILE_DEG)];
export const nomTuile = (i: number, j: number): string => `${i}_${j}`;
export const adresseTuile = (i: number, j: number): string => `/lieux/${nomTuile(i, j)}.json`;

/** Les tuiles à lire autour d'une position : la sienne, et ses voisines quand le bord est à moins de `RAYON_M`. */
export function tuilesAutour(lat: number, lon: number): string[] {
  const [i, j] = indicesTuile(lat, lon);
  const dLat = RAYON_M / 111_320 / TUILE_DEG;
  const dLon = RAYON_M / (111_320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180))) / TUILE_DEG;
  const fi = lat / TUILE_DEG - i;
  const fj = lon / TUILE_DEG - j;
  const di = [0, ...(fi < dLat ? [-1] : []), ...(fi > 1 - dLat ? [1] : [])];
  const dj = [0, ...(fj < dLon ? [-1] : []), ...(fj > 1 - dLon ? [1] : [])];
  return di.flatMap((a) => dj.map((b) => nomTuile(i + a, j + b)));
}

/** La distance entre deux points, en mètres. */
export function distanceM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Une tuile telle qu'écrite par `scripts/lieux-osm.mjs` : `{ v: 1, l: [[id, nom, type, lat, lon], …] }`. */
export type Tuile = { v: 1; l: [string, string, string, number, number][] };

/** Les lieux proches, les plus près d'abord (six au plus, à moins de 300 m), lus dans les tuiles reçues. */
export function lieuxProches(tuiles: unknown[], lat: number, lon: number): (Lieu & { m: number })[] {
  const vus = new Set<string>();
  const tous: (Lieu & { m: number })[] = [];
  for (const t of tuiles) {
    const l = t && typeof t === "object" && Array.isArray((t as Tuile).l) ? (t as Tuile).l : [];
    for (const x of l) {
      if (!Array.isArray(x) || x.length < 5) continue;
      const lieu = lieuRecu({ id: x[0], nom: x[1], type: x[2] });
      if (!lieu || lieu.id.startsWith("x-") || vus.has(lieu.id)) continue;
      const m = distanceM(lat, lon, Number(x[3]), Number(x[4]));
      if (!(m <= RAYON_M)) continue;
      vus.add(lieu.id);
      tous.push({ ...lieu, m });
    }
  }
  return tous.sort((a, b) => a.m - b.m).slice(0, LIEUX_PROPOSES);
}

/** « ici », « 60 m » (arrondi à 10 m : jamais une précision qui n'existe pas). */
export const distanceLue = (m: number): string => (m < 25 ? "ici" : `${Math.round(m / 10) * 10} m`);

export const PHRASES_BONS_PLANS = {
  ouEsTu: "📍 Où es-tu ?",
  ouEsTuAide: "Les lieux autour de toi",
  cherche: "On regarde autour de toi…",
  refuse: "Ton téléphone ne donne pas ta position. Écris le nom du lieu.",
  aucun: "Aucun café, resto ou bar connu tout près. Écris le nom du lieu.",
  pasDansLaListe: "✏️ Pas dans la liste",
  pasDeLieu: "Pas de lieu",
  nomDuLieu: "Le nom du lieu",
  ok: "OK",
  retournerais: "Tu y retournerais ?",
  retournerAide: "Facultatif. Ça aidera ton Ange et ton Démon à résumer le lieu pour tes proches.",
  viePrivee: "🔒 On montre le nom du lieu, jamais ta position. Elle sert seulement à proposer la liste, puis elle est oubliée.",
  osm: "Lieux © les contributeurs d'OpenStreetMap",
  changer: "changer",
} as const;

/**
 * 📍 (lots BP2 et BP4, 20 décembre 2026, Marius : « l'onglet Bons plans n'apparaît pas à côté de Mes scènes ») l'onglet
 * « 📍 Bons plans » de Figurines : les lieux où mes proches et moi avons posé une photo (deux mois), puis la fiche d'un
 * lieu. Sans IA : l'Ange cite un proche qui y retournerait, le Démon cite celui qui n'y retournerait pas (jamais un avis
 * inventé, toujours « d'après qui »). Seulement entre proches : jamais « 🌍 Tout le monde » pour l'instant.
 */
export const BONS_PLANS_JOURS = 60;
/** (au plus tant de photos lues par personne, les plus récentes : sa liste en garde 30) */
export const BONS_PLANS_PAR_PERSONNE = 30;

export type PassageVu = {
  photo: string;
  /** l'image signée (un jour) */
  image: string;
  moi: boolean;
  prenom: string;
  figurine: string;
  texte: string;
  avis: Avis | null;
  cree: string;
};
export type LieuVu = { lieu: Lieu; passages: PassageVu[]; avis: Record<Avis, number>; dernier: string };

const citation = (p: PassageVu) => `${p.moi ? "Toi" : p.prenom} : « ${p.texte} »`;
/** 😇 L'Ange met en avant : un passage « j'y retourne » (le plus récent), sinon rien d'inventé. */
export const ditLAnge = (l: LieuVu): string => {
  const p = l.passages.find((x) => x.avis === "oui");
  return p ? citation(p) : l.passages.some((x) => x.avis) ? "Personne n’a encore dit qu’il y retournerait." : "Personne n’a encore dit s’il y retournerait.";
};
/** 😈 Le Démon prévient : un passage « je n'y retourne pas », puis « bof » ; sinon il le reconnaît. */
export const ditLeDemon = (l: LieuVu): string => {
  const p = l.passages.find((x) => x.avis === "non") ?? l.passages.find((x) => x.avis === "bof");
  return p ? citation(p) : "Personne ne s’en est plaint. Pour l’instant.";
};

export const PHRASES_ONGLET_BONS_PLANS = {
  onglet: "📍 Bons plans",
  vide: "Pas encore de bon plan. En publiant une photo, touche « 📍 Où es-tu ? » : le lieu arrive ici, avec ce qu’en disent tes proches.",
  creer: "＋ Publier une photo",
  passages: (n: number) => (n > 1 ? `${n} passages` : "1 passage"),
  avec: (prenoms: string[]) => (prenoms.length > 2 ? `${prenoms.slice(0, 2).join(", ")} et ${prenoms.length - 2} autre${prenoms.length > 3 ? "s" : ""}` : prenoms.join(" et ")),
  ange: "😇 Ton Ange",
  demon: "😈 Ton Démon",
  dapres: "D’après tes proches, jamais une note.",
  ouvrir: (nom: string) => `Ouvrir la fiche de ${nom}`,
  pied: "Les lieux où tes proches et toi avez posé une photo depuis deux mois. Seuls tes proches les voient.",
  panne: "Les bons plans ne se chargent pas. Réessaie dans un instant.",
} as const;
