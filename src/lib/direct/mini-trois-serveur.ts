/**
 * 🌙 3 MINUTES AVEC QUELQU'UN, CÔTÉ SERVEUR (`docs/univers/trois-minutes.md` § 5). La forme : `mini-trois.ts`. Aucune voix ne passe ici et rien
 * n'est enregistré : le serveur choisit qui s'assoit avec qui, donne à eux deux seulement le code où leurs téléphones se retrouvent, et garde
 * le « oui » ou le « non » de chacun sans jamais le montrer à l'autre.
 *
 * Rangé dans le seau privé, sous `mini/_trois/` :
 *   · `gens/<carnet>.json` : sa place gardée, sa dernière soirée, ceux qu'il a déjà rencontrés (jamais deux fois), ce qu'on a signalé de lui ;
 *   · `soirs/<jour>/places/<carnet>.json` : qui prévenir à 20 h 55 ;
 *   · `soirs/<jour>/attente/<0 ou 1>-<carnet>.json` : assis, seul, maintenant (réécrit à chaque battement ; `0` : il passe en premier) ;
 *   · `soirs/<jour>/pris/<carnet>.json` : sa rencontre du soir. Écrit une seule fois : deux serveurs ne peuvent pas l'asseoir deux fois ;
 *   · `soirs/<jour>/rencontres/<id>…json` : qui, quand, le code ; puis ce que chacun a répondu, dans son fichier à lui.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, signer } from "./ma-figurine-serveur";
import { devenirAmis, sontAmis, type Resultat } from "./mini-amis-serveur";
import type { Carnet } from "./mini-clikme";
import { dossier, ecrireCarnet, lireCarnet, nouvelId } from "./mini-clikme-serveur";
import { ageDuMois } from "./mini-lettres";
import { garderSignalement } from "./mini-lettres-serveur";
import { prevenirMini } from "./mini-notif-serveur";
import { AGE_TROIS, MINEUR, RAISONS, heureDuRappel, jourDe, prochaineSoiree, troisOuvertes, troisPourTous, type Recherche, type TroisPublic, type Verdict } from "./mini-trois";

type Supabase = ReturnType<typeof createAdminClient>;
type Gens = { /** le jour de la place qu'il garde */ place?: string; /** le jour de sa dernière rencontre */ faite?: string; /** ce jour-là, il passe en premier */ devant?: string; vus?: string[]; /** liaisons ratées, ce jour-là */ rates?: { jour: string; n: number }; signale?: { par: string; raison: string }[]; banni?: boolean };
type Rencontre = { id: string; a: string; b: string; code: string; le: number };
const BASE = "mini/_trois";
const ESSAYEURS = 6;
/** Sans battement depuis ce temps, il n'est plus assis. */
const LA_MS = 15_000;
/** Passé ce temps, la rencontre est finie, quoi qu'il arrive. */
const FINIE_MS = 6 * 60_000;
const RATES_MAX = 3;
const VUS_MAX = 2000;

const json = (o: unknown) => Buffer.from(JSON.stringify(o));
const seau = (supabase: Supabase) => supabase.storage.from(SEAU_FIGURINES);
async function lire<T>(supabase: Supabase, chemin: string): Promise<T | null> {
  const { data } = await seau(supabase).download(`${BASE}/${chemin}`);
  try {
    return data ? (JSON.parse(await data.text()) as T) : null;
  } catch {
    return null;
  }
}
async function ecrire(supabase: Supabase, chemin: string, o: unknown): Promise<void> {
  const { error } = await seau(supabase).upload(`${BASE}/${chemin}`, json(o), { contentType: "application/json", upsert: true });
  if (error) throw new Error(error.message);
}
const poserUneFois = async (supabase: Supabase, chemin: string, o: unknown) => !(await seau(supabase).upload(`${BASE}/${chemin}`, json(o), { contentType: "application/json", upsert: false })).error;
const effacer = async (supabase: Supabase, ...chemins: string[]) => void (chemins.length && (await seau(supabase).remove(chemins.map((x) => `${BASE}/${x}`))));
const lister = async (supabase: Supabase, d: string) => ((await seau(supabase).list(`${BASE}/${d}`, { limit: 1000 })).data ?? []) as { name: string; updated_at?: string | null }[];

