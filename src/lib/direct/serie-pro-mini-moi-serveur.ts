/**
 * 🧸 CLIKME PRO — LE MINI-MOI, AVEC LA RECETTE DE CLIKME (le propriétaire, 23 décembre 2026 : le Mini-moi fait pendant son
 * essai « n'a plus rien à voir avec nos réglages d'OpenAI pour la construction de nos Mini-moi »).
 *
 * La cause : ClikMe Pro faisait ses Mini-moi avec le moteur d'image de Google (`imageDeBase`, gemini-3.1-flash-image) et
 * une consigne courte (« stylized 3D animated character… »), sans décrire le visage ; le cube vert sur lequel il s'assoit
 * revenait parfois en gris, et le détourage le laissait derrière lui.
 *
 * Maintenant, comme « C'est moi ! » de l'appli (`nouvelle-figurine-serveur.ts`) : ses traits décrits d'abord
 * (`decrireTraits`), la tête re-sculptée en caricature de collection (`consigneSculpteeAuBord`, `perso-consignes.ts`),
 * le moteur d'OpenAI en fidélité haute et qualité haute, FOND TRANSPARENT ; puis le Mini-moi est posé sur le vert pur
 * (pour ses rushes), sans siège à détourer. Son Ange, son Démon et les personnages inventés partent de son Mini-moi,
 * avec le même moteur. Sans clé OpenAI, l'ancien chemin (Google) sert encore.
 *
 * Le contrat est celui d'`imageDeBase` : une image 720×1280 sur le vert, ou `{ erreur }`.
 *
 * FICHIER SERVEUR.
 */
import sharp from "sharp";
import { decrireTraits } from "./figurine-pro-serveur";
import { demanderUneImage } from "./moteur-images-serveur";
import { consigneAutreAuBord, consigneMemeAuBord, consigneSculpteeAuBord } from "./perso-consignes";
import { imageDeBase } from "./rushes-serveur";
import { detourer } from "./detourage-vert";

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const cle = () => s(process.env.OPENAI_PERSO_API_KEY) || s(process.env.OPENAI_API_KEY);
const base = () => s(process.env.OPENAI_PERSO_BASE_URL) || s(process.env.OPENAI_BASE_URL) || "https://api.openai.com";
/** La recette de ClikMe est branchée (une clé OpenAI). */
export const recetteClikMe = () => Boolean(cle());

/** ≈ ce que coûte un Mini-moi avec cette recette, en dollars : l'image (≈ 0,04 $ d'après la facture du 12 nov. 2026) et ses traits. */
export const COUT_MINI_MOI = 0.05;

const [L, H] = [720, 1280];
/** Le Mini-moi sur le vert : la moitié de la hauteur au plus, centré, avec de la marge pour les ailes (comme avant). */
async function surLeVert(transparent: Buffer): Promise<Buffer> {
  const rogne = await sharp(transparent).ensureAlpha().trim({ threshold: 1 }).png().toBuffer().catch(() => transparent);
  const fig = await sharp(rogne).resize({ width: Math.round(L * 0.62), height: Math.round(H * 0.56), fit: "inside" }).png().toBuffer();
  const m = await sharp(fig).metadata();
  const [w, h] = [m.width ?? 0, m.height ?? 0];
  return sharp({ create: { width: L, height: H, channels: 3, background: { r: 0, g: 255, b: 0 } } })
    .composite([{ input: fig, left: Math.round((L - w) / 2), top: Math.round(H * 0.56 - h / 2) }])
    .png()
    .toBuffer();
}

/** Le Mini-moi d'une image sur le vert, sans le vert (pour le donner au moteur). */
async function sansLeVert(surVert: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(surVert).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
  detourer(px);
  return sharp(Buffer.from(px), { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function demander(images: Buffer[], consigne: string): Promise<Buffer | { erreur: string }> {
  const r = await demanderUneImage({ images, consigne, transparent: true, fidelite: "high", avant: Date.now() + 170_000, cle: cle(), base: base(), qualite: "high" });
  if ("erreur" in r) return { erreur: r.erreur };
  return surLeVert(r.png);
}

/**
 * 📸 Du selfie d'une vraie personne à son Mini-moi assis au bord (`tenue` : sa tenue de travail, en mots).
 * `secours` : la consigne de l'ancien chemin, si la recette n'est pas branchée.
 */
export async function miniMoiDepuisSelfie(selfie: Buffer, tenue: string, secours: string): Promise<Buffer | { erreur: string }> {
  if (!recetteClikMe()) return imageDeBase(selfie, secours);
  const traits = await decrireTraits(selfie).catch(() => null);
  return demander([selfie], consigneSculpteeAuBord(traits, tenue));
}

/** La tenue d'un client : ses propres vêtements de la photo. */
export const tenueClient = () => "Their own everyday clothes from the photo (same colours and type of garment), never a badge or a logo; closed lips, a friendly expression.";

/** 😇😈 Le même Mini-moi, transformé (son Ange, son Démon, un rôle) ; `surVert` : son image de base. */
export async function miniMoiTransforme(surVert: Buffer, transformation: string, secours: string): Promise<Buffer | { erreur: string }> {
  if (!recetteClikMe()) return imageDeBase(surVert, secours);
  return demander([await sansLeVert(surVert)], consigneMemeAuBord(transformation));
}

/** 🎭 Un personnage inventé, dans le style exact de ce Mini-moi. */
export async function miniMoiInvente(surVert: Buffer, qui: string, secours: string): Promise<Buffer | { erreur: string }> {
  if (!recetteClikMe()) return imageDeBase(surVert, secours);
  return demander([await sansLeVert(surVert)], consigneAutreAuBord(qui));
}
