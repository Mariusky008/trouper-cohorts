/**
 * 📤 SA FIGURINE EN « GIF » (lot FJ5, `docs/univers/mini-serie.md` § 6) : un de ses rushes, en boucle, avec sa vraie voix
 * ou un mot, marqué ClikMe, à envoyer dans tes conversations ou sur WhatsApp. Fabriqué DANS LE TÉLÉPHONE (rien sur le serveur),
 * comme le clip de 21 h : un canevas 9:16 filmé (`captureStream` + `MediaRecorder`). Messages et WhatsApp lisent ces
 * petites vidéos muettes ou parlantes comme des GIF (lecture en boucle) ; on garde donc une vidéo, plus légère qu'un GIF.
 */
import { formatVideo } from "@/app/univers/salons/video-du-moment";

export const GIF = { largeur: 540, hauteur: 960, ips: 30, debit: 2_000_000, minS: 3, maxS: 5, motMax: 40, voixMaxS: 4 } as const;

export type RushAEnvoyer = { cle: string; video: string; debut?: number; fin?: number };
/** Le nom de chaque rush, tel qu'on le choisit pour l'envoyer. */
export const NOMS_RUSHES: Record<string, { e: string; nom: string }> = {
  rit: { e: "😂", nom: "Je ris" },
  larmes: { e: "🤣", nom: "Mort de rire" },
  choc: { e: "😮", nom: "Choqué" },
  hurle: { e: "😱", nom: "Je hurle" },
  cache: { e: "🙈", nom: "Je me cache" },
  malin: { e: "😏", nom: "Le malin" },
  marche: { e: "🚶", nom: "J’arrive" },
  g34: { e: "💬", nom: "Je papote" },
  d34: { e: "👉", nom: "J’accuse" },
  debout: { e: "🗣️", nom: "Je raconte" },
  part: { e: "🚪", nom: "Je m’en vais" },
  dos: { e: "🙄", nom: "Je tourne le dos" },
};
export const PHRASES_GIF = {
  ouvrir: "📤 Envoie ton Mini-moi",
  sous: "Un de tes plans, avec ta voix ou un mot, à envoyer dans tes conversations ou sur WhatsApp",
  plan: "Choisis un plan",
  mot: "Un mot (facultatif)",
  voix: "🎙 Ma voix (4 s)",
  voixEnCours: (s: number) => `⏹ J’arrête (${s} s)`,
  voixPrete: "✓ Ta voix est prête",
  voixRefaire: "↻ Refaire",
  voixMicro: "Le micro ne s’ouvre pas : autorise-le dans les réglages.",
  fabriquer: "✨ Fabriquer",
  enCours: "Ton Mini-moi se prépare…",
  envoyer: "📤 Envoyer",
  garder: "⬇️ Garder",
  rate: "Ce téléphone ne sait pas encore fabriquer la vidéo.",
  fermer: "Fermer",
} as const;

const chargerVideo = (src: string) =>
  new Promise<HTMLVideoElement | null>((ok) => {
    const v = document.createElement("video");
    let fait = false;
    const fini = (x: HTMLVideoElement | null) => {
      if (fait) return;
      fait = true;
      window.clearTimeout(attente);
      ok(x);
    };
    const attente = window.setTimeout(() => fini(null), 8000);
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    v.preload = "auto";
    v.onloadeddata = () => fini(v);
    v.onerror = () => fini(null);
    v.src = src;
    v.load();
  });

/** Le mot coupé en lignes qui tiennent dans la largeur. */
function lignes(c: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
  const mots = texte.split(/\s+/).filter(Boolean);
  const l: string[] = [];
  let ligne = "";
  for (const m of mots) {
    const essai = ligne ? `${ligne} ${m}` : m;
    if (c.measureText(essai).width > largeur && ligne) {
      l.push(ligne);
      ligne = m;
    } else ligne = essai;
  }
  if (ligne) l.push(ligne);
  return l.slice(0, 3);
}

/**
 * La petite vidéo, prête à partager ; `null` : ce téléphone ne sait pas filmer un canevas, ou le rush ne se charge pas.
 * `ctx` : le son du téléphone, réveillé dans le toucher « Fabriquer » ; `voix` : ce qu'il a dit au micro.
 */
