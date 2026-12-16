/**
 * 😇😈 LA FABRIQUE DE L'ANGE ET DU DÉMON DE CHAQUE INSCRIT — lot AD1, jeu « essentiel » (`docs/univers/ange-demon.md` § 5,
 * maquette et devis https://claude.ai/artifact/V6keUDmrpmtmdUPBzrnNAc, essai accepté par le propriétaire le 16 décembre
 * 2026 sur sa figurine de test).
 *
 * Depuis sa figurine debout sur vert (`<h>/serie/base-vert-debout.png`, faite par la fabrique des rushes) :
 * 1. quatre images de base (≈ 0,067 $ chacune) : l'ange debout, l'ange assis au bord d'un cube vert, le démon debout, le
 *    démon assis ; même visage, même coiffure, MÊME ÂGE que sa figurine ;
 * 2. quatre rushes muets de 3 s en 360p (≈ 0,076 $ chacun) : assis calme (seules les ailes bougent) et assis bouche grande
 *    ouverte, figée (les bulles BD en sortent), pour l'ange et pour le démon.
 * Total ≈ 0,57 $ par personne. Les 12 gestes de chaque côté viendront plus tard, sur un autre accord.
 *
 * RIEN NE SE DÉPENSE SANS ACCORD : seule la page de l'administrateur lance la fabrique (la marque
 * `<h>/serie/ange-demon-demande.json`), une figurine à la fois ; chaque passage, demandé par la page, avance ce qui manque.
 * Google seulement (pas de secours chez Hailuo) ; trois ratés de suite arrêtent un rush jusqu'à « ↺ ».
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, signer } from "./ma-figurine-serveur";
import { STYLE_VERT, VERT_UNI, imageDeBase } from "./rushes-serveur";
import { cleGoogle, commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import type { MonAngeDemon } from "./fil-videos";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const dossier = (h: string) => `${h}/serie`;
const MARQUE = "ange-demon-demande.json";
const DEBOUT = "base-vert-debout.png";
const ECHECS_MAX = 3;
const EN_MEME_TEMPS = 2;

export type Cote = "ange" | "demon";
export const PRIX_ESSENTIEL = { image: 0.067, rush: 0.076, total: 0.57 } as const;

const MEME =
  "Keep EXACTLY the same face, same hairstyle, same skin colour, same body proportions and the SAME APPARENT AGE as the figurine in the image (a child stays a child, a teenager stays a teenager, an adult stays an adult, a senior stays a senior): we recognise the person at first glance. Same glossy 3D vinyl toy render, big head and small body. Family-friendly and fully dressed.";
const TENUE: Record<Cote, string> = {
  ange: "Transform this exact figurine into a small ANGEL version of itself: a white and gold outfit (a white hoodie or tunic with golden trims, light trousers, golden sneakers), large white feathered wings on its back, a golden halo floating just above its head, soft warm light, a kind gentle smile.",
  demon:
    "Transform this exact figurine into a small DEVIL version of itself: a black and red outfit, its skin keeps its natural colour, curved dark-red horns on its head, small bat wings on its back, a long thin tail ending in an arrow tip, a mischievous half smile.",
};
const POSE_DEBOUT = `Standing on its small legs, full body visible from head to shoes, facing the camera, arms by its sides. NO furniture, no floor, no room. ${VERT_UNI} The figurine fills two thirds of the frame height, centered. Vertical 9:16 picture.`;
const POSE_ASSIS = `Same exact character as in the image (same face, hair, age, outfit, wings, halo or horns and tail), now SITTING on the front edge of a simple cube at knee height, legs dangling down in front of it, hands resting on its knees, relaxed, seen from the front. The cube is painted exactly the same pure chroma-key green as the background, so it is invisible. Full body visible from head to shoes. No floor, no shadow, nothing else in the frame. ${VERT_UNI} Vertical 9:16 picture.`;

/** Les quatre images de base, dans l'ordre où elles se font (l'assise part de la debout du même côté). */
export const BASES_ANGE_DEMON = [
  { cle: "ange-debout", cote: "ange", depart: DEBOUT, consigne: `${TENUE.ange} ${MEME} ${POSE_DEBOUT}` },
  { cle: "ange-cube", cote: "ange", depart: "base-vert-ange-debout.png", consigne: POSE_ASSIS },
  { cle: "demon-debout", cote: "demon", depart: DEBOUT, consigne: `${TENUE.demon} ${MEME} ${POSE_DEBOUT}` },
  { cle: "demon-cube", cote: "demon", depart: "base-vert-demon-debout.png", consigne: POSE_ASSIS },
] as const;
const fichierBase = (cle: string) => `base-vert-${cle}.png`;

