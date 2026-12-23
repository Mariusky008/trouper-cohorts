/**
 * 🎬 LE PETIT CLIKME — LE FIGURANT (lot MC6, `docs/univers/mini-clikme.md` § 3.6). Un pro cherche, parmi ses clients ou dans
 * toute sa ville, un Mini-moi dont la personne a dit « oui, les commerçants peuvent me demander ». Il montre la scène et la
 * phrase exacte ; elle répond Oui ou Non, à chaque fois. Sans réponse, c'est non.
 *
 * Un oui le fait entrer dans l'épisode spectacle de la semaine comme un client guest (`serie-pro-invites.ts`) : son Mini-moi
 * est copié dans l'invitation, sa phrase est dite telle quelle, et il peut se retirer. Rien ne se fabrique.
 *
 * Rangé dans le seau privé : `mini/_figurants/v-<ville>/<carnet>.json` et `mini/_figurants/c-<commerce>/<carnet>.json` (où le
 * trouver) ; les demandes reçues sont dans son carnet, leur état dans la semaine du pro.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { MOT_FIGURANT_MAX, estRoleMini, type Carnet, type DemandeFigurant, type FigurantTrouve } from "./mini-clikme";
import { dossier, ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { motInterdit } from "./mots-interdits";
import type { Serie } from "./serie-pro";
import { EPISODE_DES_INVITES, GUESTS_PAR_SEMAINE, persoGuest, type Invite } from "./serie-pro-invites";
import { dossierInvite, retirerGuest } from "./serie-pro-invites-serveur";
import { court, type Semaine } from "./serie-pro-semaine";
import { ecrireLaSemaine, lireLaSemaine } from "./serie-pro-semaine-serveur";
import { lireSerie, nouvelId } from "./serie-pro-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
const FIGURANTS = "mini/_figurants";
/** Un pro ne demande pas à toute la ville. */
const DEMANDES_PAR_SEMAINE = 5;
const DEMANDES_GARDEES = 20;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
/** « Saint-Paul-lès-Dax », « SAINT PAUL LES DAX 40990 » : la même ville. */
export const cleDeVille = (ville: string) =>
  ville
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// ─── où le trouver ───────────────────────────────────────────────────────────────────────────────────────────────────────

const sesRangees = (c: Carnet) => [...(cleDeVille(c.ville) ? [`v-${cleDeVille(c.ville)}`] : []), ...new Set(c.commerces.map((x) => `c-${x.site}`))];
/** 📇 Son réglage a changé, ou il est passé chez un nouveau pro : on le trouve, ou on ne le trouve plus. */
export async function rangerFigurant(supabase: Supabase, c: Carnet, oui = c.figurant?.oui === true): Promise<void> {
  await Promise.all(sesRangees(c).map((r) => (oui ? depotDans(supabase, `${FIGURANTS}/${r}`).ecrire(`${c.id}.json`, Buffer.from("{}"), "application/json") : depotDans(supabase, `${FIGURANTS}/${r}`).effacer(`${c.id}.json`)))).catch(() => undefined);
}
/** 🔎 Mes clients, ou toute ma ville : seulement ceux qui ont dit oui. */
export async function chercherFigurants(supabase: Supabase, siteId: string, ou: unknown): Promise<{ ville: string; figurants: FigurantTrouve[] }> {
  const { data: site } = await supabase.from("human_vitrine_sites").select("city").eq("id", siteId).maybeSingle();
  const ville = s((site as { city?: string } | null)?.city).replace(/\s*\d+\s*/g, " ").trim();
  const rangee = ou === "ville" ? (cleDeVille(ville) ? `v-${cleDeVille(ville)}` : "") : `c-${siteId}`;
  if (!rangee) return { ville, figurants: [] };
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(`${FIGURANTS}/${rangee}`, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name).replace(/\.json$/, ""));
  const lus = await Promise.all(
    ids.map(async (id): Promise<FigurantTrouve | null> => {
      const c = await lireCarnet(supabase, id);
      if (!c?.figurant?.oui || c.billet?.dort || !c.roles[c.role]) return null;
      return { id, prenom: c.prenom, role: c.role, image: await signer(supabase, `${dossier(id)}/roles/${c.role}/mini.webp`, 86_400).catch(() => ""), client: c.commerces.some((x) => x.site === siteId) };
    }),
  );
  return { ville, figurants: lus.filter((x) => x !== null) };
}

