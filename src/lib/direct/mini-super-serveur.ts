/**
 * 🌟 LE SUPER MINI-MOI, CÔTÉ SERVEUR (`docs/univers/super-mini-moi.md`) : son image assise se fait quand il l'ouvre, comme les autres. Puis
 * il s'entraîne tout seul : deux images (debout, et déguisé) et sept vidéos, ≈ 0,75 $ en tout, une seule fois, pour tous ses amis. Chaque
 * passage de son téléphone fait avancer ce qui manque.
 *   · `mini/<id>/roles/super/{debout-super,perruque}.png` : les images ; `mini/<id>/gestes/super-<prise>.mp4` : les vidéos ;
 *   · `mini/_super/<jour>/` : une ligne par vidéo payée, pour le plafond ;
 *   · `mini/_super/attente/<id>.json` : ceux qui attendent leur tour, et ce qu'il leur reste à tourner (le délai dit avant de payer).
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import sharp from "sharp";
import { boiteVisible, detourer } from "./detourage-vert";
import { depotDans } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { dossier } from "./mini-clikme-serveur";
import { filmerUneFois, gestesRanges, poserUneFois, signerClip, suivreClip } from "./mini-gestes-serveur";
import { ATTENTE_SUPER_MS, CONSIGNES_IMAGE, ESSAIS_SUPER, POSES, POUVOIRS, PRISES_DU_POUVOIR, PRISES_SUPER, PRISES_SUPER_PAR_JOUR, consignePrise, joursAvant, type ClipsSuper, type ImageSuper, type Pouvoir, type PouvoirsPublics, type PriseSuper } from "./mini-super";
import { STYLE_VERT, imageDeBase } from "./rushes-serveur";
import { recadrer } from "./serie-pro-mini-moi-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const chezLui = (id: string) => `${dossier(id)}/roles/super`;
const FICHIER: Record<ImageSuper, string> = { assis: "base.png", debout: "debout-super.png", perruque: "perruque.png" };
/** (pour tout effacer) */
export const FICHIERS_SUPER = [FICHIER.debout, FICHIER.perruque, ...["debout", "perruque"].flatMap((q) => Array.from({ length: ESSAIS_SUPER }, (_, k) => `${q}-${k + 1}.json`))];
const nomDe = (p: PriseSuper) => `super-${p}`;
/** Une image ne met jamais plus longtemps : au-delà, elle a été coupée. */
const IMAGE_MAX = 4 * 60_000;

/** 🎨 Lui, assis, en noir et or : à partir d'un Mini-moi déjà à lui. */
export async function fabriquerSuper(base: Buffer): Promise<Buffer | { erreur: string }> {
  const im = await imageDeBase(base, CONSIGNES_IMAGE.assis);
  return "erreur" in im ? im : recadrer(im);
}

// ─── l'entraînement ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** Cette image, déjà faite ou faite maintenant ; en cours ailleurs, ou ratée trop de fois : rien. */
async function imageDe(supabase: Supabase, id: string, quoi: "debout" | "perruque", de: Buffer): Promise<Buffer | null> {
  const d = depotDans(supabase, chezLui(id));
  const deja = await d.lire(FICHIER[quoi]).catch(() => null);
  if (deja) return deja;
  const noms = await d.lister();
  const essais = noms.filter((n) => new RegExp(`^${quoi}-\\d\\.json$`).test(n)).sort();
  if (essais.length >= ESSAIS_SUPER) return null;
  const dernier = essais.length ? await d.lire(essais.at(-1)!).then((b) => JSON.parse(b?.toString("utf8") || "{}") as { le?: string; rate?: boolean }).catch(() => ({ le: "", rate: false })) : null;
  if (dernier && !dernier.rate && Date.now() - (Date.parse(dernier.le ?? "") || 0) < IMAGE_MAX) return null;
  // (réservé AVANT de payer : deux téléphones ouverts n'en paient qu'une)
  const ligne = `${quoi}-${essais.length + 1}.json`;
  const le = new Date().toISOString();
  if (!(await poserUneFois(supabase, `${chezLui(id)}/${ligne}`, { le }))) return null;
  const im = await imageDeBase(de, CONSIGNES_IMAGE[quoi]).catch((e) => ({ erreur: e instanceof Error ? e.message : String(e) }));
  if ("erreur" in im) {
    console.warn("[mini] super, image ratée", quoi, im.erreur);
    await d.ecrire(ligne, Buffer.from(JSON.stringify({ le, rate: true })), "application/json");
    return null;
  }
  await d.ecrire(FICHIER[quoi], im, "image/png");
  return im;
}

