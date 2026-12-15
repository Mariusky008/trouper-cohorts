"use client";
/**
 * 😇😈 La scène de la photo (l'essai `/essai-ange-demon/photo` du 15 décembre, et la page de vote `/ange-ou-demon/<id>`) : tout est
 * dessiné dans un seul canevas : la photo, puis l'ange et le démon détourés (`detourer`), assis sur son bord bas, les
 * jambes dans le vide, puis leurs bulles BD dont les lettres sortent de la bouche grande ouverte.
 */
import { Bangers } from "next/font/google";
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { detourer } from "@/lib/direct/detourage-vert";

const bangers = Bangers({ weight: "400", subsets: ["latin"], display: "swap" });

const W = 720;
const H = 1280;
/** (le bord bas de la photo : ils sont assis dessus, les jambes dans le vide en dessous) */
const BORD = 1150;
/** (la hauteur d'un rush dessiné : l'image entière, pas seulement le personnage) */
const HAUT_RUSH = 700;
const RUSHES = "/collection/ange-demon/essai";
/** Où sont l'assise (le haut du cube vert, invisible une fois détouré) et le haut du personnage (auréole ou cornes) dans
 * les rushes assis « calme » et « bouche » du 15 décembre, en part de la hauteur de l'image : mesurés sur les rushes. */
const MESURES: Record<string, { assise: number; haut: number }> = {
  "kilian-ange": { assise: 0.735, haut: 0.375 },
  "kilian-demon": { assise: 0.71, haut: 0.353 },
  "elodie-ange": { assise: 0.725, haut: 0.372 },
  "elodie-demon": { assise: 0.71, haut: 0.362 },
};

export type Qui = "kilian" | "elodie";
export type Cote = "ange" | "demon";
export const COTES: Cote[] = ["ange", "demon"];
export type Repliques = Record<Cote, string>;
type Lettre = { c: string; fx: number; fy: number; sx: number; sy: number };
type Bulle = { lettres: Lettre[]; x: number; y: number; w: number; h: number; pointe: number };

const COULEURS: Record<Cote, { fond: string; bord: string }> = {
  ange: { fond: "#fff9e4", bord: "#c49628" },
  demon: { fond: "#ffe2e2", bord: "#96141e" },
};
const TAILLE_LETTRE = 38;
const police = () => `400 ${TAILLE_LETTRE}px ${bangers.style.fontFamily}, Impact, "Arial Black", system-ui`;
/** (une lettre part tous les 40 ms, vole 1,2 s, puis le fond de la bulle apparaît) */
const dureeBulle = (n: number) => 0.12 + n * 0.04 + 1.2 + 0.3;
const PAUSE = 0.7;

/** Le déroulé : l'ange parle, puis le démon, puis tous deux se calment, bulles affichées. En secondes depuis le début. */
export function deroule(r: Repliques) {
  const ange = { debut: 0, fin: dureeBulle(r.ange.length) + 0.6 };
  const demon = { debut: ange.fin + PAUSE, fin: ange.fin + PAUSE + dureeBulle(r.demon.length) + 0.6 };
  return { ange, demon, fin: demon.fin + 1.6 };
}

function place(qui: Qui, cote: Cote) {
  const m = MESURES[`${qui}-${cote}`];
  const h = HAUT_RUSH;
  const x = cote === "ange" ? 192 : W - 192;
  const y = BORD - m.assise * h;
  const tete = y + m.haut * h;
  return { x, y, h, w: (h * 9) / 16, bouche: { x, y: tete + h * 0.1 } };
}

export type ProprietesScene = {
  /** le canevas (l'appelant le garde pour enregistrer le clip) */
  toile: RefObject<HTMLCanvasElement | null>;
  image: CanvasImageSource & { width: number; height: number } | null;
  qui: Qui;
  question: string;
  repliques: Repliques | null;
  /** quand ils commencent à parler (`performance.now()`), `null` : ils attendent, calmes */
  debut: number | null;
  attente?: boolean;
  onFini?: () => void;
  /** (lot V2) hors de l'écran, dans le fil : on ne dessine plus, les rushes s'arrêtent */
  actif?: boolean;
  style?: CSSProperties;
};