// ─── demander ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const actifs = (sem: Semaine) => (sem.invites ?? []).filter((i) => i.sorte === "client" && i.etat !== "refuse" && i.etat !== "retire");
const sorti = (sem: Semaine) => sem.episodes.find((e) => e.n === EPISODE_DES_INVITES)?.etat === "valide";
/** ✉️ Le pro demande : la scène de la semaine, et la phrase exacte. */
export async function demanderFigurant(supabase: Supabase, siteId: string, serie: Serie, sem: Semaine, o: { figurant: unknown; phrase: unknown }): Promise<Resultat<{ semaine: Semaine }>> {
  const phrase = court(o.phrase, MOT_FIGURANT_MAX);
  if (!phrase) return { erreur: "Écris ce qu’il dira.", statut: 400 };
  if (motInterdit(phrase)) return { erreur: "Pas ce mot-là : c’est lui qui le dira.", statut: 400 };
  if (sorti(sem)) return { erreur: "L’épisode spectacle de la semaine est déjà validé.", statut: 409 };
  if (actifs(sem).length >= GUESTS_PAR_SEMAINE) return { erreur: "Un client dans l’épisode par semaine : il est déjà choisi.", statut: 409 };
  if ((sem.invites ?? []).filter((i) => i.figurant).length >= DEMANDES_PAR_SEMAINE) return { erreur: "Cinq demandes par semaine, c’est le maximum.", statut: 429 };
  const c = await lireCarnet(supabase, s(o.figurant));
  if (!c?.figurant?.oui || c.billet?.dort || !c.roles[c.role]) return { erreur: "Il ne veut plus qu’on lui demande.", statut: 409 };
  if ((sem.invites ?? []).some((i) => i.figurant?.carnet === c.id)) return { erreur: `${c.prenom} a déjà répondu cette semaine.`, statut: 409 };
  const le = new Date().toISOString();
  const id = nouvelId();
  // (« guest » : le même chemin que le client invité par un lien ; ici pas de lien, la demande est dans ses messages)
  const invite: Invite = { id, sorte: "client", nom: c.prenom, role: "Le figurant", jeton: "", etat: "invite", cree: le, persos: [persoGuest({ id: nouvelId(), prenom: c.prenom, role: "Le figurant" })], essais: 0, figurant: { carnet: c.id, role: c.role, phrase } };
  const semaine: Semaine = { ...sem, invites: [...(sem.invites ?? []), invite] };
  await ecrireLaSemaine(supabase, siteId, semaine);
  await ecrireCarnet(supabase, { ...c, demandes: [...(c.demandes ?? []), { id, site: siteId, semaine: sem.id, le }].slice(-DEMANDES_GARDEES) });
  return { semaine };
}

// ─── répondre ────────────────────────────────────────────────────────────────────────────────────────────────────────────

