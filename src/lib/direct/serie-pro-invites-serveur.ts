/**
 * 🎬 CLIKME PRO — LES INVITÉS DE L'ÉPISODE SPECTACLE, côté serveur (voir `serie-pro-invites.ts`).
 *
 * Où c'est gardé :
 *   · les invités, dans la semaine de celui qui invite (`Semaine.invites`) ;
 *   · le Mini-moi d'un client guest : `serie-pro/<site>/semaines/<lundi>/invites/<invite>/` (`base.png`, `assis.webp`) ;
 *   · le lien d'un client guest : `serie-pro/_guests/<jeton>.json` (→ le commerce, la semaine, l'invité) ;
 *   · une demande de cross-over reçue, dans la série du voisin (`Serie.demandes`) ; ses Mini-moi restent chez lui.
 */
import { miniMoiDepuisSelfie, tenueClient } from "./serie-pro-mini-moi-serveur";
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, signer } from "./ma-figurine-serveur";
import { imageDeBase } from "./rushes-serveur";
import { cleGoogle } from "./pieces-vivantes-serveur";
import { COUTS, consigneDepuisSelfie, peutJouer, texteCourt, type Demande, type Serie } from "./serie-pro";
import { compter, ecrireSerie, lireSerie, nouvelId, personnagePublic, rangerImage, type PersonnagePublic } from "./serie-pro-serveur";
import { ecrireLaSemaine, lienEpisode, lireLaSemaine } from "./serie-pro-semaine-serveur";
import { REPLIQUE_MAX, court, texteAffiche, type Semaine } from "./serie-pro-semaine";
import { EPISODE_DES_INVITES, ESSAIS_GUEST, GUESTS_PAR_SEMAINE, VOISINS_PAR_SEMAINE, persoGuest, signatureVoisin, type Invite, type InvitePerso } from "./serie-pro-invites";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const GUESTS = "serie-pro/_guests";
export const JETON_GUEST = /^[A-Za-z0-9_-]{24,64}$/;
export const dossierInvite = (siteId: string, semaine: string, id: string) => `serie-pro/${siteId}/semaines/${semaine}/invites/${id}`;
const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const actifs = (sem: Semaine, sorte: Invite["sorte"]) => (sem.invites ?? []).filter((i) => i.sorte === sorte && i.etat !== "refuse" && i.etat !== "retire");
const changerInvite = (sem: Semaine, id: string, f: (i: Invite) => Invite): Semaine => ({ ...sem, invites: (sem.invites ?? []).map((i) => (i.id === id ? f(i) : i)) });
/** Ses répliques s'en vont de l'épisode spectacle (il a refusé, ou s'est retiré). */
const sansSesRepliques = (sem: Semaine, i: Invite): Semaine => {
  const ids = i.persos.map((p) => p.id);
  return { ...sem, episodes: sem.episodes.map((e) => (e.n === EPISODE_DES_INVITES && e.etat !== "valide" ? { ...e, repliques: e.repliques.filter((r) => !ids.includes(r.qui)) } : e)) };
};
const episodeFige = (sem: Semaine) => sem.episodes.find((e) => e.n === EPISODE_DES_INVITES)?.etat === "valide";

// ─── ⭐ le client guest ──────────────────────────────────────────────────────────────────────────────────────────────────

export const lienGuest = (jeton: string) => `/serie-pro/guest/${jeton}`;

/** Inviter un client guest (son prénom, son rôle) : son lien, à lui envoyer. */
export async function inviterClient(supabase: Supabase, siteId: string, sem: Semaine, o: { prenom: unknown; role: unknown }): Promise<{ semaine: Semaine; jeton: string } | { erreur: string }> {
  const prenom = texteCourt(o.prenom, 30);
  const role = texteCourt(o.role, 40);
  if (!prenom || !role) return { erreur: "Son prénom et son rôle dans l’épisode." };
  if (episodeFige(sem)) return { erreur: "L’épisode spectacle de la semaine est déjà validé." };
  if (actifs(sem, "client").length >= GUESTS_PAR_SEMAINE) return { erreur: "Un client guest par semaine : il est déjà invité." };
  const jeton = randomBytes(24).toString("base64url");
  const id = nouvelId();
  const invite: Invite = { id, sorte: "client", nom: prenom, role, jeton, etat: "invite", cree: new Date().toISOString(), persos: [persoGuest({ id: nouvelId(), prenom, role })], essais: 0 };
  await depotDans(supabase, GUESTS).ecrire(`${jeton}.json`, Buffer.from(JSON.stringify({ site: siteId, semaine: sem.id, invite: id, le: invite.cree })), "application/json");
  const semaine: Semaine = { ...sem, invites: [...(sem.invites ?? []), invite] };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine, jeton };
}