/** Posé là où `POSES` le dit, sur le vert : la première image de la prise. */
export async function composer(image: Buffer, p: PriseSuper): Promise<Buffer> {
  const [L, H] = [720, 1280];
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = new Uint8ClampedArray(data);
  detourer(px);
  const b = boiteVisible(px, info.width, info.height);
  if (!b) throw new Error("image vide");
  const tete = boiteVisible(px.subarray(b.haut * info.width * 4, Math.round(b.haut + (b.bas - b.haut) / 4) * info.width * 4), info.width, Math.round((b.bas - b.haut) / 4)) ?? b;
  const pose = POSES[p];
  const large = b.d - b.g + 1;
  const haute = b.bas - b.haut + 1;
  const k = Math.min(pose.h / haute, (L - 16) / large);
  const [w, h] = [Math.round(large * k), Math.round(haute * k)];
  const left = Math.max(8, Math.min(L - 8 - w, Math.round(pose.x - ((tete.g + tete.d) / 2 - b.g) * k)));
  const lui = await sharp(Buffer.from(px), { raw: { width: info.width, height: info.height, channels: 4 } }).extract({ left: b.g, top: b.haut, width: large, height: haute }).resize(w, h, { fit: "fill" }).png().toBuffer();
  return sharp({ create: { width: L, height: H, channels: 3, background: { r: 10, g: 172, b: 66 } } }).composite([{ input: lui, left, top: pose.bas - h }]).png().toBuffer();
}

// ─── chacun son tour ─────────────────────────────────────────────────────────────────────────────────────────────────────

const ATTENTE = "mini/_super/attente";
const duJour = () => `mini/_super/${new Date().toISOString().slice(0, 10)}`;
type Attente = { id: string; /** depuis quand */ le: string; /** vu pour la dernière fois */ vu: string; reste: number };
/** Ce qu'on n'a encore jamais commandé (ou qui a raté, et se refait). */
const aCommander = (noms: string[]) => PRISES_SUPER.filter((p) => !noms.includes(`${nomDe(p)}.mp4`) && !noms.includes(`${nomDe(p)}.json`) && !noms.includes(`${nomDe(p)}-${ESSAIS_SUPER}.json`)).length;
/** Ceux qui attendent, le plus ancien d'abord. */
async function file(supabase: Supabase): Promise<Attente[]> {
  const d = depotDans(supabase, ATTENTE);
  const lignes = await Promise.all((await d.lister()).map(async (n) => ({ ...(JSON.parse((await d.lire(n).catch(() => null))?.toString("utf8") || "{}") as Partial<Attente>), id: n.replace(/\.json$/, "") })));
  return lignes.filter((x): x is Attente => Boolean(x.le && x.reste) && Date.now() - (Date.parse(x.vu ?? "") || 0) < ATTENTE_SUPER_MS).sort((a, b) => a.le.localeCompare(b.le));
}
/** Il prend sa place dans la file, la garde, ou la rend quand tout est commandé. */
async function attendre(supabase: Supabase, id: string): Promise<void> {
  const d = depotDans(supabase, ATTENTE);
  const [noms, avant] = await Promise.all([gestesRanges(supabase, id), d.lire(`${id}.json`).catch(() => null)]);
  const reste = aCommander(noms);
  if (!reste) return avant ? d.effacer(`${id}.json`) : undefined;
  const vu = new Date().toISOString();
  const le = avant ? ((JSON.parse(avant.toString("utf8")) as Partial<Attente>).le ?? vu) : vu;
  await d.ecrire(`${id}.json`, Buffer.from(JSON.stringify({ le, vu, reste })), "application/json");
}
/** Combien de vidéos passent avant les siennes, celles d'aujourd'hui comprises ; sans `id` : pour quelqu'un qui arriverait maintenant. */
async function avantLui(supabase: Supabase, id?: string): Promise<number> {
  const [faites, attente] = await Promise.all([depotDans(supabase, duJour()).lister(), file(supabase)]);
  const rang = attente.findIndex((x) => x.id === id);
  return faites.length + (rang < 0 ? attente : attente.slice(0, rang)).reduce((n, x) => n + x.reste, 0);
}
/** ⏳ S'il le prenait maintenant : prêt dans combien de jours. */
export const delaiDuSuper = async (supabase: Supabase): Promise<number> => joursAvant(await avantLui(supabase), PRISES_SUPER.length);
/** (pour tout effacer) */
export const oublierAttente = (supabase: Supabase, id: string) => depotDans(supabase, ATTENTE).effacer(`${id}.json`);

