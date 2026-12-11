/**
 * 🌙 LE CLIP DU SOIR (lot SC3, `docs/univers/scene-du-jour.md`) : à 21 h, sa scène du jour se ferme en un clip vertical de
 * 10 s, fabriqué DANS LE TÉLÉPHONE (rien sur le serveur), comme la vidéo des grands moments (`video-du-moment.ts`) : un
 * canevas 720 × 1280 filmé (`captureStream` + `MediaRecorder`), et le morceau libre de droits de son humeur (lot SM4 ;
 * à défaut, une petite musique jouée par le téléphone en Web Audio : des notes, jamais une voix).
 *
 * Le récit : le titre (« La journée de Léa »), sa figurine avec son humeur du matin, puis chaque ami qui est entré, à son
 * heure, avec son geste, et la fin « Ma journée sur ClikMe ». Personne n'est entré : pas de clip (la page ne le propose pas).
 * 🎬 (lot FJ3) Un ami entré avec son rush arrive EN VRAI : sa figurine qui bouge, en face à face (écran partagé).
 * 🎬 (lot P4, 11 décembre 2026) Des PASSAGES dans la journée : le clip les joue TOUS à la suite (les huit derniers ; les
 * autres saluent à la fin), chacun en écran partagé : l'ami fait son action et dit son mot (en bulle, et sa vraie voix
 * quand il l'a enregistrée, la musique baisse pendant ce temps), la figurine de la scène répond avec son rush. Le clip
 * dure alors plus de 10 s (`dureeDuClip`, 20 s au plus).
 */
import { entreeRushDe, gesteDe, passageDe, type EntreeVue, type RushScene, type SceneVue } from "@/lib/direct/scene-du-jour";
import { humeurDe } from "@/lib/direct/rituel";
import { adresseMusique } from "./musique-scene";
import type { Sentiment } from "@/lib/direct/ma-figurine";
import { formatVideo } from "@/app/univers/salons/video-du-moment";
import { detourer } from "@/lib/direct/detourage-vert";

export const CLIP = { largeur: 720, hauteur: 1280, ms: 10_000, ips: 30, debit: 3_000_000, amisMax: 4, passagesMax: 8, msMax: 20_000 } as const;

