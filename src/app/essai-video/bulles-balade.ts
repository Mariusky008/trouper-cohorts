/**
 * 💬 LES BULLES DE LA BALADE (lot AB3 ; maquette https://claude.ai/artifact/45hPi3HdkFF4hjTogpFuFh, écrans 3 et 3 bis,
 * validée le 17 décembre 2026). Après la prise, le téléphone rejoue la vidéo dans une toile et la réenregistre avec, à
 * chaque moment où un personnage débarque (bouche grande ouverte), ses mots qui jaillissent de sa bouche lettre par
 * lettre, partent dans tous les sens, puis se rangent dans une bulle BD. Les bulles sont donc DANS la vidéo (elles restent
 * sur WhatsApp). Le son de la prise est gardé (WebAudio). Rien ne part au serveur pour ça, aucune dépense.
 */
import { BULLES, type MomentBalade } from "@/lib/direct/balade";

export type BulleBalade = MomentBalade & { texte: string };

const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sortie = (p: number) => {
  // (un léger dépassement à l'arrivée, comme les lettres BD de l'appli)
  const c = 1.7;
  return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
};

/** Les lignes de la bulle, coupées aux mots, sans dépasser `max` pixels. */
function lignes(ctx: CanvasRenderingContext2D, texte: string, max: number): string[] {
  const l: string[] = [];
  let ici = "";
  for (const mot of texte.split(/\s+/).filter(Boolean)) {
    const essai = ici ? `${ici} ${mot}` : mot;
    if (ctx.measureText(essai).width > max && ici) {
      l.push(ici);
      ici = mot;
    } else ici = essai;
  }
  if (ici) l.push(ici);
  return l.slice(0, 4);
}

