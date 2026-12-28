/**
 * 🎬 LA FABRIQUE DES RUSHES — la mini-série de la bande, lot MS1 (`docs/univers/mini-serie.md`, décidé le 10 décembre 2026).
 *
 * Une fois par figurine : une image de base (sa figurine assise dans une pièce chaleureuse), une image de base debout,
 * puis DOUZE RUSHES MUETS de 3 s en 360p (≈ 0,076 $ le rush, mesuré) et le BONJOUR en boucle, 4 s en 720p (≈ 0,29 $).
 * Ensuite, les épisodes, les chaînes, les interrogatoires se montent sur le téléphone avec ces rushes : plus rien n'est
 * généré.
 *
 * RIEN NE SE DÉPENSE SANS ACCORD : dans ce lot, seule la page de l'administrateur (`/admin/humain/rushes`) lance la
 * fabrique, pour une figurine à la fois. Le départ automatique à l'inscription viendra quand le propriétaire l'aura vu.
 *
 * Rangé dans `<h>/serie/` : `base-assise.png` (sa figurine assise dans son salon : le bonjour), `base-vert-assise.png`,
 * `base-vert-debout.png` (720 × 1280), puis un dossier par rush (`<h>/serie/<rush>/video.json` — la commande en cours —,
 * `video.mp4`, `rate.json`, `fond.json`). Aucun calcul planifié (Vercel, offre gratuite) : chaque passage, demandé par la
 * page, avance ce qui manque.
 *
 * 🟩 FOND VERT (11 décembre 2026, décidé par le propriétaire après l'essai https://claude.ai/artifact/GyhYNFqmfBwSQ9B8Y8YxVh) :
 * les douze rushes sont tournés sur un fond vert uni, et le téléphone les détoure (`lib/direct/detourage-vert.ts`) pour
 * poser la figurine vivante dans n'importe quel décor (les univers de la scène du jour, un salon pour l'épisode). Un rush
 * tourné ainsi porte `fond.json` (`{ "fond": "vert" }`) ; les rushes tournés avant, dans le salon, restent lisibles tels
 * quels. Le bonjour reste dans son salon (il se regarde en entier, dans « Mon double du jour »).
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { cheminFigurineAssise } from "./calques-figurine-serveur";
import { depotDans, signer, telecharger } from "./ma-figurine-serveur";
import { PACKS } from "./boutique";
import { BASE_LOIN, CLES_RUSHES_DU_LIEU, CONSIGNES_BASES_DU_LIEU, RUSHES_DU_LIEU } from "./rushes-du-lieu";
import { baseGoogle, cleGoogle, commanderUneVideoGoogle, estUneVideo, suivreChezGoogle } from "./pieces-vivantes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

/** Le style commun : la figurine telle quelle, rien d'autre ne parle, aucune écriture. */
const STYLE =
  "A collectible caricature figurine with a big head and a small body (vinyl toy look, glossy 3D render). Keep the figurine EXACTLY as in the image: same face, hair, skin, clothes, proportions. Warm evening light. No voice, no dialogue, no music, no text, no letters. Camera static.";
/** 🟩 Pour les rushes sur fond vert : le fond reste vert uni d'un bout à l'autre, rien n'y entre, la figurine reste dans le cadre. */
export const STYLE_VERT =
  "A collectible caricature figurine with a big head and a small body (vinyl toy look, glossy 3D render). Keep the figurine EXACTLY as in the image: same face, hair, skin, clothes, proportions. The background stays a perfectly flat, uniform pure chroma-key green backdrop for the whole shot: no floor, no shadow, no objects, no camera move. The whole figurine stays inside the frame. No voice, no dialogue, no music, no text, no letters. Camera static.";

export type BaseRush = "assise" | "debout";
export type Rush = {
  cle: string;
  nom: string;
  base: BaseRush;
  consigne: string;
  /** (pour Hailuo, qui garde le sourire de l'image de départ : l'émotion dite plus fort) */
  fort?: string;
};

/**
 * 🎬 Les douze rushes validés le 10 décembre 2026 (six de face, six orientés ou debout), et le bonjour à part.
 * 🟩 (11 décembre 2026) Debout, sauf « se lève et part » : détourés, ils jouent dans les univers de la scène du jour et y
 * entrent (le propriétaire, ce jour-là : la figurine collée dans son fauteuil au milieu de la scène, « c'est moche »).
 */
export const RUSHES: readonly Rush[] = [
  { cle: "hurle", nom: "hurle", base: "debout", fort: "Panicked, terrified face, no smiling.", consigne: "The figurine suddenly screams in panic, hands on its head, then freezes, mouth wide open." },
  { cle: "rit", nom: "rit", base: "debout", consigne: "The figurine bursts out laughing, head thrown back, shoulders shaking, then keeps laughing." },
  { cle: "choc", nom: "choqué", base: "debout", fort: "Shocked face, eyes wide, no smiling.", consigne: "The figurine is shocked by a surprising revelation: eyes wide, mouth drops open, both hands to its cheeks, then freezes in that astonished pose." },
  { cle: "larmes", nom: "pleure de rire", base: "debout", consigne: "The figurine laughs so hard it cries, wiping tears from its eyes, bent forward." },
  { cle: "cache", nom: "se cache", base: "debout", fort: "Embarrassed, no smiling until it peeks.", consigne: "Embarrassed, the figurine hides its face behind both hands, then peeks between its fingers." },
  { cle: "malin", nom: "fait le malin", base: "debout", consigne: "The figurine leans back with a smug, mischievous smile, crosses its arms and raises one eyebrow." },
  { cle: "g34", nom: "parle vers la gauche", base: "debout", consigne: "The figurine turns its head and upper body three quarters toward the LEFT side of the frame and talks animatedly to someone off-screen on the left, gesturing with one hand." },
  { cle: "d34", nom: "accuse vers la droite", base: "debout", fort: "The figurine is ANGRY: its smile disappears, it frowns hard, eyebrows down, jaw clenched, furious face. No smiling at any moment.", consigne: "The figurine turns its head and upper body three quarters toward the RIGHT side of the frame and talks accusingly to someone off-screen on the right, pointing its finger." },
  { cle: "part", nom: "se lève et part", base: "assise", consigne: "The figurine gets up from the armchair, turns around and walks away from the camera into the background; we end up seeing its back." },
  { cle: "marche", nom: "arrive en marchant", base: "debout", consigne: "The figurine walks a few small steps toward the camera, then stops and puts its hands on its hips, looking at the camera with a mischievous smile." },
  { cle: "debout", nom: "parle debout", base: "debout", consigne: "Standing, the figurine turns three quarters toward the RIGHT side of the frame and talks with lively hand gestures to someone off-screen on the right." },
  { cle: "dos", nom: "part de dos", base: "debout", fort: "Disappointed, no smiling.", consigne: "The figurine turns around and walks away into the background with its back to the camera, shaking its head in disbelief." },
];
/**
 * 🎭 (14 décembre 2026, décidé par le propriétaire) LES QUATRE RUSHES SORTIS DES DOUZE : hurle, pleure de rire, part de dos,
 * se lève et part. Ils ne servaient que comme boutons de ＋ Créer et comme second choix de la scène du jour (qui retombe sur
 * `RUSHES_DE_SECOURS`). Ils ne sont plus tournés pour une nouvelle figurine : ils vivent dans le pack « 🎭 Drama » de la
 * boutique. Une figurine qui les a déjà (tournés ou commandés) les garde.
 */
