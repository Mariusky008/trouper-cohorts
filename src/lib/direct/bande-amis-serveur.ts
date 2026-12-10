/**
 * 🪑 TA BANDE DE POTES (Mes bandes, 8 décembre 2026, `docs/univers/mes-bandes.md`) : tes vrais amis, invités par un lien,
 * autour de ta table. Cinq places, toi compris ; les premiers arrivés prennent les places.
 *
 * La bande de potes est une bande comme celle des inconnus (`bande-serveur.ts`) : la même fiche
 * (`bande/bandes/<id>.json`, avec `sorte: "amis"`), les mêmes accords (`bande/accords/<id>/<q>.json`, oui d'office en
 * arrivant) — donc LE MÊME SALON (messages, talkie, mèmes, télé), sans rien y changer. Elle n'est pas rangée avec la bande
 * des inconnus (`bande/miennes/`) : chacun a sa bande de potes à part, `bande/amis/miennes/<q>.json` = { id }. Les deux
 * bandes ne se mélangent jamais (trois bandes distinctes, décidé le 8 décembre 2026).
 *
 * Une seule bande de potes par personne : rejoindre celle d'un ami quitte la mienne si j'y suis seul ; sinon, refusé.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { ecrireJson, lireJson, prenomDe } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { figurineDesSalles } from "./ma-maison-serveur";
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { refusDuGroupe } from "./groupes";
import { cheminAccord, cheminBande, dossierMessagesBande, type FicheAccord } from "./bande-serveur";
import { ID_BANDE_AMIS, MOT_INVITATION_MAX, PHRASES_MES_BANDES as P, PLACES_BANDE, type AssisBande, type BandeAmisVue, type InvitationBandeVue, type QuiAmis } from "./mes-bandes";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

/** Qui est assis : son habitant (pour sa figurine, lue fraîche), son prénom, son arrivée. */
export type FicheBandeAmis = { id: string; sorte: "amis"; membres: string[]; passion: null; le: number; hote: string; qui: Record<string, QuiAmis>; mot?: string; fermee?: true };

export const cheminMaBandeAmis = (q: string) => `bande/amis/miennes/${q}.json`;
const lireFiche = (supabase: Supabase, id: string) => lireJson<FicheBandeAmis>(supabase, cheminBande(id)).catch(() => ({}) as Partial<FicheBandeAmis>);
const estAmis = (f: Partial<FicheBandeAmis>, id: string): f is FicheBandeAmis => f.id === id && f.sorte === "amis" && Array.isArray(f.membres) && !f.fermee;

/** L'identifiant d'une bande de potes : le même format que les autres bandes (`b…`), au hasard (c'est aussi le lien). */
const nouvelId = () => `b${randomBytes(8).toString("hex").slice(0, 13)}`.replace(/[^0-9a-z]/g, "");

async function monId(supabase: Supabase, q: string): Promise<string | null> {
  const m = await lireJson<{ id?: string }>(supabase, cheminMaBandeAmis(q)).catch(() => ({}) as { id?: string });
  const id = s(m.id);
  if (!ID_BANDE_AMIS.test(id)) return null;
  const f = await lireFiche(supabase, id);
  return estAmis(f, id) && f.membres.includes(q) ? id : null;
}

/** Les places, dans l'ordre d'arrivée (l'hôte d'abord), chacune avec sa figurine du moment. */
async function assisDe(supabase: Supabase, f: FicheBandeAmis, q: string | null): Promise<AssisBande[]> {
  const membres = [...f.membres].sort((a, b) => (a === f.hote ? -1 : b === f.hote ? 1 : (f.qui[a]?.le ?? 0) - (f.qui[b]?.le ?? 0))).slice(0, PLACES_BANDE);
  const figs = await Promise.all(membres.map((x) => (f.qui[x]?.h ? figurineDesSalles(supabase, f.qui[x].h).catch(() => null) : null)));
  return membres.map((x, i) => ({
    q: x,
    prenom: x === q ? P.toi : f.qui[x]?.prenom || "Quelqu’un",
    figurine: figs[i]?.src ?? null,
    le: f.qui[x]?.le ?? f.le,
    ...(x === q ? { moi: true as const } : {}),
    ...(x === f.hote ? { hote: true as const } : {}),
  }));
}