export async function fabriquerFigurineGif({ rush, mot, voix, ctx, police }: { rush: RushAEnvoyer; mot: string; voix: Blob | null; ctx: AudioContext | null; police: string }): Promise<File | null> {
  const format = formatVideo(Boolean(voix && ctx));
  if (!format) return null;
  const v = await chargerVideo(rush.video);
  if (!v || !v.videoWidth) return null;
  const { largeur: W, hauteur: H, ips, debit } = GIF;
  const toile = document.createElement("canvas");
  toile.width = W;
  toile.height = H;
  const c = toile.getContext("2d");
  if (!c) return null;
  // (sa voix : décodée, jouée dans la vidéo ; la durée suit sa voix, entre 3 et 5 s)
  let piste: MediaStreamTrack | null = null;
  let lancer: (() => void) | null = null;
  let dureeVoix = 0;
  if (voix && ctx) {
    try {
      if (ctx.state === "suspended") await ctx.resume().catch(() => undefined);
      const tampon = await ctx.decodeAudioData(await voix.arrayBuffer());
      const sortie = ctx.createMediaStreamDestination();
      piste = sortie.stream.getAudioTracks()[0] ?? null;
      dureeVoix = Math.min(tampon.duration, GIF.voixMaxS);
      lancer = () => {
        const l = ctx.createBufferSource();
        l.buffer = tampon;
        l.connect(sortie);
        l.start(ctx.currentTime + 0.15, 0, dureeVoix);
      };
    } catch {
      piste = null;
    }
  }
  const ms = Math.round(Math.min(GIF.maxS, Math.max(GIF.minS, dureeVoix + 0.6)) * 1000);
  const debut0 = rush.debut ?? 0;
  if (debut0) v.currentTime = debut0;
  await v.play().catch(() => undefined);

  const dessiner = (s: number) => {
    if (rush.fin !== undefined && v.currentTime >= rush.fin) v.currentTime = debut0;
    c.fillStyle = "#12060f";
    c.fillRect(0, 0, W, H);
    // (le rush remplit l'image, recadré vers le haut : la tête reste dedans)
    const rv = v.videoWidth / v.videoHeight;
    const rc = W / H;
    const [sw, sh] = rv > rc ? [v.videoHeight * rc, v.videoHeight] : [v.videoWidth, v.videoWidth / rc];
    c.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) * 0.3, sw, sh, 0, 0, W, H);
    // (le mot, en bas, comme une légende)
    if (mot) {
      c.font = `900 46px ${police}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const l = lignes(c, mot, W - 80);
      const y0 = H - 120 - (l.length - 1) * 54;
      const k = Math.min(1, s / 0.35);
      c.globalAlpha = k;
      l.forEach((x, i) => {
        c.lineWidth = 10;
        c.strokeStyle = "rgba(0,0,0,.75)";
        c.strokeText(x, W / 2, y0 + i * 54);
        c.fillStyle = "#FFF4E6";
        c.fillText(x, W / 2, y0 + i * 54);
      });
      c.globalAlpha = 1;
    }
    // (la marque ClikMe, en haut)
    c.font = `900 30px ${police}`;
    c.textAlign = "left";
    c.textBaseline = "top";
    c.lineWidth = 6;
    c.strokeStyle = "rgba(0,0,0,.55)";
    c.strokeText("ClikMe", 26, 24);
    c.fillStyle = "#FF2E9A";
    c.fillText("ClikMe", 26, 24);
  };

  dessiner(0);
  const filmee = (toile as HTMLCanvasElement & { captureStream: (ips?: number) => MediaStream }).captureStream(ips);
  const flux = piste ? new MediaStream([...filmee.getVideoTracks(), piste]) : filmee;
  const ranger = () => {
    flux.getTracks().forEach((x) => x.stop());
    v.pause();
    v.removeAttribute("src");
    v.load();
  };
  let enreg: MediaRecorder;
  try {
    enreg = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: debit, ...(piste ? { audioBitsPerSecond: 96_000 } : {}) });
  } catch {
    ranger();
    return null;
  }
  const morceaux: Blob[] = [];
  enreg.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
  const fin = new Promise<void>((ok) => {
    enreg.onstop = () => ok();
    enreg.onerror = () => ok();
  });
  enreg.start(250);
  lancer?.();
  const t0 = performance.now();
  await new Promise<void>((ok) => {
    const tour = () => {
      const t = performance.now() - t0;
      dessiner(Math.min(t, ms) / 1000);
      if (t >= ms) return ok();
      if (document.hidden) window.setTimeout(tour, 1000 / ips);
      else requestAnimationFrame(tour);
    };
    requestAnimationFrame(tour);
  });
  if (enreg.state !== "inactive") {
    enreg.requestData?.();
    enreg.stop();
  }
  await Promise.race([fin, new Promise((ok) => window.setTimeout(ok, 3000))]);
  ranger();
  if (!morceaux.length) return null;
  const type = format.split(";")[0];
  const blob = new Blob(morceaux, { type });
  if (blob.size < 5_000) return null;
  return new File([blob], `clikme-ma-figurine.${type === "video/mp4" ? "mp4" : "webm"}`, { type });
}
