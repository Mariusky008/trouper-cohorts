"use client";

/**
 * 🎥 L'ESSAI « MA FIGURINE À L'ÉCRAN » (2 décembre 2026 ; `page.tsx`) — une vidéo verticale, comme une story, où c'est sa
 * figurine qui est à l'écran : la caméra de devant lit son visage (`suivi.ts`, sur le téléphone), et sa figurine,
 * dessinée sur une toile, en fait autant à chaque image — la tête qui penche, se tourne et hoche, le corps qui suit, sa
 * bouche qui s'ouvre quand il parle (la caméra ET le micro), son expression (sourire, rire, surprise, bof, grimace).
 *
 * 🎭 (2 décembre 2026, le propriétaire a choisi « le vrai visage animé ») Sa tête n'est plus une image qu'on échange : sa
 * tête habituelle, et par-dessus, zone par zone, des morceaux de ses autres têtes plus ou moins visibles (`visage-anime.ts`)
 * — la bouche s'ouvre progressivement et prend la forme du son, les yeux clignent, les sourcils bougent. Ses huit têtes
 * de plus se fabriquent une fois (« ✨ Fabriquer mon visage animé »). La lecture du visage se fait à part (`suivi.ts`).
 *
 * « ● Enregistrer » : la toile (jamais l'image de la caméra) et sa vraie voix, 30 secondes au plus, en vidéo verticale
 * gardée sur le téléphone. « 📏 Mesures » : ce que l'essai doit dire (la fluidité, le poids, le moteur, le téléphone).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { FigurineVivante } from "@/lib/direct/expressions-figurine";
import { expressionDuVisage, type ExpressionVisage } from "@/lib/direct/visage-essai";
import { ouvrirSuivi, type Lecture, type Masque, type Suivi } from "./suivi";
import type { PartieVisage } from "@/lib/direct/visage-anime";
import { PARTIES_VISAGE } from "@/lib/direct/visage-anime";
import { creerDecor, type Cadre, type Decor } from "./decor";
import { poidsDuVisage, preparerVisage, type Couche, type Poids, type VisageAnime } from "./visage-anime";
import { deposerAvecProgres, videoPourEnvoi } from "@/app/collection/videos";
import { PHRASES_VIDEOS_FIGURINES, VIDEOS_FIGURINES } from "@/lib/direct/videos-figurines";
import { CLES_CREER, MODES_CREER, PANCARTES_PAR_VIDEO, PANCARTE_VIDEO, PHRASES_CREER as PCR, PHRASES_R8, PROCHES_CREER, basculerDestination, pancarteVideo, type DestinationCreer, type ModeCreer } from "@/lib/direct/creer";
import { VIDEO } from "@/lib/direct/video";
import { PHRASES_SCENE, SCENE } from "@/lib/direct/scene-du-jour";
import { RAYONS_GAGS, gagDe, gagsDuRayon, gesteEnTete, toucherGag, type GagJoue, type RayonGag } from "@/lib/direct/gags";
import { nettoyerDetourage } from "./nettoyer-detourage";
import { detourer } from "@/lib/direct/detourage-vert";
import { FIG_DANS_LE_RUSH, GROUPES_PLANS, PLANS_QUI_PARLENT, PLANS_VIVANTS, groupeDuPlan, type RushVivant } from "@/lib/direct/plans-vivants";
import { PARLE_DU_LIEU, rushDuLieu } from "@/lib/direct/rushes-du-lieu";
import { LIEUX_CHOISIS, PHRASES_SCENE as PHRASES_LIEU, lieuChoisi, lieuDeLaScene, rushesPossibles, type LieuChoisi, type SceneFilmee } from "@/lib/direct/scene-filmee";
import { PACKS } from "@/lib/direct/boutique";
import { BOUCHE_MS, BULLES, DUOS, PHRASES_BALADE, POUF_MS, TOUCHER, duoPossible, planBalade, repliquesProposees, type Allure, type Duo, type MomentBalade, type Perso } from "@/lib/direct/balade";
import { graverLesBulles } from "./bulles-balade";
import { auraDesGags, avantTout, corpsDesGags, jouerSon, penseeSurLaFigurine, surLaFigurine, surTout, type Repere } from "./gags-toile";

/** 📍 La boîte de ce qui reste après le détourage (alpha > 40), en pixels ; `null` : rien de visible. */
function boiteVisible(d: Uint8ClampedArray, w: number, h: number): { haut: number; bas: number; g: number; d: number } | null {
  let haut = -1;
  let bas = -1;
  let g = w;
  let dr = -1;
  for (let y = 0; y < h; y += 2) {
    const o = y * w * 4;
    for (let x = 0; x < w; x += 2) {
      if (d[o + x * 4 + 3] > 40) {
        if (haut < 0) haut = y;
        bas = y;
        if (x < g) g = x;
        if (x > dr) dr = x;
      }
    }
  }
  return haut < 0 || bas - haut < 4 ? null : { haut, bas, g, d: dr };
}

/** 🎭 (lot F1 du fil des figurines) le studio qui publie : le jour (pour la question du jour de chaque sujet). */
export type Publication = {
  jour: string;
  reponse?: { id: string; prenom: string; vignette: string; question?: string };
  /** 🔥 (lot L5) filmée pour sa bande seule : envoyée dans le salon de la bande, pas dans le fil des figurines */
  bande?: string;
  /** 🪧 (lot R8) la façon de départ : parler (par défaut) ou la pancarte ; et le tiroir des gags déjà ouvert */
  mode?: ModeCreer;
  gags?: boolean;
  /** 🎭 (lot SC5b de la scène du jour) filmée pour une scène — « moi » ou la clé d'un ami — 15 s au plus, elle y reste */
  scene?: { scene: string; prenom: string };
  /** 🚶 (lot AB2) « Une balade » : son ange, son démon ou sa figurine marchent dans ce qu'il filme, un toucher les échange */
  balade?: boolean;
};
type EtatPublication = { quoi: "" } | { quoi: "prepare" } | { quoi: "envoi"; part: number } | { quoi: "controle" } | { quoi: "erreur"; texte: string } | { quoi: "fait" };

async function demanderFil<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch("/api/direct/videos-figurines", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    return ((await r.json().catch(() => ({}))) ?? {}) as T & { error?: string };
  } catch {
    return { error: "Pas de réseau : réessaie dans un instant." } as T & { error?: string };
  }
}

/** 💌 (« ＋ Créer » → À un proche) l'adresse des conversations entre proches. */
async function demanderProches<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch("/api/direct/proches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    return ((await r.json().catch(() => ({}))) ?? {}) as T & { error?: string };
  } catch {
    return { error: "Pas de réseau : réessaie dans un instant." } as T & { error?: string };
  }
}

export type FigurineStudio =
  | { genre: "vivante"; v: FigurineVivante; fond: { src: string; x: number } | null; anime: Partial<Record<PartieVisage, string>>; debout?: string }
  | { genre: "demo"; neutre: string; parle: string };

/**
 * ↩ Après une publication (ou une réponse en vidéo) : retour à l'onglet 🎭 Figurines, là où ＋ Créer vit depuis le
 * 10 décembre 2026 (retour iPhone du 11 décembre 2026 : « Retour à Découvrir » le renvoyait dans l'ancien fil des
 * figurines de Découvrir, avec ses anciens boutons ＋ Créer).
 */
const RETOUR_FIGURINES = "/collection#figurines";
const RETOUR_FIGURINES_TEXTE = "Retour aux Mini-moi";
const W = 720;
const H = 1280;
const DUREE_MAX = 30;
const borne = (v: number, a: number) => Math.max(-a, Math.min(a, v));
const vers = (a: number, b: number, k: number) => a + (b - a) * k;

type Etat = "pret" | "charge" | "on" | "refus" | "rate";
type Pose = { roulis: number; lacet: number; tangage: number; x: number; y: number; taille: number };
type Mesures = { suivi: number; ecran: number; lecture: number; chargement: number; moteur: string; poids: number; vu: boolean; aPart: boolean; pourquoi: string; zones: string; couches: number };
const POSE0: Pose = { roulis: 0, lacet: 0, tangage: 0, x: 0.5, y: 0.5, taille: 0.3 };

function chargerImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
}

/**
 * ✂️ (8 décembre 2026, « ma figurine est mal détourée : du blanc entre les jambes, et autour ce n'est pas parfait ») sa
 * figurine debout, son détourage nettoyé (`nettoyer-detourage.ts`) ; l'image d'origine si la toile refuse.
 */
async function imageNettoyee(img: HTMLImageElement): Promise<HTMLImageElement> {
  try {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (!x || !c.width || !c.height) return img;
    x.drawImage(img, 0, 0);
    const donnees = x.getImageData(0, 0, c.width, c.height);
    if (!nettoyerDetourage(donnees.data, c.width, c.height)) return img;
    x.putImageData(donnees, 0, 0);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"));
    if (!blob) return img;
    return (await chargerImage(URL.createObjectURL(blob))) ?? img;
  } catch {
    return img;
  }
}

/** Le poids de ce que la lecture du visage a téléchargé (le moteur, le modèle), en octets — ce que le navigateur en dit. */
function poidsDuSuivi(): number {
  let n = 0;
  for (const e of performance.getEntriesByType("resource") as PerformanceResourceTiming[]) {
    if (/mediapipe|tasks-vision|face_landmarker/.test(e.name)) n += e.transferSize || e.encodedBodySize || e.decodedBodySize || 0;
  }
  return n;
}

function typeVideo(): string {
  const types = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  if (typeof MediaRecorder === "undefined") return "";
  return types.find((t) => MediaRecorder.isTypeSupported?.(t)) ?? "";
}

/** 😂 les expressions qu'on touche pendant qu'on filme, et ce qu'elles font aux morceaux de son visage (ses vraies têtes) */
const EXPRESSIONS_TOUCHEES: { e: ExpressionVisage; emoji: string; nom: string; ms: number }[] = [
  { e: "rire", emoji: "😂", nom: "Rire", ms: 2600 },
  { e: "sourire", emoji: "🙂", nom: "Sourire", ms: 3000 },
  { e: "surprise", emoji: "😮", nom: "Surpris", ms: 2000 },
  { e: "bof", emoji: "😑", nom: "Bof", ms: 2500 },
  { e: "grimace", emoji: "😜", nom: "Grimace", ms: 2000 },
];
const FORMES_EXPRESSION: Record<ExpressionVisage, Record<string, number>> = {
  rire: { mouthSmileLeft: 1, mouthSmileRight: 1, jawOpen: 0.55, eyeBlinkLeft: 0.5, eyeBlinkRight: 0.5, browInnerUp: 0.5 },
  sourire: { mouthSmileLeft: 0.85, mouthSmileRight: 0.85 },
  surprise: { jawOpen: 0.6, mouthFunnel: 0.6, browInnerUp: 1, browOuterUpLeft: 1, browOuterUpRight: 1 },
  bof: { browDownLeft: 0.7, browDownRight: 0.7, mouthPucker: 0.3 },
  grimace: { eyeBlinkLeft: 1, eyeBlinkRight: 0, mouthStretchLeft: 0.8, mouthStretchRight: 0.8 },
};

/**
 * 🟩 (11 décembre 2026, maquette validée https://claude.ai/artifact/EMaNmnbLTJwE88HtguJvWF) SA FIGURINE VIVANTE DANS CE QU'IL
 * FILME : ses rushes tournés sur fond vert, détourés à chaque image, posés dans le lieu filmé à la place de la figurine
 * classique. Un toucher change de plan en plein tournage ; quand sa voix parle, elle passe sur un plan « qui parle »
 * (`PLANS_QUI_PARLENT`, décidé par le propriétaire), puis revient au plan choisi (`plans-vivants.ts`).
 */
/** 🤏 sa taille dans le lieu filmé : au départ, puis entre ces deux bornes (1 : la hauteur d'avant, en plan large) */
const REGLAGE_TAILLE_DEPART = 0.72;
const REGLAGE_TAILLE_MIN = 0.25;
const REGLAGE_TAILLE_MAX = 1.9;

/**
 * 🔭 (4 décembre 2026, « le fond doit être en plan très large, pour voir le maximum de ce qu'on filme ») la caméra de
 * derrière, le plus large possible : son zoom au plus bas quand le téléphone le laisse régler, et l'objectif ultra
 * grand-angle quand il en a un (son nom, en français ou en anglais). Sans l'un ni l'autre, on garde la caméra ouverte.
 */
async function elargir(f: MediaStream, taille: MediaTrackConstraints) {
  const piste = f.getVideoTracks()[0];
  if (!piste) return;
  try {
    const ici = piste.getSettings().deviceId;
    const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
    const ultra = cameras.find((d) => /ultra|grand[- ]?angle/i.test(d.label) && !/avant|front|frontale/i.test(d.label));
    if (ultra && ultra.deviceId && ultra.deviceId !== ici) {
      const nv = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: ultra.deviceId }, ...taille } }).catch(() => null);
      const p2 = nv?.getVideoTracks()[0];
      if (p2) {
        piste.stop();
        f.removeTrack(piste);
        f.addTrack(p2);
        await zoomAuPlusBas(p2);
        return;
      }
    }
  } catch {
    /* la caméra ouverte reste */
  }
  await zoomAuPlusBas(piste);
}
async function zoomAuPlusBas(piste: MediaStreamTrack) {
  try {
    const cap = (piste.getCapabilities?.() ?? {}) as { zoom?: { min?: number } };
    const min = cap.zoom?.min;
    if (typeof min === "number") await piste.applyConstraints({ advanced: [{ zoom: min } as MediaTrackConstraintSet] });
  } catch {
    /* rien : le zoom n'est pas réglable ici */
  }
}

