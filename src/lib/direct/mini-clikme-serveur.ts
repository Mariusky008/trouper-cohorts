/**
 * 🎭 LE PETIT CLIKME — LE SERVEUR (`docs/univers/mini-clikme.md` § 4). La forme : `mini-clikme.ts`.
 *
 * Rangé dans le seau privé, sous `mini/<id>/` :
 *   · `carnet.json` : lui (prénom, téléphone, ville), ses rôles ouverts, ses souvenirs ;
 *   · `roles/<rôle>/` : `base.png` (d'où partiront les autres rôles), `mini.webp` (détouré, au plus juste), `mini.json`
 *     (son rapport largeur / hauteur), et son rush s'il en a un (`clin/`) ;
 *   · `souvenirs/<id>.jpg` : la photo d'une scène vécue ;
 *   · `album.json` : ses histoires (`mini-album-serveur.ts`) ;
 *   · `garde.json` et `garde/` : ce que garde son Ange gardien (`mini-garde-serveur.ts`).
 * `mini/_liens/<empreinte du jeton>.json` → `{ id }` : le jeton de son lien n'est écrit nulle part.
 */
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { FICHIERS_MOUVEMENTS, mouvementsPublics } from "./mini-mouvement-serveur";
import { mesGestes, oublierGestes, oublierVols } from "./mini-gestes-serveur";
import { FICHIERS_SUPER, oublierAttente, pouvoirsPublics } from "./mini-super-serveur";
import { FICHIERS_VIVANT, aFilmer, filmable, oublierVie, seFilme, viesPubliques } from "./mini-vivant-serveur";
import { codeLisible, TOUS_LES_ROLES, droitsDe, droitsMouvement, fabriqueEnCours, ideeMini, ID_MINI, JETON_MINI, estRoleMini, prenomMini, villeValide, type Carnet, type CarnetPublic, type RoleMini, type Souvenir } from "./mini-clikme";
import { rirePublic, sansEssaiFini } from "./mini-rire-serveur";
import { oublierNotif } from "./mini-notif-serveur";
import { oublierPros } from "./mes-pros-serveur";
import { minisOuverts } from "./mini-crees";
import { oublierCrees } from "./mini-crees-serveur";
import { oublierAbo } from "./mini-abo-serveur";
import { fermerCommandes } from "./mini-credits-achat-serveur";
import { oublierCredits } from "./mini-credits-serveur";
import { motInterdit } from "./mots-interdits";
import { court } from "./serie-pro-semaine";
import { telValide, type AvisClient } from "./serie-pro-avis";
import { avisDuClientParId, dossierAvisClient, dossierAvis, marquerCarnet, retirerAvis } from "./serie-pro-avis-serveur";
import type { Serie } from "./serie-pro";
import { amisPublics, oublierAmis } from "./mini-amis-serveur";
import { oublierTrois, troisPublic } from "./mini-trois-serveur";
import { codePris } from "./mini-codes-serveur";
import { demandesPubliques, oublierFigurant, rangerFigurant } from "./mini-figurant-serveur";
import { venteMiniOuverte } from "./mini-achat-serveur";
import { albumPublic } from "./mini-album-serveur";
import { lettresPubliques, oublierLettres } from "./mini-lettres-serveur";
import { oublierCompte } from "./mini-compte-serveur";
import { quiVeut } from "./mini-qr-serveur";
import { billetPublic, clesDe, oublierPlaces, photoDuPro, placesDuCarnet, revenirPublic } from "./mini-places-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
export const dossier = (id: string) => `mini/${id}`;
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
export const nouvelId = (n: number) => randomBytes(n).toString("hex").slice(0, n);

// ─── le carnet et son lien ───────────────────────────────────────────────────────────────────────────────────────────────

