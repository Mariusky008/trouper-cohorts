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
  moteur: string;
  chargement: number;
  aPart: boolean;
};

// (le worker : un module à part, écrit ici — il importe la lecture depuis son dépôt public, comme l'écran)
const CODE_WORKER = `
let lecteur = null; let dernier = -1;
const brut = (r) => {
  const f = r && r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories;
  const p = r && r.faceLandmarks && r.faceLandmarks[0];
  return f && p ? { formes: f.map((c) => [c.categoryName, c.score]), points: p.map((q) => [q.x, q.y]) } : null;
};
self.onmessage = async (ev) => {
  const m = ev.data;
  if (m.type === "ouvrir") {
    try {
      const mod = await import(m.module);
      const fichiers = await mod.FilesetResolver.forVisionTasks(m.fichiers);
      // (un worker « module » ne sait pas charger le moteur comme la lecture le voudrait : on le charge nous-mêmes, au niveau global)
      if (!self.ModuleFactory && fichiers.wasmLoaderPath) {
        const code = await (await fetch(fichiers.wasmLoaderPath)).text();
        (0, eval)(code);
      }
      const options = (d) => ({ baseOptions: { modelAssetPath: m.modele, delegate: d }, outputFaceBlendshapes: true, runningMode: "VIDEO", numFaces: 1 });
      let moteur = "GPU";
      try { lecteur = await mod.FaceLandmarker.createFromOptions(fichiers, options("GPU")); }
      catch (e) { moteur = "CPU"; lecteur = await mod.FaceLandmarker.createFromOptions(fichiers, options("CPU")); }
      self.postMessage({ type: "ouvert", moteur });
    } catch (e) { self.postMessage({ type: "rate", erreur: String(e) }); }
    return;
  }
  if (m.type === "lire") {
    const t = Math.max(dernier + 1, m.t); dernier = t;
    const a = performance.now(); let r = null;
    try { r = lecteur ? lecteur.detectForVideo(m.image, t) : null; } catch (e) { r = null; }
    try { m.image.close && m.image.close(); } catch (e) {}
    self.postMessage({ type: "lu", id: m.id, ms: performance.now() - a, brut: brut(r) });
  }
};`;

type Message = { type: "ouvert"; moteur: string } | { type: "rate"; erreur: string } | { type: "lu"; id: number; ms: number; brut: Brut };
type ModuleLecture = {
  FilesetResolver: { forVisionTasks: (chemin: string) => Promise<unknown> };
  FaceLandmarker: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<{ detectForVideo: (v: TexImageSource, t: number) => unknown; close?: () => void }> };
};
const importer = new Function("u", "return import(u)") as (u: string) => Promise<ModuleLecture>;
const brutDe = (r: unknown): Brut => {
  const x = r as { faceBlendshapes?: { categories?: { categoryName: string; score: number }[] }[]; faceLandmarks?: { x: number; y: number }[][] } | null;
  const f = x?.faceBlendshapes?.[0]?.categories;
  const p = x?.faceLandmarks?.[0];
  return f && p ? { formes: f.map((c) => [c.categoryName, c.score] as [string, number]), points: p.map((q) => [q.x, q.y] as [number, number]) } : null;
};

/** Ouvre le suivi : à part si le téléphone sait le faire, sinon sur l'écran. `quand` reçoit chaque lecture de la caméra. */
export async function ouvrirSuivi(quand: (l: Lecture | null, ms: number) => void): Promise<Suivi> {
  const debut = performance.now();
  // (`?lecture=ecran` : sur l'écran, pour comparer)
  const surLEcran = new URLSearchParams(window.location.search).get("lecture") === "ecran";
  const aPart = surLEcran ? null : await ouvrirAPart(quand, debut).catch(() => null);
  if (aPart) return aPart;
  return ouvrirSurLEcran(quand, debut);
}

async function ouvrirAPart(quand: (l: Lecture | null, ms: number) => void, debut: number): Promise<Suivi | null> {
  if (typeof Worker === "undefined" || typeof createImageBitmap === "undefined") return null;
  const url = URL.createObjectURL(new Blob([CODE_WORKER], { type: "text/javascript" }));
  const w = new Worker(url, { type: "module" });
  URL.revokeObjectURL(url);
  const attentes = new Map<number, (b: Brut) => void>();
  let occupe = false;
  let id = 0;
  const ouvert = await new Promise<string | null>((ok) => {
    const minuterie = window.setTimeout(() => ok(null), 15_000);
    w.onerror = () => {
      window.clearTimeout(minuterie);
      ok(null);
    };
    w.onmessage = (ev: MessageEvent<Message>) => {
      if (ev.data.type === "ouvert") {
        window.clearTimeout(minuterie);
        ok(ev.data.moteur);
      } else if (ev.data.type === "rate") {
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
    if (ev.data.type !== "lu") return;
    const attente = attentes.get(ev.data.id);
    if (attente) {
      attentes.delete(ev.data.id);
      attente(ev.data.brut);
      return;
    }
    occupe = false;
    quand(lectureDe(ev.data.brut), ev.data.ms);
  };
  const lire = (image: ImageBitmap) => {
    id += 1;
    w.postMessage({ type: "lire", id, t: performance.now(), image }, [image]);
    return id;
  };
  return {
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

async function ouvrirSurLEcran(quand: (l: Lecture | null, ms: number) => void, debut: number): Promise<Suivi> {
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
    aPart: false,
    moteur,
    chargement: performance.now() - debut,
    envoyer: (v) => {
      // (sur l'écran, une lecture le bloque : trop lente, on en saute, pour que l'image reste fluide)
      const maintenant = performance.now();
      if (v.readyState < 2 || maintenant - dernierEnvoi < Math.max(30, duree * 2.2)) return;
      dernierEnvoi = maintenant;
      const { b, ms } = lire(v);
      duree = duree + (ms - duree) * 0.2;
      quand(lectureDe(b), ms);
    },
    uneImage: async (c) => lectureDe(lire(c).b),
    fermer: () => lecteur.close?.(),
  };
}
