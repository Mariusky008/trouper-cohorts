/**
 * 🏠 UNE PIÈCE ENTIÈRE, VIVANTE — L'ESSAI (14 novembre 2026). Le propriétaire, après la maison de poupée et les
 * panoramas : « je n'aime vraiment pas du tout […] est-ce qu'on pourrait pas avoir chaque pièce entièrement sur l'écran
 * comme sur la photo [l'image de son univers], mais dézoomer davantage pour avoir plus de choses visibles. Pour chaque
 * pièce on aurait donc que deux ou trois gros objets animés (comme la télé ou un bagage…) et pour le reste ce serait sur
 * des étagères. Et pour les animations : les étoiles ça fait étrange et très années 2000, il faut trouver un moyen pour
 * que ce soit bien plus wow et immersif. »
 *
 * D'OÙ, POUR CHAQUE PIÈCE (le salon, la pièce télé, la terrasse), TROIS ÉTAPES :
 *   1. l'image : la pièce ENTIÈRE, en hauteur (1024 × 1536), vue de loin (les murs, le sol, un peu du plafond), dans le
 *      style de son décor ; DEUX OU TROIS OBJETS VEDETTES, grands, bien à part (ce sont eux qui vivront) ; tout le reste
 *      rangé sur des étagères ; une place libre au premier plan, pour son fauteuil. On en garde la vue du téléphone, en
 *      9:16 (`vue.webp`, 864 × 1536 : les deux bords un peu rognés) ;
 *   2. les objets : où sont les vedettes, la place du fauteuil et l'écran de la télé (des cadres en %, lus sur la vue par
 *      un modèle qui voit les images) — on les touche, la caméra s'en approche ;
 *   3. la vie : la vue devient une PHOTO VIVANTE — quatre secondes de vidéo faites par un moteur vidéo (Google, Gemini Omni) d'après
 *      elle (la caméra ne bouge pas ; seuls les objets vivent : le disque tourne, le feu danse, les poissons nagent, la
 *      mer scintille), jouées en boucle par-dessus l'image fixe. La vidéo se fait en quelques minutes : un passage la
 *      commande, les suivants demandent où elle en est, puis la rangent.
 * Rangé dans `<h>/pieces-entieres/<pièce>/` (image.png, vue.webp, objets.json, video.json — la commande en cours —,
 * video.mp4). Refaire une étape efface ce qui en dépend. Un verrou par pièce : un seul passage à la fois.
 *
 * Réservé à l'administrateur (`/admin/humain/univers-essais`), sur SON univers. FICHIER SERVEUR.
 */
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { lireFicheMonde, lireFichePerso } from "./fiches-serveur";
import { depotDans, signer, telecharger } from "./ma-figurine-serveur";
import { demanderUneImage } from "./moteur-images-serveur";
import { PIECES, type Piece } from "./pieces-serveur";
import { SOUVENIRS_PAR_ETAGERE, SOUVENIRS_PAR_PIECE, type Cadre, type ObjetsVus, type PieceVue, type SouvenirPose } from "./pieces-vivantes";
import { etagereVitrine } from "./etagere-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const cle = () => s(process.env.OPENAI_PERSO_API_KEY) || s(process.env.OPENAI_API_KEY);
const base = () => s(process.env.OPENAI_PERSO_BASE_URL) || s(process.env.OPENAI_BASE_URL) || "https://api.openai.com";
/** Le moteur vidéo (`sora-2` : 0,10 $ la seconde en 720p) et la durée (4, 8 ou 12 s). */
const modeleVideo = () => s(process.env.OPENAI_VIDEO_MODEL) || "sora-2";
const secondes = () => (["4", "8", "12"].includes(s(process.env.OPENAI_VIDEO_SECONDES)) ? s(process.env.OPENAI_VIDEO_SECONDES) : "8");
const modeleVision = () => s(process.env.OPENAI_VISION_MODEL) || s(process.env.OPENAI_DOUBLE_MODEL) || "gpt-5.4-mini";

export const ETAPES_VIVANTES = ["image", "objets", "video"] as const;
export type EtapeVivante = (typeof ETAPES_VIVANTES)[number];
/** La vue du téléphone : 9:16, prise au milieu de l'image (1024 × 1536 → 864 × 1536). */
export const VUE = { l: 864, h: 1536 };
/** Ce que le moteur vidéo reçoit : exactement sa taille (sinon, il refuse). */
export const TAILLE_VIDEO = { l: 720, h: 1280 };

const dossier = (h: string, p: Piece) => `${h}/pieces-entieres/${p}`;
const FICHIERS: Record<EtapeVivante, string> = { image: "vue.webp", objets: "objets.json", video: "video.mp4" };
const VERROU = "verrou.json";
const DUREE_VERROU = 6 * 60_000;
const json = (b: Buffer | null) => {
  try {
    return JSON.parse(b?.toString() || "{}") as Record<string, unknown>;
  } catch {
    return {};
  }
};

