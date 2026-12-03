/**
 * 🎥 L'ESSAI « MA FIGURINE À L'ÉCRAN » — LE SUIVI DU VISAGE (2 décembre 2026 ; une page d'essai, liée de nulle part).
 *
 * La même lecture du visage que le miroir (`app/univers/visage/lire-visage.ts` : MediaPipe « Face Landmarker », chargée
 * depuis son dépôt public), avec tout ce qu'elle sait : les 52 formes du visage (la bouche, les sourcils, les clins d'œil),
 * les 478 points du visage, la tête qui penche, se tourne et hoche. Rien ne part du téléphone : on ne garde que des nombres.
 *
 * ⚡ (2 décembre 2026, mesuré sur l'iPhone du propriétaire : 13 lectures par seconde, 24 ms chacune, qui bloquaient
 * l'écran) LA LECTURE SE FAIT À PART, dans un « worker » : l'écran ne l'attend plus, et elle enchaîne les images de la
 * caméra aussi vite qu'elle peut. Si le téléphone ne sait pas le faire, elle revient sur l'écran, comme avant.
 */
import { MODULE_LECTURE, VERSION_LECTURE } from "@/app/univers/visage/lire-visage";

const FICHIERS = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION_LECTURE}/wasm`;
const MODELE = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

/**
 * Une lecture : les formes du visage (0 à 1) ; la tête — `roulis` (penchée, radians), `lacet` (tournée : le nez par
 * rapport au milieu des yeux, en écarts d'yeux), `tangage` (hochée : la hauteur du nez sous les yeux, en écarts d'yeux) ;
 * où est le visage dans l'image (0 à 1, l'image de la caméra, pas en miroir) et sa largeur ; ses points (0 à 1).
 */
export type Lecture = { formes: Record<string, number>; roulis: number; lacet: number; tangage: number; x: number; y: number; taille: number; points: [number, number][] };
type Brut = { formes: [string, number][]; points: [number, number][] } | null;

/** Des formes et des points bruts, la lecture (`null` : pas de visage). */
export function lectureDe(b: Brut): Lecture | null {
  if (!b || !b.formes.length || b.points.length < 264) return null;
  const formes: Record<string, number> = {};
  for (const [k, v] of b.formes) formes[k] = v;
  const p = b.points;
  // (les mêmes repères que le miroir : 33 et 263 les coins des yeux, 1 le bout du nez)
  const [g, d, nez] = [p[33], p[263], p[1]];
  const ecart = Math.hypot(d[0] - g[0], d[1] - g[1]) || 1;
  const mx = (g[0] + d[0]) / 2;
  const my = (g[1] + d[1]) / 2;
  let minX = 1;
  let maxX = 0;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of p) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    sx += x;
    sy += y;
  }
  return { formes, roulis: Math.atan2(d[1] - g[1], d[0] - g[0]), lacet: (nez[0] - mx) / ecart, tangage: (nez[1] - my) / ecart, x: sx / p.length, y: sy / p.length, taille: maxX - minX, points: p };
}

/**
 * Le suivi ouvert : `envoyer` une image de la caméra (rien si une lecture est déjà en cours) — la réponse arrive dans
 * `quand` ; `uneImage` lit une image fixe (la tête de la figurine, pour trouver ses yeux et sa bouche).
 */
export type Suivi = {
  envoyer: (v: HTMLVideoElement) => void;
  uneImage: (c: HTMLCanvasElement) => Promise<Lecture | null>;
  fermer: () => void;
  /** (sur l'écran) pourquoi la lecture n'a pas pu se faire à part */
  pourquoi?: string;
  /** détourer la personne à chaque lecture (`false` : impossible ici) */
  detourer: (oui: boolean) => boolean;
  moteur: string;
  chargement: number;
  aPart: boolean;
};

// (le worker : un module à part, écrit ici — il importe la lecture depuis son dépôt public, comme l'écran)
const CODE_WORKER = `
let lecteur = null; let dernier = -1; let mod = null; let chargeur = "";
// (le moteur se charge à nouveau avant chaque tâche : la lecture l'oublie une fois la tâche créée)
const poserChargeur = () => { if (!self.ModuleFactory && chargeur) (0, eval)(chargeur); }; let fichiersVision = null; let detoureur = null; let detoureurOuvert = null;
const MASQUE_L = 160;
// (le détourage : ouvert à la première demande — la personne, en niveaux de 0 à 255, réduite à MASQUE_L de large)
const ouvrirDetoureur = (modele) => {
  if (!detoureurOuvert) detoureurOuvert = (async () => {
    const o = (d) => ({ baseOptions: { modelAssetPath: modele, delegate: d }, runningMode: "VIDEO", outputConfidenceMasks: true, outputCategoryMask: false });
    poserChargeur();
    try { detoureur = await mod.ImageSegmenter.createFromOptions(fichiersVision, o("GPU")); }
    catch (e) { poserChargeur(); try { detoureur = await mod.ImageSegmenter.createFromOptions(fichiersVision, o("CPU")); } catch (e2) { detoureur = null; self.postMessage({ type: "journal", texte: "détourage impossible : " + String(e2) }); } }
  })();
  return detoureurOuvert;
};
const detourer = (image, t) => {
  let masque = null;
  try {
    detoureur.segmentForVideo(image, t, (r) => {
      const m = r && r.confidenceMasks && r.confidenceMasks[0];
      if (!m) return;
      const f = m.getAsFloat32Array(); const w = m.width; const h = m.height;
      const L = Math.min(MASQUE_L, w); const H = Math.max(1, Math.round((L * h) / w));
      const d = new Uint8ClampedArray(L * H);
      for (let y = 0; y < H; y++) { const sy = Math.min(h - 1, Math.floor((y + 0.5) * h / H)) * w;
        for (let x = 0; x < L; x++) d[y * L + x] = Math.round(f[sy + Math.min(w - 1, Math.floor((x + 0.5) * w / L))] * 255); }
      masque = { l: L, h: H, d };
    });
  } catch (e) { masque = null; self.postMessage({ type: "journal", texte: "détourage raté : " + String(e) }); }
  return masque;
};
const brut = (r) => {
  const f = r && r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories;
  const p = r && r.faceLandmarks && r.faceLandmarks[0];
  return f && p ? { formes: f.map((c) => [c.categoryName, c.score]), points: p.map((q) => [q.x, q.y]) } : null;
};
self.onmessage = async (ev) => {
  const m = ev.data;
  if (m.type === "ouvrir") {
    try {
      mod = await import(m.module);
      const tous = await mod.FilesetResolver.forVisionTasks(m.fichiers);
      // (un worker « module » ne sait pas charger le moteur comme la lecture le voudrait — Safari : « importScripts cannot be
      // used if worker type is module » : on le charge nous-mêmes, au niveau global, et la lecture ne le cherche plus)
      if (tous.wasmLoaderPath) chargeur = await (await fetch(tous.wasmLoaderPath)).text();
      const fichiers = chargeur ? { ...tous, wasmLoaderPath: "" } : tous;
      fichiersVision = fichiers;
      poserChargeur();
      const options = (d) => ({ baseOptions: { modelAssetPath: m.modele, delegate: d }, outputFaceBlendshapes: true, runningMode: "VIDEO", numFaces: 1 });
      let moteur = "GPU";
      try { lecteur = await mod.FaceLandmarker.createFromOptions(fichiers, options("GPU")); }
      catch (e) { moteur = "CPU"; poserChargeur(); lecteur = await mod.FaceLandmarker.createFromOptions(fichiers, options("CPU")); }
      self.postMessage({ type: "ouvert", moteur });
    } catch (e) { self.postMessage({ type: "rate", erreur: String(e) }); }
    return;
  }
  if (m.type === "lire") {
    const t = Math.max(dernier + 1, m.t); dernier = t;
    const a = performance.now(); let r = null;
    try { r = lecteur ? lecteur.detectForVideo(m.image, t) : null; } catch (e) { r = null; }
    const ms = performance.now() - a;
    let masque = null;
    if (m.detourage) { await ouvrirDetoureur(m.detourage); if (detoureur) masque = detourer(m.image, t); }
    try { m.image.close && m.image.close(); } catch (e) {}
    self.postMessage({ type: "lu", id: m.id, ms, brut: brut(r), masque }, masque ? [masque.d.buffer] : []);
  }
};`;

/** La personne détourée (0 à 255 par point, `l` × `h`, l'image de la caméra, pas en miroir). */
export type Masque = { l: number; h: number; d: Uint8ClampedArray };
type Message = { type: "journal"; texte: string } | { type: "ouvert"; moteur: string } | { type: "rate"; erreur: string } | { type: "lu"; id: number; ms: number; brut: Brut; masque: Masque | null };
const DETOURAGE = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
type ModuleLecture = {
  FilesetResolver: { forVisionTasks: (chemin: string) => Promise<unknown> };
  FaceLandmarker: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<{ detectForVideo: (v: TexImageSource, t: number) => unknown; close?: () => void }> };
  ImageSegmenter?: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<Detoureur> };
};
type MasqueBrut = { getAsFloat32Array: () => Float32Array; width: number; height: number };
type Detoureur = { segmentForVideo: (v: TexImageSource, t: number, rappel: (r: { confidenceMasks?: MasqueBrut[] }) => void) => void; close?: () => void };

/** (le masque de la lecture, réduit à 160 points de large, de 0 à 255) */
function masqueDe(m: MasqueBrut | undefined): Masque | null {
  if (!m) return null;
  const f = m.getAsFloat32Array();
  const [w, h] = [m.width, m.height];
  const L = Math.min(160, w);
  const H = Math.max(1, Math.round((L * h) / w));
  const d = new Uint8ClampedArray(L * H);
  for (let y = 0; y < H; y++) {
    const sy = Math.min(h - 1, Math.floor(((y + 0.5) * h) / H)) * w;
    for (let x = 0; x < L; x++) d[y * L + x] = Math.round(f[sy + Math.min(w - 1, Math.floor(((x + 0.5) * w) / L))] * 255);
  }
  return { l: L, h: H, d };
}
const importer = new Function("u", "return import(u)") as (u: string) => Promise<ModuleLecture>;
const brutDe = (r: unknown): Brut => {
  const x = r as { faceBlendshapes?: { categories?: { categoryName: string; score: number }[] }[]; faceLandmarks?: { x: number; y: number }[][] } | null;
  const f = x?.faceBlendshapes?.[0]?.categories;
  const p = x?.faceLandmarks?.[0];
  return f && p ? { formes: f.map((c) => [c.categoryName, c.score] as [string, number]), points: p.map((q) => [q.x, q.y] as [number, number]) } : null;
};

let pourquoiPasAPart = "";

/** Ouvre le suivi : à part si le téléphone sait le faire, sinon sur l'écran. `quand` reçoit chaque lecture de la caméra. */
export async function ouvrirSuivi(quand: (l: Lecture | null, ms: number, masque?: Masque | null) => void): Promise<Suivi> {
  const debut = performance.now();
  // (`?lecture=ecran` / `?lecture=apart` : forcer l'un ou l'autre, pour comparer. Sur iPhone et iPad, sur l'écran : à part,
  // Safari lit le visage cinq fois plus lentement — 3 décembre 2026, son iPhone : 72 ms à part, 14 ms sur l'écran)
  const voulu = new URLSearchParams(window.location.search).get("lecture");
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const surLEcran = voulu === "ecran" || (ios && voulu !== "apart");
  pourquoiPasAPart = voulu === "ecran" ? "demandé (?lecture=ecran)" : surLEcran ? "iPhone : plus rapide sur l’écran" : "";
  const aPart = surLEcran ? null : await ouvrirAPart(quand, debut).catch((e: unknown) => ((pourquoiPasAPart = String(e)), null));
  if (aPart) return aPart;
  const ecran = await ouvrirSurLEcran(quand, debut);
  return { ...ecran, pourquoi: pourquoiPasAPart || "le worker n’a pas répondu" };
}

async function ouvrirAPart(quand: (l: Lecture | null, ms: number, masque?: Masque | null) => void, debut: number): Promise<Suivi | null> {
  if (typeof Worker === "undefined" || typeof createImageBitmap === "undefined") {
    pourquoiPasAPart = "pas de worker ici";
    return null;
  }
  const url = URL.createObjectURL(new Blob([CODE_WORKER], { type: "text/javascript" }));
  const w = new Worker(url, { type: "module" });
  URL.revokeObjectURL(url);
  const attentes = new Map<number, (b: Brut) => void>();
  let occupe = false;
  let id = 0;
  let detourage = false;
  const ouvert = await new Promise<string | null>((ok) => {
    const minuterie = window.setTimeout(() => ((pourquoiPasAPart = "trop long (15 s)"), ok(null)), 15_000);
    w.onerror = (e) => {
      window.clearTimeout(minuterie);
      pourquoiPasAPart = `erreur du worker : ${e.message || "sans message"}`;
      ok(null);
    };
    w.onmessage = (ev: MessageEvent<Message>) => {
      if (ev.data.type === "ouvert") {
        window.clearTimeout(minuterie);
        ok(ev.data.moteur);
      } else if (ev.data.type === "rate") {
        pourquoiPasAPart = ev.data.erreur;
        console.warn("[essai-video] lecture à part impossible :", ev.data.erreur);
        window.clearTimeout(minuterie);
        ok(null);
      }
    };
    w.postMessage({ type: "ouvrir", module: MODULE_LECTURE, fichiers: FICHIERS, modele: MODELE });
  });
  if (!ouvert) {
    w.terminate();
    return null;
  }
  w.onmessage = (ev: MessageEvent<Message>) => {
    if (ev.data.type === "journal") console.warn("[essai-video]", ev.data.texte);
    if (ev.data.type !== "lu") return;
    const attente = attentes.get(ev.data.id);
    if (attente) {
      attentes.delete(ev.data.id);
      attente(ev.data.brut);
      return;
    }
    occupe = false;
    quand(lectureDe(ev.data.brut), ev.data.ms, ev.data.masque);
  };
  const lire = (image: ImageBitmap) => {
    id += 1;
    w.postMessage({ type: "lire", id, t: performance.now(), image, detourage: detourage ? DETOURAGE : "" }, [image]);
    return id;
  };
  return {
    detourer: (oui) => {
      detourage = oui;
      return true;
    },
    aPart: true,
    moteur: ouvert,
    chargement: performance.now() - debut,
    envoyer: (v) => {
      if (occupe || v.readyState < 2 || !v.videoWidth) return;
      occupe = true;
      createImageBitmap(v).then(lire, () => {
        occupe = false;
      });
    },
    uneImage: async (c) => {
      const b = await createImageBitmap(c);
      return new Promise<Lecture | null>((ok) => {
        id += 1;
        const n = id;
        attentes.set(n, (r) => ok(lectureDe(r)));
        w.postMessage({ type: "lire", id: n, t: performance.now(), image: b }, [b]);
        window.setTimeout(() => attentes.has(n) && (attentes.delete(n), ok(null)), 5000);
      });
    },
    fermer: () => w.terminate(),
  };
}

async function ouvrirSurLEcran(quand: (l: Lecture | null, ms: number, masque?: Masque | null) => void, debut: number): Promise<Suivi> {
  const m = await importer(MODULE_LECTURE);
  const fichiers = await m.FilesetResolver.forVisionTasks(FICHIERS);
  const options = (delegate: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: MODELE, delegate }, outputFaceBlendshapes: true, runningMode: "VIDEO", numFaces: 1 });
  let moteur = "GPU";
  const lecteur = await m.FaceLandmarker.createFromOptions(fichiers, options("GPU")).catch(() => {
    moteur = "CPU";
    return m.FaceLandmarker.createFromOptions(fichiers, options("CPU"));
  });
  let dernier = -1;
  let dernierEnvoi = 0;
  let duree = 0;
  // (📷 le détourage, sur l'écran aussi : ouvert à la première demande — une image sur deux, pour garder l'écran fluide)
  let detourage = false;
  let detoureur: Detoureur | null = null;
  let detoureurOuvert: Promise<void> | null = null;
  let tours = 0;
  const ouvrirDetoureur = () => {
    if (!detoureurOuvert && m.ImageSegmenter) {
      const seg = m.ImageSegmenter;
      const o = (d: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: DETOURAGE, delegate: d }, runningMode: "VIDEO", outputConfidenceMasks: true, outputCategoryMask: false });
      detoureurOuvert = seg
        .createFromOptions(fichiers, o("GPU"))
        .catch(() => seg.createFromOptions(fichiers, o("CPU")))
        .then(
          (x) => void (detoureur = x),
          (e: unknown) => console.warn("[essai-video] détourage impossible :", e),
        );
    }
  };
  const detourer = (s: TexImageSource): Masque | null => {
    if (!detoureur) return null;
    let r: Masque | null = null;
    try {
      detoureur.segmentForVideo(s, dernier, (x) => {
        r = masqueDe(x.confidenceMasks?.[0]);
      });
    } catch (e) {
      console.warn("[essai-video] détourage raté :", e);
    }
    return r;
  };
  const lire = (s: TexImageSource) => {
    const t = Math.max(dernier + 1, performance.now());
    dernier = t;
    const a = performance.now();
    let b: Brut = null;
    try {
      b = brutDe(lecteur.detectForVideo(s, t));
    } catch {
      b = null;
    }
    return { b, ms: performance.now() - a };
  };
  return {
    detourer: (oui) => {
      detourage = oui;
      if (oui) ouvrirDetoureur();
      return Boolean(m.ImageSegmenter);
    },
    aPart: false,
    moteur,
    chargement: performance.now() - debut,
    envoyer: (v) => {
      // (sur l'écran, une lecture le bloque : trop lente, on en saute, pour que l'image reste fluide)
      const maintenant = performance.now();
      if (v.readyState < 2 || maintenant - dernierEnvoi < Math.max(30, duree * 2.2)) return;
      dernierEnvoi = maintenant;
      const { b, ms } = lire(v);
      const masque = detourage && ++tours % 2 === 0 ? detourer(v) : null;
      duree = duree + (performance.now() - maintenant - duree) * 0.2;
      quand(lectureDe(b), ms, masque);
    },
    uneImage: async (c) => lectureDe(lire(c).b),
    fermer: () => {
      lecteur.close?.();
      detoureur?.close?.();
    },
  };
}