/** 🏋️ Ce qui manque se fabrique ; tout est là, ou le plafond du jour est atteint : rien ne part. */
export async function entrainerSuper(supabase: Supabase, c: Pick<Carnet, "id" | "roles">): Promise<void> {
  if (!c.roles.super) return;
  const base = await depotDans(supabase, chezLui(c.id)).lire(FICHIER.assis).catch(() => null);
  if (!base) return;
  await attendre(supabase, c.id);
  try {
    await tourner(supabase, c, base);
  } finally {
    await attendre(supabase, c.id);
  }
}
async function tourner(supabase: Supabase, c: Pick<Carnet, "id">, base: Buffer): Promise<void> {
  const compte = duJour();
  // (ceux qui attendaient avant lui passent d'abord)
  const plein = async () => (await avantLui(supabase, c.id)) >= PRISES_SUPER_PAR_JOUR;
  const filmer = async (de: ImageSuper, image: Buffer) => {
    const noms = await gestesRanges(supabase, c.id);
    // (l'une après l'autre : le plafond se compte juste)
    for (const p of PRISES_SUPER.filter((x) => POSES[x].de === de && !noms.includes(`${nomDe(x)}.mp4`) && !noms.includes(`${nomDe(x)}.json`)))
      await filmerUneFois(supabase, c.id, nomDe(p), { prises: ESSAIS_SUPER, compte, plein, consigne: consignePrise(p, STYLE_VERT), image: () => composer(image, p) });
  };
  await filmer("assis", base);
  // (plus de place aujourd'hui : ses images attendent demain, elles aussi)
  if (await plein()) return;
  const debout = await imageDe(supabase, c.id, "debout", base);
  if (!debout) return;
  await filmer("debout", debout);
  const perruque = await imageDe(supabase, c.id, "perruque", debout);
  if (perruque) await filmer("perruque", perruque);
}

// ─── ce qu'on en voit ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Ce qu'il sait faire. Celles qui se filment avancent au passage. */
export async function pouvoirsPublics(supabase: Supabase, c: Pick<Carnet, "id" | "roles">): Promise<PouvoirsPublics | null> {
  if (!c.roles.super) return null;
  const noms = await gestesRanges(supabase, c.id).catch(() => [] as string[]);
  const la = new Set(PRISES_SUPER.filter((p) => noms.includes(`${nomDe(p)}.mp4`)));
  await Promise.all(PRISES_SUPER.filter((p) => !la.has(p) && noms.includes(`${nomDe(p)}.json`)).map(async (p) => (await suivreClip(supabase, c.id, nomDe(p)).catch(() => false)) && la.add(p)));
  const reste = aCommander(noms);
  return { jours: reste ? joursAvant(await avantLui(supabase, c.id), reste) : 0, prets: POUVOIRS.map((p) => p.cle).filter((p) => PRISES_DU_POUVOIR[p].every((x) => la.has(x))), entraine: PRISES_SUPER.some((p) => !la.has(p) && (noms.includes(`${nomDe(p)}.json`) || !noms.includes(`${nomDe(p)}-${ESSAIS_SUPER}.json`))) };
}
/** Les vidéos de ce pouvoir ; `null` : il ne sait pas encore. */
export async function clipsDuPouvoir(supabase: Supabase, id: string, p: Pouvoir): Promise<ClipsSuper | null> {
  const noms = await gestesRanges(supabase, id).catch(() => [] as string[]);
  if (!PRISES_DU_POUVOIR[p].every((x) => noms.includes(`${nomDe(x)}.mp4`))) return null;
  const clips = await Promise.all(PRISES_DU_POUVOIR[p].map(async (x) => [x, await signerClip(supabase, id, nomDe(x))] as const));
  return clips.every(([, u]) => u) ? Object.fromEntries(clips) : null;
}
