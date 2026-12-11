/**
 * 🌙 LE CLIP DU SOIR (lot SC3, `docs/univers/scene-du-jour.md`) : à 21 h, sa scène du jour se ferme en un clip vertical de
 * 10 s, fabriqué DANS LE TÉLÉPHONE (rien sur le serveur), comme la vidéo des grands moments (`video-du-moment.ts`) : un
 * canevas 720 × 1280 filmé (`captureStream` + `MediaRecorder`), et le morceau libre de droits de son humeur (lot SM4 ;
 * à défaut, une petite musique jouée par le téléphone en Web Audio : des notes, jamais une voix).
 *
 * Le récit : le titre (« La journée de Léa »), sa figurine avec son humeur du matin, puis chaque ami qui est entré, à son
 * heure, avec son geste, et la fin « Ma journée sur ClikMe ». Personne n'est entré : pas de clip (la page ne le propose pas).
 * 🎬 (lot FJ3) Un ami entré avec son rush arrive EN VRAI : sa figurine qui bouge, en face à face (écran partagé).
 */
import { entreeRushDe, gesteDe, type EntreeVue, type RushScene, type SceneVue } from "@/lib/direct/scene-du-jour";
import { humeurDe } from "@/lib/direct/rituel";
import { adresseMusique } from "./musique-scene";
import type { Sentiment } from "@/lib/direct/ma-figurine";
import { formatVideo } from "@/app/univers/salons/video-du-moment";
import { detourer } from "@/lib/direct/detourage-vert";

export const CLIP = { largeur: 720, hauteur: 1280, ms: 10_000, ips: 30, debit: 3_000_000, amisMax: 4 } as const;

const charger = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    if (!src) return ok(null);
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
/** 🎬 (FJ3) Un rush, prêt à être filmé dans le canevas ; `null` s'il ne se charge pas (l'ami arrive alors avec sa figurine fixe). */
const chargerRush = (r?: RushScene) =>
  new Promise<HTMLVideoElement | null>((ok) => {
    if (!r) return ok(null);
    const v = document.createElement("video");
    let fait = false;
    const fini = (x: HTMLVideoElement | null) => {
      if (fait) return;
      fait = true;
      window.clearTimeout(attente);
      ok(x);
    };
    const attente = window.setTimeout(() => fini(null), 6000);
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    v.preload = "auto";
    v.onloadeddata = () => {
      if (r.debut) v.currentTime = r.debut;
      fini(v);
    };
    v.onerror = () => fini(null);
    v.src = r.video;
    v.load();
  });
const signeDe = (e: EntreeVue) => (e.video ? "🎬" : e.rush ? (entreeRushDe(e.rush.cle)?.e ?? "") : (gesteDe(e.geste)?.e ?? ""));
const heure = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
};
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const rebond = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.6 ? ease(x / 0.6) * 1.12 : 1.12 - 0.12 * ease((x - 0.6) / 0.4);
};

/**
 * 🎵 La musique du clip : une boucle de quatre accords et une basse, jouée par le téléphone. `ctx` : réveillé dans le
 * toucher « Voir mon clip » (sinon l'iPhone le garde endormi).
 */
