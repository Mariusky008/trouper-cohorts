/**
 * 🔊 Les bruits des matins, fabriqués par le téléphone (aucun fichier, jamais de voix de synthèse), et une vraie voix, dont on mesure la
 * force pendant qu'elle se joue. Tant que le son n'est pas ouvert (il faut un toucher), rien ne se joue : rien ne s'entasse non plus.
 */
import { leSon } from "../film";

let sortie: { c: AudioContext; m: GainNode; brut: AudioBuffer } | null = null;
let muet = false;
const pret = () => (sortie && sortie.c.state === "running" ? sortie : null);
const au = (a: number, b: number) => a + Math.random() * (b - a);

function enveloppe(g: GainNode, v: number, a: number, d: number, t: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
/** Un souffle filtré : `v` sa force, `a` sa montée, `d` sa descente, `f2` où glisse le filtre, `retard` en secondes. */
function bruit(type: BiquadFilterType, f: number, q: number, v: number, a: number, d: number, f2?: number, retard = 0) {
  const o = pret();
  if (!o) return;
  const t = o.c.currentTime + retard;
  const [s, b, g] = [o.c.createBufferSource(), o.c.createBiquadFilter(), o.c.createGain()];
  s.buffer = o.brut;
  s.loop = true;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  enveloppe(g, v, a, d, t);
  s.connect(b).connect(g).connect(o.m);
  s.start(t, Math.random());
  s.stop(t + a + d + 0.1);
}
function note(f: number, v: number, a: number, d: number, type: OscillatorType = "sine", f2?: number, retard = 0) {
  const o = pret();
  if (!o) return;
  const t = o.c.currentTime + retard;
  const [x, g] = [o.c.createOscillator(), o.c.createGain()];
  x.type = type;
  x.frequency.setValueAtTime(f, t);
  if (f2) x.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  enveloppe(g, v, a, d, t);
  x.connect(g).connect(o.m);
  x.start(t);
  x.stop(t + a + d + 0.1);
}

/** Une voix qui se joue : sa force de 0 à 1, et si elle a fini. */
export type VoixJouee = { force: () => number; finie: () => boolean; arreter: () => void };

export const Sons = {
  /** (pendant un toucher) */
  ouvrir() {
    const c = leSon();
    if (sortie) return;
    const m = c.createGain();
    m.gain.value = muet ? 0 : 0.8;
    m.connect(c.destination);
    const brut = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = brut.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    sortie = { c, m, brut };
  },
  couper(oui: boolean) {
    muet = oui;
    if (sortie) sortie.m.gain.value = oui ? 0 : 0.8;
  },
  /** (une fenêtre s'allume) */
  fenetre(k: number) {
    note([523, 587, 659, 784, 880, 1047, 1175, 1319][k % 8] * (k % 3 ? 1 : 0.5), 0.05, 0.004, 0.5);
  },
  toc() {
    note(120, 0.7, 0.004, 0.16, "sine", 60);
    bruit("highpass", 3500, 0.7, 0.35, 0.002, 0.09);
  },
  fele() {
    bruit("highpass", 5000, 1, 0.5, 0.002, 0.12);
    for (let i = 0; i < 6; i++) note(au(2500, 7000), 0.05, 0.002, 0.12, "triangle", undefined, Math.random() * 0.16);
  },
  casse() {
    note(90, 0.8, 0.004, 0.5, "sine", 34);
    bruit("highpass", 2600, 0.6, 0.8, 0.003, 0.7);
    for (let i = 0; i < 34; i++) note(au(1800, 8300), 0.05, 0.002, au(0.1, 0.4), "triangle", undefined, au(0.05, 1.35));
  },
  boum(v = 1) {
    note(62, 0.95 * v, 0.01, 0.9, "sine", 26);
    bruit("lowpass", 240, 0.7, 0.8 * v, 0.01, 0.7, 60);
  },
  frotte: () => bruit("bandpass", au(900, 1400), 3, 0.05, 0.02, 0.1),
  souffle: (d = 1.4, v = 0.25) => bruit("bandpass", 300, 0.8, v, d * 0.4, d * 0.6, 1500),
  etoile() {
    const g = [523, 587, 659, 784, 880, 1047, 1175, 1319];
    for (let i = 0; i < 14; i++) note(g[i % 8] * (i > 7 ? 2 : 1), 0.05, 0.01, 1.1, "sine", undefined, i * 0.055 + Math.random() * 0.03);
  },
  pof() {
    bruit("lowpass", 1800, 0.8, 0.8, 0.003, 0.3, 300);
    note(200, 0.4, 0.004, 0.2, "sine", 70);
  },
  /** le déclic d'un appareil, et son flash qui se recharge */
  photo() {
    bruit("highpass", 2600, 0.9, 0.7, 0.001, 0.045);
    bruit("highpass", 1800, 0.9, 0.45, 0.001, 0.06, undefined, 0.075);
    note(90, 0.35, 0.003, 0.14, "sine", 45);
    note(2600, 0.018, 0.1, 0.7, "sine", 7200, 0.12);
  },
  /** des centaines de photos qui se retournent */
  cartes() {
    for (let i = 0; i < 16; i++) bruit("bandpass", au(1400, 3600), 2.5, 0.13, 0.002, 0.035, undefined, i * 0.035 + Math.random() * 0.02);
    bruit("bandpass", 500, 0.8, 0.12, 0.25, 0.5, 1600);
  },
  plonge: () => bruit("bandpass", 250, 0.9, 0.3, 0.9, 1.1, 1800),
  /** 🎙️ Sa vraie voix ; `echo` : la place qu'elle prend. */
  async dire(adresse: string, echo: number): Promise<VoixJouee | null> {
    const o = sortie;
    if (!o) return null;
    const son = await fetch(adresse)
      .then((r) => r.arrayBuffer())
      .then((b) => o.c.decodeAudioData(b))
      .catch(() => null);
    if (!son) return null;
    const [s, oreille, g] = [o.c.createBufferSource(), o.c.createAnalyser(), o.c.createGain()];
    s.buffer = son;
    oreille.fftSize = 1024;
    g.gain.value = 1.25;
    s.connect(oreille).connect(g).connect(o.m);
    if (echo) {
      const n = Math.floor(o.c.sampleRate * 2.2);
      const salle = o.c.createBuffer(2, n, o.c.sampleRate);
      for (let k = 0; k < 2; k++) {
        const d = salle.getChannelData(k);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
      }
      const [v, w] = [o.c.createConvolver(), o.c.createGain()];
      v.buffer = salle;
      w.gain.value = echo;
      oreille.connect(v).connect(w).connect(o.m);
    }
    let fini = false;
    let force = 0;
    const onde = new Float32Array(1024);
    s.onended = () => (fini = true);
    s.start();
    return {
      force() {
        if (fini) return 0;
        oreille.getFloatTimeDomainData(onde);
        const v = Math.min(1, Math.sqrt(onde.reduce((x, y) => x + y * y, 0) / 1024) * 4.2);
        force += (v - force) * (v > force ? 0.75 : 0.4);
        return force;
      },
      finie: () => fini,
      arreter: () => {
        fini = true;
        s.stop();
      },
    };
  },
};
