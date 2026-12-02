"use client";

/**
 * 🎬 LA VIDÉO DE MA RÉACTION (les grands moments, lot R5 ; refaite en montage le 27/11 — V1 ; refaite pour « Mon Moment »,
 * lot M3, le 30/11 ; `docs/univers/grands-moments.md`). Pour TikTok, les Reels et les stories : le téléphone la fabrique
 * lui-même, sans serveur (rien à payer). Un canevas 720 × 1280, 7,8 s (`MONTAGE`) :
 * 0. l'affiche : le sommet de ma réaction, la première image (celle qu'on voit avant de toucher), puis ⏪ on rembobine ;
 * 1. le moment arrive : la télé en grand qui s'approche, le compteur qui monte (0:26… 0:27… 0:28…), ma figurine assise ;
 * 2. le flash : l'écran blanchit, tout tremble, ma figurine explose à l'écran (rayons, aura) et joue sa réaction (le fou
 *    rire la secoue, le choc la fait reculer d'un bond, la réflexion la penche…), sa bulle claque, les émojis et les
 *    confettis jaillissent ;
 * 3. « ET TOI ? Tu aurais réagi comment ? » et les cinq réactions de sa page ; puis « Découvre sa réaction. Donne la
 *    tienne. » L'adresse du moment est là tout du long. Le canevas est filmé (`captureStream` + `MediaRecorder`) :
 * en MP4 quand le téléphone sait le faire (iPhone, Chrome récent), sinon en WebM. Il ne sait pas : pas de vidéo, l'image
 * reste.
 *
 * 🎙 « Dis-le » (V2, validé le 28/11) : sans rien, la vidéo est muette. Avec sa voix (trois secondes, enregistrées au micro
 * dans la feuille), elle part au moment du flash, quand sa figurine explose, et sa bouche la suit (sa figurine bouche
 * ouverte, `?bouche=1` ; sans elle, sa figurine bat sur sa voix). Rien ne part au serveur : sa voix n'est que dans la
 * vidéo qu'il envoie lui-même. Le téléphone ne sait pas mettre le son : la vidéo reste muette (`avecVoix: false`).
 * Jamais de voix de synthèse, jamais de bruitage.
 */
import { MOMENTS, eclatsDuMoment, type Moment } from "@/lib/direct/grands-moments";
import { CHOIX_REPONSE } from "@/lib/direct/moment-reponses";
import { MOMENT_PARTAGE as MP, PHRASES_MOMENT as P, VOIX_MOMENT, adresseCourte, minuteDuMoment, type MomentPartage } from "@/lib/direct/moment-partage";
import { boucheOuverte, enveloppeDe } from "@/lib/direct/bouche";
import { signaler } from "@/lib/signaler";

/**
 * 🚨 (lot S7, 2 décembre 2026 : « la vidéo du moment sur iPhone, échec silencieux ») pourquoi elle ne s'est pas faite, à
 * Sentry — le format que le téléphone dit savoir filmer, et l'étape ; jamais le moment ni la personne.
 */
const rate = (etape: string, format: string, e?: unknown) => {
  signaler(`moment · vidéo · ${etape}`, e ?? new Error(`vidéo du moment : ${etape} (${format || "aucun format"})`));
  return null;
};

export const VIDEO_MOMENT = { largeur: 720, hauteur: 1280, ms: 7800, ips: 30, debit: 3_000_000 } as const;
/**
 * 📸 (« Mon Moment », M3, 30 novembre 2026) le montage, en secondes :
 * - jusqu'à `affiche` : le sommet de sa réaction — la première image, celle qu'on voit dans le fil de TikTok ou
 *   d'Instagram et sur WhatsApp, avant de toucher ;
 * - jusqu'à `retour` : ⏪ on rembobine ;
 * - jusqu'à `arrive` : le moment arrive (la télé en grand, le compteur qui monte quatre secondes, le titre) ;
 * - `arrive` : le flash, sa figurine explose et joue sa réaction (🎙 sa voix part ici) ;
 * - `question` : « ET TOI ? », « Tu aurais réagi comment ? » et les cinq réactions de sa page ;
 * - `fin` : « Découvre sa réaction. Donne la tienne. », et l'adresse (visible tout du long) monte au milieu.
 */