async function vue(supabase: Supabase, f: FicheBandeAmis, q: string): Promise<BandeAmisVue> {
  const assis = await assisDe(supabase, f, q);
  const a = await lireJson<FicheAccord>(supabase, cheminAccord(f.id, q)).catch(() => ({}) as Partial<FicheAccord>);
  return { id: f.id, assis, libres: Math.max(0, PLACES_BANDE - assis.length), ouvert: assis.length >= 2, oui: Boolean(a.oui && !a.quitte) };
}

/** 🕵️ (lot FJ4) La fiche de ma bande de potes (ses membres, leur habitant), si j'y suis assis. */
export async function ficheDeMaBandeAmis(supabase: Supabase, q: string): Promise<FicheBandeAmis | null> {
  const id = await monId(supabase, q);
  if (!id) return null;
  const f = await lireFiche(supabase, id);
  return estAmis(f, id) ? f : null;
}

/** 🪑 Ma bande de potes (rien tant que je ne l'ai pas créée ou rejointe). */
export async function maBandeAmis(supabase: Supabase, habitant: Habitant): Promise<BandeAmisVue | null> {
  const q = qui8(habitant.id);
  const id = await monId(supabase, q);
  if (!id) return null;
  const f = await lireFiche(supabase, id);
  return estAmis(f, id) ? vue(supabase, f, q) : null;
}

async function asseoir(supabase: Supabase, f: FicheBandeAmis, habitant: Habitant, maintenant: number): Promise<boolean> {
  const q = qui8(habitant.id);
  const prenom = (await prenomDe(supabase, habitant).catch(() => "")) || "Quelqu’un";
  const fiche: FicheBandeAmis = { ...f, membres: [...new Set([...f.membres, q])], qui: { ...f.qui, [q]: { h: habitant.id, prenom, le: maintenant } } };
  if (!(await ecrireJson(supabase, cheminBande(f.id), fiche))) return false;
  const accord: FicheAccord = { q, oui: true, ouiLe: maintenant, le: maintenant };
  await Promise.all([ecrireJson(supabase, cheminAccord(f.id, q), accord), ecrireJson(supabase, cheminMaBandeAmis(q), { id: f.id, le: maintenant })]);
  return true;
}

/**
 * ＋ Ma table (créée au premier « Inviter ») : moi seul, assis, et le mot que je joins à l'invitation. Redemandée, elle
 * rend la même ; le mot change seulement.
 */
