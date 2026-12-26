/**
 * 🎬 CE QUI FAIT TOURNER UN MATIN (`docs/univers/album.md` § 31) : ses Mini-moi entrent, l'effet se joue, le message arrive, le doigt
 * touche. Chargé seulement au moment de jouer (three.js pèse lourd) ; l'écran autour : `matin.tsx`.
 */
import * as T from "three";
import { chargerImage, type Lettres } from "@/lib/direct/mini-scene";
import type { CleMatin, MatinPublic } from "@/lib/direct/mini-matin";
import { NUAGE, decorDe } from "@/lib/direct/mini-decors";
import { buee } from "./buee";
import { casse } from "./casse";
import { etoiles } from "./etoiles";
import { geant } from "./geant";
import { immeuble } from "./immeuble";
import { RECUL, enTexture, entreEnScene, rit, type Chez, type Doigt, type Immeuble, type Outils, type Scene } from "./outils";
import { photos } from "./photos";
import { Sons, type VoixJouee } from "./sons";
import { UN_MOT_MS } from "./temps";
import { voyage } from "./voyage";

const SCENES: Record<CleMatin, (o: Outils) => Promise<Scene>> = { casse, buee, geant, etoiles, photos, voyage, immeuble };
/** Des mots : le temps de les lire (s) ; une voix : la place qu'elle prend. */
const DIRE: Record<CleMatin, { lire: number; echo: number }> = { casse: { lire: 3.8, echo: 0.12 }, buee: { lire: 2.5, echo: 0.05 }, geant: { lire: 3.8, echo: 0.75 }, etoiles: { lire: 6.2, echo: 0.4 }, photos: { lire: 5.5, echo: 0.25 }, voyage: { lire: 3.5, echo: 0.3 }, immeuble: { lire: 5, echo: 0.3 } };

export type Partie = { touche: (e: PointerEvent) => void; bouge: (e: PointerEvent) => void; lache: () => void; arreter: () => void; /** 🏢 (`immeuble.ts`) */ immeuble: Partial<Immeuble> };
type Demande = {
  canvas: HTMLCanvasElement;
  /** (ses vidéos s'y cachent) */
  chez: HTMLElement;
  matin: MatinPublic;
  /** qui est assis sur la page « Messages » */
  assis: string;
  /** la surprise d'un ami ; `voix` : son adresse */
  msg: { mots?: string; voix?: string } | null;
  /** 🏢 à qui est la fenêtre du dessus */
  chezQui?: Chez;
  lettres: Lettres & { main: string };
  /** ce téléphone veut moins de mouvement */
  calme: boolean;
  eclair: (force: number) => void;
  bulle: Outils["bulle"];
  grand: Outils["grand"];
  /** il a tout montré, et tout dit */
  fini: () => void;
};

