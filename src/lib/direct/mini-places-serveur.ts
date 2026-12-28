/**
 * 💺 LE PETIT CLIKME — LA PLACE RÉSERVÉE, LE COMPTOIR, LE CADENAS GAGNÉ (lots MC3 et MC4, `docs/univers/mini-clikme.md` § 3.2 et 3.7).
 *
 * Il garde trois places à la fois, et envoie LUI-MÊME leur lien (jamais nous, jamais son répertoire). Son ami réserve : son
 * Mini-moi se fait (un Mini-moi du pack du pro) et l'attend, endormi, au comptoir. Il scanne le QR sur place : il se
 * réveille, et celui qui l'a invité peut ouvrir un cadenas.
 *
 * Rangé dans le seau privé :
 *   · `mini/_places/<commerce>/<empreinte du jeton>.json` : une place (le pro compte les siennes) ;
 *   · `mini/_places/_liens/<empreinte>.json` → le commerce ;
 *   · `mini/_comptoirs/<commerce>.json` (son jeton), `mini/_comptoirs/_liens/<empreinte>.json` → le commerce.
 */
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { ESSAI_RIRE_MS, TOUS_LES_ROLES, estAPart, estRoleRire, estRoleSuper, JETON_MINI, PLACES_A_LA_FOIS, changementDeRole, consigneOuvrirRole, droitsDe, estRoleMini, TRIO, fabriqueEnCours, mouvementsFermes, prenomMini, prochainRetour, rolesFermes, villeValide, type Carnet, type CarnetPublic, type EtatPlace, type PlacePublique, type RoleMini } from "./mini-clikme";
import { fabriquerRire } from "./mini-rire-serveur";
import { fabriquerSuper } from "./mini-super-serveur";
import { devenirAmis } from "./mini-amis-serveur";
import { rangerFigurant } from "./mini-figurant-serveur";
import { dossier, ecrireCarnet, lireCarnet, nouveauLien, nouvelId, rangerMiniDans } from "./mini-clikme-serveur";
import { miniMoiDepuisSelfie, miniMoiTransforme, tenueClient } from "./serie-pro-mini-moi-serveur";
import { consigneDepuisSelfie } from "./serie-pro";
import { telValide } from "./serie-pro-avis";
import { dossierAvis, lireInvitationAvis, peutOffrir, prendreUnMiniMoi } from "./serie-pro-avis-serveur";
import { lireSerie, rangerImage } from "./serie-pro-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
type Place = {
  version: 1;
  site: string;
  commerce: string;
  /** celui qui invite : son carnet, son prénom */
  de: string;
  prenomDe: string;
  cree: string;
  envoyee: string | null;
  /** l'ami ; son numéro seulement s'il veut les offres du commerce */
  reservee: { le: string; carnet: string; prenom: string; tel: string } | null;
  venue: string | null;
};
const PLACES = "mini/_places";
const COMPTOIRS = "mini/_comptoirs";
/** Toutes les places qu'il aura gardées dans sa vie (elles lui valent ses cadenas). */
const PLACES_EN_TOUT = 40;
const SITE = /^[0-9a-f-]{36}$/i;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const empreinte = (quoi: "place" | "comptoir", jeton: string) => createHash("sha256").update(`clikme-${quoi}:${jeton}`).digest("hex");
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));
const nouveauJeton = () => randomBytes(24).toString("base64url");
async function lireJson<T>(supabase: Supabase, d: string, nom: string): Promise<T | null> {
  const b = await depotDans(supabase, d)
    .lire(nom)
    .catch(() => null);
  try {
    const v = JSON.parse(b?.toString("utf8") || "null");
    return v && typeof v === "object" ? (v as T) : null;
  } catch {
    return null;
  }
}
const ecrire = async (supabase: Supabase, d: string, nom: string, o: unknown) => {
  if (!(await depotDans(supabase, d).ecrire(nom, enJson(o), "application/json"))) throw new Error("place refusée par le stockage");
};

const lirePlace = (supabase: Supabase, site: string, e: string) => lireJson<Place>(supabase, `${PLACES}/${site}`, `${e}.json`);
const ecrirePlace = (supabase: Supabase, e: string, p: Place) => ecrire(supabase, `${PLACES}/${p.site}`, `${e}.json`, p);
export async function placeDuLien(supabase: Supabase, jeton: unknown): Promise<{ e: string; place: Place } | null> {
  if (!JETON_MINI.test(s(jeton))) return null;
  const e = empreinte("place", s(jeton));
  const site = s((await lireJson<{ site?: string }>(supabase, `${PLACES}/_liens`, `${e}.json`))?.site);
  const place = SITE.test(site) ? await lirePlace(supabase, site, e) : null;
  return place ? { e, place } : null;
}
const etatDe = (p: Place): EtatPlace => (p.venue ? "venue" : p.reservee ? "reservee" : p.envoyee ? "envoyee" : "libre");

