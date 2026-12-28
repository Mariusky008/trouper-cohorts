/**
 * 👥 LES COMPTES, CÔTÉ ADMIN (`/admin/humain/comptes`, demandé par le propriétaire le 26 décembre 2026) : voir tous les comptes,
 * en protéger, libérer un e-mail, effacer ceux qu'il choisit. Trois sortes :
 *   · `mini` : un Mini-moi de la nouvelle appli (`mini/<id>/`) ; il part comme avec « Tout effacer » (`effacerCarnet`) ;
 *   · `pro` : une série de ClikMe Pro (`serie-pro/<id>/`), ses liens, sa page, son abonnement chez Stripe ;
 *   · `ancien` : un compte de l'ancienne appli (`supprimerLeCompte`).
 *
 * Un compte protégé ne s'efface pas, même en le demandant au serveur : `comptes-proteges/<sorte>-<id>.json` → `{ oui }`. Sans ce
 * fichier, les deux Mini-moi qui se partagent les crédits offerts sont protégés d'office.
 *
 * Coupé au milieu, un effacement se recommence : la fiche du compte part en dernier, il reste donc dans la liste.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { ID_MINI, type Carnet } from "./mini-clikme";
import { ecrireCarnet, effacerCarnet, lireCarnet } from "./mini-clikme-serveur";
import { oublierCompte } from "./mini-compte-serveur";
import { solde } from "./mini-credits-serveur";
import { emailPro, ecrireEmailPro } from "./serie-pro-lien-serveur";
import { leStripe, venteProOuverte } from "./serie-pro-paiement-serveur";
import { ecrireSerie, lireSerie } from "./serie-pro-serveur";
import { supprimerLeCompte } from "./supprimer-compte-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
export const SORTES = ["mini", "pro", "ancien"] as const;
export type SorteCompte = (typeof SORTES)[number];
export type Compte = { sorte: SorteCompte; id: string; nom: string; ville: string; email: string; cree: string; dit: string; protege: boolean; credits: number; /** un abonnement que Stripe reconduit */ abonne: boolean; /** son essai a des crédits offerts, partagés avec un autre */ offerts: boolean };
export type Verdict = { ok: true; note?: string } | { erreur: string };

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE = 1000;
const A_LA_FOIS = 20;
const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 && !/[sxi]$/.test(mot) ? "s" : ""}`;
const EN_COURS = ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"];

/** Les entrées directes d'un dossier, toutes (`fichier` : pas un sous-dossier). Une lecture ratée se dit : on n'efface pas à moitié. */
async function entrees(supabase: Supabase, dossier: string): Promise<{ nom: string; fichier: boolean }[]> {
  const l: { nom: string; fichier: boolean }[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier, { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(error.message);
    const recues = (data ?? []) as { name: string; id: string | null }[];
    l.push(...recues.map((f) => ({ nom: f.name, fichier: Boolean(f.id) })));
    if (recues.length < PAGE) return l;
  }
}
async function parPaquets<T, R>(l: T[], f: (x: T) => Promise<R>): Promise<R[]> {
  const rendus: R[] = [];
  for (let i = 0; i < l.length; i += A_LA_FOIS) rendus.push(...(await Promise.all(l.slice(i, i + A_LA_FOIS).map(f))));
  return rendus;
}
async function retirer(supabase: Supabase, chemins: string[]): Promise<void> {
  for (let i = 0; i < chemins.length; i += 100) {
    const { error } = await supabase.storage.from(SEAU_FIGURINES).remove(chemins.slice(i, i + 100));
    if (error) throw new Error(error.message);
  }
}
/** Tout un dossier, sauf `garder` (un chemin entier). */
async function viderDossier(supabase: Supabase, racine: string, garder = ""): Promise<void> {
  const pile = [racine];
  while (pile.length) {
    const d = pile.pop()!;
    const l = await entrees(supabase, d);
    pile.push(...l.filter((e) => !e.fichier).map((e) => `${d}/${e.nom}`));
    await retirer(supabase, l.filter((e) => e.fichier).map((e) => `${d}/${e.nom}`).filter((c) => c !== garder));
  }
}
/** Les liens d'un dossier (`<jeton>.json`) qui mènent à lui. */
async function retirerLiens(supabase: Supabase, dossier: string, cle: "id" | "site", id: string): Promise<void> {
  const noms = (await entrees(supabase, dossier)).filter((e) => e.fichier && e.nom.endsWith(".json")).map((e) => `${dossier}/${e.nom}`);
  const siens = await parPaquets(noms, async (c) => (s((await lireJson<Record<string, unknown>>(supabase, c).catch(() => ({}) as Record<string, unknown>))[cle]) === id ? c : ""));
  await retirer(supabase, siens.filter(Boolean));
}

// ─── protéger ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const PROTEGES = "comptes-proteges";
const idValide = (sorte: SorteCompte, id: string) => (sorte === "mini" ? ID_MINI : UUID).test(id);
async function dejaDit(supabase: Supabase, sorte: SorteCompte, id: string): Promise<boolean | null> {
  const nom = `${sorte}-${id}.json`;
  const b = await depotDans(supabase, PROTEGES).lire(nom).catch(() => null);
  if (b) return (JSON.parse(b.toString("utf8")) as { oui?: boolean }).oui === true;
  // (illisible n'est pas absent : un compte protégé ne doit pas passer pour libre)
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(PROTEGES, { limit: 10, search: nom });
  if (error || data?.some((f) => f.name === nom)) throw new Error("la protection ne se lit pas");
  return null;
}
export async function proteger(supabase: Supabase, sorte: SorteCompte, id: string, oui: boolean): Promise<Verdict> {
  if (!idValide(sorte, id)) return { erreur: "Compte introuvable." };
  return (await ecrireJson(supabase, `${PROTEGES}/${sorte}-${id}.json`, { oui })) ? { ok: true } : { erreur: "La protection n’a pas été notée. Réessaie." };
}

// ─── la liste ────────────────────────────────────────────────────────────────────────────────────────────────────────────

export async function lesComptes(supabase: Supabase, sorte: SorteCompte): Promise<Compte[]> {
  const proteges = new Set((await entrees(supabase, PROTEGES)).map((e) => e.nom));
  const protege = async (id: string, dOffice = false) => (proteges.has(`${sorte}-${id}.json`) ? ((await dejaDit(supabase, sorte, id)) ?? dOffice) : dOffice);
  const base = { sorte, credits: 0, abonne: false, offerts: false };
  let l: (Compte | null)[];
  if (sorte === "mini") {
    const ids = (await entrees(supabase, "mini")).filter((e) => !e.fichier && ID_MINI.test(e.nom)).map((e) => e.nom);
    l = await parPaquets(ids, async (id): Promise<Compte | null> => {
      const c = await lireCarnet(supabase, id);
      if (!c) return null;
      const offerts = Boolean(c.essaiGestes);
      const [credits, garde] = await Promise.all([solde(supabase, id), protege(id, offerts)]);
      const dit = [pl(Object.keys(c.roles).length, "Mini-moi"), pl(c.amis?.length ?? 0, "ami"), pl(c.souvenirs.length, "souvenir"), ...(credits ? [pl(credits, "crédit")] : []), ...(offerts ? ["crédits offerts"] : [])].join(" · ");
      return { ...base, id, nom: c.prenom || "Sans prénom", ville: c.ville, email: c.email ?? "", cree: c.cree, credits, offerts, protege: garde, dit };
    });
  } else if (sorte === "pro") {
    const ids = (await entrees(supabase, "serie-pro")).filter((e) => !e.fichier && UUID.test(e.nom)).map((e) => e.nom);
    const sites: { id: string; city?: string; created_at?: string; metadata?: Record<string, unknown> }[] = [];
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error } = await supabase.from("human_vitrine_sites").select("id, city, created_at, metadata").in("id", ids.slice(i, i + 100));
      if (error) throw new Error(error.message);
      sites.push(...((data ?? []) as typeof sites));
    }
    const parId = new Map(sites.map((x) => [x.id, x]));
    l = await parPaquets(ids, async (id): Promise<Compte | null> => {
      const serie = await lireSerie(supabase, id);
      if (!serie) return null;
      const site = parId.get(id);
      const [avis, garde] = await Promise.all([entrees(supabase, `serie-pro/${id}/avis/c`), protege(id)]);
      const abonne = EN_COURS.includes(serie.abonnement?.statut ?? "");
      const dit = [serie.commerce.metier, pl(serie.personnages.filter((p) => !p.accord?.retire).length, "personnage"), pl(avis.filter((e) => e.fichier).length, "avis"), abonne ? "abonnement en cours" : "sans abonnement"].filter(Boolean).join(" · ");
      return { ...base, id, nom: serie.commerce.nom, ville: s(site?.city), email: emailPro(site?.metadata?.serie_pro_email), cree: s(site?.created_at), abonne, protege: garde, dit };
    });
  } else {
    const lignes: { id: string; prenom?: string; email?: string; ville?: string; created_at?: string }[] = [];
    for (let de = 0; ; de += PAGE) {
      const { data, error } = await supabase.from("human_habitants").select("id, prenom, email, ville, created_at").order("created_at", { ascending: false }).range(de, de + PAGE - 1);
      if (error) throw new Error(error.message);
      lignes.push(...((data ?? []) as typeof lignes));
      if ((data ?? []).length < PAGE) break;
    }
    // (un téléphone qui n'a rien donné n'est pas un compte)
    l = await parPaquets(
      lignes.filter((x) => s(x.prenom) || s(x.email)),
      async (x): Promise<Compte> => ({ ...base, id: x.id, nom: s(x.prenom) || "Sans prénom", ville: s(x.ville), email: s(x.email), cree: s(x.created_at), protege: await protege(x.id), dit: "Ancienne appli" }),
    );
  }
  return l.filter((c): c is Compte => Boolean(c)).sort((a, b) => b.cree.localeCompare(a.cree));
}

// ─── libérer un e-mail ───────────────────────────────────────────────────────────────────────────────────────────────────

/** Le compte garde tout ; son e-mail peut servir ailleurs. */
export async function libererEmail(supabase: Supabase, sorte: SorteCompte, id: string): Promise<Verdict> {
  if (sorte === "ancien" || !idValide(sorte, id)) return { erreur: "Compte introuvable." };
  if (sorte === "pro") {
    await ecrireEmailPro(supabase, id, "");
    return { ok: true };
  }
  const c = await lireCarnet(supabase, id);
  if (!c) return { erreur: "Compte introuvable." };
  const sans: Carnet = { ...c };
  delete sans.email;
  await ecrireCarnet(supabase, sans);
  await oublierCompte(supabase, c);
  return { ok: true };
}

// ─── effacer ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** 📅 Son abonnement s'arrête tout de suite, même un que l'appli n'aurait pas noté (payé, page de retour jamais ouverte). */
async function arreterAbonnement(supabase: Supabase, id: string): Promise<boolean> {
  const serie = await lireSerie(supabase, id);
  const note = serie?.abonnement?.id;
  if (!venteProOuverte()) return !note;
  try {
    const stripe = await leStripe();
    const siens = new Map((await stripe.subscriptions.search({ query: `metadata['site']:'${id}'`, limit: 100 })).data.map((x) => [x.id, x.status as string]));
    if (note && !siens.has(note)) {
      const sub = await stripe.subscriptions.retrieve(note).catch((e: { code?: string }) => {
        if (e.code === "resource_missing") return null;
        throw e;
      });
      if (sub) siens.set(sub.id, sub.status);
    }
    for (const [sub, statut] of siens) if (EN_COURS.includes(statut) && (await stripe.subscriptions.cancel(sub)).status !== "canceled") return false;
  } catch {
    return false;
  }
  if (serie?.abonnement) await ecrireSerie(supabase, id, { ...serie, abonnement: { ...serie.abonnement, statut: "canceled" } });
  return true;
}

const LIENS_PRO = ["_invitations", "_avis", "_messages", "_guests", "_episodes", "_commandes"];
async function effacerPro(supabase: Supabase, id: string): Promise<Verdict> {
  if (!(await lireSerie(supabase, id))) return { erreur: "Compte introuvable." };
  if (!(await arreterAbonnement(supabase, id))) return { erreur: "Stripe n’a pas confirmé l’arrêt de l’abonnement : rien n’est effacé. Réessaie dans un instant." };
  const fiche = `serie-pro/${id}/serie.json`;
  for (const d of LIENS_PRO) await retirerLiens(supabase, `serie-pro/${d}`, "site", id);
  // (le QR de son comptoir ; les places que ses clients gardent à leurs amis sont à eux, elles restent)
  await retirerLiens(supabase, "mini/_comptoirs/_liens", "site", id);
  await retirer(supabase, [`mini/_comptoirs/${id}.json`]);
  await viderDossier(supabase, `serie-pro/${id}`, fiche);
  // sa page : seulement si elle est née avec sa série ; un commerce déjà client de ClikMe garde la sienne
  const { data, error } = await supabase.from("human_vitrine_sites").select("id, est_client, metadata").eq("id", id).maybeSingle();
  if (error) return { erreur: "Sa page n’a pas pu être lue. Réessaie." };
  const site = data as { est_client?: boolean; metadata?: Record<string, unknown> } | null;
  let note = "";
  if (site) {
    const nee = site.metadata?.serie_pro === true && site.est_client !== true;
    const garde = nee ? (await supabase.from("human_vitrine_sites").delete().eq("id", id)).error : { code: "23503" };
    // (23503 : des factures ou des échanges y tiennent)
    if (garde && garde.code !== "23503") return { erreur: "Sa page n’a pas pu être effacée. Réessaie." };
    if (garde) {
      await ecrireEmailPro(supabase, id, "");
      note = "Sa série est effacée. Sa page de commerce reste, car elle sert ailleurs dans ClikMe.";
    }
  }
  await retirer(supabase, [fiche]);
  return { ok: true, ...(note ? { note } : {}) };
}

export async function effacerCompte(supabase: Supabase, sorte: SorteCompte, id: string): Promise<Verdict> {
  if (!idValide(sorte, id)) return { erreur: "Compte introuvable." };
  const c = sorte === "mini" ? await lireCarnet(supabase, id) : null;
  if ((await dejaDit(supabase, sorte, id)) ?? Boolean(c?.essaiGestes)) return { erreur: "Ce compte est protégé." };
  let verdict: Verdict = { ok: true };
  if (sorte === "pro") verdict = await effacerPro(supabase, id);
  else if (sorte === "mini") {
    if (!c) return { erreur: "Compte introuvable." };
    // (d'abord lui : si Stripe ne confirme pas l'arrêt de son abonnement, son lien doit encore l'ouvrir)
    await effacerCarnet(supabase, c);
    await retirerLiens(supabase, "mini/_liens", "id", id);
  } else {
    const { data } = await supabase.from("human_habitants").select("id, prenom, email").eq("id", id).maybeSingle();
    if (!data) return { erreur: "Compte introuvable." };
    await supprimerLeCompte(supabase, data as { id: string; prenom?: string; email?: string | null });
  }
  if ("ok" in verdict) await retirer(supabase, [`${PROTEGES}/${sorte}-${id}.json`]).catch(() => undefined);
  return verdict;
}