export const RUSHES_SORTIS_DE_LA_BASE: readonly string[] = ["hurle", "larmes", "dos", "part"];
/**
 * 📍 (14 décembre 2026, décidé par le propriétaire) LES RUSHES DU LIEU À LA DEMANDE : les six rushes du lieu et leurs trois
 * images de base (cube, haut, loin) ne se tournent plus d'office. Ils partent à la première ouverture de « Ma vidéo »
 * (la marque `<h>/serie/lieu-demande.json`, posée par `/api/direct/mes-rushes?lieu=1`). Une figurine qui les a déjà les garde.
 */
const MARQUE_LIEU = "lieu-demande.json";
const BASES_DU_LIEU: readonly ImageDeBase[] = ["cube", "haut", "loin"];
/**
 * 👥 LE FACE À FACE (lot PC9, `docs/univers/figurines-photo.md` § 17 ; décidé le 17 décembre 2026 : « à la demande ») :
 * une image de base de profil (assise de côté au bout du cube vert, une jambe dans le vide, l'autre repliée) et un rush
 * « parle de profil », faits seulement quand la personne arrive au deuxième échange d'une conversation (≈ 0,14 $), marqués
 * par `profil-demande.json`. L'autre sens est le même rush joué en miroir.
 */
const MARQUE_PROFIL = "profil-demande.json";
export const RUSH_PROFIL = {
  cle: "profil-parle",
  nom: "👥 parle de profil (face à face)",
  consigne:
    "Camera static, never moves. The figurine stays seated sideways in the same pose (one leg hanging, the other bent with the foot on the green cube), keeps looking to the RIGHT side of the frame and talks warmly to a friend off-screen on the right, with small natural hand gestures, mouth moving as if speaking, nodding and smiling. It never turns toward the camera and never gets up.",
} as const;
const BONJOUR = { cle: "bonjour", nom: "bonjour (en boucle)", consigne: "The figurine smiles warmly at the camera and waves hello with one hand, as if welcoming a friend at its door, then settles back." };
export const CLES_RUSHES = [BONJOUR.cle, ...RUSHES.map((r) => r.cle)];
/**
 * 🛍️ (lot B2 de la boutique, `docs/univers/boutique.md`) Les rushes des packs, debout sur le vert comme les douze : la
 * fabrique les tourne pour qui a acheté le pack (`<h>/boutique/<pack>.json`), après ses douze rushes de base, rangés comme
 * eux (`<h>/serie/<pack>-<rush>/`).
 */
export const RUSHES_DES_PACKS: readonly Rush[] = PACKS.flatMap((p) => p.rushes.map((r) => ({ cle: r.cle, nom: r.nom, base: "debout" as BaseRush, consigne: r.consigne })));
/**
 * ✨ (lot B4 de la boutique) LE SUR MESURE : une demande payée, relue et acceptée par l'administrateur
 * (`<h>/boutique/sm/<sm-xxxxxxxx>.json`, `statut: "accepte"`) devient une image de base (sa figurine debout habillée comme
 * il l'a demandé, `<h>/serie/<sm-…>.png`), puis ses rushes debout avec elle (`<h>/serie/<sm-…>-<rush>/`).
 */
export const ID_SUR_MESURE = /^sm-[a-z0-9]{8}$/;
export type DemandeSurMesure = { id: string; voeu: string; statut: "a-relire" | "accepte" | "refuse"; le: string; session?: string; paiement?: string; rembourse?: boolean };
export const RUSHES_SUR_MESURE = RUSHES.filter((r) => r.base === "debout");
const estUnRushSurMesure = (cle: string) => {
  const m = /^(sm-[a-z0-9]{8})-(.+)$/.exec(cle);
  return Boolean(m && RUSHES_SUR_MESURE.some((r) => r.cle === m[2]));
};
/** ✨ Ses demandes sur mesure (les plus récentes d'abord). */
export async function sesDemandesSurMesure(supabase: Supabase, h: string): Promise<DemandeSurMesure[]> {
  const d = depotDans(supabase, `${h}/boutique/sm`);
  const noms = (await d.lister().catch(() => [] as string[])).filter((n) => ID_SUR_MESURE.test(n.replace(/\.json$/, "")));
  const l = await Promise.all(noms.map(async (n) => json(await d.lire(n).catch(() => null)) as Partial<DemandeSurMesure>));
  return l
    .filter((x): x is DemandeSurMesure => ID_SUR_MESURE.test(s(x.id)) && ["a-relire", "accepte", "refuse"].includes(s(x.statut)))
    .sort((a, b) => s(b.le).localeCompare(s(a.le)));
}
const CONSIGNE_SUR_MESURE = (voeu: string) =>
  `Transform this exact figurine according to the customer's wish (written in French): « ${voeu} ». Change its outfit, accessories or look to match the wish. Keep the same face, hair, skin and proportions, standing on its small legs, full body visible from head to shoes, facing the camera, arms by its sides. NO furniture, no floor, no room. ${VERT_UNI} The figurine fills two thirds of the frame height, centered. Vertical 9:16 picture.`;
