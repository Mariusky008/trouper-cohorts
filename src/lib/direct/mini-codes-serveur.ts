/**
 * 🎁 LES CODES GRATUITS (le propriétaire, 24 décembre 2026, `docs/univers/mini-clikme.md` § 3.9) : il en crée dans son admin
 * (`/admin/humain/codes`) et les donne à qui il veut. Un code offre ce que 2,99 € achètent (le trio, un autre
 * Mini-moi ou un mouvement), une seule fois.
 *
 * Le code est un fichier de `mini/_codes/` ; celui qui s'en sert pose le même nom dans `mini/_codes-pris/`, sans jamais écraser :
 * deux personnes au même instant, une seule l'a. Annuler un code, c'est le prendre soi-même.
 *
 * (27 décembre 2026) Un code peut aussi servir à PLUSIEURS personnes (`places`) : chacune pose le premier numéro libre de
 * `mini/_codes-places/<CODE>/`, de la même façon. Tous posés : il ne marche plus, et le Mini-moi redevient payant.
 */
import { createHash, randomInt } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { LETTRES_CODE, codeDansTexte, codeLisible, estAPart, estRoleMini, estRoleSuper, fermesAvec, lotDe, mouvementMini, mouvementsFermes, type Carnet, type RoleMini } from "./mini-clikme";
import { ecrireCarnet } from "./mini-clikme-serveur";
import { devenirAmis } from "./mini-amis-serveur";
import { garderEssai } from "./mini-rire-serveur";
import { ajouterCredits } from "./mini-credits-serveur";
import type { OffrePro } from "./serie-pro-codes";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
/** `credits` : il offre des secondes de film (`mini-credits-serveur.ts`), pas un Mini-moi ; `pro` : il est pour un commerçant (`serie-pro-codes.ts`) ; `places` : combien de personnes peuvent s'en servir (rien : une seule) */
type Code = { le: string; pour: string; credits?: number; pro?: OffrePro; places?: number; /** 🥇 la place que l'un des 50 premiers donne à un ami : lui (son carnet) */ ami?: string };
type Pris = { le: string; annule?: boolean; carnet?: string; prenom?: string; ville?: string; quoi?: string; /** 🥇 donnée dans une conversation : le cadeau qui la remplace */ commande?: string };
export type CodeVu = Code & { code: string; pris: Pris | null; /** ceux qui s'en sont servis, pour un code à plusieurs */ servis: Pris[] };

const CODES = "mini/_codes";
const PRIS = "mini/_codes-pris";
const PLACES = "mini/_codes-places";
/** Mauvais codes d'une même adresse, par jour : au-delà, c'est une machine. */
const RATES_PAR_JOUR = 20;
const CODES_VUS = 300;
export const CODES_PAR_FOIS = 20;
/** Un seul code, au plus pour tant de personnes. */
export const PLACES_CODE_MAX = 100;

const PAS_BON = { erreur: "Ce code ne marche pas, ou il a déjà servi.", statut: 404 };
const COMPLET = { erreur: "Ce code a déjà offert tous ses Mini-moi.", statut: 409 };

