"use client";

/**
 * 🚶 SON MOUVEMENT DANS SA VIDÉO (lot MC7) : trois secondes tournées sur fond vert, découpées une fois en images dans le
 * téléphone (une vidéo ne se lit pas à l'envers), détourées et coupées au plus juste, puis jouées en boucle.
 */
import { boiteVisible, detourer } from "@/lib/direct/detourage-vert";
import type { MouvementMini } from "@/lib/direct/mini-clikme";
import { chargerImage, type Silhouette } from "@/lib/direct/mini-scene";

const PAR_SECONDE = 12;
const LARGE = 360;
export type Marche = { images: { img: HTMLCanvasElement; tete: number; k: number }[]; mouvement: MouvementMini };

export async function chargerMarche(src: string, mouvement: MouvementMini): Promise<Marche> {
  const adresse = URL.createObjectURL(await (await fetch(src)).blob());
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = adresse;
  try {
    await new Promise<void>((ok, ko) => {
      v.onloadeddata = () => ok();
      v.onerror = () => ko(new Error("mouvement illisible"));
      v.load();
    });
    const duree = Number.isFinite(v.duration) ? v.duration : 3;
    const c = document.createElement("canvas");
    c.width = LARGE;
    c.height = Math.round((LARGE * v.videoHeight) / v.videoWidth);
    const g = c.getContext("2d", { willReadFrequently: true })!;
    const images: { img: HTMLCanvasElement; tete: number; h: number }[] = [];
    // (il part de l'arrêt : la première demi-seconde ne sert pas)
    for (let t = Math.min(0.5, duree / 6); t < duree - 0.08; t += 1 / PAR_SECONDE) {
      await new Promise<void>((ok) => {
        const fin = window.setTimeout(ok, 1500);
        v.onseeked = () => {
          window.clearTimeout(fin);
          ok();
        };
        v.currentTime = t;
      });
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(v, 0, 0, c.width, c.height);
      const im = g.getImageData(0, 0, c.width, c.height);
      detourer(im.data);
      const b = boiteVisible(im.data, c.width, c.height);
      if (!b || b.bas - b.haut < 20) continue;
      g.putImageData(im, 0, 0);
      const juste = document.createElement("canvas");
      juste.width = b.d - b.g + 1;
      juste.height = b.bas - b.haut + 1;
      juste.getContext("2d")!.drawImage(c, b.g, b.haut, juste.width, juste.height, 0, 0, juste.width, juste.height);
      // (le milieu de sa tête, pour qu'il ne tremble pas quand ses bras se balancent)
      const tete = boiteVisible(im.data.slice(b.haut * c.width * 4, Math.ceil(b.haut + (b.bas - b.haut) * 0.2) * c.width * 4), c.width, Math.ceil((b.bas - b.haut) * 0.2));
      images.push({ img: juste, h: juste.height, tete: tete ? ((tete.g + tete.d) / 2 - b.g) / juste.width : 0.5 });
    }
    if (!images.length) throw new Error("mouvement vide");
    const grand = Math.max(...images.map((i) => i.h));
    // (devant toi, à reculons : toujours à la même distance ; il court vers toi : il grandit)
    const suite = images.map((i) => ({ img: i.img, tete: i.tete, k: mouvement === "court" ? i.h / grand : 1 }));
    return { images: mouvement === "recule" ? suite.reverse() : suite, mouvement };
  } finally {
    URL.revokeObjectURL(adresse);
  }
}
/** 🚶 Avant d'avoir le sien : le même mouvement, joué par un autre (une bande d'images, déjà détourées). */
const DEMOS: Record<MouvementMini, number> = { dos: 16, recule: 24, court: 24 };
export async function chargerDemo(mouvement: MouvementMini): Promise<Marche> {
  const bande = await chargerImage(`/mini/creer/${mouvement}.webp`);
  const n = DEMOS[mouvement];
  const [l, h] = [bande.naturalWidth / n, bande.naturalHeight];
  const c = document.createElement("canvas");
  [c.width, c.height] = [l, h];
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const images = Array.from({ length: n }, (_, i) => {
    g.clearRect(0, 0, l, h);
    g.drawImage(bande, i * l, 0, l, h, 0, 0, l, h);
    const { data } = g.getImageData(0, 0, l, h);
    const b = boiteVisible(data, l, h) ?? { g: 0, d: l - 1, haut: 0, bas: h - 1 };
    const cou = Math.ceil(b.haut + (b.bas - b.haut) * 0.2);
    const tete = boiteVisible(data.slice(b.haut * l * 4, cou * l * 4), l, cou - b.haut) ?? b;
    const juste = document.createElement("canvas");
    [juste.width, juste.height] = [b.d - b.g + 1, b.bas - b.haut + 1];
    juste.getContext("2d")!.drawImage(c, b.g, b.haut, juste.width, juste.height, 0, 0, juste.width, juste.height);
    return { img: juste, tete: ((tete.g + tete.d) / 2 - b.g) / juste.width, k: mouvement === "court" ? juste.height / h : 1 };
  });
  return { images, mouvement };
}
/** Où il en est à cet instant. */
export function imageDeMarche(m: Marche, ms: number): { qui: Silhouette; k: number } {
  const i = m.images[Math.floor((ms / 1000) * PAR_SECONDE) % m.images.length];
  return { qui: { img: i.img, tete: i.tete }, k: i.k };
}