// ─── les pièces : leurs vedettes, et comment elles vivent ─────────────────────────────────────────────
/** Une vedette : son nom, ce qu'on en dit (à lui ; `autre` : à ses visiteurs), et comment le moteur la peint. */
export type Vedette = { cle: string; nom: string; dit: string; autre: string; en: string };
type PlanEntier = { quoi: string; vedettes: Vedette[]; etageres: string; vit: string; voisine?: Piece };
export const PLANS_ENTIERS: Record<Piece, PlanEntier> = {
  salon: {
    quoi: "the LIVING ROOM of this same home",
    vedettes: [
      { cle: "platine", nom: "📻 Le tourne-disque", dit: "Ta chanson du moment tourne ici.", autre: "Sa chanson du moment tourne ici.", en: "a vintage record player on a low wooden cabinet, a vinyl record on its platter, a few record sleeves leaning beside it" },
      { cle: "feu", nom: "🔥 La cheminée", dit: "Le coin du feu, là où l’on se raconte tout.", autre: "Le coin du feu, là où l’on se raconte tout.", en: "a fireplace with a small, cosy fire burning in it" },
      { cle: "fenetre", nom: "🪟 La grande fenêtre", dit: "La vue de chez toi.", autre: "La vue, depuis son salon.", en: "a big window with light sheer curtains, looking out on the same landscape as IMAGE 1, in a warm sunset light" },
    ],
    etageres: "Along the walls, wooden shelves full of small objects (books, little framed photos, small plants, souvenirs and trinkets), neat and readable: everything else in the room lives on these shelves.",
    vit: "the vinyl record turns slowly on the record player; the flames of the fire flicker and dance; the sheer curtains sway gently in a soft breeze; outside the window, the light of the sunset shimmers and a few clouds drift slowly",
  },
  tele: {
    quoi: "the TV ROOM of this same home",
    vedettes: [
      { cle: "tele", nom: "📺 La télé", dit: "Ce que tu regardes en ce moment.", autre: "Ce qui passe ici en ce moment.", en: "a large flat television on a low wooden cabinet, seen straight on; it is switched off: its screen is plain, uniform dark glass with nothing on it (a film will be shown on it later)" },
      { cle: "aquarium", nom: "🐠 L’aquarium", dit: "Ton petit monde à toi.", autre: "Un petit monde à part.", en: "a big lit aquarium with water plants and a few small colourful fish" },
      { cle: "bougies", nom: "🕯️ Les bougies", dit: "Une bougie par bonne nouvelle.", autre: "Une bougie par bonne nouvelle.", en: "a low table with a cluster of lit candles of different heights" },
    ],
    etageres: "Along the walls, wooden shelves full of films, books, small plants and souvenirs, neat and readable: everything else in the room lives on these shelves. A deep cosy sofa with cushions and a plaid, turned towards the television.",
    vit: "the small fish swim slowly in the aquarium and tiny bubbles rise; the candle flames flicker softly; the television screen stays dark and perfectly still",
    voisine: "salon",
  },
  terrasse: {
    quoi: "the TERRACE of this same home, outdoors",
    vedettes: [
      { cle: "carte", nom: "🗺️ La carte de tes voyages", dit: "Tes voyages, épinglés un par un.", autre: "Ses voyages, épinglés un par un.", en: "an easel holding a big world map pinned with a few coloured pins" },
      { cle: "valise", nom: "🧳 Ta valise", dit: "Ton prochain départ.", autre: "Son prochain départ.", en: "a vintage leather suitcase covered with travel stickers, standing on the deck" },
      { cle: "guirlande", nom: "💡 La guirlande", dit: "Les soirs d’été.", autre: "Les soirs d’été.", en: "a string of warm lights hanging above the deck" },
    ],
    etageres: "Against the outside wall of the house, a wooden shelf unit with potted plants, lanterns and small travel souvenirs, neat and readable: everything else lives on it. A wooden railing; beyond it, the same landscape as IMAGE 1 at sunset.",
    vit: "the string lights glow and twinkle softly; beyond the railing, the water and the light shimmer and the clouds drift slowly; a light breeze moves the leaves of the potted plants",
    voisine: "salon",
  },
};

const SANS = "No people, no characters, no figurines, no pets, no text, no letters, no logos.";
const STYLE = "keep EXACTLY its art direction: the same 3D miniature diorama look, the same materials and textures, the same warm light, colour palette, level of detail and atmosphere";

/** 1. La pièce entière, en hauteur, vue de loin : ses vedettes, ses étagères, la place du fauteuil. */
export const consigneEntiere = (p: Piece, voisine = false) =>
  [
    `IMAGE 1 is this person's home universe: ${STYLE}.`,
    ...(voisine && PLANS_ENTIERS[p].voisine ? [`IMAGE 2 is another room of this same home: keep the same wood, walls, plants, materials and finish.`] : []),
    `Create ${PLANS_ENTIERS[p].quoi} — the WHOLE of it — in a tall portrait frame, seen from far back: a wide-angle view, so that the entire place is visible at once — the floor in the foreground, the back wall, both sides and a little of the ceiling (or the sky). Nothing important is cut by the edges, and the important things stay away from the far left and right edges (the sides will be slightly cropped). No frame, no border, no vignette.`,
    `THE STARS OF THE ROOM — two or three big objects, clearly visible, each one on its own and not hidden behind anything, because they will come alive: ${PLANS_ENTIERS[p].vedettes.map((v) => v.en).join("; ")}.`,
    PLANS_ENTIERS[p].etageres,
    "In the foreground, in the middle of the floor, leave a clear empty space (bare floor and a round rug, nothing on it): an armchair will be placed there later.",
    SANS,
  ].join("\n");

/** 3. La photo vivante : la caméra immobile, seules les vedettes vivent. */
export const consigneVivante = (p: Piece) =>
  [
    "A living photo: this exact image, gently brought to life.",
    "The camera does not move at all: a locked-off tripod shot, no zoom, no pan, no tilt. The room, every object, the light and the framing stay exactly as they are.",
    `Only these things move, continuously, in a loop: ${PLANS_ENTIERS[p].vit}.`,
    "The movement must be clearly visible at a glance on a phone screen, from the very first second: this must never look like a still image. The light lives too: lamps glow and flicker, sunlight shimmers, dust motes float in the light beams.",
    "Nothing appears and nothing disappears. No people, no characters, no text. The empty space in the middle of the floor stays empty. The last moment looks like the first one.",
    "Sound: only the soft ambience of the room — no voice, no dialogue, no music.",
  ].join("\n");

/** 2. Où sont les vedettes, la place du fauteuil et (la télé) son écran — en % de la vue. */
export const consigneObjets = (p: Piece) =>
  [
    "LES OBJETS VEDETTES — this is a portrait image of a room (a 3D miniature diorama).",
    "Locate each of these objects as a box, in PERCENT of the image width and height — not pixels (x, y: its top-left corner; l, h: its width and height; numbers from 0 to 100):",
    ...PLANS_ENTIERS[p].vedettes.map((v) => `- ${v.cle} : ${v.en.split(";")[0]}`),
    'Also locate "place": the empty space in the middle of the floor (where an armchair will stand)' + (PLANS_ENTIERS[p].vedettes.some((v) => v.cle === "tele") ? ', and "ecran": the SCREEN of the television only.' : "."),
    'And "etageres": up to three wall shelves, each one the box of the free space just ABOVE its board (where small objects could stand), the clearest first.',
    'Answer in JSON only: {"objets":[{"cle":"…","x":0,"y":0,"l":0,"h":0}],"place":{"x":0,"y":0,"l":0,"h":0},"ecran":{"x":0,"y":0,"l":0,"h":0} or null,"etageres":[{"x":0,"y":0,"l":0,"h":0}]}. Leave out an object that is not in the image.',
  ].join("\n");

export type { Cadre, ObjetsVus };
const nombre = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : NaN);
export function cadreValide(v: unknown): Cadre | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const c = { x: nombre(o.x), y: nombre(o.y), l: nombre(o.l), h: nombre(o.h) };
  if (Object.values(c).some(Number.isNaN)) return null;
  // (dans l'image : un cadre qui déborde est rogné ; trop petit une fois rogné, il ne compte pas)
  const r = { x: c.x, y: c.y, l: Math.min(c.l, 100 - c.x), h: Math.min(c.h, 100 - c.y) };
  return r.l < 1 || r.h < 1 ? null : r;
}