/** La photo, l'ange et le démon assis sur son bord, leurs bulles : un canevas de 720 × 1280. */
export function ScenePhoto({ toile, image, qui, question, repliques, debut, attente = false, onFini, actif = true, style }: ProprietesScene) {
  const rushes = useRef<Partial<Record<string, HTMLVideoElement>>>({});
  // (ce que lit la boucle de dessin, sans la relancer)
  const vu = useRef({ image, qui, question, repliques: null as Repliques | null, debut: 0, attente, fini: false, onFini, actif, bulles: {} as Partial<Record<Cote, Bulle>> });

  useEffect(() => {
    Object.assign(vu.current, { image, qui, question, attente, onFini, actif });
    for (const v of Object.values(rushes.current)) {
      if (actif) v?.play().catch(() => undefined);
      else v?.pause();
    }
  }, [image, qui, question, attente, onFini, actif]);
  useEffect(() => {
    Object.assign(vu.current, { repliques: debut == null ? null : repliques, debut: debut ?? 0, fini: false, bulles: {} });
  }, [repliques, debut]);

  // les quatre rushes du personnage choisi, assis : calme (seules les ailes bougent) et bouche grande ouverte (il parle)
  useEffect(() => {
    const crees: HTMLVideoElement[] = [];
    for (const cote of COTES)
      for (const geste of ["calme", "bouche"]) {
        const v = document.createElement("video");
        v.src = `${RUSHES}/${qui}-${cote}-assis-${geste}.mp4`;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.setAttribute("playsinline", "");
        if (vu.current.actif) v.play().catch(() => undefined);
        rushes.current[`${cote}-${geste}`] = v;
        crees.push(v);
      }
    return () => crees.forEach((v) => v.pause());
  }, [qui]);

  // la boucle de dessin
  useEffect(() => {
    const c = toile.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const petit = document.createElement("canvas");
    petit.width = 180;
    petit.height = 320;
    const pctx = petit.getContext("2d", { willReadFrequently: true });
    if (!ctx || !pctx) return;
    const fondu = pctx.createLinearGradient(0, 0, 180, 0);
    fondu.addColorStop(0, "rgba(0,0,0,0)");
    fondu.addColorStop(0.16, "rgba(0,0,0,1)");
    fondu.addColorStop(0.84, "rgba(0,0,0,1)");
    fondu.addColorStop(1, "rgba(0,0,0,0)");
    let anim = 0;
    void document.fonts?.load(police());
    const dessiner = () => {
      anim = requestAnimationFrame(dessiner);
      const etat = vu.current;
      if (!etat.actif) return;
      ctx.fillStyle = "#140a11";
      ctx.fillRect(0, 0, W, H);
      // 1. la photo, recadrée pour remplir le haut
      const img = vu.current.image;
      if (img) {
        const k = Math.max(W / img.width, BORD / img.height);
        const iw = img.width * k;
        const ih = img.height * k;
        ctx.save();
        arrondi(ctx, 0, 0, W, BORD, 34);
        ctx.clip();
        ctx.drawImage(img, (W - iw) / 2, (BORD - ih) / 2, iw, ih);
        ctx.restore();
      }
      // 2. la question, en haut
      if (etat.question) {
        ctx.font = "600 30px system-ui, sans-serif";
        const lignes = couper(ctx, `« ${etat.question} »`, W - 90).slice(0, 3);
        const hb = lignes.length * 38 + 28;
        ctx.fillStyle = "rgba(0,0,0,0.58)";
        arrondi(ctx, 20, 20, W - 40, hb, 22);
        ctx.fill();
        ctx.fillStyle = "#fff";
        lignes.forEach((l, i) => ctx.fillText(l, 44, 20 + 44 + i * 38));
      }
      const t = etat.repliques ? (performance.now() - etat.debut) / 1000 : -1;
      const temps = etat.repliques ? deroule(etat.repliques) : null;
      // 3. l'ange et le démon, assis sur le bord
      for (const cote of COTES) {
        const p = place(etat.qui, cote);
        const parle = temps ? t >= temps[cote].debut && t < temps[cote].fin : false;
        const rush = rushes.current[`${cote}-${parle ? "bouche" : "calme"}`];
        // (son ombre sur le bord)
        ctx.save();
        ctx.translate(p.x, BORD + 2);
        ctx.scale(1, 0.18);
        const dg = ctx.createRadialGradient(0, 0, 0, 0, 0, p.w * 0.34);
        dg.addColorStop(0, "rgba(0,0,0,0.55)");
        dg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (rush && rush.readyState >= 2) {
          pctx.clearRect(0, 0, 180, 320);
          pctx.drawImage(rush, 0, 0, 180, 320);
          const d = pctx.getImageData(0, 0, 180, 320);
          detourer(d.data);
          pctx.putImageData(d, 0, 0);
          // (les ailes dépassent du cadre des rushes : elles s'effacent en douceur au lieu d'être coupées net)
          pctx.save();
          pctx.globalCompositeOperation = "destination-in";
          pctx.fillStyle = fondu;
          pctx.fillRect(0, 0, 180, 320);
          pctx.restore();
          ctx.drawImage(petit, p.x - p.w / 2, p.y, p.w, p.h);
        }
        // (ils réfléchissent)
        if (etat.attente) {
          ctx.font = police();
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = "#16090f";
          ctx.lineWidth = 6;
          const points = ".".repeat(1 + (Math.floor(performance.now() / 400) % 3));
          ctx.strokeText(points, p.x - 14, p.bouche.y - 70);
          ctx.fillText(points, p.x - 14, p.bouche.y - 70);
        }
      }
      // 4. les bulles BD
      if (etat.repliques && temps) {
        for (const cote of COTES) {
          const s = t - temps[cote].debut;
          if (s < 0) continue;
          const p = place(etat.qui, cote);
          let b = etat.bulles[cote];
          if (!b) {
            b = composerBulle(ctx, etat.repliques[cote], cote, p.bouche);
            etat.bulles[cote] = b;
          }
          dessinerBulle(ctx, b, cote, p.bouche, s);
        }
        if (t >= temps.fin && !etat.fini) {
          etat.fini = true;
          etat.onFini?.();
        }
      }
    };
    anim = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(anim);
  }, [toile]);

  return <canvas ref={toile} width={W} height={H} style={{ width: "100%", borderRadius: 22, display: "block", ...style }} />;
}