const lireGens = async (supabase: Supabase, id: string): Promise<Gens> => (await lire<Gens>(supabase, `gens/${id}.json`)) ?? {};
const changerGens = async (supabase: Supabase, id: string, changer: (g: Gens) => Gens) => ecrire(supabase, `gens/${id}.json`, changer(await lireGens(supabase, id)));
/** Signalé comme mineur une fois, ou par deux personnes : il ne revient qu'une fois ces signalements relus. */
const ecarte = (g: Gens) => Boolean(g.banni) || (g.signale ?? []).some((x) => x.raison === MINEUR) || new Set((g.signale ?? []).map((x) => x.par)).size >= 2;
const majeur = (c: Carnet) => (ageDuMois(c.naissance) ?? 0) >= AGE_TROIS;
const ID = /^[a-z0-9]{12}$/;

/** Sa place sur le muret ; `null` : elle n'y est pas (pas ouvert, moins de 18 ans, sans Mini-moi, écarté). */
export async function troisPublic(supabase: Supabase, c: Carnet): Promise<TroisPublic | null> {
  const age = ageDuMois(c.naissance);
  if (!troisOuvertes(c) || !c.roles[c.role] || (age !== null && age < AGE_TROIS)) return null;
  const g = await lireGens(supabase, c.id);
  if (ecarte(g)) return null;
  const { jour, debut } = prochaineSoiree(g.faite);
  return { debut, gardee: g.place === jour, essai: !troisPourTous(), age: age === null };
}
/** 🧪 `/m/<jeton>?minutes=1` : les premiers à l'ouvrir l'essaient, et personne d'autre. */
export async function essayerTrois(supabase: Supabase, c: Carnet): Promise<Carnet> {
  if (c.essaiTrois || troisPourTous()) return c;
  for (let k = 1; k <= ESSAYEURS; k++) {
    if (!(await poserUneFois(supabase, `essai-${k}.json`, { qui: c.id }))) continue;
    const carnet = { ...((await lireCarnet(supabase, c.id)) ?? c), essaiTrois: true };
    await ecrireCarnet(supabase, carnet);
    return carnet;
  }
  return c;
}

/** 💺 Il garde sa place, ou la rend. */
export async function garderPlace(supabase: Supabase, c: Carnet, oui: boolean): Promise<Resultat<{ ok: true }>> {
  const t = await troisPublic(supabase, c);
  if (!t) return PAS_ICI;
  if (!majeur(c)) return SON_AGE;
  const { jour } = prochaineSoiree((await lireGens(supabase, c.id)).faite);
  await changerGens(supabase, c.id, (g) => ({ ...g, place: oui ? jour : undefined }));
  const chemin = `soirs/${jour}/places/${c.id}.json`;
  await (oui ? ecrire(supabase, chemin, {}) : effacer(supabase, chemin));
  return { ok: true };
}
const PAS_ICI = { erreur: "Ce n’est pas ouvert ici.", statut: 403 };
const SON_AGE = { erreur: "Ta date de naissance d’abord.", statut: 403 };
const PLUS_LA = { erreur: "Cette rencontre n’est plus là.", statut: 404 };

// ─── qui s'assoit avec qui ───────────────────────────────────────────────────────────────────────────────────────────────

