/**
 * 🏃 LA CHASSE, L'ESSAI EN VRAIE RUE : les règles de la partie courte (`docs/univers/chasse.md`). Une proie, les autres chassent, et
 * dès quatre joueurs l'un des chasseurs est la taupe. Un quart d'heure, trois cents mètres autour du départ.
 *
 * Pur, sans navigateur : essayé par `scripts/verifier-chasse.mjs`. Les temps sont en secondes depuis le départ, les
 * distances en mètres, et une position n'est jamais gardée qu'en mètres autour du point de départ.
 */
export type Lieu = { x: number; y: number };
export type Pas = Lieu & { t: number; /** la précision annoncée par le GPS */ p?: number };
export type Cause = "ville" | "court" | "dehors" | "immobile" | "taupe";
export type Genre = "voix" | "dit" | "phrase" | "accusation" | "course" | "fin";
export type Fait = { t: number; genre: Genre; qui: string; texte?: string; /** le numéro de la voix enregistrée */ voix?: string; /** dit tout bas à l'autre camp */ bas?: boolean };
export type Issue = "attrapee" | "temps" | "arret";

export const AVANCE = 120;
export const DUREE = 900;
export const VILLE = [180, 360, 540, 720, 780, 840];
export const LUEUR = 10;
export const RAYON = 300;
export const RAYON_FIN = 150;
export const PORTEE = 30;
export const COEUR = 60;
export const IMMOBILE = 180;
export const ETEINTS = 120;
export const MONTREE = 60;
export const JOUEURS_MIN = 3;
export const JOUEURS_MAX = 6;
/** La voix la plus longue : au-delà, le message ne passerait plus par le canal. */
export const VOIX_MAX_S = 8;
export const F_VOIX = 8000;

const RAD = Math.PI / 180;
/** Où est ce point, en mètres (x vers l'est, y vers le nord), vu du départ. */
export const enMetres = (centre: { lat: number; lng: number }, p: { lat: number; lng: number }): Lieu => ({
  x: Math.round((p.lng - centre.lng) * 111_320 * Math.cos(centre.lat * RAD) * 10) / 10,
  y: Math.round((p.lat - centre.lat) * 110_574 * 10) / 10,
});
export const ecart = (a: Lieu, b: Lieu): number => Math.hypot(a.x - b.x, a.y - b.y);
/** La direction de b vu de a : 0 au nord, 90 à l'est. */
export const cap = (a: Lieu, b: Lieu): number => ((Math.atan2(b.x - a.x, b.y - a.y) / RAD) % 360 + 360) % 360;

export const villeAllumee = (t: number): boolean => VILLE.some((v) => t >= v && t < v + LUEUR);
export const prochaineVille = (t: number): number | null => VILLE.find((v) => v > t) ?? null;
/** La zone : trois cents mètres, puis elle se resserre entre la dixième et la douzième minute. */
export const rayonA = (t: number): number => (t <= 600 ? RAYON : t >= 720 ? RAYON_FIN : RAYON - ((RAYON - RAYON_FIN) * (t - 600)) / 120);

/** « Qui court se voit » : plus de 2,6 m/s tenus dix secondes. Un GPS trop flou ne dénonce personne. */
export function court(trace: readonly Pas[]): boolean {
  const fin = trace.at(-1);
  if (!fin) return false;
  const debut = trace.findLast((p) => fin.t - p.t >= 10);
  if (!debut || fin.t - debut.t > 20) return false;
  if (Math.max(fin.p ?? 0, debut.p ?? 0) > PORTEE) return false;
  return ecart(debut, fin) / (fin.t - debut.t) > 2.6;
}
/** Trois minutes sans sortir d'un cercle de vingt-cinq mètres. */
export function immobile(trace: readonly Pas[], depuis = 0): boolean {
  const fin = trace.at(-1);
  if (!fin || fin.t - depuis < IMMOBILE) return false;
  const debut = trace.findLast((p) => fin.t - p.t >= IMMOBILE);
  if (!debut || debut.t < depuis) return false;
  return trace.filter((p) => p.t >= debut.t).every((p) => ecart(p, fin) <= 25);
}

// ─── les Mini-moi de la Chasse ───
export const PERSOS = [
  { id: "aurelia", nom: "Aurélia" },
  { id: "kilian", nom: "Kilian" },
  { id: "elodie", nom: "Élodie" },
  { id: "fabiano", nom: "Fabiano" },
  { id: "jean", nom: "Jean Philippe" },
] as const;
export type Perso = (typeof PERSOS)[number]["id"];
export const portraitDe = (perso: string): string => `/essai-chasse/${PERSOS.some((p) => p.id === perso) ? perso : "kilian"}.jpg`;

/** Le tirage : une proie, et une taupe chez les chasseurs s'ils sont au moins trois (à deux, l'autre saurait tout de suite). */
export function tirage(ids: readonly string[], hasard: () => number): { proie: string; taupe: string | null } {
  const reste = [...ids];
  const un = () => reste.splice(Math.min(reste.length - 1, Math.floor(hasard() * reste.length)), 1)[0];
  const proie = un();
  return { proie, taupe: reste.length >= 3 ? un() : null };
}

/** Où regarder, par rapport à là où pointe le téléphone. */
export function vers(azimut: number, devant: number): string {
  const d = (((azimut - devant) % 360) + 360) % 360;
  return ["devant toi", "devant, à droite", "à droite", "derrière, à droite", "derrière toi", "derrière, à gauche", "à gauche", "devant, à gauche"][Math.round(d / 45) % 8];
}
export const montre = (s: number): string => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;