async function laDemande(supabase: Supabase, c: Carnet, id: unknown): Promise<{ siteId: string; sem: Semaine; invite: Invite; serie: Serie } | null> {
  const d = c.demandes?.find((x) => x.id === id);
  if (!d) return null;
  const [sem, serie] = await Promise.all([lireLaSemaine(supabase, d.site, d.semaine), lireSerie(supabase, d.site)]);
  const invite = sem?.invites?.find((i) => i.id === d.id && i.figurant?.carnet === c.id);
  return sem && serie && invite ? { siteId: d.site, sem, invite, serie } : null;
}
/** 📬 Ce qu'on lui demande (celles qui attendent d'abord ; une demande d'une semaine finie, sans réponse : c'était non). */
export async function demandesPubliques(supabase: Supabase, c: Carnet): Promise<DemandeFigurant[]> {
  const lues = await Promise.all(
    (c.demandes ?? []).slice(-8).map(async (d): Promise<DemandeFigurant | null> => {
      const g = await laDemande(supabase, c, d.id);
      if (!g?.invite.figurant) return null;
      const { sem, invite, serie } = g;
      const fini = sorti(sem);
      const etat = invite.etat === "pret" ? "oui" : invite.etat !== "invite" ? "non" : fini || Date.now() - Date.parse(`${sem.id}T00:00:00Z`) > 7 * 86_400_000 ? "non" : "attente";
      const f = invite.figurant!;
      const role = c.roles[f.role] ? f.role : c.role;
      const [photo, image] = await Promise.all([signer(supabase, `serie-pro/${g.siteId}/semaines/${sem.id}/photo.jpg`, 86_400).catch(() => ""), signer(supabase, `${dossier(c.id)}/roles/${role}/mini.webp`, 86_400).catch(() => "")]);
      const lien = etat === "oui" && fini ? (sem.episodes.find((e) => e.n === EPISODE_DES_INVITES)?.lien ?? "") : "";
      return { id: d.id, commerce: serie.commerce.nom, phrase: f.phrase, etat, le: d.le, photo, image, episode: lien ? `/serie-pro/episode/${lien}` : "" };
    }),
  );
  return lues.filter((x) => x !== null).filter((x) => x.etat !== "non").sort((a, b) => Number(b.etat === "attente") - Number(a.etat === "attente") || b.le.localeCompare(a.le));
}
/** 👍👎 Oui : son Mini-moi entre dans l'épisode. Non (même après un oui) : il n'y est pas, ou plus. */
export async function repondreFigurant(supabase: Supabase, c: Carnet, id: unknown, oui: boolean): Promise<Resultat<{ ok: true }>> {
  const g = await laDemande(supabase, c, id);
  if (!g || g.invite.etat === "refuse" || g.invite.etat === "retire") return { erreur: "Cette demande n’est plus là.", statut: 410 };
  const { siteId, sem, invite } = g;
  if (!oui) {
    await retirerGuest(supabase, { siteId, sem, invite }, invite.etat === "invite");
    return { ok: true };
  }
  if (invite.etat === "pret") return { ok: true };
  if (sorti(sem)) return { erreur: "Trop tard : l’épisode est déjà sorti.", statut: 409 };
  const f = invite.figurant!;
  const role = estRoleMini(f.role) && c.roles[f.role] ? f.role : c.role;
  const sien = depotDans(supabase, `${dossier(c.id)}/roles/${role}`);
  const [base, mini] = await Promise.all([sien.lire("base.png").catch(() => null), sien.lire("mini.webp").catch(() => null)]);
  if (!base || !mini) return { erreur: "Ton Mini-moi est introuvable.", statut: 404 };
  const d = depotDans(supabase, dossierInvite(siteId, sem.id, invite.id));
  if (!(await d.ecrire("base.png", base, "image/png")) || !(await d.ecrire("assis.webp", mini, "image/webp"))) throw new Error("figurant refusé par le stockage");
  // (relue : le pro a pu travailler sur sa semaine entre-temps)
  const fraiche = (await lireLaSemaine(supabase, siteId, sem.id)) ?? sem;
  await ecrireLaSemaine(supabase, siteId, { ...fraiche, invites: (fraiche.invites ?? []).map((i) => (i.id === invite.id ? { ...i, etat: "pret" as const, accord: new Date().toISOString() } : i)) });
  return { ok: true };
}
/** 🗑️ « Tout effacer » : on ne le trouve plus, et il quitte les épisodes où il jouait. */
export async function oublierFigurant(supabase: Supabase, c: Carnet): Promise<void> {
  await rangerFigurant(supabase, c, false);
  for (const d of c.demandes ?? []) await repondreFigurant(supabase, c, d.id, false);
}
