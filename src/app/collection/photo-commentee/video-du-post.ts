"use client";

/**
 * 📤 LA VIDÉO DE 8 S DE MON POST (lot AM6, `docs/univers/inviter-ajouter-partager.md`, maquette validée le 17 décembre
 * 2026, écran 7). Le téléphone la fabrique lui-même, sans serveur (rien à payer), comme la vidéo du moment
 * (`univers/salons/video-du-moment.ts`) : un canevas 720 × 1280 filmé (`captureStream` + `MediaRecorder`), en MP4 quand le
 * téléphone sait le faire, sinon en WebM ; il ne sait pas : pas de vidéo, le lien suffit. Muette : jamais de voix de
 * synthèse, jamais de bruitage.
 *
 * Le montage (`MONTAGE_POST`) : ma photo ; ma figurine qui s'assoit sur le bord bas ; ma phrase en bulle ; une place libre
 * qui brille à côté d'elle, « TA PLACE ? » ; puis la fin, « Crée ta figurine pour t'asseoir » et l'adresse du lien. La photo
 * et la figurine sont lues à notre adresse (`/post/<id>/photo`, `/post/<id>/figurine`) : la toile reste filmable.
 */
import { MONTAGE_POST as M, PHRASES_PARTAGE as P, VIDEO_POST as V } from "@/lib/direct/amis";
import { signaler } from "@/lib/signaler";

const FORMATS = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

/** Le format que ce téléphone sait filmer ("" : il ne sait pas). */
export function formatVideoPost(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined") return "";
  if (typeof (HTMLCanvasElement.prototype as { captureStream?: unknown }).captureStream !== "function") return "";
  return FORMATS.find((f) => MediaRecorder.isTypeSupported?.(f)) ?? "";
}

const rate = (etape: string, format: string, e?: unknown) => {
  signaler(`partage du post · vidéo · ${etape}`, e ?? new Error(`vidéo du post : ${etape} (${format || "aucun format"})`));
  return null;
};

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });

const borne = (x: number) => Math.min(1, Math.max(0, x));
const sortie = (x: number) => 1 - Math.pow(1 - borne(x), 3);

function arrondi(c: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + l, y, x + l, y + h, r);
  c.arcTo(x + l, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + l, y, r);
  c.closePath();
}

function lignes(c: CanvasRenderingContext2D, texte: string, max: number, n = 4): string[] {
  const out: string[] = [];
  let l = "";
  for (const m of texte.split(/\s+/).filter(Boolean)) {
    const essai = l ? `${l} ${m}` : m;
    if (c.measureText(essai).width <= max || !l) l = essai;
    else {
      out.push(l);
      l = m;
    }
  }
  if (l) out.push(l);
  return out.length > n ? [...out.slice(0, n - 1), `${out.slice(n - 1).join(" ").slice(0, 22)}…`] : out;
}

/** Fabrique la vidéo de 8 s du partage `id` ; `null` : le téléphone ne sait pas filmer, ou la photo manque. */
export async function fabriquerVideoDuPost({ id, texte, police }: { id: string; texte: string; police: string }): Promise<File | null> {
  const format = formatVideoPost();
  if (!format) return null;
  const [photo, fig] = await Promise.all([image(`/post/${id}/photo`), image(`/post/${id}/figurine`)]);
  if (!photo) return rate("photo introuvable", format);
  try {
    await document.fonts?.load(`64px ${police}`);
  } catch {
    /* (la police du système) */
  }
  const toile = document.createElement("canvas");
  toile.width = V.largeur;
  toile.height = V.hauteur;
  const c = toile.getContext("2d");
  if (!c) return rate("pas de toile", format);
  // (📱 l'iPhone ne filme pas toujours une toile hors de la page : posée, invisible, le temps du tournage)
  toile.setAttribute("aria-hidden", "true");
  toile.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1";
  document.body.appendChild(toile);
  try {
    return await tourner({ id, texte, police, format, toile, c, photo, fig });
  } catch (e) {
    return rate("exception", format, e);
  } finally {
    toile.remove();
  }
}

