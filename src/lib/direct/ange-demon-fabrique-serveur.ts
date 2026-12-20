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
 * La page de l'administrateur lance la fabrique (la marque `<h>/serie/ange-demon-demande.json`) ; chaque passage avance
 * ce qui manque. Google seulement (pas de secours chez Hailuo) ; trois ratés de suite arrêtent un rush jusqu'à « ↺ ».
 *
 * 🤖 (lot AD7, accord du propriétaire le 16 décembre 2026 : « Tout seuls, 10 par jour max ») pour les NOUVEAUX inscrits
 * (figurine prête après `DEPART_AUTO`), la fabrique part toute seule, et c'est son téléphone qui la fait avancer pendant
 * qu'il est dans Découvrir ou dans Figurines (au plus un passage toutes les 20 s, aucune tâche planifiée).
 * 🐞 (l'audit du 18 décembre 2026, B16 : le propriétaire a choisi « Fabriquer pour tous ») plus de plafond par jour :
 * chaque nouvel inscrit a son Ange et son Démon (≈ 0,57 $ chacun). `PAR_JOUR` à `null` ; le compte du jour reste tenu. Sans sa figurine debout sur vert, les images debout partent de sa figurine assise.
 *
 * 🚶 (jeu « balade », maquette https://claude.ai/artifact/45hPi3HdkFF4hjTogpFuFh validée le 17 décembre 2026 avec l'essai
 * ≈ 0,44 $) pour « Une balade » de ＋ Créer : l'ange et le démon MARCHENT dans la rue qu'on filme. Depuis leurs images
 * debout du jeu essentiel : 2 images debout bouche grande ouverte (il s'arrête pour parler) et 4 rushes (marche sur place
 * de face, en boucle sans couture ; marche de dos, après un demi-tour au début). Lancé par l'administrateur seulement
 * (pas de départ automatique).
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, signer, telecharger } from "./ma-figurine-serveur";
import { cheminFigurineAssise } from "./calques-figurine-serveur";
import { STYLE_VERT, VERT_UNI, imageDeBase } from "./rushes-serveur";
import { cleGoogle, commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import type { MonAngeDemon } from "./fil-videos";
import { ASSISE_DANS_LE_RUSH, MARGE_AILES, margeValide } from "./photo-commentee";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const dossier = (h: string) => `${h}/serie`;
const MARQUE = "ange-demon-demande.json";
const DEBOUT = "base-vert-debout.png";
const ECHECS_MAX = 3;
const EN_MEME_TEMPS = 2;
/** 🤖 (AD7) seulement ceux dont la figurine est prête après ce moment (le jour de l'accord) */
export const DEPART_AUTO = "2026-12-16T18:00:00Z";
/** 🤖 (AD7) au plus tant de nouveaux départs automatiques par jour (heure de Paris) ; `null` : sans plafond (B16, 18/12) */
export const PAR_JOUR: number | null = null;
const COMPTE_DU_JOUR = { dossier: "_fabrique", nom: "ange-demon-jour.json" };
const PASSAGE = "_passage-ange-demon.json";
const ECART_PASSAGES = 20_000;

export type Cote = "ange" | "demon";
export const PRIX_ESSENTIEL = { image: 0.067, rush: 0.076, total: 0.57 } as const;
/** 🚶 Les deux jeux : « essentiel » (assis, lot AD1) et « balade » (debout qui marche, « Une balade »). */
export type Jeu = "essentiel" | "balade";
export const PRIX_BALADE = { image: 0.067, rush: 0.076, total: 0.44 } as const;
const MARQUE_BALADE = "ange-demon-balade-demande.json";
type Base = { readonly cle: string; readonly cote: Cote; readonly depart: string; readonly consigne: string };
type Rush = { readonly cle: string; readonly nom: string; readonly cote: Cote; readonly base: string; readonly consigne: string; readonly boucle?: boolean };

const MEME =
  "Keep EXACTLY the same face, same hairstyle, same skin colour, same body proportions and the SAME APPARENT AGE as the figurine in the image (a child stays a child, a teenager stays a teenager, an adult stays an adult, a senior stays a senior): we recognise the person at first glance. Same glossy 3D vinyl toy render, big head and small body. Family-friendly and fully dressed.";
const TENUE: Record<Cote, string> = {
  ange: "Transform this exact figurine into a small ANGEL version of itself: a white and gold outfit (a white hoodie or tunic with golden trims, light trousers, golden sneakers), large white feathered wings on its back, a golden halo floating just above its head, soft warm light, a kind gentle smile.",
  demon:
    "Transform this exact figurine into a small DEVIL version of itself: a black and red outfit, its skin keeps its natural colour, curved dark-red horns on its head, small bat wings on its back, a long thin tail ending in an arrow tip, a mischievous half smile.",
};
const POSE_DEBOUT = `Standing on its small legs, full body visible from head to shoes, facing the camera, arms by its sides. NO furniture, no floor, no room. ${VERT_UNI} The figurine fills two thirds of the frame height, centered. Vertical 9:16 picture.`;
const POSE_ASSIS = `Same exact character as in the image (same face, hair, age, outfit, wings, halo or horns and tail), now SITTING on the front edge of a simple cube at knee height, legs dangling down in front of it, hands resting on its knees, relaxed, seen from the front. The cube is painted exactly the same pure chroma-key green as the background, so it is invisible. Full body visible from head to shoes. The character with its wings fills only about half of the frame height, centered, with wide empty green margins on the left and on the right, so that the wings stay fully inside the frame even when they open wide. No floor, no shadow, nothing else in the frame. ${VERT_UNI} Vertical 9:16 picture.`;

/** Les quatre images de base, dans l'ordre où elles se font (l'assise part de la debout du même côté). */
export const BASES_ANGE_DEMON: readonly Base[] = [
  { cle: "ange-debout", cote: "ange", depart: DEBOUT, consigne: `${TENUE.ange} ${MEME} ${POSE_DEBOUT}` },
  { cle: "ange-cube", cote: "ange", depart: "base-vert-ange-debout.png", consigne: POSE_ASSIS },
  { cle: "demon-debout", cote: "demon", depart: DEBOUT, consigne: `${TENUE.demon} ${MEME} ${POSE_DEBOUT}` },
  { cle: "demon-cube", cote: "demon", depart: "base-vert-demon-debout.png", consigne: POSE_ASSIS },
];
const fichierBase = (cle: string) => `base-vert-${cle}.png`;

// (17 décembre 2026 : en s'ouvrant, les ailes sortaient du cadre et paraissaient coupées ; elles restent dedans)
const AILES: Record<Cote, string> = { ange: "its white feathered wings flutter slowly, always staying fully inside the frame", demon: "its small bat wings flutter slowly, always staying fully inside the frame, and its tail sways" };
/** Les quatre rushes du jeu essentiel, assis sur le cube vert. */
export const RUSHES_ANGE_DEMON: readonly Rush[] = (["ange", "demon"] as const).flatMap((cote): Rush[] => [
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

const BOUCHE_DEBOUT = `Same exact character as in the image (same face, hair, age, outfit, wings, halo or horns and tail), standing, facing the camera, now with its mouth opened VERY wide as if shouting, eyebrows raised, arms by its sides. Full body visible from head to shoes. NO furniture, no floor, no room. ${VERT_UNI} The figurine fills two thirds of the frame height, centered. Vertical 9:16 picture.`;
/** 🚶 Les deux images du jeu « balade » : debout, bouche grande ouverte (les bulles BD en sortent quand il s'arrête). */
export const BASES_BALADE: readonly Base[] = [
  { cle: "ange-bouche-debout", cote: "ange", depart: "base-vert-ange-debout.png", consigne: BOUCHE_DEBOUT },
  { cle: "demon-bouche-debout", cote: "demon", depart: "base-vert-demon-debout.png", consigne: BOUCHE_DEBOUT },
];
/** 🚶 Les quatre rushes du jeu « balade » : il marche SUR PLACE (c'est le téléphone qui le fait avancer dans l'image). */
export const RUSHES_BALADE: readonly Rush[] = (["ange", "demon"] as const).flatMap((cote): Rush[] => [
  {
    cle: `${cote}-marche`,
    nom: `${cote === "ange" ? "😇" : "😈"} marche`,
    cote,
    base: `${cote}-debout`,
    boucle: true,
    consigne: `The figurine walks ON THE SPOT, as on an invisible treadmill, facing the camera: a natural, ${cote === "ange" ? "calm and light" : "swaggering"} walking cycle, legs stepping and arms swinging, ${AILES[cote]}. It stays at exactly the same place and the same size in the frame for the whole shot, it never comes closer. It does not speak.`,
  },
  {
    cle: `${cote}-dos`,
    nom: `${cote === "ange" ? "😇" : "😈"} de dos`,
    cote,
    base: `${cote}-debout`,
    boucle: false,
    consigne: `In the first half second the figurine turns around so that we see its BACK (${cote === "ange" ? "its white feathered wings and the halo above its head" : "its small bat wings, its horns from behind and its long tail"}), then walks ON THE SPOT with its back to the camera until the end, as on an invisible treadmill: a natural walking cycle, legs stepping and arms swinging, ${AILES[cote]}. It stays at the same place and the same size in the frame, it never walks away into the distance.`,
  },
]);
const JEUX: Record<Jeu, { marque: string; bases: readonly Base[]; rushes: readonly Rush[] }> = {
  essentiel: { marque: MARQUE, bases: BASES_ANGE_DEMON, rushes: RUSHES_ANGE_DEMON },
  balade: { marque: MARQUE_BALADE, bases: BASES_BALADE, rushes: RUSHES_BALADE },
};
const jeuDe = (v: unknown): Jeu => (v === "balade" ? "balade" : "essentiel");
/** (la balade part des images debout du jeu essentiel) */
const DEBOUTS_ESSENTIELS = ["base-vert-ange-debout.png", "base-vert-demon-debout.png"];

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
  /** (ni sa figurine debout sur vert, ni sa figurine assise : rien à lancer) */
  sansDebout?: boolean;
  bases: { cle: string; image?: string }[];
  rushes: { cle: string; nom: string; video?: string; enCours?: { progres?: number }; erreur?: string; arrete?: boolean }[];
  faits: number;
  total: number;
};

/** 📋 Où en est son ange et son démon (adresses signées une heure). */
export async function etatAngeDemon(supabase: Supabase, h: string, jeu: Jeu = "essentiel"): Promise<EtatAngeDemon> {
  const J = JEUX[jeuDe(jeu)];
  const noms = await depotDans(supabase, dossier(h))
    .lister()
    .catch(() => [] as string[]);
  const bases = await Promise.all(J.bases.map(async (b) => ({ cle: b.cle, ...(noms.includes(fichierBase(b.cle)) ? { image: await signer(supabase, `${dossier(h)}/${fichierBase(b.cle)}`) } : {}) })));
  const rushes = await Promise.all(
    J.rushes.map(async (r) => {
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
  const depart =
    jeu === "balade" ? DEBOUTS_ESSENTIELS.every((n) => noms.includes(n)) : noms.includes(DEBOUT) || Boolean(await cheminFigurineAssise(supabase, h).catch(() => null));
  return { lance: noms.includes(J.marque), ...(depart ? {} : { sansDebout: true }), bases, rushes, faits, total: bases.length + rushes.length };
}

/** ▶ L'administrateur lance la fabrique (la marque) ; puis chaque passage avance d'un cran. */
export async function lancerAngeDemon(supabase: Supabase, h: string, jeu: Jeu = "essentiel"): Promise<{ erreur?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  if (jeu === "balade") {
    if (!DEBOUTS_ESSENTIELS.every((n) => noms.includes(n))) return { erreur: "Fais d’abord son Ange et son Démon debout (jeu essentiel, au-dessus)." };
    if (!noms.includes(MARQUE_BALADE)) await racine.ecrire(MARQUE_BALADE, enJson({ le: new Date().toISOString(), jeu: "balade" }), "application/json");
    return {};
  }
  if (!noms.includes(DEBOUT) && !(await cheminFigurineAssise(supabase, h).catch(() => null))) return { erreur: "Il n’a pas encore son Mini-moi." };
  if (!noms.includes(MARQUE)) await racine.ecrire(MARQUE, enJson({ le: new Date().toISOString(), jeu: "essentiel" }), "application/json");
  return {};
}

/**
 * 😇😈 L'image assise rapetissée à `k` autour de son assise (le milieu, à `ASSISE_DANS_LE_RUSH` de la hauteur), posée sur
 * le même vert : le rush qui en part laisse de la place aux ailes. `RushEnBoucle` l'agrandit d'autant à l'écran.
 */
export async function baseAvecMarge(base: Buffer, k: number): Promise<Buffer> {
  const [L, H] = [720, 1280];
  const plein = await sharp(base).resize(L, H, { fit: "cover" }).removeAlpha().raw().toBuffer();
  // (le vert du fond : le coin en haut à gauche)
  const vert = { r: plein[0], g: plein[1], b: plein[2] };
  const [l, h] = [Math.round(L * k), Math.round(H * k)];
  const petit = await sharp(plein, { raw: { width: L, height: H, channels: 3 } }).resize(l, h).png().toBuffer();
  return sharp({ create: { width: L, height: H, channels: 3, background: vert } })
    .composite([{ input: petit, left: Math.round((L - l) / 2), top: Math.round(ASSISE_DANS_LE_RUSH * (H - h)) }])
    .png()
    .toBuffer();
}

/** L'image d'où partent les images debout : sa figurine debout sur vert, sinon sa figurine assise. */
async function imageDeDepart(supabase: Supabase, h: string, noms: string[]): Promise<Buffer | null> {
  if (noms.includes(DEBOUT)) return depotDans(supabase, dossier(h)).lire(DEBOUT);
  const assise = await cheminFigurineAssise(supabase, h).catch(() => null);
  return assise ? telecharger(supabase, assise) : null;
}

/**
 * 🛠️ UN PASSAGE : d'abord les images de base (une par passage), puis les rushes (deux commandés à la fois au plus, ceux
 * en cours suivis).
 */
export async function avancerAngeDemon(supabase: Supabase, h: string, jeu: Jeu = "essentiel"): Promise<{ fait?: string; erreur?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  const J = JEUX[jeuDe(jeu)];
  if (!cleGoogle()) return { erreur: "Le moteur de Google n’est pas branché ici (GEMINI_VIDEO_API_KEY)." };
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  if (!noms.includes(J.marque)) return { erreur: "Pas lancée : touche « Lancer »." };
  // 1. les images de base
  for (const b of J.bases) {
    if (noms.includes(fichierBase(b.cle))) continue;
    const ref = b.depart === DEBOUT ? await imageDeDepart(supabase, h, noms) : await racine.lire(b.depart);
    if (!ref) return { erreur: `L’image de départ de « ${b.cle} » est introuvable : refais-la.` };
    const im = await imageDeBase(ref, b.consigne);
    if ("erreur" in im) return { erreur: im.erreur };
    await racine.ecrire(fichierBase(b.cle), im, "image/png");
    return { fait: `base ${b.cle}` };
  }
  // 2. les rushes
  const vus = await Promise.all(
    J.rushes.map(async (r) => {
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
        const marge = margeValide(v.commande.marge);
        await v.d.ecrire("fond.json", enJson({ fond: "vert", ...(marge ? { marge } : {}) }), "application/json");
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
      // (😇😈 20 décembre 2026 : les assis sont rapetissés autour de leur assise, pour que les ailes tiennent dans le cadre)
      const marge = jeu === "essentiel" ? MARGE_AILES : undefined;
      const image = marge ? await baseAvecMarge(base, marge) : await sharp(base).resize(720, 1280, { fit: "cover" }).png().toBuffer();
      const c = await commanderUneVideoGoogle(`${STYLE_VERT}\nAction: ${v.r.consigne}`, image, { resolution: "360p", secondes: 3, boucle: v.r.boucle ?? false });
      if ("erreur" in c) return rater(v, c.erreur);
      commandees += 1;
      await v.d.ecrire("video.json", enJson({ id: c.id, le: new Date().toISOString(), modele: c.modele, moteur: "google", fond: "vert", ...(marge ? { marge } : {}) }), "application/json");
    }),
  );
  if (erreurs.length && !faits && !commandees && !enCours) return { erreur: erreurs.join(" · ") };
  return { fait: [faits ? `${faits} faite(s)` : "", commandees ? `${commandees} commandée(s)` : "", enCours ? `${enCours} en cours` : ""].filter(Boolean).join(", ") || "rien à faire" };
}

/** ↺ Refaire une image de base (et l'assise qui en part, et leurs rushes) ou un rush. */
export async function refaireAngeDemon(supabase: Supabase, h: string, quoi: unknown, jeu: Jeu = "essentiel"): Promise<{ erreur?: string }> {
  const J = JEUX[jeuDe(jeu)];
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  const q = s(quoi);
  const racine = depotDans(supabase, dossier(h));
  const effacerRush = async (cle: string) => {
    const d = depotDans(supabase, `${dossier(h)}/${cle}`);
    await Promise.all(["video.mp4", "video.json", "rate.json", "fond.json"].map((n) => d.effacer(n).catch(() => undefined)));
  };
  const b = J.bases.find((x) => x.cle === q);
  if (b) {
    const bases = b.cle === `${b.cote}-debout` ? [b.cle, `${b.cote}-cube`] : [b.cle];
    await Promise.all(bases.map((x) => racine.effacer(fichierBase(x)).catch(() => undefined)));
    await Promise.all(J.rushes.filter((r) => bases.includes(r.base)).map((r) => effacerRush(r.cle)));
    return {};
  }
  if (!J.rushes.some((r) => r.cle === q)) return { erreur: "Quel rush ?" };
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
    const [video, fond] = await Promise.all([
      signer(supabase, `${dossier(h)}/${cle}/video.mp4`, 86_400).catch(() => ""),
      l.includes("fond.json") ? depotDans(supabase, `${dossier(h)}/${cle}`).lire("fond.json").then(json).catch(() => ({}) as Record<string, unknown>) : ({} as Record<string, unknown>),
    ]);
    const marge = margeValide(fond.marge);
    return video ? { video, vert: true as const, ...(marge ? { marge } : {}) } : null;
  };
  const [ac, ab, dc, db] = await Promise.all(["ange-assis-calme", "ange-assis-bouche", "demon-assis-calme", "demon-assis-bouche"].map(lire));
  if (!ac || !dc) return null;
  return { ange: { calme: ac, ...(ab ? { bouche: ab } : {}) }, demon: { calme: dc, ...(db ? { bouche: db } : {}) } };
}

/** 🚶 (lot AB2) Ses rushes de balade tournés (adresses signées un jour), pour « Une balade » de ＋ Créer. */
export async function mesRushesBalade(supabase: Supabase, h: string): Promise<{ cle: string; video: string; vert: true }[]> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return [];
  const l = await Promise.all(
    RUSHES_BALADE.map(async (r) => {
      const noms = await depotDans(supabase, `${dossier(h)}/${r.cle}`)
        .lister()
        .catch(() => [] as string[]);
      if (!noms.includes("video.mp4")) return null;
      const video = await signer(supabase, `${dossier(h)}/${r.cle}/video.mp4`, 86_400).catch(() => "");
      return video ? { cle: r.cle, video, vert: true as const } : null;
    }),
  );
  return l.filter((x): x is NonNullable<typeof x> => Boolean(x));
}

/** 💬 (lot AB3) Ses deux images debout bouche grande ouverte (sur vert, adresses signées un jour) : il débarque ainsi. */
export async function mesBouchesBalade(supabase: Supabase, h: string): Promise<Partial<Record<Cote, string>>> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return {};
  const noms = await depotDans(supabase, dossier(h))
    .lister()
    .catch(() => [] as string[]);
  const l = await Promise.all(
    BASES_BALADE.map(async (b) => [b.cote, noms.includes(fichierBase(b.cle)) ? await signer(supabase, `${dossier(h)}/${fichierBase(b.cle)}`, 86_400).catch(() => "") : ""] as const),
  );
  return Object.fromEntries(l.filter(([, u]) => u));
}

/** Le jour à Paris (AAAA-MM-JJ). */
const jourDeParis = (d = new Date()) => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export type OuEnEstMonAngeDemon = "fait" | "en-cours" | "attente" | "sans";

/**
 * 🤖 (lot AD7) Demandé par son téléphone pendant qu'il est dans Découvrir :
 * - `fait` : ses quatre rushes sont tournés (plus rien à demander) ;
 * - `en-cours` : sa fabrique est lancée et vient d'avancer (ou a avancé il y a moins de 20 s) — redemander plus tard ;
 * - `attente` : le plafond du jour est atteint, ou un rush est arrêté après trois ratés — redemander un autre jour ;
 * - `sans` : rien pour lui (inscrit avant `DEPART_AUTO`, pas de figurine, moteur absent).
 */
export async function avancerMonAngeDemon(supabase: Supabase, h: string): Promise<OuEnEstMonAngeDemon> {
  if (!/^[0-9a-f-]{36}$/i.test(h) || !cleGoogle()) return "sans";
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  const vus = await Promise.all(
    RUSHES_ANGE_DEMON.map(async (r) => {
      const d = depotDans(supabase, `${dossier(h)}/${r.cle}`);
      const l = await d.lister().catch(() => [] as string[]);
      if (l.includes("video.mp4")) return { fait: true, arrete: false };
      const rate = l.includes("rate.json") ? json(await d.lire("rate.json").catch(() => null)) : {};
      return { fait: false, arrete: Number(rate.n) >= ECHECS_MAX };
    }),
  );
  if (vus.every((v) => v.fait)) return "fait";
  if (vus.some((v) => v.arrete)) return "attente";
  if (!noms.includes(MARQUE)) {
    // seulement les nouveaux inscrits, avec leur figurine
    const { data } = await supabase.from("clik_ma_figurine").select("prete_le").eq("habitant_id", h).maybeSingle();
    const prete = s((data as { prete_le?: string } | null)?.prete_le);
    if (!prete || Date.parse(prete) < Date.parse(DEPART_AUTO)) return "sans";
    if (!noms.includes(DEBOUT) && !(await cheminFigurineAssise(supabase, h).catch(() => null))) return "sans";
    // le plafond du jour
    const compte = depotDans(supabase, COMPTE_DU_JOUR.dossier);
    const jour = jourDeParis();
    const lu = json(await compte.lire(COMPTE_DU_JOUR.nom).catch(() => null));
    const n = s(lu.jour) === jour ? Number(lu.n) || 0 : 0;
    if (PAR_JOUR != null && n >= PAR_JOUR) return "attente";
    await compte.ecrire(COMPTE_DU_JOUR.nom, enJson({ jour, n: n + 1 }), "application/json");
    await racine.ecrire(MARQUE, enJson({ le: new Date().toISOString(), jeu: "essentiel", auto: true }), "application/json");
  }
  // au plus un passage toutes les 20 s
  const dernier = Date.parse(s(json(await racine.lire(PASSAGE).catch(() => null)).le)) || 0;
  if (Date.now() - dernier < ECART_PASSAGES) return "en-cours";
  await racine.ecrire(PASSAGE, enJson({ le: new Date().toISOString() }), "application/json");
  await avancerAngeDemon(supabase, h).catch(() => undefined);
  return "en-cours";
}

/** 😇😈 (lot AD3) Ce que « Mes deux côtés » montre : sans les erreurs de la fabrique (elles restent à l'administrateur). */
export type MesDeuxCotes =
  | { etat: "prets"; debout: Record<Cote, string | null>; rushes: MonAngeDemon }
  | { etat: "fabrication"; faits: number; total: number; deja: string[] }
  | { etat: "pas" };

export async function mesDeuxCotes(supabase: Supabase, h: string): Promise<MesDeuxCotes> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { etat: "pas" };
  const [e, rushes] = await Promise.all([etatAngeDemon(supabase, h), monAngeEtMonDemon(supabase, h)]);
  const image = (cle: string) => e.bases.find((b) => b.cle === cle)?.image ?? null;
  if (rushes) return { etat: "prets", debout: { ange: image("ange-debout"), demon: image("demon-debout") }, rushes };
  if (!e.lance) return { etat: "pas" };
  return { etat: "fabrication", faits: e.faits, total: e.total, deja: e.bases.map((b) => b.image).filter((x): x is string => Boolean(x)) };
}

/** 😇😈 (lot AD4) L'ange et le démon de quelqu'un (gardés dix minutes par serveur) : pour rejouer ses réactions de côté. */
export async function angeDemonDeQuelquun(supabase: Supabase, h: string): Promise<MonAngeDemon | null> {
  const { garde, souvenu } = await import("./memoire-courte");
  return souvenu(`ange-demon:${h}`, garde(10 * 60_000), () => monAngeEtMonDemon(supabase, h));
}
