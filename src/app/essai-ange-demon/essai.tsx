"use client";
/**
 * 😇😈 L'essai de l'ange et du démon sur l'épaule (étape 1, `page.tsx`). Tout est dessiné dans un seul canevas : la caméra
 * (en miroir en selfie, recadrée), puis le personnage détouré (`detourer`), puis la bulle BD. C'est ce canevas qu'on
 * enregistre, avec le micro : changer de caméra ne coupe donc pas l'enregistrement.
 */
import { useEffect, useRef, useState } from "react";
import { detourer } from "@/lib/direct/detourage-vert";
import { ouvrirCorps, type Boite, type Expression, type Lecture, type Masque } from "./corps";

const W = 720;
const H = 1280;
const DUREE_MAX = 60;
const RUSHES = "/collection/ange-demon/essai";
/**
 * Où sont l'assise (le haut du cube vert) et le haut du personnage (auréole ou cornes) dans chaque rush assis, en part de
 * la hauteur de l'image : mesuré sur les rushes. Sert à poser l'assise pile sur le haut de l'épaule et à donner la même
 * taille aux quatre personnages.
 */
const MESURES: Record<string, { assise: number; haut: number }> = {
  "kilian-ange": { assise: 0.72, haut: 0.24 },
  "kilian-demon": { assise: 0.68, haut: 0.21 },
  "elodie-ange": { assise: 0.7, haut: 0.24 },
  "elodie-demon": { assise: 0.68, haut: 0.22 },
};
/** (du haut du personnage à son assise = cette part de la largeur du visage) */
const TAILLE_ASSIS = 0.72;
/** (et jamais plus grand que cette part de l'image, même tout près) */
const TAILLE_MAX = 0.5;

type Qui = "kilian" | "elodie";
type Cote = "ange" | "demon";
type Epaule = "gauche" | "droite";
type Cadrage = "bouche" | "tete" | "epaules" | "entier";
type Geste = "chuchote" | "bouche" | "ailes" | Reaction;
/** Les réactions en direct (pour l'instant tournées pour Kilian seulement) : ce qu'il fait quand tu souris, grimaces,
 * bouges vite ou parles. */
type Reaction = "rit" | "reagit" | "accroche" | "regarde";
const REACTIONS: Reaction[] = ["rit", "reagit", "accroche", "regarde"];
type Etat = { quoi: "pose" } | { quoi: "parle"; depuis: number; fin: number } | { quoi: "chasse"; depuis: number } | { quoi: "parti" };

const CADRAGES: { cle: Cadrage; nom: string; zoom: number }[] = [
  // (on ne peut que rapprocher l'image : « Tête et épaules » et « En entier » montrent tout ce que voit la caméra, il faut
  // éloigner le téléphone pour se voir en entier)
  { cle: "bouche", nom: "Jusqu'à la bouche", zoom: 2.2 },
  { cle: "tete", nom: "La tête", zoom: 1.5 },
  { cle: "epaules", nom: "Tête et épaules", zoom: 1 },
  { cle: "entier", nom: "En entier", zoom: 1 },
];

type Lettre = { c: string; fx: number; fy: number; sx: number; sy: number };
type Bulle = { lettres: Lettre[]; x: number; y: number; w: number; h: number; taille: number };