// ─── celui qui invite ────────────────────────────────────────────────────────────────────────────────────────────────────

export async function placesDuCarnet(supabase: Supabase, c: Carnet): Promise<CarnetPublic["places"]> {
  const lues = await Promise.all((c.places ?? []).map(async (x) => ({ jeton: x.jeton, p: await lirePlace(supabase, x.site, empreinte("place", x.jeton)) })));
  return lues.flatMap(({ jeton, p }) => (p ? [{ jeton, etat: etatDe(p), prenom: p.reservee?.prenom ?? "", commerce: p.commerce }] : []));
}
/**
 * 🔑 Un ami venu, ou lui qui revient au comptoir = un cadenas. Comptés, jamais notés : ce qu'il a gagné, moins les rôles déjà
 * ouverts grâce à ça. (Un rôle payé qu'il a eu autrement entre-temps lui rend un cadenas.)
 */
export function clesDe(c: Carnet, places: CarnetPublic["places"]): { cles: number; de: "ami" | "retour" } {
  const par = (p: string) => [...Object.values(c.roles), ...Object.values(c.mouvements ?? {})].filter((r) => r?.par === p).length;
  const amis = places.filter((p) => p.etat === "venue").length - par("ami");
  const rendus = (c.achats ?? []).flatMap((a) => a.roles).filter((r) => c.roles[r] && c.roles[r]?.par !== "achat").length;
  const rendusM = (c.achats ?? []).filter((a) => a.mouvement && c.mouvements?.[a.mouvement] && c.mouvements[a.mouvement]?.par !== "achat").length;
  return { cles: Math.max(0, amis + (c.retours?.length ?? 0) + rendus + rendusM - par("retour")), de: amis > 0 ? "ami" : "retour" };
}

/** 💺 Trois places toujours prêtes à envoyer, chez le dernier pro où il est passé. */
export async function preparerPlaces(supabase: Supabase, c: Carnet): Promise<Resultat<{ carnet: Carnet }>> {
  const chez = c.commerces.at(-1);
  if (!chez || c.billet?.dort) return { erreur: "Ton Mini-moi doit d’abord se réveiller au comptoir.", statut: 409 };
  const etats = new Map((await placesDuCarnet(supabase, c)).map((p) => [p.jeton, p.etat]));
  const ouvertes = (c.places ?? []).filter((p) => p.site === chez.site && etats.has(p.jeton) && etats.get(p.jeton) !== "venue").length;
  const manque = Math.min(PLACES_A_LA_FOIS - ouvertes, PLACES_EN_TOUT - (c.places ?? []).length);
  if (manque <= 0) return { carnet: c };
  const le = new Date().toISOString();
  const neuves = Array.from({ length: manque }, () => ({ jeton: nouveauJeton(), site: chez.site, le }));
  await Promise.all(
    neuves.map(async ({ jeton }) => {
      const e = empreinte("place", jeton);
      await ecrirePlace(supabase, e, { version: 1, site: chez.site, commerce: chez.nom, de: c.id, prenomDe: c.prenom, cree: le, envoyee: null, reservee: null, venue: null });
      await ecrire(supabase, `${PLACES}/_liens`, `${e}.json`, { site: chez.site });
    }),
  );
  const carnet = { ...c, places: [...(c.places ?? []), ...neuves] };
  await ecrireCarnet(supabase, carnet);
  return { carnet };
}
/** Il vient de l'envoyer (c'est lui qui l'envoie, dans son WhatsApp : on note seulement que c'est parti). */
export async function placeEnvoyee(supabase: Supabase, c: Carnet, jeton: unknown): Promise<void> {
  const g = (c.places ?? []).some((p) => p.jeton === jeton) ? await placeDuLien(supabase, jeton) : null;
  if (g && !g.place.envoyee) await ecrirePlace(supabase, g.e, { ...g.place, envoyee: new Date().toISOString() });
}