/** (une rencontre commencée à 21 h 09 finit après 21 h 10 : c'est toujours la soirée d'aujourd'hui) */
const ceSoir = () => (troisPourTous() ? jourDe(new Date()) : "essai");
const autreDe = (r: Rencontre, moi: string) => (r.a === moi ? r.b : r.a);
const billets = (soir: string, id: string) => [`soirs/${soir}/attente/0-${id}.json`, `soirs/${soir}/attente/1-${id}.json`];
/** La rencontre en cours, et ce qu'on en sait. */
async function saRencontre(supabase: Supabase, soir: string, moi: string): Promise<{ r: Rencontre; finie: boolean; ratee: boolean } | null> {
  const pris = await lire<{ id: string; le: number }>(supabase, `soirs/${soir}/pris/${moi}.json`);
  if (!pris) return null;
  const noms = `soirs/${soir}/rencontres/${pris.id}`;
  const r = await lire<Rencontre>(supabase, `${noms}.json`);
  // (on est en train de les asseoir ; ou le serveur s'est arrêté au milieu, et sa place se libère)
  if (!r) {
    if (Date.now() - pris.le > LA_MS) await effacer(supabase, `soirs/${soir}/pris/${moi}.json`);
    return null;
  }
  const [x, y, ratee] = await Promise.all([lire(supabase, `${noms}-${r.a}.json`), lire(supabase, `${noms}-${r.b}.json`), lire(supabase, `${noms}-ratee.json`)]);
  return { r, finie: Boolean(x || y) || Date.now() - r.le > FINIE_MS, ratee: Boolean(ratee) };
}

/** 🪑 Il est assis et attend quelqu'un. À redemander toutes les deux ou trois secondes : c'est aussi ce qui dit qu'il est encore là. */
export async function chercher(supabase: Supabase, c: Carnet, /** la rencontre où leurs deux téléphones n'ont pas réussi à se parler */ ratee?: unknown): Promise<Resultat<{ recherche: Recherche }>> {
  const t = await troisPublic(supabase, c);
  if (!t) return PAS_ICI;
  if (!majeur(c)) return SON_AGE;
  const g = await lireGens(supabase, c.id);
  const soir = ceSoir();
  if (!t.essai && g.faite === soir) return { recherche: { etat: "fini" } };
  const enCours = await saRencontre(supabase, soir, c.id);
  if (enCours) {
    const { r } = enCours;
    const rates = g.rates?.jour === soir ? g.rates.n : 0;
    const rate = enCours.ratee || (ratee === r.id && (t.essai || rates < RATES_MAX));
    if (rate) {
      if (!enCours.ratee) await ecrire(supabase, `soirs/${soir}/rencontres/${r.id}-ratee.json`, {});
      if (!t.essai) await changerGens(supabase, c.id, (x) => ({ ...x, rates: { jour: soir, n: rates + 1 } }));
    } else if (!enCours.finie) {
      const lui = await lireCarnet(supabase, autreDe(r, c.id));
      if (!lui) return { recherche: { etat: "fini" } };
      if (!g.vus?.includes(lui.id)) await changerGens(supabase, c.id, (x) => ({ ...x, vus: [...(x.vus ?? []), lui.id].slice(-VUS_MAX) }));
      await effacer(supabase, ...billets(soir, c.id));
      return { recherche: { etat: "trouve", rencontre: r.id, code: r.code, prenom: lui.prenom, role: lui.role, image: await signer(supabase, `${dossier(lui.id)}/roles/${lui.role}/mini.webp`, 3600) } };
    } else if (!t.essai) return { recherche: { etat: "fini" } };
    await effacer(supabase, `soirs/${soir}/pris/${c.id}.json`);
  }
  // (pas encore 21 h, ou 21 h 10 passées : il est assis, mais on ne cherche pas)
  if (!t.essai && t.debut > Date.now()) return { recherche: { etat: "attend" } };
  await ecrire(supabase, billets(soir, c.id)[g.devant === soir ? 0 : 1], {});
  await asseoir(supabase, c, g, soir, t.essai);
  return { recherche: { etat: "attend" } };
}
/** Le premier qui attend et qu'il n'a jamais rencontré. Les deux places se prennent une seule fois, toujours dans le même ordre. */
async function asseoir(supabase: Supabase, c: Carnet, g: Gens, soir: string, essai: boolean): Promise<void> {
  const la = (await lister(supabase, `soirs/${soir}/attente`)).filter((f) => Date.now() - Date.parse(f.updated_at ?? "") < LA_MS).map((f) => ({ rang: f.name[0], id: f.name.slice(2, -5) }));
  const possibles = la.filter((x) => x.id !== c.id && (essai || (!g.vus?.includes(x.id) && !sontAmis(c, x.id)))).sort((x, y) => x.rang.localeCompare(y.rang));
  for (const { id } of possibles.slice(0, 6)) {
    if (!essai) {
      const sien = await lireGens(supabase, id);
      if (ecarte(sien) || sien.vus?.includes(c.id)) continue;
    }
    const [a, b] = [c.id, id].sort();
    const r: Rencontre = { id: nouvelId(12), a, b, code: randomBytes(18).toString("base64url"), le: Date.now() };
    const pris = { id: r.id, le: r.le };
    if (!(await poserUneFois(supabase, `soirs/${soir}/pris/${a}.json`, pris))) {
      if (a === c.id) return;
      continue;
    }
    if (!(await poserUneFois(supabase, `soirs/${soir}/pris/${b}.json`, pris))) {
      await effacer(supabase, `soirs/${soir}/pris/${a}.json`);
      if (b === c.id) return;
      continue;
    }
    await ecrire(supabase, `soirs/${soir}/rencontres/${r.id}.json`, r);
    return;
  }
}