/** L'image que le modèle regarde (la vue, réduite) : ses cadres en pixels se ramènent à des pourcentages. */
export const VUE_REGARDEE = { l: 576, h: 1024 };
const arrondi = (v: number) => Math.round(v * 100) / 100;
const valeur = (o: Record<string, unknown>, ...cles: string[]) => {
  for (const k of cles) {
    const v = typeof o[k] === "string" ? Number(o[k]) : o[k];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return NaN;
};
/**
 * 📐 UN CADRE COMME LE MODÈLE L'A RENDU, EN POURCENTAGES (le 14 novembre, l'essai du propriétaire : « 0 trouvée(s) » —
 * le modèle avait rendu ses cadres en pixels) : les noms qu'il emploie (l ou w, width ; h ou height ; left, top),
 * des fractions (tout ≤ 1 : fois 100), des pixels (plus de 100 : rapportés à l'image qu'il a vue), des pourcentages.
 */
export function cadreDuModele(v: unknown): Cadre | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const c = { x: valeur(o, "x", "left"), y: valeur(o, "y", "top"), l: valeur(o, "l", "w", "width"), h: valeur(o, "h", "height") };
  if (Object.values(c).some(Number.isNaN) || Object.values(c).some((n) => n < 0)) return null;
  const fraction = Math.max(c.x, c.y, c.l, c.h) <= 1;
  const pixels = !fraction && (c.x + c.l > 101 || c.y + c.h > 101);
  const r = fraction
    ? { x: c.x * 100, y: c.y * 100, l: c.l * 100, h: c.h * 100 }
    : pixels
      ? { x: (c.x * 100) / VUE_REGARDEE.l, y: (c.y * 100) / VUE_REGARDEE.h, l: (c.l * 100) / VUE_REGARDEE.l, h: (c.h * 100) / VUE_REGARDEE.h }
      : c;
  return cadreValide({ x: arrondi(r.x), y: arrondi(r.y), l: arrondi(r.l), h: arrondi(r.h) });
}
/** Ce que le modèle a rendu, ses cadres ramenés en pourcentages (avant `objetsValides`). */
export function enPourcentages(v: unknown): Record<string, unknown> {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const cadre = (x: unknown) => cadreDuModele(x) ?? undefined;
  return {
    objets: (Array.isArray(o.objets) ? o.objets : []).map((x) => {
      const c = cadreDuModele(x);
      return c ? { cle: s((x as Record<string, unknown>)?.cle).toLowerCase(), ...c } : null;
    }),
    place: cadre(o.place),
    ecran: cadre(o.ecran),
    etageres: (Array.isArray(o.etageres) ? o.etageres : []).map(cadre),
  };
}
/** Ce que le modèle a vu, tenu : les vedettes connues de la pièce, une fois chacune, des cadres dans l'image. */
export function objetsValides(p: Piece, v: unknown): ObjetsVus {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const connues = new Set(PLANS_ENTIERS[p].vedettes.map((x) => x.cle));
  const objets: ObjetsVus["objets"] = [];
  for (const x of Array.isArray(o.objets) ? o.objets : []) {
    const k = s((x as Record<string, unknown>)?.cle);
    const c = cadreValide(x);
    if (c && connues.has(k) && !objets.some((y) => y.cle === k)) objets.push({ cle: k, ...c });
  }
  // (📚 ses étagères : trois au plus, assez larges pour y poser quelque chose)
  const etageres = (Array.isArray(o.etageres) ? o.etageres : [])
    .map(cadreValide)
    .filter((c): c is Cadre => Boolean(c && c.l >= 8))
    .slice(0, 3);
  return { objets, place: cadreValide(o.place), ecran: connues.has("tele") ? cadreValide(o.ecran) : null, ...(etageres.length ? { etageres } : {}) };
}

/** 📚 Ses souvenirs (ce qu'il a choisi de montrer de son étagère), répartis entre ses pièces qui ont des étagères. */
export function repartirSouvenirs(pieces: { etageres: number }[], souvenirs: SouvenirPose[]): SouvenirPose[][] {
  const parPiece: SouvenirPose[][] = pieces.map(() => []);
  const places = pieces.map((p) => Math.min(SOUVENIRS_PAR_PIECE, p.etageres * SOUVENIRS_PAR_ETAGERE));
  let k = 0;
  for (const s of souvenirs) {
    // (une pièce après l'autre, chacune à son tour, tant qu'il reste de la place)
    let tour = 0;
    while (tour < pieces.length && parPiece[k % pieces.length].length >= places[k % pieces.length]) {
      k++;
      tour++;
    }
    if (tour === pieces.length) break;
    parPiece[k % pieces.length].push(s);
    k++;
  }
  return parPiece;
}

// ─── où il en est ──────────────────────────────────────────────────────────────────────────────────
export type EtatPieceVivante = {
  piece: Piece;
  /** 🩺 La vidéo rangée n'en était pas une : réparée (sans rien recommander), ou effacée (à refaire). */
  alerte?: string;
  decor: boolean;
  faites: EtapeVivante[];
  aFaire: EtapeVivante[];
  /** La vue (signée) et la vidéo (signée). */
  vue?: string;
  video?: string;
  objets?: ObjetsVus;
  vedettes: { cle: string; nom: string; dit: string }[];
  /** La vidéo commandée, pas encore rangée : depuis quand, et où elle en est (en %, si le moteur le dit). */
  videoEnCours?: { depuis: string; progres?: number };
  figurine?: string;
  enCours: boolean;
  pieces: Record<Piece, number>;
};