/** Le premier arrivé l'a : `false` si quelqu'un l'a déjà. */
export async function prendre(supabase: Supabase, code: string, x: Pris): Promise<boolean> {
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`${PRIS}/${code}.json`, Buffer.from(JSON.stringify(x)), { contentType: "application/json", upsert: false });
  return !error;
}
/** Il n'a finalement pas servi : il est de nouveau à prendre. */
export const rendre = (supabase: Supabase, code: string) => depotDans(supabase, PRIS).effacer(`${code}.json`);
/** 🥇 Les places des 50 premiers (`mini-premiers-serveur.ts`) : le même rangement ; jamais un vrai code, aucun ne s'écrit ainsi. */
export const LES_PREMIERS = "LES-PREMIERS";
/** Les numéros déjà posés d'un code à plusieurs. */
export async function numerosPris(supabase: Supabase, code: string): Promise<string[]> {
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(`${PLACES}/${code}`, { limit: PLACES_CODE_MAX });
  if (error) throw new Error(error.message);
  return (data ?? []).map((f) => f.name).filter((n) => /^\d+\.json$/.test(n));
}
/** Une place d'un code à plusieurs : son numéro, ou `null` quand elles sont toutes prises. */
export async function prendrePlace(supabase: Supabase, code: string, places: number, x: Pris): Promise<string | null> {
  const deja = new Set(await numerosPris(supabase, code));
  for (let i = 1; i <= places; i++) {
    const nom = `${i}.json`;
    if (deja.has(nom)) continue;
    const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`${PLACES}/${code}/${nom}`, Buffer.from(JSON.stringify(x)), { contentType: "application/json", upsert: false });
    if (!error) return nom;
  }
  return null;
}
export const rendrePlace = (supabase: Supabase, code: string, nom: string) => depotDans(supabase, `${PLACES}/${code}`).effacer(nom);
/** Un code neuf (pas encore inscrit). */
export const unCode = () => Array.from({ length: 8 }, () => LETTRES_CODE[randomInt(LETTRES_CODE.length)]).join("");
/** 🎁 Un ami l'a payé (`mini-cadeau-serveur.ts`) : il sert comme ceux du propriétaire. L'inscrire deux fois ne change rien. */
export async function codeOffert(supabase: Supabase, code: string, de: string): Promise<void> {
  if ((await lireCode(supabase, code)) !== null) return;
  if (!(await ecrireJson(supabase, `${CODES}/${code}.json`, { le: new Date().toISOString(), pour: `Cadeau de ${de}`.slice(0, 60) }))) throw new Error("code refusé par le stockage");
}
/** 🥇 La place que l'un des 50 premiers donne à un ami. */
export async function codePourUnAmi(supabase: Supabase, de: string): Promise<string> {
  const code = unCode();
  if (!(await ecrireJson(supabase, `${CODES}/${code}.json`, { le: new Date().toISOString(), pour: "", ami: de }))) throw new Error("code refusé par le stockage");
  return code;
}
/** 🥇 Il la donne dans une conversation (`mini-cadeau-serveur.ts`) : elle ne sert plus ailleurs. `false` : elle a déjà servi. */
export async function donnerSaPlace(supabase: Supabase, code: string, x: { commande: string; prenom: string }): Promise<boolean> {
  return (await prendre(supabase, code, { le: new Date().toISOString(), ...x })) || (await lirePris(supabase, code))?.commande === x.commande;
}
export const effacerCode = (supabase: Supabase, code: string) => depotDans(supabase, CODES).effacer(`${code}.json`);
export const codePris = async (supabase: Supabase, code: string) => (await lirePris(supabase, code)) !== null;
const lireCode = async (supabase: Supabase, code: string) => {
  const x = await lireJson<Code>(supabase, `${CODES}/${code}.json`);
  return x.le ? (x as Code) : null;
};
const lirePris = async (supabase: Supabase, code: string) => {
  const x = await lireJson<Pris>(supabase, `${PRIS}/${code}.json`);
  return x.le ? (x as Pris) : null;
};