const estUnRush = (cle: string) => cle === RUSH_PROFIL.cle || CLES_RUSHES.includes(cle) || CLES_RUSHES_DU_LIEU.includes(cle) || RUSHES_DES_PACKS.some((r) => r.cle === cle) || estUnRushSurMesure(cle);
/** 🛍️ Ses packs achetés (les clés), lus dans son dossier de la boutique. */
export async function packsPayes(supabase: Supabase, h: string): Promise<string[]> {
  const noms = await depotDans(supabase, `${h}/boutique`).lister().catch(() => [] as string[]);
  return noms.filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5)).filter((c) => PACKS.some((p) => p.cle === c));
}
const rushesDesPacksPayes = async (supabase: Supabase, h: string) => {
  const payes = await packsPayes(supabase, h).catch(() => [] as string[]);
  return PACKS.filter((p) => payes.includes(p.cle)).flatMap((p) => RUSHES_DES_PACKS.filter((r) => r.cle.startsWith(`${p.cle}-`)));
};

/**
 * Les images de base : `salon` (le bonjour), `assise` et `debout` sur fond vert (les douze rushes) ; et, pour les rushes du
 * lieu (📍 `rushes-du-lieu.ts`), `cube` (assise sur un cube vert), `haut` (vue d'en haut) et `loin` (la debout rapetissée,
 * sans rien générer).
 */
export type ImageDeBase = "salon" | BaseRush | "cube" | "haut" | "loin" | "profil";
const BASES: readonly ImageDeBase[] = ["salon", "assise", "debout", "cube", "haut", "loin", "profil"];
export const VERT_UNI =
  "The background is a perfectly flat, uniform, pure chroma-key green (#00FF00) studio backdrop, evenly lit, with no shadow on the background and no green reflections on the figurine.";
const CONSIGNES_BASES: Record<ImageDeBase, string> = {
  salon:
    "Place this exact figurine, seated in its armchair, in the middle of a cosy, warm living room in the evening (lamps, plants, bookshelves, a rug). Full body visible from head to shoes, facing the camera, relaxed. Camera at chest height; the figurine fills two thirds of the frame height. Vertical 9:16 picture.",
  assise: `This exact figurine, seated in its armchair, full body visible from head to shoes, facing the camera, relaxed. No room, no floor, no other furniture. ${VERT_UNI} The figurine fills two thirds of the frame height, centered. Keep the figurine EXACTLY as in the image: same face, hair, skin, clothes, proportions. Vertical 9:16 picture.`,
  debout: `The same collectible caricature figurine from the reference image (big head, small body, glossy 3D vinyl toy render), now STANDING on its small legs, full body visible from head to shoes, facing the camera, relaxed, arms by its sides. NO armchair, no furniture, no floor, no room. ${VERT_UNI} The figurine fills two thirds of the frame height, centered. Keep the figurine EXACTLY as in the image: same face, hair, skin, clothes, proportions. Vertical 9:16 picture.`,
  cube: `Same exact figurine (same face, hair, skin, clothes, proportions, same glossy 3D vinyl toy render, full body visible from head to shoes), ${CONSIGNES_BASES_DU_LIEU.cube} No floor, no shadow, nothing else in the frame. ${VERT_UNI} Vertical 9:16 picture.`,
  haut: `Same exact figurine (same face, hair, skin, clothes, proportions, same glossy 3D vinyl toy render, full body visible from head to shoes), ${CONSIGNES_BASES_DU_LIEU.haut} No floor, no shadow, nothing else in the frame. ${VERT_UNI} Vertical 9:16 picture.`,
  // (pas générée : `baseAuLoin`)
  loin: "",
  profil: `Same exact figurine (same face, hair, skin, clothes, proportions, same glossy 3D vinyl toy render, full body visible from head to shoes), now SITTING SIDEWAYS on the top right corner edge of a large cube (the cube is painted exactly the same pure chroma-key green as the background so it is invisible). Seen in profile three quarters, body turned toward the RIGHT side of the frame, head turned to the right as if looking at a friend sitting there and chatting. One leg hangs down freely in front of the cube; the other leg is bent, knee up, with the foot resting flat on the top of the cube. One hand rests on the bent knee. Relaxed, friendly, complicit smile. The top of the cube is a horizontal line at the height of its hips. No floor, no shadow, nothing else in the frame. ${VERT_UNI} Vertical 9:16 picture.`,
};
const FICHIER_BASE: Record<ImageDeBase, string> = { salon: "base-assise.png", assise: "base-vert-assise.png", debout: "base-vert-debout.png", cube: "base-vert-cube.png", haut: "base-vert-haut.png", loin: "base-vert-loin.png", profil: "base-vert-profil.png" };
/** (l'image de départ de chaque base : sa figurine assise pour le salon et l'assise sur vert ; l'assise sur vert pour la debout ; la debout pour les trois du lieu) */
const DEPART_BASE: Record<ImageDeBase, "figurine" | ImageDeBase> = { salon: "figurine", assise: "figurine", debout: "assise", cube: "debout", haut: "debout", loin: "debout", profil: "debout" };
/** (les bases qui partent d'une autre : refaire celle-ci les refait aussi) */
const basesQuiDependentDe = (b: ImageDeBase): ImageDeBase[] => BASES.filter((x) => DEPART_BASE[x] === b).flatMap((x) => [x, ...basesQuiDependentDe(x)]);
/** (les rushes tournés sur une base) */
const rushesSurLaBase = (b: ImageDeBase, desPacks: readonly Rush[]): string[] => [
  ...(b === "salon" ? [BONJOUR.cle] : []),
  ...[...RUSHES, ...desPacks].filter((r) => r.base === b).map((r) => r.cle),
  ...RUSHES_DU_LIEU.filter((r) => r.base === b).map((r) => r.cle),
  ...(b === "profil" ? [RUSH_PROFIL.cle] : []),
];
const dossier = (h: string) => `${h}/serie`;
/**
 * (au plus deux vidéos commandées en même temps chez Google : le 10 décembre 2026, à quatre, les suivantes échouaient
 * toutes aussitôt — « There was a problem processing your request », non facturé)
 */