function musique(ctx: AudioContext, duree: number): MediaStreamTrack | null {
  try {
    const dest = ctx.createMediaStreamDestination();
    const general = ctx.createGain();
    general.gain.value = 0.16;
    general.connect(dest);
    const t0 = ctx.currentTime + 0.05;
    const ACCORDS = [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ];
    const pas = 0.25;
    for (let k = 0; k * pas < duree; k++) {
      const a = ACCORDS[Math.floor((k * pas) / 2) % ACCORDS.length];
      const f = a[k % 3] * (k % 8 >= 4 ? 2 : 1);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      const t = t0 + k * pas;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.9, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.01, t + pas * 0.95);
      o.connect(g).connect(general);
      o.start(t);
      o.stop(t + pas);
      if (k % 4 === 0) {
        const b = ctx.createOscillator();
        const gb = ctx.createGain();
        b.type = "sine";
        b.frequency.value = a[0] / 2;
        gb.gain.setValueAtTime(0.0001, t);
        gb.gain.exponentialRampToValueAtTime(1.2, t + 0.03);
        gb.gain.exponentialRampToValueAtTime(0.01, t + pas * 3.6);
        b.connect(gb).connect(general);
        b.start(t);
        b.stop(t + pas * 4);
      }
    }
    general.gain.setValueAtTime(0.16, t0 + duree - 0.8);
    general.gain.linearRampToValueAtTime(0, t0 + duree);
    return dest.stream.getAudioTracks()[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * 🎵 Le vrai morceau de l'humeur (lot SM4, le même que sous la scène), lu dans le clip ; `null` s'il ne se charge pas
 * (la petite boucle du téléphone le remplace alors).
 */
async function morceau(ctx: AudioContext, humeur: string, duree: number): Promise<MediaStreamTrack | null> {
  try {
    const r = await fetch(adresseMusique(humeur));
    if (!r.ok) return null;
    const son = await ctx.decodeAudioData(await r.arrayBuffer());
    const dest = ctx.createMediaStreamDestination();
    const general = ctx.createGain();
    const lecteur = ctx.createBufferSource();
    lecteur.buffer = son;
    lecteur.loop = true;
    lecteur.connect(general).connect(dest);
    const t0 = ctx.currentTime + 0.05;
    general.gain.setValueAtTime(0.55, t0);
    general.gain.setValueAtTime(0.55, t0 + duree - 0.8);
    general.gain.linearRampToValueAtTime(0, t0 + duree);
    lecteur.start(t0);
    lecteur.stop(t0 + duree + 0.1);
    return dest.stream.getAudioTracks()[0] ?? null;
  } catch {
    return null;
  }
}

/** Le clip, prêt à partager ; `null` : ce téléphone ne sait pas filmer un canevas. */
export async function fabriquerClip({ scene, police, ctx }: { scene: SceneVue; police: string; ctx: AudioContext | null }): Promise<File | null> {
  const format = formatVideo(Boolean(ctx));
  if (!format) return null;
  const { largeur: W, hauteur: H, ms, ips, debit } = CLIP;
  const amis = scene.entrees.slice(0, CLIP.amisMax);
  const [hote, ...images] = await Promise.all([charger(scene.tete).then((i) => i ?? charger(scene.de.image)), ...amis.map((e) => charger(e.de.image))]);
  const rushes = await Promise.all(amis.map((e) => chargerRush(e.rush)));
  rushes.forEach((v) => void v?.play().catch(() => undefined));
  const toile = document.createElement("canvas");
  toile.width = W;
  toile.height = H;
  const c = toile.getContext("2d");
  if (!c) return null;
  const emoji = humeurDe(scene.humeur as Sentiment)?.emoji ?? "";
  const nom = humeurDe(scene.humeur as Sentiment)?.court ?? "";
  const date = new Date(scene.le).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
  const T_TITRE = 1.2;
  const T_HOTE = 2.6;
  const parAmi = (8.4 - T_HOTE) / Math.max(1, amis.length);
  const T_FIN = 8.6;

  const fig = (img: HTMLImageElement | null, cx: number, bas: number, haut: number, k = 1, rot = 0) => {
    if (!img) return;
    const w = (haut * img.width) / img.height;
    c.save();
    c.translate(cx, bas);
    c.rotate(rot);
    c.scale(k, k);
    c.shadowColor = "rgba(0,0,0,.5)";
    c.shadowBlur = 30;
    c.shadowOffsetY = 18;
    c.drawImage(img, -w / 2, -haut, w, haut);
    c.restore();
  };
  // (🎬 FJ3 : le rush dans une carte arrondie, recadré pour la remplir)
  const toileVert = document.createElement("canvas");
  const carte = (v: HTMLVideoElement, r: RushScene | undefined, x: number, y: number, w: number, h: number, k: number) => {
    if (r?.fin !== undefined && v.currentTime >= r.fin) v.currentTime = r.debut ?? 0;
    if (!v.videoWidth || !v.videoHeight) return;
    c.save();
    c.globalAlpha = k;
    c.beginPath();
    if (typeof c.roundRect === "function") c.roundRect(x, y, w, h, 28);
    else c.rect(x, y, w, h);
    c.shadowColor = "rgba(0,0,0,.55)";
    c.shadowBlur = 30;
    c.fillStyle = "#000";
    c.fill();
    c.clip();
    const rv = v.videoWidth / v.videoHeight;
    const rc = w / h;
    const [sw, sh] = rv > rc ? [v.videoHeight * rc, v.videoHeight] : [v.videoWidth, v.videoWidth / rc];
    if (r?.vert) {
      // (🟩 tourné sur fond vert : détouré dans une toile à part, posé sur la lumière chaude d'un salon)
      const g = c.createRadialGradient(x + w / 2, y + h * 0.38, 0, x + w / 2, y + h * 0.38, h * 0.7);
      g.addColorStop(0, "#8a5a3e");
      g.addColorStop(0.55, "#4a2e22");
      g.addColorStop(1, "#241510");
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
      const tw = Math.round(Math.min(sw, 360));
      const th = Math.round((tw * sh) / sw);
      if (toileVert.width !== tw || toileVert.height !== th) Object.assign(toileVert, { width: tw, height: th });
      const t = toileVert.getContext("2d", { willReadFrequently: true });
      if (t) {
        t.clearRect(0, 0, tw, th);
        t.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) * 0.3, sw, sh, 0, 0, tw, th);
        const im = t.getImageData(0, 0, tw, th);
        detourer(im.data);
        t.putImageData(im, 0, 0);
        c.drawImage(toileVert, x, y, w, h);
      }
    } else c.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) * 0.3, sw, sh, x, y, w, h);
    c.restore();
  };
  const texte = (t: string, x: number, y: number, taille: number, couleur = "#FFF4E6", poids = 800) => {
    c.font = `${poids} ${taille}px ${police}`;
    c.fillStyle = couleur;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(t, x, y);
  };
  const fond = (s: number) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#4a2238");
    g.addColorStop(0.62, "#2a0f22");
    g.addColorStop(1, "#160710");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const r = c.createRadialGradient(W * 0.3, H * 0.28, 10, W * 0.3, H * 0.28, W * 0.9);
    r.addColorStop(0, `rgba(255,190,140,${0.32 + 0.08 * Math.sin(s * 2)})`);
    r.addColorStop(1, "rgba(255,190,140,0)");
    c.fillStyle = r;
    c.fillRect(0, 0, W, H);
  };

  const dessiner = (ms0: number) => {
    const s = ms0 / 1000;
    fond(s);
    if (s < T_TITRE) {
      const k = ease(s / 0.5);
      c.globalAlpha = k;
      texte(date, W / 2, H * 0.4, 34, "#FFB547", 700);
      texte(`La journée de ${scene.de.prenom}`, W / 2, H * 0.47, 58);
      c.globalAlpha = 1;
      return;
    }
    // (sa figurine, au milieu puis à gauche quand ses amis arrivent)
    const versGauche = ease((s - T_HOTE) / 0.6);
    const cx = W / 2 - versGauche * W * 0.17;
    const saut = s > T_HOTE ? Math.abs(Math.sin((s - T_HOTE) * 5)) * 18 * Math.max(0, 1 - (s - T_HOTE) / 6) : 0;
    fig(hote, cx, H * 0.86 - saut, H * 0.5, rebond((s - T_TITRE) / 0.6));
    texte(emoji, cx - 150, H * 0.3 + Math.sin(s * 3) * 10, 96);
    if (s < T_HOTE) {
      texte(`${heure(scene.le)} · ${nom}`, W / 2, H * 0.12, 44, "#FFB547");
      return;
    }
    // (chaque ami arrive à son tour, son geste vole jusqu'à elle)
    const actuel = Math.min(amis.length - 1, Math.floor((s - T_HOTE) / parAmi));
    amis.forEach((e, i) => {
      const d = T_HOTE + i * parAmi;
      if (s < d) return;
      const t = s - d;
      const x = W * (0.66 + (i % 2) * 0.16 - Math.floor(i / 2) * 0.06);
      const arrive = rebond(t / 0.7);
      const g = signeDe(e);
      const v = rushes[i];
      // (🎬 FJ3 : à son tour, l'ami entré avec son rush arrive en vrai, face à elle ; ensuite il reste en petit)
      if (v && i === actuel && s < T_FIN) {
        const glisse = ease(t / 0.5);
        carte(v, e.rush, W * 0.5 + (1 - glisse) * W * 0.55, H * 0.24, W * 0.46, H * 0.56, Math.min(1, t / 0.3));
        texte(`${e.de.prenom}`, W * 0.73 + (1 - glisse) * W * 0.55, H * 0.83, 40);
      } else fig(images[i], x + (1 - Math.min(1, t / 0.5)) * W * 0.6, H * 0.88 - Math.max(0, Math.sin(Math.min(1, t / 0.5) * Math.PI)) * 90, H * 0.38, arrive);
      const vol = ease((t - 0.5) / 0.8);
      if (t > 0.5 && !(v && i === actuel)) texte(g, x - vol * (x - cx) * 0.8, H * 0.5 - Math.sin(vol * Math.PI) * 140, 84);
      if (i === actuel) texte(`${heure(e.le)} · ${g} ${e.de.prenom}`, W / 2, H * 0.12, 44, "#FFB547");
    });
    // (la fin : un flash, « Ma journée sur ClikMe »)
    if (s >= T_FIN) {
      const f = s - T_FIN;
      c.fillStyle = `rgba(255,240,220,${Math.max(0, 0.9 - f * 2.2)})`;
      c.fillRect(0, 0, W, H);
      c.fillStyle = `rgba(18,6,15,${Math.min(0.72, f * 1.4)})`;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = ease(f / 0.4);
      texte("Ma journée", W / 2, H * 0.44, 76);
      texte("sur ClikMe", W / 2, H * 0.51, 76, "#FF2E9A");
      texte(amis.map(signeDe).join(" "), W / 2, H * 0.6, 56);
      c.globalAlpha = 1;
    }
  };

  dessiner(0);
  const filmee = (toile as HTMLCanvasElement & { captureStream: (ips?: number) => MediaStream }).captureStream(ips);
  const piste = ctx ? ((await morceau(ctx, scene.humeur, ms / 1000)) ?? musique(ctx, ms / 1000)) : null;
  const flux = piste ? new MediaStream([...filmee.getVideoTracks(), piste]) : filmee;
  let enreg: MediaRecorder;
  try {
    enreg = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: debit, ...(piste ? { audioBitsPerSecond: 96_000 } : {}) });
  } catch {
    return null;
  }
  const morceaux: Blob[] = [];
  enreg.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
  const fin = new Promise<void>((ok) => {
    enreg.onstop = () => ok();
    enreg.onerror = () => ok();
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
  if (enreg.state !== "inactive") {
    enreg.requestData?.();
    enreg.stop();
  }
  await Promise.race([fin, new Promise((ok) => window.setTimeout(ok, 3000))]);
  flux.getTracks().forEach((x) => x.stop());
  rushes.forEach((v) => {
    if (!v) return;
    v.pause();
    v.removeAttribute("src");
    v.load();
  });
  if (!morceaux.length) return null;
  const type = format.split(";")[0];
  const blob = new Blob(morceaux, { type });
  if (blob.size < 10_000) return null;
  return new File([blob], `clikme-ma-journee.${type === "video/mp4" ? "mp4" : "webm"}`, { type });
}