type Nature = "mini" | "credits" | "pro";
const AILLEURS: Record<Nature, string> = {
  mini: "Ce code offre un Mini-moi. Il se tape sur clikme.fr, au moment de créer le sien.",
  credits: "Ce code offre des crédits de film. Il se tape dans Messages, sur le nuage, onglet Film.",
  pro: "Ce code est pour un commerçant. Il se tape dans sa série, sur pro.clikme.fr.",
};
/** Ce code peut-il servir ? (les essais ratés d'une même adresse sont comptés) */
export async function codeBon(supabase: Supabase, v: unknown, ip: string, pour: Nature = "mini"): Promise<Resultat<{ code: string; credits: number; pro?: OffrePro; places?: number; ami?: string }>> {
  const jour = new Date().toISOString().slice(0, 10);
  const compteur = `mini/_ip/${jour}-code-${createHash("sha256").update(`clikme-mini-ip:${ip}`).digest("hex").slice(0, 24)}.json`;
  const n = Number((await lireJson<{ n: number }>(supabase, compteur)).n) || 0;
  if (n >= RATES_PAR_JOUR) return { erreur: "Trop d’essais aujourd’hui. Reviens demain.", statut: 429 };
  const code = codeDansTexte(v);
  const x = code ? await lireCode(supabase, code) : null;
  if (x && !(await lirePris(supabase, code))) {
    const nature: Nature = x.pro ? "pro" : x.credits ? "credits" : "mini";
    if (nature !== pour) return { erreur: AILLEURS[nature], statut: 409 };
    if (x.places && (await numerosPris(supabase, code)).length >= x.places) return COMPLET;
    return { code, credits: x.credits ?? 0, pro: x.pro, places: x.places, ami: x.ami };
  }
  await ecrireJson(supabase, compteur, { n: n + 1 });
  return PAS_BON;
}

/** 🎁 Le code sert : le trio (ou un autre Mini-moi, un mouvement) est à lui, comme s'il l'avait payé. Il se fabrique quand il l'ouvre. */
export async function utiliserCode(supabase: Supabase, c: Carnet, o: { code: unknown; role: unknown; ip: string }): Promise<Resultat<{ carnet: Carnet }>> {
  if (c.billet?.dort) return { erreur: "Ton Mini-moi doit d’abord se réveiller au comptoir.", statut: 409 };
  const mouvement = mouvementMini(o.role)?.cle;
  const fermes: RoleMini[] = fermesAvec(c, o.role);
  if (mouvement ? !mouvementsFermes(c).includes(mouvement) || !Object.keys(c.roles).length : !estRoleMini(o.role) || !fermes.includes(o.role) || (estAPart(o.role) && !Object.keys(c.roles).length)) return { erreur: "Il est déjà à toi.", statut: 409 };
  // (🌟 ces codes offrent un Mini-moi à 2,99 €, pas celui-là ; les Mini-moi du propriétaire, `?gestes=1`, l'essaient avec)
  if (estRoleSuper(o.role) && !c.essaiGestes) return { erreur: "Ce code n’ouvre pas le Super Mini-moi.", statut: 409 };
  const bon = await codeBon(supabase, o.code, o.ip);
  if ("erreur" in bon) return bon;
  if (bon.ami && Object.keys(c.roles).length) return { erreur: "Cette place est pour quelqu’un qui n’a pas encore de Mini-moi.", statut: 409 };
  // (un code à plusieurs : une fois par personne)
  if (bon.places && c.achats?.some((a) => a.commande === `code-${bon.code}`)) return { erreur: "Tu t’es déjà servi de ce code.", statut: 409 };
  const le = new Date().toISOString();
  const roles = estRoleMini(o.role) ? lotDe(fermes, o.role, !Object.keys(c.roles).length) : [];
  const pris: Pris = { le, carnet: c.id, prenom: c.prenom, ville: c.ville, quoi: roles.join("+") || String(o.role) };
  const place = bon.places ? await prendrePlace(supabase, bon.code, bon.places, pris) : null;
  if (bon.places ? !place : !(await prendre(supabase, bon.code, pris))) return bon.places ? COMPLET : PAS_BON;
  const carnet: Carnet = { ...c, achats: [...(c.achats ?? []), { commande: `code-${bon.code}`, roles, ...(mouvement ? { mouvement } : {}), centimes: 0, le }], ...garderEssai(c, roles) };
  try {
    await ecrireCarnet(supabase, carnet);
  } catch (e) {
    // (rien n'est noté chez lui : le code lui reste)
    await (place ? rendrePlace(supabase, bon.code, place) : rendre(supabase, bon.code));
    throw e;
  }
  // (🥇 la place donnée par un ami : ils se retrouvent dans Messages, tout de suite)
  if (bon.ami) return { carnet: await devenirAmis(supabase, carnet, bon.ami).catch(() => carnet) };
  return { carnet };
}