const EN_MEME_TEMPS = 2;
/** (un échec : on attend une minute avant de recommander ; cinq de suite : on s'arrête, jusqu'à « Refaire ») */
const ECHECS_MAX = 5;
const ATTENTE_APRES_ECHEC = 60_000;
/**
 * ⏳ (11 décembre 2026) La limite du jour de Google (Niveau 1 : ≈ 50 vidéos) se remet à zéro à minuit, heure du
 * Pacifique (9 h à Paris). Quand Google l'annonce (429, RESOURCE_EXHAUSTED, quota), on le note dans
 * `_fabrique/google-epuise.json` : jusqu'à la remise à zéro, les rushes partent tout de suite chez Hailuo et Google
 * n'est plus sollicité (le bonjour attend). Et un rush arrêté après cinq ratés repart tout seul après la remise à zéro.
 */
const QUOTA_GOOGLE = /\b429\b|RESOURCE_EXHAUSTED|quota/i;
const FABRIQUE = "_fabrique";
export function derniereRemiseGoogle(maintenant = Date.now()): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(maintenant))
      .map((x) => [x.type, x.value]),
  );
  return maintenant - ((Number(p.hour) * 60 + Number(p.minute)) * 60 + Number(p.second)) * 1000 - (maintenant % 1000);
}
// ─── 🛟 LE SECOURS : HAILUO 2.3 FAST (MiniMax, par fal.ai) ─────────────────────────────────────────
/**
 * Choisi par le propriétaire le 10 décembre 2026 après l'essai à l'aveugle (Google d'abord, Hailuo en secours ; Seedance
 * refuse les visages réels). Un rush raté chez Google (ses limites du Niveau 1 : 8 par minute, ≈ 50 par jour) est refait
 * chez Hailuo : ≈ 0,19 $ le rush (prix public), 6 s en 768p dont on garde les secondes 1,5 à 4,5 (`coupe.json`, lue
 * par le lecteur : Hailuo démarre lentement depuis l'image). Le bonjour (une boucle) reste chez Google.
 * `FAL_KEY` (Vercel) l'allume ; `RUSHES_SECOURS=0` l'éteint.
 */
const MODELE_SECOURS = "fal-ai/minimax/hailuo-2.3-fast/standard/image-to-video";
const COUPE_SECOURS = { debut: 1.5, fin: 4.5 };
const FORT_SECOURS = "Make the emotion strong and clear, exaggerated like a comedy actor; the facial expression must match the action, not the starting image.";
export const cleFal = () => s(process.env.FAL_KEY);
const secoursAllume = () => Boolean(cleFal()) && s(process.env.RUSHES_SECOURS) !== "0";
/** (au plus quatre chez Hailuo en même temps) */
const EN_MEME_TEMPS_SECOURS = 4;
/** (`CLIKME_FAL_BASE` : un faux fal.ai, pour les essais seulement) */
export const queueFal = () => s(process.env.CLIKME_FAL_BASE) || "https://queue.fal.run";
export const estChezFal = (u: string) => /^https:\/\/(queue\.fal\.run|([\w-]+\.)?fal\.media)\//.test(u) || (Boolean(process.env.CLIKME_FAL_BASE) && u.startsWith(`${queueFal()}/`));

export async function appelFal(url: string, corps?: unknown, entetes: Record<string, string> = {}): Promise<Record<string, unknown> | { erreur: string }> {
  const r = await fetch(url, {
    method: corps === undefined ? "GET" : "POST",
    headers: { authorization: `Key ${cleFal()}`, "content-type": "application/json", ...entetes },
    ...(corps === undefined ? {} : { body: JSON.stringify(corps) }),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  if (!r) return { erreur: "fal.ai ne répond pas." };
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok) return { erreur: `fal.ai refuse : ${r.status} ${JSON.stringify(j.detail ?? j).slice(0, 200)}` };
  return j;
}

async function commanderChezFal(consigne: string, image: Buffer): Promise<{ id: string; statut: string; reponse: string } | { erreur: string }> {
  const j = await appelFal(`${queueFal()}/${MODELE_SECOURS}`, { prompt: consigne, image_url: `data:image/png;base64,${image.toString("base64")}`, duration: "6", prompt_optimizer: false });
  if ("erreur" in j) return { erreur: s(j.erreur) };
  const [id, statut, reponse] = [s(j.request_id), s(j.status_url), s(j.response_url)];
  if (!id || !estChezFal(statut) || !estChezFal(reponse)) return { erreur: "fal.ai n’a pas rendu de commande." };
  return { id, statut, reponse };
}

async function suivreChezFal(d: ReturnType<typeof depotDans>, c: Record<string, unknown>): Promise<{ fait: true } | { erreur: string } | { progres: number }> {
  const [statut, reponse] = [s(c.statut), s(c.reponse)];
  const rater = async (pourquoi: string) => {
    await d.effacer("video.json").catch(() => undefined);
    return { erreur: pourquoi };
  };
  if (!estChezFal(statut) || !estChezFal(reponse)) return rater("La commande chez fal.ai est illisible.");
  const st = await appelFal(statut);
  if ("erreur" in st) return { erreur: s(st.erreur) };
  if (st.status === "IN_QUEUE" || st.status === "IN_PROGRESS") return { progres: Math.min(95, Math.round(((Date.now() - (Date.parse(s(c.le)) || Date.now())) / 90_000) * 100)) };
  if (st.status !== "COMPLETED") return rater(`Hailuo : ${s(st.status) || "statut inconnu"}`);
  const r = await appelFal(reponse);
  if ("erreur" in r) return rater(`Hailuo : ${s(r.erreur)}`);
  const url = s((r.video as { url?: string } | undefined)?.url);
  if (!estChezFal(url)) return rater("Hailuo n’a pas rendu de vidéo.");
  const octets = await fetch(url, { signal: AbortSignal.timeout(60_000) })
    .then(async (x) => (x.ok ? Buffer.from(await x.arrayBuffer()) : null))
    .catch(() => null);
  if (!estUneVideo(octets)) return rater("La vidéo de Hailuo est illisible.");
  await d.ecrire("video.mp4", octets, "video/mp4");
  await d.ecrire("coupe.json", enJson(COUPE_SECOURS), "application/json");
  return { fait: true };
}


const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));