const AILES: Record<Cote, string> = { ange: "its white feathered wings flutter slowly", demon: "its small bat wings flutter slowly and its tail sways" };
/** Les quatre rushes du jeu essentiel, assis sur le cube vert. */
export const RUSHES_ANGE_DEMON = (["ange", "demon"] as const).flatMap((cote) => [
  {
    cle: `${cote}-assis-calme`,
    nom: `${cote === "ange" ? "😇" : "😈"} assis calme`,
    cote,
    base: `${cote}-cube`,
    consigne: `Seated on the edge of the invisible green cube, legs dangling, the figurine stays calm and still, breathing softly and blinking; only ${AILES[cote]}. It does not speak, it does not move its arms.`,
  },
  {
    cle: `${cote}-assis-bouche`,
    nom: `${cote === "ange" ? "😇" : "😈"} assis bouche ouverte`,
    cote,
    base: `${cote}-cube`,
    consigne: `Seated on the edge of the invisible green cube, legs dangling, the figurine opens its mouth VERY wide as if shouting, then KEEPS its mouth wide open and frozen until the end of the shot (no lip movement after it opens); ${AILES[cote]}.`,
  },
]);

const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));

export type EtatAngeDemon = {
  lance: boolean;
  /** (sa figurine debout sur vert : sans elle, rien à lancer) */
  sansDebout?: boolean;
  bases: { cle: string; image?: string }[];
  rushes: { cle: string; nom: string; video?: string; enCours?: { progres?: number }; erreur?: string; arrete?: boolean }[];
  faits: number;
  total: number;
};

/** 📋 Où en est son ange et son démon (adresses signées une heure). */
export async function etatAngeDemon(supabase: Supabase, h: string): Promise<EtatAngeDemon> {
  const noms = await depotDans(supabase, dossier(h))
    .lister()
    .catch(() => [] as string[]);
  const bases = await Promise.all(BASES_ANGE_DEMON.map(async (b) => ({ cle: b.cle, ...(noms.includes(fichierBase(b.cle)) ? { image: await signer(supabase, `${dossier(h)}/${fichierBase(b.cle)}`) } : {}) })));
  const rushes = await Promise.all(
    RUSHES_ANGE_DEMON.map(async (r) => {
      const d = depotDans(supabase, `${dossier(h)}/${r.cle}`);
      const l = await d.lister().catch(() => [] as string[]);
      if (l.includes("video.mp4")) return { cle: r.cle, nom: r.nom, video: await signer(supabase, `${dossier(h)}/${r.cle}/video.mp4`) };
      const c = l.includes("video.json") ? json(await d.lire("video.json").catch(() => null)) : {};
      const rate = l.includes("rate.json") ? json(await d.lire("rate.json").catch(() => null)) : {};
      return {
        cle: r.cle,
        nom: r.nom,
        ...(s(c.id) ? { enCours: typeof c.progres === "number" ? { progres: c.progres } : {} } : {}),
        ...(s(rate.pourquoi) ? { erreur: s(rate.pourquoi), arrete: Number(rate.n) >= ECHECS_MAX } : {}),
      };
    }),
  );
  const faits = bases.filter((b) => b.image).length + rushes.filter((r) => r.video).length;
  return { lance: noms.includes(MARQUE), ...(noms.includes(DEBOUT) ? {} : { sansDebout: true }), bases, rushes, faits, total: bases.length + rushes.length };
}

/** ▶ L'administrateur lance la fabrique (la marque) ; puis chaque passage avance d'un cran. */
export async function lancerAngeDemon(supabase: Supabase, h: string): Promise<{ erreur?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  if (!noms.includes(DEBOUT)) return { erreur: "Fais d’abord sa figurine debout sur vert (la fabrique des rushes, plus haut)." };
  if (!noms.includes(MARQUE)) await racine.ecrire(MARQUE, enJson({ le: new Date().toISOString(), jeu: "essentiel" }), "application/json");
  return {};
}

/**
 * 🛠️ UN PASSAGE : d'abord les images de base (une par passage), puis les rushes (deux commandés à la fois au plus, ceux
 * en cours suivis).
 */
