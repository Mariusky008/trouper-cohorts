/**
 * 🎵 LA MUSIQUE DE LA SCÈNE (facultative : 🔈 sur la scène). Depuis le lot SM4, un vrai morceau par humeur, pris dans une
 * bibliothèque libre de droits (OpenGameArt, licence CC0 : domaine public, sans mention obligatoire ; la liste et les
 * sources sont dans `public/collection/musiques/SOURCES.md`). De la musique, jamais une voix. Si le téléphone refuse de
 * lire le fichier, la petite boucle d'avant (batterie, basse, accords, mélodie en Web Audio) prend le relais.
 * Elle ne part que dans un toucher (le téléphone l'exige) et s'arrête quand la scène s'en va.
 */
/** Les huit humeurs qui ont leur morceau. */
export const HUMEURS_EN_MUSIQUE = ["joie", "rire", "normal", "euphorie", "amour", "grimace", "tete", "tristesse", "colere"] as const;
/** L'adresse du morceau d'une humeur (celui de la joie si l'humeur n'en a pas). */
export const adresseMusique = (h: string) => `/collection/musiques/${(HUMEURS_EN_MUSIQUE as readonly string[]).includes(h) ? h : "joie"}.mp3`;

type Style = { bpm: number; t: number; prog: number[][]; k: number[]; s: number[]; h: number; b: number[]; m: number[]; ech: number[]; doux?: boolean };
const STYLES: Record<string, Style> = {
  joie: { bpm: 112, t: 60, prog: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], k: [0, 8], s: [4, 12], h: 2, b: [0, 6, 8, 14], m: [0, 3, 6, 8, 10, 14], ech: [0, 2, 4, 7, 9] },
  rire: { bpm: 132, t: 62, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], k: [0, 4, 8, 12], s: [4, 12], h: 1, b: [0, 3, 8, 11], m: [0, 2, 4, 6, 8, 10, 12, 14], ech: [0, 2, 4, 7, 9] },
  euphorie: { bpm: 124, t: 57, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]], k: [0, 4, 8, 12], s: [4, 12], h: 2, b: [2, 6, 10, 14], m: [0, 3, 6, 9, 12, 14], ech: [0, 2, 4, 7, 9, 12] },
  normal: { bpm: 84, t: 60, prog: [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 7], [7, 11, 14, 17]], k: [0, 8], s: [8], h: 4, b: [0, 8], m: [0, 4, 8, 12], ech: [0, 2, 4, 7, 9], doux: true },
  amour: { bpm: 78, t: 58, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [7, 11, 14, 17]], k: [0, 10], s: [8], h: 4, b: [0, 10], m: [0, 6, 10, 12], ech: [0, 4, 7, 11, 14], doux: true },
  grimace: { bpm: 118, t: 60, prog: [[0, 4, 7], [3, 7, 10], [5, 9, 12], [6, 10, 13]], k: [0, 6, 8], s: [4, 12], h: 2, b: [0, 2, 8, 10], m: [0, 2, 5, 8, 11, 13], ech: [0, 3, 5, 6, 7, 10] },
  tete: { bpm: 72, t: 57, prog: [[0, 3, 7, 10], [5, 8, 12, 15], [-2, 2, 5, 9], [3, 7, 10, 14]], k: [0, 10], s: [8], h: 4, b: [0, 7], m: [2, 8, 12], ech: [0, 3, 5, 7, 10], doux: true },
  tristesse: { bpm: 66, t: 57, prog: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-5, -1, 2]], k: [0], s: [], h: 0, b: [0, 8], m: [0, 4, 8, 12], ech: [0, 2, 3, 7, 10], doux: true },
  colere: { bpm: 100, t: 52, prog: [[0, 7, 12], [0, 7, 12], [3, 10, 15], [5, 12, 17]], k: [0, 3, 8, 10], s: [4, 12], h: 2, b: [0, 1, 3, 8, 9, 11], m: [0, 6, 12], ech: [0, 3, 5, 6, 7] },
};
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

let ctx: AudioContext | null = null;
let sortie: GainNode | null = null;
let bruit: AudioBuffer | null = null;
let minuterie = 0;
let pas = 0;
let quand = 0;
let humeur = "joie";
/** Le lecteur du vrai morceau, et s'il joue. */
let piste: HTMLAudioElement | null = null;
let pisteJoue = false;
const ecouteurs = new Set<(on: boolean) => void>();
export const musiqueJoue = () => pisteJoue || minuterie !== 0;
const prevenir = (on: boolean) => {
  for (const f of ecouteurs) f(on);
};
export function surMusique(f: (on: boolean) => void) {
  ecouteurs.add(f);
  return () => void ecouteurs.delete(f);
}