export const MONTAGE = { affiche: 0.8, retour: 1.15, arrive: 2.9, question: 5.3, fin: 6.5 } as const;

const FORMATS = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
/** 🎙 avec sa voix : l'image et le son — H.264 d'abord (ce que TikTok, Instagram et WhatsApp lisent partout), avec de l'AAC
 *  (l'iPhone, Chrome), sinon de l'Opus (un Chromium sans AAC : sans ça, « video/mp4 » seul y donnerait du VP9) */
const FORMATS_SON = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,opus", "video/mp4;codecs=avc1,opus", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];

/** Le format que ce téléphone sait filmer ("" : il ne sait pas) ; `son` : avec sa voix. */
export function formatVideo(son = false): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined") return "";
  if (typeof (HTMLCanvasElement.prototype as { captureStream?: unknown }).captureStream !== "function") return "";
  return (son ? FORMATS_SON : FORMATS).find((f) => MediaRecorder.isTypeSupported?.(f)) ?? "";
}

/**
 * 🎙 Sa voix, prête à entrer dans la vidéo. `ctx` : le son du téléphone, réveillé dans le toucher « Dis-le » (sinon
 * l'iPhone le garde endormi) ; `son` : ce qu'il a dit au micro.
 */
export type VoixDuMoment = { son: Blob; ctx: AudioContext };
type VoixPrete = { piste: MediaStreamTrack; lancer: (dans: number) => void; enveloppe: number[]; duree: number };

/** Sa voix décodée, en piste de son pour la vidéo, et son volume (la bouche) ; `null` : le téléphone ne sait pas. */
async function voixPrete(v: VoixDuMoment): Promise<VoixPrete | null> {
  const { ctx, son } = v;
  if (typeof ctx.createMediaStreamDestination !== "function") return null;
  try {
    if (ctx.state === "suspended") await ctx.resume().catch(() => undefined);
    const tampon = await ctx.decodeAudioData(await son.arrayBuffer());
    const sortie = ctx.createMediaStreamDestination();
    const piste = sortie.stream.getAudioTracks()[0];
    if (!piste) return null;
    const duree = Math.min(tampon.duration, VOIX_MOMENT.max);
    const lancer = (dans: number) => {
      const lecture = ctx.createBufferSource();
      lecture.buffer = tampon;
      lecture.connect(sortie);
      lecture.start(ctx.currentTime + dans, 0, duree);
    };
    return { piste, lancer, enveloppe: enveloppeDe(tampon.getChannelData(0), tampon.sampleRate), duree };
  } catch {
    return null;
  }
}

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
/** l'arrivée qui dépasse un peu, puis se pose */
const rebond = (x: number) => {
  const c = 1.9;
  const u = borne(x) - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

function arrondi(c: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + l, y, x + l, y + h, r);
  c.arcTo(x + l, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + l, y, r);
  c.closePath();
}

/** les lignes de la bulle (au plus trois) */
function lignes(c: CanvasRenderingContext2D, texte: string, max: number): string[] {
  const mots = texte.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let l = "";
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m;
    if (c.measureText(essai).width <= max || !l) l = essai;
    else {
      out.push(l);
      l = m;
    }
  }
  if (l) out.push(l);
  if (out.length > 3) return [...out.slice(0, 2), `${out.slice(2).join(" ").slice(0, 18)}…`];
  return out;
}

/**
 * Fabrique la vidéo du moment ; `voix` : 🎙 avec sa voix, posée au flash. `null` : le téléphone ne sait pas filmer, ou une
 * image manque ; `avecVoix: false` : demandée, sa voix n'a pas pu y entrer (la vidéo est muette).
 */
export async function fabriquerVideoDuMoment({ moment, m, police, voix }: { moment: MomentPartage; m: Moment; police: string; voix?: VoixDuMoment }): Promise<{ fichier: File; avecVoix: boolean } | null> {
  const dite = voix && formatVideo(true) ? await voixPrete(voix) : null;
  const format = formatVideo(Boolean(dite));
  if (!format) return null;
  try {
    return await fabriquer({ moment, m, police, dite, format });
  } catch (e) {
    return rate("exception", format, e);
  }
}