export async function avancerAngeDemon(supabase: Supabase, h: string): Promise<{ fait?: string; erreur?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  if (!cleGoogle()) return { erreur: "Le moteur de Google n’est pas branché ici (GEMINI_VIDEO_API_KEY)." };
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  if (!noms.includes(MARQUE)) return { erreur: "Pas lancée : touche « Lancer »." };
  // 1. les images de base
  for (const b of BASES_ANGE_DEMON) {
    if (noms.includes(fichierBase(b.cle))) continue;
    const ref = await racine.lire(b.depart);
    if (!ref) return { erreur: `L’image de départ de « ${b.cle} » est introuvable : refais-la.` };
    const im = await imageDeBase(ref, b.consigne);
    if ("erreur" in im) return { erreur: im.erreur };
    await racine.ecrire(fichierBase(b.cle), im, "image/png");
    return { fait: `base ${b.cle}` };
  }
  // 2. les rushes
  const vus = await Promise.all(
    RUSHES_ANGE_DEMON.map(async (r) => {
      const d = depotDans(supabase, `${dossier(h)}/${r.cle}`);
      const l = await d.lister().catch(() => [] as string[]);
      const commande = l.includes("video.json") ? json(await d.lire("video.json").catch(() => null)) : {};
      const rate = l.includes("rate.json") ? json(await d.lire("rate.json").catch(() => null)) : {};
      return { r, d, fait: l.includes("video.mp4"), commande, echecs: Number(rate.n) || 0 };
    }),
  );
  const erreurs: string[] = [];
  const rater = async (v: (typeof vus)[number], pourquoi: string) => {
    erreurs.push(`${v.r.nom} : ${pourquoi}`);
    await v.d.ecrire("rate.json", enJson({ n: v.echecs + 1, pourquoi, le: new Date().toISOString() }), "application/json");
  };
  let enCours = 0;
  let faits = 0;
  await Promise.all(
    vus
      .filter((v) => !v.fait && s(v.commande.id))
      .map(async (v) => {
        const suite = await suivreChezGoogle(v.d, s(v.commande.id), s(v.commande.le));
        if ("erreur" in suite) return rater(v, suite.erreur);
        if ("progres" in suite) {
          enCours += 1;
          return v.d.ecrire("video.json", enJson({ ...v.commande, progres: suite.progres }), "application/json");
        }
        faits += 1;
        await v.d.ecrire("fond.json", enJson({ fond: "vert" }), "application/json");
        await v.d.effacer("video.json").catch(() => undefined);
        await v.d.effacer("rate.json").catch(() => undefined);
      }),
  );
  const aCommander = vus.filter((v) => !v.fait && !s(v.commande.id) && v.echecs < ECHECS_MAX).slice(0, Math.max(0, EN_MEME_TEMPS - enCours));
  let commandees = 0;
  await Promise.all(
    aCommander.map(async (v) => {
      const base = await racine.lire(fichierBase(v.r.base));
      if (!base) return rater(v, "image de base illisible");
      const image = await sharp(base).resize(720, 1280, { fit: "cover" }).png().toBuffer();
      const c = await commanderUneVideoGoogle(`${STYLE_VERT}\nAction: ${v.r.consigne}`, image, { resolution: "360p", secondes: 3, boucle: false });
      if ("erreur" in c) return rater(v, c.erreur);
      commandees += 1;
      await v.d.ecrire("video.json", enJson({ id: c.id, le: new Date().toISOString(), modele: c.modele, moteur: "google", fond: "vert" }), "application/json");
    }),
  );
  if (erreurs.length && !faits && !commandees && !enCours) return { erreur: erreurs.join(" · ") };
  return { fait: [faits ? `${faits} faite(s)` : "", commandees ? `${commandees} commandée(s)` : "", enCours ? `${enCours} en cours` : ""].filter(Boolean).join(", ") || "rien à faire" };
}

/** ↺ Refaire une image de base (et l'assise qui en part, et leurs rushes) ou un rush. */
export async function refaireAngeDemon(supabase: Supabase, h: string, quoi: unknown): Promise<{ erreur?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  const q = s(quoi);
  const racine = depotDans(supabase, dossier(h));
  const effacerRush = async (cle: string) => {
    const d = depotDans(supabase, `${dossier(h)}/${cle}`);
    await Promise.all(["video.mp4", "video.json", "rate.json", "fond.json"].map((n) => d.effacer(n).catch(() => undefined)));
  };
  const b = BASES_ANGE_DEMON.find((x) => x.cle === q);
  if (b) {
    const bases = b.cle.endsWith("-debout") ? [b.cle, `${b.cote}-cube`] : [b.cle];
    await Promise.all(bases.map((x) => racine.effacer(fichierBase(x)).catch(() => undefined)));
    await Promise.all(RUSHES_ANGE_DEMON.filter((r) => bases.includes(r.base)).map((r) => effacerRush(r.cle)));
    return {};
  }
  if (!RUSHES_ANGE_DEMON.some((r) => r.cle === q)) return { erreur: "Quel rush ?" };
  await effacerRush(q);
  return {};
}

/**
 * 😇😈 (lot QS4) Mon ange et mon démon, pour le rebord des vidéos et la question de sortie : leurs rushes assis (adresses
 * signées un jour), seulement si les deux « calme » sont faits ; sinon `null` (ma figurine tient les deux côtés).
 */
export async function monAngeEtMonDemon(supabase: Supabase, h: string): Promise<MonAngeDemon | null> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return null;
  const lire = async (cle: string) => {
    const l = await depotDans(supabase, `${dossier(h)}/${cle}`)
      .lister()
      .catch(() => [] as string[]);
    if (!l.includes("video.mp4")) return null;
    const video = await signer(supabase, `${dossier(h)}/${cle}/video.mp4`, 86_400).catch(() => "");
    return video ? { video, vert: true as const } : null;
  };
  const [ac, ab, dc, db] = await Promise.all(["ange-assis-calme", "ange-assis-bouche", "demon-assis-calme", "demon-assis-bouche"].map(lire));
  if (!ac || !dc) return null;
  return { ange: { calme: ac, ...(ab ? { bouche: ab } : {}) }, demon: { calme: dc, ...(db ? { bouche: db } : {}) } };
}
