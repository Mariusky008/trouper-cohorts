/**
 * 🔔 LES BRUITS DU RÉVEIL, fabriqués par le téléphone (aucun fichier, jamais de voix). Il faut un toucher pour ouvrir le son : c'est « Bonne
 * nuit ». Jusqu'au matin, un souffle que personne n'entend garde le son ouvert ; sans lui, l'iPhone le referme.
 */
import { LecteurDeBouche, type Bouche } from "@/lib/direct/live-bouche";
import { leSon } from "../film";

let sortie: { c: AudioContext; m: GainNode } | null = null;
let veille: OscillatorNode | null = null;
let sonnerie = 0;
const R = (a: number, b: number) => a + Math.random() * (b - a);
/** (rien ne s'entasse tant que le son est fermé) */
const pret = () => (sortie && sortie.c.state === "running" ? sortie : null);

/** À appeler pendant un toucher. */
export function ouvrirLeSon() {
  // (📱 l'iPhone : un réveil s'entend même quand le bouton « silencieux » est mis)
  const n = navigator as Navigator & { audioSession?: { type: string } };
  if (n.audioSession) n.audioSession.type = "playback";
  const c = leSon();
  if (sortie) return;
  const m = c.createGain();
  const mur = c.createDynamicsCompressor();
  m.connect(mur).connect(c.destination);
  sortie = { c, m };
}
export const sonOuvert = () => Boolean(pret());
export function veiller(oui: boolean) {
  if (oui && sortie && !veille) {
    const [o, g] = [sortie.c.createOscillator(), sortie.c.createGain()];
    o.frequency.value = 40;
    g.gain.value = 0.0008;
    o.connect(g).connect(sortie.c.destination);
    o.start();
    veille = o;
  } else if (!oui && veille) {
    veille.stop();
    veille = null;
  }
}
/** Il quitte le réveil : le reste de l'appli se tait de nouveau avec le bouton « silencieux ». */
export function fermerLeSon() {
  arreterDeSonner();
  veiller(false);
  const n = navigator as Navigator & { audioSession?: { type: string } };
  if (n.audioSession) n.audioSession.type = "auto";
}

export function note(f: number, quand: number, d: number, v: number, type: OscillatorType = "sine") {
  const o = pret();
  if (!o) return;
  const t = o.c.currentTime + quand;
  const [x, g] = [o.c.createOscillator(), o.c.createGain()];
  x.type = type;
  x.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  x.connect(g).connect(o.m);
  x.start(t);
  x.stop(t + d);
}
/** Un souffle dont le filtre glisse de `f0` à `f1`. */
export function bruit(d: number, f0: number, f1: number, v: number, quand = 0) {
  const o = pret();
  if (!o) return;
  const t = o.c.currentTime + quand;
  const n = Math.ceil(o.c.sampleRate * d);
  const b = o.c.createBuffer(1, n, o.c.sampleRate);
  const x = b.getChannelData(0);
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const [s, q, g] = [o.c.createBufferSource(), o.c.createBiquadFilter(), o.c.createGain()];
  s.buffer = b;
  q.type = "lowpass";
  q.frequency.setValueAtTime(f0, t);
  q.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.value = v;
  s.connect(q).connect(g).connect(o.m);
  s.start(t);
}
export const vibrer = (ms: number | number[]) => {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms);
};

export function arreterDeSonner() {
  window.clearInterval(sonnerie);
  sonnerie = 0;
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(0);
}
const repeter = (un: () => void, ms: number) => {
  arreterDeSonner();
  un();
  sonnerie = window.setInterval(un, ms);
};
/** Il sonne : tout doux, puis de plus en plus fort pendant une minute. */
export function carillon() {
  const debut = Date.now();
  repeter(() => {
    const fort = 0.1 + 0.4 * Math.min(1, (Date.now() - debut) / 60_000);
    [523, 659, 784, 1047, 784].forEach((f, i) => {
      note(f, i * 0.19, 1.3, fort);
      note(f * 2, i * 0.19, 0.5, fort * 0.3);
    });
    if (Date.now() - debut > 15_000) vibrer([300, 200, 300]);
  }, 2600);
}
/** Les cinq minutes sont passées : plus du tout doux. */
export const sirene = () =>
  repeter(() => {
    for (let i = 0; i < 4; i++) note(i % 2 ? 740 : 880, i * 0.13, 0.14, 0.24, "square");
    vibrer(300);
  }, 1000);