export async function etatDeLaPieceVivante(supabase: Supabase, h: string, p: Piece): Promise<EtatPieceVivante> {
  const listes = await Promise.all(PIECES.map((x) => depotDans(supabase, dossier(h, x)).lister().catch(() => [] as string[])));
  const d = depotDans(supabase, dossier(h, p));
  // (🩺 la vidéo rangée est-elle une vidéo ? sinon : réparée, ou effacée)
  const verifiee = listes[PIECES.indexOf(p)].includes("video.mp4") ? await verifierLaVideo(d) : null;
  if (verifiee?.etat === "effacee") listes[PIECES.indexOf(p)] = listes[PIECES.indexOf(p)].filter((n) => n !== "video.mp4");
  const noms = listes[PIECES.indexOf(p)];
  const [monde, perso] = await Promise.all([lireFicheMonde(supabase, h).catch(() => null), lireFichePerso(supabase, h).catch(() => ({ fiche: null }))]);
  const faites = ETAPES_VIVANTES.filter((e) => noms.includes(FICHIERS[e]));
  const assise = perso.fiche?.style === "collection-1" ? s(perso.fiche.references.assise?.chemin) : "";
  const commande = noms.includes("video.json") ? json(await d.lire("video.json").catch(() => null)) : {};
  const enCours = noms.includes(VERROU) && Date.now() - (Number(json(await d.lire(VERROU).catch(() => null)).le) || 0) < DUREE_VERROU;
  return {
    piece: p,
    ...(verifiee?.alerte ? { alerte: verifiee.alerte } : {}),
    decor: Boolean(monde?.references.decor),
    faites,
    aFaire: ETAPES_VIVANTES.filter((e) => !faites.includes(e)),
    ...(faites.includes("image") ? { vue: await signer(supabase, `${dossier(h, p)}/vue.webp`) } : {}),
    ...(faites.includes("video") ? { video: await signer(supabase, `${dossier(h, p)}/video.mp4`) } : {}),
    ...(faites.includes("objets") ? { objets: objetsValides(p, json(await d.lire("objets.json").catch(() => null))) } : {}),
    vedettes: PLANS_ENTIERS[p].vedettes.map(({ cle: k, nom, dit }) => ({ cle: k, nom, dit })),
    ...(!faites.includes("video") && s(commande.id) ? { videoEnCours: { depuis: s(commande.le), ...(typeof commande.progres === "number" ? { progres: commande.progres } : {}) } } : {}),
    ...(assise ? { figurine: await signer(supabase, assise) } : {}),
    enCours,
    pieces: Object.fromEntries(PIECES.map((x, i) => [x, ETAPES_VIVANTES.filter((e) => listes[i].includes(FICHIERS[e])).length])) as Record<Piece, number>,
  };
}

// ─── les images ────────────────────────────────────────────────────────────────────────────────────
/** La vue du téléphone : le milieu de l'image, en 9:16. */
export const laVue = (png: Buffer) => sharp(png).resize(1024, 1536, { fit: "cover" }).extract({ left: (1024 - VUE.l) / 2, top: 0, width: VUE.l, height: VUE.h }).webp({ quality: 88 }).toBuffer();
/** Ce que reçoit le moteur vidéo : la vue, exactement à sa taille. */
export const pourLaVideo = (vue: Buffer) => sharp(vue).resize(TAILLE_VIDEO.l, TAILLE_VIDEO.h, { fit: "cover" }).png().toBuffer();

async function voirLesObjets(p: Piece, vue: Buffer): Promise<ObjetsVus | { erreur: string }> {
  const jpeg = await sharp(vue).resize(576, 1024).jpeg({ quality: 82 }).toBuffer();
  const r = await fetch(`${base()}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${cle()}` },
    body: JSON.stringify({
      model: modeleVision(),
      response_format: { type: "json_object" },
      max_completion_tokens: 2000,
      messages: [
        { role: "system", content: consigneObjets(p) },
        { role: "user", content: [{ type: "image_url", image_url: { url: `data:image/jpeg;base64,${jpeg.toString("base64")}` } }] },
      ],
    }),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  if (!r?.ok) return { erreur: `Le modèle qui voit les images n’a pas répondu (${r?.status ?? "réseau"}).` };
  const j = (await r.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[] };
  const vus = objetsValides(p, enPourcentages(json(Buffer.from(j.choices?.[0]?.message?.content ?? "{}"))));
  return vus.objets.length ? vus : { erreur: "Le modèle n’a trouvé aucune des vedettes dans l’image : refais l’image." };
}

/** Ce que dit le moteur vidéo quand il refuse (son message, court). */
const raison = async (r: Response) => {
  const t = await r.text().catch(() => "");
  return s((json(Buffer.from(t)).error as { message?: string } | undefined)?.message || t).slice(0, 220);
};

/**
 * 🔌 OÙ COMMANDER LA VIDÉO (le 14 novembre, l'essai du propriétaire : « sora-2 refuse : 404 », sans un mot — l'adresse
 * du moteur d'images ne connaissait pas les vidéos) : `OPENAI_VIDEO_API_KEY` (et `OPENAI_VIDEO_BASE_URL`, sinon OpenAI)
 * d'abord ; puis le branchement du moteur d'images ; puis `OPENAI_API_KEY`, chez OpenAI, s'il est différent.
 */