function couper(ctx: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
  const lignes: string[] = [];
  let l = "";
  for (const m of texte.split(/\s+/)) {
    const essai = l ? `${l} ${m}` : m;
    if (ctx.measureText(essai).width > largeur && l) {
      lignes.push(l);
      l = m;
    } else l = essai;
  }
  if (l) lignes.push(l);
  return lignes;
}

/** La bulle de chacun, de son côté de la photo, au-dessus de sa tête ; chaque lettre reçoit un point d'envol au hasard. */
function composerBulle(ctx: CanvasRenderingContext2D, texte: string, cote: Cote, bouche: { x: number; y: number }): Bulle {
  ctx.font = police();
  const lignes = couper(ctx, texte, 290);
  const hl = TAILLE_LETTRE * 1.12;
  const w = Math.max(...lignes.map((x) => ctx.measureText(x).width)) + 40;
  const h = lignes.length * hl + 26;
  const x = cote === "ange" ? 16 : W - 16 - w;
  // (le démon parle un peu plus bas que l'ange : les deux bulles ne se gênent pas)
  const bas = bouche.y - (cote === "ange" ? 150 : 110);
  const y = Math.max(cote === "ange" ? 150 : 200, bas - h);
  const lettres: Lettre[] = [];
  lignes.forEach((li, j) => {
    let cx = x + (w - ctx.measureText(li).width) / 2;
    for (const c of li) {
      lettres.push({ c, fx: cx, fy: y + 13 + hl * (j + 0.8), sx: bouche.x + (Math.random() - 0.5) * 360, sy: bouche.y - 60 - Math.random() * 280 });
      cx += ctx.measureText(c).width;
    }
  });
  return { lettres, x, y, w, h, pointe: Math.min(x + w - 40, Math.max(x + 40, bouche.x)) };
}

const doux = (k: number) => k * k * (3 - 2 * k);
function dessinerBulle(ctx: CanvasRenderingContext2D, b: Bulle, cote: Cote, bouche: { x: number; y: number }, s: number) {
  const n = b.lettres.length;
  const finLettres = 0.12 + n * 0.04 + 1.2;
  const fondK = Math.min(1, Math.max(0, (s - finLettres + 0.3) / 0.3));
  const { fond, bord } = COULEURS[cote];
  if (fondK > 0) {
    ctx.save();
    ctx.globalAlpha = fondK;
    // (la pointe, vers sa bouche)
    ctx.fillStyle = bord;
    ctx.beginPath();
    ctx.moveTo(b.pointe - 16, b.y + b.h - 4);
    ctx.lineTo(b.pointe + 16, b.y + b.h - 4);
    ctx.lineTo(b.pointe + (bouche.x - b.pointe) * 0.35, Math.min(bouche.y - 40, b.y + b.h + 46));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    arrondi(ctx, b.x + 5, b.y + 6, b.w, b.h, 24);
    ctx.fill();
    ctx.fillStyle = fond;
    ctx.strokeStyle = bord;
    ctx.lineWidth = 6;
    arrondi(ctx, b.x, b.y, b.w, b.h, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.font = police();
  ctx.textBaseline = "alphabetic";
  b.lettres.forEach((l, i) => {
    const k = (s - 0.12 - i * 0.04) / 1.2;
    if (k <= 0) return;
    let x = l.fx;
    let y = l.fy;
    let e = 1;
    if (k < 0.45) {
      const q = doux(k / 0.45);
      x = bouche.x + (l.sx - bouche.x) * q;
      y = bouche.y + (l.sy - bouche.y) * q;
      e = 0.4 + q * 1.4;
    } else if (k < 1) {
      const q = doux((k - 0.45) / 0.55);
      x = l.sx + (l.fx - l.sx) * q;
      y = l.sy + (l.fy - l.sy) * q;
      e = 1.8 - q * 0.8;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(e, e);
    ctx.lineWidth = 6;
    ctx.strokeStyle = fondK > 0.5 ? fond : "#16090f";
    ctx.strokeText(l.c, 0, 0);
    ctx.fillStyle = fondK > 0.5 ? "#16090f" : "#fff";
    ctx.fillText(l.c, 0, 0);
    ctx.restore();
  });
}

function arrondi(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
