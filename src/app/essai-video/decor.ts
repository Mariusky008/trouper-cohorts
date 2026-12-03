/**
 * 📷 LE VRAI DÉCOR (2 décembre 2026, le propriétaire : « si je suis dans une rue, on voit la rue et ma figurine ; si je
 * suis chez moi dans le canapé, la figurine est assise dans le canapé ») — le décor, c'est l'image de la caméra de
 * devant (ce qu'il y a derrière soi), en miroir comme un selfie ; la personne y est effacée, et sa figurine se pose à sa
 * place (`studio.tsx`).
 *
 * EFFACER LA PERSONNE : la lecture la détoure (`suivi.ts`, sur le téléphone). Le téléphone ne voit pas ce qu'il y a
 * derrière elle : on garde donc en mémoire le décor vu jusqu'ici, mis à jour partout où elle n'est pas, et c'est lui
 * qu'on montre là où elle est. Au départ, ce décor gardé est un flou de l'image ; « 📸 Fond vide » (le téléphone posé,
 * deux secondes hors du cadre) le remplace par le vrai décor, net.
 */
import type { Masque } from "./suivi";

export type Cadre = {
  /** d'un point de l'image de la caméra (0 à 1, pas en miroir) à l'écran */
  versEcran: (u: number, v: number) => [number, number];
  /** la personne, à l'écran : le haut et le bas de sa silhouette (rien : pas encore détourée) */
  silhouette: { haut: number; bas: number } | null;
};

const toile = (l: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  return c;
};

export type Decor = {
  majMasque: (m: Masque) => void;
  /** dessine le décor sans la personne ; rien tant que la caméra n'a pas d'image */
  dessiner: (ctx: CanvasRenderingContext2D, v: HTMLVideoElement) => Cadre | null;
  /** le décor vide : l'image de maintenant devient le décor gardé, en entier */
  garderFondVide: () => void;
  /** le vrai décor est gardé (« 📸 Fond vide », ou la personne sortie du cadre) */
  aFondVide: () => boolean;
  oublier: () => void;
};

/**
 * (un grand flou du décor SANS la personne, plein partout : l'image où elle est effacée, réduite à plusieurs tailles — en
 * réduisant, les trous prennent la couleur de ce qui les entoure ; la plus petite, d'un seul point, n'a plus de trou)
 */
function flouSansTrou(src: HTMLCanvasElement, ctx: CanvasRenderingContext2D, W: number, H: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  for (const [l, h] of [[1, 2], [3, 5], [9, 16], [18, 32]]) {
    const p = toile(l, h);
    p.getContext("2d")?.drawImage(src, 0, 0, l, h);
    ctx.drawImage(p, 0, 0, W, H);
  }
  ctx.restore();
}