/** 💬 Une bulle à l'instant `t` (secondes de la vidéo) : rien avant son moment, ni après ses quatre secondes. */
export function dessinerBulle(ctx: CanvasRenderingContext2D, W: number, H: number, b: BulleBalade, t: number) {
  const depart = b.t + 0.25;
  const fin = depart + BULLES.secondes;
  if (!b.texte.trim() || t < depart || t > fin) return;
  const fs = Math.round(W * 0.056);
  ctx.save();
  ctx.font = `900 ${fs}px Impact, "Arial Black", system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const L = lignes(ctx, b.texte.trim(), W * 0.6);
  const lh = fs * 1.15;
  const pad = fs * 0.55;
  const larg = Math.max(...L.map((x) => ctx.measureText(x).width)) + pad * 2;
  const haut = L.length * lh + pad * 2;
  const bx = borne(b.x - larg / 2, W * 0.03, W * 0.97 - larg);
  const by = borne(b.tete - haut - H * 0.03, H * 0.07, H * 0.8 - haut);
  // (où chaque lettre se range)
  const lettres: { c: string; x: number; y: number }[] = [];
  L.forEach((ligne, k) => {
    let x = bx + (larg - ctx.measureText(ligne).width) / 2;
    const y = by + pad + lh * (k + 0.5);
    for (const c of ligne) {
      lettres.push({ c, x, y });
      x += ctx.measureText(c).width;
    }
  });
  const ecoule = t - depart;
  const etale = 0.03 * lettres.length;
  const disparait = borne((fin - t) / 0.35, 0, 1);
  // (le cadre de la bulle, quand les lettres se rangent)
  const cadre = borne((ecoule - etale - 0.15) / 0.3, 0, 1) * disparait;
  if (cadre > 0) {
    ctx.globalAlpha = cadre;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#111";
    ctx.lineWidth = Math.max(2, W * 0.006);
    ctx.beginPath();
    ctx.roundRect?.(bx, by, larg, haut, fs * 0.9);
    ctx.fill();
    ctx.stroke();
    // (la pointe, vers sa bouche)
    const px = borne(b.x, bx + fs, bx + larg - fs);
    ctx.beginPath();
    ctx.moveTo(px - fs * 0.4, by + haut - 1);
    ctx.lineTo(borne(b.x, px - fs * 1.2, px + fs * 1.2), Math.min(b.bouche - fs * 0.3, by + haut + fs * 1.4));
    ctx.lineTo(px + fs * 0.4, by + haut - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // (les lettres : elles jaillissent de sa bouche, partent dans tous les sens, puis se rangent)
  ctx.lineJoin = "round";
  ctx.lineWidth = fs * 0.16;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#111";
  lettres.forEach((l, i) => {
    const p = borne((ecoule - i * 0.03) / 0.5, 0, 1);
    if (p <= 0) return;
    const e = sortie(p);
    const ecart = ((i * 97) % 11) - 5;
    const vol = Math.sin(p * Math.PI) * fs * 2.2;
    const x = b.x + (l.x - b.x) * e + ecart * vol * 0.25;
    const y = b.bouche + (l.y - b.bouche) * e - vol * (0.6 + ((i * 53) % 5) * 0.15);
    ctx.globalAlpha = Math.min(1, p * 4) * disparait;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((1 - p) * ((((i * 137) % 360) - 180) * Math.PI) / 180);
    ctx.scale(0.4 + 0.6 * p, 0.4 + 0.6 * p);
    ctx.strokeText(l.c, 0, 0);
    ctx.fillText(l.c, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

/**
 * 💬 Rejoue la vidéo et la réenregistre avec ses bulles (aussi long que la vidéo). `null` : ce téléphone ne sait pas le
 * faire (la vidéo part alors sans bulles). À appeler depuis un toucher (le son de la vidéo démarre avec lui).
 */
export async function graverLesBulles(
  film: { url: string; duree: number; type: string },
  W: number,
  H: number,
  bulles: BulleBalade[],
  onProgres: (secondes: number) => void,
): Promise<{ blob: Blob; url: string; duree: number; type: string } | null> {
  if (typeof MediaRecorder === "undefined") return null;
  const toile = document.createElement("canvas");
  Object.assign(toile, { width: W, height: H });
  const ctx = toile.getContext("2d");
  if (!ctx || !toile.captureStream) return null;
  const v = document.createElement("video");
  v.playsInline = true;
  v.preload = "auto";
  v.src = film.url;
  let ac: AudioContext | null = null;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    ac = Ctx ? new Ctx() : null;
  } catch {
    ac = null;
  }
  try {
    await new Promise<void>((ok, ko) => {
      v.onloadeddata = () => ok();
      v.onerror = () => ko(new Error("vidéo illisible"));
      setTimeout(() => ko(new Error("trop long")), 10_000);
    });
    const pistes = toile.captureStream(30).getVideoTracks();
    let son: MediaStreamTrack[] = [];
    if (ac) {
      const dest = ac.createMediaStreamDestination();
      ac.createMediaElementSource(v).connect(dest);
      son = dest.stream.getAudioTracks();
      await ac.resume().catch(() => undefined);
    }
    const types = [film.type, "video/mp4", "video/webm"].filter((x) => MediaRecorder.isTypeSupported?.(x));
    const type = types[0] ?? "";
    const rec = new MediaRecorder(new MediaStream([...pistes, ...son]), type ? { mimeType: type } : undefined);
    const morceaux: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
    const fini = new Promise<void>((ok) => (rec.onstop = () => ok()));
    let anime = 0;
    const dessiner = () => {
      ctx.drawImage(v, 0, 0, W, H);
      for (const b of bulles) dessinerBulle(ctx, W, H, b, v.currentTime);
      onProgres(Math.floor(v.currentTime));
      if (!v.ended) anime = requestAnimationFrame(dessiner);
    };
    v.currentTime = 0;
    rec.start(500);
    await v.play();
    dessiner();
    await new Promise<void>((ok) => {
      v.onended = () => ok();
      // (une vidéo dont la durée est mal écrite : on s'arrête à la durée mesurée en filmant)
      setTimeout(ok, (film.duree + 3) * 1000);
    });
    cancelAnimationFrame(anime);
    ctx.drawImage(v, 0, 0, W, H);
    rec.stop();
    await fini;
    pistes.forEach((p) => p.stop());
    const blob = new Blob(morceaux, { type: (type || film.type).split(";")[0] });
    if (!blob.size) return null;
    return { blob, url: URL.createObjectURL(blob), duree: film.duree, type: blob.type };
  } catch {
    return null;
  } finally {
    v.pause();
    void ac?.close().catch(() => undefined);
  }
}