// ─── l'ami ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const photoDuPro = (supabase: Supabase, site: string) => signer(supabase, `${dossierAvis(site)}/photo.jpg`, 86_400).catch(() => "");
export async function placePublique(supabase: Supabase, jeton: unknown): Promise<PlacePublique | null> {
  const g = await placeDuLien(supabase, jeton);
  if (!g) return null;
  const [hote, serie, photo] = await Promise.all([lireCarnet(supabase, g.place.de), lireSerie(supabase, g.place.site), photoDuPro(supabase, g.place.site)]);
  if (!hote || !serie) return null;
  return {
    commerce: g.place.commerce,
    ami: hote.prenom,
    image: await signer(supabase, `${dossier(hote.id)}/roles/${hote.role}/mini.webp`, 86_400).catch(() => ""),
    photo,
    etat: etatDe(g.place),
    offre: peutOffrir(serie),
  };
}

/**
 * 🎫 « Garder ma place » : son selfie devient son Mini-moi (il ne sert qu'à ça), qui l'attend endormi au comptoir. S'il a déjà
 * un petit ClikMe (`sien`), pas de selfie : c'est le sien qui viendra.
 */
export async function reserverPlace(
  supabase: Supabase,
  jeton: unknown,
  o: { sien: Carnet | null; selfie: Buffer | null; prenom: unknown; ville: unknown; tel: unknown; offres: boolean; ip: string },
): Promise<Resultat<{ jeton: string | null; amis?: true }>> {
  const g = await placeDuLien(supabase, jeton);
  if (!g) return { erreur: "Cette place n’existe plus.", statut: 404 };
  const { e, place } = g;
  // (il connaît déjà ce pro : la place reste libre pour un autre, et les voilà amis)
  if (o.sien && o.sien.id !== place.de && !o.sien.billet?.dort && o.sien.commerces.some((x) => x.site === place.site)) {
    await devenirAmis(supabase, o.sien, place.de);
    return { jeton: null, amis: true };
  }
  if (place.reservee) return { erreur: "Cette place est déjà prise.", statut: 409 };
  if (o.sien?.id === place.de) return { erreur: "C’est ta place à toi : envoie-la à un ami.", statut: 409 };
  if (o.sien?.billet) return { erreur: "Une place t’attend déjà. Va d’abord au comptoir.", statut: 409 };
  const tel = o.offres ? telValide(o.tel) : "";
  if (o.offres && !tel) return { erreur: s(o.tel) ? "Ce numéro n’a pas l’air juste." : "Ton numéro, pour recevoir les offres.", statut: 400 };
  const le = new Date().toISOString();
  let c = o.sien;
  let lien: string | null = null;
  if (!c) {
    const prenom = prenomMini(o.prenom);
    const ville = villeValide(o.ville);
    if (!prenom) return { erreur: "Ton prénom ?", statut: 400 };
    if (!ville) return { erreur: "Ta ville ?", statut: 400 };
    if (!o.selfie) return { erreur: "Il manque ton selfie.", statut: 400 };
    const serie = await lireSerie(supabase, place.site);
    if (!serie || !peutOffrir(serie)) return { erreur: `${place.commerce} n’a plus de Mini-moi à offrir pour l’instant. Reviens bientôt.`, statut: 409 };
    const pris = await prendreUnMiniMoi(supabase, { siteId: place.site, serie }, o.ip);
    if ("erreur" in pris) return pris;
    const im = await miniMoiDepuisSelfie(o.selfie, tenueClient(), consigneDepuisSelfie({ metierCommerce: serie.commerce.metier, metier: "client du commerce" }));
    if ("erreur" in im) return { erreur: "Ton Mini-moi n’est pas sorti. Reprends ton selfie.", statut: 502 };
    c = { version: 1, id: nouvelId(12), cree: le, prenom, tel: "", ville, role: "normal", roles: { normal: { le, par: "avis" } }, figurant: null, commerces: [], souvenirs: [] };
    await rangerDetoure(supabase, c.id, "normal", im);
    lien = await nouveauLien(supabase, c.id);
  }
  // (pendant son selfie, la place a pu être prise : on relit)
  const fraiche = await lirePlace(supabase, place.site, e);
  if (!fraiche || fraiche.reservee) return { erreur: "Cette place est déjà prise.", statut: 409 };
  await ecrireCarnet(supabase, { ...c, billet: { site: place.site, commerce: place.commerce, place: e, dort: !o.sien } });
  await ecrirePlace(supabase, e, { ...fraiche, envoyee: fraiche.envoyee ?? le, reservee: { le, carnet: c.id, prenom: c.prenom, tel } });
  return { jeton: lien };
}
/** L'image du moteur → son Mini-moi détouré, au plus juste, dans son carnet. */
export const rangerDetoure = (supabase: Supabase, id: string, role: RoleMini, im: Buffer) => rangerDetoureDans(depotDans(supabase, `${dossier(id)}/roles/${role}`), im);
export async function rangerDetoureDans(d: ReturnType<typeof depotDans>, im: Buffer): Promise<void> {
  // (`rangerImage` détoure et range ; on garde ce qu'il écrit au lieu de le déposer)
  let assis: Buffer | null = null;
  await rangerImage({ ...d, ecrire: async (nom, octets) => (nom === "assis.webp" ? ((assis = octets), true) : true) }, im);
  await rangerMiniDans(d, im, assis ?? im);
}

