/**
 * 🎭 LE PETIT CLIKME — LE SERVEUR (`docs/univers/mini-clikme.md` § 4). La forme : `mini-clikme.ts`.
 *
 * Rangé dans le seau privé, sous `mini/<id>/` :
 *   · `carnet.json` : lui (prénom, téléphone, ville), ses rôles ouverts, ses souvenirs ;
 *   · `roles/<rôle>/` : `base.png` (d'où partiront les autres rôles), `mini.webp` (détouré, au plus juste), `mini.json`
 *     (son rapport largeur / hauteur), et son rush s'il en a un (`clin/`) ;
 *   · `souvenirs/<id>.jpg` : la photo d'une scène vécue.
 * `mini/_liens/<empreinte du jeton>.json` → `{ id }` : le jeton de son lien n'est écrit nulle part.
 */
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { ROLES_MINI, ID_MINI, JETON_MINI, estRoleMini, prenomMini, villeValide, type Carnet, type CarnetPublic, type RoleMini } from "./mini-clikme";
import { telValide, type AvisClient } from "./serie-pro-avis";
import { avisDuClientParId, dossierAvisClient, dossierAvis, marquerCarnet, retirerAvis } from "./serie-pro-avis-serveur";
import type { Serie } from "./serie-pro";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const dossier = (id: string) => `mini/${id}`;
const LIENS = "mini/_liens";
const empreinte = (jeton: string) => createHash("sha256").update(`clikme-mini:${jeton}`).digest("hex");
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));
const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
/** Un identifiant de `n` signes (hexadécimal). */
const nouvelId = (n: number) => randomBytes(n).toString("hex").slice(0, n);

// ─── le carnet et son lien ───────────────────────────────────────────────────────────────────────────────────────────────

async function lireCarnet(supabase: Supabase, id: string): Promise<Carnet | null> {
  if (!ID_MINI.test(id)) return null;
  const o = json(await depotDans(supabase, dossier(id)).lire("carnet.json").catch(() => null));
  return o.id === id ? (o as unknown as Carnet) : null;
}
export async function ecrireCarnet(supabase: Supabase, c: Carnet): Promise<void> {
  if (!(await depotDans(supabase, dossier(c.id)).ecrire("carnet.json", enJson(c), "application/json"))) throw new Error("carnet refusé par le stockage");
}
/** Son petit ClikMe, par le jeton de son lien. */
export async function carnetDuLien(supabase: Supabase, jeton: string): Promise<Carnet | null> {
  if (!JETON_MINI.test(jeton)) return null;
  const o = json(await depotDans(supabase, LIENS).lire(`${empreinte(jeton)}.json`).catch(() => null));
  return lireCarnet(supabase, s(o.id));
}
async function nouveauLien(supabase: Supabase, id: string): Promise<string> {
  const jeton = randomBytes(24).toString("base64url");
  await depotDans(supabase, LIENS).ecrire(`${empreinte(jeton)}.json`, enJson({ id, le: new Date().toISOString() }), "application/json");
  return jeton;
}

/** 🖼️ Son Mini-moi au plus juste (les bords vides retirés) : il se pose alors exactement où l'on veut, à la bonne taille. */
export async function rangerMini(supabase: Supabase, id: string, role: RoleMini, base: Buffer, assis: Buffer): Promise<void> {
  const d = depotDans(supabase, `${dossier(id)}/roles/${role}`);
  const { data, info } = await sharp(assis).ensureAlpha().trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 12 }).webp({ quality: 88 }).toBuffer({ resolveWithObject: true });
  await d.ecrire("base.png", base, "image/png");
  await d.ecrire("mini.webp", data, "image/webp");
  await d.ecrire("mini.json", enJson({ ratio: Math.round((info.width / info.height) * 1000) / 1000 }), "application/json");
}

// ─── garder son Mini-moi (depuis son avis) ───────────────────────────────────────────────────────────────────────────────

/**
 * 💛 « Garder mon Mini-moi » : le Mini-moi de son avis devient le sien. Une première fois, son petit ClikMe s'ouvre (prénom et
 * ville demandés) ; s'il en a déjà un sur ce téléphone (`jeton`), le nouveau rôle le rejoint.
 */
