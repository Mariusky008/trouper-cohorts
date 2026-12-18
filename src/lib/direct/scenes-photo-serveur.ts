/**
 * 📸 (lot DP2, `docs/univers/scene-du-jour.md` § 10) SA SCÈNE EN PHOTO. La première fois qu'il choisit un décor, sa
 * figurine y est ajoutée en photo, avec une action, en retouchant la VERSION VIDE du décor (le décor ne bouge pas : les
 * places des amis restent justes). Moteur d'image de Google (`gemini-3.1-flash-image`, la même clé que la vidéo),
 * ≈ 0,07 $ l'image, décidé avec le propriétaire le 12 décembre 2026 : une fois par décor et par personne, gardée.
 *
 * Rangé `<h>/decors/<clé>.webp` (720 × 1280) et `<h>/decors/etat.json` (faits, ratés, en cours, le compte du jour).
 * Garde-fous : deux essais ratés au plus par décor, six nouvelles photos par jour au plus, une seule à la fois par décor.
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { cheminFigurineAssise } from "./calques-figurine-serveur";
import { deposer, ecrireJson, lireJson, lireLigne, signer, telecharger } from "./ma-figurine-serveur";
import { baseGoogle, cleGoogle } from "./pieces-vivantes-serveur";
import { jourParis } from "@/lib/jour-paris";
import { decorPhotoDe, estDecorPhoto, type CleDecorPhoto } from "./scene-du-jour";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (x: unknown) => (typeof x === "string" ? x : "");

export const PHOTOS_SCENE = { ratesMax: 2, parJour: 6, enCoursMs: 3 * 60_000 } as const;

/** Ce que fait sa figurine dans chaque décor (la consigne de l'image, en anglais pour le moteur). */
const ACTIONS: Record<CleDecorPhoto, string> = {
  coloc: "sitting on the sofa, holding a game controller in both hands and laughing, leaning forward",
  chambre: "sitting cross-legged on the bed with a phone in hand, smiling at the screen",
  bureau: "sitting at the desk in front of the laptop, turning towards the camera with a coffee mug and a smile",
  cafe: "sitting at the table with a latte, laughing as if a friend just told a joke",
  cuisine: "standing at the island, flipping a pancake in a pan with a proud smile",
  fac: "sitting on the steps with the tote bag, laughing, a coffee cup in hand",
  train: "sitting in a window seat at the table, looking at the phone and laughing, one earbud in",
  salle: "sitting on the weight bench with a towel around the neck, flexing one arm with a grin",
  soiree: "dancing in the middle of the room with one arm up, having fun",
  plage: "sitting on a beach towel, laughing out loud, head slightly thrown back, holding a can of soda",
  rooftop: "sitting in a lounge chair with a drink, looking at the skyline with a relaxed smile",
  parc: "sitting on the picnic blanket, biting into an apple and laughing",
  lune: "sitting on the low lunar rock, waving at the camera, grey dust on the shoes",
  espace: "sitting in a lounge seat in front of the window, pointing at the Earth with amazement",
  tokyo: "sitting on a plastic stool in front of the ramen stall, holding chopsticks and a bowl, smiling",
  insolite: "sitting in the armchair in the desert, reading a book, calm and amused",
};

export const cheminPhotoDecor = (h: string, cle: string) => `${h}/decors/${cle}.webp`;
const cheminEtat = (h: string) => `${h}/decors/etat.json`;
/** `rates` : les essais ratés du jour, par décor (remis à zéro chaque jour) ; `erreur` : la dernière raison d'un raté (pour l'admin). */
type EtatPhotos = { faits: string[]; rates: Record<string, number>; enCours: Record<string, string>; jour: string; nJour: number; erreur?: string };
async function lireEtat(supabase: Supabase, h: string): Promise<EtatPhotos> {
  const e = (await lireJson<Partial<EtatPhotos>>(supabase, cheminEtat(h)).catch(() => null)) ?? {};
  return {
    faits: Array.isArray(e.faits) ? e.faits.filter((x): x is CleDecorPhoto => estDecorPhoto(x)) : [],
    rates: e.rates && typeof e.rates === "object" ? e.rates : {},
    enCours: e.enCours && typeof e.enCours === "object" ? e.enCours : {},
    jour: s(e.jour),
    nJour: Number(e.nJour) || 0,
    ...(s(e.erreur) ? { erreur: s(e.erreur) } : {}),
  };
}
/** (📸 15 décembre 2026) Un nouveau jour : le compte des photos ET les ratés repartent de zéro (deux ratés n'enferment plus un décor pour toujours). */
function auJour(e: EtatPhotos): EtatPhotos {
  const jour = jourParis();
  return e.jour === jour ? e : { ...e, jour, nJour: 0, rates: {} };
}

/** Sa photo de ce décor est-elle faite ? (une lecture ; rien : non) */
export async function photoFaite(supabase: Supabase, h: string, decor: string | null | undefined): Promise<CleDecorPhoto | null> {
  const cle = decorPhotoDe(decor).cle;
  return (await lireEtat(supabase, h)).faits.includes(cle) ? cle : null;
}