/** 🖼️ Une image de base, par le moteur d'image de Google (la même clé que la vidéo), mise à 720 × 1280. */
export async function imageDeBase(ref: Buffer, consigne: string): Promise<Buffer | { erreur: string }> {
  const modele = s(process.env.RUSHES_IMAGE_MODEL) || "gemini-3.1-flash-image";
  const png = await sharp(ref).png().toBuffer();
  const r = await fetch(`${baseGoogle()}/v1beta/models/${modele}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `${consigne}\nNo text, no letters, no watermark.` }, { inlineData: { mimeType: "image/png", data: png.toString("base64") } }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16" } },
    }),
    signal: AbortSignal.timeout(200_000),
  }).catch(() => null);
  if (!r) return { erreur: "Le moteur d’image de Google ne répond pas." };
  if (!r.ok) return { erreur: `Le moteur d’image de Google refuse : ${r.status} ${(await r.text().catch(() => "")).slice(0, 200)}`.trim() };
  const j = (await r.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
  const d = (j.candidates?.[0]?.content?.parts ?? []).find((p) => p.inlineData?.data)?.inlineData?.data;
  if (!d) return { erreur: "Le moteur d’image n’a pas rendu d’image (refusée ?)." };
  return sharp(Buffer.from(d, "base64")).resize(720, 1280, { fit: "cover" }).png().toBuffer();
}

/**
 * 📍 La base `loin` : sa figurine debout sur le vert, rapetissée et remontée (`BASE_LOIN`), sur le même vert — pour le rush
 * « recule » (elle vient vers la caméra depuis le fond, joué à l'envers). Rien n'est généré.
 */
export async function baseAuLoin(debout: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(debout).resize(720, 1280, { fit: "cover" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [L, H] = [info.width, info.height];
  // (le vert du fond : le coin en haut à gauche ; la figurine : ce qui n'est pas franchement vert)
  const fond = { r: data[0], g: data[1], b: data[2] };
  let [x0, y0, x1, y1] = [L, H, -1, -1];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const i = (y * L + x) * 3;
      if (data[i + 1] - Math.max(data[i], data[i + 2]) < 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  if (x1 < x0 || y1 < y0) return sharp(debout).resize(720, 1280, { fit: "cover" }).png().toBuffer();
  const haut = Math.round(H * BASE_LOIN.hauteur);
  const fig = await sharp(data, { raw: { width: L, height: H, channels: 3 } })
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize({ height: haut })
    .png()
    .toBuffer();
  const larg = (await sharp(fig).metadata()).width ?? 0;
  return sharp({ create: { width: L, height: H, channels: 3, background: fond } })
    .composite([{ input: fig, left: Math.max(0, Math.round((L - larg) / 2)), top: Math.max(0, Math.round(H * BASE_LOIN.pieds) - haut) }])
    .png()
    .toBuffer();
}

/**
 * 🎬 (MS2) Sa figurine vivante : l'adresse (signée, un jour) de sa vidéo de bonjour en boucle, si elle est tournée (rien :
 * pas encore — sa figurine reste en image). Seulement pour lui (« Mon double du jour ») : les autres la verront avec FJ1.
 */
export async function videoDuBonjour(supabase: Supabase, h: string): Promise<string | null> {
  const noms = await depotDans(supabase, `${dossier(h)}/${BONJOUR.cle}`)
    .lister()
    .catch(() => [] as string[]);
  if (!noms.includes("video.mp4")) return null;
  return (await signer(supabase, `${dossier(h)}/${BONJOUR.cle}/video.mp4`, 86_400).catch(() => "")) || null;
}

/**
 * 🎬 (FJ1) Un rush tel que les autres le voient : son adresse (signée, un jour) et, chez Hailuo, les secondes à garder.
 * 🟩 `vert` : tourné sur fond vert, à détourer (`RushEnBoucle` le fait).
 */
export type RushVu = { video: string; debut?: number; fin?: number; vert?: true };
export async function rushVu(supabase: Supabase, h: string, cle: string): Promise<RushVu | null> {
  if (!estUnRush(cle) || cle === BONJOUR.cle) return null;
  const d = depotDans(supabase, `${dossier(h)}/${cle}`);
  const l = await d.lister().catch(() => [] as string[]);
  if (!l.includes("video.mp4")) return null;
  const video = await signer(supabase, `${dossier(h)}/${cle}/video.mp4`, 86_400).catch(() => "");
  if (!video) return null;
  const coupe = l.includes("coupe.json") ? json(await d.lire("coupe.json").catch(() => null)) : {};
  const [debut, fin] = [Number(coupe.debut), Number(coupe.fin)];
  return { video, ...(fin > debut && debut >= 0 ? { debut, fin } : {}), ...(l.includes("fond.json") ? { vert: true as const } : {}) };
}
/** 🎬 (FJ1) Les rushes de ses grands moments (😂 → « rit », 😱 → « choqué »), ceux qui sont tournés. */
export async function rushesDesMoments(supabase: Supabase, h: string): Promise<Partial<Record<"rire" | "choc", RushVu>>> {
  const [rire, choc] = await Promise.all([rushVu(supabase, h, "rit").catch(() => null), rushVu(supabase, h, "choc").catch(() => null)]);
  return { ...(rire ? { rire } : {}), ...(choc ? { choc } : {}) };
}
/** 🎬 (FJ1) Parmi ces rushes, ceux qu'il a déjà (tournés). */
export async function rushesFaits(supabase: Supabase, h: string, cles: readonly string[]): Promise<string[]> {
  const l = await Promise.all(cles.map(async (c) => ((await depotDans(supabase, `${dossier(h)}/${c}`).lister().catch(() => [] as string[])).includes("video.mp4") ? c : "")));
  return l.filter(Boolean);
}

export type EtatRush = {
  cle: string;
  nom: string;
  video?: string;
  /** (Hailuo : les secondes à garder) */
  coupe?: { debut: number; fin: number };
  secours?: boolean;
  /** 🟩 tourné sur fond vert */
  vert?: boolean;
  enCours?: { depuis: string; progres?: number };
  erreur?: string;
  arrete?: boolean;
};
export type EtatRushes = { bases: Partial<Record<ImageDeBase, string>>; rushes: EtatRush[]; faits: number; total: number; sansFigurine?: boolean };

/** 📋 Où en est la fabrique pour cette figurine (adresses signées une heure). */
export async function etatDesRushes(supabase: Supabase, h: string): Promise<EtatRushes> {
  const racine = depotDans(supabase, dossier(h));
  const [noms, assise] = await Promise.all([racine.lister().catch(() => [] as string[]), cheminFigurineAssise(supabase, h).catch(() => null)]);
  const bases: EtatRushes["bases"] = {};
  for (const b of BASES) if (noms.includes(FICHIER_BASE[b])) bases[b] = await signer(supabase, `${dossier(h)}/${FICHIER_BASE[b]}`);
  const sms = (await sesDemandesSurMesure(supabase, h).catch(() => [] as DemandeSurMesure[])).filter((x) => x.statut === "accepte");
  const tous = [
    { cle: BONJOUR.cle, nom: BONJOUR.nom },
    ...RUSHES,
    ...RUSHES_DU_LIEU.map((r) => ({ cle: r.cle, nom: `📍 ${r.nom}` })),
    ...(profilVoulu(noms) ? [{ cle: RUSH_PROFIL.cle, nom: RUSH_PROFIL.nom }] : []),
    ...(await rushesDesPacksPayes(supabase, h)),
    ...sms.flatMap((x) => RUSHES_SUR_MESURE.map((r) => ({ cle: `${x.id}-${r.cle}`, nom: `✨ ${r.nom}` }))),
  ];
  const rushes = await Promise.all(
    tous.map(async ({ cle, nom }): Promise<EtatRush> => {
      const d = depotDans(supabase, `${dossier(h)}/${cle}`);
      const l = await d.lister().catch(() => [] as string[]);
      if (l.includes("video.mp4")) {
        const coupe = l.includes("coupe.json") ? json(await d.lire("coupe.json").catch(() => null)) : {};
        const [debut, fin] = [Number(coupe.debut), Number(coupe.fin)];
        return { cle, nom, video: await signer(supabase, `${dossier(h)}/${cle}/video.mp4`), ...(fin > debut && debut >= 0 ? { coupe: { debut, fin }, secours: true } : {}), ...(l.includes("fond.json") ? { vert: true } : {}) };
      }
      const c = l.includes("video.json") ? json(await d.lire("video.json").catch(() => null)) : {};
      const rate = l.includes("rate.json") ? json(await d.lire("rate.json").catch(() => null)) : {};
      return {
        cle,
        nom,
        ...(s(c.id) ? { enCours: { depuis: s(c.le), ...(typeof c.progres === "number" ? { progres: c.progres } : {}) }, ...(c.moteur === "fal" ? { secours: true } : {}) } : {}),
        ...(s(rate.pourquoi) ? { erreur: s(rate.pourquoi), arrete: Number(rate.n) >= ECHECS_MAX && (Date.parse(s(rate.le)) || 0) >= derniereRemiseGoogle() } : {}),
      };
    }),
  );
  return { bases, rushes, faits: rushes.filter((r) => r.video).length, total: rushes.length, ...(assise ? {} : { sansFigurine: true }) };
}

/**
 * 🛠️ UN PASSAGE : ce qui manque avance d'un cran. D'abord les images de base — le salon, l'assise sur vert, la debout sur
 * vert — (une par passage : une minute chacune) ; ensuite les vidéos : celles commandées sont suivies, et de nouvelles sont commandées tant qu'il y en a
 * moins de deux en cours.
 */
export async function avancerLesRushes(supabase: Supabase, h: string): Promise<{ fait?: string; erreur?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  if (!cleGoogle()) return { erreur: "Le moteur vidéo de Google n’est pas branché ici (GEMINI_VIDEO_API_KEY)." };
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  // (📍 le lieu : demandé par « Ma vidéo », ou déjà commencé)
  const lieu = noms.includes(MARQUE_LIEU) || BASES_DU_LIEU.some((x) => noms.includes(FICHIER_BASE[x])) || noms.some((n) => CLES_RUSHES_DU_LIEU.includes(n));
  const profil = profilVoulu(noms);
  const basesVoulues = BASES.filter((x) => (x === "profil" ? profil : lieu || !BASES_DU_LIEU.includes(x)));
  // 1. les images de base
  for (const b of basesVoulues) {
    if (noms.includes(FICHIER_BASE[b])) continue;
    let ref: Buffer | null = null;
    const depart = DEPART_BASE[b];
    if (depart === "figurine") {
      const chemin = await cheminFigurineAssise(supabase, h).catch(() => null);
      ref = chemin ? await telecharger(supabase, chemin) : null;
      if (!ref) return { erreur: "Cette personne n’a pas encore de Mini-moi assis." };
    } else ref = await racine.lire(FICHIER_BASE[depart]);
    if (!ref) return { erreur: `L’image de base ${depart} est introuvable : refais-la.` };
    const im = b === "loin" ? await baseAuLoin(ref) : await imageDeBase(ref, CONSIGNES_BASES[b]);
    if ("erreur" in im) return { erreur: im.erreur };
    await racine.ecrire(FICHIER_BASE[b], im, "image/png");
    return { fait: `base-${b}` };
  }
  const bases = Object.fromEntries(await Promise.all(BASES.map(async (b) => [b, basesVoulues.includes(b) ? await racine.lire(FICHIER_BASE[b]).catch(() => null) : null] as const))) as Record<ImageDeBase, Buffer | null>;
  if (basesVoulues.some((b) => !bases[b])) return { erreur: "Une image de base est illisible : refais-la." };
  // 1 bis. ✨ (B4) l'image de base de chaque sur mesure accepté (une par passage)
  const sms = (await sesDemandesSurMesure(supabase, h).catch(() => [] as DemandeSurMesure[])).filter((x) => x.statut === "accepte");
  for (const x of sms) {
    if (noms.includes(`${x.id}.png`)) continue;
    const im = await imageDeBase(bases.debout!, CONSIGNE_SUR_MESURE(x.voeu));
    if ("erreur" in im) return { erreur: `Sur mesure : ${im.erreur}` };
    await racine.ecrire(`${x.id}.png`, im, "image/png");
    return { fait: `base-${x.id}` };
  }
  const imagesSurMesure = Object.fromEntries(await Promise.all(sms.map(async (x) => [x.id, await racine.lire(`${x.id}.png`).catch(() => null)] as const)));
  // 2. les vidéos : où en est chacune (le bonjour sur le salon, les douze rushes sur le vert)
  const travaux: { cle: string; nom: string; consigne: string; fort?: string; base: ImageDeBase; bonjour: boolean; sm?: string }[] = [
    { ...BONJOUR, base: "salon", bonjour: true },
    ...[...RUSHES, ...(await rushesDesPacksPayes(supabase, h))].map((r) => ({ ...r, base: r.base as ImageDeBase, bonjour: false })),
    // (📍 les six rushes du lieu, offerts à tous, après les douze : à la demande de « Ma vidéo »)
    ...(lieu ? RUSHES_DU_LIEU : []).map((r) => ({ cle: r.cle, nom: r.nom, consigne: r.consigne, base: r.base as ImageDeBase, bonjour: false })),
    // (👥 le rush de profil, seulement s'il a été demandé : le face à face d'une conversation)
    ...(profil ? [{ ...RUSH_PROFIL, base: "profil" as ImageDeBase, bonjour: false }] : []),
    ...sms.filter((x) => imagesSurMesure[x.id]).flatMap((x) => RUSHES_SUR_MESURE.map((r) => ({ ...r, cle: `${x.id}-${r.cle}`, base: "debout" as ImageDeBase, bonjour: false, sm: x.id }))),
  ];
  const remise = derniereRemiseGoogle();
  const vusTous = await Promise.all(
    travaux.map(async (t) => {
      const d = depotDans(supabase, `${dossier(h)}/${t.cle}`);
      const l = await d.lister().catch(() => [] as string[]);
      const commande = l.includes("video.json") ? json(await d.lire("video.json").catch(() => null)) : {};
      const rate = l.includes("rate.json") ? json(await d.lire("rate.json").catch(() => null)) : {};
      const rateLe = Date.parse(s(rate.le)) || 0;
      // (⏳ ratés d'avant la remise à zéro de Google : oubliés, le rush repart)
      return { t, d, fait: l.includes("video.mp4"), commande, echecs: rateLe < remise ? 0 : Number(rate.n) || 0, rateLe, commence: l.length > 0 };
    }),
  );
  // (🎭 les quatre sortis des douze : seulement s'ils sont déjà commencés pour cette figurine)
  const vus = vusTous.filter((v) => !RUSHES_SORTIS_DE_LA_BASE.includes(v.t.cle) || v.commence);
  const erreurs: string[] = [];
  const fabrique = depotDans(supabase, FABRIQUE);
  const epuiseLe = Date.parse(s(json(await fabrique.lire("google-epuise.json").catch(() => null)).le)) || 0;
  let googleEpuise = epuiseLe >= remise;
  const rater = async (v: (typeof vus)[number], pourquoi: string, chezGoogle = false) => {
    erreurs.push(`${v.t.nom} : ${pourquoi}`);
    // (⏳ la limite du jour de Google : notée, et ce raté-là ne compte pas)
    const quota = chezGoogle && QUOTA_GOOGLE.test(pourquoi);
    if (quota && !googleEpuise) {
      googleEpuise = true;
      await fabrique.ecrire("google-epuise.json", enJson({ le: new Date().toISOString(), pourquoi }), "application/json").catch(() => undefined);
    }
    await v.d.ecrire("rate.json", enJson({ n: quota ? v.echecs : v.echecs + 1, pourquoi, le: new Date().toISOString() }), "application/json");
  };
  // (celles en cours : suivies)
  let enCours = 0;
  let enCoursSecours = 0;
  let faits = 0;
  await Promise.all(
    vus
      .filter((v) => !v.fait && s(v.commande.id))
      .map(async (v) => {
        const fal = v.commande.moteur === "fal";
        const suite = fal ? await suivreChezFal(v.d, v.commande) : await suivreChezGoogle(v.d, s(v.commande.id), s(v.commande.le));
        if ("erreur" in suite) return rater(v, suite.erreur, !fal);
        if ("progres" in suite) {
          if (fal) enCoursSecours += 1;
          else enCours += 1;
          return v.d.ecrire("video.json", enJson({ ...v.commande, progres: suite.progres }), "application/json");
        }
        faits += 1;
        // (🟩 tourné sur le vert : à détourer)
        if (v.commande.fond === "vert") await v.d.ecrire("fond.json", enJson({ fond: "vert" }), "application/json");
        await v.d.effacer("video.json").catch(() => undefined);
        await v.d.effacer("rate.json").catch(() => undefined);
      }),
  );
  // (de nouvelles : deux en cours au plus chez Google, une minute après un raté ; un rush déjà raté part chez Hailuo ;
  // ⏳ Google à sa limite du jour : tout de suite chez Hailuo, et le bonjour attend la remise à zéro)
  const versSecours = (v: (typeof vus)[number]) => secoursAllume() && !v.t.bonjour && (v.echecs >= 1 || googleEpuise);
  const prets = vus.filter((v) => !v.fait && !s(v.commande.id) && v.echecs < ECHECS_MAX && (Date.now() - v.rateLe >= ATTENTE_APRES_ECHEC || (googleEpuise && versSecours(v))));
  const aCommander = [
    ...prets.filter((v) => !versSecours(v) && !googleEpuise).slice(0, Math.max(0, EN_MEME_TEMPS - enCours)),
    ...prets.filter(versSecours).slice(0, Math.max(0, EN_MEME_TEMPS_SECOURS - enCoursSecours)),
  ];
  let commandees = 0;
  await Promise.all(
    aCommander.map(async (v) => {
      const image = await sharp((v.t.sm ? imagesSurMesure[v.t.sm] : null) ?? bases[v.t.base]!).resize(720, 1280, { fit: "cover" }).png().toBuffer();
      const vert = v.t.base !== "salon";
      const style = vert ? STYLE_VERT : STYLE;
      const fond = vert ? { fond: "vert" } : {};
      if (versSecours(v)) {
        const fort = v.t.fort ? ` ${v.t.fort}` : "";
        const f = await commanderChezFal(`${style}\nAction: ${v.t.consigne} ${FORT_SECOURS}${fort}`, image);
        if ("erreur" in f) return rater(v, f.erreur);
        commandees += 1;
        return v.d.ecrire("video.json", enJson({ id: f.id, statut: f.statut, reponse: f.reponse, le: new Date().toISOString(), modele: MODELE_SECOURS, moteur: "fal", ...fond }), "application/json");
      }
      const c = await commanderUneVideoGoogle(`${style}\nAction: ${v.t.consigne}`, image, v.t.bonjour ? { resolution: "720p", secondes: 4, boucle: true } : { resolution: "360p", secondes: 3, boucle: false });
      if ("erreur" in c) return rater(v, c.erreur, true);
      commandees += 1;
      await v.d.ecrire("video.json", enJson({ id: c.id, le: new Date().toISOString(), modele: c.modele, moteur: "google", ...fond }), "application/json");
    }),
  );
  if (erreurs.length && !faits && !commandees && !enCours) return { erreur: erreurs.join(" · ") };
  return { fait: [faits ? `${faits} faite(s)` : "", commandees ? `${commandees} commandée(s)` : "", enCours ? `${enCours} en cours` : ""].filter(Boolean).join(", ") || "rien à faire" };
}

/** ↺ Refaire une image de base (et tout ce qui en dépend) ou un rush. */
export async function refaireUnRush(supabase: Supabase, h: string, quoi: unknown): Promise<{ erreur?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return { erreur: "Qui ?" };
  const q = s(quoi);
  const racine = depotDans(supabase, dossier(h));
  const effacerRush = async (cle: string) => {
    const d = depotDans(supabase, `${dossier(h)}/${cle}`);
    await Promise.all(["video.mp4", "video.json", "rate.json", "coupe.json", "fond.json"].map((n) => d.effacer(n).catch(() => undefined)));
  };
  const b = BASES.find((x) => q === `base-${x}`);
  if (b) {
    // (une base refaite : celles qui partent d'elle aussi — l'assise → la debout → les trois du lieu — et tous leurs rushes)
    const refaites = [b, ...basesQuiDependentDe(b)];
    await Promise.all(refaites.map((x) => racine.effacer(FICHIER_BASE[x]).catch(() => undefined)));
    const desPacks = await rushesDesPacksPayes(supabase, h);
    await Promise.all(refaites.flatMap((x) => rushesSurLaBase(x, desPacks)).map(effacerRush));
    return {};
  }
  if (!estUnRush(q)) return { erreur: "Quel rush ?" };
  await effacerRush(q);
  return {};
}

/** Les figurines prêtes (les plus récentes d'abord), pour choisir sur la page de l'administrateur. */
export async function figurinesPourRushes(supabase: Supabase): Promise<{ h: string; prenom: string }[]> {
  const { data } = await supabase.from("clik_ma_figurine").select("habitant_id, prenom, updated_at").not("prete_le", "is", null).order("updated_at", { ascending: false }).limit(60);
  return ((Array.isArray(data) ? data : []) as Record<string, unknown>[]).map((x) => ({ h: s(x.habitant_id), prenom: s(x.prenom) || "Quelqu’un" })).filter((x) => /^[0-9a-f-]{36}$/i.test(x.h));
}

/** 📍 « Ma vidéo » s'ouvre : ses rushes du lieu sont demandés (une fois ; la fabrique les tourne ensuite). */
export async function demanderLesRushesDuLieu(supabase: Supabase, h: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return false;
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  if (noms.includes(MARQUE_LIEU)) return false;
  await racine.ecrire(MARQUE_LIEU, enJson({ le: new Date().toISOString() }), "application/json");
  return true;
}

/** (👥 le profil : demandé, ou déjà commencé) */
const profilVoulu = (noms: readonly string[]) => noms.includes(MARQUE_PROFIL) || noms.includes(FICHIER_BASE.profil) || noms.includes(RUSH_PROFIL.cle);

/**
 * 👥 Le deuxième échange d'une conversation : le rush de profil est demandé (une fois ; la fabrique le tourne ensuite,
 * lancée depuis Admin › 🎬 : rien ne part tout seul).
 */
export async function demanderLeProfil(supabase: Supabase, h: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return false;
  const racine = depotDans(supabase, dossier(h));
  const noms = await racine.lister().catch(() => [] as string[]);
  if (profilVoulu(noms)) return false;
  await racine.ecrire(MARQUE_PROFIL, enJson({ le: new Date().toISOString() }), "application/json");
  return true;
}
