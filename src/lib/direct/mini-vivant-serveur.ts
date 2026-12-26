/**
 * 🫁 SON MINI-MOI VIVANT, CÔTÉ SERVEUR (`docs/univers/album.md` § 10.3) : « il écoute » et « il parle », assis, 3 s, 360p, sur
 * fond vert, commandés quand il ouvre « Moi ». Rangés dans `mini/<id>/roles/<rôle>/ecoute/` et `…/parle/`.
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { baseAvecMarge } from "./ange-demon-fabrique-serveur";
import { boiteVisible, detourer } from "./detourage-vert";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { albumAllume } from "./mini-album";
import { estRoleRire, ROLES_MINI, type Carnet, type RoleMini } from "./mini-clikme";
import { dossier, ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { CLES_VIVANT, CLIPS_VIVANT, ESSAIS_VIVANT, modeVivant, type VieMini, type ViePublique } from "./mini-vivant";
import { MARGE_AILES } from "./photo-commentee";
import { commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import { STYLE_VERT } from "./rushes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const TOURNAGE_MAX = 15 * 60_000;
const chezRole = (c: Pick<Carnet, "id">, role: RoleMini) => `${dossier(c.id)}/roles/${role}`;
/** Ses fichiers, dans le dossier de chaque rôle (pour tout effacer). */
export const FICHIERS_VIVANT = CLES_VIVANT.flatMap((k) => [`${k}/video.json`, `${k}/video.mp4`]);

/** Il ouvre « Moi » : faut-il tourner celui qui joue ? */
export const aFilmer = (c: Carnet) => modeVivant(c.id) === "tous" && manque(c);
function manque(c: Carnet): boolean {
  if (!albumAllume(c) || c.billet?.dort || estRoleRire(c.role)) return false;
  const v = c.vivants?.[c.role];
  return !v || (v.etat === "rate" && v.essais < ESSAIS_VIVANT);
}

const ESSAI = "_essai-vivant.json";
/** 🧪 L'essai : le bouton « Donne-lui vie ». Seulement après `?album=1` (le propriétaire) ; un seul Mini-moi, un seul rôle, en tout ; raté, il peut le retenter une fois. */
export async function filmable(supabase: Supabase, c: Carnet): Promise<boolean> {
  if (modeVivant(c.id) !== "essai" || !c.essaiAlbum || !manque(c)) return false;
  const pris = await lireEssai(supabase);
  return !pris || (pris === `${c.id}/${c.role}` && c.vivants?.[c.role]?.etat === "rate");
}
/** Qui l'a pris. Une lecture qui échoue autrement que « il n'y est pas » se dit : dans le doute, on ne paie pas. */
async function lireEssai(supabase: Supabase): Promise<string> {
  try {
    const b = await depotDans(supabase, "mini").lire(ESSAI);
    return b ? String((JSON.parse(b.toString("utf8")) as { qui?: string }).qui || "?") : "";
  } catch {
    return "?";
  }
}
export const seFilme = (c: Carnet) => Object.values(c.vivants ?? {}).some((v) => v?.etat === "tourne");

export async function viesPubliques(supabase: Supabase, c: Carnet): Promise<ViePublique[]> {
  if (!albumAllume(c)) return [];
  const faites = await Promise.all(
    ROLES_MINI.filter((r) => c.vivants?.[r.cle]?.etat === "pret").map(async ({ cle }) => {
      const [ecoute, parle] = await Promise.all(CLES_VIVANT.map((k) => signer(supabase, `${chezRole(c, cle)}/${k}/video.mp4`, 86_400).catch(() => "")));
      return { role: cle, ecoute, parle, marge: MARGE_AILES, boite: c.vivants![cle]!.boite };
    }),
  );
  return faites.filter((v) => v.ecoute && v.parle);
}