/**
 * 📸 (14 décembre 2026, le propriétaire : « la photo faite dès le choix du décor ») Où en est sa photo de ce décor, pour
 * l'aperçu de « Ta scène prend vie » : faite (l'adresse), en train de se faire, ratée deux fois, ou six nouvelles aujourd'hui.
 */
export async function etatPhotoDecor(supabase: Supabase, h: string, decor: unknown): Promise<{ url?: string; enCours?: true; rate?: true; plein?: true }> {
  if (!estDecorPhoto(decor)) return {};
  const e = auJour(await lireEtat(supabase, h));
  if (e.faits.includes(decor)) {
    const url = await signer(supabase, cheminPhotoDecor(h, decor)).catch(() => "");
    return url ? { url } : {};
  }
  const depuis = Date.parse(e.enCours[decor] ?? "");
  if (depuis && Date.now() - depuis < PHOTOS_SCENE.enCoursMs) return { enCours: true };
  if ((e.rates[decor] ?? 0) >= PHOTOS_SCENE.ratesMax) return { rate: true };
  if (e.nJour >= PHOTOS_SCENE.parJour) return { plein: true };
  return {};
}

/** L'adresse signée de sa photo de ce décor (seulement si la fiche dit qu'elle est faite). */
export async function adressePhotoDecor(supabase: Supabase, h: string, photo: string | undefined, decor: string | null | undefined): Promise<string> {
  if (!photo || photo !== decorPhotoDe(decor).cle) return "";
  return signer(supabase, cheminPhotoDecor(h, photo)).catch(() => "");
}

/**
 * Le moteur d'image : la version vide du décor, sa figurine, la consigne ; l'image rendue en 720 × 1280. Un moteur qui
 * refuse (quota, modèle retiré) passe la main au suivant. 90 s au plus chacun : la route vit 120 s, un raté doit être noté.
 */