export const reprendre = (un: () => void, ms: number) => repeter(un, ms);

/** Une note tenue, qui tremble un peu. */
export function chante(f: number, d: number) {
  const o = pret();
  if (!o) return;
  const t = o.c.currentTime;
  for (const [m, v] of [[1, 0.26], [2, 0.1], [3, 0.06]]) {
    const [x, l, lg, g] = [o.c.createOscillator(), o.c.createOscillator(), o.c.createGain(), o.c.createGain()];
    x.type = "triangle";
    x.frequency.value = f * m;
    l.frequency.value = 6.2;
    lg.gain.value = f * m * 0.018;
    l.connect(lg).connect(x.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.18);
    g.gain.setValueAtTime(v, t + d - 0.2);
    g.gain.linearRampToValueAtTime(0, t + d);
    x.connect(g).connect(o.m);
    for (const q of [x, l]) {
      q.start(t);
      q.stop(t + d);
    }
  }
}
/** Un bébé qui pleure (`fort` : de 0 à 1). */
export function pleure(fort: number) {
  const o = pret();
  if (!o) return;
  for (const [d, f] of [[0, 430], [0.62, 470]]) {
    const t = o.c.currentTime + d;
    const [x, q, v] = [o.c.createOscillator(), o.c.createBiquadFilter(), o.c.createGain()];
    x.type = "sawtooth";
    x.frequency.setValueAtTime(f * 0.8, t);
    x.frequency.linearRampToValueAtTime(f * 1.25, t + 0.14);
    x.frequency.linearRampToValueAtTime(f * 0.7, t + 0.52);
    q.type = "bandpass";
    q.Q.value = 4;
    q.frequency.setValueAtTime(600, t);
    q.frequency.linearRampToValueAtTime(1500, t + 0.16);
    q.frequency.linearRampToValueAtTime(700, t + 0.5);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.5 * fort, t + 0.08);
    v.gain.linearRampToValueAtTime(0, t + 0.55);
    x.connect(q).connect(v).connect(o.m);
    x.start(t);
    x.stop(t + 0.6);
  }
}
export function roulement(s: number) {
  for (let i = 0; i < s * 16; i++) bruit(0.05, 900, 300, 0.12 + (0.3 * i) / (s * 16), i * 0.052);
}
export function applaudit() {
  for (let i = 0; i < 70; i++) bruit(0.05, 3800 + R(-900, 900), 1500, 0.3 * (1 - i / 80), i * 0.032 + R(0, 0.02));
}

// ─── la vraie voix d'un ami ───
export const chargerVoix = (adresse: string): Promise<AudioBuffer | null> =>
  fetch(adresse)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((o) => leSon().decodeAudioData(o))
    .catch(() => null);
/** Il la dit, et sa bouche la suit. `fini` arrive aussi quand on la coupe. */
export function direUneVoix(son: AudioBuffer): { fini: Promise<void>; bouche: () => Bouche; couper: () => void } | null {
  const o = pret();
  if (!o) return null;
  const [s, a, g] = [o.c.createBufferSource(), o.c.createAnalyser(), o.c.createGain()];
  a.fftSize = 1024;
  a.smoothingTimeConstant = 0;
  g.gain.value = 1.5;
  s.buffer = son;
  s.connect(a).connect(g).connect(o.m);
  const [onde, spectre] = [new Float32Array(a.fftSize), new Float32Array(a.frequencyBinCount)];
  const lecteur = new LecteurDeBouche();
  const fini = new Promise<void>((ok) => (s.onended = () => ok()));
  s.start();
  return {
    fini,
    bouche: () => {
      a.getFloatTimeDomainData(onde);
      a.getFloatFrequencyData(spectre);
      return lecteur.lire(onde, spectre, o.c.sampleRate, performance.now());
    },
    couper: () => s.stop(),
  };
}