/** Le commerce, la semaine et l'invité d'un lien de client guest (rien si le lien est faux ou annulé). */
export async function lireGuest(supabase: Supabase, jeton: string): Promise<{ siteId: string; serie: Serie; sem: Semaine; invite: Invite } | null> {
  if (!JETON_GUEST.test(jeton)) return null;
  const o = json(await depotDans(supabase, GUESTS).lire(`${jeton}.json`).catch(() => null));
  const siteId = s(o.site);
  if (!/^[0-9a-f-]{36}$/i.test(siteId) || !/^\d{4}-\d{2}-\d{2}$/.test(s(o.semaine))) return null;
  const [serie, sem] = await Promise.all([lireSerie(supabase, siteId), lireLaSemaine(supabase, siteId, s(o.semaine))]);
  const invite = sem?.invites?.find((i) => i.id === s(o.invite) && i.jeton === jeton && i.sorte === "client");
  return serie && sem && invite ? { siteId, serie, sem, invite } : null;
}

/** 📸 Le selfie du client guest → son Mini-moi (une image, ≈ 0,067 $, comptée dans la série du commerce). */
export async function selfieGuest(supabase: Supabase, g: { siteId: string; serie: Serie; sem: Semaine; invite: Invite }, selfie: Buffer): Promise<{ semaine: Semaine } | { erreur: string; statut: number }> {
  const { siteId, sem, invite } = g;
  if (invite.etat === "refuse" || invite.etat === "retire") return { erreur: "Cette invitation est close.", statut: 400 };
  if (episodeFige(sem)) return { erreur: "L’épisode est déjà sorti.", statut: 400 };
  if ((invite.essais ?? 0) >= ESSAIS_GUEST) return { erreur: "Trois essais, c’est le maximum.", statut: 429 };
  if (!cleGoogle()) return { erreur: "Le moteur d’image n’est pas branché ici.", statut: 503 };
  // (l'essai compte dès qu'il part, dans l'usage du commerce)
  const serie = compter(g.serie, COUTS.image);
  await ecrireSerie(supabase, siteId, serie);
  let semaine = changerInvite(sem, invite.id, (i) => ({ ...i, essais: (i.essais ?? 0) + 1, accord: new Date().toISOString() }));
  await ecrireLaSemaine(supabase, siteId, semaine);
  const im = await miniMoiDepuisSelfie(selfie, tenueClient(), consigneDepuisSelfie({ metierCommerce: serie.commerce.metier, metier: "client du commerce" }));
  if ("erreur" in im) return { erreur: im.erreur, statut: 502 };
  await rangerImage(depotDans(supabase, dossierInvite(siteId, sem.id, invite.id)), im);
  semaine = changerInvite(semaine, invite.id, (i) => ({ ...i, etat: "pret" }));
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine };
}

/** Il dit non, ou se retire : son Mini-moi s'efface, ses répliques quittent l'épisode (s'il n'est pas déjà sorti). */
export async function retirerGuest(supabase: Supabase, g: { siteId: string; sem: Semaine; invite: Invite }, refus: boolean): Promise<Semaine> {
  const d = depotDans(supabase, dossierInvite(g.siteId, g.sem.id, g.invite.id));
  await Promise.all(["base.png", "assis.webp"].map((n) => d.effacer(n).catch(() => undefined)));
  let semaine = sansSesRepliques(changerInvite(g.sem, g.invite.id, (i) => ({ ...i, etat: refus ? "refuse" : "retire" })), g.invite);
  // (l'épisode déjà sorti : son lien public ne marche plus)
  if (episodeFige(g.sem) && g.invite.persos.some((p) => g.sem.episodes.find((e) => e.n === EPISODE_DES_INVITES)?.repliques.some((r) => r.qui === p.id))) {
    semaine = { ...semaine, episodes: semaine.episodes.map((e) => (e.n === EPISODE_DES_INVITES ? { ...e, lien: null } : e)) };
  }
  await ecrireLaSemaine(supabase, g.siteId, semaine);
  return semaine;
}

