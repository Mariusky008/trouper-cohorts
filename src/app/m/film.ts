"use client";

/**
 * 🎥 LE CLIP DU PETIT CLIKME (lot MC7) : la scène du canvas filmée par le téléphone lui-même, avec sa vraie voix et le son de
 * sa vidéo. Aucun serveur, 0 €, et jamais de voix de synthèse. En MP4 quand le téléphone sait le faire, sinon en WebM.
 */
export const CLIP_MAX = 15;
export const VOIX_MAX = 10;

const FORMATS = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
/** Le format que ce téléphone sait filmer ("" : il ne sait pas). */
export function formatDuClip(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") return "";
  return FORMATS.find((f) => MediaRecorder.isTypeSupported(f)) ?? "";
}

let contexte: AudioContext | null = null;
/** (à demander pendant un geste : le téléphone n'ouvre pas le son autrement) */
export function leSon(): AudioContext {
  contexte ??= new AudioContext();
  if (contexte.state !== "running") void contexte.resume().catch(() => undefined);
  return contexte;
}
/** Le son d'une vidéo ne se branche qu'une fois. */
const branchees = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>();

export type Prise = {
  canvas: HTMLCanvasElement;
  voix: AudioBuffer | null;
  film: HTMLVideoElement | null;
  /** la force de sa voix, de 0 à 1 (il bouge en parlant) */
  parle: (force: number) => void;
};
/** Filme la scène du début à la fin de sa voix, ou de sa vidéo. À appeler pendant un geste. */
export async function filmer({ canvas, voix, film, parle }: Prise): Promise<File> {
  const format = formatDuClip();
  if (!format) throw new Error("ce téléphone ne filme pas");
  const son = leSon();
  const sortie = son.createMediaStreamDestination();
  const deVoix = voix ? voix.duration + 0.5 : 0;
  const defaire: (() => void)[] = [];
  if (film) {
    let source = branchees.get(film);
    if (!source) branchees.set(film, (source = son.createMediaElementSource(film)));
    // (sa voix passe devant le bruit de la vidéo)
    const volume = son.createGain();
    volume.gain.value = voix ? 0.3 : 1;
    source.connect(volume).connect(sortie);
    defaire.push(() => {
      source.disconnect();
      volume.disconnect();
      film.muted = true;
      film.loop = true;
      void film.play().catch(() => undefined);
    });
    film.pause();
    film.muted = false;
    film.loop = false;
    film.currentTime = 0;
    await film.play();
  }
  const flux = canvas.captureStream(30);
  for (const piste of sortie.stream.getAudioTracks()) flux.addTrack(piste);
  const appareil = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: 5_000_000 });
  const morceaux: Blob[] = [];
  const fini = new Promise<void>((ok, ko) => {
    appareil.ondataavailable = (e) => void (e.data.size && morceaux.push(e.data));
    appareil.onstop = () => ok();
    appareil.onerror = () => ko(new Error("tournage"));
  });
  appareil.start(500);
  if (voix) {
    const source = son.createBufferSource();
    source.buffer = voix;
    const oreille = son.createAnalyser();
    oreille.fftSize = 512;
    source.connect(oreille).connect(sortie);
    source.start();
    const onde = new Float32Array(oreille.fftSize);
    const t = window.setInterval(() => {
      oreille.getFloatTimeDomainData(onde);
      parle(Math.min(1, Math.sqrt(onde.reduce((s, x) => s + x * x, 0) / onde.length) * 6));
    }, 60);
    defaire.push(() => {
      window.clearInterval(t);
      parle(0);
    });
  }
  // (jusqu'au bout de sa vidéo et de sa voix : une vidéo de téléphone ne dit pas toujours sa durée)
  const attendre = (ms: number) => new Promise<unknown>((ok) => setTimeout(ok, ms));
  const auBout = film ? Promise.race([attendre(CLIP_MAX * 1000), film.ended ? null : new Promise((ok) => film.addEventListener("ended", ok, { once: true }))]) : null;
  await Promise.all([auBout, attendre(deVoix * 1000)]);
  appareil.stop();
  await fini;
  defaire.forEach((f) => f());
  flux.getTracks().forEach((x) => x.stop());
  const type = format.split(";")[0];
  return new File(morceaux, `mon-mini-moi.${type.endsWith("mp4") ? "mp4" : "webm"}`, { type });
}
