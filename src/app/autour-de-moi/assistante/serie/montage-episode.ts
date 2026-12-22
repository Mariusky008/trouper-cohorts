"use client";

/**
 * 🎬 CLIKME PRO — LE MONTAGE D'UN ÉPISODE, DANS LE TÉLÉPHONE (lot P2, `docs/univers/clikme-pro.md` § 11.3 bis et 12.2).
 *
 * Une toile 720 × 1280 filmée (`captureStream` + `MediaRecorder`, MP4 quand le téléphone sait, sinon WebM), avec le son
 * (Web Audio : les voix gardées de chaque réplique). Le montage, celui des essais du 20 décembre 2026 :
 *   · un carton d'ouverture (le commerce, « Épisode n · jour », le titre) ;
 *   · la photo de la semaine encadrée de blanc, une bande sombre dessous ; la troupe ASSISE SUR LE BORD BAS, jambes dans
 *     le vide (leurs rushes détourés : « parle » pour celui qui parle, « calme » pour les autres ; l'Ange à gauche, le
 *     Démon à droite) ;
 *   · la bulle part de celui qui parle (son nom en tête, une pointe vers lui) ; à partir de trois personnages, ceux qui
 *     écoutent sont assombris (à deux, personne) ; aucun rebond ;
 *   · « À suivre… » (ou le nom du commerce, le dimanche).
 * (P3) Avant l'ouverture, « Précédemment chez… » : une image de l'épisode d'avant, l'Ange et le Démon assis au bord qui
 * le rappellent. ★ L'épisode spectacle : la scène animée remplit l'écran, les bulles sont posées en haut.
 */
import { detourer } from "@/lib/direct/detourage-vert";
import { ASSISE_DANS_LE_RUSH, margeValide } from "@/lib/direct/photo-commentee";
import type { Role } from "@/lib/direct/serie-pro";

const W = 720;
const H = 1280;
const CADRE = { x: 40, y: 40, l: 640, h: 1022 };
const BORD = CADRE.y + CADRE.h;
const FIG: Record<number, number> = { 1: 560, 2: 500, 3: 420, 4: 370 };
const COULEUR: Partial<Record<Role, string>> = { ange: "#e0a800", demon: "#e0244f", patron: "#7c3aed" };
const FORMATS = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
const OUVERTURE = 1.8;
const FIN = 2.2;
const ECART = 0.35;
/** 🪪 la fiche d'identité d'un nouveau personnage : le temps qu'elle reste, avant sa première réplique. */
const FICHE = 2.6;

export type PersoMontage = { id: string; nom: string; role: Role; calme?: { video: string; marge?: number }; parle?: { video: string; marge?: number }; image?: string };
export type RepliqueMontage = { qui: string; texte: string; son?: string };
export type Montage = {
  photo: string;
  persos: PersoMontage[];
  repliques: RepliqueMontage[];
  commerce: string;
  n: number;
  jour: string;
  titre: string;
  aSuivre: string;
  /** (P3) « Précédemment » : ses répliques (l'Ange, le Démon) et la vidéo de l'épisode d'avant (une image en est tirée). */
  precedemment?: { repliques: RepliqueMontage[]; capture?: string };
  /** (P3) ★ la scène animée de l'épisode spectacle. */
  spectacle?: string;
  /** (P5) 📣 une annonce (pas un épisode : ni numéro, ni « à suivre ») ; `fond` : l'image « dans la scène » en plein écran. */
  annonce?: boolean;
  fond?: string;
  /** 🪪 les nouveaux personnages présentés dans cet épisode : leur fiche passe juste avant leur première réplique. */
  fiches?: { id: string; metier: string; jauge: { nom: string; valeur: number } }[];
  /** ⭐ (avis) ceux qui sont assis au bord même sans réplique (la place vide, le client) ; `ordre` : leur ordre au bord. */
  toujours?: string[];
  ordre?: string[];
  /** ⭐ (avis) le bas du carton d'ouverture, à la place de « 📣 Annonce ». */
  etiquette?: string;
  /** ⭐ (avis) le bas du carton de fin (« Touche Faire mon Mini-moi », ses étoiles). */
  finBas?: string;
};