async function fabriquer({ moment, m, police, dite, format }: { moment: MomentPartage; m: Moment; police: string; dite: VoixPrete | null; format: string }): Promise<{ fichier: File; avecVoix: boolean } | null> {
  const [mini, fig, figParle] = await Promise.all([
    image(`/api/direct/moment/${moment.id}/miniature`),
    image(`/api/direct/moment/${moment.id}/figurine`),
    dite ? image(`/api/direct/moment/${moment.id}/figurine?bouche=1`) : Promise.resolve(null),
  ]);
  if (!fig) return rate("figurine introuvable", format);
  try {
    await document.fonts?.load(`64px ${police}`);
  } catch {
    /* (la police du système) */
  }

  const { largeur: W, hauteur: H } = VIDEO_MOMENT;
  const toile = document.createElement("canvas");
  toile.width = W;
  toile.height = H;
  const c = toile.getContext("2d");
  if (!c) return rate("pas de toile", format);
  // (📱 l'iPhone ne filme pas toujours une toile qui n'est pas dans la page : elle y est posée, invisible, le temps du
  // tournage)
  toile.setAttribute("aria-hidden", "true");
  toile.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1";
  document.body.appendChild(toile);
  try {
    return await tourner({ moment, m, dite, format, toile, c, mini, fig, figParle, police });
  } finally {
    toile.remove();
  }
}

