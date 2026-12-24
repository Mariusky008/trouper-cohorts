/**
 * 🎁 LES CODES GRATUITS (le propriétaire, 24 décembre 2026, `docs/univers/mini-clikme.md` § 3.9) : il en crée dans son admin
 * (`/admin/humain/codes`) et les donne à qui il veut. Un code offre un Mini-moi (ou un mouvement) à 2,99 €, une seule fois.
 *
 * Le code est un fichier de `mini/_codes/` ; celui qui s'en sert pose le même nom dans `mini/_codes-pris/`, sans jamais écraser :
 * deux personnes au même instant, une seule l'a. Annuler un code, c'est le prendre soi-même.
 */
import { createHash, randomInt } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { codeLisible, estRoleMini, mouvementMini, mouvementsFermes, rolesFermes, type Carnet } from "./mini-clikme";
import { ecrireCarnet } from "./mini-clikme-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
type Code = { le: string; pour: string };
type Pris = { le: string; annule?: boolean; carnet?: string; prenom?: string; ville?: string; quoi?: string };
export type CodeVu = Code & { code: string; pris: Pris | null };

const CODES = "mini/_codes";
const PRIS = "mini/_codes-pris";
/** Sans 0, O, 1, I, L : on le recopie d'un message ou d'un papier. */
const LETTRES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** Mauvais codes d'une même adresse, par jour : au-delà, c'est une machine. */
const RATES_PAR_JOUR = 20;
const CODES_VUS = 300;
export const CODES_PAR_FOIS = 20;

const PAS_BON = { erreur: "Ce code ne marche pas, ou il a déjà servi.", statut: 404 };
/** Il le tape comme il veut : minuscules, espaces, tirets. */
const normaliser = (v: unknown) => String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
const valide = (code: string) => code.length === 8 && [...code].every((l) => LETTRES.includes(l));

/** Le premier arrivé l'a : `false` si quelqu'un l'a déjà. */
async function prendre(supabase: Supabase, code: string, x: Pris): Promise<boolean> {
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`${PRIS}/${code}.json`, Buffer.from(JSON.stringify(x)), { contentType: "application/json", upsert: false });
  return !error;
}
const lireCode = async (supabase: Supabase, code: string) => {
  const x = await lireJson<Code>(supabase, `${CODES}/${code}.json`);
  return x.le ? (x as Code) : null;
};
const lirePris = async (supabase: Supabase, code: string) => {
  const x = await lireJson<Pris>(supabase, `${PRIS}/${code}.json`);
  return x.le ? (x as Pris) : null;
};

/** Ce code peut-il servir ? (les essais ratés d'une même adresse sont comptés) */
export async function codeBon(supabase: Supabase, v: unknown, ip: string): Promise<Resultat<{ code: string }>> {
  const jour = new Date().toISOString().slice(0, 10);
  const compteur = `mini/_ip/${jour}-code-${createHash("sha256").update(`clikme-mini-ip:${ip}`).digest("hex").slice(0, 24)}.json`;
  const n = Number((await lireJson<{ n: number }>(supabase, compteur)).n) || 0;
  if (n >= RATES_PAR_JOUR) return { erreur: "Trop d’essais aujourd’hui. Reviens demain.", statut: 429 };
  const code = normaliser(v);
  if (valide(code) && (await lireCode(supabase, code)) && !(await lirePris(supabase, code))) return { code };
  await ecrireJson(supabase, compteur, { n: n + 1 });
  return PAS_BON;
}

/** 🎁 Le code sert : ce Mini-moi (ou ce mouvement) est à lui, comme s'il l'avait payé. Il se fabrique quand il l'ouvre. */
export async function utiliserCode(supabase: Supabase, c: Carnet, o: { code: unknown; role: unknown; ip: string }): Promise<Resultat<{ carnet: Carnet }>> {
  if (c.billet?.dort) return { erreur: "Ton Mini-moi doit d’abord se réveiller au comptoir.", statut: 409 };
  const mouvement = mouvementMini(o.role)?.cle;
  if (mouvement ? !mouvementsFermes(c).includes(mouvement) || !Object.keys(c.roles).length : !estRoleMini(o.role) || !rolesFermes(c).includes(o.role)) return { erreur: "Il est déjà à toi.", statut: 409 };
  const bon = await codeBon(supabase, o.code, o.ip);
  if ("erreur" in bon) return bon;
  const le = new Date().toISOString();
  if (!(await prendre(supabase, bon.code, { le, carnet: c.id, prenom: c.prenom, ville: c.ville, quoi: String(o.role) }))) return PAS_BON;
  const carnet: Carnet = { ...c, achats: [...(c.achats ?? []), { commande: `code-${bon.code}`, roles: estRoleMini(o.role) ? [o.role] : [], ...(mouvement ? { mouvement } : {}), centimes: 0, le }] };
  try {
    await ecrireCarnet(supabase, carnet);
  } catch (e) {
    // (rien n'est noté chez lui : le code lui reste)
    await depotDans(supabase, PRIS).effacer(`${bon.code}.json`);
    throw e;
  }
  return { carnet };
}

// ─── chez le propriétaire ───
export async function creerCodes(supabase: Supabase, combien: number, pour: string): Promise<void> {
  const n = Math.min(CODES_PAR_FOIS, Math.max(1, Math.round(combien) || 1));
  const le = new Date().toISOString();
  for (let i = 0; i < n; i++) {
    const code = Array.from({ length: 8 }, () => LETTRES[randomInt(LETTRES.length)]).join("");
    if (!(await ecrireJson(supabase, `${CODES}/${code}.json`, { le, pour: pour.trim().slice(0, 60) }))) throw new Error("code refusé par le stockage");
  }
}
export async function annulerCode(supabase: Supabase, v: unknown): Promise<void> {
  const code = normaliser(v);
  if (valide(code) && (await lireCode(supabase, code))) await prendre(supabase, code, { le: new Date().toISOString(), annule: true });
}
/** Les derniers codes, le plus récent d'abord ; sans ceux qu'il a annulés. */
export async function lesCodes(supabase: Supabase): Promise<CodeVu[]> {
  const lister = async (dossier: string) => {
    const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier, { limit: CODES_VUS, sortBy: { column: "created_at", order: "desc" } });
    if (error) throw new Error(error.message);
    return (data ?? []).map((f) => f.name.replace(/\.json$/, "")).filter(valide);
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