export type GuestPublic = { commerce: string; metier: string; prenom: string; role: string; etat: Invite["etat"]; image?: string; patron?: string; essaisRestants: number; sorti: boolean };
export async function guestPublic(supabase: Supabase, g: { siteId: string; serie: Serie; sem: Semaine; invite: Invite }): Promise<GuestPublic> {
  const { serie, sem, invite } = g;
  const patron = serie.personnages.find((p) => p.role === "patron");
  const [image, pp] = await Promise.all([
    invite.etat === "pret" ? signer(supabase, `${dossierInvite(g.siteId, sem.id, invite.id)}/assis.webp`, 86_400).catch(() => "") : Promise.resolve(""),
    patron ? personnagePublic(supabase, g.siteId, patron).catch(() => null) : Promise.resolve(null),
  ]);
  return { commerce: serie.commerce.nom, metier: serie.commerce.metier, prenom: invite.nom, role: invite.role, etat: invite.etat, ...(image ? { image } : {}), ...(pp?.image ? { patron: pp.image } : {}), essaisRestants: Math.max(0, ESSAIS_GUEST - (invite.essais ?? 0)), sorti: episodeFige(sem) };
}

// ─── 🏘️ le voisin ────────────────────────────────────────────────────────────────────────────────────────────────────────

export type Voisin = { slug: string; nom: string; metier: string; image?: string; troupe: number };

/** Les commerces de sa ville qui ont une série lancée (leur patron et leur Démon prêts à jouer). */
export async function voisinsDeLaVille(supabase: Supabase, siteId: string): Promise<Voisin[]> {
  const { data: moi } = await supabase.from("human_vitrine_sites").select("city").eq("id", siteId).maybeSingle();
  const ville = s((moi as Record<string, unknown> | null)?.city);
  if (!ville) return [];
  const { data } = await supabase.from("human_vitrine_sites").select("id, slug, city").eq("channel", "letter").ilike("city", ville.replace(/[%_]/g, "")).limit(60);
  const lignes = ((data ?? []) as Record<string, unknown>[]).filter((r) => s(r.id) !== siteId);
  const out = await Promise.all(
    lignes.map(async (r): Promise<Voisin | null> => {
      const serie = await lireSerie(supabase, s(r.id)).catch(() => null);
      if (!serie?.lancee) return null;
      const troupe = troupeVoisine(serie);
      if (!troupe.length) return null;
      const patron = serie.personnages.find((p) => p.role === "patron");
      const pp = patron ? await personnagePublic(supabase, s(r.id), patron).catch(() => null) : null;
      return { slug: s(r.slug), nom: serie.commerce.nom, metier: serie.commerce.metier, ...(pp?.image ? { image: pp.image } : {}), troupe: serie.personnages.filter(peutJouer).length };
    }),
  );
  return out.filter((x): x is Voisin => Boolean(x)).slice(0, 20);
}
/** Ce qu'un voisin prête : son patron et son Démon (prêts à jouer). */
const troupeVoisine = (serie: Serie) => serie.personnages.filter((p) => (p.role === "patron" || p.role === "demon") && peutJouer(p));