async function tourner(o: {
  moment: MomentPartage;
  m: Moment;
  dite: VoixPrete | null;
  format: string;
  toile: HTMLCanvasElement;
  c: CanvasRenderingContext2D;
  mini: Awaited<ReturnType<typeof image>>;
  fig: NonNullable<Awaited<ReturnType<typeof image>>>;
  figParle: Awaited<ReturnType<typeof image>>;
  police: string;
}): Promise<{ fichier: File; avecVoix: boolean } | null> {
  const { moment, m, dite, format, toile, c, mini, fig, figParle, police } = o;
  const { largeur: W, hauteur: H, ms, ips, debit } = VIDEO_MOMENT;
  const minute = minuteDuMoment(moment.t);
  const adresse = adresseCourte(window.location.origin, moment.id);
  const eclats = eclatsDuMoment(m, moment.id, 18, 300);
  const titre = moment.video.titre.length > MP.titre ? `${moment.video.titre.slice(0, MP.titre - 1)}…` : moment.video.titre;
  const systeme = `system-ui,-apple-system,"Segoe UI",sans-serif`;

  // 📸 (« Mon Moment », M3) l'affiche (le sommet de sa réaction : la première image) — on rembobine — la télé en grand et
  // le compteur qui monte — le flash, sa figurine qui explose — « ET TOI ? » et les cinq réactions — la fin
  const { affiche, retour, arrive, question, fin: finale } = MONTAGE;
  const sol = H - 205;
  const hAssise = 230;
  const hFig = 500;
  const petite = { l: W - 200, x: 100, y: 130 };
  const grande = { l: W - 32, x: 16, y: 190 };
  const debutCompte = Math.max(0, moment.t - MP.avant);
  /** (l'affiche : sa réaction déjà posée — la bulle, ce qui jaillit encore —, sans flash ni secousse) */
  const APRES_AFFICHE = 1.25;

  /** la télé : la miniature, sa place entre la grande et la petite ; `u` : le moment qui arrive (elle s'approche) */
  const tele = (k: number, u: number, sombre: number) => {
    const l = grande.l + (petite.l - grande.l) * k;
    const x = grande.x + (petite.x - grande.x) * k;
    const y = grande.y + (petite.y - grande.y) * k;
    const h = Math.round((l * 9) / 16);
    c.save();
    arrondi(c, x, y, l, h, 26);
    c.clip();
    c.fillStyle = "#000";
    c.fillRect(x, y, l, h);
    if (mini) {
      const z = 1 + 0.14 * u;
      c.drawImage(mini, x - (l * z - l) / 2, y - (h * z - h) / 2, l * z, h * z);
    }
    c.fillStyle = `rgba(0,0,0,${sombre})`;
    c.fillRect(x, y, l, h);
    c.restore();
    return { x, y, l, h };
  };
  /** la pastille rose de l'heure */
  const heure = (texte: string, x: number, y: number, taille: number) => {
    c.font = `800 ${taille}px ${systeme}`;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    const l = c.measureText(texte).width + taille * 1.1;
    c.fillStyle = "#FF2E9A";
    arrondi(c, x, y, l, taille * 1.55, taille * 0.45);
    c.fill();
    c.fillStyle = "#fff";
    c.fillText(texte, x + taille * 0.55, y + taille * 1.13);
  };

  /**
   * La scène : `apres` (en secondes) depuis le flash — avant (≤ 0), la télé en grand et le compteur (`u` : de 0 à 1, le
   * moment qui arrive) ; après, sa figurine qui explose. `flash` : le flash et la secousse ; `voix` : sa bouche suit sa voix.
   */
  const scene = (apres: number, u: number, o: { flash: boolean; voix: boolean }) => {
    c.save();
    c.fillStyle = "#1B0A17";
    c.fillRect(0, 0, W, H);
    if (apres > 0) {
      const fond = c.createRadialGradient(W / 2, sol - 260, 40, W / 2, sol - 260, H * 0.75);
      fond.addColorStop(0, `${m.couleur}66`);
      fond.addColorStop(1, "#1B0A17");
      c.globalAlpha = sortie(apres / 0.3);
      c.fillStyle = fond;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
      // la secousse du flash
      if (o.flash && apres < 0.55) {
        const amp = 16 * (1 - apres / 0.55);
        c.translate(Math.sin(apres * 95) * amp, Math.cos(apres * 70) * amp * 0.6);
      }
    }

    // la marque
    c.fillStyle = "#FFF4E6";
    c.font = `800 40px ${systeme}`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText("ClikMe", W / 2, 96);

    // le moment arrive : la télé en grand, le compteur qui monte (0:26… 0:27… 0:28…)
    const k = sortie(apres / 0.4);
    const t = tele(apres > 0 ? k : 0, apres > 0 ? 1 : u, apres > 0 ? 0.35 * k : 0);
    if (apres <= 0) {
      const sec = Math.min(moment.t, debutCompte + Math.floor(borne(u) * (moment.t - debutCompte + 0.001)));
      heure(minuteDuMoment(sec), t.x + 20, t.y + t.h - 78, 40);
    } else heure(`à ${minute}`, t.x + 18, t.y + t.h - 62, 30);
    if (titre && apres <= 0) {
      c.font = `600 24px ${systeme}`;
      c.fillStyle = "rgba(255,244,230,.75)";
      c.textAlign = "left";
      c.fillText(titre.length > 46 ? `${titre.slice(0, 45)}…` : titre, t.x + 4, t.y + t.h + 40);
    }

    // sa figurine : assise et sage, puis elle explose au flash
    const a = apres / 0.5;
    const hAuj = a <= 0 ? hAssise : hAssise + (hFig - hAssise) * rebond(a);
    const l = (fig.width / fig.height) * hAuj;
    if (apres > 0) {
      // les rayons qui tournent, l'aura qui bat
      c.save();
      c.translate(W / 2, sol - hAuj * 0.45);
      c.rotate(1.2 + apres * 0.9);
      c.globalAlpha = (m.rayons ? 0.24 : 0.14) * sortie(a);
      c.fillStyle = "#fff";
      for (let i = 0; i < 26; i++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 1000, (i / 26) * Math.PI * 2, (i / 26) * Math.PI * 2 + 0.07);
        c.closePath();
        c.fill();
      }
      c.restore();
      const pouls = 0.92 + 0.08 * Math.sin(apres * 7);
      const aura = c.createRadialGradient(W / 2, sol - hAuj * 0.5, 10, W / 2, sol - hAuj * 0.5, hAuj * 0.78 * pouls);
      aura.addColorStop(0, m.couleur);
      aura.addColorStop(0.55, `${m.couleur}66`);
      aura.addColorStop(1, `${m.couleur}00`);
      c.globalAlpha = sortie(a);
      c.fillStyle = aura;
      c.fillRect(0, sol - hAuj * 1.4, W, hAuj * 1.6);
      c.globalAlpha = 1;
    }
    let dy = 0;
    let rot = 0;
    let kx = 1;
    let ky = 1;
    // 🎙 sa voix, à partir du flash : sa bouche s'ouvre quand elle est forte (sans tête qui parle, elle bat dessus)
    const parle = Boolean(o.voix && dite && apres >= 0 && apres <= dite.duree && boucheOuverte(dite.enveloppe, apres));
    if (parle && !figParle) {
      ky = 1.04;
      kx = 0.985;
    }
    // (📸 M3 : elle joue sa réaction — le fou rire la secoue, le choc la fait reculer d'un bond, la réflexion la penche)
    const g = apres - 0.55;
    if (g > 0) {
      if (m.geste === "sautille") {
        dy = -Math.abs(Math.sin(g * 7.5)) * 34;
        rot = m.cle === "rire" ? Math.sin(g * 9.5) * 0.085 : Math.sin(g * 7.5) * 0.05;
      } else if (m.geste === "saute") dy = -Math.abs(Math.sin(g * 6.3)) * 60;
      else if (m.geste === "flotte") dy = -Math.sin(g * 3.5) * 26;
      else if (m.geste === "bondit") {
        if (g < 0.45) {
          const r = Math.sin((g / 0.45) * Math.PI);
          dy = -70 * r;
          kx = ky = 1 - 0.1 * r;
        } else dy = Math.sin(g * 120) * 3;
      } else if (m.geste === "tremble") dy = Math.sin(g * 140) * 4;
      else if (m.geste === "affaisse") {
        ky = 1 - 0.07 * sortie(g / 0.9);
        dy = 14 * sortie(g / 0.9);
      } else if (m.geste === "penche") rot = -0.1 * sortie(g / 0.7) + Math.sin(g * 2.4) * 0.025;
    }
    c.save();
    c.translate(W / 2, sol + dy);
    c.rotate(rot);
    c.scale(kx, ky);
    if (apres > 0) {
      c.shadowColor = m.couleur;
      c.shadowBlur = 34;
    } else c.globalAlpha = 0.8;
    c.drawImage(parle && figParle ? figParle : fig, -l / 2, -hAuj, l, hAuj);
    c.restore();
    c.globalAlpha = 1;

    if (apres > 0) {
      // le nuage (la tristesse, la réflexion)
      if (m.nuage && apres > 0.4) {
        c.globalAlpha = sortie((apres - 0.4) / 0.4);
        c.font = `90px ${systeme}`;
        c.textAlign = "center";
        c.fillText(m.nuage, W / 2, sol - hAuj - 10);
        c.globalAlpha = 1;
      }
      // les émojis qui jaillissent
      c.textAlign = "center";
      for (const x of eclats) {
        const p = (apres * 1000 - 120 - x.retard) / (x.duree + 600);
        if (p <= 0 || p >= 1) continue;
        const q = sortie(p);
        const ex = W / 2 + x.x * 1.15 * q;
        const ey = sol - hAuj * 0.55 + (m.sens === "tombe" ? Math.abs(x.y) * 1.4 * q : x.y * 1.35 * q);
        c.globalAlpha = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;
        c.font = `${Math.round(x.taille * 2.4 * (0.4 + 0.6 * q))}px ${systeme}`;
        c.fillText(x.e, ex, ey);
      }
      c.globalAlpha = 1;
      // les confettis, de la couleur de l'émotion
      for (let i = 0; i < 44; i++) {
        const p = (apres * 1000 - 60 - i * 18) / 2100;
        if (p <= 0 || p >= 1) continue;
        const ang = ((i * 137.5) % 360) * (Math.PI / 180);
        const v = 280 + ((i * 53) % 240);
        const cx = W / 2 + Math.cos(ang) * v * p;
        const cy = sol - hAuj * 0.6 + Math.sin(ang) * v * p * 0.7 + 640 * p * p;
        c.save();
        c.translate(cx, cy);
        c.rotate(p * 12 + i);
        c.globalAlpha = 1 - p;
        c.fillStyle = (m.confettis ? ["#FF2E9A", "#FFD23F", "#3DDC97", "#4C8DFF", "#fff"] : [m.couleur, "#fff", m.couleur])[i % (m.confettis ? 5 : 3)];
        c.fillRect(-6, -10, 12, 20);
        c.restore();
      }
      // la bulle qui claque
      const b = (apres - 0.25) / 0.35;
      if (b > 0) {
        const kb = b < 1 ? 2.2 - 1.2 * rebond(b) : 1;
        c.save();
        const by = Math.max(t.y + t.h + 118, sol - hAuj - 30);
        c.translate(W / 2, by);
        c.rotate(-0.05);
        c.scale(kb, kb);
        c.globalAlpha = sortie(b * 2);
        c.font = `68px ${police}, ${systeme}`;
        const ls = lignes(c, moment.mot.toUpperCase(), W - 180);
        const lb = Math.max(...ls.map((x) => c.measureText(x).width)) + 56;
        const hb = ls.length * 68 + 36;
        c.fillStyle = "#1B0A17";
        arrondi(c, -lb / 2 + 9, -hb + 11, lb, hb, 26);
        c.fill();
        c.fillStyle = m.couleur;
        c.strokeStyle = "#1B0A17";
        c.lineWidth = 6;
        arrondi(c, -lb / 2, -hb, lb, hb, 26);
        c.fill();
        c.stroke();
        c.fillStyle = "#1B0A17";
        c.beginPath();
        c.moveTo(-20, -3);
        c.lineTo(10, -3);
        c.lineTo(-12, 26);
        c.closePath();
        c.fill();
        c.textAlign = "center";
        c.textBaseline = "middle";
        ls.forEach((x, i) => c.fillText(x, 0, -hb + 18 + 34 + i * 68 + 4));
        c.restore();
      }
    }

    // en bas : qui a réagi
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = "#FFF4E6";
    c.font = `800 36px ${systeme}`;
    c.fillText(apres > 0 ? `${m.e} ${P.aReagi(moment.prenom, minute)}` : moment.prenom, W / 2, H - 150);

    // le flash
    if (o.flash && apres > 0 && apres < 0.35) {
      c.fillStyle = `rgba(255,255,255,${0.95 * (1 - apres / 0.35)})`;
      c.fillRect(-40, -40, W + 80, H + 80);
    }
    c.restore();
  };

  /** ⏪ on rembobine (`k` : de 0 à 1) : des traits blancs qui filent, le signe au milieu */
  const rembobine = (k: number) => {
    const a = Math.sin(borne(k) * Math.PI);
    c.save();
    c.fillStyle = `rgba(255,255,255,${0.1 * a})`;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = `rgba(255,255,255,${0.2 * a})`;
      c.fillRect(0, (i * 157 + k * 900) % H, W, 5 + (i % 3) * 4);
    }
    c.globalAlpha = a;
    c.fillStyle = "#fff";
    c.translate(W / 2, H / 2 - 60);
    for (const dx of [-8, 62]) {
      c.beginPath();
      c.moveTo(dx - 70, 0);
      c.lineTo(dx, -52);
      c.lineTo(dx, 52);
      c.closePath();
      c.fill();
    }
    c.restore();
  };

  /** 📸 (M3) « ET TOI ? », « Tu aurais réagi comment ? », les cinq réactions qui sautent l'une après l'autre ; puis la fin */
  const etToi = (s: number) => {
    const q = (s - question) / 0.3;
    if (q <= 0) return;
    c.save();
    c.fillStyle = `rgba(27,10,23,${0.86 * sortie(q)})`;
    c.fillRect(-40, -40, W + 80, H + 80);
    c.textAlign = "center";
    c.textBaseline = "middle";
    // « ET TOI ? »
    c.save();
    c.globalAlpha = sortie(q);
    c.translate(W / 2, H / 2 - 250);
    const kq = 0.7 + 0.3 * rebond(q);
    c.scale(kq, kq);
    c.rotate(-0.04);
    c.fillStyle = "#fff";
    c.font = `128px ${police}, ${systeme}`;
    c.fillText(P.etToiCourt.toUpperCase(), 0, 0);
    c.restore();
    // « Tu aurais réagi comment ? »
    const q2 = (s - question - 0.25) / 0.3;
    if (q2 > 0) {
      c.globalAlpha = sortie(q2);
      c.fillStyle = m.couleur;
      c.font = `56px ${police}, ${systeme}`;
      lignes(c, P.commentToi.toUpperCase(), W - 100).forEach((x, i, tout) => c.fillText(x, W / 2, H / 2 - 120 + (i - (tout.length - 1) / 2) * 62));
      c.globalAlpha = 1;
    }
    // les cinq réactions (celle de son ami, à sa couleur)
    const R = 52;
    const pas = R * 2 + 18;
    CHOIX_REPONSE.forEach((e, i) => {
      const p = (s - question - 0.5 - i * 0.09) / 0.32;
      if (p <= 0) return;
      const x = W / 2 + (i - 2) * pas;
      const y = H / 2 + 30;
      const kr = rebond(p);
      c.save();
      c.translate(x, y);
      c.scale(kr, kr);
      c.globalAlpha = sortie(p * 2);
      c.beginPath();
      c.arc(0, 0, R, 0, Math.PI * 2);
      c.fillStyle = e === m.cle ? m.couleur : "rgba(255,255,255,.16)";
      c.fill();
      c.font = `58px ${systeme}`;
      c.fillStyle = "#fff";
      c.fillText(MOMENTS[e].e, 0, 4);
      c.restore();
    });
    // la fin : « Découvre sa réaction. Donne la tienne. », « Léa · sa réaction à 0:03 »
    const f = (s - finale) / 0.35;
    if (f > 0) {
      c.globalAlpha = sortie(f);
      c.fillStyle = "#FFF4E6";
      c.font = `800 40px ${systeme}`;
      lignes(c, P.decouvre, W - 120).forEach((x, i, tout) => c.fillText(x, W / 2, H / 2 + 170 + (i - (tout.length - 1) / 2) * 50));
      c.fillStyle = "rgba(255,244,230,.7)";
      c.font = `600 30px ${systeme}`;
      c.fillText(P.saReaction(moment.prenom, minute), W / 2, H / 2 + 262);
    }
    c.restore();
  };

  /** l'adresse du moment, visible tout du long ; à la fin, elle monte au milieu et grandit */
  const adresseDuMoment = (s: number) => {
    const f = sortie((s - finale) / 0.45);
    const y = H - 84 + (H / 2 + 345 - (H - 84)) * f;
    const k = (1 + 0.3 * f) * (f > 0.99 ? 1 + 0.035 * Math.sin((s - finale) * 6) : 1);
    c.save();
    c.translate(W / 2, y);
    c.scale(k, k);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `800 30px ${systeme}`;
    const al = c.measureText(adresse).width + 48;
    c.fillStyle = "#FF2E9A";
    arrondi(c, -al / 2, -28, al, 56, 28);
    c.fill();
    c.fillStyle = "#fff";
    c.fillText(adresse, 0, 2);
    c.restore();
  };

  const dessiner = (ms0: number) => {
    const s = ms0 / 1000;
    if (s < affiche) scene(APRES_AFFICHE + s * 0.35, 1, { flash: false, voix: false });
    else if (s < retour) {
      // (sa réaction se rembobine : elle se rassoit, la télé revient en grand)
      const k = (s - affiche) / (retour - affiche);
      scene((APRES_AFFICHE + affiche * 0.35) * (1 - k), 1, { flash: false, voix: false });
      rembobine(k);
    } else if (s < arrive) scene(s - arrive, (s - retour) / (arrive - retour), { flash: false, voix: false });
    else scene(s - arrive, 1, { flash: true, voix: true });
    etToi(s);
    adresseDuMoment(s);
  };
  dessiner(0);
  const filmee = (toile as HTMLCanvasElement & { captureStream: (ips?: number) => MediaStream }).captureStream(ips);
  // (🎙 sa voix : une piste de son à côté de l'image)
  const flux = dite ? new MediaStream([...filmee.getVideoTracks(), dite.piste]) : filmee;
  const enreg = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: debit, ...(dite ? { audioBitsPerSecond: 96_000 } : {}) });
  const morceaux: Blob[] = [];
  enreg.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
  // (🍎 lot S7 : une panne de l'enregistreur se dit, au lieu de laisser attendre pour rien)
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
  dite?.lancer(arrive);
  await new Promise<void>((ok) => {
    const tour = () => {
      const t = performance.now() - debut;
      dessiner(Math.min(t, ms));
      if (t >= ms) return ok();
      // (l'onglet caché ne dessine plus d'images : on avance quand même)
      if (document.hidden) window.setTimeout(tour, 1000 / ips);
      else requestAnimationFrame(tour);
    };
    requestAnimationFrame(tour);
  });
  // (🍎 lot S7 : sur l'iPhone, couper les pistes avant que l'enregistreur ait rendu ses dernières images peut tout perdre :
  //  on attend qu'il ait fini — trois secondes au plus, Safari ne dit pas toujours « fini » —, puis on coupe)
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
  return { fichier: new File([blob], `clikme-moment.${type === "video/mp4" ? "mp4" : "webm"}`, { type }), avecVoix: Boolean(dite) };
}
