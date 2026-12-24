"use client";

/** 🖼️ La scène à l'écran (`mini-scene.ts`), et la partager. Commune à « Jouer », aux places gardées et au comptoir. */
import { imageDeMarche, type Marche } from "./marche";
import { useEffect, useRef, useState, type PointerEvent as Pointeur } from "react";
import { HAUTE, LARGE, chargerImage, chargerSilhouette, dessinerScene, poseDansLImage, type Lettres, type Pose, type SceneMini } from "@/lib/direct/mini-scene";

/** « Offert par le café d'Élodie » : en haut à droite de toutes ses scènes. */
export const offertPar = (commerce: string) => (commerce ? `Offert par ${commerce}` : "");

/** Partage une image. */
export async function partagerImage(adresse: string, nom = "mon-mini-moi.jpg"): Promise<void> {
  await partagerFichier(new File([await (await fetch(adresse)).blob()], nom, { type: "image/jpeg" }));
}
/** Partage une image ou un clip (ou l'enregistre quand le téléphone ne sait pas partager). */
export async function partagerFichier(fichier: File): Promise<"partage" | "annule" | "enregistre"> {
  if (navigator.canShare?.({ files: [fichier] })) {
    // (il referme la feuille de partage : ce n'est pas une erreur)
    return navigator.share({ files: [fichier] }).then(
      () => "partage" as const,
      () => "annule" as const,
    );
  }
  const url = URL.createObjectURL(fichier);
  const a = document.createElement("a");
  a.href = url;
  a.download = fichier.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "enregistre";
}

// ─── la scène dessinée ───────────────────────────────────────────────────────────────────────────────────────────────────

type ProprietesToile = Omit<SceneMini, "qui" | "fonds"> & { images: string[]; photos: string[]; /** 🎥 sa vidéo, à la place de la photo */ film?: HTMLVideoElement | null; /** 🚶 il marche dedans */ marche?: Marche | null; toile: React.RefObject<HTMLCanvasElement | null>; /** `k` : lequel (à plusieurs) */ onPose?: (p: Pose, k: number) => void; onPrete?: (oui: boolean) => void };
export function Toile({ images, photos, film, marche, toile, onPose, onPrete, ...s }: ProprietesToile) {
  const [charges, setCharges] = useState<{ cle: string; qui: SceneMini["qui"]; fonds: SceneMini["fonds"]; lettres: Lettres } | null>(null);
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
        document.fonts.load(`800 32px ${lettres.titre}`).catch(() => null),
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
  const peindre = useRef<() => void>(() => undefined);
  useEffect(() => {
    const c = toile.current;
    if (!c || !charges) return;
    const scene = (): SceneMini => {
      const tout = { ...s, qui: charges.qui, fonds: film ? [film] : charges.fonds };
      if (!marche) return tout;
      // (ses pieds restent où ils sont, sa taille change)
      const m = imageDeMarche(marche, performance.now());
      return { ...tout, qui: [m.qui], pose: { x: s.pose.x, y: s.pose.y + s.pose.h * (1 - m.k) * 0.29, h: s.pose.h * m.k } };
    };
    peindre.current = () => void dessinerScene(c.getContext("2d")!, charges.lettres, scene());
    const { mini, bulles } = dessinerScene(c.getContext("2d")!, charges.lettres, scene());
    // (pour l'essai : de combien la pointe de la bulle est au-dessus de sa tête)
    c.dataset.ecart = String(Math.round(mini[0].y - (bulles[0] ? bulles[0].y + bulles[0].h : mini[0].y)));
  });

  // (sa vidéo tourne : la scène se redessine à chaque image)
  useEffect(() => {
    if (!film && !marche) return;
    let n = 0;
    const tour = () => {
      peindre.current();
      n = requestAnimationFrame(tour);
    };
    n = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(n);
  }, [film, marche]);

  const lequel = useRef(0);
  const doigts = useRef(new Map<number, { x: number; y: number }>());
  const ecartement = () => {
    const [a, b] = [...doigts.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const bouger = (e: Pointeur<HTMLCanvasElement>) => {
    const avant = doigts.current.get(e.pointerId);
    if (!avant || !onPose) return;
    const k = LARGE / e.currentTarget.getBoundingClientRect().width;
    const large = ecartement();
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = s.poses?.[lequel.current] ?? s.pose;
    if (doigts.current.size > 1) onPose(poseDansLImage({ ...p, h: p.h * (large ? ecartement() / large : 1) }), lequel.current);
    else onPose(poseDansLImage({ ...p, x: p.x + (e.clientX - avant.x) * k, y: p.y + (e.clientY - avant.y) * k }), lequel.current);
  };
  const lacher = (e: Pointeur<HTMLCanvasElement>) => void doigts.current.delete(e.pointerId);
  return (
    <canvas
      ref={toile}
      width={LARGE}
      height={HAUTE}
      role="img"
      aria-label={`Ton Mini-moi : ${s.textes.filter(Boolean).join(" / ")}`}
      style={{ display: "block", width: "100%", aspectRatio: `${LARGE} / ${HAUTE}`, borderRadius: 22, background: "#21132d", touchAction: onPose ? "none" : "auto", cursor: onPose ? "grab" : undefined }}
      onPointerDown={(e) => {
        if (!onPose) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (!s.poses || doigts.current.size > 1) return;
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
      data-prete={charges?.cle === cle ? "" : undefined}
    />
  );
}
