/**
 * 💌 LA CARTE QU'IL ENVOIE À UN AMI (« Messages », `docs/univers/album.md` § 11) : son Mini-moi assis dans son décor, sa phrase
 * dans la bulle. Dessinée sur son téléphone : rien ne nous est envoyé, rien ne coûte.
 */
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { NUAGE, decorDe } from "@/lib/direct/mini-decors";
import { ASSISE, HAUTE, LARGE, bulle, chargerImage, chargerSilhouette, couvrir } from "@/lib/direct/mini-scene";

/** Où il est assis, et sa taille. */
const [BORD, TAILLE] = [930, 700];

export async function carteDuMot(role: RoleMini, image: string, phrase: string): Promise<File> {
  const d = decorDe(role);
  const ciel = role === "ange";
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
  const haut = BORD - TAILLE * ASSISE;
  g.drawImage(lui.img, (LARGE - l) / 2, haut, l, TAILLE);
  bulle(g, L, phrase, { x: LARGE / 2 + l * (lui.tete - 0.5), y: haut }, 760, [24, LARGE - 24], "#ffe27a");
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