/** Où il est dans son image sur fond vert (en 9:16, comme la vidéo). */
async function boiteDe(base: Buffer): Promise<VieMini["boite"] | null> {
  const { data, info } = await sharp(base).resize(360, 640, { fit: "cover" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
  detourer(px);
  const b = boiteVisible(px, info.width, info.height);
  const part = (n: number, sur: number) => Math.round((n / sur) * 10_000) / 10_000;
  return b ? [part(b.g, 360), part(b.haut, 640), part(b.d - b.g, 360), part(b.bas - b.haut, 640)] : null;
}

/** 🔁 Son Mini-moi vient d'être refait : ses rushes et sa pose debout montraient l'ancien. */
export async function oublierVie(supabase: Supabase, c: Carnet, role: RoleMini): Promise<Carnet["vivants"]> {
  const d = depotDans(supabase, chezRole(c, role));
  await Promise.all([...FICHIERS_VIVANT, "debout.png"].map((f) => d.effacer(f).catch(() => undefined)));
  const vivants = { ...c.vivants };
  delete vivants[role];
  return vivants;
}

/** 🎬 Les deux rushes de celui qui joue se commandent (≈ 0,15 $), une seule fois. */
export async function donnerVie(supabase: Supabase, c: Carnet): Promise<Carnet> {
  const essai = await filmable(supabase, c);
  if (!essai && !aFilmer(c)) return c;
  const role = c.role;
  const d = depotDans(supabase, chezRole(c, role));
  const base = await d.lire("base.png").catch(() => null);
  const boite = base && (await boiteDe(base).catch(() => null));
  if (!base || !boite) return c;
  // (posé une seule fois, sans jamais écraser : deux touchers au même instant n'en paient qu'un)
  if (essai && !(await lireEssai(supabase))) {
    const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`mini/${ESSAI}`, Buffer.from(JSON.stringify({ qui: `${c.id}/${role}`, le: new Date().toISOString() })), { contentType: "application/json", upsert: false });
    if (error) return c;
  }
  const vie: VieMini = { etat: "tourne", le: new Date().toISOString(), essais: (c.vivants?.[role]?.essais ?? 0) + 1, boite };
  const poser = async (v: VieMini) => {
    const frais = (await lireCarnet(supabase, c.id)) ?? c;
    const carnet = { ...frais, vivants: { ...frais.vivants, [role]: v } };
    await ecrireCarnet(supabase, carnet);
    return carnet;
  };
  // (noté AVANT de payer : un double toucher, ou un carnet qui ne s'écrit pas, ne paie pas deux fois)
  const note = await poser(vie);
  const image = await baseAvecMarge(base, MARGE_AILES);
  for (const k of CLES_VIVANT) {
    // (déjà tourné ou commandé la fois d'avant : on ne le repaie pas)
    if ((await d.lire(`${k}/video.mp4`).catch(() => null)) || (await d.lire(`${k}/video.json`).catch(() => null))) continue;
    const r = await commanderUneVideoGoogle(`${STYLE_VERT}\nAction: ${CLIPS_VIVANT[k]}`, image, { resolution: "360p", secondes: 3, boucle: true });
    if ("erreur" in r) {
      console.warn("[mini] vivant raté", r.erreur);
      return poser({ ...vie, etat: "rate" });
    }
    await d.ecrire(`${k}/video.json`, Buffer.from(JSON.stringify({ id: r.id, le: new Date().toISOString() })), "application/json");
  }
  return note;
}

/** ⏳ Son téléphone repasse toutes les quelques secondes. */
export async function suivreVies(supabase: Supabase, c: Carnet): Promise<Carnet> {
  let carnet = c;
  for (const { cle: role } of ROLES_MINI) {
    const vie = c.vivants?.[role];
    if (vie?.etat !== "tourne") continue;
    const vieux = Date.now() - Date.parse(vie.le) > TOURNAGE_MAX;
    const suites = await Promise.all(
      CLES_VIVANT.map(async (k) => {
        const d = depotDans(supabase, `${chezRole(c, role)}/${k}`);
        if (await d.lire("video.mp4").catch(() => null)) return "fait";
        const commande = await d
          .lire("video.json")
          .then((b) => JSON.parse(b?.toString("utf8") || "null") as { id?: string; le?: string } | null)
          .catch(() => null);
        // (pas encore commandé : l'autre d'abord)
        if (!commande?.id) return vieux ? "rate" : "attend";
        const s = await suivreChezGoogle(d, commande.id, commande.le ?? vie.le);
        if ("progres" in s && !vieux) return "attend";
        // (une panne d'un instant chez Google : on repassera ; la commande n'est effacée que s'il dit que c'est raté)
        if ("erreur" in s && !vieux && (await d.lire("video.json").catch(() => null))) return "attend";
        await d.effacer("video.json").catch(() => undefined);
        return "fait" in s ? "fait" : "rate";
      }),
    );
    const etat = suites.includes("attend") ? "tourne" : suites.includes("rate") ? "rate" : "pret";
    if (etat === "tourne") continue;
    const frais = (await lireCarnet(supabase, c.id)) ?? carnet;
    carnet = { ...frais, vivants: { ...frais.vivants, [role]: { ...vie, etat } } };
    await ecrireCarnet(supabase, carnet);
  }
  return carnet;
}