/** Inviter un voisin (son adresse, le sujet de quartier) : la demande part dans SA série. */
export async function inviterVoisin(supabase: Supabase, siteId: string, serie: Serie, sem: Semaine, o: { slug: unknown; sujet: unknown }): Promise<{ semaine: Semaine } | { erreur: string }> {
  const sujet = texteCourt(o.sujet, 50);
  const slug = s(o.slug);
  if (!sujet || !/^[a-z0-9-]{2,120}$/i.test(slug)) return { erreur: "Quel voisin, et quel sujet ?" };
  if (episodeFige(sem)) return { erreur: "L’épisode spectacle de la semaine est déjà validé." };
  if (actifs(sem, "voisin").length >= VOISINS_PAR_SEMAINE) return { erreur: "Un voisin par semaine : il est déjà invité." };
  const [{ data: lui }, { data: moi }] = await Promise.all([
    supabase.from("human_vitrine_sites").select("id, slug").eq("slug", slug).eq("channel", "letter").maybeSingle(),
    supabase.from("human_vitrine_sites").select("slug").eq("id", siteId).maybeSingle(),
  ]);
  const voisinId = s((lui as Record<string, unknown> | null)?.id);
  if (!voisinId || voisinId === siteId) return { erreur: "Ce commerce est introuvable." };
  const sienne = await lireSerie(supabase, voisinId);
  if (!sienne?.lancee || !troupeVoisine(sienne).length) return { erreur: "Ce commerce n’a pas encore sa troupe." };
  const id = nouvelId();
  const maintenant = new Date().toISOString();
  const invite: Invite = { id, sorte: "voisin", nom: sienne.commerce.nom, role: sujet, jeton: randomBytes(18).toString("base64url"), etat: "invite", cree: maintenant, persos: [], site: { id: voisinId, slug, metier: sienne.commerce.metier } };
  const demande: Demande = { id, de: { siteId, slug: s((moi as Record<string, unknown> | null)?.slug), nom: serie.commerce.nom, metier: serie.commerce.metier }, sujet, semaine: sem.id, etat: "attente", cree: maintenant };
  await ecrireSerie(supabase, voisinId, { ...sienne, demandes: [...(sienne.demandes ?? []).slice(-19), demande] });
  const semaine: Semaine = { ...sem, invites: [...(sem.invites ?? []), invite] };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine };
}

/** Annuler une invitation (avant que l'épisode sorte) : le client ou le voisin ne joue plus. */
export async function annulerInvite(supabase: Supabase, siteId: string, sem: Semaine, id: string): Promise<{ semaine: Semaine } | { erreur: string }> {
  const i = sem.invites?.find((x) => x.id === id);
  if (!i) return { erreur: "Quel invité ?" };
  if (episodeFige(sem)) return { erreur: "L’épisode est déjà sorti." };
  if (i.sorte === "client") {
    if (i.jeton)
      await depotDans(supabase, GUESTS)
        .effacer(`${i.jeton}.json`)
        .catch(() => undefined);
    const semaine = await retirerGuest(supabase, { siteId, sem, invite: i }, false);
    return { semaine };
  }
  if (i.site) {
    const sienne = await lireSerie(supabase, i.site.id);
    if (sienne) await ecrireSerie(supabase, i.site.id, { ...sienne, demandes: (sienne.demandes ?? []).map((d) => (d.id === id ? { ...d, etat: "retire" as const } : d)) });
  }
  const semaine = sansSesRepliques(changerInvite(sem, id, (x) => ({ ...x, etat: "retire" })), i);
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine };
}

/** La demande reçue, et la semaine de celui qui invite (rien si elle n'existe plus). */
async function laDemande(supabase: Supabase, serie: Serie, id: string): Promise<{ d: Demande; sem: Semaine; invite: Invite } | null> {
  const d = serie.demandes?.find((x) => x.id === id);
  if (!d) return null;
  const sem = await lireLaSemaine(supabase, d.de.siteId, d.semaine);
  const invite = sem?.invites?.find((i) => i.id === id && i.sorte === "voisin");
  return sem && invite ? { d, sem, invite } : null;
}

/** 🏘️ Le voisin répond : oui (son patron et son Démon entrent dans l'épisode), ou non. */
export async function repondreVoisin(supabase: Supabase, voisinId: string, serie: Serie, id: string, oui: boolean): Promise<{ serie: Serie } | { erreur: string }> {
  const l = await laDemande(supabase, serie, id);
  if (!l || l.d.etat === "retire" || l.invite.etat === "retire") return { erreur: "Cette demande n’existe plus." };
  if (episodeFige(l.sem)) return { erreur: "L’épisode est déjà sorti." };
  const persos: InvitePerso[] = oui
    ? troupeVoisine(serie).map((p) => ({ id: nouvelId(), nom: p.nom, role: p.role, metier: p.metier, voix: p.voix, caracteres: p.caracteres, jauges: p.jauges, source: p.id }))
    : [];
  if (oui && !persos.length) return { erreur: "Ta troupe n’est pas encore prête." };
  let sem = changerInvite(l.sem, id, (i) => ({ ...i, etat: oui ? "accepte" : "refuse", persos: oui ? persos : i.persos, relu: null }));
  if (!oui) sem = sansSesRepliques(sem, l.invite);
  await ecrireLaSemaine(supabase, l.d.de.siteId, sem);
  const suite: Serie = { ...serie, demandes: (serie.demandes ?? []).map((d) => (d.id === id ? { ...d, etat: oui ? "accepte" : "refuse" } : d)) };
  await ecrireSerie(supabase, voisinId, suite);
  return { serie: suite };
}