export async function creerBandeAmis(supabase: Supabase, habitant: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<{ bande?: BandeAmisVue; error?: string; statut?: number }> {
  const q = qui8(habitant.id);
  const mot = s(p.mot).replace(/\s+/g, " ");
  if (mot) {
    const refus = refusDuGroupe(mot, MOT_INVITATION_MAX);
    if (refus) return { error: refus, statut: 422 };
  }
  const deja = await monId(supabase, q);
  if (deja) {
    const f = await lireFiche(supabase, deja);
    if (!estAmis(f, deja)) return { error: P.partie, statut: 404 };
    const g: FicheBandeAmis = { ...f, ...(mot ? { mot } : {}) };
    if (mot && mot !== f.mot) await ecrireJson(supabase, cheminBande(deja), g);
    return { bande: await vue(supabase, g, q) };
  }
  const id = nouvelId();
  const f: FicheBandeAmis = { id, sorte: "amis", membres: [], passion: null, le: maintenant, hote: q, qui: {}, ...(mot ? { mot } : {}) };
  if (!(await asseoir(supabase, f, habitant, maintenant))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  const g = await lireFiche(supabase, id);
  return estAmis(g, id) ? { bande: await vue(supabase, g, q) } : { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
}

/** 🎟️ L'invitation, vue par l'ami invité (sans compte) : l'hôte, ceux qui sont à table, les places qui restent. */
export async function invitationBandeAmis(supabase: Supabase, id: string): Promise<InvitationBandeVue | null> {
  if (!ID_BANDE_AMIS.test(id)) return null;
  const f = await lireFiche(supabase, id);
  if (!estAmis(f, id)) return null;
  const assis = await assisDe(supabase, f, null);
  const hote = assis.find((x) => x.hote) ?? assis[0];
  if (!hote) return null;
  return {
    id,
    hote: { prenom: hote.prenom, figurine: hote.figurine },
    assis: assis.map((x) => ({ prenom: x.prenom, figurine: x.figurine, ...(x.hote ? { hote: true as const } : {}) })),
    libres: Math.max(0, PLACES_BANDE - assis.length),
    mot: f.mot ?? null,
  };
}

/**
 * 🪑 « Prendre ma place » : je m'assois, s'il reste une place. Ma propre table, si j'y suis seul, est rangée ; si
 * d'autres y sont, je garde la mienne (une seule bande de potes par personne). Ceux qui sont déjà à table l'apprennent.
 */
export async function rejoindreBandeAmis(supabase: Supabase, habitant: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<{ bande?: BandeAmisVue; hote?: string; error?: string; statut?: number }> {
  const q = qui8(habitant.id);
  const id = s(p.bande);
  if (!ID_BANDE_AMIS.test(id)) return { error: "Quelle bande ?", statut: 400 };
  const f = await lireFiche(supabase, id);
  if (!estAmis(f, id)) return { error: P.partie, statut: 404 };
  const hote = f.qui[f.hote]?.prenom || "ton ami";
  if (f.membres.includes(q)) return { bande: await vue(supabase, f, q), hote };
  if (f.membres.length >= PLACES_BANDE) return { error: P.pleine, statut: 409 };
  const mienne = await monId(supabase, q);
  if (mienne) {
    const m = await lireFiche(supabase, mienne);
    if (estAmis(m, mienne) && m.membres.length > 1) return { error: "Tu as déjà ta bande de potes. Quitte-la d’abord pour rejoindre celle-ci.", statut: 409 };
    if (estAmis(m, mienne)) await ecrireJson(supabase, cheminBande(mienne), { ...m, fermee: true });
  }
  if (!(await asseoir(supabase, f, habitant, maintenant))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  const g = await lireFiche(supabase, id);
  if (!estAmis(g, id)) return { error: P.partie, statut: 404 };
  const prenom = g.qui[q]?.prenom || "Quelqu’un";
  // (« 🎬 Léa rejoint la bande » dans l'historique du salon, et une notification à ceux qui sont déjà à table)
  await ecrireJson(supabase, `${dossierMessagesBande(id)}/${maintenant}-${q}-${randomBytes(3).toString("hex")}.json`, { q, sorte: "arrivee", le: maintenant }).catch(() => false);
  await Promise.all(
    g.membres
      .filter((x) => x !== q && g.qui[x]?.h)
      .map((x) => prevenirUnHabitantAppli(supabase, g.qui[x].h, { titre: P.arrive([prenom]), corps: "Ta bande de potes se remplit.", url: "/collection#groupes", tag: `bande-amis-${id}` }).catch(() => "rien")),
  );
  return { bande: await vue(supabase, g, q), hote };
}

/** Quitter ma bande de potes : ma place se libère. L'hôte qui part seul range la table. */
export async function quitterBandeAmis(supabase: Supabase, habitant: Habitant, maintenant = Date.now()): Promise<{ bande?: null; error?: string; statut?: number }> {
  const q = qui8(habitant.id);
  const id = await monId(supabase, q);
  if (!id) return { bande: null };
  const f = await lireFiche(supabase, id);
  if (!estAmis(f, id)) return { bande: null };
  const membres = f.membres.filter((x) => x !== q);
  const qui = { ...f.qui };
  delete qui[q];
  // (l'hôte part : le plus ancien à table devient l'hôte ; personne : la table est rangée)
  const hote = f.hote === q ? ([...membres].sort((a, b) => (qui[a]?.le ?? 0) - (qui[b]?.le ?? 0))[0] ?? q) : f.hote;
  const fiche: FicheBandeAmis = { ...f, membres, qui, hote, ...(membres.length ? {} : { fermee: true as const }) };
  await Promise.all([
    ecrireJson(supabase, cheminBande(id), fiche),
    ecrireJson(supabase, cheminAccord(id, q), { q, oui: false, quitte: true, le: maintenant } satisfies FicheAccord),
    ecrireJson(supabase, cheminMaBandeAmis(q), { le: maintenant }),
  ]);
  return { bande: null };
}
