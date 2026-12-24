"use client";

/**
 * 📎 PRÉPARER CE QU'ON ENVOIE (`docs/univers/album.md` § 17), dans son téléphone : sa photo réduite, sa vidéo sans le lieu où elle a été
 * filmée, sa voix en WAV (tous les téléphones savent la relire).
 */
import { FILM_MAX_OCTETS, FILM_MAX_S, PHOTO_COTE, VOCAL_HZ, VOCAL_MAX_S } from "@/lib/direct/mini-pieces";

/** Ce qu'il faut lui dire (les autres erreurs ne sont pas pour lui). */
export class ADire extends Error {}

export async function preparerPhoto(fichier: File): Promise<string> {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new ADire("Cette photo ne s’ouvre pas ici. Essaie avec une autre.");
    });
    const k = Math.min(1, PHOTO_COTE / Math.max(img.naturalWidth, img.naturalHeight));
    const toile = document.createElement("canvas");
    [toile.width, toile.height] = [Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)];
    const ctx = toile.getContext("2d")!;
    // (une image transparente : du blanc derrière, pas du noir)
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, toile.width, toile.height);
    ctx.drawImage(img, 0, 0, toile.width, toile.height);
    return toile.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Combien elle dure ; `null` : le fichier ne le dit pas. */
const duree = (fichier: File) =>
  new Promise<number | null>((ok, rate) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(fichier);
    const fini = (f: () => void) => {
      window.clearTimeout(t);
      URL.revokeObjectURL(url);
      f();
    };
    const t = window.setTimeout(() => fini(() => ok(null)), 8000);
    v.preload = "metadata";
    v.muted = true;
    v.onloadedmetadata = () => fini(() => ok(Number.isFinite(v.duration) ? v.duration : null));
    v.onerror = () => fini(() => rate(new ADire("Cette vidéo ne s’ouvre pas ici. Essaie avec une autre.")));
    v.src = url;
  });
/**
 * 📍 Un téléphone écrit dans sa vidéo le lieu où elle a été filmée (`moov/udta`, `moov/meta`). On appelle ces boîtes « free » : plus
 * personne ne les lit, et rien d'autre ne bouge dans le fichier.
 */
export async function sansLeLieu(fichier: Blob): Promise<Blob> {
  let ici = 0;
  while (ici + 16 <= fichier.size) {
    const tete = new DataView(await fichier.slice(ici, ici + 16).arrayBuffer());
    const nom = String.fromCharCode(...new Uint8Array(tete.buffer, 4, 4));
    const court = tete.getUint32(0);
    const taille = court === 1 ? Number(tete.getBigUint64(8)) : court || fichier.size - ici;
    if (taille < 8) return fichier;
    if (nom === "moov") {
      const o = new Uint8Array(await fichier.slice(ici, ici + taille).arrayBuffer());
      const vue = new DataView(o.buffer);
      for (let k = court === 1 ? 16 : 8; k + 8 <= o.length; ) {
        const t = vue.getUint32(k);
        if (["udta", "meta"].includes(String.fromCharCode(...o.subarray(k + 4, k + 8)))) o.set([102, 114, 101, 101], k + 4);
        if (t < 8) break;
        k += t;
      }
      return new Blob([fichier.slice(0, ici), o, fichier.slice(ici + taille)], { type: fichier.type });
    }
    ici += taille;
  }
  return fichier;
}
export async function preparerVideo(fichier: File): Promise<Blob> {
  if (fichier.size > FILM_MAX_OCTETS) throw new ADire("Elle est trop lourde. Envoie-la plus courte.");
  const s = await duree(fichier);
  if (s !== null && s > FILM_MAX_S + 0.5) throw new ADire("Une minute au plus. Coupe-la un peu.");
  return /mp4|quicktime/.test(fichier.type) ? sansLeLieu(fichier) : fichier;
}

/** Sa voix, en WAV d'une piste, prête à partir. */
export async function enWav(son: AudioBuffer): Promise<string> {
  const atelier = new OfflineAudioContext(1, Math.ceil(Math.min(son.duration, VOCAL_MAX_S) * VOCAL_HZ), VOCAL_HZ);
  const source = atelier.createBufferSource();
  source.buffer = son;
  source.connect(atelier.destination);
  source.start();
  const points = (await atelier.startRendering()).getChannelData(0);
  const vue = new DataView(new ArrayBuffer(44 + points.length * 2));
  const mot = (k: number, t: string) => [...t].forEach((l, i) => vue.setUint8(k + i, l.charCodeAt(0)));
  mot(0, "RIFF");
  vue.setUint32(4, 36 + points.length * 2, true);
  mot(8, "WAVEfmt ");
  vue.setUint32(16, 16, true);
  vue.setUint16(20, 1, true);
  vue.setUint16(22, 1, true);
  vue.setUint32(24, VOCAL_HZ, true);
  vue.setUint32(28, VOCAL_HZ * 2, true);
  vue.setUint16(32, 2, true);
  vue.setUint16(34, 16, true);
  mot(36, "data");
  vue.setUint32(40, points.length * 2, true);
  points.forEach((x, i) => vue.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Promise((ok, rate) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => rate(r.error);
    r.readAsDataURL(new Blob([vue], { type: "audio/wav" }));
  });
}