/** 🪙 Le code offre des crédits : ils arrivent, une seule fois. */
export async function utiliserCodeCredits(supabase: Supabase, c: Carnet, o: { code: unknown; ip: string }): Promise<Resultat<{ credits: number }>> {
  const bon = await codeBon(supabase, o.code, o.ip, "credits");
  if ("erreur" in bon) return bon;
  if (!(await prendre(supabase, bon.code, { le: new Date().toISOString(), carnet: c.id, prenom: c.prenom, ville: c.ville, quoi: "credits" }))) return PAS_BON;
  try {
    await ajouterCredits(supabase, c.id, `code-${bon.code}`, bon.credits);
  } catch (e) {
    await rendre(supabase, bon.code);
    throw e;
  }
  return { credits: bon.credits };
}

// ─── chez le propriétaire ───
export const CREDITS_OFFERTS_MAX = 100;
/** Rien de précisé : le trio ; sinon, tant de crédits de film, ou une offre pour un pro. */
export async function creerCodes(supabase: Supabase, combien: number, pour: string, { credits = 0, pro }: { credits?: number; pro?: OffrePro } = {}): Promise<void> {
  const offerts = Math.min(CREDITS_OFFERTS_MAX, Math.max(0, Math.round(credits) || 0));
  const n = Math.min(CODES_PAR_FOIS, Math.max(1, Math.round(combien) || 1));
  const le = new Date().toISOString();
  for (let i = 0; i < n; i++) {
    const code = unCode();
    if (!(await ecrireJson(supabase, `${CODES}/${code}.json`, { le, pour: pour.trim().slice(0, 60), ...(pro ? { pro } : offerts ? { credits: offerts } : {}) }))) throw new Error("code refusé par le stockage");
  }
}
/** 👥 Un seul code pour plusieurs personnes : le trio pour chacune des `places` premières. */
export async function creerCodePourPlusieurs(supabase: Supabase, combien: number, pour: string): Promise<void> {
  const places = Math.min(PLACES_CODE_MAX, Math.max(2, Math.round(combien) || 2));
  if (!(await ecrireJson(supabase, `${CODES}/${unCode()}.json`, { le: new Date().toISOString(), pour: pour.trim().slice(0, 60), places }))) throw new Error("code refusé par le stockage");
}
export async function annulerCode(supabase: Supabase, v: unknown): Promise<void> {
  const code = codeDansTexte(v);
  if (code && (await lireCode(supabase, code))) await prendre(supabase, code, { le: new Date().toISOString(), annule: true });
}
/** Les derniers codes, le plus récent d'abord ; sans ceux qu'il a annulés avant qu'ils servent. */
export async function lesCodes(supabase: Supabase): Promise<CodeVu[]> {
  const lister = async (dossier: string) => {
    const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier, { limit: CODES_VUS, sortBy: { column: "created_at", order: "desc" } });
    if (error) throw new Error(error.message);
    return (data ?? []).map((f) => f.name.replace(/\.json$/, "")).filter((x) => codeDansTexte(x) === x);
  };
  const [codes, pris] = await Promise.all([lister(CODES), lister(PRIS)]);
  const deja = new Set(pris);
  const lus = await Promise.all(
    codes.map(async (code) => {
      const [x, p] = await Promise.all([lireCode(supabase, code), deja.has(code) ? lirePris(supabase, code) : null]);
      const servis = x?.places ? await Promise.all((await numerosPris(supabase, code)).map((n) => lireJson<Pris>(supabase, `${PLACES}/${code}/${n}`))) : [];
      return x ? { ...x, code: codeLisible(code), pris: p, servis: servis.filter((s): s is Pris => Boolean(s.le)).sort((a, b) => a.le.localeCompare(b.le)) } : null;
    }),
  );
  return lus.filter((x): x is CodeVu => Boolean(x && (!x.pris?.annule || x.servis.length))).sort((a, b) => b.le.localeCompare(a.le) || a.code.localeCompare(b.code));
}
