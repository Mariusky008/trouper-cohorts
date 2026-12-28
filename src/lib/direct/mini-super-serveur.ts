/**
 * 🌟 LE SUPER MINI-MOI, CÔTÉ SERVEUR (`docs/univers/super-mini-moi.md`) : son image assise se fait quand il l'ouvre, comme les autres. Puis
 * il s'entraîne tout seul : deux images (debout, et déguisé) et sept vidéos, ≈ 0,75 $ en tout, une seule fois, pour tous ses amis. Chaque
 * passage de son téléphone fait avancer ce qui manque.
 *   · `mini/<id>/roles/super/{debout-super,perruque}.png` : les images ; `mini/<id>/gestes/super-<prise>.mp4` : les vidéos ;
 *   · `mini/_super/<jour>/` : une ligne par vidéo payée, pour le plafond.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import sharp from "sharp";
import { boiteVisible, detourer } from "./detourage-vert";
import { depotDans } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { dossier } from "./mini-clikme-serveur";
import { filmerUneFois, gestesRanges, poserUneFois, signerClip, suivreClip } from "./mini-gestes-serveur";
import { CONSIGNES_IMAGE, ESSAIS_SUPER, POSES, POUVOIRS, PRISES_DU_POUVOIR, PRISES_SUPER, PRISES_SUPER_PAR_JOUR, consignePrise, type ClipsSuper, type ImageSuper, type Pouvoir, type PouvoirsPublics, type PriseSuper } from "./mini-super";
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

/** 🏋️ Ce qui manque se fabrique ; tout est là, ou le plafond du jour est atteint : rien ne part. */
export async function entrainerSuper(supabase: Supabase, c: Pick<Carnet, "id" | "roles">): Promise<void> {
  if (!c.roles.super) return;
  const base = await depotDans(supabase, chezLui(c.id)).lire(FICHIER.assis).catch(() => null);
  if (!base) return;
  const compte = `mini/_super/${new Date().toISOString().slice(0, 10)}`;
  const plein = async () => (await depotDans(supabase, compte).lister()).length >= PRISES_SUPER_PAR_JOUR;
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
  return { prets: POUVOIRS.map((p) => p.cle).filter((p) => PRISES_DU_POUVOIR[p].every((x) => la.has(x))), entraine: PRISES_SUPER.some((p) => !la.has(p) && (noms.includes(`${nomDe(p)}.json`) || !noms.includes(`${nomDe(p)}-${ESSAIS_SUPER}.json`))) };
}
/** Les vidéos de ce pouvoir ; `null` : il ne sait pas encore. */
export async function clipsDuPouvoir(supabase: Supabase, id: string, p: Pouvoir): Promise<ClipsSuper | null> {
  const noms = await gestesRanges(supabase, id).catch(() => [] as string[]);
  if (!PRISES_DU_POUVOIR[p].every((x) => noms.includes(`${nomDe(x)}.mp4`))) return null;
  const clips = await Promise.all(PRISES_DU_POUVOIR[p].map(async (x) => [x, await signerClip(supabase, id, nomDe(x))] as const));
  return clips.every(([, u]) => u) ? Object.fromEntries(clips) : null;
}