export function EssaiAngeDemon() {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const camera = useRef<HTMLVideoElement | null>(null);
  const rushes = useRef<Partial<Record<Geste, HTMLVideoElement>>>({});
  const [ouvert, setOuvert] = useState(false);
  const [erreur, setErreur] = useState("");
  const [qui, setQui] = useState<Qui>("kilian");
  const [cote, setCote] = useState<Cote>("ange");
  const [epaule, setEpaule] = useState<Epaule>("gauche");
  const [cadrage, setCadrage] = useState<Cadrage>("epaules");
  const [selfie, setSelfie] = useState(true);
  const [texte, setTexte] = useState("Réfléchis à ce que tu vas lui dire.");
  const [etatVu, setEtatVu] = useState<Etat["quoi"]>("pose");
  const [enreg, setEnreg] = useState<{ depuis: number } | null>(null);
  const [secondes, setSecondes] = useState(0);
  const [film, setFilm] = useState<{ url: string; type: string } | null>(null);
  const [corpsPret, setCorpsPret] = useState(false);

  // (ce que la boucle de dessin lit sans se relancer)
  const reglages = useRef({ qui, cote, epaule, cadrage, selfie });
  useEffect(() => {
    reglages.current = { qui, cote, epaule, cadrage, selfie };
  }, [qui, cote, epaule, cadrage, selfie]);
  const etat = useRef<Etat>({ quoi: "pose" });
  const bulle = useRef<Bulle | null>(null);
  const changeLe = useRef(0);
  const micro = useRef<MediaStream | null>(null);
  const oreille = useRef<AnalyserNode | null>(null);
  const enregistreur = useRef<MediaRecorder | null>(null);
  const morceaux = useRef<Blob[]>([]);

  const changerEtat = (e: Etat) => {
    etat.current = e;
    setEtatVu(e.quoi);
  };

  // 🎬 les trois rushes du personnage choisi (vert, détourés au dessin)
  useEffect(() => {
    const l: Partial<Record<Geste, HTMLVideoElement>> = {};
    const gestes: Geste[] = ["chuchote", "bouche", "ailes", ...(qui === "kilian" ? REACTIONS : [])];
    for (const g of gestes) {
      const v = document.createElement("video");
      v.src = `${RUSHES}/${qui}-${cote}-${g}.mp4`;
      v.muted = true;
      v.loop = !REACTIONS.includes(g as Reaction);
      v.playsInline = true;
      v.crossOrigin = "anonymous";
      v.preload = "auto";
      if (ouvert) void v.play().catch(() => undefined);
      l[g] = v;
    }
    rushes.current = l;
    return () => Object.values(l).forEach((v) => v?.pause());
  }, [qui, cote, ouvert]);

  // 📷 la caméra (avant ou arrière)
  async function brancherCamera(avant: boolean) {
    const v = camera.current;
    if (!v) return;
    changeLe.current = performance.now();
    (v.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
    const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: avant ? "user" : "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    v.srcObject = flux;
    await v.play().catch(() => undefined);
  }

  async function ouvrir() {
    setErreur("");
    try {
      await brancherCamera(true);
      micro.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => null);
      // (l'oreille : le niveau du micro, pour qu'il se tourne vers toi quand tu parles ; ouverte ici, au toucher, pour Safari)
      if (micro.current) {
        try {
          const ac = new AudioContext();
          const an = ac.createAnalyser();
          an.fftSize = 512;
          ac.createMediaStreamSource(micro.current).connect(an);
          void ac.resume();
          oreille.current = an;
        } catch {
          oreille.current = null;
        }
      }
      Object.values(rushes.current).forEach((r) => void r?.play().catch(() => undefined));
      setOuvert(true);
    } catch {
      setErreur("La caméra ne s'ouvre pas : autorise-la dans les réglages de Safari, puis recharge la page.");
    }
  }

  async function retourner() {
    const avant = !selfie;
    setSelfie(avant);
    await brancherCamera(avant).catch(() => setErreur("La caméra n'a pas voulu changer."));
    if (avant && etat.current.quoi !== "parti") changerEtat({ quoi: "pose" });
  }

  function faireParler() {
    if (etat.current.quoi === "parti") changerEtat({ quoi: "pose" });
    const t = texte.trim().slice(0, 90);
    if (!t) return;
    bulle.current = null;
    const maintenant = performance.now();
    changerEtat({ quoi: "parle", depuis: maintenant, fin: maintenant + 1400 + t.length * 40 + 3500 });
    bulleTexte.current = t;
  }
  const bulleTexte = useRef("");

  function chasser() {
    if (etat.current.quoi === "chasse" || etat.current.quoi === "parti") return;
    bulle.current = null;
    changerEtat({ quoi: "chasse", depuis: performance.now() });
  }

  function enregistrer() {
    const c = toile.current;
    if (!c || enregistreur.current) return;
    const flux = c.captureStream(30);
    micro.current?.getAudioTracks().forEach((t) => flux.addTrack(t));
    const type = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? "";
    const r = type ? new MediaRecorder(flux, { mimeType: type }) : new MediaRecorder(flux);
    morceaux.current = [];
    r.ondataavailable = (e) => e.data.size && morceaux.current.push(e.data);
    r.onstop = () => {
      const t = r.mimeType || type || "video/mp4";
      setFilm({ url: URL.createObjectURL(new Blob(morceaux.current, { type: t })), type: t });
      enregistreur.current = null;
      setEnreg(null);
    };
    r.start(500);
    enregistreur.current = r;
    setFilm(null);
    setEnreg({ depuis: performance.now() });
  }
  const arreter = () => enregistreur.current?.state === "recording" && enregistreur.current.stop();

  useEffect(() => {
    if (!enreg) return;
    const t = setInterval(() => {
      const s = Math.floor((performance.now() - enreg.depuis) / 1000);
      setSecondes(s);
      if (s >= DUREE_MAX) arreter();
    }, 250);
    return () => clearInterval(t);
  }, [enreg]);

  // 🧍 la lecture du corps
  const corps = useRef<{ lire: (v: HTMLVideoElement) => Lecture | null; fermer: () => void } | null>(null);
  useEffect(() => {
    if (!ouvert) return;
    let fini = false;
    void ouvrirCorps()
      .then((c) => {
        if (fini) return c.fermer();
        corps.current = c;
        setCorpsPret(true);
      })
      .catch(() => setErreur("La lecture du corps ne s'est pas chargée : le personnage restera dans un coin."));
    return () => {
      fini = true;
      corps.current?.fermer();
      corps.current = null;
    };
  }, [ouvert]);

  // 🖌️ la boucle de dessin
  useEffect(() => {
    if (!ouvert) return;
    const c = toile.current!;
    const ctx = c.getContext("2d")!;
    const fond = document.createElement("canvas");
    fond.width = W;
    fond.height = H;
    const fctx = fond.getContext("2d")!;
    const petit = document.createElement("canvas");
    petit.width = 180;
    petit.height = 320;
    const pctx = petit.getContext("2d", { willReadFrequently: true })!;
    let centre = { x: 0.5, y: 0.5 };
    let tete: Boite | null = null;
    let expression: Expression | null = null;
    // (la réaction en cours, et ce qui la déclenche : combien de lectures de suite on sourit, on grimace, on parle)
    let reaction: { geste: Reaction; depuis: number } | null = null;
    let finReaction = 0;
    const suite = { rit: 0, reagit: 0, regarde: 0 };
    const son = new Uint8Array(512);
    let masque: Masque | null = null;
    let lu = 0;
    // (ce qui est lissé d'une image à l'autre : la taille du visage, l'assise, la lumière autour)
    let visage = 0;
    let assise: { x: number; y: number; vu: number } | null = null;
    let lumiere = { r: 128, g: 128, b: 128, lu: -1e9 };
    let nezLisse: { x: number; y: number } | null = null;
    // (le revers de main : l'image d'avant de la zone du personnage, en petit et en gris)
    const zone = document.createElement("canvas");
    zone.width = 24;
    zone.height = 24;
    const zctx = zone.getContext("2d", { willReadFrequently: true })!;
    let zoneAvant: Uint8ClampedArray | null = null;
    let nouvelleLecture = false;
    let lectureFaite = false;
    let vitesse = 0;
    let teteAvant: { x: number; y: number; t: number } | null = null;
    let secousses = 0;
    let assisDepuis = 0;
    let anim = 0;

    const dessiner = (t: number) => {
      anim = requestAnimationFrame(dessiner);
      const r = reglages.current;
      const v = camera.current!;
      const pret = v.readyState >= 2 && v.videoWidth > 0;
      // (la lecture du corps : en selfie, toutes les 50 ms au plus)
      if (pret && r.selfie && corps.current && t - lu > 50) {
        lu = t;
        const l = corps.current.lire(v);
        tete = l?.visage ?? null;
        expression = l?.expression ?? null;
        // (la vitesse de la tête, en largeurs de visage par seconde, d'une lecture à l'autre)
        if (tete) {
          const c0 = { x: tete.x + tete.l / 2, y: tete.y + tete.h / 2, t };
          vitesse = teteAvant ? Math.hypot(c0.x - teteAvant.x, c0.y - teteAvant.y) / tete.l / Math.max(0.03, (t - teteAvant.t) / 1000) : 0;
          teteAvant = c0;
        } else {
          teteAvant = null;
          vitesse = 0;
        }
        masque = l?.masque ?? null;
        nouvelleLecture = true;
        lectureFaite = true;
      }
      if (!r.selfie) {
        tete = null;
        masque = null;
      }
      const zoom = r.selfie ? CADRAGES.find((x) => x.cle === r.cadrage)!.zoom : 1;
      const nez = tete ? { x: tete.x + tete.l / 2, y: tete.y + tete.h / 2 } : null;
      const epY = tete ? tete.y + tete.h * 1.6 : 0.5;
      const vise = !nez || zoom === 1 ? { x: 0.5, y: 0.5 } : r.cadrage === "epaules" ? { x: nez.x, y: (nez.y + epY) / 2 } : r.cadrage === "bouche" ? { x: nez.x, y: nez.y - 0.03 } : { x: nez.x, y: nez.y + 0.02 };
      centre = { x: centre.x + (vise.x - centre.x) * 0.12, y: centre.y + (vise.y - centre.y) * 0.12 };
      const vw = v.videoWidth || W;
      const vh = v.videoHeight || H;
      const s = Math.max(W / vw, H / vh) * zoom;
      const dx = Math.min(0, Math.max(W - vw * s, W / 2 - centre.x * vw * s));
      const dy = Math.min(0, Math.max(H - vh * s, H / 2 - centre.y * vh * s));
      const versToile = (p: { x: number; y: number }) => {
        const x = dx + p.x * vw * s;
        return { x: r.selfie ? W - x : x, y: dy + p.y * vh * s };
      };
      // 1. la caméra (la dernière image gardée pendant qu'elle change)
      if (pret) {
        fctx.save();
        if (r.selfie) {
          fctx.translate(W, 0);
          fctx.scale(-1, 1);
        }
        fctx.drawImage(v, dx, dy, vw * s, vh * s);
        fctx.restore();
      }
      ctx.drawImage(fond, 0, 0);
      const depuisChange = t - changeLe.current;
      if (depuisChange < 700) {
        ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - depuisChange / 700)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. où est le personnage
      // (la silhouette au point (x, y) de la toile : 0 = le fond, 1 = la personne)
      const corpsEn = (x: number, y: number) => {
        if (!masque) return 0;
        const px = ((r.selfie ? W - x : x) - dx) / (vw * s);
        const py = (y - dy) / (vh * s);
        if (px < 0 || px >= 1 || py < 0 || py >= 1) return 0;
        return masque.d[Math.floor(py * masque.h) * masque.l + Math.floor(px * masque.l)];
      };
      // (le centre et la largeur du visage, lissés : c'est lui qui donne la taille, pas les épaules)
      let bouge = 0;
      if (nez && tete) {
        const q = versToile(nez);
        bouge = nezLisse ? Math.hypot(q.x - nezLisse.x, q.y - nezLisse.y) : 0;
        nezLisse = nezLisse ? { x: nezLisse.x + (q.x - nezLisse.x) * 0.4, y: nezLisse.y + (q.y - nezLisse.y) * 0.4 } : q;
        const fw = Math.min(W * 0.9, Math.max(W * 0.1, tete.l * vw * s));
        visage = visage ? visage + (fw - visage) * 0.08 : fw;
      } else if (!tete) {
        nezLisse = null;
      }
      const nezT = nezLisse;
      const m = MESURES[`${r.qui}-${r.cote}`];
      let place: { x: number; y: number; h: number; assise: number; geste: Geste; vole: boolean };
      // (le haut de l'épaule : à côté du cou, on descend jusqu'à toucher la silhouette)
      let trouve: { x: number; y: number } | null = null;
      if (r.selfie && nezT && visage && masque) {
        // (l'épaule choisie, ou l'autre si le visage la cache : celle où il y a de la place)
        const voulu = r.epaule === "gauche" ? -1 : 1;
        const place0 = (c: number) => (c < 0 ? nezT.x : W - nezT.x);
        const cotePlace = place0(voulu) < visage * 0.75 && place0(-voulu) > place0(voulu) ? -voulu : voulu;
        // (à côté du cou, mais jamais coupé par le bord de l'image ; et jamais sur le visage : sous le menton)
        const hp = Math.min(H * TAILLE_MAX, (visage * TAILLE_ASSIS) / (m.assise - m.haut));
        const x = Math.min(W - hp * 0.2, Math.max(hp * 0.2, nezT.x + cotePlace * visage * 1.0));
        const menton = nezT.y + visage * (Math.abs(x - nezT.x) > visage * 0.6 ? 0.2 : 0.75);
        {
          for (let y = Math.max(0, menton); y < H - hp * 0.1; y += 6) {
            if (corpsEn(x, y) > 0.5 && corpsEn(x, y + 12) > 0.5) {
              trouve = { x, y };
              break;
            }
          }
        }
      }
      if (trouve && !(assise && t - assise.vu < 600)) assisDepuis = t;
      if (trouve) {
        assise = assise && t - assise.vu < 600 ? { x: assise.x + (trouve.x - assise.x) * 0.35, y: assise.y + (trouve.y - assise.y) * 0.35, vu: t } : { ...trouve, vu: t };
      }
      if (r.selfie && assise && t - assise.vu < 600) {
        // (épaule perdue un instant : il reste assis où il était, au lieu de sauter)
        const h = Math.min(H * TAILLE_MAX, (visage * TAILLE_ASSIS) / (m.assise - m.haut));
        place = { x: assise.x, y: assise.y - m.assise * h, h, assise: assise.y, geste: "chuchote", vole: false };
      } else if (r.selfie && nezT && visage) {
        // (pas d'épaule dans l'image : il vole à côté du visage, à sa taille)
        const h = Math.min(H * TAILLE_MAX, (visage * TAILLE_ASSIS) / (m.assise - m.haut));
        // (du côté où il y a le plus de place : jamais devant le visage)
        const voulu = r.epaule === "gauche" ? -1 : 1;
        const libre = (c: number) => (c < 0 ? nezT.x : W - nezT.x);
        const cotePlace = libre(voulu) < visage * 0.8 && libre(-voulu) > libre(voulu) ? -voulu : voulu;
        const x = Math.min(W - h * 0.22, Math.max(h * 0.22, nezT.x + cotePlace * visage * 0.95));
        place = { x, y: Math.min(H - h, Math.max(0, nezT.y - h * 0.5)) + Math.sin(t / 400) * visage * 0.03, h, assise: 0, geste: "ailes", vole: true };
      } else {
        // (caméra arrière, ou personne en vue : il vole dans un coin)
        const h = H * 0.36;
        place = { x: r.epaule === "gauche" ? h * 0.32 : W - h * 0.32, y: H - h - 150 + Math.sin(t / 420) * 12, h, assise: 0, geste: "ailes", vole: true };
      }
      // (la lumière autour de lui, deux fois par seconde : il prend la couleur de la pièce)
      if (t - lumiere.lu > 500) {
        const cx = Math.round(Math.min(W - 64, Math.max(0, place.x - 32)));
        const cy = Math.round(Math.min(H - 64, Math.max(0, place.y + place.h * 0.4)));
        const d = fctx.getImageData(cx, cy, 64, 64).data;
        let rr = 0;
        let gg = 0;
        let bb = 0;
        for (let i = 0; i < d.length; i += 16) {
          rr += d[i];
          gg += d[i + 1];
          bb += d[i + 2];
        }
        const n = d.length / 16;
        lumiere = { r: rr / n, g: gg / n, b: bb / n, lu: t };
      }

      // 3. le revers de main : la zone du personnage change d'un coup, la tête ne bouge presque pas, et c'est la
      // personne (sa main) qui passe
      if (nouvelleLecture) {
        nouvelleLecture = false;
        const zx = place.x - place.h * 0.16;
        const zy = place.y + place.h * 0.25;
        const zl = place.h * 0.32;
        const zh = Math.max(20, (place.vole ? place.y + place.h * 0.85 : place.assise) - zy);
        zctx.drawImage(fond, zx, zy, zl, zh, 0, 0, 24, 24);
        const d = zctx.getImageData(0, 0, 24, 24).data;
        const gris = new Uint8ClampedArray(576);
        for (let i = 0; i < 576; i += 1) gris[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
        if (zoneAvant && !place.vole && (etat.current.quoi === "pose" || etat.current.quoi === "parle")) {
          let ecart = 0;
          for (let i = 0; i < 576; i += 1) ecart += Math.abs(gris[i] - zoneAvant[i]);
          ecart /= 576;
          let main = 0;
          for (let i = 0; i < 5; i += 1) for (let j = 0; j < 5; j += 1) main += corpsEn(zx + (zl * (i + 0.5)) / 5, zy + (zh * (j + 0.5)) / 5) > 0.5 ? 1 : 0;
          // (deux lectures de suite, soit 100 ms au moins : une main qui passe, pas une image qui saute)
          secousses = ecart > 28 && main >= 5 && bouge < visage * 0.12 ? secousses + 1 : 0;
          if (secousses >= 2 && t - assisDepuis > 1500) {
            secousses = 0;
            bulle.current = null;
            etat.current = { quoi: "chasse", depuis: t };
            setEtatVu("chasse");
          }
        }
        zoneAvant = gris;
      }

      // 3 bis. les réactions en direct, seulement assis sur l'épaule et quand il ne parle pas
      const libreDeReagir = !place.vole && etat.current.quoi === "pose" && rushes.current.rit;
      if (reaction && t - reaction.depuis > 3000) {
        reaction = null;
        finReaction = t;
      }
      if (!libreDeReagir) reaction = null;
      if (libreDeReagir && lectureFaite) {
        let parle = false;
        if (oreille.current) {
          oreille.current.getByteTimeDomainData(son);
          let e2 = 0;
          for (let i = 0; i < son.length; i += 1) e2 += (son[i] - 128) ** 2;
          parle = Math.sqrt(e2 / son.length) > 9;
        }
        suite.rit = expression && expression.sourire > 0.55 ? suite.rit + 1 : 0;
        suite.reagit = expression && expression.grimace > 0.5 && expression.sourire < 0.3 ? suite.reagit + 1 : 0;
        suite.regarde = parle ? suite.regarde + 1 : 0;
        // (la tête qui file : plus d'une largeur et demie de visage par seconde)
        const vite = vitesse > 1.5;
        if (!reaction && t - finReaction > 1200) {
          const voulu: Reaction | null = vite ? "accroche" : suite.rit >= 3 ? "rit" : suite.reagit >= 3 ? "reagit" : suite.regarde >= 6 ? "regarde" : null;
          const v = voulu ? rushes.current[voulu] : null;
          if (voulu && v) {
            v.currentTime = 0;
            void v.play().catch(() => undefined);
            reaction = { geste: voulu, depuis: t };
            suite.rit = 0;
            suite.reagit = 0;
            suite.regarde = 0;
          }
        }
      }
      lectureFaite = false;

      // 4. le personnage
      const e = etat.current;
      if (e.quoi === "parle" && t > e.fin) {
        etat.current = { quoi: "pose" };
        setEtatVu("pose");
        bulle.current = null;
      }
      const geste: Geste = e.quoi === "parle" ? "bouche" : e.quoi === "chasse" ? "ailes" : (reaction?.geste ?? place.geste);
      const rush = rushes.current[geste];
      let alpha = 1;
      let monte = 0;
      if (e.quoi === "chasse") {
        const k = Math.min(1, (t - e.depuis) / 1300);
        alpha = 1 - k;
        if (r.cote === "ange") monte = k * place.h * 0.9;
        if (k >= 1) {
          etat.current = { quoi: "parti" };
          setEtatVu("parti");
        }
      }
      if (e.quoi !== "parti" && rush && rush.readyState >= 2) {
        pctx.clearRect(0, 0, 180, 320);
        pctx.drawImage(rush, 0, 0, 180, 320);
        const img = pctx.getImageData(0, 0, 180, 320);
        detourer(img.data);
        pctx.putImageData(img, 0, 0);
        // (la couleur de la pièce posée sur lui, et plus sombre si la pièce l'est : il n'a plus l'air collé)
        pctx.save();
        pctx.globalCompositeOperation = "source-atop";
        pctx.fillStyle = `rgba(${lumiere.r | 0},${lumiere.g | 0},${lumiere.b | 0},0.16)`;
        pctx.fillRect(0, 0, 180, 320);
        const lum = (0.3 * lumiere.r + 0.59 * lumiere.g + 0.11 * lumiere.b) / 255;
        const ombre = Math.min(0.32, Math.max(0, (0.6 - lum) * 0.5));
        if (ombre > 0) {
          pctx.fillStyle = `rgba(0,0,0,${ombre})`;
          pctx.fillRect(0, 0, 180, 320);
        }
        pctx.restore();
        const h = place.h;
        const w = (h * 9) / 16;
        // (il se tourne vers la tête : l'ange chuchote vers la droite, le démon vers la gauche)
        const versDroite = r.cote === "ange";
        const doitRegarderDroite = place.x < W / 2;
        const retourne = (geste === "chuchote" || geste === "regarde") && versDroite !== doitRegarderDroite;
        // (son ombre sur l'épaule, là où il est assis)
        if (!place.vole && e.quoi !== "chasse") {
          const ox = place.x;
          const oy = place.assise + h * 0.012;
          const rx = w * 0.3;
          const ry = h * 0.045;
          ctx.save();
          ctx.translate(ox, oy);
          ctx.scale(1, ry / rx);
          const dg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          dg.addColorStop(0, "rgba(0,0,0,0.5)");
          dg.addColorStop(0.55, "rgba(0,0,0,0.22)");
          dg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(place.x, place.y - monte);
        if (retourne) ctx.scale(-1, 1);
        ctx.drawImage(petit, -w / 2, 0, w, h);
        ctx.restore();
        // (le démon chassé : un nuage de fumée rouge)
        if (e.quoi === "chasse" && r.cote === "demon") {
          const k = Math.min(1, (t - e.depuis) / 1300);
          for (let i = 0; i < 9; i += 1) {
            const a = (i / 9) * Math.PI * 2;
            const rr = h * (0.08 + k * 0.32);
            ctx.fillStyle = `rgba(${150 + i * 10},20,30,${0.55 * (1 - k)})`;
            ctx.beginPath();
            ctx.arc(place.x + Math.cos(a) * rr, place.y + h * 0.5 + Math.sin(a) * rr * 0.8, h * (0.06 + k * 0.1), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. la bulle BD : les lettres sortent de la bouche, partent dans tous les sens, puis se rangent
      if (e.quoi === "parle") {
        const bouche = { x: place.x, y: place.y + place.h * 0.3 };
        if (!bulle.current) bulle.current = composerBulle(ctx, bulleTexte.current, bouche, place);
        dessinerBulle(ctx, bulle.current, bouche, (t - e.depuis) / 1000);
      }
    };
    anim = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(anim);
  }, [ouvert]);

  const bouton = (on: boolean): React.CSSProperties => ({ flex: 1, padding: "10px 6px", borderRadius: 99, border: 0, font: "700 14px system-ui", background: on ? "#ff2e8f" : "#2a1823", color: "#fff", minHeight: 44 });
  const ligne: React.CSSProperties = { display: "flex", gap: 6, marginTop: 8 };

  return (
    <main style={{ minHeight: "100dvh", background: "#140a11", color: "#fff", font: "15px/1.4 system-ui", padding: "10px 10px 30px" }}>
      <video ref={camera} playsInline muted style={{ display: "none" }} />
      <canvas ref={toile} width={W} height={H} style={{ display: ouvert ? "block" : "none", width: "100%", maxHeight: "68dvh", objectFit: "contain", borderRadius: 18, background: "#000" }} />
      {!ouvert ? (
        <div style={{ textAlign: "center", padding: "60px 16px" }}>
          <h1 style={{ font: "800 26px system-ui", margin: "0 0 8px" }}>😇 L&apos;ange et le démon 😈</h1>
          <p style={{ color: "#d8c2cd" }}>Pose ton ange ou ton démon sur ton épaule, bouge, chasse-le d&apos;un revers de main, retourne la caméra, et enregistre. Rien ne quitte ton téléphone.</p>
          <button type="button" onClick={ouvrir} style={{ ...bouton(true), flex: "none", padding: "14px 26px", fontSize: 17 }}>
            📷 Ouvrir la caméra
          </button>
        </div>
      ) : null}
      {erreur ? <p style={{ color: "#ffb3b3" }}>{erreur}</p> : null}
      {ouvert ? (
        <>
          <div style={{ ...ligne, justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "#d8c2cd" }}>
            <span>{corpsPret ? "🧍 Corps suivi" : erreur ? "⚠️ Sans suivi du corps" : "⏳ Lecture du corps…"}</span>
            <span>{enreg ? `🔴 ${secondes} s / ${DUREE_MAX} s` : etatVu === "parti" ? "Parti !" : ""}</span>
          </div>
          <p style={{ margin: "2px 0 8px", fontSize: 13, color: "#d8c2cd", textAlign: "center" }}>
            {qui === "kilian" ? "Assis sur ton épaule, il réagit : 😄 souris · 😬 grimace · 🏃 bouge vite · 🗣️ parle" : "Les réactions en direct sont tournées pour Kilian pour l'instant."}
          </p>
          <div style={ligne}>
            {enreg ? (
              <button type="button" style={bouton(true)} onClick={arreter}>⏹ Arrêter</button>
            ) : (
              <button type="button" style={bouton(true)} onClick={enregistrer}>⏺ Enregistrer</button>
            )}
            <button type="button" style={bouton(false)} onClick={retourner}>🔄 {selfie ? "Caméra arrière" : "Selfie"}</button>
          </div>
          <div style={ligne}>
            <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={90} aria-label="Ce qu'il dit" style={{ flex: 2, borderRadius: 99, border: "1.5px solid #3a2832", background: "#1f141b", color: "#fff", padding: "10px 14px", fontSize: 16 }} />
            <button type="button" style={bouton(false)} onClick={faireParler}>💬 Parler</button>
          </div>
          <div style={ligne}>
            <button type="button" style={bouton(cote === "ange")} onClick={() => setCote("ange")}>😇 Ange</button>
            <button type="button" style={bouton(cote === "demon")} onClick={() => setCote("demon")}>😈 Démon</button>
            {etatVu === "parti" ? (
              <button type="button" style={bouton(false)} onClick={() => changerEtat({ quoi: "pose" })}>↩︎ Rappeler</button>
            ) : (
              <button type="button" style={bouton(false)} onClick={chasser}>👋 Chasser</button>
            )}
          </div>
          <div style={ligne}>
            <button type="button" style={bouton(epaule === "gauche")} onClick={() => setEpaule("gauche")}>Épaule gauche</button>
            <button type="button" style={bouton(epaule === "droite")} onClick={() => setEpaule("droite")}>Épaule droite</button>
          </div>
          <div style={{ ...ligne, flexWrap: "wrap" }}>
            {CADRAGES.map((x) => (
              <button key={x.cle} type="button" style={{ ...bouton(cadrage === x.cle), flex: "1 1 45%" }} onClick={() => setCadrage(x.cle)}>
                {x.nom}
              </button>
            ))}
          </div>
          <div style={ligne}>
            <button type="button" style={bouton(qui === "kilian")} onClick={() => setQui("kilian")}>Kilian</button>
            <button type="button" style={bouton(qui === "elodie")} onClick={() => setQui("elodie")}>Élodie</button>
          </div>
          {film ? (
            <div style={{ marginTop: 14 }}>
              <video src={film.url} controls playsInline style={{ width: "100%", borderRadius: 14 }} />
              <div style={ligne}>
                <button type="button" style={bouton(true)} onClick={() => partager(film)}>📤 Partager ou enregistrer</button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </main>
  );
}

async function partager(film: { url: string; type: string }) {
  const blob = await fetch(film.url).then((r) => r.blob());
  const nom = `ange-demon.${film.type.includes("webm") ? "webm" : "mp4"}`;
  const fichier = new File([blob], nom, { type: film.type });
  if (navigator.canShare?.({ files: [fichier] })) {
    await navigator.share({ files: [fichier] }).catch(() => undefined);
    return;
  }
  const a = document.createElement("a");
  a.href = film.url;
  a.download = nom;
  a.click();
}

const POLICE = (taille: number) => `900 ${taille}px "Bangers", "Impact", "Arial Black", system-ui`;

/** Range le texte dans une bulle au-dessus du personnage, et donne à chaque lettre un point d'envol au hasard. */
function composerBulle(ctx: CanvasRenderingContext2D, texte: string, bouche: { x: number; y: number }, place: { x: number; y: number; h: number }): Bulle {
  const taille = 40;
  ctx.font = POLICE(taille);
  const largeurMax = 440;
  const mots = texte.split(/\s+/);
  const lignes: string[] = [];
  let l = "";
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m;
    if (ctx.measureText(essai).width > largeurMax && l) {
      lignes.push(l);
      l = m;
    } else l = essai;
  }
  if (l) lignes.push(l);
  const hl = taille * 1.15;
  const w = Math.max(...lignes.map((x) => ctx.measureText(x).width)) + 44;
  const h = lignes.length * hl + 30;
  const x = Math.min(W - w - 12, Math.max(12, place.x - w / 2));
  const y = Math.max(12, place.y - h - 30);
  const lettres: Lettre[] = [];
  lignes.forEach((li, j) => {
    let cx = x + (w - ctx.measureText(li).width) / 2;
    for (const c of li) {
      const cw = ctx.measureText(c).width;
      lettres.push({ c, fx: cx, fy: y + 15 + hl * (j + 0.8), sx: bouche.x + (Math.random() - 0.5) * 420, sy: bouche.y - 40 - Math.random() * 260 });
      cx += cw;
    }
  });
  return { lettres, x, y, w, h, taille };
}

const doux = (k: number) => k * k * (3 - 2 * k);
function dessinerBulle(ctx: CanvasRenderingContext2D, b: Bulle, bouche: { x: number; y: number }, s: number) {
  const n = b.lettres.length;
  const finLettres = 0.12 + n * 0.04 + 1.2;
  const fondK = Math.min(1, Math.max(0, (s - finLettres + 0.3) / 0.3));
  if (fondK > 0) {
    ctx.save();
    ctx.globalAlpha = fondK;
    ctx.fillStyle = "#16090f";
    arrondi(ctx, b.x + 5, b.y + 6, b.w, b.h, 22);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#16090f";
    ctx.lineWidth = 5;
    arrondi(ctx, b.x, b.y, b.w, b.h, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.font = POLICE(b.taille);
  ctx.textBaseline = "alphabetic";
  b.lettres.forEach((l, i) => {
    const k = (s - 0.12 - i * 0.04) / 1.2;
    if (k <= 0) return;
    let x: number;
    let y: number;
    let e = 1;
    if (k < 0.45) {
      const q = doux(k / 0.45);
      x = bouche.x + (l.sx - bouche.x) * q;
      y = bouche.y + (l.sy - bouche.y) * q;
      e = 0.4 + q * 1.4;
    } else if (k < 1) {
      const q = doux((k - 0.45) / 0.55);
      x = l.sx + (l.fx - l.sx) * q;
      y = l.sy + (l.fy - l.sy) * q;
      e = 1.8 - q * 0.8;
    } else {
      x = l.fx;
      y = l.fy;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(e, e);
    ctx.lineWidth = 6;
    ctx.strokeStyle = fondK > 0.5 ? "#fff" : "#16090f";
    ctx.strokeText(l.c, 0, 0);
    ctx.fillStyle = fondK > 0.5 ? "#16090f" : "#fff";
    ctx.fillText(l.c, 0, 0);
    ctx.restore();
  });
}

function arrondi(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