/** 🎬 (P4) Les passages que le clip joue (avec leur rush vert), les plus récents, dans l'ordre de la journée. */
export const passagesDuClip = (scene: SceneVue) => scene.entrees.filter((e) => e.passage && e.passageRush).slice(-CLIP.passagesMax);
/** (P4) Le temps d'un passage : sa voix (3 s au plus), sinon 1,6 s. */
const tempsDuPassage = (e: EntreeVue) => (e.voix ? Math.min(3, Math.max(1.6, e.voix.duree + 0.3)) : 1.6);
const P_TITRE = 1;
const P_HOTE = 1.4;
const P_FIN = 1.6;
/** La durée du clip, en millisecondes : 10 s, plus avec des passages (20 s au plus). */
export function dureeDuClip(scene: SceneVue): number {
  const p = passagesDuClip(scene);
  if (!p.length) return CLIP.ms;
  const s = P_TITRE + P_HOTE + p.reduce((n, e) => n + tempsDuPassage(e), 0) + P_FIN;
  return Math.round(Math.min(CLIP.msMax / 1000, Math.max(CLIP.ms / 1000, s)) * 1000);
}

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
type Creux = [number, number][];
/** (P4) La musique baisse pendant les voix des passages (`creux`, en secondes depuis le début). */
function creuser(g: GainNode, t0: number, niveau: number, creux: Creux) {
  for (const [a, b] of creux) {
    g.gain.setValueAtTime(niveau, t0 + a);
    g.gain.linearRampToValueAtTime(niveau * 0.18, t0 + a + 0.15);
    g.gain.setValueAtTime(niveau * 0.18, t0 + b);
    g.gain.linearRampToValueAtTime(niveau, t0 + b + 0.25);
  }
}
function musique(ctx: AudioContext, duree: number, dest: MediaStreamAudioDestinationNode = ctx.createMediaStreamDestination(), creux: Creux = []): MediaStreamTrack | null {
  try {
    const general = ctx.createGain();
    general.gain.value = 0.16;
    general.connect(dest);
    const t0 = ctx.currentTime + 0.05;
    creuser(general, t0, 0.16, creux);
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
async function morceau(ctx: AudioContext, humeur: string, duree: number, dest: MediaStreamAudioDestinationNode = ctx.createMediaStreamDestination(), creux: Creux = []): Promise<MediaStreamTrack | null> {
  try {
    const r = await fetch(adresseMusique(humeur));
    if (!r.ok) return null;
    const son = await ctx.decodeAudioData(await r.arrayBuffer());
    const general = ctx.createGain();
    const lecteur = ctx.createBufferSource();
    lecteur.buffer = son;
    lecteur.loop = true;
    lecteur.connect(general).connect(dest);
    const t0 = ctx.currentTime + 0.05;
    general.gain.setValueAtTime(0.55, t0);
    creuser(general, t0, 0.55, creux);
    general.gain.setValueAtTime(0.55, t0 + duree - 0.8);
    general.gain.linearRampToValueAtTime(0, t0 + duree);
    lecteur.start(t0);
    lecteur.stop(t0 + duree + 0.1);
    return dest.stream.getAudioTracks()[0] ?? null;
  } catch {
    return null;
  }
}

/** 🎙 (P4) Une voix de passage, décodée ; `null` si elle ne se charge pas (la bulle reste). */
async function sonDe(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  try {
    const r = await fetch(url);
    return r.ok ? await ctx.decodeAudioData(await r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/** Le clip, prêt à partager ; `null` : ce téléphone ne sait pas filmer un canevas. */
export async function fabriquerClip({ scene, police, ctx }: { scene: SceneVue; police: string; ctx: AudioContext | null }): Promise<File | null> {
  const format = formatVideo(Boolean(ctx));
  if (!format) return null;
  const { largeur: W, hauteur: H, ips, debit } = CLIP;
  const ms = dureeDuClip(scene);
  const passages = passagesDuClip(scene);
  const amis = passages.length ? [] : scene.entrees.slice(0, CLIP.amisMax);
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
  const carte = (v: HTMLVideoElement, r: RushScene | undefined, x: number, y: number, w: number, h: number, k: number, miroir = false) => {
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
    if (miroir) {
      c.translate(x * 2 + w, 0);
      c.scale(-1, 1);
    }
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

  // ─── 🎬 (P4) LES PASSAGES : l'un après l'autre, en écran partagé ───────────────────────────────────────────────
  const plans: { e: EntreeVue; debut: number; fin: number }[] = [];
  {
    let d = P_TITRE + P_HOTE;
    // (peu de passages : chacun dure un peu plus, pour que la fin ne traîne pas)
    const somme = passages.reduce((n, e) => n + tempsDuPassage(e), 0);
    const etire = somme ? Math.min(1.8, Math.max(1, (ms / 1000 - P_FIN - d) / somme)) : 1;
    for (const e of passages) {
      const fin = Math.min(ms / 1000 - P_FIN, d + tempsDuPassage(e) * etire);
      if (fin - d < 0.8) break;
      plans.push({ e, debut: d, fin });
      d = fin;
    }
  }
  const P_FIN_DEBUT = plans.length ? plans[plans.length - 1].fin : 0;
  // (ses rushes à lui : son humeur, puis ses réponses ; et le rush de chaque ami, un lecteur chacun)
  const reponsesUtiles = [...new Set(plans.map((p) => passageDe(p.e.passage)?.repond).filter((x): x is NonNullable<typeof x> => Boolean(x && scene.reponses?.[x])))];
  const [vivant, ...lecteursReponse] = plans.length ? await Promise.all([chargerRush(scene.vivant), ...reponsesUtiles.map((k) => chargerRush(scene.reponses?.[k]))]) : [null];
  const reponseDe = new Map(reponsesUtiles.map((k, i) => [k, lecteursReponse[i]] as const));
  const lecteursAmis = plans.length ? await Promise.all(plans.map((p) => chargerRush(p.e.passageRush))) : [];
  const tousLesLecteurs = [vivant, ...lecteursReponse, ...lecteursAmis];
  tousLesLecteurs.forEach((v) => void v?.play().catch(() => undefined));
  const autres = scene.entrees.filter((e) => !plans.some((p) => p.e === e));
  const lignes = (txt: string, max: number, taille: number) => {
    c.font = `800 ${taille}px ${police}`;
    const mots = txt.split(/\s+/);
    const out: string[] = [""];
    for (const m of mots) {
      const essai = out[out.length - 1] ? `${out[out.length - 1]} ${m}` : m;
      if (c.measureText(essai).width > max && out[out.length - 1]) {
        if (out.length === 2) {
          out[1] = `${out[1]}…`;
          break;
        }
        out.push(m);
      } else out[out.length - 1] = essai;
    }
    return out;
  };
  const bulle = (txt: string, cx: number, y: number, k: number) => {
    const taille = 36;
    const ls = lignes(`« ${txt} »`, W * 0.78, taille);
    c.font = `800 ${taille}px ${police}`;
    const w = Math.max(...ls.map((l) => c.measureText(l).width)) + 56;
    const h = ls.length * 46 + 34;
    c.save();
    c.globalAlpha = k;
    c.translate(cx, y);
    c.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
    c.fillStyle = "#FFF4E6";
    c.shadowColor = "rgba(0,0,0,.45)";
    c.shadowBlur = 24;
    c.beginPath();
    if (typeof c.roundRect === "function") c.roundRect(-w / 2, 0, w, h, 30);
    else c.rect(-w / 2, 0, w, h);
    c.fill();
    c.shadowBlur = 0;
    ls.forEach((l, i) => texte(l, 0, 17 + 23 + i * 46, taille, "#2a0f22"));
    c.restore();
  };
  const imagesPlans = plans.length ? await Promise.all(plans.map((p) => charger(p.e.de.image))) : [];
  let planEnCours = -1;
  const dessinerPassages = (ms0: number) => {
    const s = ms0 / 1000;
    fond(s);
    if (s < P_TITRE) {
      const k = ease(s / 0.5);
      c.globalAlpha = k;
      texte(date, W / 2, H * 0.4, 34, "#FFB547", 700);
      texte(`La journée de ${scene.de.prenom}`, W / 2, H * 0.47, 58);
      c.globalAlpha = 1;
      return;
    }
    if (s < P_TITRE + P_HOTE) {
      // (sa figurine, vivante si elle l'est, avec son humeur du matin)
      const k = ease((s - P_TITRE) / 0.4);
      if (vivant) carte(vivant, scene.vivant, W * 0.16, H * 0.2, W * 0.68, H * 0.62, k);
      else fig(hote, W / 2, H * 0.84, H * 0.52, rebond((s - P_TITRE) / 0.6));
      texte(emoji, W * 0.2, H * 0.24 + Math.sin(s * 3) * 10, 96);
      texte(`${heure(scene.le)} · ${nom}`, W / 2, H * 0.12, 44, "#FFB547");
      return;
    }
    const i = plans.findIndex((p) => s >= p.debut && s < p.fin);
    if (i >= 0) {
      const { e, debut } = plans[i];
      const t = s - debut;
      const a = passageDe(e.passage);
      const vAmi = lecteursAmis[i];
      const vRep = a ? reponseDe.get(a.repond) : undefined;
      // (chaque plan repart du début de ses rushes)
      if (planEnCours !== i) {
        planEnCours = i;
        if (vAmi) vAmi.currentTime = e.passageRush?.debut ?? 0;
        if (vRep && a) vRep.currentTime = scene.reponses?.[a.repond]?.debut ?? 0;
      }
      // (elle, à gauche : son humeur, puis elle réagit)
      const kHote = ease(t / 0.3);
      const reagit = t > 0.45 && vRep;
      const vHote = reagit ? vRep : vivant;
      const rHote = reagit && a ? scene.reponses?.[a.repond] : scene.vivant;
      if (vHote) carte(vHote, rHote, W * 0.03, H * 0.24, W * 0.46, H * 0.56, kHote);
      else fig(hote, W * 0.26, H * 0.78, H * 0.42, 1);
      texte(scene.de.prenom, W * 0.26, H * 0.84, 38);
      // (l'ami, à droite : il arrive en glissant, fait son action)
      const glisse = ease(t / 0.4);
      if (vAmi) carte(vAmi, e.passageRush, W * 0.51 + (1 - glisse) * W * 0.5, H * 0.24, W * 0.46, H * 0.56, Math.min(1, t / 0.25), Boolean(a?.miroir));
      else fig(imagesPlans[i] ?? null, W * 0.74, H * 0.78, H * 0.42, glisse);
      texte(e.de.prenom, W * 0.74 + (1 - glisse) * W * 0.5, H * 0.84, 38);
      // (en haut : l'heure, l'action ; sa bulle par-dessus)
      texte(`${heure(e.le)} · ${a?.e ?? ""} ${e.de.prenom}`, W / 2, H * 0.08, 42, "#FFB547");
      if (e.dit) bulle(e.dit, W / 2, H * 0.12, ease((t - 0.2) / 0.3));
      if (a && t > 0.5) texte(a.e, W * 0.5, H * 0.52 - Math.sin(Math.min(1, (t - 0.5) / 0.6) * Math.PI) * 60, 76);
      return;
    }
    // (la fin : un flash, « Ma journée sur ClikMe », et tous ceux qui sont passés)
    const f = s - P_FIN_DEBUT;
    c.fillStyle = `rgba(255,240,220,${Math.max(0, 0.9 - f * 2.2)})`;
    c.fillRect(0, 0, W, H);
    c.fillStyle = `rgba(18,6,15,${Math.min(0.72, f * 1.4)})`;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = ease(f / 0.4);
    texte("Ma journée", W / 2, H * 0.44, 76);
    texte("sur ClikMe", W / 2, H * 0.51, 76, "#FF2E9A");
    texte([...plans.map((p) => passageDe(p.e.passage)?.e ?? ""), ...autres.slice(0, 6).map(signeDe)].join(" "), W / 2, H * 0.6, 56);
    c.globalAlpha = 1;
  };

  const peindre = plans.length ? dessinerPassages : dessiner;
  peindre(0);
  const filmee = (toile as HTMLCanvasElement & { captureStream: (ips?: number) => MediaStream }).captureStream(ips);
  // (🎙 P4 : les vraies voix des passages, posées à leur seconde ; la musique baisse pendant ce temps)
  const voix = ctx && plans.length ? await Promise.all(plans.map((p) => (p.e.voix ? sonDe(ctx, p.e.voix.url) : Promise.resolve(null)))) : [];
  const creux: Creux = plans.flatMap((p, i) => (voix[i] ? [[p.debut + 0.2, Math.min(p.fin, p.debut + 0.2 + voix[i]!.duration)] as [number, number]] : []));
  const dest = ctx?.createMediaStreamDestination();
  const piste = ctx && dest ? ((await morceau(ctx, scene.humeur, ms / 1000, dest, creux)) ?? musique(ctx, ms / 1000, dest, creux)) : null;
  if (ctx && dest) {
    const t0 = ctx.currentTime + 0.05;
    plans.forEach((p, i) => {
      const b = voix[i];
      if (!b) return;
      const l = ctx.createBufferSource();
      l.buffer = b;
      l.connect(dest);
      l.start(t0 + p.debut + 0.2, 0, Math.max(0.1, p.fin - p.debut - 0.2));
    });
  }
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
      peindre(Math.min(t, ms));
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
  [...rushes, ...tousLesLecteurs].forEach((v) => {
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