export async function billetPublic(supabase: Supabase, c: Carnet): Promise<CarnetPublic["billet"]> {
  if (!c.billet) return null;
  const [place, photo, chemin] = await Promise.all([lirePlace(supabase, c.billet.site, c.billet.place), photoDuPro(supabase, c.billet.site), cheminVers(supabase, c.billet.site, c.billet.commerce)]);
  return { commerce: c.billet.commerce, dort: c.billet.dort, photo, ami: place?.prenomDe ?? "", chemin };
}
/** 🗺️ Le chemin jusqu'au commerce. */
async function cheminVers(supabase: Supabase, id: string, commerce: string): Promise<string> {
  const { data } = await supabase.from("human_vitrine_sites").select("address, city").eq("id", id).maybeSingle();
  const site = data as { address?: string; city?: string } | null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([commerce, s(site?.address), s(site?.city)].filter(Boolean).join(", "))}`;
}
export async function revenirPublic(supabase: Supabase, c: Carnet): Promise<CarnetPublic["revenir"]> {
  const chez = c.commerces.at(-1);
  return chez ? { commerce: chez.nom, chemin: await cheminVers(supabase, chez.site, chez.nom), quand: prochainRetour(c, chez.site) } : null;
}

// ─── le comptoir ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Le QR du comptoir de ce pro : le même pour toujours (il est imprimé). */
export async function jetonDuComptoir(supabase: Supabase, site: string): Promise<string> {
  const deja = s((await lireJson<{ jeton?: string }>(supabase, COMPTOIRS, `${site}.json`))?.jeton);
  if (JETON_MINI.test(deja)) return deja;
  const jeton = nouveauJeton();
  await ecrire(supabase, `${COMPTOIRS}/_liens`, `${empreinte("comptoir", jeton)}.json`, { site });
  await ecrire(supabase, COMPTOIRS, `${site}.json`, { jeton });
  return jeton;
}
export async function siteDuComptoir(supabase: Supabase, jeton: unknown): Promise<string | null> {
  if (!JETON_MINI.test(s(jeton))) return null;
  const site = s((await lireJson<{ site?: string }>(supabase, `${COMPTOIRS}/_liens`, `${empreinte("comptoir", s(jeton))}.json`))?.site);
  return SITE.test(site) ? site : null;
}
/** Quelqu'un scanne le QR sans avoir de Mini-moi : l'invitation du pro l'attend. */
export async function comptoirPublic(supabase: Supabase, jeton: unknown): Promise<{ commerce: string; invitation: string } | null> {
  const site = await siteDuComptoir(supabase, jeton);
  if (!site) return null;
  const [serie, i] = await Promise.all([lireSerie(supabase, site), lireInvitationAvis(supabase, site)]);
  return serie ? { commerce: serie.commerce.nom, invitation: i?.video && i.lien ? i.lien : "" } : null;
}
/** 📍 Il est au comptoir : son Mini-moi se réveille et entre dans la scène, celui qui l'a invité gagne un cadenas ; ou il revient, et c'est lui qui en gagne un. */
export async function auComptoir(supabase: Supabase, c: Carnet, jeton: unknown): Promise<Resultat<{ carnet: Carnet; entree: { commerce: string; ami: string; image: string; photo: string } | null; gagne?: boolean }>> {
  const site = await siteDuComptoir(supabase, jeton);
  if (!site) return { erreur: "Ce QR n’est plus valable.", statut: 404 };
  const b = c.billet;
  const le = new Date().toISOString();
  if (!b || b.site !== site) {
    if (b?.dort) return { erreur: `Ton Mini-moi t’attend à ${b.commerce}.`, statut: 409 };
    // (il n'y gagne que s'il connaît ce pro, s'il lui reste un cadenas à ouvrir, et une fois par semaine)
    if (!c.commerces.some((x) => x.site === site) || prochainRetour(c, site) || rolesFermes(c).length + mouvementsFermes(c).length <= clesDe(c, await placesDuCarnet(supabase, c)).cles) return { carnet: c, entree: null };
    const carnet = { ...c, retours: [...(c.retours ?? []), { site, le }] };
    await ecrireCarnet(supabase, carnet);
    return { carnet, entree: null, gagne: true };
  }
  const place = await lirePlace(supabase, site, b.place);
  if (place && !place.venue) await ecrirePlace(supabase, b.place, { ...place, venue: le });
  const souvenir = { id: nouvelId(10), le, lieu: b.commerce, phrase: "Pousse-toi, j’arrive !", role: c.role };
  const photo = await depotDans(supabase, dossierAvis(site))
    .lire("photo.jpg")
    .catch(() => null);
  if (photo) await depotDans(supabase, `${dossier(c.id)}/souvenirs`).ecrire(`${souvenir.id}.jpg`, await sharp(photo).resize(720, 960, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer(), "image/jpeg");
  let carnet: Carnet = { ...c, billet: null, commerces: [...c.commerces, { site, nom: b.commerce, avis: "", le }], souvenirs: [...c.souvenirs, souvenir] };
  await ecrireCarnet(supabase, carnet);
  if (carnet.figurant?.oui) await rangerFigurant(supabase, carnet);
  // (celui qui l'a invité, et lui : amis)
  if (place) carnet = await devenirAmis(supabase, carnet, place.de);
  const hote = place ? await lireCarnet(supabase, place.de) : null;
  return {
    carnet,
    entree: { commerce: b.commerce, ami: hote?.prenom ?? "", image: hote ? await signer(supabase, `${dossier(hote.id)}/roles/${hote.role}/mini.webp`, 86_400).catch(() => "") : "", photo: await photoDuPro(supabase, site) },
  };
}

// ─── ouvrir un cadenas ───────────────────────────────────────────────────────────────────────────────────────────────────

/** 🔓 Il choisit un rôle fermé (gagné ou payé) : fait à partir d'un Mini-moi déjà à lui (une image, ≈ 0,05 $). Raté, le cadenas lui reste. */
export async function ouvrirRole(supabase: Supabase, c: Carnet, role: unknown): Promise<Resultat<{ carnet: Carnet }>> {
  if (!estRoleMini(role)) return { erreur: "Quel Mini-moi ?", statut: 400 };
  if (c.roles[role]) return { carnet: c };
  const droits = droitsDe(c);
  const paye = droits.includes(role);
  const { cles, de } = clesDe(c, await placesDuCarnet(supabase, c));
  if (c.billet?.dort || (!paye && (cles < 1 || estAPart(role)))) return { erreur: "Il est encore fermé.", statut: 402 };
  // (🐣 ses tout premiers partent d'un selfie : `mini-naissance-serveur.ts`)
  if (!Object.keys(c.roles).length) return { erreur: "Il manque ton selfie.", statut: 409 };
  if (fabriqueEnCours(c)) return { erreur: "Il se prépare déjà. Une minute !", statut: 409 };
  // (👼😈 payés ensemble, ils sortent ensemble)
  const roles = paye && TRIO.includes(role) ? [role, ...droits.filter((r) => r !== role && TRIO.includes(r))] : [role];
  await ecrireCarnet(supabase, { ...c, enCours: { role, roles, le: new Date().toISOString() } });
  return fabriquerRoles(supabase, c, roles, { par: paye ? "achat" : de, jouer: true });
}
/** 🔨 Ces rôles, à partir d'un Mini-moi déjà à lui, en même temps ; `enCours` est déjà posé. `jouer` : le premier sorti devient celui qui joue. */
export async function fabriquerRoles(supabase: Supabase, c: Carnet, roles: RoleMini[], o: { par: "achat" | "ami" | "retour" | "essai"; jouer: boolean }): Promise<Resultat<{ carnet: Carnet }>> {
  const depuis = c.roles.normal ? "normal" : (TOUS_LES_ROLES.find((r) => c.roles[r.cle])?.cle as RoleMini);
  const base = await depotDans(supabase, `${dossier(c.id)}/roles/${depuis}`)
    .lire("base.png")
    .catch(() => null);
  const sortis = base
    ? (
        await Promise.all(
          roles.map(async (role) => {
            try {
              const im = estRoleSuper(role) ? await fabriquerSuper(base) : estRoleRire(role) ? await fabriquerRire(base, role) : await miniMoiTransforme(base, changementDeRole(role), consigneOuvrirRole(role));
              if (!("erreur" in im)) {
                await rangerDetoure(supabase, c.id, role, im);
                return [role];
              }
              console.warn("[mini] rôle raté", role, im.erreur);
            } catch (e) {
              console.warn("[mini] rôle raté", role, e instanceof Error ? e.message : String(e));
            }
            return [];
          }),
        )
      ).flat()
    : [];
  // (une minute a passé : le carnet a pu changer entre-temps)
  const frais = (await lireCarnet(supabase, c.id)) ?? c;
  const le = new Date().toISOString();
  const carnet: Carnet = { ...frais, enCours: null, ...(o.jouer && sortis.length ? { role: sortis[0] } : {}), roles: { ...frais.roles, ...Object.fromEntries(sortis.map((r) => [r, { le, par: o.par, ...(o.par === "essai" ? { fin: new Date(Date.now() + ESSAI_RIRE_MS).toISOString() } : {}) }])) } };
  await ecrireCarnet(supabase, carnet);
  if (!base) return { erreur: "Ton Mini-moi est introuvable.", statut: 404 };
  return sortis.length ? { carnet } : { erreur: "Il n’est pas sorti cette fois. Ton cadenas est toujours là : réessaie.", statut: 502 };
}

// ─── effacer ; ce que voit le pro ────────────────────────────────────────────────────────────────────────────────────────

/** Il efface tout : ses places s'en vont ; chez celui qui l'avait invité, il reste « un ami est venu », sans son nom ni son numéro. */
export async function oublierPlaces(supabase: Supabase, c: Carnet): Promise<void> {
  await Promise.all(
    (c.places ?? []).map(async (x) => {
      const e = empreinte("place", x.jeton);
      await depotDans(supabase, `${PLACES}/_liens`).effacer(`${e}.json`).catch(() => undefined);
      await depotDans(supabase, `${PLACES}/${x.site}`).effacer(`${e}.json`).catch(() => undefined);
    }),
  );
  const sites = new Set([...c.commerces.map((x) => x.site), ...(c.billet ? [c.billet.site] : [])]);
  for (const site of sites)
    for (const { e, p } of await lesPlaces(supabase, site)) if (p.reservee?.carnet === c.id) await ecrirePlace(supabase, e, { ...p, reservee: { ...p.reservee, carnet: "", prenom: "", tel: "" } });
}
async function lesPlaces(supabase: Supabase, site: string): Promise<{ e: string; p: Place }[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(`${PLACES}/${site}`, { limit: 1000, sortBy: { column: "created_at", order: "desc" } });
  const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => /^[0-9a-f]{64}\.json$/.test(n));
  const lues = await Promise.all(noms.map(async (n) => ({ e: n.slice(0, 64), p: await lirePlace(supabase, site, n.slice(0, 64)) })));
  return lues.flatMap(({ e, p }) => (p ? [{ e, p }] : []));
}
/** 📊 Chez le pro : ses clients lui amènent leurs amis (de vrais comptes ; le numéro, seulement de ceux qui veulent ses offres). */
export type PlacesDuPro = { invites: number; reserves: number; venus: number; comptoir: string; amis: { prenom: string; de: string; le: string; venu: boolean; tel: string }[] };
export async function placesDuPro(supabase: Supabase, site: string): Promise<PlacesDuPro> {
  const [toutes, comptoir] = await Promise.all([lesPlaces(supabase, site), jetonDuComptoir(supabase, site)]);
  const reservees = toutes.filter(({ p }) => p.reservee);
  return {
    invites: toutes.filter(({ p }) => p.envoyee).length,
    reserves: reservees.length,
    venus: toutes.filter(({ p }) => p.venue).length,
    comptoir,
    amis: reservees
      .map(({ p }) => ({ prenom: p.reservee!.prenom || "Un ami", de: p.prenomDe, le: p.venue ?? p.reservee!.le, venu: Boolean(p.venue), tel: p.reservee!.tel }))
      .sort((a, b) => Number(b.venu) - Number(a.venu) || b.le.localeCompare(a.le))
      .slice(0, 50),
  };
}