function note(type: OscillatorType, f: number, t: number, dur: number, vol: number, filtre?: number) {
  if (!ctx || !sortie) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  let n: AudioNode = o;
  if (filtre) {
    const l = ctx.createBiquadFilter();
    l.type = "lowpass";
    l.frequency.value = filtre;
    o.connect(l);
    n = l;
  }
  n.connect(g).connect(sortie);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function souffle(t: number, dur: number, vol: number, type: BiquadFilterType, f: number) {
  if (!ctx || !sortie || !bruit) return;
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  const b = ctx.createBiquadFilter();
  s.buffer = bruit;
  b.type = type;
  b.frequency.value = f;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(b).connect(g).connect(sortie);
  s.start(t);
  s.stop(t + dur + 0.02);
}
function grosseCaisse(t: number) {
  if (!ctx || !sortie) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
  g.gain.setValueAtTime(0.55, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  o.connect(g).connect(sortie);
  o.start(t);
  o.stop(t + 0.32);
}
function unPas(st: Style, p: number, t: number) {
  const mes = Math.floor(p / 16) % 4;
  const i = p % 16;
  const acc = st.prog[mes];
  const d = 60 / st.bpm / 4;
  if (st.k.includes(i)) grosseCaisse(t);
  if (st.s.includes(i)) souffle(t, 0.16, 0.22, "bandpass", 1800);
  if (st.h && i % st.h === 0) souffle(t, 0.04, 0.07, "highpass", 8000);
  if (st.b.includes(i)) note("triangle", hz(st.t - 24 + acc[0]), t, d * 3, 0.22, 600);
  if (i === 0) for (const n of acc) note(st.doux ? "sine" : "triangle", hz(st.t + n), t, d * 15, 0.045, st.doux ? 1400 : 2600);
  if (st.m.includes(i)) note(st.doux ? "sine" : "square", hz(st.t + 12 + st.ech[(p * 7 + mes * 3) % st.ech.length]), t, d * (st.doux ? 4 : 1.6), st.doux ? 0.07 : 0.035, st.doux ? 3000 : 2200);
}
function boucle() {
  if (!ctx) return;
  const st = STYLES[humeur] ?? STYLES.joie;
  const d = 60 / st.bpm / 4;
  while (quand < ctx.currentTime + 0.25) {
    unPas(st, pas, quand);
    pas++;
    quand += d;
  }
  minuterie = window.setTimeout(boucle, 60);
}

/** Change l'humeur de la musique (si elle joue, le morceau de la nouvelle humeur part ; la boucle suit à la mesure). */
export function humeurDeLaMusique(h: string) {
  if (h === humeur) return;
  humeur = h;
  if (pisteJoue && piste) {
    piste.src = adresseMusique(h);
    lirePiste();
  }
}

/** Lance le morceau ; s'il ne passe pas (réseau, format), la boucle du téléphone le remplace. Une lecture coupée exprès
 * (« ■ », une autre humeur) ne compte pas : `tour` dit si cette lecture est toujours celle qu'on veut. */
let tour = 0;
function lirePiste() {
  if (!piste) return;
  const moi = ++tour;
  piste.play().catch(() => {
    if (moi !== tour || !pisteJoue) return;
    pisteJoue = false;
    if (!boucleWebAudio()) prevenir(false);
  });
}

/** ▶ La musique de cette humeur (dans un toucher). `false` si le téléphone ne sait pas. */
export function jouerMusique(h: string): boolean {
  humeur = h;
  try {
    piste ??= new Audio();
    piste.loop = true;
    piste.volume = 0.6;
    piste.src = adresseMusique(h);
    pisteJoue = true;
    lirePiste();
    window.clearTimeout(minuterie);
    minuterie = 0;
    prevenir(true);
    return true;
  } catch {
    pisteJoue = false;
    return boucleWebAudio();
  }
}

/** La petite boucle jouée par le téléphone (Web Audio), quand le morceau ne peut pas être lu. */
function boucleWebAudio(): boolean {
  try {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return false;
    ctx ??= new C();
    void ctx.resume();
    if (!bruit || !sortie) {
      const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const x = b.getChannelData(0);
      for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
      bruit = b;
      const comp = ctx.createDynamicsCompressor();
      sortie = ctx.createGain();
      sortie.gain.value = 0.7;
      sortie.connect(comp).connect(ctx.destination);
    }
    window.clearTimeout(minuterie);
    pas = 0;
    quand = ctx.currentTime + 0.05;
    boucle();
    prevenir(true);
    return true;
  } catch {
    return false;
  }
}

/** ■ Plus de musique. */
export function arreterMusique() {
  if (!pisteJoue && !minuterie) return;
  pisteJoue = false;
  tour++;
  if (piste) piste.pause();
  window.clearTimeout(minuterie);
  minuterie = 0;
  prevenir(false);
}