/** Ses répliques dans l'épisode de l'autre (à relire), et où ça en est. */
export type DemandePublique = Demande & { repliques: { i: number; qui: string; nom: string; texte: string; sien: boolean }[]; relu: boolean; ecrit: boolean; sorti: boolean };
export async function demandesPubliques(supabase: Supabase, serie: Serie): Promise<DemandePublique[]> {
  const out = await Promise.all(
    (serie.demandes ?? [])
      .filter((d) => d.etat !== "retire" && d.etat !== "refuse")
      .slice(-5)
      .map(async (d): Promise<DemandePublique | null> => {
        const l = await laDemande(supabase, serie, d.id);
        if (!l) return null;
        const autre = await lireSerie(supabase, d.de.siteId).catch(() => null);
        const e = l.sem.episodes.find((x) => x.n === EPISODE_DES_INVITES);
        const ids = l.invite.persos.map((p) => p.id);
        const tous = (l.sem.invites ?? []).flatMap((x) => x.persos);
        const nom = (qui: string) => tous.find((p) => p.id === qui)?.nom || autre?.personnages.find((p) => p.id === qui)?.nom || d.de.nom;
        // (ses répliques telles qu'écrites, à changer ; celles des autres comme à l'écran, le gros mot masqué)
        const repliques = (e?.repliques ?? []).map((r, i) => ({ i, qui: r.qui, nom: nom(r.qui), texte: ids.includes(r.qui) ? r.texte : texteAffiche(r.texte, autre?.ton ?? "familial"), sien: ids.includes(r.qui) }));
        const sig = e ? signatureVoisin(e.repliques, ids) : "";
        return { ...d, repliques, ecrit: Boolean(sig), relu: Boolean(sig) && l.invite.relu === sig, sorti: e?.etat === "valide" };
      }),
  );
  return out.filter((x): x is DemandePublique => Boolean(x));
}

/** ✓ Le voisin relit (et peut changer) les répliques de SA troupe : l'épisode peut se tourner. */
export async function relireVoisin(supabase: Supabase, serie: Serie, id: string, lignes: unknown): Promise<{ ok: true } | { erreur: string }> {
  const l = await laDemande(supabase, serie, id);
  if (!l || l.invite.etat !== "accepte") return { erreur: "Cette demande n’attend pas ta relecture." };
  if (episodeFige(l.sem)) return { erreur: "L’épisode est déjà sorti." };
  const ids = l.invite.persos.map((p) => p.id);
  const changes = new Map<number, string>();
  for (const x of Array.isArray(lignes) ? lignes : []) {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const t = court(o.texte, REPLIQUE_MAX);
    if (Number.isInteger(o.i) && t) changes.set(Number(o.i), t);
  }
  let repliques: { qui: string; texte: string }[] = [];
  const sem: Semaine = {
    ...l.sem,
    episodes: l.sem.episodes.map((e) => {
      if (e.n !== EPISODE_DES_INVITES) return e;
      const r2 = e.repliques.map((r, i) => (ids.includes(r.qui) && changes.has(i) && changes.get(i) !== r.texte ? { qui: r.qui, texte: changes.get(i)! } : r));
      repliques = r2;
      // (une réplique changée : sa voix est à refaire)
      return { ...e, repliques: r2, etat: r2.some((r, i) => r !== e.repliques[i]) && e.etat === "voix" ? "ecrit" : e.etat };
    }),
  };
  const signature = signatureVoisin(repliques, ids);
  if (!signature) return { erreur: "Ta troupe n’a pas encore de répliques : l’épisode n’est pas écrit." };
  await ecrireLaSemaine(supabase, l.d.de.siteId, changerInvite(sem, id, (i) => ({ ...i, relu: signature })));
  return { ok: true };
}

