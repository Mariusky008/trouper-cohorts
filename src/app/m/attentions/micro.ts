/** 🎙️ LE MICRO D'UNE ATTENTION : souffler sur des bougies, parler au ciel. Rien n'est gardé, sauf la voix qu'il envoie. */
import { VOCAL_MAX_S } from "@/lib/direct/mini-pieces";
import { leSon } from "../film";
import { enWav } from "../preparer";

const ouvrir = (audio: MediaTrackConstraints | true) => navigator.mediaDevices?.getUserMedia({ audio }).catch(() => null) ?? Promise.resolve(null);
/** Il l'a déjà permis ici : on n'a pas à redemander. */
export const microPermis = () =>
  Promise.resolve(navigator.permissions?.query({ name: "microphone" as PermissionName }))
    .then((p) => p?.state === "granted")
    .catch(() => false);

/** 🌬️ La force de son souffle, de 0 à 1 : un grondement grave et continu, pas une voix ni un claquement. `null` : pas de micro. */
export async function ecouterSouffle(): Promise<{ force: () => number; couper: () => void } | null> {
  const c = leSon();
  // (sans les filtres du téléphone : ils prennent un souffle pour du bruit, et l'effacent)
  const flux = await ouvrir({ echoCancellation: false, noiseSuppression: false, autoGainControl: false });
  if (!flux) return null;
  const [source, a] = [c.createMediaStreamSource(flux), c.createAnalyser()];
  a.fftSize = 1024;
  source.connect(a);
  const onde = new Uint8Array(a.fftSize);
  let tenu = 0;
  let avant = performance.now();
  return {
    force: () => {
      a.getByteTimeDomainData(onde);
      let [somme, passages] = [0, 0];
      for (let i = 0; i < onde.length; i++) {
        const v = (onde[i] - 128) / 128;
        somme += v * v;
        if (i && onde[i] >= 128 !== onde[i - 1] >= 128) passages++;
      }
      const fort = Math.sqrt(somme / onde.length) > 0.09 && passages > 6;
      const la = performance.now();
      const dt = (la - avant) / 1000;
      avant = la;
      // (tenu un quart de seconde : une porte qui claque n'éteint rien)
      tenu = Math.min(0.6, Math.max(0, tenu + (fort ? dt : -dt * 2)));
      return Math.min(1, Math.max(0, (tenu - 0.15) / 0.2));
    },
    couper: () => {
      source.disconnect();
      flux.getTracks().forEach((t) => t.stop());
    },
  };
}

/** 🗣️ Sa vraie voix, tant qu'il garde le doigt appuyé. `onde` : ce qui fait danser le ciel ; `finir` : un WAV, ou `null` (trop court). */
export type Dictee = { analyse: AnalyserNode; commencer: () => void; finir: () => Promise<string | null>; couper: () => void };
export async function ouvrirDictee(): Promise<Dictee | null> {
  const c = leSon();
  const flux = await ouvrir(true);
  if (!flux || typeof MediaRecorder === "undefined") return null;
  const [source, analyse] = [c.createMediaStreamSource(flux), c.createAnalyser()];
  analyse.fftSize = 256;
  analyse.smoothingTimeConstant = 0.72;
  source.connect(analyse);
  let en: { appareil: MediaRecorder; fini: Promise<Blob>; garde: number } | null = null;
  return {
    analyse,
    commencer() {
      if (en) return;
      const appareil = new MediaRecorder(flux);
      const morceaux: Blob[] = [];
      appareil.ondataavailable = (e) => void morceaux.push(e.data);
      const fini = new Promise<Blob>((ok) => (appareil.onstop = () => ok(new Blob(morceaux, { type: appareil.mimeType }))));
      appareil.start();
      en = { appareil, fini, garde: window.setTimeout(() => appareil.state !== "inactive" && appareil.stop(), VOCAL_MAX_S * 1000) };
    },
    async finir() {
      if (!en) return null;
      const { appareil, fini, garde } = en;
      en = null;
      window.clearTimeout(garde);
      if (appareil.state !== "inactive") appareil.stop();
      const son = await fini
        .then((b) => b.arrayBuffer())
        .then((o) => c.decodeAudioData(o))
        .catch(() => null);
      return son && son.duration > 1 ? enWav(son) : null;
    },
    couper() {
      if (en && en.appareil.state !== "inactive") en.appareil.stop();
      en = null;
      source.disconnect();
      flux.getTracks().forEach((t) => t.stop());
    },
  };
}