export async function garderMiniMoi(
  supabase: Supabase,
  g: { siteId: string; serie: Serie },
  a: AvisClient,
  o: { jeton: unknown; prenom: unknown; ville: unknown; tel: unknown },
): Promise<Resultat<{ jeton: string; avis: AvisClient }>> {
  if (a.mini !== "pret") return { erreur: "Ton Mini-moi n’est pas encore prêt.", statut: 409 };
  const source = depotDans(supabase, dossierAvisClient(g.siteId, a.id));
  const [base, assis] = await Promise.all([source.lire("base.png").catch(() => null), source.lire("assis.webp").catch(() => null)]);
  if (!base || !assis) return { erreur: "Ton Mini-moi est introuvable. Refais ton selfie.", statut: 404 };
  const role: RoleMini = estRoleMini(a.role) ? a.role : "normal";
  const maintenant = new Date().toISOString();
  // (le même avis gardé deux fois, un double toucher : le même carnet, un lien neuf)
  const sien = (await carnetDuLien(supabase, s(o.jeton))) ?? (a.carnet ? await lireCarnet(supabase, a.carnet) : null);
  const prenom = prenomMini(o.prenom) || a.prenom || sien?.prenom || "";
  const ville = villeValide(o.ville) || sien?.ville || "";
  const telephone = s(o.tel) ? telValide(o.tel) : "";
  if (!prenom) return { erreur: "Ton prénom ?", statut: 400 };
  if (!ville) return { erreur: "Ta ville ?", statut: 400 };
  if (s(o.tel) && !telephone) return { erreur: "Ce numéro n’a pas l’air juste.", statut: 400 };
  const c: Carnet = sien
    ? { ...sien, prenom: sien.prenom || prenom, tel: telephone || sien.tel }
    : { version: 1, id: nouvelId(12), cree: maintenant, prenom, tel: telephone, ville, role, roles: {}, figurant: null, commerces: [], souvenirs: [] };
  if (!c.roles[role]) {
    await rangerMini(supabase, c.id, role, base, assis);
    c.roles = { ...c.roles, [role]: { le: maintenant, par: "avis" } };
  }
  c.role = role;
  if (!c.commerces.some((x) => x.avis === a.id)) {
    c.commerces = [...c.commerces, { site: g.siteId, nom: g.serie.commerce.nom, avis: a.id, le: maintenant }];
    // 📖 son premier souvenir : son avis, devant la photo du pro
    const souvenir = { id: nouvelId(10), le: maintenant, lieu: g.serie.commerce.nom, phrase: a.texte, role };
    const photo = await depotDans(supabase, dossierAvis(g.siteId)).lire("photo.jpg").catch(() => null);
    if (photo) await depotDans(supabase, `${dossier(c.id)}/souvenirs`).ecrire(`${souvenir.id}.jpg`, await sharp(photo).resize(720, 960, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer(), "image/jpeg");
    c.souvenirs = [...c.souvenirs, souvenir];
  }
  await ecrireCarnet(supabase, c);
  const avis = await marquerCarnet(supabase, g.siteId, a, c.id);
  const memeLien = sien && JETON_MINI.test(s(o.jeton)) && (await carnetDuLien(supabase, s(o.jeton)))?.id === c.id;
  return { jeton: memeLien ? s(o.jeton) : await nouveauLien(supabase, c.id), avis };
}

// ─── ce qu'il voit, ce qu'il change ──────────────────────────────────────────────────────────────────────────────────────

export async function carnetPublic(supabase: Supabase, c: Carnet): Promise<CarnetPublic> {
  const roles = await Promise.all(
    ROLES_MINI.filter((r) => c.roles[r.cle]).map(async (r) => {
      const d = `${dossier(c.id)}/roles/${r.cle}`;
      const [image, mesure] = await Promise.all([signer(supabase, `${d}/mini.webp`, 86_400).catch(() => ""), depotDans(supabase, d).lire("mini.json").then(json).catch(() => ({}) as Record<string, unknown>)]);
      return { cle: r.cle, image, ratio: Number(mesure.ratio) || 0.6 };
    }),
  );
  const souvenirs = await Promise.all(
    [...c.souvenirs]
      .reverse()
      .slice(0, 60)
      .map(async (x) => ({ ...x, photo: await signer(supabase, `${dossier(c.id)}/souvenirs/${x.id}.jpg`, 86_400).catch(() => "") })),
  );
  return { prenom: c.prenom, ville: c.ville, role: c.role, roles, figurant: c.figurant?.oui ?? null, commerce: c.commerces[0]?.nom ?? "", ne: c.cree, souvenirs };
}

/** Qui joue : un rôle déjà ouvert. */
export async function choisirRole(supabase: Supabase, c: Carnet, role: unknown): Promise<Resultat<{ carnet: Carnet }>> {
  if (!estRoleMini(role) || !c.roles[role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  const carnet = { ...c, role };
  await ecrireCarnet(supabase, carnet);
  return { carnet };
}
/** 🎬 « Tu veux bien jouer pour d'autres commerçants de ta ville ? » (son oui dit aussi qu'il a 18 ans). */
export async function direFigurant(supabase: Supabase, c: Carnet, oui: boolean): Promise<Carnet> {
  const carnet = { ...c, figurant: { oui, le: new Date().toISOString() } };
  await ecrireCarnet(supabase, carnet);
  return carnet;
}

/** 🗑️ « Tout effacer » : son petit ClikMe, son lien, et les avis d'où il vient. */
export async function effacerCarnet(supabase: Supabase, c: Carnet, jeton: string): Promise<void> {
  for (const x of c.commerces) {
    const a = await avisDuClientParId(supabase, x.site, x.avis).catch(() => null);
    if (a) await retirerAvis(supabase, x.site, a);
  }
  await effacerDossier(supabase, c.id);
  await depotDans(supabase, LIENS).effacer(`${empreinte(jeton)}.json`).catch(() => undefined);
}
/** Un avis effacé depuis sa page : le carnet qui ne venait que de lui s'en va aussi ; sinon il le quitte seulement. */
export async function oublierAvis(supabase: Supabase, id: string, avis: string): Promise<void> {
  const c = await lireCarnet(supabase, id);
  if (!c) return;
  const commerces = c.commerces.filter((x) => x.avis !== avis);
  if (commerces.length) return ecrireCarnet(supabase, { ...c, commerces });
  await effacerDossier(supabase, id);
}
/** Tous les fichiers d'un carnet (le carnet en dernier : une coupure au milieu laisse de quoi recommencer). */
export async function effacerDossier(supabase: Supabase, id: string): Promise<void> {
  if (!ID_MINI.test(id)) return;
  const fichiers = [...ROLES_MINI.flatMap((r) => ["base.png", "mini.webp", "mini.json"].map((n) => `${dossier(id)}/roles/${r.cle}/${n}`))];
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(`${dossier(id)}/souvenirs`, { limit: 1000 });
  for (const f of (Array.isArray(data) ? data : []) as { name?: string }[]) if (f.name) fichiers.push(`${dossier(id)}/souvenirs/${f.name}`);
  const { error } = await supabase.storage.from(SEAU_FIGURINES).remove(fichiers);
  if (error) throw new Error(error.message);
  await supabase.storage.from(SEAU_FIGURINES).remove([`${dossier(id)}/carnet.json`]);
}