/** Le voisin retire sa troupe (avant la sortie de l'épisode). */
export async function retirerVoisin(supabase: Supabase, voisinId: string, serie: Serie, id: string): Promise<{ serie: Serie } | { erreur: string }> {
  const l = await laDemande(supabase, serie, id);
  if (!l) return { erreur: "Cette demande n’existe plus." };
  if (episodeFige(l.sem)) return { erreur: "L’épisode est déjà sorti." };
  await ecrireLaSemaine(supabase, l.d.de.siteId, sansSesRepliques(changerInvite(l.sem, id, (i) => ({ ...i, etat: "retire" })), l.invite));
  const suite: Serie = { ...serie, demandes: (serie.demandes ?? []).map((d) => (d.id === id ? { ...d, etat: "retire" } : d)) };
  await ecrireSerie(supabase, voisinId, suite);
  return { serie: suite };
}

/** L'épisode spectacle validé avec un voisin : son lien public lui revient, pour sa série. */
export async function prevenirLesVoisins(supabase: Supabase, siteId: string, sem: Semaine): Promise<Semaine> {
  const e = sem.episodes.find((x) => x.n === EPISODE_DES_INVITES);
  const voisins = (sem.invites ?? []).filter((i) => i.sorte === "voisin" && i.etat === "accepte" && i.site && i.persos.some((p) => e?.repliques.some((r) => r.qui === p.id)));
  if (!e || e.etat !== "valide" || !voisins.length) return sem;
  const l = await lienEpisode(supabase, siteId, sem, EPISODE_DES_INVITES);
  if ("erreur" in l) return sem;
  for (const i of voisins) {
    const sienne = await lireSerie(supabase, i.site!.id);
    if (sienne) await ecrireSerie(supabase, i.site!.id, { ...sienne, demandes: (sienne.demandes ?? []).map((d) => (d.id === i.id ? { ...d, lien: l.jeton } : d)) });
  }
  return l.semaine;
}

// ─── ce que voient le montage et le tournage ─────────────────────────────────────────────────────────────────────────────

export type InvitePublic = Omit<Invite, "jeton" | "persos" | "figurant"> & {
  lien?: string;
  /** 🎬 un figurant : sa phrase */
  phrase?: string;
  persos: (InvitePerso & { image?: string; rushes?: PersonnagePublic["rushes"] })[];
};
/** Les invités de la semaine, pour l'écran et le montage (images et rushes signés). */
export async function invitesPubliques(supabase: Supabase, siteId: string, sem: Semaine): Promise<InvitePublic[]> {
  return Promise.all(
    (sem.invites ?? []).map(async (i) => {
      const { jeton, persos, figurant, ...reste } = i;
      const sienne = i.sorte === "voisin" && i.site && i.etat === "accepte" ? await lireSerie(supabase, i.site.id).catch(() => null) : null;
      const ps = await Promise.all(
        persos.map(async (p) => {
          if (i.sorte === "client") {
            const image = i.etat === "pret" ? await signer(supabase, `${dossierInvite(siteId, sem.id, i.id)}/assis.webp`, 86_400).catch(() => "") : "";
            return { ...p, ...(image ? { image } : {}) };
          }
          const src = sienne?.personnages.find((x) => x.id === p.source);
          const pp = src && i.site ? await personnagePublic(supabase, i.site.id, src).catch(() => null) : null;
          return { ...p, ...(pp?.image ? { image: pp.image } : {}), ...(pp ? { rushes: pp.rushes } : {}) };
        }),
      );
      return { ...reste, persos: ps, ...(figurant ? { phrase: figurant.phrase } : {}), ...(jeton && i.sorte === "client" && i.etat !== "refuse" && i.etat !== "retire" ? { lien: lienGuest(jeton) } : {}) };
    }),
  );
}

/** L'image de base d'un personnage invité (pour faire entrer la troupe dans la photo du spectacle). */
export async function baseInvitee(supabase: Supabase, siteId: string, sem: Semaine, id: string): Promise<{ nom: string; base: Buffer } | null> {
  for (const i of sem.invites ?? []) {
    const p = i.persos.find((x) => x.id === id);
    if (!p) continue;
    const chemin = i.sorte === "client" ? `${dossierInvite(siteId, sem.id, i.id)}` : i.site && p.source ? `serie-pro/${i.site.id}/p/${p.source}` : "";
    const base = chemin ? await depotDans(supabase, chemin).lire("base.png").catch(() => null) : null;
    return base ? { nom: p.nom, base } : null;
  }
  return null;
}