// ─── la voix, comme dans un vrai talkie-walkie : 8 000 sons par seconde, un octet chacun (la « loi µ » du téléphone) ───
export function enMu(onde: Float32Array): Uint8Array<ArrayBuffer> {
  const r = new Uint8Array(onde.length);
  for (let i = 0; i < onde.length; i++) {
    const v = Math.max(-1, Math.min(1, onde[i]));
    const m = Math.round((Math.log1p(255 * Math.abs(v)) / Math.log(256)) * 127);
    r[i] = v < 0 ? m : 128 + m;
  }
  return r;
}
export function deMu(octets: Uint8Array): Float32Array<ArrayBuffer> {
  const r = new Float32Array(octets.length);
  for (let i = 0; i < octets.length; i++) {
    const o = octets[i];
    const v = (Math.pow(256, (o & 127) / 127) - 1) / 255;
    r[i] = o < 128 ? -v : v;
  }
  return r;
}

// ─── le film : trente secondes, cinq moments au plus ───
export type Moment = Fait & { /** quand il commence dans le film, et combien il dure */ a: number; d: number };
export const FILM_ENTREE = 3;
export const FILM_SORTIE = 4;
const MARCHE = 7;
/** Ce qu'on garde : d'abord ce que la taupe a dit, l'accusation, la phrase par terre, puis les autres voix et les courses. */
export function moments(faits: readonly Fait[], taupe: string | null, dureeVoix: (id: string) => number, fin: number): { liste: Moment[]; total: number } {
  const poids = (f: Fait) => (f.genre === "accusation" ? 0 : dite(f) && f.qui === taupe && !f.bas ? 1 : f.genre === "phrase" ? 2 : dite(f) ? 3 : 4);
  const pris: Fait[] = [];
  const dite = (f: Fait) => f.genre === "voix" || f.genre === "dit";
  const par: Partial<Record<Genre, number>> = {};
  for (const f of faits.filter((x) => x.genre !== "fin" && x.t <= fin).sort((a, b) => poids(a) - poids(b) || a.t - b.t)) {
    const n = par[f.genre] ?? 0;
    if (pris.length >= 5 || n >= (dite(f) ? 2 : 1)) continue;
    // (deux fois la même phrase de la même personne : une seule dans le film)
    if (f.texte && pris.some((x) => x.qui === f.qui && x.texte === f.texte)) continue;
    par[f.genre] = n + 1;
    pris.push(f);
  }
  pris.sort((a, b) => a.t - b.t);
  let a = FILM_ENTREE;
  let avant = 0;
  const liste = pris.map((f) => {
    a += (MARCHE * (f.t - avant)) / Math.max(1, fin);
    avant = f.t;
    const d = f.voix ? Math.min(4.5, Math.max(2.2, dureeVoix(f.voix) + 0.4)) : 2.8;
    const m = { ...f, a, d };
    a += d;
    return m;
  });
  return { liste, total: a + (MARCHE * (fin - avant)) / Math.max(1, fin) + FILM_SORTIE };
}
/** À cette seconde du film, à quel moment de la partie est-on ? */
export function tempsDuFilm(s: number, liste: readonly Moment[], total: number, fin: number): { t: number; moment: Moment | null } {
  let debutFilm = FILM_ENTREE;
  let debutJeu = 0;
  for (const m of liste) {
    if (s < m.a) return { t: debutJeu + ((m.t - debutJeu) * Math.max(0, s - debutFilm)) / Math.max(0.001, m.a - debutFilm), moment: null };
    if (s < m.a + m.d) return { t: m.t, moment: m };
    debutFilm = m.a + m.d;
    debutJeu = m.t;
  }
  const reste = Math.max(0.001, total - FILM_SORTIE - debutFilm);
  return { t: debutJeu + (fin - debutJeu) * Math.max(0, Math.min(1, (s - debutFilm) / reste)), moment: null };
}

// ─── ce que le jeu retient, sur ce téléphone seulement : des prénoms et qui a fait quoi, jamais un lieu ───
export type Souvenir = { le: string; moi: string; joueurs: string[]; proie: string; taupe: string | null; issue: Issue; /** qui a trouvé la proie */ par?: string; accuse?: { par: string; qui: string; juste: boolean } };
const nom = (p: string) => p.trim().toLocaleLowerCase("fr");
/** Deux phrases au plus, sur ceux qui sont là. */
export function rappels(parties: readonly Souvenir[], moi: string, presents: readonly string[]): string[] {
  const la = (p: string | null | undefined) => presents.find((x) => p && nom(x) === nom(p) && nom(x) !== nom(moi));
  const mienne = parties.filter((p) => nom(p.moi) === nom(moi) && p.issue !== "arret");
  const r: string[] = [];
  const derniere = mienne.at(-1);
  if (derniere?.taupe && nom(derniere.taupe) === nom(moi) && presents.some((x) => nom(x) !== nom(moi) && derniere.joueurs.some((j) => nom(j) === nom(x)))) r.push("La dernière fois, la taupe, c’était toi. Ils s’en souviennent.");
  for (const x of presents) {
    if (nom(x) === nom(moi)) continue;
    const menti = mienne.filter((p) => p.taupe && nom(p.taupe) === nom(x) && nom(p.proie) !== nom(moi)).length;
    if (menti) r.push(menti === 1 ? `${x} t’a déjà menti une fois.` : `${x} t’a menti ${menti} fois.`);
  }
  for (const x of presents) {
    const proie = mienne.filter((p) => nom(p.proie) === nom(x) && la(x));
    if (proie.length && proie.every((p) => p.issue === "temps")) r.push(`${x} vous a toujours échappé.`);
  }
  for (const p of [...mienne].reverse()) {
    const x = nom(p.proie) === nom(moi) ? la(p.par) : undefined;
    if (x) {
      r.push(`${x} a fini par te trouver. À toi de te venger.`);
      break;
    }
  }
  return r.slice(0, 2);
}