async function retoucher(decor: Buffer, figurine: Buffer, consigne: string): Promise<Buffer | { erreur: string }> {
  const modeles = [...new Set([s(process.env.SCENES_PHOTO_MODELE), "gemini-3.1-flash-image", "gemini-2.5-flash-image"].filter(Boolean))];
  const png = async (b: Buffer) => (await sharp(b).png().toBuffer()).toString("base64");
  const corps = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: consigne }, { inlineData: { mimeType: "image/png", data: await png(decor) } }, { inlineData: { mimeType: "image/png", data: await png(figurine) } }] }],
    generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16" } },
  });
  const debut = Date.now();
  let erreur = "Le moteur d’image de Google ne répond pas.";
  for (const modele of modeles) {
    const reste = 105_000 - (Date.now() - debut);
    if (reste < 20_000) break;
    const r = await fetch(`${baseGoogle()}/v1beta/models/${modele}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
      body: corps,
      signal: AbortSignal.timeout(Math.min(90_000, reste)),
    }).catch(() => null);
    if (!r) {
      erreur = `${modele} : pas de réponse à temps.`;
      continue;
    }
    if (!r.ok) {
      erreur = `${modele} refuse : ${r.status} ${(await r.text().catch(() => "")).slice(0, 160)}`.trim();
      continue;
    }
    const j = (await r.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
    const d = (j.candidates?.[0]?.content?.parts ?? []).find((p) => p.inlineData?.data)?.inlineData?.data;
    if (!d) {
      erreur = `${modele} n’a pas rendu d’image.`;
      continue;
    }
    return sharp(Buffer.from(d, "base64")).resize(720, 1280, { fit: "cover" }).webp({ quality: 80 }).toBuffer();
  }
  return { erreur };
}

const consigneDe = (cle: CleDecorPhoto) =>
  `The FIRST image is a photo of a place: keep it EXACTLY identical (same framing, camera, objects, light and colours). ` +
  `Add into it the collectible caricature figurine shown in the SECOND image (big head, small body): same face, hair, clothes and identity, ` +
  `but not its seat, cube, base, spring, stand or background, and not its pose (if the second image shows only the upper body, give it a full small body with matching trousers and shoes). ` +
  `The figurine is ${ACTIONS[cle]}. Integrate it naturally: same light direction and colour on it, contact shadows, correct perspective and realistic scale, ` +
  `the whole figurine visible from head to shoes. Photorealistic, cinematic. No text, no letters, no logos, no watermark.`;

/**
 * Fait sa photo de ce décor, si elle n'est pas déjà faite (ni en cours, ni ratée deux fois, ni au-delà de six par jour).
 * `origine` : l'adresse du site, pour lire la version vide du décor. La fiche du jour apprend qu'elle est faite.
 */
export async function fairePhotoDuDecor(supabase: Supabase, h: string, decor: unknown, origine: string): Promise<{ fait?: true; deja?: true; erreur?: string }> {
  if (!estDecorPhoto(decor)) return { erreur: "Ce décor n’existe pas." };
  if (!cleGoogle()) return { erreur: "Le moteur d’image n’est pas branché." };
  const cle = decor;
  const etat = auJour(await lireEtat(supabase, h));
  if (etat.faits.includes(cle)) {
    await marquerLaFicheDuJour(supabase, h, cle);
    return { deja: true };
  }
  if ((etat.rates[cle] ?? 0) >= PHOTOS_SCENE.ratesMax) return { erreur: "Cette photo n’a pas pu se faire." };
  if (etat.nJour >= PHOTOS_SCENE.parJour) return { erreur: "Assez de nouvelles photos pour aujourd’hui." };
  const depuis = Date.parse(etat.enCours[cle] ?? "");
  if (depuis && Date.now() - depuis < PHOTOS_SCENE.enCoursMs) return { erreur: "Elle est en train de se faire." };
  const chemin = await cheminFigurine(supabase, h);
  if (!chemin) return { erreur: "Ton Mini-moi n’est pas encore prêt." };
  const [figurine, vide] = await Promise.all([
    telecharger(supabase, chemin),
    fetch(`${origine}/collection/decors/${cle}.webp`, { signal: AbortSignal.timeout(20_000) })
      .then(async (x) => (x.ok ? Buffer.from(await x.arrayBuffer()) : null))
      .catch(() => null),
  ]);
  if (!figurine || !vide) {
    await ecrireJson(supabase, cheminEtat(h), { ...etat, erreur: `${figurine ? "décor" : "figurine"} introuvable (${cle})` });
    return { erreur: "Ton Mini-moi ou le décor est introuvable." };
  }
  etat.enCours[cle] = new Date().toISOString();
  etat.nJour += 1;
  await ecrireJson(supabase, cheminEtat(h), etat);
  const r = await retoucher(vide, figurine, consigneDe(cle));
  const apres = await lireEtat(supabase, h);
  delete apres.enCours[cle];
  Object.assign(apres, { jour: etat.jour, nJour: Math.max(apres.jour === etat.jour ? apres.nJour : 0, etat.nJour) });
  if (apres.jour !== etat.jour) apres.rates = {};
  if (!Buffer.isBuffer(r) || !(await deposer(supabase, cheminPhotoDecor(h, cle), r, "image/webp").catch(() => false))) {
    apres.rates[cle] = (apres.rates[cle] ?? 0) + 1;
    const erreur = Buffer.isBuffer(r) ? "La photo n’a pas pu être rangée." : r.erreur;
    await ecrireJson(supabase, cheminEtat(h), { ...apres, erreur: `${cle} : ${erreur}` });
    console.error(`📸 photo du décor ${cle} ratée : ${erreur}`);
    return { erreur };
  }
  if (!apres.faits.includes(cle)) apres.faits.push(cle);
  await ecrireJson(supabase, cheminEtat(h), apres);
  await marquerLaFicheDuJour(supabase, h, cle);
  return { fait: true };
}

/**
 * Sa figurine pour la photo : l'assise du nouveau style, sinon sa figurine de « Ma collection » (`neutre`) — sans elle,
 * la photo ne se faisait jamais et sa figurine restait posée devant le décor (15 décembre 2026).
 */
async function cheminFigurine(supabase: Supabase, h: string): Promise<string | null> {
  const assise = await cheminFigurineAssise(supabase, h).catch(() => null);
  if (assise) return assise;
  const { ligne } = await lireLigne(supabase, h).catch(() => ({ ligne: null }));
  return ligne?.prete_le && s(ligne.neutre) ? s(ligne.neutre) : null;
}

/**
 * 📸 (15 décembre 2026, le propriétaire : « ma figurine se met devant la scène au lieu d'être intégrée ») Sa scène du jour
 * dans un décor photo dont la photo n'est pas faite : elle se fait, d'où qu'elle soit publiée (humeur du matin, studio),
 * dès qu'elle est vue. Rend la clé du décor à suivre (`GET ?photo=`), rien sinon. Les garde-fous restent ceux de
 * `fairePhotoDuDecor` (une à la fois, deux ratés par jour, six par jour).
 */
export function photoAFaire(f: { decor?: string | null; ici?: string; photo?: string } | null | undefined): CleDecorPhoto | null {
  if (!f || f.ici) return null;
  const cle = decorPhotoDe(f.decor).cle;
  return f.photo === cle ? null : cle;
}

/** La fiche de sa scène du jour, dans ce décor, apprend que sa photo est faite. */
async function marquerLaFicheDuJour(supabase: Supabase, h: string, cle: CleDecorPhoto) {
  const chemin = `${h}/scene/${jourParis()}.json`;
  const f = await lireJson<{ decor?: string; photo?: string; ici?: string }>(supabase, chemin).catch(() => null);
  if (!f || f.photo === cle || decorPhotoDe(f.decor).cle !== cle) return;
  await ecrireJson(supabase, chemin, { ...f, photo: cle });
}
