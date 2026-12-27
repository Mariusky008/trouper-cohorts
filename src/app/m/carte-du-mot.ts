/**
 * 💌 LA CARTE QU'IL ENVOIE À UN AMI (« Messages », `docs/univers/album.md` § 11) : son Mini-moi assis dans son décor, sa phrase
 * dans la bulle. Dessinée sur son téléphone : rien ne nous est envoyé, rien ne coûte.
 */
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { NUAGE, decorDe } from "@/lib/direct/mini-decors";
import { fondDuMonde, type CleFond } from "@/lib/direct/mini-monde";
import { ASSISE, ASSISE_REBORD, HAUTE, LARGE, bulle, chargerImage, chargerSilhouette, couvrir } from "@/lib/direct/mini-scene";

/** Où il est assis, et sa taille. */
const [BORD, TAILLE] = [930, 700];

/** Son ombre sur le rebord : sous lui, et derrière ses jambes (la même que `.pm-assise`). */
function ombreAssise(g: CanvasRenderingContext2D, x: number, y: number, t: number) {
  for (const [dx, l, h, sens] of [[0, 0.31, 0.085, -1], [0.03, 0.2, 0.27, 1]]) {
    g.save();
    g.translate(x + dx * t, y);
    g.beginPath();
    g.rect(-l * t, sens < 0 ? -h * t : 0, 2 * l * t, h * t);
    g.clip();
    g.scale(l * t, h * t);
    const o = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    o.addColorStop(0, "rgba(0,0,0,.72)");
    o.addColorStop(0.5, "rgba(0,0,0,.42)");
    o.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = o;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
}

/** Tout en haut, au-dessus de sa bulle : la seconde, en grand, et le titre sur deux lignes au plus. */
function legende(g: CanvasRenderingContext2D, L: { bd: string; texte: string }, vu: { quand: string; titre: string }) {
  const y = 58;
  g.save();
  const voile = g.createLinearGradient(0, 0, 0, 300);
  voile.addColorStop(0, "rgba(22,13,31,.86)");
  voile.addColorStop(1, "rgba(22,13,31,0)");
  g.fillStyle = voile;
  g.fillRect(0, 0, LARGE, 300);
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = `400 72px ${L.bd}`;
  g.fillStyle = "#ffe27a";
  g.fillText(`À ${vu.quand}`, LARGE / 2, y + 40);
  g.font = `800 38px ${L.texte}`;
  g.fillStyle = "#fff";
  const lignes = [""];
  for (const mot of vu.titre.split(/\s+/)) {
    const suite = `${lignes[lignes.length - 1]} ${mot}`.trim();
    if (g.measureText(suite).width <= LARGE - 120 || !lignes[lignes.length - 1]) lignes[lignes.length - 1] = suite;
    else lignes.push(mot);
  }
  if (lignes.length > 2) lignes.splice(1, lignes.length, `${lignes[1]}…`);
  lignes.forEach((x, k) => g.fillText(x, LARGE / 2, y + 100 + k * 48, LARGE - 80));
  g.restore();
}

export async function carteDuMot(role: RoleMini, image: string, phrase: string, /** le décor qu'il a choisi (sans rien : celui de ce Mini-moi) */ choisi?: CleFond, /** 📺 ce qu'il a vu, écrit au-dessus : la seconde, et le titre */ vu?: { quand: string; titre: string }): Promise<File> {
  const f = fondDuMonde(choisi);
  const d = { image: f?.image ?? decorDe(role).image, muret: f?.muret ?? decorDe(role).muret };
  const ciel = f ? f.sorte === "ciel" : role === "ange";
  const style = getComputedStyle(document.querySelector(".pm")!);
  const L = { bd: style.getPropertyValue("--pm-bd"), texte: style.getPropertyValue("--pm-texte"), titre: style.getPropertyValue("--pm-titre") };
  const [fond, siege, lui] = await Promise.all([chargerImage(d.image), chargerImage(ciel ? NUAGE : d.muret), chargerSilhouette(image), document.fonts.load(`400 50px ${L.bd}`).catch(() => null), document.fonts.load(`800 34px ${L.texte}`).catch(() => null)]);
  const toile = document.createElement("canvas");
  [toile.width, toile.height] = [LARGE, HAUTE];
  const g = toile.getContext("2d")!;
  g.fillStyle = "#160d1f";
  g.fillRect(0, 0, LARGE, HAUTE);
  couvrir(g, fond, { x: 0, y: 0, l: LARGE, h: ciel ? HAUTE : BORD });
  const pieds = BORD + TAILLE * (1 - ASSISE);
  if (ciel) {
    const l = TAILLE * 1.36;
    const h = (l * siege.naturalHeight) / siege.naturalWidth;
    g.drawImage(siege, (LARGE - l) / 2, pieds + TAILLE * 0.03 - h, l, h);
  } else couvrir(g, siege, { x: 0, y: BORD - 1, l: LARGE, h: HAUTE - BORD + 1 });
  const l = (TAILLE * lui.img.width) / lui.img.height;
  const haut = BORD - TAILLE * (ciel ? ASSISE : ASSISE_REBORD);
  if (!ciel) ombreAssise(g, LARGE / 2, BORD, TAILLE);
  g.drawImage(lui.img, (LARGE - l) / 2, haut, l, TAILLE);
  bulle(g, L, phrase, { x: LARGE / 2 + l * (lui.tete - 0.5), y: haut }, 760, [24, LARGE - 24], "#ffe27a");
  if (vu) legende(g, L, vu);
  g.textAlign = "right";
  g.textBaseline = "middle";
  g.font = `800 38px ${L.texte}`;
  g.fillStyle = "#fff";
  g.shadowColor = "#000";
  g.shadowBlur = 10;
  g.fillText("clikme.fr", LARGE - 34, HAUTE - 46);
  const b = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", 0.9));
  if (!b) throw new Error("image");
  return new File([b], "mon-mini-moi.jpg", { type: "image/jpeg" });
}
