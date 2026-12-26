"use client";

/**
 * 🖼️ LA SCÈNE À L'ÉCRAN : `Toile`, au bord de la photo d'un pro (`mini-scene.ts` : les places gardées, le comptoir, son avis) ;
 * `ToileGrande`, ce qu'il crée, en 9:16 et en plein écran (`mini-scene-grande.ts`, `docs/univers/album.md` § 33).
 */
import { useEffect, useImperativeHandle, useRef, useState, type PointerEvent as Pointeur, type ReactNode, type RefObject } from "react";
import { HAUTE, LARGE, chargerImage, chargerSilhouette, dessinerScene, type Fond, type Lettres, type Pose, type SceneMini, type Silhouette } from "@/lib/direct/mini-scene";
import { GRANDE, dessinerGrande, poseDansLaGrande, type SceneGrande } from "@/lib/direct/mini-scene-grande";
import { imageDeMarche, type Marche } from "./marche";

/** « Offert par le café d'Élodie » : dans un coin de toutes ses scènes. */
export const offertPar = (commerce: string) => (commerce ? `Offert par ${commerce}` : "");

type Charges = { cle: string; qui: Silhouette[]; fonds: Fond[]; lettres: Lettres };
/** Ses Mini-moi, les photos et les lettres : tout ce qu'il faut pour dessiner. */
function useCharges(images: string[], photos: string[], toile: RefObject<HTMLCanvasElement | null>, onPrete?: (oui: boolean) => void) {
  const [charges, setCharges] = useState<Charges | null>(null);
  const cle = JSON.stringify([images, photos]);
  useEffect(() => {
    let parti = false;
    onPrete?.(false);
    void (async () => {
      const [srcs, fonds] = JSON.parse(cle) as [string[], string[]];
      const style = getComputedStyle(toile.current!);
      const lettres: Lettres = { bd: style.getPropertyValue("--pm-bd") || "sans-serif", texte: style.getPropertyValue("--pm-texte") || "sans-serif", titre: style.getPropertyValue("--pm-titre") || "sans-serif" };
      const [qui, f] = await Promise.all([
        Promise.all(srcs.map(chargerSilhouette)),
        Promise.all(fonds.map((p) => (p ? chargerImage(p).catch(() => null) : null))),
        document.fonts.load(`400 50px ${lettres.bd}`).catch(() => null),
        document.fonts.load(`800 32px ${lettres.texte}`).catch(() => null),
      ]);
      if (parti) return;
      setCharges({ cle, qui, fonds: f, lettres });
      onPrete?.(true);
    })().catch(() => undefined);
    return () => {
      parti = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return { charges, prete: charges?.cle === cle };
}
const dire = (textes: string[]) => `Ton Mini-moi : ${textes.filter(Boolean).join(" / ")}`;
/** (pour l'essai : de combien la pointe de la bulle est au-dessus de sa tête) */
const ecart = ({ mini, bulles }: ReturnType<typeof dessinerGrande>) => String(Math.round((mini[0]?.y ?? 0) - (bulles[0] ? bulles[0].y + bulles[0].h : (mini[0]?.y ?? 0))));

// ─── au bord de la photo d'un pro ────────────────────────────────────────────────────────────────────────────────────────

export function Toile({ images, photos, toile, ...s }: Omit<SceneMini, "qui" | "fonds"> & { images: string[]; photos: string[]; toile: RefObject<HTMLCanvasElement | null> }) {
  const { charges, prete } = useCharges(images, photos, toile);
  useEffect(() => {
    const c = toile.current;
    if (c && charges) c.setAttribute("data-ecart", ecart(dessinerScene(c.getContext("2d")!, charges.lettres, { ...s, qui: charges.qui, fonds: charges.fonds })));
  });
  return <canvas ref={toile} width={LARGE} height={HAUTE} role="img" aria-label={dire(s.textes)} style={{ display: "block", width: "100%", aspectRatio: `${LARGE} / ${HAUTE}`, borderRadius: 22, background: "#21132d" }} data-toile data-prete={prete ? "" : undefined} />;
}

// ─── en grand ────────────────────────────────────────────────────────────────────────────────────────────────────────────

type EnGrand = Omit<SceneGrande, "qui" | "fonds" | "temps"> & {
  images: string[];
  photos: string[];
  /** 🎥 une vidéo, à la place de la photo */
  film?: HTMLVideoElement | null;
  /** 🚶 il marche dedans */
  marche?: Marche | null;
  /** la caméra bouge : de combien il se décale (en part de la largeur), selon l'instant de la vidéo */
  suivre?: (instant: number) => number;
  /** la scène vit (pas pendant qu'il la compose) */
  vit?: boolean;
  /** 2/3 : assez pour un clip, et léger pour un téléphone */
  echelle?: number;
  toile?: RefObject<HTMLCanvasElement | null>;
  onPose?: (p: Pose, k: number) => void;
  onPrete?: (oui: boolean) => void;
  /** ce qui est posé en bas de l'écran : la scène remonte juste ce qu'il faut pour qu'on voie ses pieds */
  bas?: RefObject<HTMLElement | null>;
  /** la place des boutons du haut */
  haut?: number;
  /** par-dessus la scène, à la même échelle (la hauteur de la scène à l'écran) */
  dessus?: (hauteur: number) => ReactNode;
};
export function ToileGrande({ images, photos, film, marche, suivre, vit, echelle = 1, toile, onPose, onPrete, bas, haut = 68, dessus, ...s }: EnGrand) {
  const ici = useRef<HTMLCanvasElement | null>(null);
  useImperativeHandle(toile, () => ici.current!, []);
  const planche = useRef<HTMLDivElement | null>(null);
  const [grandeur, setGrandeur] = useState(0);
  const { charges, prete } = useCharges(images, photos, ici, onPrete);
  const doigts = useRef(new Map<number, { x: number; y: number }>());
  const lequel = useRef(0);
  const peindre = useRef<() => void>(() => undefined);
  const caler = useRef<() => void>(() => undefined);
  useEffect(() => {
    const c = ici.current;
    if (!c || !charges) return;
    const [tete, ...autres] = s.poses;
    const dessiner = () => {
      const tout: SceneGrande = { ...s, qui: charges.qui, fonds: film ? [film, ...charges.fonds.slice(1)] : charges.fonds, temps: vit ? performance.now() / 1000 : undefined };
      if (marche && tete) {
        // (ses pieds restent où ils sont, sa taille change)
        const m = imageDeMarche(marche, performance.now());
        Object.assign(tout, { qui: [m.qui], poses: [{ x: tete.x, y: tete.y + tete.h * (1 - m.k) * 0.29, h: tete.h * m.k }] });
      } else if (suivre && film && tete) tout.poses = [{ ...tete, x: tete.x + suivre(film.currentTime) * LARGE }, ...autres];
      const g = c.getContext("2d")!;
      g.setTransform(echelle, 0, 0, echelle, 0, 0);
      return dessinerGrande(g, charges.lettres, tout);
    };
    peindre.current = () => void dessiner();
    const la = dessiner();
    c.dataset.ecart = ecart(la);
    caler.current = () => {
      const p = planche.current;
      const cadre = p?.parentElement;
      if (!p || !cadre || doigts.current.size) return;
      const k = p.clientHeight / GRANDE;
      const vue = cadre.getBoundingClientRect();
      const b = bas?.current?.getBoundingClientRect();
      // (sur un ordinateur, les boutons sont à côté : rien à éviter)
      const libre = b && b.left < vue.right - 4 ? b.top - vue.top - 10 : vue.height;
      if (!la.mini.length) return;
      const pieds = Math.max(...la.mini.map((m) => m.y + m.h)) + 24;
      const sommet = Math.min(...la.bulles.map((x, i) => x?.y ?? la.mini[i].y));
      p.style.setProperty("--dy", `${-Math.max(0, Math.min(pieds * k - libre, sommet * k - haut)).toFixed(1)}px`);
    };
    caler.current();
  });
  const bouge = Boolean(film || marche || vit);
  useEffect(() => {
    if (!bouge) return;
    let n = 0;
    const tour = () => {
      peindre.current();
      n = requestAnimationFrame(tour);
    };
    n = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(n);
  }, [bouge]);
  useEffect(() => {
    const p = planche.current;
    if (!p) return;
    const r = new ResizeObserver(() => {
      setGrandeur(p.clientHeight);
      caler.current();
    });
    r.observe(p);
    if (p.parentElement) r.observe(p.parentElement);
    if (bas?.current) r.observe(bas.current);
    return () => r.disconnect();
  }, [bas]);

  const ecartement = () => {
    const [a, b] = [...doigts.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const bouger = (e: Pointeur<HTMLCanvasElement>) => {
    const avant = doigts.current.get(e.pointerId);
    const p = s.poses[lequel.current];
    if (!avant || !onPose || !p) return;
    const k = LARGE / e.currentTarget.getBoundingClientRect().width;
    const large = ecartement();
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.current.size > 1) onPose(poseDansLaGrande({ ...p, h: p.h * (large ? ecartement() / large : 1) }), lequel.current);
    else onPose(poseDansLaGrande({ ...p, x: p.x + (e.clientX - avant.x) * k, y: p.y + (e.clientY - avant.y) * k }), lequel.current);
  };
  const lacher = (e: Pointeur<HTMLCanvasElement>) => {
    doigts.current.delete(e.pointerId);
    caler.current();
  };
  return (
    <div className="pm-cadre">
      <div className="pm-planche" ref={planche}>
        <canvas
          ref={ici}
          width={LARGE * echelle}
          height={GRANDE * echelle}
          role="img"
          aria-label={dire(s.textes)}
          style={{ touchAction: onPose ? "none" : "auto", cursor: onPose ? "grab" : undefined }}
          onPointerDown={(e) => {
            if (!onPose) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (s.poses.length < 2 || doigts.current.size > 1) return;
            // (à plusieurs : il prend le plus proche de son doigt)
            const r = e.currentTarget.getBoundingClientRect();
            const [x, y] = [((e.clientX - r.left) * LARGE) / r.width, ((e.clientY - r.top) * LARGE) / r.width];
            const loin = s.poses.map((q) => Math.hypot(q.x - x, q.y - q.h * 0.25 - y));
            lequel.current = loin.indexOf(Math.min(...loin));
          }}
          onPointerMove={bouger}
          onPointerUp={lacher}
          onPointerCancel={lacher}
          data-toile
          data-prete={prete ? "" : undefined}
        />
        {grandeur && prete ? dessus?.(grandeur) : null}
      </div>
    </div>
  );
}