export function creerDecor(W: number, H: number): Decor {
  const image = toile(W, H);
  const ctxI = image.getContext("2d");
  const garde = toile(W, H);
  const ctxG = garde.getContext("2d");
  const tmp = toile(W, H);
  const ctxT = tmp.getContext("2d");
  // (le masque à l'écran, en petit : plus rapide, et ses bords s'adoucissent tout seuls en grandissant)
  const [ml, mh] = [Math.round(W / 4), Math.round(H / 4)];
  const masqueEcran = toile(ml, mh);
  const ctxM = masqueEcran.getContext("2d");
  // (le même, rendu franc : posé quatre fois sur lui-même — là où la lecture hésite, c'est quand même elle)
  const masqueFort = toile(ml, mh);
  const ctxF = masqueFort.getContext("2d");
  // (le même, encore élargi : là où le décor gardé ne se met PAS à jour — les bords de la personne bougent plus vite que la
  // lecture ; sans cette marge, des bouts d'elle entraient dans le décor gardé et y laissaient des traînées)
  const masqueLarge = toile(ml, mh);
  const ctxL = masqueLarge.getContext("2d");
  let source: HTMLCanvasElement | null = null;
  let silhouetteCam: { haut: number; bas: number } | null = null;
  let gardeInitialise = false;
  let fondVideVoulu = false;
  let aMasque = false;
  let gardeSansPersonne = false;
  let fondVide = false;
  let tour = 0;
  // (la personne sortie du cadre quelques images de suite : le décor vu alors est le vrai, gardé tout seul)
  let sansPersonne = 0;

  return {
    majMasque: (m) => {
      if (!source || source.width !== m.l || source.height !== m.h) source = toile(m.l, m.h);
      const x = source.getContext("2d");
      if (!x) return;
      const id = x.createImageData(m.l, m.h);
      let [haut, bas] = [m.h, -1];
      for (let i = 0; i < m.l * m.h; i++) {
        // (plus franc : dès que la lecture hésite à moitié, c'est la personne — un bord de trop vaut mieux qu'un bout d'elle)
        const a = Math.max(0, Math.min(255, (m.d[i] - 50) * 2.6));
        id.data[i * 4 + 3] = a;
        if (a > 128) {
          const y = Math.floor(i / m.l);
          if (y < haut) haut = y;
          if (y > bas) bas = y;
        }
      }
      x.putImageData(id, 0, 0);
      silhouetteCam = bas >= 0 ? { haut: haut / m.h, bas: (bas + 1) / m.h } : null;
      sansPersonne = silhouetteCam ? 0 : sansPersonne + 1;
      if (aMasque && sansPersonne === 4 && !fondVide) fondVideVoulu = true;
      aMasque = true;
    },
    garderFondVide: () => {
      fondVideVoulu = true;
    },
    aFondVide: () => fondVide,
    oublier: () => {
      gardeInitialise = false;
      gardeSansPersonne = false;
      fondVide = false;
      aMasque = false;
      sansPersonne = 0;
      silhouetteCam = null;
    },
    dessiner: (ctx, v) => {
      const [vw, vh] = [v.videoWidth, v.videoHeight];
      if (!vw || !vh || !ctxI || !ctxG || !ctxT || !ctxM || !ctxF || !ctxL) return null;
      const e = Math.max(W / vw, H / vh);
      const [dw, dh] = [vw * e, vh * e];
      const [ox, oy] = [(W - dw) / 2, (H - dh) / 2];
      const versEcran = (u: number, w: number): [number, number] => [ox + (1 - u) * dw, oy + w * dh];
      // (l'image, en miroir)
      ctxI.save();
      ctxI.translate(W, 0);
      ctxI.scale(-1, 1);
      ctxI.drawImage(v, ox, oy, dw, dh);
      ctxI.restore();
      if (fondVideVoulu || !gardeInitialise) {
        ctxG.clearRect(0, 0, W, H);
        if (fondVideVoulu) {
          ctxG.drawImage(image, 0, 0);
          gardeSansPersonne = true;
          fondVide = true;
        }
        else {
          // (au départ : un grand flou de l'image)
          const p = toile(18, 32);
          p.getContext("2d")?.drawImage(image, 0, 0, 18, 32);
          ctxG.imageSmoothingEnabled = true;
          ctxG.drawImage(p, 0, 0, W, H);
        }
        gardeInitialise = true;
        fondVideVoulu = false;
      }
      ctx.drawImage(image, 0, 0);
      if (!aMasque || !source) return { versEcran, silhouette: null };
      // (le masque à l'écran, un peu élargi — dessiné plusieurs fois, décalé — pour ne laisser aucun bord de la personne)
      const k = ml / W;
      ctxM.clearRect(0, 0, ml, mh);
      ctxM.save();
      ctxM.translate(ml, 0);
      ctxM.scale(-1, 1);
      const d = Math.max(1, ml * 0.025);
      for (const [a, b] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]])
        ctxM.drawImage(source, ox * k + a, oy * k + b, dw * k, dh * k);
      ctxM.restore();
      ctxF.clearRect(0, 0, ml, mh);
      for (let i = 0; i < 4; i++) ctxF.drawImage(masqueEcran, 0, 0);
      ctxL.clearRect(0, 0, ml, mh);
      const d2 = ml * 0.07;
      for (const [a, b] of [[0, 0], [d2, 0], [-d2, 0], [0, d2], [0, -d2], [d2, d2], [-d2, -d2], [d2, -d2], [-d2, d2]]) ctxL.drawImage(masqueFort, a, b);
      // (le décor gardé se met à jour partout où la personne n'est pas)
      ctxT.globalCompositeOperation = "source-over";
      ctxT.clearRect(0, 0, W, H);
      ctxT.drawImage(image, 0, 0);
      // (rien d'elle ne doit entrer dans le décor gardé — sinon elle s'y accumule, image après image)
      ctxT.globalCompositeOperation = "destination-out";
      ctxT.drawImage(masqueLarge, 0, 0, W, H);
      ctxT.globalCompositeOperation = "source-over";
      if (!gardeSansPersonne && silhouetteCam) {
        // (au premier masque : le flou du départ refait SANS la personne — réduite, l'image sans elle ne garde que les
        // couleurs du décor autour)
        ctxG.clearRect(0, 0, W, H);
        flouSansTrou(tmp, ctxG, W, H);
        gardeSansPersonne = true;
      } else if (gardeSansPersonne && !fondVide && silhouetteCam && ++tour % 6 === 0) {
        // (le décor gardé guérit : là où elle est, il glisse doucement vers les couleurs d'autour — ce qui s'y serait glissé
        // d'elle finit par s'effacer ; pas après « 📸 Fond vide », qui est le vrai décor)
        flouSansTrou(tmp, ctxG, W, H, 0.15);
      }
      // (pas de personne lue sur cette image : on ne touche pas au décor gardé — elle y entrerait toute entière)
      // (et doucement : ce qui s'y glisserait d'elle s'efface en quelques images au lieu de rester)
      if (silhouetteCam) {
        ctxG.globalAlpha = fondVide ? 0.25 : 0.5;
        ctxG.drawImage(tmp, 0, 0);
        ctxG.globalAlpha = 1;
      }
      // (là où elle est : le décor gardé)
      ctxT.clearRect(0, 0, W, H);
      ctxT.drawImage(garde, 0, 0);
      ctxT.globalCompositeOperation = "destination-in";
      ctxT.drawImage(masqueFort, 0, 0, W, H);
      ctxT.globalCompositeOperation = "source-over";
      ctx.drawImage(tmp, 0, 0);
      const s = silhouetteCam;
      return { versEcran, silhouette: s ? { haut: oy + s.haut * dh, bas: oy + s.bas * dh } : null };
    },
  };
}