async function tourner(o: { id: string; texte: string; police: string; format: string; toile: HTMLCanvasElement; c: CanvasRenderingContext2D; photo: HTMLImageElement; fig: HTMLImageElement | null }): Promise<File | null> {
  const { id, texte, police, format, toile, c, photo, fig } = o;
  const { largeur: W, hauteur: H, ms, ips, debit } = V;
  const systeme = `system-ui,-apple-system,"Segoe UI",sans-serif`;
  const adresse = `${window.location.host}/post/${id}`;
  // (la photo couvre l'écran ; un très léger zoom tout du long)
  const couvre = Math.max(W / photo.naturalWidth, H / photo.naturalHeight);
  const hFig = 380;
  const lFig = fig ? (fig.naturalWidth / fig.naturalHeight) * hFig : 0;
  const sol = H - 40;
  const place = { l: 190, h: 250, x: W - 40 - 190, y: sol - 250 };

  const dessiner = (ms_: number) => {
    const s = ms_ / 1000;
    c.save();
    c.fillStyle = "#0b0806";
    c.fillRect(0, 0, W, H);
    const z = couvre * (1 + 0.05 * (s / (ms / 1000)));
    const pl = photo.naturalWidth * z;
    const ph = photo.naturalHeight * z;
    c.drawImage(photo, (W - pl) / 2, (H - ph) / 2, pl, ph);
    const bas = c.createLinearGradient(0, H * 0.6, 0, H);
    bas.addColorStop(0, "rgba(0,0,0,0)");
    bas.addColorStop(1, "rgba(0,0,0,.6)");
    c.fillStyle = bas;
    c.fillRect(0, 0, W, H);

    // ma figurine qui s'assoit sur le bord bas
    if (fig && s >= M.assise) {
      const k = sortie((s - M.assise) / 0.8);
      c.globalAlpha = k;
      c.drawImage(fig, 40, sol - hFig + (1 - k) * 200, lFig, hFig);
      c.globalAlpha = 1;
    }
    // ma phrase en bulle, en haut
    if (texte && s >= M.bulle) {
      const k = sortie((s - M.bulle) / 0.35);
      c.font = `800 44px ${police}, ${systeme}`;
      const ls = lignes(c, texte, W - 140);
      const h = ls.length * 54 + 40;
      c.save();
      c.translate(W / 2, 90 + h / 2);
      c.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
      c.globalAlpha = k;
      arrondi(c, -(W - 80) / 2, -h / 2, W - 80, h, 30);
      c.fillStyle = "#fff4e6";
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = "#1a0f0a";
      c.stroke();
      c.fillStyle = "#1a0f0a";
      c.textAlign = "left";
      c.textBaseline = "top";
      ls.forEach((l, i) => c.fillText(l, -(W - 80) / 2 + 30, -h / 2 + 22 + i * 54));
      c.restore();
    }
    // la place libre qui brille : « TA PLACE ? »
    if (s >= M.place) {
      const k = sortie((s - M.place) / 0.5);
      const pulse = 0.5 + 0.5 * Math.sin((s - M.place) * 4);
      c.save();
      c.globalAlpha = k;
      c.shadowColor = "rgba(242,196,107,.9)";
      c.shadowBlur = 24 + 26 * pulse;
      c.setLineDash([22, 14]);
      c.lineWidth = 8;
      c.strokeStyle = "#F2C46B";
      arrondi(c, place.x, place.y, place.l, place.h, 30);
      c.fillStyle = "rgba(242,196,107,.12)";
      c.fill();
      c.stroke();
      c.setLineDash([]);
      c.shadowBlur = 0;
      c.fillStyle = "#F2C46B";
      c.font = `900 40px ${police}, ${systeme}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const [a, b] = P.taPlace.split(" ");
      c.fillText(a, place.x + place.l / 2, place.y + place.h / 2 - 26);
      c.fillText(b ?? "", place.x + place.l / 2, place.y + place.h / 2 + 26);
      c.restore();
    }
    // la fin
    if (s >= M.fin) {
      const k = sortie((s - M.fin) / 0.5);
      c.fillStyle = `rgba(11,8,6,${0.82 * k})`;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = k;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.shadowColor = "#FF2E9A";
      c.shadowBlur = 30;
      c.fillStyle = "#ffe3f1";
      c.font = `900 96px ${police}, ${systeme}`;
      c.fillText(P.taPlace, W / 2, H / 2 - 120);
      c.shadowBlur = 0;
      c.fillStyle = "#fff4e6";
      c.font = `800 42px ${police}, ${systeme}`;
      lignes(c, P.creer.replace(/^\S+\s/, ""), W - 120, 2).forEach((l, i) => c.fillText(l, W / 2, H / 2 + 10 + i * 54));
      c.fillStyle = "#F2C46B";
      c.font = `800 36px ${systeme}`;
      c.fillText(adresse, W / 2, H / 2 + 190);
      c.globalAlpha = 1;
    }
    c.restore();
  };

  dessiner(0);
  const flux = (toile as HTMLCanvasElement & { captureStream: (ips?: number) => MediaStream }).captureStream(ips);
  const enreg = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: debit });
  const morceaux: Blob[] = [];
  enreg.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
  let panne: unknown = null;
  const fin = new Promise<void>((ok) => {
    enreg.onstop = () => ok();
    enreg.onerror = (x) => {
      panne = (x as unknown as { error?: unknown }).error ?? x;
      ok();
    };
  });
  enreg.start(250);
  const debut = performance.now();
  await new Promise<void>((ok) => {
    const tour = () => {
      const t = performance.now() - debut;
      dessiner(Math.min(t, ms));
      if (t >= ms) return ok();
      if (document.hidden) window.setTimeout(tour, 1000 / ips);
      else requestAnimationFrame(tour);
    };
    requestAnimationFrame(tour);
  });
  // (🍎 comme la vidéo du moment : on laisse l'enregistreur finir, trois secondes au plus, puis on coupe)
  if (enreg.state !== "inactive") {
    enreg.requestData?.();
    enreg.stop();
  }
  const aTemps = await Promise.race([fin.then(() => true), new Promise<boolean>((ok) => window.setTimeout(() => ok(false), 3000))]);
  flux.getTracks().forEach((x) => x.stop());
  if (panne) return rate("enregistreur", format, panne);
  if (!morceaux.length) return rate(aTemps ? "rien de filmé" : "enregistreur muet", format);
  const type = format.split(";")[0];
  const blob = new Blob(morceaux, { type });
  if (blob.size < 10_000) return rate("vidéo vide", format);
  return new File([blob], `clikme-post.${type === "video/mp4" ? "mp4" : "webm"}`, { type });
}