// ─── la fin ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

const laRencontre = async (supabase: Supabase, c: Carnet, id: unknown): Promise<{ r: Rencontre; soir: string } | null> => {
  if (!troisOuvertes(c) || !ID.test(String(id))) return null;
  const soir = ceSoir();
  const r = await lire<Rencontre>(supabase, `soirs/${soir}/rencontres/${id}.json`);
  return r && (r.a === c.id || r.b === c.id) ? { r, soir } : null;
};
const finie = (supabase: Supabase, c: Carnet, soir: string, /** demain, il passe en premier */ devant = false) => (soir === "essai" ? Promise.resolve() : changerGens(supabase, c.id, (g) => ({ ...g, faite: soir, devant: devant ? prochaineSoiree(soir).jour : undefined })));

/** 🚪 Il se lève : avant d'avoir trouvé quelqu'un (sans `id`), ou pendant leurs trois minutes. `personne` : il a attendu pour rien. */
export async function seLever(supabase: Supabase, c: Carnet, id: unknown, personne: boolean): Promise<void> {
  const soir = ceSoir();
  await effacer(supabase, ...billets(soir, c.id));
  const x = id ? await laRencontre(supabase, c, id) : null;
  if (x) {
    await poserUneFois(supabase, `soirs/${x.soir}/rencontres/${x.r.id}-${c.id}.json`, { oui: false });
    await finie(supabase, c, x.soir);
  } else if (personne && !(await lire(supabase, `soirs/${soir}/pris/${c.id}.json`))) await finie(supabase, c, soir, true);
}
/** 🤫 Sa réponse, puis celle des deux (redemandé tant que l'autre n'a pas répondu). Son « non » n'est jamais dit. */
export async function repondreTrois(supabase: Supabase, c: Carnet, id: unknown, oui: boolean): Promise<Resultat<{ verdict: Verdict }>> {
  const x = await laRencontre(supabase, c, id);
  if (!x) return PLUS_LA;
  const { r, soir } = x;
  const noms = `soirs/${soir}/rencontres/${r.id}`;
  // (la première réponse compte : on ne change pas d'avis en voyant l'autre hésiter)
  if (await poserUneFois(supabase, `${noms}-${c.id}.json`, { oui })) await finie(supabase, c, soir);
  const ami = autreDe(r, c.id);
  const [mien, sien] = await Promise.all([lire<{ oui: boolean }>(supabase, `${noms}-${c.id}.json`), lire<{ oui: boolean }>(supabase, `${noms}-${ami}.json`)]);
  if (!mien?.oui || sien?.oui === false) return { verdict: { etat: "non" } };
  if (!sien) return { verdict: { etat: Date.now() - r.le > FINIE_MS ? "non" : "attend" } };
  if (sontAmis(c, ami)) return { verdict: { etat: "amis", ami } };
  // (leurs deux téléphones le demandent ensemble : un seul l'écrit ; s'il s'est arrêté au milieu, l'autre le refait)
  const fait = await poserUneFois(supabase, `${noms}-amis.json`, { le: Date.now() });
  if (!fait && Date.now() - ((await lire<{ le: number }>(supabase, `${noms}-amis.json`))?.le ?? 0) < 8_000) return { verdict: { etat: "attend" } };
  await devenirAmis(supabase, c, ami, true);
  return { verdict: { etat: "amis", ami } };
}
/** 🚩 Coupé, signalé. Aucune voix n'est gardée : le propriétaire lit la raison, et qui. */
export async function signalerTrois(supabase: Supabase, c: Carnet, id: unknown, raison: unknown): Promise<Resultat<{ ok: true }>> {
  const x = await laRencontre(supabase, c, id);
  const r = RAISONS.find((y) => y === raison);
  if (!x) return PLUS_LA;
  if (!r) return { erreur: "Qu’est-ce qui s’est passé ?", statut: 400 };
  await seLever(supabase, c, id, false);
  const ami = autreDe(x.r, c.id);
  // (une seule fois par rencontre)
  if (!(await poserUneFois(supabase, `soirs/${x.soir}/rencontres/${x.r.id}-${c.id}-signale.json`, {}))) return { ok: true };
  await changerGens(supabase, ami, (g) => ({ ...g, signale: [...(g.signale ?? []), { par: c.id, raison: r }].slice(-50) }));
  await garderSignalement(supabase, { quoi: "trois", texte: r, prenom: (await lireCarnet(supabase, ami))?.prenom ?? "", auteur: ami, par: c.id });
  return { ok: true };
}
/** Relu par le propriétaire : il peut revenir (`false`), ou plus jamais. */
export async function jugerTrois(supabase: Supabase, auteur: string, par: string, banni: boolean): Promise<void> {
  if (!ID.test(auteur)) return;
  await changerGens(supabase, auteur, (g) => ({ ...g, signale: (g.signale ?? []).filter((x) => x.par !== par), banni: g.banni || banni || undefined }));
}