/** Sa page « Messages », dessinée : c'est elle qu'il casse. */
async function pageMessages(l: Lettres, image: string, a: number): Promise<HTMLCanvasElement> {
  const [ciel, nuage, lui] = await Promise.all([decorDe("ange").image, NUAGE, image].map(chargerImage));
  const c = document.createElement("canvas");
  [c.width, c.height] = [Math.round(1688 * a), 1688];
  const x = c.getContext("2d")!;
  const [L, m] = [c.width, c.width / 2];
  x.fillStyle = "#27496f";
  x.fillRect(0, 0, L, c.height);
  const k = Math.max(L / ciel.width, 680 / ciel.height);
  x.drawImage(ciel, m - (ciel.width * k) / 2, 680 - ciel.height * k, ciel.width * k, ciel.height * k);
  const g = x.createLinearGradient(0, 560, 0, 690);
  g.addColorStop(0, "#27496f00");
  g.addColorStop(1, "#27496f");
  x.fillStyle = g;
  x.fillRect(0, 560, L, 140);
  const large = Math.min(620, L * 0.86);
  const hn = (large * nuage.height) / nuage.width;
  x.drawImage(nuage, m - large / 2, 640 - hn, large, hn);
  const hl = 380;
  const ll = (hl * lui.width) / lui.height;
  x.drawImage(lui, m - ll / 2, 605 - hl, ll, hl);
  const boite = (gauche: number, haut: number, l: number, h: number, r: number, fond: string, bord = "") => {
    x.beginPath();
    x.roundRect(gauche, haut, l, h, r);
    x.fillStyle = fond;
    x.fill();
    if (!bord) return;
    x.strokeStyle = bord;
    x.lineWidth = 4;
    x.stroke();
  };
  boite(m - 132, 104, 264, 78, 26, "#ffe27a", "#17131f");
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#17131f";
  x.font = `400 40px ${l.bd}`;
  x.fillText("On écrit à qui\u00a0?", m, 146);
  const bord = Math.max(32, m - 420);
  boite(bord, 626, L - 2 * bord, 162, 44, "#3f3057");
  x.save();
  x.beginPath();
  x.arc(bord + 72, 707, 46, 0, 7);
  x.fillStyle = "#6fa8dc";
  x.fill();
  x.clip();
  x.drawImage(lui, bord + 72 - (180 * lui.width) / lui.height / 2, 662, (180 * lui.width) / lui.height, 180);
  x.restore();
  x.textAlign = "left";
  x.fillStyle = "#fff";
  x.font = `800 36px ${l.texte}`;
  x.fillText("Mon Ange gardien", bord + 146, 688);
  x.fillStyle = "#d9cbe4";
  x.font = `700 30px ${l.texte}`;
  x.fillText("Il garde tout pour toi", bord + 146, 730);
  boite(m - 182, 816, 364, 96, 48, "#e0187c");
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.font = `800 34px ${l.texte}`;
  x.fillText("Écrire à un ami", m, 866);
  return c;
}