export function StudioFigurine({ fig, publication }: { fig: FigurineStudio; publication?: Publication }) {
  const dureeMax = publication?.scene ? SCENE.videoMax : publication ? VIDEOS_FIGURINES.dureeMax : DUREE_MAX;
  const [pub, setPub] = useState<EtatPublication>({ quoi: "" });
  // ＋ (lot R7) « Où tu l'envoies ? » : 🎭 Figurines, 🔥 sa bande (si elle est formée), ↗ ailleurs — cumulables. Pas pour une
  // réponse (elle va à la suite de la conversation) ni quand le studio est ouvert pour la bande (elle n'y va que là).
  const libre = Boolean(publication && !publication.reponse && !publication.bande && !publication.scene);
  const [dest, setDest] = useState<DestinationCreer[]>(["figurines"]);
  const [maBande, setMaBande] = useState<string | null>(null);
  const [partieVers, setPartieVers] = useState<DestinationCreer[]>([]);
  // (la première ouverture seulement : les trois lignes, par-dessus la caméra)
  const [explique, setExplique] = useState(false);
  useEffect(() => {
    if (!libre) return;
    let fini = false;
    try {
      if (!window.localStorage.getItem(CLES_CREER.explique)) window.setTimeout(() => !fini && setExplique(true), 0);
    } catch {
      /* (sans mémoire : rien) */
    }
    void fetch("/api/direct/mes-groupes?ligne-bande=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { ligne?: { bande?: { id?: string } } | null } | null) => !fini && j?.ligne?.bande?.id && setMaBande(j.ligne.bande.id))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [libre]);
  const lu = () => {
    setExplique(false);
    try {
      window.localStorage.setItem(CLES_CREER.explique, "1");
    } catch {
      /* rien */
    }
  };
  const possibles: DestinationCreer[] = ["figurines", ...(maBande ? (["bande"] as const) : []), "proche", "ailleurs"];
  // 💌 (9 décembre 2026) « À un proche » : la feuille de ses proches (lue une fois, à la première ouverture), de un à cinq
  const [proches, setProches] = useState<{ cle: string; prenom: string; image: string }[] | null>(null);
  const [feuilleProches, setFeuilleProches] = useState(false);
  const [choisis, setChoisis] = useState<string[]>([]);
  const [prochesRates, setProchesRates] = useState<string[]>([]);
  const prenomsDe = (cles: readonly string[]) => cles.map((c) => proches?.find((p) => p.cle === c)?.prenom ?? "").filter(Boolean);
  const prenomsChoisis = prenomsDe(choisis);
  const ouvrirProches = () => {
    setFeuilleProches(true);
    if (proches) return;
    void fetch("/api/direct/proches?pour-envoyer=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { proches?: { cle: string; prenom: string; image: string }[] } | null) => setProches(Array.isArray(j?.proches) ? j.proches : []))
      .catch(() => setProches([]));
  };
  const toucherDestination = (x: DestinationCreer) => {
    if (x !== "proche") return setDest((l) => basculerDestination(l, x, possibles));
    if (dest.includes("proche")) {
      setDest((l) => l.filter((d) => d !== "proche"));
      setChoisis([]);
      return;
    }
    ouvrirProches();
  };
  const fermerProches = () => {
    setFeuilleProches(false);
    setDest((l) => (choisis.length ? basculerDestination(l.filter((d) => d !== "proche"), "proche", possibles) : l.filter((d) => d !== "proche")));
  };
  // 🪧🎭 (lot R8) trois façons sur le même format : parler, la pancarte (sans micro), et les gags à toucher en filmant
  const [mode, setMode] = useState<ModeCreer>(publication?.mode ?? "parler");
  const modeRef = useRef(mode);
  const [pancarte, setPancarte] = useState("");
  const [saisie, setSaisie] = useState<string | null>(publication?.mode === "pancarte" ? "" : null);
  const [refusPancarte, setRefusPancarte] = useState("");
  const pancarteRef = useRef("");
  const pancartesFilmees = useRef<string[]>([]);
  const [gagsOuverts, setGagsOuverts] = useState(Boolean(publication?.gags));
  const [rayon, setRayon] = useState<RayonGag>("gestes");
  const gagsRef = useRef<GagJoue[]>([]);
  const gagsFilmes = useRef<string[]>([]);
  const [dernierGag, setDernierGag] = useState("");
  /** sa figurine sur la toile (dans son repère) et ses yeux à l'écran : où se posent les gags et la pancarte */
  const repereRef = useRef<Repere | null>(null);
  const yeuxEcran = useRef<{ x: number; y: number } | null>(null);
  /** 🔊 le son enregistré : sa voix (coupée en mode pancarte) et les bruitages des gags, mêlés */
  const sortieSon = useRef<MediaStreamAudioDestinationNode | null>(null);
  const voixGain = useRef<GainNode | null>(null);
  const sonsGags = useRef<GainNode | null>(null);
  useEffect(() => {
    modeRef.current = mode;
    if (voixGain.current) voixGain.current.gain.value = mode === "pancarte" ? 0 : 1;
  }, [mode]);
  useEffect(() => {
    pancarteRef.current = mode === "pancarte" ? pancarte : "";
  }, [mode, pancarte]);
  const [etat, setEtat] = useState<Etat>("pret");
  const [plan, setPlan] = useState<"pres" | "large">("pres");
  const [voirCamera, setVoirCamera] = useState(false);
  const [mesuresOuvertes, setMesuresOuvertes] = useState(false);
  const [mesures, setMesures] = useState<Mesures>({ suivi: 0, ecran: 0, lecture: 0, chargement: 0, moteur: "", poids: 0, vu: false, aPart: false, pourquoi: "", zones: "", couches: 0 });
  const [expression, setExpression] = useState<ExpressionVisage | null>(null);
  const [enreg, setEnreg] = useState<{ debut: number; t: number } | null>(null);
  const [film, setFilm] = useState<{ url: string; blob: Blob; duree: number; type: string } | null>(null);
  const [copie, setCopie] = useState(false);
  const [erreurFilm, setErreurFilm] = useState("");

  const toile = useRef<HTMLCanvasElement>(null);
  const camera = useRef<HTMLVideoElement>(null);
  const flux = useRef<MediaStream | null>(null);
  const suivi = useRef<Suivi | null>(null);
  const audio = useRef<{ ctx: AudioContext; an: AnalyserNode; buf: Float32Array<ArrayBuffer>; freq: Uint8Array<ArrayBuffer> } | null>(null);
  const images = useRef<Record<string, HTMLImageElement | null>>({});
  const fondFlou = useRef<HTMLCanvasElement | null>(null);
  const planRef = useRef(plan);
  /**
   * 🤏 (4 décembre 2026, le propriétaire : « on ne voit pas du tout l'espace derrière ; il faudrait qu'on puisse soi-même
   * agrandir ou rapetisser la figurine et la déplacer où l'on veut sur l'écran ») sa figurine, telle qu'il l'a placée dans
   * le lieu filmé : décalée de `x`, `y` (en pixels de l'image) depuis ses pieds au milieu en bas, et grandie de `s`. Elle
   * part plus petite qu'avant (le décor se voit) ; un doigt la déplace, deux la pincent.
   */
  const reglage = useRef({ x: 0, y: 0, s: REGLAGE_TAILLE_DEPART });
  // 🚶 (lot AB2) la balade : le duo choisi, de face ou de dos, qui marche en ce moment, et l'heure du dernier « pouf »
  const balade = Boolean(publication?.balade);
  const baladeRef = useRef(balade);
  const [duo, setDuo] = useState<Duo>("m");
  const [allure, setAllure] = useState<Allure>("marche");
  const [tour, setTour] = useState(0);
  const persoRef = useRef<Perso>("moi");
  const poufRef = useRef(-1e9);
  const toucheRef = useRef<{ t: number; x: number; y: number } | null>(null);
  // 💬 (lot AB3) les bulles : quand le dernier est arrivé (bouche ouverte), ses images bouche ouverte, les moments notés
  // pendant la prise, puis, après, ses mots et l'étape (choisir, poser, faites)
  const arriveeRef = useRef(-1e9);
  const bouchesRef = useRef<Partial<Record<Perso, HTMLImageElement>>>({});
  const debutEnregRef = useRef<number | null>(null);
  const momentAFaire = useRef<{ t: number; perso: Perso } | null>(null);
  const momentsRef = useRef<MomentBalade[]>([]);
  const [moments, setMoments] = useState<MomentBalade[]>([]);
  const [mots, setMots] = useState<string[]>([]);
  const [etapeBulles, setEtapeBulles] = useState<"choix" | "pose" | "faites">("choix");
  const [poseA, setPoseA] = useState(0);
  const [bullesRatees, setBullesRatees] = useState(false);
  // 🟩 sa figurine vivante (ses rushes verts) : le plan choisi (`null` : la figurine classique), retournée ou non, sa bulle
  const [vivants, setVivants] = useState<RushVivant[]>([]);
  const [planVivant, setPlanVivant] = useState<string | null>(null);
  const planVivantRef = useRef<string | null>(null);
  const miroirVivant = useRef(false);
  const [bulleVivante, setBulleVivante] = useState("");
  const bulleVivanteRef = useRef("");
  const lecteursVivants = useRef(new Map<string, HTMLVideoElement>());
  // 📍 (« Ma vidéo » qui comprend la scène, lot L3) le lieu touché (ou vu par « 👀 Regarde pour moi »), ses packs achetés,
  // ce que l'analyse a vu
  const [lieuTouche, setLieuTouche] = useState<LieuChoisi | null>(null);
  /**
   * ✋ (lot L4, « ce qui passe devant ses pieds ») il peint au doigt ce qui doit rester DEVANT sa figurine (le bord d'une
   * table, un accoudoir) : à chaque image, ces pixels-là de la caméra repassent par-dessus elle. Caméra immobile seulement.
   */
  const [peindreDevant, setPeindreDevant] = useState(false);
  const peindreDevantRef = useRef(false);
  const [devantPeint, setDevantPeint] = useState(false);
  const masqueDevant = useRef<HTMLCanvasElement | null>(null);
  const aDuDevant = useRef(false);
  const dernierCoup = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    peindreDevantRef.current = peindreDevant;
  }, [peindreDevant]);
  const [packsAchetes, setPacksAchetes] = useState<string[]>([]);
  const [regard, setRegard] = useState<{ quoi: "" } | { quoi: "en-cours" } | { quoi: "erreur"; texte: string } | { quoi: "vu"; scene: SceneFilmee }>({ quoi: "" });
  useEffect(() => {
    planVivantRef.current = planVivant;
  }, [planVivant]);
  useEffect(() => {
    bulleVivanteRef.current = bulleVivante.trim();
  }, [bulleVivante]);
  useEffect(() => {
    if (!publication || fig.genre !== "vivante") return;
    let fini = false;
    // (📍 « Ma vidéo » : ses rushes du lieu sont demandés à la première ouverture)
    void fetch(publication?.balade ? "/api/direct/mes-rushes?lieu=1&balade=1" : "/api/direct/mes-rushes?lieu=1")
      .then((r) => r.json())
      .then((j: { rushes?: (RushVivant & { vert?: boolean })[]; packs?: string[]; balade?: (RushVivant & { vert?: boolean })[]; bouches?: Partial<Record<Perso, string>> }) => {
        if (fini) return;
        // (💬 lot AB3 : ses images bouche ouverte, chargées d'avance)
        for (const [k, u] of Object.entries(j.bouches ?? {})) {
          if (!u) continue;
          const im = new Image();
          im.crossOrigin = "anonymous";
          im.src = u;
          bouchesRef.current[k as Perso] = im;
        }
        // (🚶 lot AB2 : les rushes de son ange et de son démon qui marchent, à la suite)
        const l = [...(j.rushes ?? []).filter((r) => r.vert && PLANS_VIVANTS.some((p) => p.cle === r.cle)), ...(j.balade ?? []).filter((r) => r.vert)];
        setVivants(l);
        // (🚶 « Ange + démon » d'abord, s'ils marchent déjà ; sinon, lui seul)
        if (publication?.balade) setDuo(duoPossible("ad", l.map((r) => r.cle)) ? "ad" : "m");
        setPacksAchetes(Array.isArray(j.packs) ? j.packs : []);
        // (elle arrive vivante d'emblée : en marchant, sinon le premier plan tourné)
        if (l.length) setPlanVivant((l.find((r) => r.cle === "marche") ?? l[0]).cle);
      })
      .catch(() => undefined);
    const lecteurs = lecteursVivants.current;
    return () => {
      fini = true;
      for (const v of lecteurs.values()) {
        v.pause();
        v.removeAttribute("src");
        v.load();
      }
      lecteurs.clear();
    };
  }, [publication, fig.genre]);
  // 🚶 (lot AB2) le personnage qui marche : celui du tour dans le duo, de face ou de dos
  const persosDuDuo = DUOS.find((d) => d.cle === duo)?.persos ?? ["moi"];
  const persoActuel: Perso = persosDuDuo[tour % persosDuDuo.length];
  useEffect(() => {
    if (!balade) return;
    persoRef.current = persoActuel;
    const cle = planBalade(persoActuel, allure);
    if (vivants.some((r) => r.cle === cle)) setPlanVivant(cle);
  }, [balade, persoActuel, allure, vivants]);
  const vivantsRef = useRef<RushVivant[]>([]);
  /** 📍 (lot L3) le lieu touché : le premier rush du lieu qui va avec, s'il est tourné (`null` : on reprend « Arrive »). */
  const choisirLieu = (l: LieuChoisi | null) => {
    setLieuTouche(l);
    if (!l) {
      if (planVivant && groupeDuPlan(planVivant) === "lieu") setPlanVivant(vivants.find((r) => r.cle === "marche")?.cle ?? vivants[0]?.cle ?? null);
      return;
    }
    const { camera: c, surface } = lieuChoisi(l);
    const depart = rushesPossibles(c, surface).find((r) => vivants.some((x) => x.cle === r.cle));
    if (depart) setPlanVivant(depart.cle);
  };
  /**
   * 👀 (lot L3) « Regarde pour moi » : trois images de la caméra, à une demi-seconde d'écart, partent à l'analyse
   * (`/api/direct/scene-filmee`, une dépense : seulement quand on le touche). Elle choisit le lieu, propose trois répliques.
   */
  const regarderPourMoi = async () => {
    const v = camera.current;
    if (!v || !v.videoWidth) return setRegard({ quoi: "erreur", texte: PHRASES_LIEU.rate });
    setRegard({ quoi: "en-cours" });
    const c = document.createElement("canvas");
    const h = Math.min(720, v.videoHeight);
    Object.assign(c, { width: Math.round((h * v.videoWidth) / v.videoHeight), height: h });
    const images: string[] = [];
    for (let i = 0; i < 3; i++) {
      if (i) await new Promise((r) => window.setTimeout(r, 500));
      c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
      images.push(c.toDataURL("image/jpeg", 0.7));
    }
    try {
      const r = await fetch("/api/direct/scene-filmee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ images }) });
      const j = (await r.json().catch(() => ({}))) as { scene?: SceneFilmee; error?: string };
      if (!j.scene) return setRegard({ quoi: "erreur", texte: j.error || PHRASES_LIEU.rate });
      setRegard({ quoi: "vu", scene: j.scene });
      const l = lieuDeLaScene(j.scene);
      if (l) choisirLieu(l);
      if (j.scene.rush && vivants.some((x) => x.cle === j.scene!.rush)) setPlanVivant(j.scene.rush);
      if (j.scene.repliques[0]) setBulleVivante(j.scene.repliques[0]);
    } catch {
      setRegard({ quoi: "erreur", texte: PHRASES_LIEU.rate });
    }
  };
  useEffect(() => {
    vivantsRef.current = vivants;
  }, [vivants]);
  const [reglee, setReglee] = useState(false);
  /**
   * 😂 (4 décembre 2026, le propriétaire : « mes yeux bougent et ma bouche, mais rien d'autre ; aucune expression, pas de
   * rire quand je ris ») la caméra de derrière ne voit pas son visage : il touche une expression pendant qu'il filme, sa
   * figurine la prend quelques secondes (les morceaux de son visage animé, assise comme debout)
   */
  const exprTouchee = useRef<{ e: ExpressionVisage; jusqua: number } | null>(null);
  const [exprVue, setExprVue] = useState<ExpressionVisage | null>(null);
  /** (« ＋ Créer » : la figurine se règle au doigt, la caméra s'ouvre au plus large) */
  const creerRef = useRef(Boolean(publication));
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const geste = useRef<{ milieu: { x: number; y: number }; ecart: number; de: { x: number; y: number; s: number } } | null>(null);
  const enregistreur = useRef<MediaRecorder | null>(null);
  const morceaux = useRef<Blob[]>([]);
  const visage = useRef<VisageAnime | null>(null);
  const pretPourLesPoints = useRef<((s: Suivi) => Promise<void>) | null>(null);
  // 📷 le vrai décor
  // (« ＋ Créer » ouvre tout de suite la caméra de derrière : on filme devant soi, sa figurine au milieu — décidé le 3/12)
  const [lieu, setLieu] = useState<"piece" | "ici" | "lieu">(publication ? "lieu" : "piece");
  const [posture, setPosture] = useState<"auto" | "assise" | "debout">("auto");
  const [compte, setCompte] = useState(0);
  const [decorImpossible, setDecorImpossible] = useState(false);
  const [decorNet, setDecorNet] = useState(false);
  const [tailleCamera, setTailleCamera] = useState("");
  const lieuRef = useRef(lieu);
  const postureRef = useRef(posture);
  const decorRef = useRef<Decor | null>(null);
  /** sur sa tête habituelle (en pixels) : le milieu des yeux, et la largeur du visage (d'une joue à l'autre) */
  const teteRepere = useRef<{ mx: number; my: number; d: number } | null>(null);
  /** sa figurine debout, sans sa tête, et sur elle : le milieu des yeux et la largeur du visage (en pixels) */
  const deboutPret = useRef<{ img: HTMLCanvasElement; entiere: HTMLImageElement; mx: number; my: number; d: number } | null>(null);
  const postureVue = useRef<"assise" | "debout">("assise");
  const [postureAffichee, setPostureAffichee] = useState<"assise" | "debout">("assise");
  const recevoir = useRef<((l: Lecture | null, ms: number, masque?: Masque | null) => void) | null>(null);
  const [fabrique, setFabrique] = useState<"" | "en-cours" | "rate">("");
  const [fabriqueErreur, setFabriqueErreur] = useState("");
  useEffect(() => {
    planRef.current = plan;
  }, [plan]);
  useEffect(() => {
    lieuRef.current = lieu;
    postureRef.current = posture;
    if (lieu === "ici" && !decorRef.current) decorRef.current = creerDecor(W, H);
    if (lieu !== "ici") decorRef.current?.oublier();
    const s = suivi.current;
    if (s && !s.detourer(lieu === "ici") && lieu === "ici") setDecorImpossible(true);
  }, [lieu, posture, etat]);

  // ─── 🎥 filmer un lieu : la caméra de derrière (une seule caméra à la fois sur l'iPhone — le visage ne se lit plus) ───
  const [camDerriere, setCamDerriere] = useState(true);
  const face = useRef<"user" | "environment">("user");
  useEffect(() => {
    if (etat !== "on") return;
    const voulu = lieu === "lieu" ? "environment" : "user";
    const f = flux.current;
    if (!f || (face.current === voulu && f.getVideoTracks().some((x) => x.readyState === "live"))) return;
    let annule = false;
    void (async () => {
      // (l'ancienne s'arrête d'abord : l'iPhone n'en ouvre pas deux)
      for (const x of f.getVideoTracks()) {
        x.stop();
        f.removeTrack(x);
      }
      const taille = { width: { ideal: 1280 }, height: { ideal: 720 } };
      let nv: MediaStream | null = null;
      let derriere = voulu === "environment";
      try {
        nv = await navigator.mediaDevices.getUserMedia({ video: { facingMode: voulu === "environment" ? { exact: "environment" } : "user", ...taille } });
      } catch {
        derriere = false;
        nv = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", ...taille } }).catch(() => null);
      }
      const piste = nv?.getVideoTracks()[0];
      if (!piste) return;
      if (annule) {
        piste.stop();
        return;
      }
      face.current = voulu;
      setCamDerriere(voulu === "user" || derriere);
      f.addTrack(piste);
      if (creerRef.current && voulu === "environment" && derriere) await elargir(f, taille);
      const v = camera.current;
      if (v) {
        v.srcObject = new MediaStream(f.getVideoTracks());
        await v.play().catch(() => undefined);
      }
    })();
    return () => {
      annule = true;
    };
  }, [lieu, etat]);

  // ─── les images de la figurine (et de sa pièce), chargées d'avance ───
  useEffect(() => {
    const srcs: Record<string, string> = {};
    if (fig.genre === "vivante") {
      srcs.corps = fig.v.corps;
      srcs.tete = fig.v.tete.src;
      if (fig.v.parle) srcs.parle = fig.v.parle;
      for (const [k, s] of Object.entries(fig.v.expressions)) if (s) srcs[`e:${k}`] = s;
      if (fig.fond) srcs.fond = fig.fond.src;
      for (const [k, s] of Object.entries(fig.anime)) if (s) srcs[`a:${k}`] = s;
      if (fig.debout) srcs.debout = fig.debout;
    } else {
      srcs.neutre = fig.neutre;
      srcs.parle = fig.parle;
    }
    let fini = false;
    const preparer = async (points: [number, number][] | null) => {
      const neutre = images.current.tete;
      if (fig.genre !== "vivante" || !neutre) return;
      const tetes: Partial<Record<Couche, HTMLImageElement>> = {};
      if (images.current.parle) tetes.a = images.current.parle;
      if (images.current["e:sourire"]) tetes.sourire = images.current["e:sourire"]!;
      for (const x of PARTIES_VISAGE) {
        const i = images.current[`a:${x.cle}`];
        if (i) tetes[x.cle] = i;
      }
      visage.current = preparerVisage(neutre, tetes, points);
      const vu = visage.current;
      setMesures((m) => ({ ...m, zones: vu.parLesPoints ? "les points de son visage" : "les différences entre ses têtes", couches: vu.couches.length }));
    };
    pretPourLesPoints.current = async (s: Suivi) => {
      const neutre = images.current.tete;
      if (fig.genre !== "vivante" || !neutre) return;
      // (sa tête au milieu d'une image plus grande : la lecture trouve mieux un visage qui ne touche pas les bords)
      const l = neutre.naturalWidth;
      const h = neutre.naturalHeight;
      const S = Math.round(Math.max(l, h) * 1.6);
      const c = document.createElement("canvas");
      c.width = S;
      c.height = S;
      const x = c.getContext("2d");
      if (!x) return;
      x.fillStyle = "#808080";
      x.fillRect(0, 0, S, S);
      const [ox, oy] = [(S - l) / 2, (S - h) / 2];
      x.drawImage(neutre, ox, oy);
      let lu: Lecture | null = null;
      for (let i = 0; i < 3 && !lu; i++) lu = await s.uneImage(c).catch(() => null);
      if (!lu || fini) return;
      const pts = lu.points.map(([px, py]) => [(px * S - ox) / l, (py * S - oy) / h] as [number, number]);
      await preparer(pts);
      // (la largeur du visage, d'une joue à l'autre — 234 et 454 : une grosse tête de figurine a les yeux plus serrés qu'un vrai visage)
      const [g, d, j1, j2] = [pts[33], pts[263], pts[234], pts[454]];
      teteRepere.current = { mx: ((g[0] + d[0]) / 2) * l, my: ((g[1] + d[1]) / 2) * h, d: Math.hypot((j2[0] - j1[0]) * l, (j2[1] - j1[1]) * h) };
      // (🧍 sa figurine debout : on y trouve son visage, et on efface sa tête — sa tête animée se posera à sa place)
      const db = images.current.debout;
      if (!db) return;
      const [dl, dh] = [db.naturalWidth, db.naturalHeight];
      const T = Math.round(Math.max(dl, dh) * 1.2);
      const c2 = document.createElement("canvas");
      c2.width = T;
      c2.height = T;
      const x2 = c2.getContext("2d");
      if (!x2) return;
      x2.fillStyle = "#808080";
      x2.fillRect(0, 0, T, T);
      const [ox2, oy2] = [(T - dl) / 2, (T - dh) / 2];
      x2.drawImage(db, ox2, oy2);
      let lu2: Lecture | null = null;
      for (let i = 0; i < 3 && !lu2; i++) lu2 = await s.uneImage(c2).catch(() => null);
      if (!lu2 || fini) return;
      const P = (i: number): [number, number] => [lu2!.points[i][0] * T - ox2, lu2!.points[i][1] * T - oy2];
      const [g2, d2, front, menton, j1b, j2b] = [P(33), P(263), P(10), P(152), P(234), P(454)];
      const sansTete = document.createElement("canvas");
      sansTete.width = dl;
      sansTete.height = dh;
      const x3 = sansTete.getContext("2d");
      if (!x3) return;
      x3.drawImage(db, 0, 0);
      x3.globalCompositeOperation = "destination-out";
      x3.fillRect(0, 0, dl, menton[1] - (menton[1] - front[1]) * 0.25);
      deboutPret.current = { img: sansTete, entiere: db, mx: (g2[0] + d2[0]) / 2, my: (g2[1] + d2[1]) / 2, d: Math.hypot(j2b[0] - j1b[0], j2b[1] - j1b[1]) };
    };
    void Promise.all(Object.entries(srcs).map(async ([k, s]) => [k, await chargerImage(s)] as const)).then(async (l) => {
      if (fini) return;
      for (const [k, i] of l) images.current[k] = i;
      const db0 = images.current.debout;
      if (db0) images.current.debout = await imageNettoyee(db0);
      if (fini) return;
      // (la pièce, floue pour le plan rapproché : réduite puis agrandie — le flou des toiles n'existe pas partout)
      const f = images.current.fond;
      if (f) {
        const c = document.createElement("canvas");
        c.width = 96;
        c.height = Math.max(1, Math.round((96 * f.naturalHeight) / f.naturalWidth));
        c.getContext("2d")?.drawImage(f, 0, 0, c.width, c.height);
        fondFlou.current = c;
      }
      // (le visage animé : d'abord par les différences entre ses têtes ; par les points de son visage dès que la lecture est prête)
      void preparer(null);
    });
    return () => {
      fini = true;
    };
  }, [fig]);

  // ─── la boucle : lire le visage, lisser, dessiner ───
  useEffect(() => {
    const c = toile.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let r = 0;
    let fini = false;
    const pose: Pose = { ...POSE0 };
    let cible: Pose = { ...POSE0 };
    let neutreTangage: number | null = null;
    let neutreLacet = 0;
    let vu = 0;
    let candidat: ExpressionVisage | null = null;
    let candidatDepuis = 0;
    let courante: ExpressionVisage | null = null;
    let couranteDepuis = 0;
    let bouche = 0;
    let boucheOuverte = false;
    let boucheDepuis = 0;
    let lectures = 0;
    let images_ = 0;
    let msLecture = 0;
    let fenetre = performance.now();
    const t0 = performance.now();

    let formes: Record<string, number> = {};
    // (une tête vide : composée dessus, il ne reste que les morceaux du visage animé)
    const rien = document.createElement("canvas");
    rien.width = 1;
    rien.height = 1;
    let clin = 2;
    let energie = 0;
    // 🟩 sa figurine vivante : quand il a parlé pour la dernière fois, le plan montré, la toile où le vert est ôté
    let derniereVoix = -1e9;
    let planMontre = "";
    const toileVerte = document.createElement("canvas");
    const devantToile = document.createElement("canvas");
    const lecteurVivant = (cle: string): HTMLVideoElement | null => {
      const r = vivantsRef.current.find((x) => x.cle === cle);
      if (!r) return null;
      let v = lecteursVivants.current.get(cle);
      if (!v) {
        v = document.createElement("video");
        v.crossOrigin = "anonymous";
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.preload = "auto";
        v.src = r.video;
        lecteursVivants.current.set(cle, v);
      }
      return v;
    };
    // 📍 (lot L3) un rush du lieu : quand il a commencé, et sa taille lissée (pour le garder à la même taille)
    let debutPlan = 0;
    let lisse: { k: number; cx: number; bas: number } | null = null;
    /** (le plan, détouré, ses pieds en (ax, ay), haut de `hf` pixels ; rend le haut de sa tête, pour la bulle) */
    const dessinerVivant = (cle: string, ax: number, ay: number, hf: number, miroir: boolean): number | null => {
      const r = vivantsRef.current.find((x) => x.cle === cle);
      const v = lecteurVivant(cle);
      if (!r || !v) return null;
      const lecture = rushDuLieu(cle)?.lecture ?? {};
      const debut = r.debut ?? 0;
      const fin = r.fin ?? (Number.isFinite(v.duration) ? v.duration : 0);
      if (cle !== planMontre) {
        // (un nouveau plan : il repart du début — de la fin, s'il se joue à l'envers)
        for (const [k, autre] of lecteursVivants.current) if (k !== cle) autre.pause();
        v.loop = !lecture.puis;
        if (lecture.envers) {
          v.pause();
          if (fin) v.currentTime = fin;
        } else {
          v.currentTime = debut;
          void v.play().catch(() => undefined);
        }
        planMontre = cle;
        debutPlan = performance.now();
        lisse = null;
      }
      if (lecture.envers) {
        // (📍 à l'envers : le téléphone ne sait pas lire une vidéo à rebours ; on la cale, image après image)
        if (fin > debut) {
          const ecoule = (performance.now() - debutPlan) / 1000;
          let t = fin - ecoule;
          if (t <= debut) {
            if (lecture.puis && vivantsRef.current.some((x) => x.cle === lecture.puis)) return passerA(lecture.puis, ax, ay, hf, miroir);
            debutPlan = performance.now();
            t = fin;
          }
          if (Math.abs(v.currentTime - t) > 1 / 40 && !v.seeking) v.currentTime = t;
        }
      } else {
        if (v.paused && !v.ended) void v.play().catch(() => undefined);
        const auBout = (r.fin !== undefined && v.currentTime >= r.fin) || v.ended;
        if (auBout && lecture.puis && vivantsRef.current.some((x) => x.cle === lecture.puis)) return passerA(lecture.puis, ax, ay, hf, miroir);
        if (auBout) {
          v.currentTime = debut;
          void v.play().catch(() => undefined);
        }
      }
      if (!v.videoWidth || !v.videoHeight) return null;
      let Hr = hf / FIG_DANS_LE_RUSH.haut;
      const tw = Math.min(v.videoWidth, 300);
      const th = Math.round((tw * v.videoHeight) / v.videoWidth);
      if (toileVerte.width !== tw || toileVerte.height !== th) Object.assign(toileVerte, { width: tw, height: th });
      const tc = toileVerte.getContext("2d", { willReadFrequently: true });
      if (!tc) return null;
      tc.clearRect(0, 0, tw, th);
      tc.drawImage(v, 0, 0, tw, th);
      const im = tc.getImageData(0, 0, tw, th);
      detourer(im.data);
      tc.putImageData(im, 0, 0);
      // (où sont ses pieds et son milieu, dans l'image du rush : par défaut, comme les douze)
      let piedsRel: number = FIG_DANS_LE_RUSH.pieds;
      let teteRel: number = FIG_DANS_LE_RUSH.pieds - FIG_DANS_LE_RUSH.haut;
      let cxRel = 0.5;
      if (lecture.normaliser) {
        // (📍 elle avance ou recule dans le rush : on la garde à la même taille, pieds au même endroit)
        const b = boiteVisible(im.data, tw, th);
        if (b) {
          const k = (FIG_DANS_LE_RUSH.haut * th) / Math.max(8, b.bas - b.haut);
          const cx = (b.g + b.d) / 2 / tw;
          lisse = lisse ? { k: lisse.k * 0.7 + k * 0.3, cx: lisse.cx * 0.7 + cx * 0.3, bas: lisse.bas * 0.7 + (b.bas / th) * 0.3 } : { k, cx, bas: b.bas / th };
        }
        if (lisse) {
          Hr *= lisse.k;
          piedsRel = lisse.bas;
          teteRel = lisse.bas - FIG_DANS_LE_RUSH.haut / lisse.k;
          cxRel = lisse.cx;
        }
      }
      const Wr = (Hr * v.videoWidth) / v.videoHeight;
      const haut = ay - Hr * piedsRel;
      ctx.save();
      ctx.translate(ax, 0);
      if (miroir) ctx.scale(-1, 1);
      // (son ombre sur le sol filmé)
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.beginPath();
      ctx.ellipse(0, ay - hf * 0.01, hf * 0.16, hf * 0.025, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(toileVerte, -Wr * cxRel, haut, Wr, Hr);
      ctx.restore();
      return haut + Hr * teteRel;
    };
    /** (📍 un rush joué une fois laisse la place au suivant : elle s'assoit, puis reste assise) */
    const passerA = (cle: string, ax: number, ay: number, hf: number, miroir: boolean): number | null => {
      planVivantRef.current = cle;
      setPlanVivant(cle);
      return dessinerVivant(cle, ax, ay, hf, miroir);
    };
    /** 💬 (lot AB3) une image sur vert (bouche ouverte), détourée et posée comme un rush ; rend le haut de sa tête */
    const imageVerte = document.createElement("canvas");
    const dessinerImageVerte = (im: HTMLImageElement, ax: number, ay: number, hf: number, miroir: boolean): number | null => {
      const tw = 300;
      const th = Math.round((tw * im.naturalHeight) / im.naturalWidth);
      if (imageVerte.width !== tw || imageVerte.height !== th) Object.assign(imageVerte, { width: tw, height: th });
      const tc = imageVerte.getContext("2d", { willReadFrequently: true });
      if (!tc) return null;
      tc.clearRect(0, 0, tw, th);
      tc.drawImage(im, 0, 0, tw, th);
      const donnees = tc.getImageData(0, 0, tw, th);
      detourer(donnees.data);
      tc.putImageData(donnees, 0, 0);
      const Hr = hf / FIG_DANS_LE_RUSH.haut;
      const Wr = (Hr * im.naturalWidth) / im.naturalHeight;
      const haut = ay - Hr * FIG_DANS_LE_RUSH.pieds;
      ctx.save();
      ctx.translate(ax, 0);
      if (miroir) ctx.scale(-1, 1);
      ctx.drawImage(imageVerte, -Wr / 2, haut, Wr, Hr);
      ctx.restore();
      return haut + Hr * (FIG_DANS_LE_RUSH.pieds - FIG_DANS_LE_RUSH.haut);
    };
    /**
     * 🚶 (lot AB2) ce que le téléphone dessine autour d'elle pendant la balade : une lumière chaude pour l'ange ; l'image
     * plus sombre sur les bords et des étincelles pour le démon ; et, quand l'autre débarque, un « pouf » de fumée.
     */
    const effetsBalade = (perso: Perso, ax: number, tete: number, hf: number, maintenant: number) => {
      const milieuY = tete + hf * 0.45;
      ctx.save();
      if (perso === "ange") {
        const g = ctx.createRadialGradient(ax, milieuY, hf * 0.05, ax, milieuY, hf * 0.75);
        g.addColorStop(0, "rgba(255,206,120,.42)");
        g.addColorStop(1, "rgba(255,206,120,0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = "soft-light";
        ctx.fillStyle = "rgba(255,190,110,.22)";
        ctx.fillRect(0, 0, W, H);
      } else if (perso === "demon") {
        const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
        g.addColorStop(0, "rgba(60,0,8,0)");
        g.addColorStop(1, "rgba(90,0,12,.55)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.7 + maintenant / 900;
          const x = ax + Math.cos(a) * hf * (0.22 + 0.05 * Math.sin(maintenant / 300 + i));
          const y = milieuY + Math.sin(a * 1.3) * hf * 0.4;
          const k = 0.5 + 0.5 * Math.sin(maintenant / 160 + i * 2);
          ctx.globalAlpha = 0.25 + 0.75 * k;
          ctx.fillStyle = i % 2 ? "#ffb020" : "#ff4a2a";
          ctx.shadowColor = "#ff2a10";
          ctx.shadowBlur = hf * 0.03;
          ctx.beginPath();
          ctx.arc(x, y, hf * (0.006 + 0.006 * k), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      const p = (maintenant - poufRef.current) / POUF_MS;
      if (p >= 0 && p < 1) {
        ctx.save();
        const nuages: [number, number, number, string][] = [
          [0, 0, 0.16, "#f2eee8"],
          [-0.15, 0.06, 0.11, "#dcd6cf"],
          [0.15, -0.04, 0.11, "#e9e4dd"],
          [0.02, -0.14, 0.09, "#ffffff"],
          [0.05, 0.15, 0.09, "#cfc8c0"],
        ];
        for (const [dx, dy, rr, c] of nuages) {
          ctx.globalAlpha = 0.95 * (1 - p);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(ax + dx * hf * (1 + p), milieuY + dy * hf * (1 + p), rr * hf * (0.3 + 1.3 * p), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };
    let pointsVus: [number, number][] | null = null;
    const place = { x: W / 2, y: H * 0.35, d: 0, fh: 0 };

    /** 📷 sa figurine à sa place, dans le vrai décor : ses yeux sur les siens, sa tête un peu plus grande que la sienne */
    const dessinerIci = (cadre: Cadre, tete: CanvasImageSource | null | undefined, roulis: number) => {
      if (fig.genre !== "vivante" || !pointsVus) return;
      const p = pointsVus;
      const E = (i: number) => cadre.versEcran(p[i][0], p[i][1]);
      const [g, d, front, menton, j1, j2] = [E(33), E(263), E(10), E(152), E(234), E(454)];
      const voulu = { x: (g[0] + d[0]) / 2, y: (g[1] + d[1]) / 2, d: Math.hypot(j2[0] - j1[0], j2[1] - j1[1]), fh: Math.hypot(menton[0] - front[0], menton[1] - front[1]) };
      const k = place.d ? 0.5 : 1;
      place.x = vers(place.x, voulu.x, k);
      place.y = vers(place.y, voulu.y, k);
      place.d = vers(place.d, voulu.d, k * 0.6);
      place.fh = vers(place.fh, voulu.fh, k * 0.6);
      // (assise ou debout : toute la silhouette se voit, et elle est petite par rapport à sa tête — assise ; grande — debout)
      let posture: "assise" | "debout" = postureRef.current === "auto" ? postureVue.current : postureRef.current;
      const sil = cadre.silhouette;
      if (postureRef.current === "auto" && sil && sil.bas < H * 0.95 && place.fh > 0) {
        const hauteur = (sil.bas - sil.haut) / place.fh;
        posture = hauteur > 7.2 ? "debout" : hauteur < 6.4 ? "assise" : postureVue.current;
      } else if (postureRef.current === "auto" && sil && sil.bas >= H * 0.95) posture = deboutPret.current ? "debout" : "assise";
      if (posture !== postureVue.current) {
        postureVue.current = posture;
        setPostureAffichee(posture);
      }
      poser(tete, roulis, posture, planRef.current === "large" ? "large" : "visage");
    };

    /**
     * sa figurine posée : « visage » — ses yeux sur ceux de la personne (`place`), sa tête un peu plus grande que la sienne ;
     * « large » — en entier, posée en bas de l'image ; « milieu » — de plus près, coupée en bas, sa tête au tiers du haut.
     */
    /** 🎭 (lot R8) où est sa figurine (dans le repère où on la dessine), et ses yeux à l'écran (pour le zoom ciné) */
    const noterRepere = (rp: Repere) => {
      repereRef.current = rp;
      try {
        const pt = ctx.getTransform().transformPoint(new DOMPoint(rp.cx, rp.ey));
        yeuxEcran.current = { x: pt.x, y: pt.y };
      } catch {
        yeuxEcran.current = { x: rp.cx, y: rp.ey };
      }
    };
    const poser = (tete: CanvasImageSource | null | undefined, roulis: number, posture: "assise" | "debout", mode: "visage" | "large" | "milieu") => {
      if (fig.genre !== "vivante") return;
      const rep = teteRepere.current;
      const db = deboutPret.current;
      // (son visage un peu plus large que celui de la personne : il la recouvre)
      const GRANDE = 1.15;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.35)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      // (🔭 plan large : sa figurine en entier, posée en bas de l'image à l'endroit de la personne — le décor autour se voit ;
      // de près : ses yeux sur ceux de la personne, sa tête un peu plus grande que la sienne)
      const large = mode !== "visage";
      const xLarge = Math.max(W * 0.25, Math.min(W * 0.75, place.x));
      if (posture === "debout" && db && rep) {
        // (debout, elle garde SA tête — la tête assise a la main au menton : trois bras, et un cou qui ne raccorde pas ;
        // seuls les morceaux du visage animé — yeux, bouche, sourcils — viennent s'y poser, à la place de ses yeux)
        const e = mode === "milieu" ? (H * 1.3) / db.img.height : large ? (H * 0.78) / db.img.height : (place.d * GRANDE) / db.d;
        const [yx, yy] = mode === "milieu" ? [xLarge, H * 0.3] : large ? [xLarge, H * 0.97 - (db.img.height - db.my) * e] : [place.x, place.y];
        noterRepere({ cx: yx, ey: yy, fw: db.d * e, haut: yy - db.my * e, bas: yy + (db.img.height - db.my) * e });
        // (elle se balance un peu, toute entière, autour de ses pieds)
        const pieds = yy + (db.img.height - db.my) * e;
        ctx.translate(yx, pieds);
        ctx.rotate(roulis * 0.12);
        ctx.translate(-yx, -pieds);
        ctx.drawImage(db.entiere, yx - db.mx * e, yy - db.my * e, db.img.width * e, db.img.height * e);
        ctx.shadowColor = "transparent";
        const vis = visage.current;
        if (vis) {
          const s = (e * db.d) / rep.d;
          ctx.translate(yx, yy);
          ctx.scale(s, s);
          ctx.drawImage(vis.composer(rien, poids, true, 0), -rep.mx, -rep.my);
        }
      } else {
        const v = fig.v;
        const [bx, by, bw, bh] = v.tete.boite;
        const neutre = images.current.tete;
        const l = neutre?.naturalWidth || 1;
        const h = neutre?.naturalHeight || 1;
        // (la taille de son cadre : l'écart de ses yeux à elle, un peu plus grand que celui de la personne)
        const Wf = mode === "milieu" ? H * 0.95 * v.ratio : large ? H * 0.62 * v.ratio : rep ? (place.d * GRANDE * l) / (rep.d * bw) : (place.fh * 1.8) / (bh / v.ratio);
        const Hf = Wf / v.ratio;
        const yeux: [number, number] = rep ? [bx + (rep.mx / l) * bw, by + (rep.my / h) * bh] : [bx + bw / 2, by + bh * 0.5];
        const ox = large ? xLarge - Wf / 2 : place.x - yeux[0] * Wf;
        const oy = mode === "milieu" ? H * 1.02 - Hf : large ? H * 0.97 - Hf : place.y - yeux[1] * Hf;
        noterRepere({ cx: ox + yeux[0] * Wf, ey: oy + yeux[1] * Hf, fw: Wf * 0.33, haut: oy, bas: oy + Hf });
        const corps = images.current.corps;
        if (corps) ctx.drawImage(corps, ox, oy, Wf, Hf);
        ctx.shadowColor = "transparent";
        const px = ox + v.tete.pivot[0] * Wf;
        const py = oy + v.tete.pivot[1] * Hf;
        ctx.translate(px, py);
        ctx.rotate(roulis * 0.6);
        ctx.translate(-px, -py);
        if (tete) ctx.drawImage(tete, ox + bx * Wf, oy + by * Hf, bw * Wf, bh * Hf);
      }
      ctx.restore();
    };
    const poids: Poids = {};
    recevoir.current = (l, ms, masque) => {
      const maintenant = performance.now();
      if (masque && lieuRef.current === "ici") decorRef.current?.majMasque(masque);
      if (l) pointsVus = l.points;
      msLecture += ms;
      lectures++;
      if (!l) return;
      vu = maintenant;
      // (le visage « droit » : appris dans les premières images, puis suivi très lentement)
      if (neutreTangage === null) {
        neutreTangage = l.tangage;
        neutreLacet = l.lacet;
      } else {
        neutreTangage = vers(neutreTangage, l.tangage, 0.004);
        neutreLacet = vers(neutreLacet, l.lacet, 0.004);
      }
      cible = { roulis: l.roulis, lacet: l.lacet - neutreLacet, tangage: l.tangage - neutreTangage, x: l.x, y: l.y, taille: l.taille };
      formes = l.formes;
      bouche = l.formes.jawOpen ?? 0;
      const e = expressionDuVisage(l.formes);
      if (e !== candidat) {
        candidat = e;
        candidatDepuis = maintenant;
      }
      if (candidat !== courante && maintenant - candidatDepuis > 150 && maintenant - couranteDepuis > 400) {
        courante = candidat;
        couranteDepuis = maintenant;
        setExpression(courante);
      }
    };

    const niveauMicro = () => {
      const a = audio.current;
      // (🪧 en mode pancarte, pas de voix : sa bouche reste fermée)
      if (!a || modeRef.current === "pancarte") return { rms: 0, clair: 0.5 };
      a.an.getFloatTimeDomainData(a.buf);
      let s = 0;
      for (const x of a.buf) s += x * x;
      // (clair ou sombre : l'énergie des aigus (2 à 5 kHz, « i ») contre celle des graves (250 Hz à 1 kHz, « o »))
      a.an.getByteFrequencyData(a.freq);
      const hz = a.ctx.sampleRate / a.an.fftSize;
      let [grave, aigu] = [0, 0];
      for (let i = Math.floor(250 / hz); i < Math.ceil(1000 / hz); i++) grave += a.freq[i] ?? 0;
      for (let i = Math.floor(2000 / hz); i < Math.ceil(5000 / hz); i++) aigu += a.freq[i] ?? 0;
      return { rms: Math.sqrt(s / a.buf.length), clair: aigu + grave > 0 ? Math.max(0, Math.min(1, (aigu / (aigu + grave) - 0.15) / 0.35)) : 0.5 };
    };

    const dessiner = (maintenant: number) => {
      const t = (maintenant - t0) / 1000;
      // (🎥 un lieu filmé avec la caméra de derrière : pas de visage à lire — sa tête bouge un peu toute seule, ses yeux
      // clignent tout seuls, sa bouche suit la voix)
      const filme = lieuRef.current === "lieu";
      if (filme && t > clin + 0.16) clin = t + 2.2 + Math.random() * 3.2;
      const cligne = filme && t > clin ? 1 : 0;
      // (plus de visage depuis une seconde : la tête revient droite, doucement)
      const perdu = !filme && maintenant - vu > 1000;
      const c2 = filme
        ? { ...POSE0, roulis: Math.sin(t * 0.7) * 0.06, lacet: Math.sin(t * 0.43) * 0.18, tangage: Math.sin(t * 0.9 + 1) * 0.06 }
        : perdu
          ? { ...POSE0 }
          : cible;
      const k = 0.45;
      pose.roulis = vers(pose.roulis, c2.roulis, k);
      pose.lacet = vers(pose.lacet, c2.lacet, k);
      pose.tangage = vers(pose.tangage, c2.tangage, k);
      pose.x = vers(pose.x, c2.x, 0.25);
      pose.y = vers(pose.y, c2.y, 0.25);
      pose.taille = vers(pose.taille, c2.taille, 0.1);
      // (la bouche : ouverte par la caméra, ou par la voix — tenue 90 ms au moins, pour ne pas clignoter)
      const micro = niveauMicro();
      const voix = micro.rms;
      const ouvrir = !perdu && ((!filme && bouche > 0.14) || voix > 0.045);
      // (les morceaux du visage : leurs poids voulus, rejoints en douceur entre deux lectures — les yeux plus vite)
      // (😂 l'expression touchée, tant qu'elle dure)
      const ex = exprTouchee.current && maintenant < exprTouchee.current.jusqua ? exprTouchee.current.e : null;
      const formesFilmees = { eyeBlinkLeft: cligne, eyeBlinkRight: cligne, ...(ex ? FORMES_EXPRESSION[ex] : {}) };
      const voulus = perdu ? {} : poidsDuVisage(filme ? formesFilmees : formes, Math.max(0, Math.min(1, (voix - 0.012) / 0.09)), micro.clair);
      // (🕺 son corps bouge avec sa voix : plus il parle fort, plus il se balance — et il sautille quand il rit)
      energie = vers(energie, Math.max(0, Math.min(1, (voix - 0.01) / 0.08)), voix > energie ? 0.3 : 0.06);
      for (const k of Object.keys({ ...voulus, ...poids }) as Couche[]) {
        const rapide = k === "yeux" || k === "clin-g" || k === "clin-d";
        poids[k] = vers(poids[k] ?? 0, voulus[k] ?? 0, rapide ? 0.7 : 0.4);
      }
      if (ouvrir !== boucheOuverte && maintenant - boucheDepuis > 90) {
        boucheOuverte = ouvrir;
        boucheDepuis = maintenant;
      }
      const e = perdu || filme ? null : courante;

      ctx.save();
      ctx.fillStyle = "#14121a";
      ctx.fillRect(0, 0, W, H);
      // (🎭 le zoom ciné, la secousse du BOUM : toute l'image)
      if (creerRef.current && filme) avantTout(ctx, gagsRef.current, maintenant, yeuxEcran.current);
      const pres = planRef.current === "pres";
      // (miroir : la figurine fait comme dans une glace)
      const roulis = -borne(pose.roulis, 0.26);
      const lacet = -borne(pose.lacet, 0.7);
      const tangage = borne(pose.tangage, 0.45);
      const dx = -(pose.x - 0.5);
      const dy = pose.y - 0.5;
      const souffle = Math.sin(t * 2.1) * 0.006;

      if (fig.genre === "vivante") {
        const v = fig.v;
        const [bx, by, bw, bh] = v.tete.boite;
        const Hf = pres ? (0.5 * W) / Math.max(0.05, bw * v.ratio) : 0.8 * H;
        const Wf = Hf * v.ratio;
        // (📷 le vrai décor : l'image de la caméra sans la personne, et sa figurine à sa place)
        const cam = camera.current;
        const cadre = lieuRef.current === "ici" && decorRef.current && cam ? decorRef.current.dessiner(ctx, cam) : null;
        if (filme && cam && cam.videoWidth) {
          // (l'image de la caméra de derrière, telle quelle — pas en miroir —, et sa figurine au milieu)
          const ec = Math.max(W / cam.videoWidth, H / cam.videoHeight);
          if (creerRef.current && cam.videoWidth > cam.videoHeight * 1.05) {
            // (🔭 une image couchée : rognée pour remplir l'écran, on n'en verrait qu'une tranche — elle est montrée en
            // entier, sur toute la largeur, et le haut et le bas prennent la même image, floue)
            ctx.save();
            ctx.filter = "blur(22px) brightness(.7)";
            ctx.drawImage(cam, (W - cam.videoWidth * ec) / 2, (H - cam.videoHeight * ec) / 2, cam.videoWidth * ec, cam.videoHeight * ec);
            ctx.restore();
            const el = W / cam.videoWidth;
            ctx.drawImage(cam, 0, (H - cam.videoHeight * el) / 2, W, cam.videoHeight * el);
          } else ctx.drawImage(cam, (W - cam.videoWidth * ec) / 2, (H - cam.videoHeight * ec) / 2, cam.videoWidth * ec, cam.videoHeight * ec);
          const vis = visage.current;
          const habituelle = images.current.tete;
          const tete = vis && habituelle ? vis.composer(habituelle, poids, true, lacet) : (boucheOuverte ? images.current.parle : null) ?? habituelle;
          place.x = W / 2;
          const posture = postureRef.current === "auto" ? (deboutPret.current ? "debout" : "assise") : postureRef.current;
          if (posture !== postureVue.current) {
            postureVue.current = posture;
            setPostureAffichee(posture);
          }
          const choisi = creerRef.current ? planVivantRef.current : null;
          if (choisi) {
            // (🟩 sa figurine vivante : le plan touché ; pendant qu'il parle, un plan « qui parle », puis le plan choisi)
            if (voix > 0.045) derniereVoix = maintenant;
            const parle = maintenant - derniereVoix < 600 && modeRef.current !== "pancarte";
            // (📍 un rush du lieu : elle parle sur place — assise, vue d'en haut — ou continue de marcher)
            const duLieu = rushDuLieu(choisi);
            const parleLieu = duLieu ? PARLE_DU_LIEU[duLieu.surface] : null;
            const parleur = duLieu
              ? parleLieu && vivantsRef.current.some((x) => x.cle === parleLieu)
                ? parleLieu
                : null
              : (PLANS_QUI_PARLENT as readonly string[]).includes(choisi)
                ? choisi
                : PLANS_QUI_PARLENT.find((k) => vivantsRef.current.some((x) => x.cle === k));
            // (🚶 en balade, il continue de marcher : pas de plan « qui parle »)
            let cle = parle && parleur && !baladeRef.current ? parleur : choisi;
            // (💬 lot AB3 : il débarque bouche grande ouverte — son image, ou pour sa figurine le plan « qui parle »)
            const arrive = baladeRef.current && maintenant - arriveeRef.current < BOUCHE_MS;
            const imageBouche = arrive ? bouchesRef.current[persoRef.current] : undefined;
            if (arrive && persoRef.current === "moi" && vivantsRef.current.some((x) => x.cle === "debout")) cle = "debout";
            // (assise, elle le reste : après avoir parlé, elle ne se rassoit pas)
            if (cle !== choisi && duLieu?.lecture.puis === cle) {
              planVivantRef.current = cle;
              setPlanVivant(cle);
            }
            const r = reglage.current;
            const hf = H * 0.78 * r.s;
            const tete =
              imageBouche && imageBouche.complete && imageBouche.naturalWidth
                ? dessinerImageVerte(imageBouche, W / 2 + r.x, H * 0.97 + r.y, hf, miroirVivant.current)
                : dessinerVivant(cle, W / 2 + r.x, H * 0.97 + r.y, hf, miroirVivant.current);
            // (💬 lot AB3 : le moment où il débarque, noté pendant la prise avec la place de sa bouche)
            const aFaire = momentAFaire.current;
            if (baladeRef.current && aFaire && tete !== null) {
              momentsRef.current.push({ t: aFaire.t, perso: aFaire.perso, x: W / 2 + r.x, tete, bouche: tete + hf * 0.2 });
              momentAFaire.current = null;
            }
            if (baladeRef.current) effetsBalade(persoRef.current, W / 2 + r.x, tete ?? H * 0.97 + r.y - hf, hf, maintenant);
            // (✋ lot L4 : ce qu'il a peint repasse devant elle — la caméra, là seulement)
            const m = masqueDevant.current;
            if (m && (aDuDevant.current || peindreDevantRef.current)) {
              if (aDuDevant.current) {
                if (devantToile.width !== W) Object.assign(devantToile, { width: W, height: H });
                const dc = devantToile.getContext("2d");
                if (dc) {
                  dc.globalCompositeOperation = "source-over";
                  dc.clearRect(0, 0, W, H);
                  const el = cam.videoWidth > cam.videoHeight * 1.05 ? W / cam.videoWidth : ec;
                  dc.drawImage(cam, (W - cam.videoWidth * el) / 2, (H - cam.videoHeight * el) / 2, cam.videoWidth * el, cam.videoHeight * el);
                  dc.globalCompositeOperation = "destination-in";
                  dc.drawImage(m, 0, 0);
                  dc.globalCompositeOperation = "source-over";
                  ctx.drawImage(devantToile, 0, 0);
                }
              }
              if (peindreDevantRef.current) {
                ctx.save();
                ctx.globalAlpha = 0.4;
                ctx.drawImage(m, 0, 0);
                ctx.restore();
              }
            }
            yeuxEcran.current = tete === null ? null : { x: W / 2 + r.x, y: tete + hf * 0.12 };
            repereRef.current = null;
            const dit = bulleVivanteRef.current;
            if (dit && tete !== null) {
              // (💬 sa bulle, au-dessus de sa tête, toujours dans l'image)
              ctx.save();
              ctx.font = `800 ${Math.round(W * 0.045)}px system-ui, sans-serif`;
              const lw = Math.min(W * 0.8, ctx.measureText(dit).width + W * 0.06);
              const bx = Math.max(W * 0.04, Math.min(W * 0.96 - lw, W / 2 + r.x - lw / 2));
              const bh = W * 0.1;
              const by = Math.max(H * 0.08, tete - bh - H * 0.02);
              ctx.fillStyle = "#fff";
              ctx.shadowColor = "rgba(0,0,0,.35)";
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.roundRect?.(bx, by, lw, bh, bh / 2);
              ctx.fill();
              ctx.shadowBlur = 0;
              ctx.fillStyle = "#1a1208";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(dit, bx + lw / 2, by + bh / 2, lw - W * 0.04);
              ctx.restore();
            }
          } else if (creerRef.current) {
            // (🤏 « ＋ Créer » : en entier, à la taille et à la place qu'il a choisies)
            const r = reglage.current;
            const [ax, ay] = [W / 2, H * 0.97];
            const exNow = exprTouchee.current && maintenant < exprTouchee.current.jusqua ? exprTouchee.current.e : null;
            const rit = exNow === "rire";
            const balance = Math.sin(t * 1.3) * (0.012 + 0.05 * energie) + (rit ? Math.sin(t * 17) * 0.02 : 0);
            const saut = (Math.abs(Math.sin(t * 5.5)) * energie * 16 + (rit ? Math.abs(Math.sin(t * 11)) * 14 : 0)) * r.s;
            const glisse = Math.sin(t * 0.8) * (3 + 10 * energie) * r.s;
            const souffleCorps = 1 + Math.sin(t * 2.1) * 0.008 + (exNow === "surprise" ? 0.03 : 0);
            // (🎭 ce que les gestes font à son corps : danser, sauter, fondre…, en largeurs de visage)
            const g = corpsDesGags(gagsRef.current, maintenant);
            const fw = (repereRef.current?.fw ?? 80) * r.s;
            ctx.save();
            ctx.translate(ax + r.x + glisse + g.dx * fw, ay + r.y - saut + g.dy * fw);
            ctx.rotate(balance + g.rot);
            ctx.scale(r.s * souffleCorps * g.sx, r.s * souffleCorps * g.sy);
            ctx.translate(-ax, -ay);
            // (✨ l'aura d'un geste, derrière elle, comme dans les salons)
            if (repereRef.current) auraDesGags(ctx, gagsRef.current, maintenant, repereRef.current);
            poser(tete, roulis, posture, "large");
            // (🎭 les gags posés sur elle : dans son repère, ils bougent avec elle ; 💭 sa bulle de pensée, elle, se dessine
            // dans le repère de l'écran — ses yeux et son visage y sont reportés — pour ne jamais sortir de l'image)
            const rp = repereRef.current;
            let rpEcran: Repere | null = null;
            if (rp) {
              surLaFigurine(ctx, gagsRef.current, maintenant, rp);
              if (pancarteRef.current) {
                const m = ctx.getTransform();
                const k = Math.hypot(m.a, m.b);
                const yeux = m.transformPoint({ x: rp.cx, y: rp.ey });
                rpEcran = { cx: yeux.x, ey: yeux.y, fw: rp.fw * k, haut: m.transformPoint({ x: rp.cx, y: rp.haut }).y, bas: m.transformPoint({ x: rp.cx, y: rp.bas }).y };
              }
            }
            ctx.restore();
            if (rpEcran) {
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              penseeSurLaFigurine(ctx, pancarteRef.current, rpEcran, maintenant, W, H);
              ctx.restore();
            }
          } else poser(tete, roulis, posture, pres ? "milieu" : "large");
        } else if (cadre) {
          const vis = visage.current;
          const entiere = e && e !== "sourire" ? images.current[`e:${e}`] : null;
          const habituelle = images.current.tete;
          const tete = vis && habituelle ? vis.composer(entiere ?? habituelle, poids, !entiere, lacet) : (entiere ?? habituelle);
          dessinerIci(cadre, tete, roulis);
        } else {
        // (la pièce derrière : centrée sur sa place ; floue de près, nette de loin — elle bouge un peu, à l'inverse)
        const fond = images.current.fond;
        const flou = fondFlou.current;
        if (fond) {
          const src = pres && flou ? flou : fond;
          const sw = src.width;
          const sh = src.height;
          const echelle = Math.max(H / sh, W / sw) * (pres ? 1.35 : 1.05);
          const dw = sw * echelle;
          const dh = sh * echelle;
          const cx = (fig.fond?.x ?? 0.5) * dw;
          let ox = W / 2 - cx - dx * W * 0.04;
          ox = Math.min(0, Math.max(W - dw, ox));
          ctx.drawImage(src, ox, (H - dh) / 2 - dy * H * 0.02, dw, dh);
          ctx.fillStyle = "rgba(10,8,14,.18)";
          ctx.fillRect(0, 0, W, H);
        } else {
          const g = ctx.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H * 0.45, H * 0.8);
          g.addColorStop(0, "#3a2f45");
          g.addColorStop(1, "#14121a");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        }
        // (où se pose le cadre de la figurine : de près, sa tête au tiers du haut ; de loin, entière, posée en bas)
        let ox: number;
        let oy: number;
        if (pres) {
          ox = W / 2 - (bx + bw / 2) * Wf;
          oy = H * 0.36 - (by + bh / 2) * Hf;
        } else {
          ox = W / 2 - Wf / 2;
          oy = H * 0.97 - Hf;
        }
        ox += dx * W * (pres ? 0.22 : 0.12);
        oy += dy * H * (pres ? 0.05 : 0.02);
        // (le corps suit : il se penche un peu avec la tête, autour du bas du cadre ; il respire)
        const baseX = ox + Wf / 2;
        const baseY = oy + Hf;
        ctx.translate(baseX, baseY);
        ctx.rotate(roulis * 0.3 + lacet * 0.02);
        ctx.scale(1 + lacet * 0.015, 1 + souffle);
        ctx.translate(-baseX, -baseY);
        ctx.shadowColor = "rgba(0,0,0,.45)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
        const corps = images.current.corps;
        if (corps) ctx.drawImage(corps, ox, oy, Wf, Hf);
        ctx.shadowColor = "transparent";
        // (la tête : autour de son pivot — elle penche, se tourne (glisse et s'amincit un peu), hoche (descend, s'écrase un peu))
        const px = ox + v.tete.pivot[0] * Wf;
        const py = oy + v.tete.pivot[1] * Hf;
        // (une expression forte — le rire, la surprise, le bof, la grimace — prend toute la tête ; sinon, sa tête habituelle et
        // les morceaux du visage animé par-dessus ; le sourire, lui, est un morceau)
        const vis = visage.current;
        const entiere = e && e !== "sourire" ? images.current[`e:${e}`] : null;
        const habituelle = images.current.tete;
        let tete: CanvasImageSource | null | undefined;
        if (vis && habituelle) tete = vis.composer(entiere ?? habituelle, poids, !entiere, lacet);
        else {
          const imgE = e ? images.current[`e:${e}`] : null;
          const ouverte = boucheOuverte && e !== "rire" && e !== "surprise" && images.current.parle;
          tete = (ouverte ? images.current.parle : null) ?? imgE ?? habituelle;
        }
        ctx.translate(px, py);
        // (petits mouvements seulement — le corps penche déjà avec elle : au-delà, la tête sortait du corps)
        ctx.rotate(roulis * 0.5);
        ctx.translate(borne(lacet, 0.6) * bw * Wf * 0.04, borne(tangage, 0.5) * bh * Hf * 0.03);
        ctx.scale(1 - Math.abs(borne(lacet, 0.6)) * 0.07, 1 - Math.max(0, tangage) * 0.05 + Math.max(0, -tangage) * 0.02);
        ctx.translate(-px, -py);
        if (tete) ctx.drawImage(tete, ox + bx * Wf, oy + by * Hf, bw * Wf, bh * Hf);
        }
      } else {
        // (la figurine de démonstration : une seule image, qui bouge en entier ; sa bouche s'ouvre)
        const img = (boucheOuverte ? images.current.parle : null) ?? images.current.neutre;
        if (img) {
          // (derrière : le coin de l’image étiré, sa couleur de fond jusqu’aux bords)
          ctx.globalAlpha = 0.9;
          ctx.drawImage(img, 0, 0, 8, 8, 0, 0, W, H);
          ctx.globalAlpha = 1;
          const dw = W * (pres ? 1.25 : 1);
          const dh = (dw * img.naturalHeight) / img.naturalWidth;
          const ox = W / 2 - dw / 2 + dx * W * 0.18 + lacet * W * 0.05;
          const oy = pres ? H * 0.05 : H * 0.97 - dh;
          ctx.translate(W / 2, H);
          ctx.rotate(roulis * 0.35);
          ctx.scale(1, 1 + souffle);
          ctx.translate(-W / 2, -H);
          ctx.drawImage(img, ox, oy + tangage * H * 0.03, dw, dh);
        }
      }
      ctx.restore();
      // (🎭 confettis, éclair, vieux film : par-dessus tout l'écran)
      if (creerRef.current && filme) surTout(ctx, gagsRef.current, maintenant, W, H);
    };

    const tour = () => {
      if (fini) return;
      r = requestAnimationFrame(tour);
      const maintenant = performance.now();
      if (suivi.current && camera.current && lieuRef.current !== "lieu") suivi.current.envoyer(camera.current);
      dessiner(maintenant);
      images_++;
      if (maintenant - fenetre >= 1000) {
        const sec = (maintenant - fenetre) / 1000;
        const s = suivi.current;
        // (les valeurs prises maintenant : la mise à jour de l'écran passe plus tard, après la remise à zéro)
        const lu = lectures;
        const ecran = images_ / sec;
        const lecture = lu ? msLecture / lu : 0;
        const estVu = maintenant - vu < 1000;
        const telecharge = s ? poidsDuSuivi() : 0;
        setDecorNet(Boolean(decorRef.current?.aFondVide()));
        const cam = camera.current;
        if (cam?.videoWidth) setTailleCamera(`${cam.videoWidth}×${cam.videoHeight}`);
        setMesures((m) => ({ ...m, suivi: s ? lu / sec : 0, ecran, lecture, vu: estVu, ...(s ? { moteur: s.moteur, chargement: s.chargement, poids: telecharge || m.poids, aPart: s.aPart, pourquoi: s.pourquoi ?? "" } : {}) }));
        lectures = 0;
        images_ = 0;
        msLecture = 0;
        fenetre = maintenant;
      }
    };
    tour();
    return () => {
      fini = true;
      cancelAnimationFrame(r);
    };
  }, [fig]);

  // ─── allumer : la caméra de devant et le micro (une seule demande), puis la lecture du visage ───
  const allumer = useCallback(async (seul = false) => {
    setEtat("charge");
    // (le son : créé pendant le toucher, sinon l'iPhone le laisse muet)
    let ctxAudio: AudioContext | null = null;
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      ctxAudio = Ctx ? new Ctx() : null;
    } catch {
      ctxAudio = null;
    }
    try {
      // (pas plus grand : en 1920×1080, l'iPhone ne lisait plus que 4 visages par seconde)
      const taille = { width: { ideal: 1280 }, height: { ideal: 720 } };
      const son = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      // 🎥 en « Filmer un lieu » (« ＋ Créer »), la caméra de derrière d'emblée ; sinon (ou si elle ne s'ouvre pas), celle de devant
      let f: MediaStream | null = null;
      if (lieuRef.current === "lieu") {
        f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: "environment" }, ...taille }, audio: son }).catch(() => null);
        if (f) {
          face.current = "environment";
          // (🔭 le plan le plus large que le téléphone permet)
          if (creerRef.current) await elargir(f, taille);
        }
      }
      f ??= await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", ...taille }, audio: son });
      flux.current = f;
      const v = camera.current;
      if (v) {
        v.srcObject = new MediaStream(f.getVideoTracks());
        await v.play().catch(() => undefined);
      }
      if (ctxAudio && f.getAudioTracks().length) {
        await ctxAudio.resume().catch(() => undefined);
        const src = ctxAudio.createMediaStreamSource(new MediaStream(f.getAudioTracks()));
        const an = ctxAudio.createAnalyser();
        an.fftSize = 1024;
        src.connect(an);
        // (🔊 lot R8 : ce qu'on enregistre — sa voix, coupée en mode pancarte, et les bruitages des gags, qu'on entend aussi)
        if (creerRef.current && typeof ctxAudio.createMediaStreamDestination === "function") {
          const dest = ctxAudio.createMediaStreamDestination();
          const voix = ctxAudio.createGain();
          voix.gain.value = modeRef.current === "pancarte" ? 0 : 1;
          src.connect(voix).connect(dest);
          const sons = ctxAudio.createGain();
          sons.gain.value = 1;
          sons.connect(dest);
          sons.connect(ctxAudio.destination);
          sortieSon.current = dest;
          voixGain.current = voix;
          sonsGags.current = sons;
        }
        audio.current = { ctx: ctxAudio, an, buf: new Float32Array(an.fftSize), freq: new Uint8Array(an.frequencyBinCount) };
      }
    } catch {
      // (allumée toute seule et refusée : le bouton revient, son toucher redemandera)
      setEtat(seul ? "pret" : "refus");
      void ctxAudio?.close().catch(() => undefined);
      return;
    }
    // (allumée sans toucher, le son peut rester muet sur iPhone : le premier toucher, n'importe où, le réveille)
    if (ctxAudio && ctxAudio.state !== "running") {
      const c = ctxAudio;
      const reveiller = () => {
        void c.resume().catch(() => undefined);
        if (c.state === "running") ["pointerdown", "touchend", "click"].forEach((t) => window.removeEventListener(t, reveiller, true));
      };
      ["pointerdown", "touchend", "click"].forEach((t) => window.addEventListener(t, reveiller, true));
    }
    // (en « Filmer un lieu » d'emblée — « ＋ Créer » —, on ne lit pas le visage, c'est la voix qui fait parler la figurine :
    // la caméra est prête tout de suite ; le suivi se charge derrière, seulement pour trouver la bouche de sa figurine)
    if (lieuRef.current === "lieu") {
      setEtat("on");
      void ouvrirSuivi((l, ms, m) => recevoir.current?.(l, ms, m))
        .then((s) => {
          suivi.current = s;
          void pretPourLesPoints.current?.(s);
        })
        .catch(() => undefined);
      return;
    }
    try {
      const s = await ouvrirSuivi((l, ms, m) => recevoir.current?.(l, ms, m));
      suivi.current = s;
      setEtat("on");
      void pretPourLesPoints.current?.(s);
    } catch {
      setEtat("rate");
    }
  }, []);

  // 🎬 (10 décembre 2026, le propriétaire : « je veux directement être dans le feu de l'action et pouvoir faire ma vidéo au
  // lieu d'avoir des écrans d'information ») « ＋ Créer » et tout ce qui y mène : la caméra et le micro s'allument tout
  // seuls en arrivant, sans l'écran « 🎬 Ma vidéo ». Le bouton ne revient que si le téléphone refuse.
  const allumeeSeule = useRef(false);
  useEffect(() => {
    if (!publication || allumeeSeule.current) return;
    const t = window.setTimeout(() => {
      allumeeSeule.current = true;
      void allumer(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [publication, allumer]);

  useEffect(
    () => () => {
      suivi.current?.fermer();
      flux.current?.getTracks().forEach((x) => x.stop());
      void audio.current?.ctx.close().catch(() => undefined);
    },
    [],
  );

  // ─── l'enregistrement : la toile et la voix, jamais la caméra ───
  const arreter = useCallback(() => {
    const m = enregistreur.current;
    if (m && m.state !== "inactive") m.stop();
  }, []);
  const enregistrer = useCallback(() => {
    setErreurFilm("");
    const c = toile.current as (HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }) | null;
    const type = typeVideo();
    if (!c?.captureStream || !type) {
      setErreurFilm("Ce téléphone ne sait pas enregistrer la toile (il faudrait iOS 15 ou plus récent).");
      return;
    }
    const piste = c.captureStream(30);
    // (🔊 lot R8 : le son mêlé — sa voix et les bruitages des gags ; sinon, son micro tel quel)
    const melange = sortieSon.current?.stream.getAudioTracks() ?? [];
    const sons = melange.length ? melange : (flux.current?.getAudioTracks() ?? []);
    const tout = new MediaStream([...piste.getVideoTracks(), ...sons]);
    pancartesFilmees.current = pancarteRef.current ? [pancarteRef.current] : [];
    gagsFilmes.current = [];
    let m: MediaRecorder;
    try {
      m = new MediaRecorder(tout, { mimeType: type, videoBitsPerSecond: publication ? VIDEOS_FIGURINES.debit : 4_000_000 });
    } catch {
      setErreurFilm("L’enregistrement n’a pas démarré sur ce téléphone.");
      return;
    }
    morceaux.current = [];
    const debut = performance.now();
    // (💬 lot AB3 : le premier débarque bouche ouverte dès le début ; chaque arrivée devient un moment)
    if (publication?.balade) {
      momentsRef.current = [];
      debutEnregRef.current = debut;
      arriveeRef.current = debut;
      momentAFaire.current = { t: 0, perso: persoRef.current };
    }
    m.ondataavailable = (ev) => ev.data.size && morceaux.current.push(ev.data);
    m.onstop = () => {
      piste.getTracks().forEach((x) => x.stop());
      const blob = new Blob(morceaux.current, { type: type.split(";")[0] });
      setEnreg(null);
      setFilm({ url: URL.createObjectURL(blob), blob, duree: (performance.now() - debut) / 1000, type: type.split(";")[0] });
      if (publication?.balade) {
        debutEnregRef.current = null;
        momentAFaire.current = null;
        const l = momentsRef.current.slice(0, BULLES.moments);
        const vus: Partial<Record<Perso, number>> = {};
        setMoments(l);
        setMots(l.map((x) => repliquesProposees(x.perso, (vus[x.perso] = (vus[x.perso] ?? -1) + 1))[0]));
        setEtapeBulles(l.length ? "choix" : "faites");
        setBullesRatees(false);
      }
    };
    enregistreur.current = m;
    m.start(500);
    setEnreg({ debut, t: 0 });
  }, [publication]);
  useEffect(() => {
    if (!enreg) return;
    const i = window.setInterval(() => {
      const t = (performance.now() - enreg.debut) / 1000;
      if (t >= dureeMax) arreter();
      setEnreg((x) => (x ? { ...x, t } : x));
    }, 250);
    return () => window.clearInterval(i);
  }, [enreg?.debut, arreter]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── fabriquer son visage animé (une fois : huit têtes du moteur, une à deux minutes) ───
  const manquent = fig.genre === "vivante" ? PARTIES_VISAGE.filter((x) => !fig.anime[x.cle]).length + (fig.debout ? 0 : 1) : 0;
  const fabriquer = async () => {
    setFabrique("en-cours");
    setFabriqueErreur("");
    try {
      const r = await fetch("/api/direct/visage-anime", { method: "POST" });
      const j = (await r.json().catch(() => ({}))) as { error?: string; erreur?: string };
      if (!r.ok || j.error) {
        setFabrique("rate");
        setFabriqueErreur(j.error ?? "Ça n’a pas marché.");
        return;
      }
      // (même s'il en manque une : on recharge avec celles qui sont faites — un nouvel appui fera la suite)
      window.location.reload();
    } catch {
      setFabrique("rate");
      setFabriqueErreur("Pas de réseau : réessaie dans un instant.");
    }
  };

  // (📸 le fond vide : trois secondes pour sortir du cadre, le téléphone posé ; puis l'image devient le décor gardé)
  const fondVide = () => {
    setCompte(3);
    let n = 3;
    const i = window.setInterval(() => {
      n -= 1;
      setCompte(n);
      if (n <= 0) {
        window.clearInterval(i);
        decorRef.current?.garderFondVide();
      }
    }, 1000);
  };

  // ─── 🎭 (lot R8) toucher un gag : il joue tout de suite (dessiné, et son bruitage s'il en a un) ───
  const toucherUnGag = (cle: string) => {
    const gag = gagDe(cle);
    if (!gag) return;
    const maintenant = performance.now();
    gagsRef.current = toucherGag(gagsRef.current, cle, maintenant);
    if (enregistreur.current?.state === "recording") gagsFilmes.current = [...gagsFilmes.current, cle].slice(-60);
    setDernierGag(cle);
    // (😂 un geste : sa vraie tête, celle des salons, le temps du geste — jamais un emoji sur son visage)
    const g2 = gesteEnTete(cle);
    if (g2) {
      const fin = maintenant + gag.ms;
      exprTouchee.current = { e: g2.tete, jusqua: fin };
      setExprVue(g2.tete);
      window.setTimeout(() => setExprVue((v) => (v === g2.tete && exprTouchee.current?.jusqua === fin ? null : v)), gag.ms);
    }
    const ac = audio.current?.ctx;
    const sortie = sonsGags.current ?? (ac ? ac.destination : null);
    if (ac && sortie) {
      void ac.resume().catch(() => undefined);
      jouerSon(ac, sortie, cle);
    }
  };
  // ─── 🪧 (lot R8) la pancarte : écrite, relue (comme la salle), puis tenue ; on peut en changer en filmant ───
  const validerPancarte = () => {
    const x = pancarteVideo(saisie ?? "");
    if ("refus" in x) return setRefusPancarte(`Pas possible : ${x.refus}.`);
    setRefusPancarte("");
    setPancarte(x.texte);
    pancarteRef.current = x.texte;
    if (enregistreur.current?.state === "recording" && !pancartesFilmees.current.includes(x.texte)) pancartesFilmees.current = [...pancartesFilmees.current, x.texte].slice(-PANCARTES_PAR_VIDEO);
    setSaisie(null);
  };
  const choisirMode = (m: ModeCreer) => {
    setMode(m);
    if (m === "pancarte" && !pancarte) setSaisie("");
    if (m === "parler") setSaisie(null);
  };

  const garder = async () => {
    if (!film) return;
    const nom = `ma-figurine.${film.type.includes("mp4") ? "mp4" : "webm"}`;
    const fichier = new File([film.blob], nom, { type: film.type });
    const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
    if (nav.canShare?.({ files: [fichier] })) {
      await nav.share({ files: [fichier] }).catch(() => undefined);
      return;
    }
    const a = document.createElement("a");
    a.href = film.url;
    a.download = nom;
    a.click();
  };
  const recommencer = () => {
    if (film) URL.revokeObjectURL(film.url);
    setMoments([]);
    setEtapeBulles("choix");
    setFilm(null);
    setPub({ quoi: "" });
  };

  // ─── 🎭 publier (le fil des figurines) : ses trois images tirées, déposée tout droit au seau, puis contrôlée et rangée ───
  const publier = async (versBande: string | null = publication?.bande ?? null): Promise<boolean> => {
    if (!film || !publication) return false;
    setPub({ quoi: "prepare" });
    const fichier = new File([film.blob], `ma-figurine.${film.type.includes("mp4") ? "mp4" : "webm"}`, { type: film.type });
    const lue = await videoPourEnvoi(fichier, { duree: VIDEOS_FIGURINES.dureeMax, max: VIDEOS_FIGURINES.max });
    if ("erreur" in lue) return (setPub({ quoi: "erreur", texte: lue.erreur }), false);
    URL.revokeObjectURL(lue.apercu);
    // (la durée écrite dans la vidéo : l'iPhone y met souvent 0 s ; alors celle que le studio a mesurée en filmant)
    const duree = Number.isFinite(lue.duree) && lue.duree >= VIDEOS_FIGURINES.dureeMin ? lue.duree : Math.min(film.duree, VIDEOS_FIGURINES.dureeMax);
    if (duree < VIDEOS_FIGURINES.dureeMin) return (setPub({ quoi: "erreur", texte: PHRASES_VIDEOS_FIGURINES.courte }), false);
    const d = await demanderFil<{ seau?: string; chemin?: string; jeton?: string; id?: string }>({ action: "depot", type: lue.type });
    if (!d.jeton || !d.seau || !d.chemin || !d.id) return (setPub({ quoi: "erreur", texte: d.error || PHRASES_VIDEOS_FIGURINES.partie }), false);
    const partie = await deposerAvecProgres(d.seau, d.chemin, d.jeton, lue.blob, (part) => setPub({ quoi: "envoi", part }));
    if (!partie) return (setPub({ quoi: "erreur", texte: PHRASES_VIDEOS_FIGURINES.partie }), false);
    setPub({ quoi: "controle" });
    const r = await demanderFil<{ ok?: boolean }>({ action: "publier", id: d.id, type: lue.type, duree, images: lue.images, sujet: null, reponse: publication.reponse?.id ?? null, ...(versBande ? { bande: versBande } : {}), ...(publication.scene ? { scene: publication.scene.scene } : {}), ...(pancartesFilmees.current.length ? { pancartes: pancartesFilmees.current } : {}), ...(gagsFilmes.current.length ? { gags: [...new Set(gagsFilmes.current)] } : {}) });
    if (!r.ok) return (setPub({ quoi: "erreur", texte: r.error || PHRASES_VIDEOS_FIGURINES.partie }), false);
    setPub({ quoi: "fait" });
    return true;
  };

  // ─── 💌 à ses proches : déposée une fois, contrôlée une fois, posée dans chaque conversation ───
  const envoyerAuxProches = async (): Promise<boolean> => {
    if (!film || !choisis.length) return false;
    setPub({ quoi: "prepare" });
    const fichier = new File([film.blob], `ma-figurine.${film.type.includes("mp4") ? "mp4" : "webm"}`, { type: film.type });
    const lue = await videoPourEnvoi(fichier, { duree: VIDEO.duree, max: VIDEO.max });
    if ("erreur" in lue) return (setPub({ quoi: "erreur", texte: lue.erreur }), false);
    URL.revokeObjectURL(lue.apercu);
    // (l'iPhone écrit souvent 0 s dans sa vidéo : alors la durée mesurée en filmant)
    const duree = Number.isFinite(lue.duree) && lue.duree > 0 ? lue.duree : Math.min(film.duree, VIDEO.duree);
    const d = await demanderProches<{ seau?: string; chemin?: string; jeton?: string; id?: string }>({ action: "video-proches-depot", cles: choisis, type: lue.type });
    if (!d.jeton || !d.seau || !d.chemin || !d.id) return (setPub({ quoi: "erreur", texte: d.error || PHRASES_VIDEOS_FIGURINES.partie }), false);
    if (!(await deposerAvecProgres(d.seau, d.chemin, d.jeton, lue.blob, (part) => setPub({ quoi: "envoi", part })))) return (setPub({ quoi: "erreur", texte: PHRASES_VIDEOS_FIGURINES.partie }), false);
    setPub({ quoi: "controle" });
    const r = await demanderProches<{ parties?: string[]; ratees?: string[] }>({ action: "video-proches", cles: choisis, id: d.id, type: lue.type, duree, images: lue.images });
    if (!r.parties?.length) return (setPub({ quoi: "erreur", texte: r.error || PHRASES_VIDEOS_FIGURINES.partie }), false);
    setChoisis(r.parties);
    setProchesRates(r.ratees ?? []);
    setPub({ quoi: "fait" });
    return true;
  };

  // ＋ (lot R7) envoyer là où il a choisi : ↗ ailleurs d'abord (le partage du téléphone veut le toucher lui-même), puis
  // 🎭 Figurines, puis 🔥 sa bande (déposée à part : elle ne va que dans le salon de la bande)
  const envoyer = async () => {
    if (!film || !dest.length) return;
    const parties: DestinationCreer[] = [];
    if (dest.includes("ailleurs")) {
      const fichier = new File([film.blob], `ma-figurine.${film.type.includes("mp4") ? "mp4" : "webm"}`, { type: film.type });
      let ok = false;
      if (navigator.canShare?.({ files: [fichier] })) ok = await navigator.share({ files: [fichier], text: PCR.partage }).then(() => true).catch(() => false);
      else {
        const a = document.createElement("a");
        a.href = film.url;
        a.download = fichier.name;
        a.click();
        ok = true;
      }
      if (ok) parties.push("ailleurs");
    }
    if (dest.includes("figurines")) {
      if (!(await publier(null))) return setPartieVers(parties);
      parties.push("figurines");
    }
    if (dest.includes("bande") && maBande) {
      if (!(await publier(maBande))) return setPartieVers(parties);
      parties.push("bande");
    }
    if (dest.includes("proche") && choisis.length) {
      if (!(await envoyerAuxProches())) return setPartieVers(parties);
      parties.push("proche");
    }
    setPartieVers(parties);
    if (parties.length) setPub({ quoi: "fait" });
  };

  const texteMesures = () =>
    [
      `Suivi du visage : ${mesures.suivi.toFixed(0)} images/s`,
      `Écran : ${mesures.ecran.toFixed(0)} images/s`,
      `Une lecture : ${mesures.lecture.toFixed(1)} ms`,
      `Chargement du suivi : ${(mesures.chargement / 1000).toFixed(1)} s`,
      `Moteur : ${mesures.moteur === "GPU" ? "carte graphique" : mesures.moteur === "CPU" ? "processeur" : "—"}`,
      `Téléchargé pour le suivi : ${mesures.poids ? `${(mesures.poids / 1e6).toFixed(1)} Mo` : "inconnu (déjà en cache ?)"}`,
      `Enregistrement : ${typeVideo() || "impossible"}`,
      `Mini-moi : ${fig.genre === "vivante" ? "le tien" : "celui de démonstration"}`,
      `Lecture : ${mesures.aPart ? "à part (l’écran ne l’attend pas)" : `sur l’écran${mesures.pourquoi ? ` (à part impossible : ${mesures.pourquoi})` : ""}`}`,
      ...(fig.genre === "vivante" ? [`Visage animé : ${mesures.couches} morceaux, placés d’après ${mesures.zones || "—"}`] : []),
      `Caméra : ${tailleCamera || "—"}`,
      `Téléphone : ${navigator.userAgent}`,
    ].join("\n");
  const copier = async () => {
    await navigator.clipboard?.writeText(texteMesures()).catch(() => undefined);
    setCopie(true);
    window.setTimeout(() => setCopie(false), 1500);
  };

  /** 🤏 un doigt : la figurine suit ; deux doigts : elle grandit ou rapetisse (et suit le milieu des deux) */
  /** ✋ (lot L4) un coup de pinceau sur le masque de ce qui passe devant elle */
  const peindre = (p: { x: number; y: number }) => {
    let m = masqueDevant.current;
    if (!m) {
      m = document.createElement("canvas");
      Object.assign(m, { width: W, height: H });
      masqueDevant.current = m;
    }
    const c = m.getContext("2d");
    if (!c) return;
    c.strokeStyle = c.fillStyle = "#FF2E9A";
    c.lineCap = "round";
    c.lineWidth = W * 0.08;
    const de = dernierCoup.current ?? p;
    c.beginPath();
    c.moveTo(de.x, de.y);
    c.lineTo(p.x, p.y);
    c.stroke();
    dernierCoup.current = p;
    aDuDevant.current = true;
    setDevantPeint(true);
  };
  const effacerDevant = () => {
    const m = masqueDevant.current;
    m?.getContext("2d")?.clearRect(0, 0, m.width, m.height);
    aDuDevant.current = false;
    setDevantPeint(false);
  };
  const toucherFigurine = (() => {
    const doigts = touches.current;
    const versImage = (e: React.PointerEvent) => {
      const r = e.currentTarget.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / Math.max(1, r.width), y: ((e.clientY - r.top) * H) / Math.max(1, r.height) };
    };
    const depart = () => {
      const l = [...doigts.values()];
      const milieu = l.length > 1 ? { x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2 } : l[0];
      const ecart = l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0;
      geste.current = milieu ? { milieu, ecart, de: { ...reglage.current } } : null;
    };
    return {
      bas(e: React.PointerEvent<HTMLCanvasElement>) {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        toucheRef.current = { t: performance.now(), x: e.clientX, y: e.clientY };
        if (peindreDevantRef.current) {
          dernierCoup.current = null;
          peindre(versImage(e));
          return;
        }
        doigts.set(e.pointerId, versImage(e));
        depart();
        setReglee(true);
      },
      bouge(e: React.PointerEvent<HTMLCanvasElement>) {
        if (peindreDevantRef.current) {
          if (e.buttons || e.pointerType === "touch") peindre(versImage(e));
          return;
        }
        if (!doigts.has(e.pointerId) || !geste.current) return;
        doigts.set(e.pointerId, versImage(e));
        const l = [...doigts.values()];
        const g = geste.current;
        const milieu = l.length > 1 ? { x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2 } : l[0];
        const s = l.length > 1 && g.ecart > 8 ? Math.max(REGLAGE_TAILLE_MIN, Math.min(REGLAGE_TAILLE_MAX, (g.de.s * Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)) / g.ecart)) : g.de.s;
        // (elle ne sort jamais tout à fait de l'image)
        const x = Math.max(-W * 0.48, Math.min(W * 0.48, g.de.x + milieu.x - g.milieu.x));
        const y = Math.max(-H * 0.8, Math.min(H * 0.35, g.de.y + milieu.y - g.milieu.y));
        reglage.current = { x, y, s };
      },
      haut(e: React.PointerEvent<HTMLCanvasElement>) {
        if (!doigts.delete(e.pointerId)) return;
        depart();
        // (🚶 lot AB2 : un toucher, pas un glisser — l'un disparaît dans un « pouf », l'autre débarque)
        const t = toucheRef.current;
        toucheRef.current = null;
        if (balade && t && persosDuDuo.length > 1 && !doigts.size && performance.now() - t.t < TOUCHER.ms && Math.hypot(e.clientX - t.x, e.clientY - t.y) < TOUCHER.px) {
          poufRef.current = performance.now();
          arriveeRef.current = performance.now();
          // (💬 lot AB3 : pendant la prise, ce moment aura sa bulle)
          if (debutEnregRef.current !== null) momentAFaire.current = { t: (performance.now() - debutEnregRef.current) / 1000, perso: persosDuDuo[(tour + 1) % persosDuDuo.length] };
          setTour((n) => n + 1);
        }
      },
    };
  })();

  const EMOJI: Record<ExpressionVisage, string> = { sourire: "🙂", rire: "😂", surprise: "😮", bof: "😑", grimace: "😜" };

  return (
    <main className="ev">
      <div className="ev-scene">
        <canvas
          ref={toile}
          width={W}
          height={H}
          className={publication && lieu === "lieu" && etat === "on" && !film ? "ev-toile ev-toile-reglable" : "ev-toile"}
          onPointerDown={(e) => publication && lieu === "lieu" && etat === "on" && !film && toucherFigurine.bas(e)}
          onPointerMove={(e) => toucherFigurine.bouge(e)}
          onPointerUp={(e) => toucherFigurine.haut(e)}
          onPointerCancel={(e) => toucherFigurine.haut(e)}
        />
        {/* 🟩 sa figurine vivante : ses plans, un toucher en plein tournage ; ⇆ la retourne ; sa bulle */}
        {/* 🚶 (lot AB2) la balade : le duo, de face ou de dos, et qui marche en ce moment */}
        {balade && lieu === "lieu" && etat === "on" && !film && (
          <div className="ev-balade" data-balade>
            <span className="ev-balade-qui" data-balade-perso={persoActuel}>
              {PHRASES_BALADE.badge[persoActuel]}
            </span>
            <div className="ev-balade-duos" role="group" aria-label={PHRASES_BALADE.qui}>
              {DUOS.map((d) => {
                const possible = duoPossible(d.cle, vivants.map((r) => r.cle));
                return (
                  <button
                    key={d.cle}
                    type="button"
                    aria-label={d.aria}
                    aria-pressed={duo === d.cle}
                    disabled={!possible}
                    onClick={() => {
                      setDuo(d.cle);
                      setTour(0);
                    }}
                    data-balade-duo={d.cle}
                  >
                    {d.nom}
                  </button>
                );
              })}
            </div>
            <div className="ev-balade-duos" role="group" aria-label="Comment il marche">
              {(["marche", "dos"] as const).map((a) => (
                <button key={a} type="button" aria-pressed={allure === a} onClick={() => setAllure(a)} data-balade-allure={a}>
                  {PHRASES_BALADE.allure[a]}
                </button>
              ))}
            </div>
            <p className="ev-balade-aide">{!duoPossible("ad", vivants.map((r) => r.cle)) && vivants.length > 0 ? PHRASES_BALADE.bientot : persosDuDuo.length > 1 ? PHRASES_BALADE.toucher : PHRASES_BALADE.seul}</p>
          </div>
        )}
        {publication && !balade && lieu === "lieu" && etat === "on" && !film && vivants.length > 0 && (
          <div className="ev-vivants" data-plans-vivants>
            <div className="ev-vivants-haut">
              {planVivant && (
                <>
                  <input value={bulleVivante} maxLength={60} onChange={(e) => setBulleVivante(e.target.value)} placeholder="💬 Ce que dit ton Mini-moi" aria-label="Ce que dit ton Mini-moi" data-bulle-vivante />
                  <button type="button" aria-label="Retourner ton Mini-moi" onClick={() => (miroirVivant.current = !miroirVivant.current)} data-miroir-vivant>
                    ⇆
                  </button>
                  <button
                    type="button"
                    className={peindreDevant ? "ev-devant on" : "ev-devant"}
                    aria-label={PHRASES_LIEU.devant}
                    aria-pressed={peindreDevant}
                    disabled={lieuTouche === "marche"}
                    onClick={() => {
                      dernierCoup.current = null;
                      setPeindreDevant((x) => !x);
                    }}
                    data-devant
                  >
                    ✋
                  </button>
                </>
              )}
            </div>
            {/* 📍 (lot L3) où elle se pose : d'un toucher (gratuit), ou « 👀 Regarde pour moi » (l'analyse, sur demande) */}
            {vivants.some((r) => groupeDuPlan(r.cle) === "lieu") && (
              <div className="ev-lieux" role="group" aria-label={PHRASES_LIEU.lieu} data-lieux>
                {LIEUX_CHOISIS.map((l) => (
                  <button key={l.cle} type="button" aria-pressed={lieuTouche === l.cle} onClick={() => choisirLieu(lieuTouche === l.cle ? null : l.cle)} data-lieu={l.cle}>
                    {l.e} {l.nom}
                  </button>
                ))}
                <button type="button" className="ev-regarde" disabled={regard.quoi === "en-cours" || Boolean(enreg)} onClick={() => void regarderPourMoi()} data-regarde>
                  {regard.quoi === "en-cours" ? PHRASES_LIEU.enCours : PHRASES_LIEU.regarde}
                </button>
              </div>
            )}
            {regard.quoi === "vu" && (
              <div className="ev-vu" data-elle-voit>
                <b>{PHRASES_LIEU.elleVoit(regard.scene.elleVoit)}</b>
                {regard.scene.repliques.map((x) => (
                  <button key={x} type="button" onClick={() => setBulleVivante(x)}>
                    « {x} »
                  </button>
                ))}
                {regard.scene.alertes.map((a) => (
                  <small key={a}>{PHRASES_LIEU.alerte[a]}</small>
                ))}
              </div>
            )}
            {regard.quoi === "erreur" && <p className="ev-vu">{regard.texte}</p>}
            {peindreDevant && (
              <div className="ev-vu" data-devant-aide>
                <b>{PHRASES_LIEU.devantAide}</b>
                <div className="ev-devant-actions">
                  {devantPeint && (
                    <button type="button" onClick={effacerDevant} data-devant-effacer>
                      {PHRASES_LIEU.devantEffacer}
                    </button>
                  )}
                  <button type="button" onClick={() => setPeindreDevant(false)} data-devant-fini>
                    {PHRASES_LIEU.devantFini}
                  </button>
                </div>
              </div>
            )}
            <div className="ev-vivants-plans" role="group" aria-label="Les plans de ton Mini-moi vivant">
              {GROUPES_PLANS.map((g) => {
                const plans = PLANS_VIVANTS.filter((p) => groupeDuPlan(p.cle) === g.cle && vivants.some((r) => r.cle === p.cle));
                const fermes = g.cle === "packs" ? PACKS.filter((p) => !p.adultes && !p.sansApercu && !packsAchetes.includes(p.cle)) : [];
                if (!plans.length && !fermes.length) return null;
                const possibles = lieuTouche ? rushesPossibles(lieuChoisi(lieuTouche).camera, lieuChoisi(lieuTouche).surface).map((r) => r.cle) : [];
                return [
                  <span key={`g-${g.cle}`} className="ev-groupe" data-groupe={g.cle}>
                    {g.nom}
                  </span>,
                  ...plans.map((p) => {
                    const grise = g.cle === "lieu" && !possibles.includes(p.cle);
                    return (
                      <button key={p.cle} type="button" aria-pressed={planVivant === p.cle} disabled={grise} title={grise ? PHRASES_LIEU.grise : undefined} onClick={() => setPlanVivant(p.cle)} data-plan-vivant={p.cle}>
                        <i aria-hidden="true">{p.e}</i>
                        {p.nom}
                      </button>
                    );
                  }),
                  ...fermes.map((p) => (
                    <a key={`f-${p.cle}`} className="ev-ferme" href="/collection/boutique" data-pack-ferme={p.cle}>
                      <i aria-hidden="true">🔒</i>
                      {p.nom}
                    </a>
                  )),
                ];
              })}
              <button type="button" aria-pressed={planVivant === null} onClick={() => setPlanVivant(null)} data-plan-vivant="classique">
                <i aria-hidden="true">🧍</i>
                Mini-moi
              </button>
            </div>
          </div>
        )}
        {publication && lieu === "lieu" && etat === "on" && !film && fig.genre === "vivante" && !planVivant && (
          <div className={`ev-expressions${gagsOuverts ? " haut" : ""}`} role="group" aria-label="Les expressions de ton Mini-moi" data-expressions-creer>
            {EXPRESSIONS_TOUCHEES.map((x) => (
              <button
                key={x.e}
                type="button"
                aria-label={x.nom}
                aria-pressed={exprVue === x.e}
                data-expression={x.e}
                onClick={() => {
                  const fin = performance.now() + x.ms;
                  exprTouchee.current = { e: x.e, jusqua: fin };
                  setExprVue(x.e);
                  window.setTimeout(() => setExprVue((v) => (v === x.e && exprTouchee.current?.jusqua === fin ? null : v)), x.ms);
                }}
              >
                {x.emoji}
              </button>
            ))}
            {/* 🎭 (lot R8) un seul bouton de plus : le tiroir des gags */}
            <button type="button" className="ev-gags-bouton" aria-label={PHRASES_R8.gags} aria-expanded={gagsOuverts} data-gags-ouvrir onClick={() => setGagsOuverts((o) => !o)}>
              🎭<small>{PHRASES_R8.gags}</small>
            </button>
          </div>
        )}
        {publication && lieu === "lieu" && etat === "on" && !film && fig.genre === "vivante" && !planVivant && gagsOuverts && (
          <div className="ev-gags" role="group" aria-label={PHRASES_R8.gags} data-gags>
            <div className="ev-gags-haut">
              {RAYONS_GAGS.map((r) => (
                <button key={r.cle} type="button" className={rayon === r.cle ? "pris" : undefined} aria-pressed={rayon === r.cle} data-rayon={r.cle} onClick={() => setRayon(r.cle)}>
                  {r.nom}
                </button>
              ))}
              <button type="button" className="ev-gags-fermer" aria-label="Fermer les gags" onClick={() => setGagsOuverts(false)}>
                ✕
              </button>
            </div>
            <div className="ev-gags-grille">
              {gagsDuRayon(rayon).map((x) => (
                <button key={x.cle} type="button" className={dernierGag === x.cle ? "pris" : undefined} data-gag={x.cle} onClick={() => toucherUnGag(x.cle)}>
                  <i aria-hidden="true">{x.e}</i>
                  {x.nom}
                </button>
              ))}
            </div>
          </div>
        )}
        {publication && lieu === "lieu" && etat === "on" && !film && mode === "pancarte" && saisie === null && (
          <button type="button" className="ev-petit ev-pancarte-changer" data-pancarte-changer onClick={() => setSaisie(pancarte)}>
            {PHRASES_R8.changer}
          </button>
        )}
        {publication && lieu === "lieu" && etat === "on" && !film && mode === "pancarte" && !enreg && saisie === null && <p className="ev-sans-voix">{PHRASES_R8.sansVoix}</p>}
        {publication && lieu === "lieu" && etat === "on" && !film && saisie !== null && (
          <form
            className="ev-pancarte"
            data-pancarte-video
            onSubmit={(e) => {
              e.preventDefault();
              validerPancarte();
            }}
          >
            <b>{PHRASES_R8.ecris}</b>
            <input type="text" value={saisie} maxLength={PANCARTE_VIDEO.signes} placeholder={PHRASES_R8.placePancarte} aria-label={PHRASES_R8.ecris} onChange={(e) => setSaisie(e.target.value)} autoFocus data-pancarte-saisie />
            {refusPancarte && <small className="ev-fort">{refusPancarte}</small>}
            <span className="ev-ligne">
              <button type="button" className="ev-petit" onClick={() => (setSaisie(null), setRefusPancarte(""), !pancarte && setMode("parler"))}>
                Annuler
              </button>
              <button type="submit" className="ev-gros" disabled={!saisie.trim()} data-pancarte-ok>
                {PHRASES_R8.ok}
              </button>
            </span>
          </form>
        )}
        {publication && lieu === "lieu" && etat === "on" && !film && !enreg && !reglee && (
          <p className="ev-conseil-reglage" data-conseil-reglage>
            🤏 Pince ton Mini-moi pour l’agrandir ou le rapetisser, glisse-le pour le placer
          </p>
        )}
        <video ref={camera} muted playsInline className={voirCamera && etat === "on" ? "ev-cam ev-cam-vue" : "ev-cam"} aria-hidden="true" />

        {etat === "on" && publication && enreg && (
          <div className="ev-haut">
            <span className="ev-pastille ev-rec">● {Math.floor(enreg.t)} s / {dureeMax}</span>
          </div>
        )}
        {etat === "on" && !publication && (
          <div className="ev-haut">
            {lieu === "lieu" ? (
              <span className="ev-pastille">🎙 ta voix fait parler</span>
            ) : (
              <span className={mesures.vu ? "ev-pastille" : "ev-pastille ev-perdu"}>{mesures.vu ? `👀 ${mesures.suivi.toFixed(0)} i/s` : "Je ne te vois plus"}</span>
            )}
            {expression && <span className="ev-pastille">{EMOJI[expression]}</span>}
            {enreg && <span className="ev-pastille ev-rec">● {Math.floor(enreg.t)} s / {dureeMax}</span>}
          </div>
        )}

        {etat !== "on" && publication && (
          // (🎬 10 décembre 2026 : plus d'écran d'information — la caméra s'allume ; le bouton seulement si elle n'a pas pu)
          <div className="ev-accueil ev-accueil-court" data-accueil-court>
            {etat === "charge" && <p className="ev-fort">📷 La caméra s’allume…</p>}
            {etat === "pret" && (
              <button type="button" className="ev-gros" onClick={() => void allumer()} data-allumer>
                📷 Filmer
              </button>
            )}
            {etat === "refus" && <p className="ev-fort">La caméra ou le micro est refusé. Autorise-les dans Réglages › Safari, puis recharge la page.</p>}
            {etat === "rate" && <p className="ev-fort">La caméra n’a pas pu démarrer sur ce téléphone.</p>}
          </div>
        )}
        {etat !== "on" && !publication && (
          <div className="ev-accueil">
            <h1>{publication ? "🎬 Ma vidéo" : "🎥 Mon Mini-moi à l’écran"}</h1>
            <p>Tu parles à la caméra comme pour une story. Ton Mini-moi fait tes mouvements de tête, ta bouche et tes expressions, avec ta vraie voix.</p>
            <p className="ev-discret">Ton visage ne quitte jamais ce téléphone et n’apparaît jamais dans la vidéo. {publication ? "Rien ne part avant que tu appuies sur « Publier »." : "Rien n’est envoyé."}</p>
            {fig.genre === "demo" && <p className="ev-discret">Pas de compte ClikMe sur ce navigateur : c’est le Mini-moi de démonstration. Ouvre ce lien là où tu es connecté pour avoir le tien.</p>}
            {fig.genre === "vivante" && manquent > 0 && (
              <>
                <p className="ev-discret">Pour que ton Mini-moi cligne des yeux, bouge les sourcils, forme chaque son avec sa bouche et se tienne debout dans le vrai décor, il lui faut {manquent} images de plus. Elles se fabriquent une seule fois.</p>
                <button type="button" className="ev-petit ev-fab" onClick={() => void fabriquer()} disabled={fabrique === "en-cours"}>
                  {fabrique === "en-cours" ? "⏳ Ça se fabrique… (une à deux minutes, reste sur la page)" : "✨ Fabriquer mon visage animé"}
                </button>
                {fabrique === "rate" && <p className="ev-fort">{fabriqueErreur}</p>}
              </>
            )}
            {etat === "pret" && (
              <button type="button" className="ev-gros" onClick={() => void allumer()} data-allumer>
                📷 Allumer la caméra et le micro
              </button>
            )}
            {etat === "charge" && <p className="ev-fort">Ça se prépare… (quelques secondes la première fois)</p>}
            {etat === "refus" && <p className="ev-fort">La caméra ou le micro est refusé. Autorise-les dans Réglages › Safari, puis recharge la page.</p>}
            {etat === "rate" && <p className="ev-fort">La lecture du visage n’a pas pu démarrer sur ce téléphone.</p>}
          </div>
        )}

        {publication?.reponse && !film && (
          <div className="ev-reponse">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={publication.reponse.vignette} alt="" />
            <span>
              ↩ En réponse à <b>{publication.reponse.prenom}</b>
              {publication.reponse.question && <small>« {publication.reponse.question} »</small>}
            </span>
          </div>
        )}
        {publication?.scene && !film && (
          <div className="ev-reponse" data-studio-scene>
            <span>
              🎭 {publication.scene.prenom === "toi" ? <b>Pour ta scène du jour</b> : <>Pour la scène de <b>{publication.scene.prenom}</b></>}
              <small>{SCENE.videoMax} secondes au plus · seulement dans la scène</small>
            </span>
          </div>
        )}
        {/* (🎭 lot SC5b : « Là où je suis » se filme aussi pour une scène) */}
        {etat === "on" && !film && fig.genre === "vivante" && !enreg && (!publication || publication.scene) && (
          <div className="ev-lieux">
            <button type="button" className={lieu === "piece" ? "ev-petit ev-choisi" : "ev-petit"} onClick={() => setLieu("piece")}>
              🏠 Ma pièce
            </button>
            <button type="button" className={lieu === "ici" ? "ev-petit ev-choisi" : "ev-petit"} onClick={() => setLieu("ici")}>
              📷 Là où je suis
            </button>
            <button type="button" className={lieu === "lieu" ? "ev-petit ev-choisi" : "ev-petit"} onClick={() => setLieu("lieu")}>
              🎥 Filmer un lieu
            </button>
            {lieu !== "piece" && (
              <>
                {lieu === "ici" && (
                  <button type="button" className="ev-petit" onClick={fondVide} disabled={compte > 0}>
                    {compte > 0 ? `Sors du cadre… ${compte}` : "📸 Fond vide"}
                  </button>
                )}
                <button type="button" className="ev-petit" onClick={() => setPosture((p) => (p === "auto" ? "assise" : p === "assise" ? "debout" : "auto"))}>
                  {posture === "auto" ? `✨ Auto (${postureAffichee === "debout" ? "debout" : "assise"})` : posture === "assise" ? "🪑 Assise" : "🧍 Debout"}
                </button>
              </>
            )}
          </div>
        )}
        {lieu === "ici" && !decorImpossible && !decorNet && etat === "on" && !enreg && (
          <p className="ev-conseil">Pour disparaître vraiment : pose le téléphone et sors du cadre deux secondes, le vrai décor se garde tout seul.</p>
        )}
        {lieu === "lieu" && etat === "on" && !enreg && !camDerriere && <p className="ev-conseil">La caméra de derrière ne s’ouvre pas ici : c’est celle de devant qui filme.</p>}
        {lieu === "ici" && decorImpossible && <p className="ev-erreur">Le vrai décor ne marche pas sur ce téléphone (le détourage n’a pas pu démarrer).</p>}
        {publication && lieu === "lieu" && etat === "on" && !film && !enreg && fig.genre === "vivante" && (
          <div className={`ev-modes${gagsOuverts ? " au-dessus" : ""}`} role="tablist" aria-label="Ta façon" data-modes-creer>
            {MODES_CREER.map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? "pris" : undefined} data-mode={m} onClick={() => choisirMode(m)}>
                {PHRASES_R8.modes[m]}
              </button>
            ))}
          </div>
        )}
        {etat === "on" && !film && (
          <div className={`ev-bas${publication && gagsOuverts ? " au-dessus" : ""}`}>
            {publication ? (
              <span />
            ) : (
              <button type="button" className="ev-petit" onClick={() => setPlan((p) => (p === "pres" ? "large" : "pres"))} disabled={Boolean(enreg)}>
                {plan === "pres" ? "🔭 Plan large" : "🔍 De près"}
              </button>
            )}
            {enreg ? (
              <button type="button" className="ev-rond ev-rond-stop" onClick={arreter} aria-label="Arrêter">
                ■
              </button>
            ) : (
              <button type="button" className="ev-rond" onClick={enregistrer} aria-label="Enregistrer">
                ●
              </button>
            )}
            {publication ? (
              <span />
            ) : (
              <button type="button" className="ev-petit" onClick={() => setVoirCamera((x) => !x)}>
                {voirCamera ? "🙈 Cacher ma caméra" : "👁 Ma caméra"}
              </button>
            )}
          </div>
        )}
        {explique && (
          <div className="ev-explique" role="dialog" aria-modal="true" aria-label={PCR.expliqueTitre} data-creer-explique>
            <b>{PCR.expliqueTitre}</b>
            <ul>
              {PCR.explique.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <button type="button" className="ev-gros" data-cest-parti onClick={lu}>
              {PCR.cestParti}
            </button>
          </div>
        )}
        {erreurFilm && <p className="ev-erreur">{erreurFilm}</p>}

        {film && publication && (
          <div className={`ev-film${pub.quoi !== "fait" ? " ev-film-choix" : ""}`}>
            <video src={film.url} controls playsInline autoPlay loop className="ev-film-video" />
            {pub.quoi === "fait" && libre ? (
              <>
                <p className="ev-fort" data-partie-vers={partieVers.join(" ")}>
                  {PCR.partie(partieVers, partieVers.includes("proche") ? prenomsChoisis : [])}
                </p>
                {partieVers.length === 1 && partieVers[0] === "proche" && <p className="ev-discret">{PCR.seulementConversation}</p>}
                {prochesRates.length > 0 && <p className="ev-discret">{PCR.pasA(prenomsDe(prochesRates))}</p>}
                {partieVers.includes("proche") && !partieVers.includes("figurines") && !partieVers.includes("bande") ? (
                  <a className="ev-gros ev-lien" href={choisis.length === 1 ? `/collection?parler=${encodeURIComponent(choisis[0])}#proches` : "/collection#proches"}>
                    {choisis.length === 1 ? PCR.ouvrirConversation(prenomsChoisis[0] ?? "") : PCR.retour}
                  </a>
                ) : (
                  <a className="ev-gros ev-lien" href={partieVers.includes("bande") && !partieVers.includes("figurines") ? "/collection?salon-bande=1#groupes" : RETOUR_FIGURINES}>
                    {partieVers.includes("bande") && !partieVers.includes("figurines") ? "Retour au salon de ta bande" : RETOUR_FIGURINES_TEXTE}
                  </a>
                )}
              </>
            ) : pub.quoi === "fait" ? (
              <>
                {publication.scene ? (
                  <>
                    <p className="ev-fort" data-scene-faite>✓ {PHRASES_SCENE.studioFait(publication.scene.prenom)}</p>
                    <p className="ev-discret">{PHRASES_SCENE.studioReste}</p>
                    <a className="ev-gros ev-lien" href="/collection#figurines">
                      {PHRASES_SCENE.studioRetour}
                    </a>
                  </>
                ) : (
                  <>
                    <p className="ev-fort">✓ {publication.bande ? "Envoyée à ta bande." : PHRASES_VIDEOS_FIGURINES.publiee}</p>
                    <p className="ev-discret">{publication.bande ? "Elle ne va que dans le salon de ta bande : pas dans le fil." : PHRASES_VIDEOS_FIGURINES.publieeSuite}</p>
                    <a className="ev-gros ev-lien" href={publication.bande ? "/collection?salon-bande=1#groupes" : RETOUR_FIGURINES}>
                      {publication.bande ? "Retour au salon de ta bande" : RETOUR_FIGURINES_TEXTE}
                    </a>
                  </>
                )}
              </>
            ) : balade && moments.length > 0 && etapeBulles !== "faites" ? (
              // 💬 (lot AB3) leurs mots : une bulle par moment, puis le téléphone les pose dans la vidéo
              <div className="ev-mots" data-balade-mots>
                <b>{PHRASES_BALADE.mots}</b>
                <small>{PHRASES_BALADE.motsSous}</small>
                {moments.map((m, i) => {
                  const rang = moments.slice(0, i).filter((x) => x.perso === m.perso).length;
                  return (
                    <div key={i} className="ev-mot" data-balade-moment={m.perso}>
                      <span className="ev-mot-qui">
                        {PHRASES_BALADE.badge[m.perso]} · 0:{String(Math.floor(m.t)).padStart(2, "0")}
                      </span>
                      <div className="ev-mot-choix">
                        {repliquesProposees(m.perso, rang).map((r) => (
                          <button key={r} type="button" aria-pressed={mots[i] === r} disabled={etapeBulles === "pose"} onClick={() => setMots((l) => l.map((x, k) => (k === i ? r : x)))}>
                            {r}
                          </button>
                        ))}
                        <button type="button" aria-pressed={!mots[i]} disabled={etapeBulles === "pose"} onClick={() => setMots((l) => l.map((x, k) => (k === i ? "" : x)))}>
                          {PHRASES_BALADE.sans}
                        </button>
                      </div>
                      <input
                        value={mots[i] ?? ""}
                        maxLength={BULLES.signes}
                        disabled={etapeBulles === "pose"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setMots((l) => l.map((x, k) => (k === i ? v : x)));
                        }}
                        placeholder={PHRASES_BALADE.ecrire}
                        aria-label={PHRASES_BALADE.ecrire}
                      />
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="ev-gros"
                  disabled={etapeBulles === "pose"}
                  data-poser-bulles
                  onClick={async () => {
                    const bulles = moments.map((m, i) => ({ ...m, texte: (mots[i] ?? "").trim().slice(0, BULLES.signes) })).filter((b) => b.texte);
                    if (!bulles.length) return setEtapeBulles("faites");
                    setEtapeBulles("pose");
                    setPoseA(0);
                    const nv = await graverLesBulles(film, W, H, bulles, setPoseA);
                    if (nv) {
                      URL.revokeObjectURL(film.url);
                      setFilm(nv);
                    } else setBullesRatees(true);
                    setEtapeBulles("faites");
                  }}
                >
                  {etapeBulles === "pose" ? PHRASES_BALADE.pose(poseA) : PHRASES_BALADE.poser}
                </button>
                <button type="button" className="ev-mot-passer" disabled={etapeBulles === "pose"} onClick={() => setEtapeBulles("faites")}>
                  {PHRASES_BALADE.passer}
                </button>
              </div>
            ) : (
              <>
                {balade && moments.length > 0 && <p className="ev-discret">{bullesRatees ? PHRASES_BALADE.rate : PHRASES_BALADE.gravees}</p>}
                <p className="ev-discret">{Math.round(film.duree)} s · ton Mini-moi, ta voix, ton décor : ton visage n’apparaît pas.</p>
                {pub.quoi === "erreur" && <p className="ev-fort">{pub.texte}</p>}
                {libre && (
                  <div className="ev-ou" data-ou-envoyer>
                    <b>{PCR.ou}</b>
                    <small>{PCR.ouSous}</small>
                    {possibles.map((x) => (
                      <button key={x} type="button" className={`ev-ou-choix${dest.includes(x) ? " pris" : ""}`} aria-pressed={dest.includes(x)} data-destination={x} onClick={() => toucherDestination(x)}>
                        <i aria-hidden="true">{PCR.choix[x].e}</i>
                        <span>
                          <b>{PCR.choix[x].nom}</b>
                          <small>{x === "proche" ? PCR.sousProches(dest.includes("proche") ? prenomsChoisis : []) : PCR.choix[x].sous}</small>
                        </span>
                        <em aria-hidden="true">{dest.includes(x) ? "✓" : ""}</em>
                      </button>
                    ))}
                  </div>
                )}
                {libre && feuilleProches && (
                  <>
                    <div className="ev-proches-voile" onClick={fermerProches} aria-hidden="true" />
                    <div className="ev-proches" role="dialog" aria-label={PCR.aQui} data-proches-creer>
                      <div className="ev-proches-titre">
                        <b>{PCR.aQui}</b>
                        <small>{`${choisis.length} / ${PROCHES_CREER.max}`}</small>
                      </div>
                      {proches === null ? (
                        <p className="ev-discret">{PCR.chargeProches}</p>
                      ) : proches.length === 0 ? (
                        <p className="ev-discret">{PCR.aucunProche}</p>
                      ) : (
                        <div className="ev-proches-liste">
                          {proches.map((p) => {
                            const pris = choisis.includes(p.cle);
                            return (
                              <button
                                key={p.cle}
                                type="button"
                                className={`ev-proche${pris ? " pris" : ""}`}
                                aria-pressed={pris}
                                data-proche={p.cle}
                                onClick={() => setChoisis((l) => (l.includes(p.cle) ? l.filter((c) => c !== p.cle) : l.length < PROCHES_CREER.max ? [...l, p.cle] : l))}
                              >
                                <span className="ev-proche-rond">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  {p.image ? <img src={p.image} alt="" /> : null}
                                </span>
                                {p.prenom}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <button type="button" className="ev-gros" onClick={fermerProches}>
                        {PCR.cestBon}
                      </button>
                    </div>
                  </>
                )}
                <div className="ev-ligne ev-ligne-envoi">
                  {libre ? (
                    <button type="button" className="ev-gros" data-envoyer-creer onClick={() => void envoyer()} disabled={!dest.length || pub.quoi === "prepare" || pub.quoi === "envoi" || pub.quoi === "controle"}>
                      {pub.quoi === "prepare" ? "⏳ Ça se prépare…" : pub.quoi === "envoi" ? `⏳ Envoi… ${Math.round(pub.part * 100)} %` : pub.quoi === "controle" ? "⏳ Vérification…" : PCR.envoyer(dest, prenomsChoisis)}
                    </button>
                  ) : (
                  <button type="button" className="ev-gros" onClick={() => void publier()} disabled={pub.quoi === "prepare" || pub.quoi === "envoi" || pub.quoi === "controle"}>
                    {pub.quoi === "prepare" ? "⏳ Ça se prépare…" : pub.quoi === "envoi" ? `⏳ Envoi… ${Math.round(pub.part * 100)} %` : pub.quoi === "controle" ? "⏳ Vérification…" : publication.scene ? PHRASES_SCENE.studioEnvoyer(publication.scene.prenom) : publication.bande ? "🔥 Envoyer à ma bande" : "Publier"}
                  </button>
                  )}
                  <button type="button" className="ev-petit" onClick={recommencer} disabled={pub.quoi === "prepare" || pub.quoi === "envoi" || pub.quoi === "controle"}>
                    ↺ Recommencer
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        {film && !publication && (
          <div className="ev-film">
            <video src={film.url} controls playsInline autoPlay loop className="ev-film-video" />
            <p className="ev-discret">
              {film.duree.toFixed(0)} s · {(film.blob.size / 1e6).toFixed(1)} Mo · {film.type.includes("mp4") ? "MP4" : "WebM"} — gardée sur ce téléphone seulement.
            </p>
            <div className="ev-ligne">
              <button type="button" className="ev-gros" onClick={() => void garder()}>
                📥 Garder la vidéo
              </button>
              <button type="button" className="ev-petit" onClick={recommencer}>
                ↺ Recommencer
              </button>
            </div>
          </div>
        )}

        {etat === "on" && !publication && (
          <button type="button" className="ev-mesures-bouton" onClick={() => setMesuresOuvertes((x) => !x)}>
            📏
          </button>
        )}
        {mesuresOuvertes && (
          <div className="ev-mesures">
            <pre>{texteMesures()}</pre>
            <button type="button" className="ev-petit" onClick={() => void copier()}>
              {copie ? "✓ Copié" : "📋 Copier les mesures"}
            </button>
          </div>
        )}
      </div>
      <style>{STYLES}</style>
    </main>
  );
}

const STYLES = `
.ev-explique{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;justify-content:center;gap:16px;padding:28px 24px;background:rgba(10,8,14,.88);backdrop-filter:blur(6px)}
.ev-explique>b{font-size:24px;font-weight:900}
.ev-explique ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.ev-explique li{font-size:17px;font-weight:700;line-height:1.35;animation:ev-ligne .4s ease-out both}
.ev-explique li:nth-child(2){animation-delay:.5s}.ev-explique li:nth-child(3){animation-delay:1s}
@keyframes ev-ligne{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.ev-ou{display:flex;flex-direction:column;gap:8px;width:100%;text-align:left}
.ev-ou>b{font-size:18px;font-weight:900}
.ev-ou>small{font-size:12.5px;opacity:.75;margin-top:-6px}
.ev-ou-choix{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 12px;border-radius:16px;border:1.5px solid rgba(255,244,230,.2);background:rgba(28,20,17,.85);color:#fff4e6;font:inherit;text-align:left;cursor:pointer}
.ev-ou-choix.pris{border-color:#FF2E9A;background:rgba(255,46,154,.18)}
.ev-ou-choix i{font-style:normal;font-size:22px;width:28px;text-align:center}
.ev-ou-choix span{display:flex;flex-direction:column;flex:1}
.ev-ou-choix b{font-size:15px}
.ev-ou-choix small{font-size:12px;opacity:.75}
.ev-proches-voile{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.45)}
.ev-proches{position:fixed;left:0;right:0;bottom:0;z-index:41;max-height:78dvh;display:flex;flex-direction:column;gap:12px;padding:14px 16px calc(16px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;background:#1f1824;color:#fff4e6;box-shadow:0 -20px 40px rgba(0,0,0,.5);max-width:520px;margin:0 auto}
.ev-proches-titre{display:flex;justify-content:space-between;align-items:baseline}
.ev-proches-titre b{font-size:18px;font-weight:900}
.ev-proches-titre small{font-size:12.5px;opacity:.7}
.ev-proches-liste{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 6px;overflow:auto;padding:2px}
.ev-proche{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:44px;padding:4px 0;border:0;background:none;color:#fff4e6;font:600 12.5px system-ui,sans-serif;cursor:pointer;overflow-wrap:anywhere}
.ev-proche-rond{position:relative;width:58px;height:58px;border-radius:50%;overflow:visible;border:3px solid transparent;background:rgba(255,244,230,.08)}
.ev-proche-rond img{width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:top}
.ev-proche.pris .ev-proche-rond{border-color:#FF2E9A}
.ev-proche.pris .ev-proche-rond::after{content:"✓";position:absolute;right:-5px;bottom:-3px;width:22px;height:22px;border-radius:50%;background:#FF2E9A;color:#fff;font:900 13px/22px system-ui;text-align:center}
.ev-ou-choix em{font-style:normal;font-weight:900;color:#FF2E9A;width:18px}
@media (prefers-reduced-motion:reduce){.ev-explique li{animation:none}}
.ev{position:fixed;inset:0;background:#000;display:flex;align-items:center;justify-content:center;color:#fff4e6;font-family:system-ui,-apple-system,sans-serif}
.ev-scene{position:relative;height:100%;max-height:100dvh;aspect-ratio:9/16;max-width:100vw;overflow:hidden;background:#14121a}
.ev-toile{position:absolute;inset:0;width:100%;height:100%}
.ev-toile-reglable{touch-action:none;cursor:grab}
.ev-balade{position:absolute;left:0;right:0;bottom:calc(104px + env(safe-area-inset-bottom));z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 8px;pointer-events:none}
.ev-balade > *{pointer-events:auto}
.ev-balade-qui{align-self:flex-start;padding:6px 12px;border-radius:999px;background:#fff;color:#111;font:800 14px system-ui,sans-serif}
.ev-balade-qui[data-balade-perso="ange"]{background:#fff4d6;color:#5a3d00}
.ev-balade-qui[data-balade-perso="demon"]{background:#2a0a0c;color:#ffb3ad}
.ev-balade-duos{display:flex;gap:6px;width:100%}
.ev-balade-duos button{flex:1;min-height:40px;border:2px solid rgba(255,255,255,.25);border-radius:12px;background:rgba(0,0,0,.5);color:#fff4e6;font:800 13px system-ui,sans-serif;cursor:pointer}
.ev-balade-duos button[aria-pressed="true"]{border-color:#ffcc4d;background:rgba(0,0,0,.75)}
.ev-balade-duos button:disabled{opacity:.35;cursor:default}
.ev-mots{display:flex;flex-direction:column;gap:10px;width:100%;max-width:520px;color:#fff4e6;font-family:system-ui,sans-serif}
.ev-mots small{color:#cfc6bb;font-size:13px}
.ev-mot{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:14px;background:rgba(255,255,255,.07)}
.ev-mot-qui{font:800 13px system-ui,sans-serif}
.ev-mot-choix{display:flex;flex-wrap:wrap;gap:6px}
.ev-mot-choix button{min-height:40px;padding:6px 10px;border:2px solid transparent;border-radius:12px;background:#d9d9df;color:#111;font:900 15px Impact,"Arial Black",system-ui,sans-serif;letter-spacing:.3px;cursor:pointer;text-align:left}
.ev-mot-choix button[aria-pressed="true"]{background:#fff;border-color:#FF2E9A}
.ev-mot input{min-height:42px;border:0;border-radius:12px;padding:0 12px;background:rgba(255,255,255,.12);color:#fff4e6;font:600 15px system-ui,sans-serif}
.ev-mot-passer{min-height:44px;border:0;background:none;color:#cfc6bb;font:600 15px system-ui,sans-serif;cursor:pointer}
.ev-balade-aide{margin:0;color:#fff;font:600 14px system-ui,sans-serif;text-shadow:0 1px 4px #000;text-align:center}
.ev-vivants{position:absolute;left:0;right:0;bottom:calc(104px + env(safe-area-inset-bottom));z-index:3;display:flex;flex-direction:column;gap:6px;padding:0 8px}
.ev-vivants-haut{display:flex;gap:6px}
.ev-vivants-haut input{flex:1;min-width:0;min-height:38px;border:0;border-radius:19px;background:rgba(0,0,0,.55);color:#fff4e6;padding:0 14px;font:600 14px system-ui,sans-serif}
.ev-vivants-haut button{flex:none;width:38px;height:38px;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:18px;cursor:pointer}
.ev-vivants-plans{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
.ev-vivants-plans button{flex:none;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:58px;padding:6px 6px;border:0;border-radius:14px;background:rgba(0,0,0,.55);color:#fff4e6;font:800 11px system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ev-vivants-plans button i{font-style:normal;font-size:22px;line-height:1.1}
.ev-vivants-plans button[aria-pressed="true"]{background:#FF2E9A;color:#fff}
.ev-vivants-plans button:disabled{opacity:.35;cursor:default}
.ev-vivants-plans .ev-groupe{flex:none;align-self:center;padding:0 2px 0 6px;color:#FF2E9A;font:800 11px system-ui,sans-serif;white-space:nowrap}
.ev-vivants-plans .ev-ferme{flex:none;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:58px;padding:6px;border:1.5px dashed rgba(255,255,255,.35);border-radius:14px;background:rgba(0,0,0,.4);color:#fff4e6;font:800 11px system-ui,sans-serif;text-decoration:none}
.ev-vivants-plans .ev-ferme i{font-style:normal;font-size:22px;line-height:1.1}
.ev-lieux{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.ev-lieux button{flex:none;min-height:38px;padding:0 12px;border:0;border-radius:19px;background:rgba(0,0,0,.55);color:#fff4e6;font:800 13px system-ui,sans-serif;cursor:pointer}
.ev-lieux button[aria-pressed="true"]{background:#FF2E9A;color:#fff}
.ev-lieux .ev-regarde{border:2px solid #FF2E9A}
.ev-lieux .ev-regarde:disabled{opacity:.6}
.ev-vu{display:flex;flex-direction:column;gap:4px;margin:0;padding:8px 10px;border-radius:14px;background:rgba(0,0,0,.6);color:#fff4e6;font:600 13px system-ui,sans-serif}
.ev-vu button{text-align:left;border:0;border-radius:10px;padding:6px 8px;background:rgba(255,255,255,.1);color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer}
.ev-vu small{color:#ffd0e6}
.ev-vivants-haut .ev-devant.on{background:#FF2E9A}
.ev-vivants-haut .ev-devant:disabled{opacity:.35}
.ev-devant-actions{display:flex;gap:6px}
.ev-devant-actions button{flex:1;text-align:center}
.ev-expressions{position:absolute;right:10px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:8px;z-index:3}
.ev-expressions button{width:48px;height:48px;border:0;border-radius:50%;background:rgba(0,0,0,.5);font-size:24px;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s}
.ev-expressions button:active{transform:scale(.88)}
.ev-expressions.haut{top:32%}
.ev-expressions button[aria-pressed="true"]{background:#FF2E9A;box-shadow:0 0 0 3px rgba(255,255,255,.85)}
.ev-conseil-reglage{position:absolute;left:50%;top:calc(52px + env(safe-area-inset-top));transform:translateX(-50%);width:max-content;max-width:86%;margin:0;padding:8px 13px;border-radius:999px;background:rgba(0,0,0,.6);font-size:13px;font-weight:700;text-align:center;pointer-events:none}
.ev-cam{position:absolute;right:10px;top:54px;width:1px;height:1px;opacity:.01;pointer-events:none;transform:scaleX(-1);object-fit:cover;border-radius:14px}
.ev-cam-vue{width:72px;height:96px;opacity:1;box-shadow:0 0 0 2px #fff4e6}
.ev-haut{position:absolute;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top));display:flex;gap:8px;flex-wrap:wrap}
.ev-pastille{background:rgba(0,0,0,.55);border-radius:999px;padding:6px 12px;font-size:14px;font-weight:600}
.ev-perdu{background:rgba(160,60,40,.75)}
.ev-rec{background:#d1332e}
.ev-accueil{position:absolute;inset:auto 0 0 0;padding:28px 20px calc(28px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.85) 30%);display:flex;flex-direction:column;gap:12px}
.ev-accueil h1{margin:0;font-size:26px}
.ev-accueil p{margin:0;font-size:16px;line-height:1.4}
.ev-discret{color:#cdb8a4;font-size:14px!important}
.ev-fort{font-weight:700}
.ev-gros{min-height:52px;border:0;border-radius:16px;background:#ffb547;color:#1a1208;font-size:17px;font-weight:800;padding:0 18px}
.ev-petit{min-height:44px;border:0;border-radius:999px;background:rgba(0,0,0,.6);color:#fff4e6;font-size:14px;font-weight:700;padding:0 14px}
.ev-petit:disabled{opacity:.4}
.ev-lieux{position:absolute;left:10px;right:10px;bottom:calc(108px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.ev-choisi{background:#ffb547;color:#1a1208}
.ev-fab{background:#3d2f55;align-self:flex-start}
.ev-bas{position:absolute;left:0;right:0;bottom:calc(18px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-around;padding:0 10px}
.ev-bas.au-dessus{bottom:calc(min(40%,300px) + 10px)}
.ev-modes{position:absolute;left:0;right:0;bottom:calc(104px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:18px;z-index:4}
.ev-modes.au-dessus{display:none}
.ev-modes button{border:0;background:none;color:rgba(255,244,230,.7);font:inherit;font-size:15px;font-weight:800;padding:6px 2px;border-bottom:3px solid transparent;text-shadow:0 1px 4px #000;cursor:pointer}
.ev-modes button.pris{color:#fff;border-bottom-color:#FF2E9A}
.ev-sans-voix{position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);margin:0;width:max-content;max-width:90%;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.55);font-size:13px;font-weight:800;pointer-events:none}
.ev-pancarte-changer{position:absolute;left:50%;bottom:calc(192px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:4}
.ev-pancarte{position:absolute;left:12px;right:12px;top:22%;z-index:15;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:20px;background:rgba(18,12,9,.94);box-shadow:0 20px 50px rgba(0,0,0,.6)}
.ev-pancarte>b{font-size:18px;font-weight:900}
.ev-pancarte input{min-height:48px;border:2px solid #6a4430;border-radius:10px;background:#fff8ec;color:#1b0a17;font-size:18px;font-weight:800;padding:0 12px}
.ev-gags-bouton{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;width:56px!important;height:56px!important;background:#FF2E9A!important;box-shadow:0 0 0 3px rgba(255,255,255,.85);font-size:24px!important}
.ev-gags-bouton small{font-size:10px;font-weight:900;color:#fff;margin-top:-2px}
.ev-gags{position:absolute;left:0;right:0;bottom:0;height:min(40%,300px);z-index:5;display:flex;flex-direction:column;gap:8px;padding:10px 10px calc(10px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:rgba(31,23,20,.96)}
.ev-gags-haut{display:flex;gap:6px;align-items:center}
.ev-gags-haut button{flex:1;min-height:36px;border:1.5px solid rgba(255,196,140,.16);border-radius:999px;background:#2a1f1b;color:#fff4e6;font-size:13px;font-weight:800;cursor:pointer}
.ev-gags-haut button.pris{background:#fff4e6;color:#1b0a17;border-color:#fff4e6}
.ev-gags-haut .ev-gags-fermer{flex:none;width:36px}
.ev-gags-grille{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;align-content:start}
.ev-gags-grille button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:60px;border:1.5px solid rgba(255,196,140,.16);border-radius:14px;background:#2a1f1b;color:#fff4e6;font-size:10.5px;font-weight:800;line-height:1.1;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s}
.ev-gags-grille button:active{transform:scale(.9)}
.ev-gags-grille button.pris{border-color:#FF2E9A;background:#2a1620}
.ev-gags-grille i{font-style:normal;font-size:24px;line-height:1.1}
.ev-rond{width:74px;height:74px;border-radius:50%;border:5px solid #fff4e6;background:#d1332e;color:transparent;font-size:0}
.ev-rond-stop{background:#fff4e6;border-color:#d1332e;border-radius:22px}
.ev-erreur{position:absolute;left:12px;right:12px;bottom:110px;background:rgba(160,40,30,.85);padding:10px 12px;border-radius:12px;margin:0}
.ev-conseil{position:absolute;left:70px;right:70px;top:16px;background:rgba(0,0,0,.6);color:#fff;font-size:13px;line-height:1.35;padding:8px 10px;border-radius:12px;margin:0;text-align:center}
.ev-film{position:absolute;inset:0;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px}
/* (📤 10 décembre 2026, le propriétaire, sur son iPhone : « je ne peux pas accéder au bouton pour valider » — la vidéo, « Où
   tu l'envoies ? » et ses trois choix dépassaient l'écran, sans défiler) : la vidéo plus petite, tout défile, et l'envoi reste
   collé en bas, toujours visible */
.ev-film-choix{justify-content:flex-start;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:max(12px,env(safe-area-inset-top)) 16px 0}
.ev-film-choix .ev-film-video{flex:none;max-height:38dvh}
.ev-film-choix>*{flex:none}
.ev-ligne-envoi{position:sticky;bottom:0;z-index:2;width:calc(100% + 32px);margin:auto -16px 0;box-sizing:border-box;justify-content:center;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.96) 22%)}
.ev-ligne-envoi .ev-gros{flex:1;max-width:360px}
.ev-film-video{max-height:70%;max-width:100%;border-radius:16px;background:#000}
.ev-ligne{display:flex;gap:10px;align-items:center}
.ev-lien{display:inline-flex;align-items:center;text-decoration:none}
.ev-sujet{position:absolute;left:10px;right:10px;top:calc(60px + env(safe-area-inset-top));display:flex;flex-direction:column;gap:8px;align-items:center}
.ev-reponse{position:absolute;left:10px;right:10px;top:calc(60px + env(safe-area-inset-top));display:flex;align-items:center;gap:10px;background:rgba(0,0,0,.6);border-radius:14px;padding:6px 8px;font-size:14px}
.ev-reponse img{width:40px;height:54px;border-radius:8px;object-fit:cover;flex:none}
.ev-reponse small{display:block;color:#cdb8a4;font-size:12.5px}
.ev-sujets{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.ev-question{margin:0;background:rgba(0,0,0,.6);border-radius:14px;padding:8px 12px;font-size:16px;font-weight:700;text-align:center}
.ev-mesures-bouton{position:absolute;right:10px;top:calc(10px + env(safe-area-inset-top));width:44px;height:44px;border:0;border-radius:50%;background:rgba(0,0,0,.55);font-size:20px}
.ev-mesures{position:absolute;left:10px;right:10px;top:calc(62px + env(safe-area-inset-top));background:rgba(0,0,0,.85);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px}
.ev-mesures pre{margin:0;white-space:pre-wrap;word-break:break-word;font-size:12.5px;line-height:1.45;font-family:ui-monospace,monospace}
`;