// ─── les rappels, le ménage ──────────────────────────────────────────────────────────────────────────────────────────────

/** 🔔 Entre 20 h 55 et 21 h, une seule fois : « Ta place est prête ». Et les soirées d'avant s'effacent. Appelé par `/api/cron/groupes-rappels`. */
export async function rappelerTrois(supabase: Supabase, maintenant: number): Promise<number> {
  const jour = troisPourTous() ? heureDuRappel(maintenant) : null;
  if (!jour || !(await poserUneFois(supabase, `soirs/${jour}/rappel.json`, {}))) return 0;
  const places = (await lister(supabase, `soirs/${jour}/places`)).map((f) => f.name.slice(0, -5)).filter((id) => ID.test(id));
  for (let k = 0; k < places.length; k += 20) await Promise.all(places.slice(k, k + 20).map((id) => prevenirMini(supabase, id, { titre: "Ta place est prête", corps: "Dans cinq minutes, quelqu’un s’assoit à côté de toi.", url: "/m#trois", tag: "trois", ttl: 900 }).catch(() => undefined)));
  for (const { name } of (await lister(supabase, "soirs")).filter((f) => /^\d{4}-/.test(f.name) && f.name < jour)) {
    for (const d of ["places", "attente", "pris", "rencontres"]) await effacer(supabase, ...(await lister(supabase, `soirs/${name}/${d}`)).map((f) => `soirs/${name}/${d}/${f.name}`));
    await effacer(supabase, `soirs/${name}/rappel.json`);
  }
  return places.length;
}
/** 🗑️ « Tout effacer ». (Ce qu'on a signalé de lui reste : il ne reviendrait pas en recommençant.) */
export async function oublierTrois(supabase: Supabase, id: string): Promise<void> {
  const g = await lireGens(supabase, id);
  const { jour } = prochaineSoiree(undefined);
  await effacer(supabase, `soirs/${jour}/places/${id}.json`, ...billets(jour, id));
  if (g.signale?.length || g.banni) await ecrire(supabase, `gens/${id}.json`, { signale: g.signale, banni: g.banni } satisfies Gens);
  else await effacer(supabase, `gens/${id}.json`);
}