/** ⭐ La place vide (option avis) : une silhouette assise en pointillés, au format d'un Mini-moi assis (360 × 640). */
export function silhouetteAssise(couleur = "#ffc83d"): string {
  if (typeof document === "undefined") return "";
  const t = document.createElement("canvas");
  t.width = 360;
  t.height = 640;
  const c = t.getContext("2d");
  if (!c) return "";
  const assise = 640 * ASSISE_DANS_LE_RUSH;
  c.fillStyle = "rgba(255,255,255,0.10)";
  c.strokeStyle = couleur;
  c.lineWidth = 7;
  c.setLineDash([16, 12]);
  // la tête
  c.beginPath();
  c.arc(180, assise - 250, 62, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // le corps, assis
  c.beginPath();
  c.moveTo(120, assise);
  c.quadraticCurveTo(110, assise - 150, 180, assise - 168);
  c.quadraticCurveTo(250, assise - 150, 240, assise);
  c.closePath();
  c.fill();
  c.stroke();
  // les jambes dans le vide
  for (const x of [150, 210]) {
    c.beginPath();
    c.moveTo(x, assise);
    c.lineTo(x, assise + 110);
    c.stroke();
  }
  c.setLineDash([]);
  c.fillStyle = couleur;
  c.font = `900 64px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("?", 180, assise - 250);
  return t.toDataURL("image/png");
}

/** Le format que ce téléphone sait filmer ("" : il ne sait pas). */
export function formatEpisode(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") return "";
  if (typeof (HTMLCanvasElement.prototype as { captureStream?: unknown }).captureStream !== "function") return "";
  return FORMATS.find((f) => MediaRecorder.isTypeSupported?.(f)) ?? "";
}

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    if (!src) return ok(null);
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
const video = (src: string) =>
  new Promise<HTMLVideoElement | null>((ok) => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, crossOrigin: "anonymous", preload: "auto" });
    const fini = (x: HTMLVideoElement | null) => {
      window.clearTimeout(t);
      ok(x);
    };
    const t = window.setTimeout(() => fini(null), 8000);
    v.oncanplay = () => fini(v.videoWidth ? v : null);
    v.onerror = () => fini(null);
    v.src = src;
    v.load();
  });

/** Aller à un instant d'une vidéo (quatre secondes au plus d'attente). */
const aller = (v: HTMLVideoElement, s: number) =>
  new Promise<void>((ok) => {
    const t = window.setTimeout(ok, 4000);
    v.onseeked = () => {
      window.clearTimeout(t);
      ok();
    };
    v.currentTime = s;
  });

/** Une image tirée d'une vidéo (au milieu de ses répliques), en toile. */
async function capture(src: string): Promise<HTMLCanvasElement | null> {
  const v = await video(src);
  if (!v) return null;
  v.loop = false;
  // (🎥 un WebM filmé par le téléphone ne dit pas sa durée : on va tout au bout pour qu'il la trouve)
  if (!Number.isFinite(v.duration)) await aller(v, 1e9);
  const d = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 10;
  await aller(v, d * 0.55);
  const c = document.createElement("canvas");
  Object.assign(c, { width: v.videoWidth, height: v.videoHeight });
  c.getContext("2d")?.drawImage(v, 0, 0);
  return c;
}

/** Couper un texte en lignes qui tiennent dans `max` points. */
function lignes(c: CanvasRenderingContext2D, t: string, max: number): string[] {
  const out: string[] = [];
  let l = "";
  for (const m of t.split(/\s+/)) {
    const essai = l ? `${l} ${m}` : m;
    if (c.measureText(essai).width > max && l) {
      out.push(l);
      l = m;
    } else l = essai;
  }
  if (l) out.push(l);
  return out;
}

function rondRect(c: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + l, y, x + l, y + h, r);
  c.arcTo(x + l, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + l, y, r);
  c.closePath();
}

/** L'ordre sur le bord : l'Ange à gauche, le Démon à droite, les autres au milieu. */
const rang = (r: Role) => (r === "ange" ? 0 : r === "demon" ? 2 : 1);

/**
 * ▶ Joue l'épisode dans `toile` (et le fait entendre), et le filme si `filmer` : rend le fichier, ou null (le téléphone
 * ne sait pas filmer, ou ça a raté). `onTemps` : où on en est (0 → 1).
 */
export async function monterEpisode(toile: HTMLCanvasElement, m: Montage, o: { filmer: boolean; onTemps?: (x: number) => void }): Promise<File | null> {
  toile.width = W;
  toile.height = H;
  const c = toile.getContext("2d");
  if (!c) return null;
  const systeme = `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

  // 1. la distribution : ceux qui parlent, dans l'ordre du bord
  const distribution = (rs: RepliqueMontage[]) => {
    const qui = Array.from(new Set([...rs.map((r) => r.qui), ...(rs === m.repliques ? (m.toujours ?? []) : [])]));
    const place = (p: PersoMontage) => (m.ordre?.includes(p.id) ? m.ordre.indexOf(p.id) : rang(p.role));
    return m.persos.filter((p) => qui.includes(p.id)).sort((a, b) => place(a) - place(b)).slice(0, 4);
  };
  const prec = m.precedemment?.repliques.length ? m.precedemment.repliques : [];
  const castEp = distribution(m.repliques);
  const castPrec = distribution(prec);
  const cast = [...castEp, ...castPrec.filter((p) => !castEp.some((x) => x.id === p.id))];

  // 2. ce qu'il faut charger
  const [photo, image0, scene, fond] = await Promise.all([
    image(m.photo),
    m.precedemment?.capture ? capture(m.precedemment.capture) : Promise.resolve(null),
    m.spectacle ? video(m.spectacle) : Promise.resolve(null),
    m.fond ? image(m.fond) : Promise.resolve(null),
  ]);
  if (scene) scene.loop = false;
  const charges = await Promise.all(
    cast.map(async (p) => {
      const [calme, parle, im] = await Promise.all([p.calme ? video(p.calme.video) : null, p.parle ? video(p.parle.video) : null, p.image ? image(p.image) : null]);
      return { p, calme, parle: parle ?? calme, im, marge: { calme: margeValide(p.calme?.marge) ?? 1, parle: margeValide((p.parle ?? p.calme)?.marge) ?? 1 } };
    }),
  );
  const tampon = document.createElement("canvas");
  const tc = tampon.getContext("2d", { willReadFrequently: true });

  const Actx = (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) as typeof AudioContext | undefined;
  const audio = Actx ? new Actx() : null;
  const toutes = [...prec, ...m.repliques];
  const sons = await Promise.all(
    toutes.map(async (r) => {
      if (!audio || !r.son) return null;
      try {
        const b = await (await fetch(r.son)).arrayBuffer();
        return await audio.decodeAudioData(b);
      } catch {
        return null;
      }
    }),
  );

  // 3. le temps : « Précédemment », l'ouverture, chaque réplique (sa voix, ou le temps de la lire), la fin
  let t = prec.length ? 0.5 : 0;
  const duree = (r: RepliqueMontage, i: number) => sons[i]?.duration ?? Math.min(4.5, 1.2 + r.texte.length * 0.055);
  const planPrec = prec.map((r, i) => {
    const d = duree(r, i);
    const x = { r, debut: t, fin: t + d, son: sons[i] };
    t += d + ECART;
    return x;
  });
  const precFin = prec.length ? t + 0.2 : 0;
  t = precFin + OUVERTURE;
  const debutEp = t;
  const fichesPlan: { f: NonNullable<Montage["fiches"]>[number]; debut: number; fin: number }[] = [];
  const plan = m.repliques.map((r, i) => {
    const f = m.fiches?.find((x) => x.id === r.qui && !fichesPlan.some((y) => y.f.id === x.id));
    if (f) {
      fichesPlan.push({ f, debut: t, fin: t + FICHE });
      t += FICHE + ECART;
    }
    const d = duree(r, prec.length + i);
    const x = { r, debut: t, fin: t + d, son: sons[prec.length + i] };
    t += d + ECART;
    return x;
  });
  const total = t + FIN;

  // 4. le dessin d'un instant
  const placer = (qui: PersoMontage[]) => {
    const fig = FIG[qui.length] ?? 370;
    return qui.map((p, i) => {
      const x = charges.find((c) => c.p.id === p.id)!;
      const cx = qui.length === 1 ? W / 2 : 90 + (i * (W - 180)) / (qui.length - 1);
      const l = (fig * 9) / 16;
      return { ...x, x: cx - l / 2, y: BORD - ASSISE_DANS_LE_RUSH * fig, l, h: fig, cx, n: qui.length };
    });
  };
  const boitesEp = placer(castEp);
  const boitesPrec = placer(castPrec);
  type Boite = (typeof boitesEp)[number];
  const personnage = (b: Boite, parle: boolean, sombre: boolean) => {
    const v = parle ? b.parle : b.calme;
    const k = parle ? b.marge.parle : b.marge.calme;
    c.save();
    if (sombre) c.filter = "brightness(0.55)";
    if (v && tc && v.readyState >= 2) {
      if (tampon.width !== v.videoWidth) Object.assign(tampon, { width: v.videoWidth, height: v.videoHeight });
      tc.drawImage(v, 0, 0);
      const px = tc.getImageData(0, 0, tampon.width, tampon.height);
      detourer(px.data);
      tc.putImageData(px, 0, 0);
      const l = b.l / k;
      const h = b.h / k;
      c.drawImage(tampon, b.x + (b.l - l) / 2, b.y + ASSISE_DANS_LE_RUSH * (b.h - h), l, h);
    } else if (b.im) c.drawImage(b.im, b.x, b.y, b.l, b.h);
    c.restore();
  };
  const bulle = (b: Boite, texte: string, age: number, enHaut = false) => {
    const k = Math.min(1, age / 0.15);
    const largeur = enHaut || b.n <= 2 ? 560 : 440;
    c.save();
    c.font = `800 34px ${systeme}`;
    const ls = lignes(c, texte, largeur - 48).slice(0, 4);
    const l = Math.max(...ls.map((x) => c.measureText(x).width), c.measureText(b.p.nom.toUpperCase()).width * 0.7) + 48;
    const h = 62 + ls.length * 42;
    const tete = enHaut ? 120 : b.y + b.h * 0.22;
    const y = enHaut ? 90 : Math.max(CADRE.y + 20, tete - h - 34);
    const x = enHaut ? (W - l) / 2 : Math.min(W - 30 - l, Math.max(30, b.cx - l / 2));
    c.globalAlpha = k;
    c.translate(b.cx, tete);
    c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
    c.translate(-b.cx, -tete);
    c.shadowColor = "#0008";
    c.shadowBlur = 18;
    c.fillStyle = "#fff";
    rondRect(c, x, y, l, h, 26);
    c.fill();
    if (!enHaut) {
      c.beginPath();
      const px = Math.min(x + l - 40, Math.max(x + 40, b.cx));
      c.moveTo(px - 18, y + h - 2);
      c.lineTo(px + 18, y + h - 2);
      c.lineTo(b.cx, Math.min(tete - 4, y + h + 30));
      c.fill();
    }
    c.shadowBlur = 0;
    c.fillStyle = COULEUR[b.p.role] ?? "#0f9f6e";
    c.font = `900 22px ${systeme}`;
    c.textBaseline = "top";
    c.fillText(b.p.nom.toUpperCase(), x + 24, y + 16);
    c.fillStyle = "#14101f";
    c.font = `800 34px ${systeme}`;
    ls.forEach((ligne, i) => c.fillText(ligne, x + 24, y + 46 + i * 42));
    c.restore();
  };
  const carton = (alpha: number, haut: string, milieu: string, bas: string) => {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = "#0d0a1ae6";
    c.fillRect(0, 0, W, H);
    c.textAlign = "center";
    c.fillStyle = "#a78bfa";
    c.font = `900 30px ${systeme}`;
    c.fillText(haut, W / 2, H / 2 - 120);
    c.fillStyle = "#fff";
    c.font = `900 58px ${systeme}`;
    lignes(c, milieu, W - 120)
      .slice(0, 3)
      .forEach((l, i) => c.fillText(l, W / 2, H / 2 - 20 + i * 66));
    c.fillStyle = "#ff3d8b";
    c.font = `800 30px ${systeme}`;
    lignes(c, bas, W - 140)
      .slice(0, 2)
      .forEach((l, i) => c.fillText(l, W / 2, H / 2 + 200 + i * 40));
    c.restore();
  };
  const cadre = (fond: CanvasImageSource | null, fl: number, fh: number) => {
    c.fillStyle = "#fff";
    c.fillRect(CADRE.x - 8, CADRE.y - 8, CADRE.l + 16, CADRE.h + 16);
    if (fond && fl && fh) {
      const k = Math.max(CADRE.l / fl, CADRE.h / fh);
      const [l, h] = [CADRE.l / k, CADRE.h / k];
      c.drawImage(fond, (fl - l) / 2, (fh - h) / 2, l, h, CADRE.x, CADRE.y, CADRE.l, CADRE.h);
    } else {
      c.fillStyle = "#2a1d55";
      c.fillRect(CADRE.x, CADRE.y, CADRE.l, CADRE.h);
    }
  };
  const auBord = (boites: Boite[], p: typeof plan, s: number) => {
    const actuelle = p.find((x) => s >= x.debut && s < x.fin + ECART);
    const parleur = actuelle && s < actuelle.fin ? actuelle.r.qui : null;
    for (const b of boites) personnage(b, b.p.id === parleur, boites.length >= 3 && Boolean(actuelle) && b.p.id !== actuelle?.r.qui);
    const b = actuelle && boites.find((x) => x.p.id === actuelle.r.qui);
    if (actuelle && b) bulle(b, actuelle.r.texte, s - actuelle.debut);
  };
  // 🪪 « NOUVEAU PERSONNAGE » : la fiche glisse, le tampon tombe, sa jauge la plus forte se remplit, puis elle s'efface
  const fiche = (x: (typeof fichesPlan)[number], s: number) => {
    const age = s - x.debut;
    const reste = x.fin - s;
    const entre = Math.min(1, age / 0.35);
    const doux = 1 - Math.pow(1 - entre, 3);
    const p = cast.find((q) => q.id === x.f.id);
    const ch = charges.find((q) => q.p.id === x.f.id);
    if (!p) return;
    const couleur = COULEUR[p.role] ?? "#0f9f6e";
    c.save();
    c.globalAlpha = Math.min(1, reste / 0.3);
    c.fillStyle = `rgba(13,10,26,${0.55 * doux})`;
    c.fillRect(0, 0, W, H);
    const l = 600;
    const h = 430;
    const x0 = (W - l) / 2 + (1 - doux) * -W;
    const y0 = 300;
    c.shadowColor = "#000a";
    c.shadowBlur = 30;
    c.fillStyle = "#fffaf0";
    rondRect(c, x0, y0, l, h, 30);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = couleur;
    rondRect(c, x0, y0, l, 70, 30);
    c.fill();
    c.fillRect(x0, y0 + 40, l, 30);
    c.fillStyle = "#fff";
    c.font = `900 30px ${systeme}`;
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.fillText("✨ NOUVEAU PERSONNAGE", W / 2 + (1 - doux) * -W, y0 + 36);
    // son portrait (son image assise, ou l'image du rush calme)
    const portrait = ch?.im ?? null;
    const px = x0 + 30;
    const py = y0 + 96;
    c.fillStyle = "#ede7f6";
    rondRect(c, px, py, 190, 300, 22);
    c.fill();
    if (portrait) {
      c.save();
      rondRect(c, px, py, 190, 300, 22);
      c.clip();
      const k = Math.max(190 / portrait.width, 300 / portrait.height) * 1.25;
      c.drawImage(portrait, px + 95 - (portrait.width * k) / 2, py + 300 - portrait.height * k * 0.92, portrait.width * k, portrait.height * k);
      c.restore();
    }
    // nom, métier, jauge
    c.textAlign = "left";
    c.textBaseline = "top";
    const tx = px + 220;
    const largeur = l - 280;
    c.fillStyle = "#14101f";
    let taille = 52;
    c.font = `900 ${taille}px ${systeme}`;
    while (taille > 30 && c.measureText(p.nom.toUpperCase()).width > largeur) c.font = `900 ${(taille -= 2)}px ${systeme}`;
    c.fillText(p.nom.toUpperCase(), tx, py + 6);
    c.fillStyle = "#5b5470";
    c.font = `700 28px ${systeme}`;
    lignes(c, x.f.metier, largeur)
      .slice(0, 2)
      .forEach((ligne, i) => c.fillText(ligne, tx, py + 70 + i * 34));
    c.fillStyle = couleur;
    c.font = `900 24px ${systeme}`;
    c.fillText(x.f.jauge.nom.toUpperCase(), tx, py + 168);
    const rempli = Math.max(0, Math.min(1, (age - 0.5) / 0.9)) * x.f.jauge.valeur;
    for (let k = 0; k < 5; k++) {
      c.fillStyle = "#e5e0ef";
      rondRect(c, tx + k * 50, py + 204, 42, 24, 8);
      c.fill();
      const part = Math.max(0, Math.min(1, rempli - k));
      if (part > 0) {
        c.fillStyle = couleur;
        rondRect(c, tx + k * 50, py + 204, 42 * part, 24, 8);
        c.fill();
      }
    }
    // le tampon qui tombe
    const tampon = Math.max(0, Math.min(1, (age - 0.35) / 0.25));
    if (tampon > 0) {
      c.save();
      c.translate(x0 + l - 80, y0 + h - 60);
      c.rotate(-0.22);
      const k = 1.8 - 0.8 * tampon;
      c.scale(k, k);
      c.globalAlpha *= tampon;
      c.strokeStyle = "#e0244f";
      c.lineWidth = 5;
      rondRect(c, -70, -26, 140, 52, 10);
      c.stroke();
      c.fillStyle = "#e0244f";
      c.font = `900 26px ${systeme}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("ENTRÉE", 0, 2);
      c.restore();
    }
    c.restore();
  };
  const dessiner = (s: number) => {
    c.fillStyle = "#0d0a1a";
    c.fillRect(0, 0, W, H);
    if (s < precFin) {
      // « Précédemment chez… » : l'épisode d'avant, l'Ange et le Démon au bord
      if (image0) cadre(image0, image0.width, image0.height);
      else cadre(photo, photo?.width ?? 0, photo?.height ?? 0);
      c.save();
      c.fillStyle = "#0d0a1acc";
      c.fillRect(CADRE.x, CADRE.y, CADRE.l, 70);
      c.fillStyle = "#ffc83d";
      const titre = `PRÉCÉDEMMENT CHEZ ${m.commerce.toUpperCase()}…`;
      c.font = `900 30px ${systeme}`;
      const k = Math.min(1, (CADRE.l - 40) / c.measureText(titre).width);
      c.font = `900 ${Math.floor(30 * k)}px ${systeme}`;
      c.textAlign = "center";
      c.fillText(titre, W / 2, CADRE.y + 46);
      c.restore();
      auBord(boitesPrec, planPrec, s);
      return;
    }
    if (scene && s >= debutEp - 0.2) {
      // ★ la scène animée remplit l'écran ; elle part avec l'épisode et s'arrête sur sa dernière image
      if (scene.paused && !scene.ended && s < total - FIN) void scene.play().catch(() => undefined);
      const k = Math.max(W / scene.videoWidth, H / scene.videoHeight);
      const [l, h] = [scene.videoWidth * k, scene.videoHeight * k];
      c.drawImage(scene, (W - l) / 2, (H - h) / 2, l, h);
      const actuelle = plan.find((x) => s >= x.debut && s < x.fin + ECART);
      const b = actuelle && placer(castEp).find((x) => x.p.id === actuelle.r.qui);
      if (actuelle && b) bulle(b, actuelle.r.texte, s - actuelle.debut, true);
    } else if (fond && s >= debutEp - 0.2) {
      // 📣 dans la scène : l'image (les Mini-moi y sont déjà posés) remplit l'écran, les bulles en haut
      const k = Math.max(W / fond.width, H / fond.height);
      c.drawImage(fond, (W - fond.width * k) / 2, (H - fond.height * k) / 2, fond.width * k, fond.height * k);
      const actuelle = plan.find((x) => s >= x.debut && s < x.fin + ECART);
      const b = actuelle && boitesEp.find((x) => x.p.id === actuelle.r.qui);
      if (actuelle && b) bulle(b, actuelle.r.texte, s - actuelle.debut, true);
    } else {
      cadre(photo, photo?.width ?? 0, photo?.height ?? 0);
      if (s >= debutEp) auBord(boitesEp, plan, s);
    }
    const f = fichesPlan.find((x) => s >= x.debut && s < x.fin);
    if (f) fiche(f, s);
    if (s >= precFin && s < debutEp) {
      const age = s - precFin;
      carton(age < OUVERTURE - 0.3 ? Math.min(1, age / 0.2 + (prec.length ? 0 : 1)) : (debutEp - s) / 0.3, m.commerce.toUpperCase(), m.titre, m.annonce ? (m.etiquette ?? "📣 Annonce") : `Épisode ${m.n} · ${m.jour}`);
    }
    const finDebut = total - FIN;
    if (s >= finDebut) carton(Math.min(1, (s - finDebut) / 0.3), m.commerce.toUpperCase(), m.annonce ? m.titre : m.aSuivre ? "À suivre…" : "Fin de la semaine", m.annonce ? (m.finBas ?? "") : m.aSuivre);
  };

  // 5. jouer (et filmer)
  const format = o.filmer ? formatEpisode() : "";
  const sortie = audio ? audio.createMediaStreamDestination() : null;
  let enreg: MediaRecorder | null = null;
  const morceaux: Blob[] = [];
  let flux: MediaStream | null = null;
  dessiner(0);
  if (format) {
    const image = (toile as HTMLCanvasElement & { captureStream: (ips?: number) => MediaStream }).captureStream(30);
    flux = new MediaStream([...image.getVideoTracks(), ...(sortie ? sortie.stream.getAudioTracks() : [])]);
    try {
      enreg = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: 2_200_000 });
    } catch {
      enreg = null;
    }
  }
  const fin = new Promise<void>((ok) => {
    if (!enreg) return ok();
    enreg.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
    enreg.onstop = () => ok();
    enreg.onerror = () => ok();
  });
  await audio?.resume().catch(() => undefined);
  for (const b of charges) for (const v of [b.calme, b.parle]) void v?.play().catch(() => undefined);
  enreg?.start(250);
  const t0 = audio ? audio.currentTime + 0.05 : 0;
  if (audio)
    for (const x of [...planPrec, ...plan])
      if (x.son) {
        const src = audio.createBufferSource();
        src.buffer = x.son;
        if (sortie) src.connect(sortie);
        src.connect(audio.destination);
        src.start(t0 + x.debut);
      }
  const debut = performance.now();
  await new Promise<void>((ok) => {
    const tour = () => {
      const s = (performance.now() - debut) / 1000;
      dessiner(Math.min(s, total));
      o.onTemps?.(Math.min(1, s / total));
      if (s >= total) return ok();
      if (document.hidden) window.setTimeout(tour, 33);
      else requestAnimationFrame(tour);
    };
    requestAnimationFrame(tour);
  });
  if (enreg && enreg.state !== "inactive") {
    enreg.requestData?.();
    enreg.stop();
  }
  await Promise.race([fin, new Promise((ok) => window.setTimeout(ok, 3000))]);
  flux?.getTracks().forEach((x) => x.stop());
  for (const b of charges) for (const v of [b.calme, b.parle]) v?.pause();
  scene?.pause();
  void audio?.close().catch(() => undefined);
  if (!format || !morceaux.length) return null;
  const type = format.split(";")[0];
  const blob = new Blob(morceaux, { type });
  if (blob.size < 10_000) return null;
  return new File([blob], `${m.annonce ? "annonce" : `episode-${m.n}`}.${type === "video/mp4" ? "mp4" : "webm"}`, { type });
}