type Branchement = { nom: "video" | "images" | "openai"; base: string; cle: string };
const OPENAI = "https://api.openai.com";
export function branchementsVideo(): Branchement[] {
  const l: Branchement[] = [];
  const ajouter = (b: Branchement) => b.cle && !l.some((x) => x.base === b.base && x.cle === b.cle) && l.push(b);
  ajouter({ nom: "video", base: s(process.env.OPENAI_VIDEO_BASE_URL) || OPENAI, cle: s(process.env.OPENAI_VIDEO_API_KEY) });
  ajouter({ nom: "images", base: base(), cle: cle() });
  ajouter({ nom: "openai", base: OPENAI, cle: s(process.env.OPENAI_API_KEY) });
  return l;
}
const hote = (u: string) => {
  try {
    return new URL(u).host;
  } catch {
    return u;
  }
};
/** Les moteurs vidéo du compte (ceux dont le nom commence par « sora ») : le moins cher d'abord. */
async function modelesVideoDuCompte(b: Branchement): Promise<string[]> {
  const r = await fetch(`${b.base}/v1/models`, { headers: { authorization: `Bearer ${b.cle}` }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (!r?.ok) return [];
  const j = (await r.json().catch(() => ({}))) as { data?: { id?: string }[] };
  const ids = (j.data ?? []).map((m) => s(m.id)).filter((id) => /^sora/i.test(id));
  return [...ids.filter((id) => !/pro/i.test(id)), ...ids.filter((id) => /pro/i.test(id))];
}

async function commanderLaVideo(p: Piece, vue: Buffer): Promise<{ id: string; branchement: Branchement["nom"]; modele: string } | { erreur: string }> {
  const image = await pourLaVideo(vue);
  const essayer = async (b: Branchement, modele: string) => {
    const forme = new FormData();
    forme.append("model", modele);
    forme.append("prompt", consigneVivante(p));
    forme.append("seconds", secondes());
    forme.append("size", `${TAILLE_VIDEO.l}x${TAILLE_VIDEO.h}`);
    forme.append("input_reference", new File([new Uint8Array(image)], "piece.png", { type: "image/png" }));
    return fetch(`${b.base}/v1/videos`, { method: "POST", headers: { authorization: `Bearer ${b.cle}` }, body: forme, signal: AbortSignal.timeout(60_000) }).catch(() => null);
  };
  const refus: string[] = [];
  for (const b of branchementsVideo()) {
    const deja = new Set<string>();
    for (const modele of [modeleVideo()]) {
      deja.add(modele);
      let r = await essayer(b, modele);
      // (introuvable : ce moteur, ici, n'existe pas — les moteurs vidéo du compte, s'il en a d'autres)
      if (r?.status === 404) {
        refus.push(`${modele} chez ${hote(b.base)} : 404 ${await raison(r)}`.trim());
        for (const autre of (await modelesVideoDuCompte(b)).filter((m) => !deja.has(m)).slice(0, 2)) {
          deja.add(autre);
          r = await essayer(b, autre);
          if (r?.ok) {
            const j = (await r.json().catch(() => ({}))) as { id?: string };
            if (s(j.id)) return { id: s(j.id), branchement: b.nom, modele: autre };
          }
          if (r) refus.push(`${autre} chez ${hote(b.base)} : ${r.status} ${r.ok ? "" : await raison(r)}`.trim());
        }
        continue;
      }
      if (!r) {
        refus.push(`chez ${hote(b.base)} : pas de réponse`);
        continue;
      }
      if (!r.ok) return { erreur: `Le moteur vidéo (${modele}, chez ${hote(b.base)}) refuse : ${r.status} ${await raison(r)}`.trim() };
      const j = (await r.json().catch(() => ({}))) as { id?: string };
      if (s(j.id)) return { id: s(j.id), branchement: b.nom, modele };
      refus.push(`${modele} chez ${hote(b.base)} : pas de commande rendue`);
    }
  }
  return { erreur: refus.length ? `Le moteur vidéo refuse — ${refus.join(" ; ")}. Une clé OpenAI qui ouvre les vidéos (OPENAI_VIDEO_API_KEY) peut être ajoutée dans Vercel.` : "Le moteur vidéo n’est pas branché ici." };
}
// ─── 🎥 LE MOTEUR VIDÉO DE GOOGLE (GEMINI OMNI FLASH) ─────────────────────────────────────────────────
/**
 * LE 14 NOVEMBRE (le propriétaire : « Sora 2 n'existe plus, il me semble ») : OpenAI a fermé son moteur vidéo (Sora 2,
 * l'API « Videos ») le 24 septembre 2026. Puis, le soir même, Veo refuse partout (404) : Google a fermé Veo dans l'API
 * Gemini le 22 octobre 2026 (il ne reste que sur Google Cloud). Son remplaçant, avec la même clé (AI Studio) : GEMINI
 * OMNI FLASH, par l'API « Interactions » (`POST /v1beta/interactions`, le format du kit officiel `@google/genai` 3.3) —
 * la consigne et l'image en entrée, une vidéo en sortie (`response_format: { type: "video", aspect_ratio, resolution,
 * duration }`), faite en arrière-plan (`background`), suivie (`GET /v1beta/interactions/<id>`), puis rendue dans ses
 * étapes (`steps[].content[]`, `type: "video"` : en ligne, ou à télécharger). L'image est à la fois la PREMIÈRE et la
 * DERNIÈRE image de la vidéo (`<FIRST_FRAME>@Image1`, `<LAST_FRAME>@Image1`) : une boucle sans couture.
 *
 * La clé : `GEMINI_VIDEO_API_KEY`, sinon la clé Gemini des figurines, sinon la clé commune ; `GEMINI_VIDEO_BASE_URL`.
 * Le moteur : `GEMINI_VIDEO_MODEL`, sinon ceux du compte (`/v1beta/models`, « omni »), le plus récent d'abord, le
 * définitif avant l'aperçu. `VIDEO_MOTEUR=openai` revient à OpenAI (si un jour il rouvre).
 */
export const cleGoogle = () => s(process.env.GEMINI_VIDEO_API_KEY) || s(process.env.FIGURINE_GEMINI_API_KEY) || s(process.env.GEMINI_API_KEY) || s(process.env.GOOGLE_API_KEY);
export const baseGoogle = () => s(process.env.GEMINI_VIDEO_BASE_URL) || s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
export const moteurVideo = (): "google" | "openai" => {
  const m = s(process.env.VIDEO_MOTEUR).toLowerCase();
  if (m === "openai") return "openai";
  return m === "google" || m === "veo" || cleGoogle() ? "google" : "openai";
};
/** Si le compte ne dit pas ses moteurs : ceux-ci, dans cet ordre. */
const MODELES_OMNI = ["gemini-omni-1.2-flash", "gemini-omni-1.1-flash", "gemini-omni-flash-preview"];
/**
 * 💶 LE COÛT : Omni Flash se paie à la seconde de vidéo (environ 0,10 $ la seconde en 720p, novembre 2026). Pour une
 * boucle où seules les choses vivent, QUATRE secondes en 720p suffisent : environ 0,40 $ la vidéo.
 * `GEMINI_VIDEO_SECONDES` (de 3 à 10) et `GEMINI_VIDEO_MODEL` pour autre chose.
 */
const secondesVideo = () => {
  const n = Number(s(process.env.GEMINI_VIDEO_SECONDES));
  return Number.isInteger(n) && n >= 3 && n <= 10 ? n : 4;
};
export async function modelesOmni(): Promise<string[]> {
  const force = s(process.env.GEMINI_VIDEO_MODEL);
  const r = await fetch(`${baseGoogle()}/v1beta/models?pageSize=1000`, { headers: { "x-goog-api-key": cleGoogle() }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  const j = (r?.ok ? await r.json().catch(() => ({})) : {}) as { models?: { name?: string }[] };
  const vus = (j.models ?? []).map((m) => s(m.name).replace(/^models\//, "")).filter((n) => /omni/i.test(n));
  // (le plus récent d'abord ; le définitif avant l'aperçu)
  const version = (id: string) => Number(/(\d+(?:\.\d+)?)/.exec(id)?.[1] ?? 0);
  const tries = [...vus].sort((a, b) => Number(/preview/i.test(a)) - Number(/preview/i.test(b)) || version(b) - version(a) || a.localeCompare(b));
  return [...new Set([...(force ? [force] : []), ...(tries.length ? tries : MODELES_OMNI)])].slice(0, 4);
}
const commanderChezGoogle = async (p: Piece, vue: Buffer) => commanderUneVideoGoogle(consigneVivante(p), await pourLaVideo(vue));
/** 🎥 Une vidéo commandée chez Google (Omni Flash) : sa consigne, et l'image de départ (déjà à 720 × 1280). Aussi pour son univers. */
export async function commanderUneVideoGoogle(
  consigne: string,
  image: Buffer,
  /** (🎬 les rushes de la mini-série : 360p, 3 s, sans revenir à l'image de départ ; par défaut une boucle en 720p) */
  o: { resolution?: "360p" | "720p"; secondes?: number; boucle?: boolean; /** 🎭 en 16:9 (l'image de départ aussi) */ large?: boolean } = {},
): Promise<{ id: string; modele: string } | { erreur: string }> {
  if (!cleGoogle()) return { erreur: "Le moteur vidéo de Google n’est pas branché ici (GEMINI_VIDEO_API_KEY)." };
  const texte = `${o.boucle === false ? "<FIRST_FRAME>@Image1" : "<FIRST_FRAME>@Image1 <LAST_FRAME>@Image1"}\n${consigne}`;
  const input = [
    { type: "text", text: texte },
    { type: "image", data: image.toString("base64"), mime_type: "image/png" },
  ];
  const format = { type: "video", aspect_ratio: o.large ? "16:9" : "9:16", resolution: o.resolution ?? "720p" };
  const duree = `${o.secondes ?? secondesVideo()}s`;
  // (refusée pour sa forme : la suivante — sans durée imposée, puis sans arrière-plan : la réponse attend la vidéo)
  const formes = [
    { input, response_format: { ...format, duration: duree }, background: true },
    { input, response_format: format, background: true },
    { input, response_format: { ...format, duration: duree } },
    { input, response_format: format },
  ];
  const refus: string[] = [];
  for (const modele of await modelesOmni()) {
    for (const forme of formes) {
      const r = await fetch(`${baseGoogle()}/v1beta/interactions`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
        body: JSON.stringify({ model: modele, ...forme }),
        signal: AbortSignal.timeout(forme.background ? 60_000 : 110_000),
      }).catch(() => null);
      if (!r) {
        refus.push(`${modele} : pas de réponse`);
        break;
      }
      if (r.ok) {
        const j = (await r.json().catch(() => ({}))) as { id?: string; status?: string };
        if (/^[\w.-]+$/.test(s(j.id))) return { id: s(j.id), modele };
        refus.push(`${modele} : pas de commande rendue`);
        break;
      }
      refus.push(`${modele} : ${r.status} ${await raison(r)}`.trim());
      // (refusée pour sa forme : la suivante ; sinon, ce moteur n'est pas pour nous : le suivant)
      if (r.status !== 400) break;
    }
  }
  return { erreur: `Le moteur vidéo de Google (Gemini Omni) refuse — ${refus.slice(-4).join(" ; ") || "aucun moteur vidéo sur ce compte"}.` };
}
/** La vidéo, dans les étapes de l'interaction (ou ailleurs dans la réponse) : la dernière qui a des octets ou une adresse. */
function videoRendue(j: unknown): { data?: string; uri?: string } | null {
  let vue: { data?: string; uri?: string } | null = null;
  const fouiller = (x: unknown) => {
    if (Array.isArray(x)) return x.forEach(fouiller);
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if ((o.type === "video" || /^video\//.test(s(o.mime_type))) && (s(o.data) || s(o.uri))) vue = { ...(s(o.data) ? { data: s(o.data) } : {}), ...(s(o.uri) ? { uri: s(o.uri) } : {}) };
    for (const v of Object.values(o)) if (v && typeof v === "object") fouiller(v);
  };
  fouiller(j);
  return vue;
}
const ENCORE = new Set(["in_progress", "queued", "requires_continuation"]);
/** Où en est la vidéo chez Google : faite (téléchargée, rangée), ratée (la commande s'efface), ou en train (une estimation). */
export async function suivreChezGoogle(d: ReturnType<typeof depotDans>, id: string, depuis: string): Promise<{ fait: true } | { erreur: string } | { progres: number }> {
  if (!/^[\w.-]+$/.test(id)) return { erreur: "La commande de la vidéo est illisible : refais-la." };
  const r = await fetch(`${baseGoogle()}/v1beta/interactions/${encodeURIComponent(id)}`, { headers: { "x-goog-api-key": cleGoogle() }, signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!r?.ok) return { erreur: `Le moteur vidéo ne dit pas où en est la vidéo (${r ? `${r.status} ${await raison(r)}`.trim() : "réseau"}).` };
  const j = (await r.json().catch(() => ({}))) as { status?: string; errors?: { message?: string }[]; error?: { message?: string } };
  const rater = async (pourquoi: string) => {
    await d.effacer("video.json").catch(() => undefined);
    return { erreur: `La vidéo a échoué : ${pourquoi}. Touche « Continuer » pour la recommander.` };
  };
  const statut = s(j.status);
  if (ENCORE.has(statut)) return { progres: Math.min(95, Math.round(((Date.now() - (Date.parse(depuis) || Date.now())) / 120_000) * 100)) };
  const pourquoi = [...(j.errors ?? []).map((e) => s(e.message)), s(j.error?.message)].filter(Boolean).join(" ; ");
  if (statut && statut !== "completed") return rater(`${statut}${pourquoi ? ` (${pourquoi})` : ""}`);
  const v = videoRendue(j);
  if (!v) return rater(pourquoi || "aucune vidéo rendue");
  const recue = v.data ? { video: Buffer.from(v.data, "base64") } : await telechargerChezGoogle(v.uri!);
  if ("erreur" in recue) return { erreur: recue.erreur };
  if (!estUneVideo(recue.video)) return { erreur: `La vidéo est faite, mais ce qui est rendu n’est pas une vidéo (${apercu(recue.video)}) : réessaie.` };
  await d.ecrire("video.mp4", recue.video, "video/mp4");
  return { fait: true };
}

/**
 * 🩺 EST-CE UNE VIDÉO ? (le 15 novembre, l'essai du propriétaire : « faite », et rien ne bouge — ce qui avait été rangé
 * n'était sans doute pas une vidéo : la fiche du fichier chez Google, pas ses octets). Une MP4 (ou MOV) a « ftyp » à son
 * cinquième octet ; une WebM commence par 1A 45 DF A3.
 */
export const estUneVideo = (b: Buffer | null): b is Buffer => Boolean(b && b.length > 1000 && (b.subarray(4, 8).toString("latin1") === "ftyp" || b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))));
const apercu = (b: Buffer) => `${b.length} octets : « ${b.subarray(0, 90).toString("utf8").replace(/[^\x20-\x7e]/g, "·")} »`;
/** L'adresse qui donne les octets d'un fichier de l'API Gemini (`…/files/<id>` → `…/files/<id>:download?alt=media`). */
const pourTelecharger = (u: string) => {
  const m = /^(https?:\/\/[^?#]+\/files\/[\w-]+)(?:\?[^#]*)?$/.exec(u);
  return m ? `${m[1]}:download?alt=media` : u;
};
/** (la clé ne part que chez Google) */
const enteteGoogle = (u: string): Record<string, string> => {
  try {
    const hote = new URL(u).host;
    return hote.endsWith("googleapis.com") || u.startsWith(baseGoogle()) ? { "x-goog-api-key": cleGoogle() } : {};
  } catch {
    return {};
  }
};
/** 📥 La vidéo rendue par une adresse : ses octets — et si c'est la fiche du fichier (du JSON), l'adresse qu'elle donne. */
async function telechargerChezGoogle(uri: string): Promise<{ video: Buffer } | { erreur: string }> {
  const absolue = /^https?:\/\//.test(uri) ? uri : `${baseGoogle()}/v1beta/${uri.replace(/^\/+/, "").replace(/^v1beta\//, "")}`;
  const essais: string[] = [];
  const ajouter = (u: string) => {
    if (u && !essais.includes(u)) essais.push(u);
  };
  ajouter(pourTelecharger(absolue));
  ajouter(absolue);
  const vus: string[] = [];
  for (let i = 0; i < essais.length && i < 6; i++) {
    const c = await fetch(essais[i], { headers: enteteGoogle(essais[i]), signal: AbortSignal.timeout(90_000) }).catch(() => null);
    if (!c?.ok) {
      vus.push(`${c?.status ?? "réseau"}`);
      continue;
    }
    const b = Buffer.from(await c.arrayBuffer());
    if (estUneVideo(b)) return { video: b };
    vus.push(`${c.headers.get("content-type") ?? "?"}, ${apercu(b)}`);
    const fiche = json(b);
    const f = (fiche.file && typeof fiche.file === "object" ? fiche.file : fiche) as Record<string, unknown>;
    for (const k of ["downloadUri", "download_uri", "uri"]) {
      const x = s(f[k]);
      if (/^https?:\/\//.test(x)) {
        ajouter(pourTelecharger(x));
        ajouter(x);
      }
    }
  }
  return { erreur: `La vidéo est faite, mais ne se télécharge pas comme une vidéo (${vus.join(" ; ").slice(0, 300)}) : réessaie.` };
}
/**
 * 🩺 La vidéo rangée (`video.mp4`) : une vidéo — bonne ; la fiche d'un fichier Google — réparée (ses octets téléchargés,
 * rien n'est recommandé ni repayé) ; autre chose — effacée (à refaire).
 */
export async function verifierLaVideo(d: ReturnType<typeof depotDans>): Promise<{ etat: "absente" | "bonne" | "reparee" | "effacee"; alerte?: string }> {
  const b = await d.lire("video.mp4").catch(() => null);
  if (!b) return { etat: "absente" };
  if (estUneVideo(b)) return { etat: "bonne" };
  const fiche = json(b);
  const f = (fiche.file && typeof fiche.file === "object" ? fiche.file : fiche) as Record<string, unknown>;
  const adresse = s(f.downloadUri) || s(f.download_uri) || s(f.uri) || s(f.name);
  if (adresse && cleGoogle()) {
    const r = await telechargerChezGoogle(adresse);
    if ("video" in r) {
      await d.ecrire("video.mp4", r.video, "video/mp4");
      return { etat: "reparee", alerte: "La vidéo rangée n’était pas une vidéo (la fiche du fichier chez Google) : elle est réparée, sans rien repayer." };
    }
  }
  await d.effacer("video.mp4").catch(() => undefined);
  return { etat: "effacee", alerte: `La vidéo rangée n’était pas une vidéo (${apercu(b).slice(0, 140)}) : elle est effacée — refais-la.` };
}

const branchementDe = (nom: unknown) => branchementsVideo().find((b) => b.nom === nom) ?? branchementsVideo()[0] ?? { nom: "images" as const, base: base(), cle: cle() };

/** Où en est la vidéo commandée : faite (et rangée), ratée (la commande s'efface), ou en train. */
async function suivreLaVideo(d: ReturnType<typeof depotDans>, id: string, b: Branchement): Promise<{ fait: true } | { erreur: string } | { progres: number }> {
  const r = await fetch(`${b.base}/v1/videos/${encodeURIComponent(id)}`, { headers: { authorization: `Bearer ${b.cle}` }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
  if (!r?.ok) return { erreur: `Le moteur vidéo ne dit pas où en est la vidéo (${r?.status ?? "réseau"}).` };
  const j = (await r.json().catch(() => ({}))) as { status?: string; progress?: number; error?: { message?: string } };
  if (j.status === "failed") {
    await d.effacer("video.json").catch(() => undefined);
    return { erreur: `La vidéo a échoué : ${s(j.error?.message) || "le moteur n’a pas dit pourquoi"}. Touche « Continuer » pour la recommander.` };
  }
  if (j.status !== "completed") return { progres: typeof j.progress === "number" ? Math.round(j.progress) : 0 };
  const c = await fetch(`${b.base}/v1/videos/${encodeURIComponent(id)}/content`, { headers: { authorization: `Bearer ${b.cle}` }, signal: AbortSignal.timeout(90_000) }).catch(() => null);
  if (!c?.ok) return { erreur: `La vidéo est faite, mais ne se télécharge pas (${c?.status ?? "réseau"}) : réessaie.` };
  await d.ecrire("video.mp4", Buffer.from(await c.arrayBuffer()), "video/mp4");
  return { fait: true };
}

/** 🛠️ Un passage : la prochaine étape qui manque (la vidéo : la commander, puis, aux passages suivants, la suivre). */
export async function fabriquerLaPieceVivante(supabase: Supabase, h: string, p: Piece, avant: number): Promise<{ fait?: EtapeVivante; progres?: number; erreur?: string }> {
  const d = depotDans(supabase, dossier(h, p));
  const noms = await d.lister().catch(() => [] as string[]);
  const etape = ETAPES_VIVANTES.find((e) => !noms.includes(FICHIERS[e]));
  if (!etape) return {};
  const chemin = s((await lireFicheMonde(supabase, h).catch(() => null))?.references.decor?.chemin);
  if (!chemin) return { erreur: "Crée d’abord ton univers (/univers/monde) : ta maison se fait dans son style." };
  if (!cle()) return { erreur: "Le moteur d’image n’est pas branché ici." };
  if (noms.includes(VERROU) && Date.now() - (Number(json(await d.lire(VERROU)).le) || 0) < DUREE_VERROU) return { erreur: "Un passage est déjà en train : patiente une minute." };
  // LE VERROU EST À NOUS ? Écrit, puis relu : de deux passages arrivés ensemble, seul le dernier écrit continue
  const qui = randomUUID();
  await d.ecrire(VERROU, Buffer.from(JSON.stringify({ le: Date.now(), qui })), "application/json");
  await new Promise((ok) => setTimeout(ok, 400));
  if (json(await d.lire(VERROU)).qui !== qui) return { erreur: "Un passage est déjà en train : patiente une minute." };
  try {
    if (etape === "image") {
      const decor = await telecharger(supabase, chemin);
      if (!decor) return { erreur: "Le décor de ton univers est introuvable." };
      // (une autre pièce déjà faite — le salon, pour la télé et la terrasse : la maison se tient)
      const v = PLANS_ENTIERS[p].voisine;
      const voisine = v ? await depotDans(supabase, dossier(h, v)).lire("image.png").catch(() => null) : null;
      const r = await demanderUneImage({ images: voisine ? [decor, voisine] : [decor], consigne: consigneEntiere(p, Boolean(voisine)), transparent: false, fidelite: "low", avant, cle: cle(), base: base(), qualite: "high", taille: "1024x1536" });
      if ("erreur" in r) return { erreur: r.erreur };
      const png = await sharp(r.png).resize(1024, 1536, { fit: "cover" }).png().toBuffer();
      await d.ecrire("image.png", png, "image/png");
      await d.ecrire("vue.webp", await laVue(png), "image/webp");
      return { fait: etape };
    }
    const vue = await d.lire("vue.webp");
    if (!vue) return { erreur: "L’image de la pièce est introuvable : refais-la." };
    if (etape === "objets") {
      const vus = await voirLesObjets(p, vue);
      if ("erreur" in vus) return { erreur: vus.erreur };
      await d.ecrire("objets.json", Buffer.from(JSON.stringify(vus)), "application/json");
      return { fait: etape };
    }
    // la vidéo : commandée une fois, puis suivie
    const commande = json(await d.lire("video.json").catch(() => null));
    if (!s(commande.id)) {
      // (🎥 chez Google, Gemini Omni — OpenAI a fermé le sien ; `VIDEO_MOTEUR=openai` y revient)
      const google = moteurVideo() === "google";
      const c = google ? await commanderChezGoogle(p, vue) : await commanderLaVideo(p, vue);
      if ("erreur" in c) return { erreur: c.erreur };
      await d.ecrire("video.json", Buffer.from(JSON.stringify({ id: c.id, le: new Date().toISOString(), modele: c.modele, ...(google ? { moteur: "google" } : { branchement: (c as { branchement?: string }).branchement }) })), "application/json");
      return { progres: 0 };
    }
    const suite = commande.moteur === "google" ? await suivreChezGoogle(d, s(commande.id), s(commande.le)) : await suivreLaVideo(d, s(commande.id), branchementDe(commande.branchement));
    if ("erreur" in suite) return { erreur: suite.erreur };
    if ("progres" in suite) {
      await d.ecrire("video.json", Buffer.from(JSON.stringify({ ...commande, progres: suite.progres })), "application/json");
      return { progres: suite.progres };
    }
    await d.effacer("video.json").catch(() => undefined);
    return { fait: "video" };
  } finally {
    if (json(await d.lire(VERROU).catch(() => null)).qui === qui) await d.effacer(VERROU).catch(() => undefined);
  }
}

// ─── 🏠 dans « Ma maison » ─────────────────────────────────────────────────────────────────────────
export const NOMS_PIECES: Record<Piece, string> = { salon: "Le salon", tele: "La pièce télé", terrasse: "La terrasse" };
export type PieceDeMaMaison = PieceVue & { piece: Piece };

/**
 * 🏠 Ses pièces prêtes (leur image entière faite), pour l'onglet « Ma maison » : la vue et sa vidéo (signées, une
 * heure), ses vedettes repérées. Les siennes seulement ; aucune : une liste vide.
 */
export async function mesPieces(supabase: Supabase, h: string, o: { pourSesVisiteurs?: boolean } = {}): Promise<PieceDeMaMaison[]> {
  const pieces = await Promise.all(
    PIECES.map(async (p): Promise<PieceDeMaMaison | null> => {
      const d = depotDans(supabase, dossier(h, p));
      const noms = await d.lister().catch(() => [] as string[]);
      if (!noms.includes("vue.webp")) return null;
      const [vue, video, objets] = await Promise.all([
        signer(supabase, `${dossier(h, p)}/vue.webp`),
        noms.includes("video.mp4") ? signer(supabase, `${dossier(h, p)}/video.mp4`) : Promise.resolve(""),
        noms.includes("objets.json") ? d.lire("objets.json").then((b) => objetsValides(p, json(b))).catch(() => null) : Promise.resolve(null),
      ]);
      if (!vue) return null;
      // (à ses visiteurs, ce qu'on en dit change de bouche : « Sa chanson du moment », pas « Ta »)
      const vedettes = PLANS_ENTIERS[p].vedettes.map((v) => ({ cle: v.cle, nom: v.nom, dit: o.pourSesVisiteurs ? v.autre : v.dit }));
      return { piece: p, nom: NOMS_PIECES[p], vue, ...(video ? { video } : {}), ...(objets ? { objets } : {}), vedettes };
    }),
  );
  const pretes = pieces.filter((x): x is PieceDeMaMaison => Boolean(x));
  // 📚 ses souvenirs (ce qu'il montre de son étagère), posés sur les étagères de ses pièces
  const avecEtageres = pretes.filter((x) => x.objets?.etageres?.length);
  if (!avecEtageres.length) return pretes;
  const vitrine = await etagereVitrine(supabase, h).catch(() => []);
  const souvenirs: SouvenirPose[] = vitrine.map((v) => ({ id: v.id, emoji: v.emoji, titre: v.titre, ...(v.detail ? { detail: v.detail } : {}) }));
  const parts = repartirSouvenirs(
    avecEtageres.map((x) => ({ etageres: x.objets!.etageres!.length })),
    souvenirs,
  );
  avecEtageres.forEach((x, k) => {
    if (parts[k].length) x.souvenirs = parts[k];
  });
  return pretes;
}

/** ↩️ Refaire une étape : elle, et ce qui en dépend (l'image : tout ; les objets : eux seuls ; la vidéo : elle). */
export async function refaireDeLaPieceVivante(supabase: Supabase, h: string, p: Piece, etape: unknown): Promise<{ error?: string }> {
  const e = ETAPES_VIVANTES.find((x) => x === etape);
  if (!e) return { error: "Quelle étape ?" };
  const d = depotDans(supabase, dossier(h, p));
  const aEffacer = e === "image" ? ["image.png", "vue.webp", "objets.json", "video.json", "video.mp4"] : e === "objets" ? ["objets.json"] : ["video.json", "video.mp4"];
  for (const x of aEffacer) await d.effacer(x).catch(() => undefined);
  return {};
}