/** Il se joue. Rien ne part si ce téléphone ne peut pas : l'appel échoue, et l'écran passe à la suite. */
export async function jouer(d: Demande): Promise<Partie> {
  const { canvas } = d;
  const rend = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  rend.outputColorSpace = T.LinearSRGBColorSpace;
  const cam = new T.PerspectiveCamera((2 * Math.atan(1 / RECUL) * 180) / Math.PI, 1, 0.05, 20);
  cam.position.z = RECUL;
  const scene = new T.Scene();
  let [w, h, densite] = [0, 0, 1];
  const taille = () => {
    if (canvas.clientWidth === w && canvas.clientHeight === h) return;
    [w, h] = [canvas.clientWidth, canvas.clientHeight];
    densite = Math.min(2, window.devicePixelRatio || 1);
    rend.setPixelRatio(densite);
    rend.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  taille();

  const textures: T.Texture[] = [];
  const garder = (t: T.Texture) => {
    textures.push(t);
    return t;
  };
  const tranquille = d.calme ? 0.2 : 1;
  let [secousse, eclair, dernier] = [0, 0, 0];
  let voix: VoixJouee | null = null;
  let image = 0;
  let joue: Scene | null = null;
  const prises: Awaited<ReturnType<typeof entreEnScene>>[] = [];
  let parti = false;
  const arreter = () => {
    parti = true;
    cancelAnimationFrame(image);
    voix?.arreter();
    joue?.arreter?.();
    scene.traverse((x) => {
      const m = x as Partial<T.Mesh>;
      m.geometry?.dispose();
      if (m.material) for (const y of [m.material].flat()) y.dispose();
    });
    for (const p of prises) {
      p.t.dispose();
      p.v?.pause();
      p.v?.remove();
    }
    for (const t of textures) t.dispose();
    rend.dispose();
    rend.forceContextLoss();
  };
  try {
    const { acteurs } = d.matin;
    // (le même Mini-moi peut tenir deux places : une seule vidéo)
    const uns = acteurs.filter((a, i) => acteurs.findIndex((y) => y.role === a.role) === i);
    await Promise.all([
      ...uns.map(async (a, i) => void (prises[i] = await entreEnScene(a, d.chez))),
      document.fonts.load(`400 90px ${d.lettres.bd}`).catch(() => null),
      document.fonts.load(`400 90px ${d.lettres.main}`).catch(() => null),
      document.fonts.load(`800 36px ${d.lettres.texte}`).catch(() => null),
    ]);
    joue = await SCENES[d.matin.matin]({
      acteurs: acteurs.map((a) => prises[uns.findIndex((y) => y.role === a.role)]),
      msg: d.msg && { mots: d.msg.mots, voix: Boolean(d.msg.voix) },
      a: w / h,
      w: Math.round(w * densite),
      rend,
      cam,
      image: async (nom) => garder(enTexture(await chargerImage(`/mini/matin/${nom}`))),
      page: async () => garder(enTexture(await pageMessages(d.lettres, d.assis, w / h))),
      lettres: d.lettres,
      secoue: (v) => void (secousse = Math.max(secousse, v * tranquille)),
      eclair: (v) => void (eclair = v * (d.calme ? 0.3 : 1)),
      bulle: d.bulle,
      autre: async (image) => {
        const p = await entreEnScene({ role: "normal", image }, d.chez);
        if (parti) p.t.dispose();
        else prises.push(p);
        return p;
      },
      chez: d.chezQui,
      grand: d.grand,
      force: () => voix?.force() ?? 0,
      parle: () => Boolean(voix && !voix.finie()),
    });
  } catch (e) {
    arreter();
    throw e;
  }
  const ici = joue;
  scene.add(ici.g);
  for (const p of prises) rit(p);

  let t = 0;
  let fini = false;
  /** depuis quand le message se dit (-1 : pas encore) ; `attend` : sa voix arrive */
  let dit = -1;
  let attend = false;
  const { lire, echo } = DIRE[d.matin.matin];
  const messageFini = () => {
    if (!d.msg) return true;
    if (dit < 0 || attend) return false;
    if (voix) return voix.finie();
    const mots = d.msg.mots?.split(/\s+/).length ?? 0;
    return dit > (d.matin.matin === "voyage" ? lire + (mots * UN_MOT_MS) / 1000 : lire);
  };
  const tour = (n: number) => {
    image = requestAnimationFrame(tour);
    const dt = Math.min(0.05, (n - (dernier || n)) / 1000);
    dernier = n;
    t += dt;
    taille();
    scene.traverse((x) => {
      const m = (x as T.Points).material;
      if (m instanceof T.ShaderMaterial && m.uniforms.px) m.uniforms.px.value = (densite * h) / 844;
    });
    ici.anime(t, dt);
    secousse *= Math.pow(0.006, dt);
    eclair *= Math.pow(0.01, dt);
    cam.position.x = (Math.random() - 0.5) * secousse * 2;
    cam.position.y = (Math.random() - 0.5) * secousse * 2;
    d.eclair(eclair);
    rend.render(scene, cam);
    if (d.msg && dit < 0 && ici.fini()) {
      dit = 0;
      ici.dire({ mots: d.msg.mots, voix: Boolean(d.msg.voix) });
      if (d.msg.voix) {
        attend = true;
        void Sons.dire(d.msg.voix, echo).then((v) => {
          voix = v;
          attend = false;
        });
      }
    } else if (dit >= 0) dit += dt;
    if (!fini && ici.fini() && messageFini()) {
      fini = true;
      d.fini();
    }
  };
  image = requestAnimationFrame(tour);

  const ou = (e: PointerEvent): Doigt => {
    const r = canvas.getBoundingClientRect();
    const [u, v] = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    return { u, v, x: ((u * 2 - 1) * w) / h, y: v * 2 - 1 };
  };
  return { touche: (e) => ici.touche?.(ou(e)), bouge: (e) => ici.bouge?.(ou(e)), lache: () => ici.lache?.(), arreter, immeuble: ici };
}
