/**
 * 🎁 LES CODES GRATUITS (le propriétaire, 24 décembre 2026, `docs/univers/mini-clikme.md` § 3.9) : il en crée dans son admin
 * (`/admin/humain/codes`) et les donne à qui il veut. Un code offre ce que 2,99 € achètent (le trio, un autre
 * Mini-moi ou un mouvement), une seule fois.
 *
 * Le code est un fichier de `mini/_codes/` ; celui qui s'en sert pose le même nom dans `mini/_codes-pris/`, sans jamais écraser :
 * deux personnes au même instant, une seule l'a. Annuler un code, c'est le prendre soi-même.
 */
import { createHash, randomInt } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { LETTRES_CODE, codeDansTexte, codeLisible, estRoleMini, estRoleRire, lotDe, mouvementMini, mouvementsFermes, rireFermes, rolesFermes, type Carnet, type RoleMini } from "./mini-clikme";
import { ecrireCarnet } from "./mini-clikme-serveur";
import { garderEssai } from "./mini-rire-serveur";
import { ajouterCredits } from "./mini-credits-serveur";
import type { OffrePro } from "./serie-pro-codes";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
/** `credits` : il offre des secondes de film (`mini-credits-serveur.ts`), pas un Mini-moi ; `pro` : il est pour un commerçant (`serie-pro-codes.ts`) */
type Code = { le: string; pour: string; credits?: number; pro?: OffrePro };
type Pris = { le: string; annule?: boolean; carnet?: string; prenom?: string; ville?: string; quoi?: string };
export type CodeVu = Code & { code: string; pris: Pris | null };

const CODES = "mini/_codes";
const PRIS = "mini/_codes-pris";
/** Mauvais codes d'une même adresse, par jour : au-delà, c'est une machine. */
const RATES_PAR_JOUR = 20;
const CODES_VUS = 300;
export const CODES_PAR_FOIS = 20;

const PAS_BON = { erreur: "Ce code ne marche pas, ou il a déjà servi.", statut: 404 };

/** Le premier arrivé l'a : `false` si quelqu'un l'a déjà. */
export async function prendre(supabase: Supabase, code: string, x: Pris): Promise<boolean> {
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`${PRIS}/${code}.json`, Buffer.from(JSON.stringify(x)), { contentType: "application/json", upsert: false });
  return !error;
}
/** Il n'a finalement pas servi : il est de nouveau à prendre. */
export const rendre = (supabase: Supabase, code: string) => depotDans(supabase, PRIS).effacer(`${code}.json`);
/** Un code neuf (pas encore inscrit). */
export const unCode = () => Array.from({ length: 8 }, () => LETTRES_CODE[randomInt(LETTRES_CODE.length)]).join("");
/** 🎁 Un ami l'a payé (`mini-cadeau-serveur.ts`) : il sert comme ceux du propriétaire. L'inscrire deux fois ne change rien. */
export async function codeOffert(supabase: Supabase, code: string, de: string): Promise<void> {
  if ((await lireCode(supabase, code)) !== null) return;
  if (!(await ecrireJson(supabase, `${CODES}/${code}.json`, { le: new Date().toISOString(), pour: `Cadeau de ${de}`.slice(0, 60) }))) throw new Error("code refusé par le stockage");
}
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
export async function codeBon(supabase: Supabase, v: unknown, ip: string, pour: Nature = "mini"): Promise<Resultat<{ code: string; credits: number; pro?: OffrePro }>> {
  const jour = new Date().toISOString().slice(0, 10);
  const compteur = `mini/_ip/${jour}-code-${createHash("sha256").update(`clikme-mini-ip:${ip}`).digest("hex").slice(0, 24)}.json`;
  const n = Number((await lireJson<{ n: number }>(supabase, compteur)).n) || 0;
  if (n >= RATES_PAR_JOUR) return { erreur: "Trop d’essais aujourd’hui. Reviens demain.", statut: 429 };
  const code = codeDansTexte(v);
  const x = code ? await lireCode(supabase, code) : null;
  if (x && !(await lirePris(supabase, code))) {
    const nature: Nature = x.pro ? "pro" : x.credits ? "credits" : "mini";
    return nature === pour ? { code, credits: x.credits ?? 0, pro: x.pro } : { erreur: AILLEURS[nature], statut: 409 };
  }
  await ecrireJson(supabase, compteur, { n: n + 1 });
  return PAS_BON;
}

/** 🎁 Le code sert : le trio (ou un autre Mini-moi, un mouvement) est à lui, comme s'il l'avait payé. Il se fabrique quand il l'ouvre. */
export async function utiliserCode(supabase: Supabase, c: Carnet, o: { code: unknown; role: unknown; ip: string }): Promise<Resultat<{ carnet: Carnet }>> {
  if (c.billet?.dort) return { erreur: "Ton Mini-moi doit d’abord se réveiller au comptoir.", statut: 409 };
  const mouvement = mouvementMini(o.role)?.cle;
  const fermes: RoleMini[] = estRoleRire(o.role) ? rireFermes(c) : rolesFermes(c);
  if (mouvement ? !mouvementsFermes(c).includes(mouvement) || !Object.keys(c.roles).length : !estRoleMini(o.role) || !fermes.includes(o.role) || (estRoleRire(o.role) && !Object.keys(c.roles).length)) return { erreur: "Il est déjà à toi.", statut: 409 };
  const bon = await codeBon(supabase, o.code, o.ip);
  if ("erreur" in bon) return bon;
  const le = new Date().toISOString();
  const roles = estRoleMini(o.role) ? lotDe(fermes, o.role, !Object.keys(c.roles).length) : [];
  if (!(await prendre(supabase, bon.code, { le, carnet: c.id, prenom: c.prenom, ville: c.ville, quoi: roles.join("+") || String(o.role) }))) return PAS_BON;
  const carnet: Carnet = { ...c, achats: [...(c.achats ?? []), { commande: `code-${bon.code}`, roles, ...(mouvement ? { mouvement } : {}), centimes: 0, le }], ...garderEssai(c, roles) };
  try {
    await ecrireCarnet(supabase, carnet);
  } catch (e) {
    // (rien n'est noté chez lui : le code lui reste)
    await rendre(supabase, bon.code);
    throw e;
  }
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
export async function annulerCode(supabase: Supabase, v: unknown): Promise<void> {
  const code = codeDansTexte(v);
  if (code && (await lireCode(supabase, code))) await prendre(supabase, code, { le: new Date().toISOString(), annule: true });
}
/** Les derniers codes, le plus récent d'abord ; sans ceux qu'il a annulés. */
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
      return x ? { ...x, code: codeLisible(code), pris: p } : null;
    }),
  );
  return lus.filter((x): x is CodeVu => Boolean(x && !x.pris?.annule)).sort((a, b) => b.le.localeCompare(a.le) || a.code.localeCompare(b.code));
}