export async function lireCarnet(supabase: Supabase, id: string): Promise<Carnet | null> {
  if (!ID_MINI.test(id)) return null;
  const o = json(await depotDans(supabase, dossier(id)).lire("carnet.json").catch(() => null));
  return o.id === id ? sansEssaiFini(o as unknown as Carnet) : null;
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
export async function nouveauLien(supabase: Supabase, id: string): Promise<string> {
  const jeton = randomBytes(24).toString("base64url");
  await depotDans(supabase, LIENS).ecrire(`${empreinte(jeton)}.json`, enJson({ id, le: new Date().toISOString() }), "application/json");
  return jeton;
}

/** 🖼️ Son Mini-moi au plus juste (les bords vides retirés) : il se pose alors exactement où l'on veut, à la bonne taille. */
export const rangerMini = (supabase: Supabase, id: string, role: RoleMini, base: Buffer, assis: Buffer) => rangerMiniDans(depotDans(supabase, `${dossier(id)}/roles/${role}`), base, assis);
/** Dans n'importe quel dossier (`mini-crees-serveur.ts` a le sien). */
export async function rangerMiniDans(d: ReturnType<typeof depotDans>, base: Buffer, assis: Buffer): Promise<void> {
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
  // (un nouvel avis avec un nouveau selfie : le plus récent prend la place, il l'a refait pour ça)
  if (!c.roles[role] || !c.commerces.some((x) => x.avis === a.id)) {
    const refait = Boolean(c.roles[role]);
    await rangerMini(supabase, c.id, role, base, assis);
    if (refait) {
      c.vivants = await oublierVie(supabase, c, role);
      await oublierGestes(supabase, c.id, role);
      await Promise.all((c.amis ?? []).map((a) => oublierVols(supabase, a.id, c.id, role)));
    }
    c.roles = { ...c.roles, [role]: { le: maintenant, par: c.roles[role]?.par ?? "avis" } };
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
  if (c.figurant?.oui) await rangerFigurant(supabase, c);
  const avis = await marquerCarnet(supabase, g.siteId, a, c.id);
  const memeLien = sien && JETON_MINI.test(s(o.jeton)) && (await carnetDuLien(supabase, s(o.jeton)))?.id === c.id;
  return { jeton: memeLien ? s(o.jeton) : await nouveauLien(supabase, c.id), avis };
}

// ─── ce qu'il voit, ce qu'il change ──────────────────────────────────────────────────────────────────────────────────────

export async function carnetPublic(supabase: Supabase, c: Carnet): Promise<CarnetPublic> {
  const roles = await Promise.all(
    TOUS_LES_ROLES.filter((r) => c.roles[r.cle]).map(async (r) => {
      const d = `${dossier(c.id)}/roles/${r.cle}`;
      const [image, mesure] = await Promise.all([signer(supabase, `${d}/mini.webp`, 86_400).catch(() => ""), depotDans(supabase, d).lire("mini.json").then(json).catch(() => ({}) as Record<string, unknown>)]);
      return { cle: r.cle, image, ratio: Number(mesure.ratio) || 0.6 };
    }),
  );
  const chez = c.commerces.at(-1);
  const [vies, bouton, album, lettres, places, billet, photo, revenir, amis, demandes, mouvements, veulent] = await Promise.all([viesPubliques(supabase, c), filmable(supabase, c), albumPublic(supabase, c), lettresPubliques(supabase, c), placesDuCarnet(supabase, c), billetPublic(supabase, c), chez ? photoDuPro(supabase, chez.site) : Promise.resolve(""), revenirPublic(supabase, c), amisPublics(supabase, c), demandesPubliques(supabase, c), mouvementsPublics(supabase, c), quiVeut(supabase, c)]);
  const [gestes, pouvoirs, trois] = await Promise.all([mesGestes(supabase, c), pouvoirsPublics(supabase, c), troisPublic(supabase, c)]);
  const placeAmi = c.premier?.ami && !(await codePris(supabase, c.premier.ami).catch(() => true)) ? codeLisible(c.premier.ami) : "";
  const { cles, de: cleDe } = clesDe(c, places);
  const souvenirs = await Promise.all(
    [...c.souvenirs]
      .reverse()
      .slice(0, 60)
      .map(async (x) => ({ ...x, photo: await signer(supabase, `${dossier(c.id)}/souvenirs/${x.id}.jpg`, 86_400).catch(() => "") })),
  );
  return { prenom: c.prenom, ville: c.ville, role: c.role, gestes, pouvoirs, trois, minis: minisOuverts(c), rire: await rirePublic(supabase, c), roles, figurant: c.figurant?.oui ?? null, commerce: c.commerces.at(-1)?.nom ?? c.billet?.commerce ?? "", photo, ne: c.cree, souvenirs, placeAmi, cles, cleDe, droits: droitsDe(c), seFabriquent: fabriqueEnCours(c) ? (c.enCours?.roles ?? []).filter((r) => !c.roles[r]) : [], mouvements, droitsMouvement: droitsMouvement(c), album, lettres, vies, aFilmer: aFilmer(c), filmable: bouton, seFilme: seFilme(c), compte: { email: c.email ?? "", tel: c.tel }, amis, veulent, pretes: c.pretes ?? [], demandes, vente: venteMiniOuverte(), revenir, places, billet };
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
  await rangerFigurant(supabase, carnet);
  return carnet;
}

// ─── ses scènes, qui deviennent ses souvenirs (MC2) ──────────────────────────────────────────────────────────────────────

const SCENES_PAR_JOUR = 30;
const SOUVENIRS_MAX = 500;
/** L'image faite dans son téléphone, refaite par sharp : une vraie image, sans rien de caché dedans. */
export async function imageRecue(v: unknown): Promise<Buffer | null> {
  const recue = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(s(v));
  if (!recue || recue[1].length > 4_000_000) return null;
  const image = sharp(Buffer.from(recue[1], "base64"), { limitInputPixels: 12_000_000 });
  const taille = await image.metadata().catch(() => null);
  if (!taille?.width || !taille.height) return null;
  // (« Créer » dessine en 9:16 ; au bord de la photo du pro, en 4:5)
  return image
    .resize(1080, taille.width / taille.height < 0.7 ? 1920 : 1350, { fit: "cover" })
    .jpeg({ quality: 84 })
    .toBuffer()
    .catch(() => null);
}
/** 📖 La scène qu'il vient de composer (une image faite dans son téléphone) : un souvenir de plus. */
export async function garderScene(supabase: Supabase, c: Carnet, o: { idee: unknown; place: unknown; textes: unknown; role: unknown; image: unknown }): Promise<Resultat<{ carnet: Carnet; id: string }>> {
  const idee = ideeMini(o.idee);
  if (!idee) return { erreur: "Scène inconnue.", statut: 400 };
  const role = estRoleMini(o.role) ? o.role : c.role;
  if (![role, ...idee.roles].every((r) => c.roles[r])) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  if (idee.cle === "balade" && !Object.values(c.mouvements ?? {}).some((m) => m?.pret)) return { erreur: "Il ne sait pas encore marcher.", statut: 400 };
  const textes = (Array.isArray(o.textes) ? o.textes : []).slice(0, idee.textes.length).map((t) => court(t, idee.max));
  if (textes.some((t) => motInterdit(t))) return { erreur: "Pas ce mot-là. Trouve mieux !", statut: 400 };
  const maintenant = new Date().toISOString();
  if (c.souvenirs.filter((x) => x.le.slice(0, 10) === maintenant.slice(0, 10)).length >= SCENES_PAR_JOUR) return { erreur: "Il est fatigué ! Il rejoue demain.", statut: 429 };
  if (c.souvenirs.length >= SOUVENIRS_MAX) return { erreur: "Son album est plein. Retire un souvenir.", statut: 409 };
  const image = await imageRecue(o.image);
  if (!image) return { erreur: "L’image n’est pas arrivée. Réessaie.", statut: 400 };
  const souvenir: Souvenir = { id: nouvelId(10), le: maintenant, lieu: "", phrase: textes.filter(Boolean).join(" / "), role, scene: { idee: idee.cle, place: o.place === "bord" ? "bord" : "photo", textes } };
  if (!(await depotDans(supabase, `${dossier(c.id)}/souvenirs`).ecrire(`${souvenir.id}.jpg`, image, "image/jpeg"))) throw new Error("souvenir refusé par le stockage");
  const carnet = { ...c, souvenirs: [...c.souvenirs, souvenir] };
  await ecrireCarnet(supabase, carnet);
  return { carnet, id: souvenir.id };
}
/** Un souvenir qu'il ne veut plus. */
export async function retirerSouvenir(supabase: Supabase, c: Carnet, id: unknown): Promise<Carnet> {
  const x = c.souvenirs.find((y) => y.id === id);
  if (!x) return c;
  await depotDans(supabase, `${dossier(c.id)}/souvenirs`).effacer(`${x.id}.jpg`).catch(() => undefined);
  const carnet = { ...c, souvenirs: c.souvenirs.filter((y) => y !== x) };
  await ecrireCarnet(supabase, carnet);
  return carnet;
}

/** 📅 Avant d'effacer quoi que ce soit : son abonnement s'arrête chez Stripe. Sinon, rien ne s'efface. */
async function arreterDePayer(supabase: Supabase, id: string): Promise<void> {
  await fermerCommandes(supabase, id, true);
  await oublierAbo(supabase, id);
}
/** 🗑️ « Tout effacer » : son petit ClikMe, son lien, et les avis d'où il vient. */
export async function effacerCarnet(supabase: Supabase, c: Carnet, /** le lien qui l’ouvre (vide : effacé depuis l’admin, `comptes-serveur.ts`) */ jeton = ""): Promise<void> {
  await arreterDePayer(supabase, c.id);
  await oublierPros(supabase, c);
  for (const x of c.commerces) {
    const a = await avisDuClientParId(supabase, x.site, x.avis).catch(() => null);
    if (a) await retirerAvis(supabase, x.site, a);
  }
  await oublierFigurant(supabase, c);
  await oublierAmis(supabase, c);
  await oublierLettres(supabase, c);
  await oublierPlaces(supabase, c);
  await oublierCompte(supabase, c);
  await oublierNotif(supabase, c.id);
  await oublierTrois(supabase, c.id);
  await oublierCrees(supabase, c);
  await oublierCredits(supabase, c.id);
  await effacerDossier(supabase, c.id);
  if (jeton) await depotDans(supabase, LIENS).effacer(`${empreinte(jeton)}.json`).catch(() => undefined);
}
/** Un avis effacé depuis sa page : le carnet qui ne venait que de lui s'en va aussi ; sinon il le quitte seulement. */
export async function oublierAvis(supabase: Supabase, id: string, avis: string): Promise<void> {
  const c = await lireCarnet(supabase, id);
  if (!c) return;
  const commerces = c.commerces.filter((x) => x.avis !== avis);
  if (commerces.length) return ecrireCarnet(supabase, { ...c, commerces });
  await arreterDePayer(supabase, id);
  await oublierFigurant(supabase, c);
  await oublierAmis(supabase, c);
  await oublierLettres(supabase, c);
  await oublierPlaces(supabase, c);
  await oublierCompte(supabase, c);
  await oublierNotif(supabase, c.id);
  await oublierTrois(supabase, c.id);
  await oublierCrees(supabase, c);
  await oublierCredits(supabase, c.id);
  await effacerDossier(supabase, id);
}
/** Tous les fichiers d'un carnet (le carnet en dernier : une coupure au milieu laisse de quoi recommencer). */
export async function effacerDossier(supabase: Supabase, id: string): Promise<void> {
  if (!ID_MINI.test(id)) return;
  await oublierGestes(supabase, id);
  await oublierAttente(supabase, id);
  const fichiers = [...TOUS_LES_ROLES.flatMap((r) => ["base.png", "mini.webp", "mini.json", ...FICHIERS_MOUVEMENTS, ...FICHIERS_VIVANT].map((n) => `${dossier(id)}/roles/${r.cle}/${n}`)), ...FICHIERS_SUPER.map((n) => `${dossier(id)}/roles/super/${n}`)];
  fichiers.push(`${dossier(id)}/album.json`, `${dossier(id)}/lettres.json`, `${dossier(id)}/garde.json`, `${dossier(id)}/passions.json`, `${dossier(id)}/chaines.json`, `${dossier(id)}/chaines-cherchees.json`);
  for (const d of ["souvenirs", "garde", "qr"]) {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(`${dossier(id)}/${d}`, { limit: 1000 });
    for (const f of (Array.isArray(data) ? data : []) as { name?: string }[]) if (f.name) fichiers.push(`${dossier(id)}/${d}/${f.name}`);
  }
  const { error } = await supabase.storage.from(SEAU_FIGURINES).remove(fichiers);
  if (error) throw new Error(error.message);
  await supabase.storage.from(SEAU_FIGURINES).remove([`${dossier(id)}/carnet.json`]);
}
