/**
 * 🍽️ « MES PROS » — LE SERVEUR (`docs/univers/mes-pros.md`). La forme et les règles : `mes-pros.ts`.
 *
 * Rangé chez le pro, dans le seau privé, sous `serie-pro/<commerce>/tables/` :
 *   · `tables.json` : ses menus envoyés, les derniers d'abord, et à qui (le pro seul y écrit) ;
 *   · `<menu>/plat.jpg`, `<menu>/menu.jpg` : ses deux photos ;
 *   · `<menu>/r/<carnet>.json` : la réponse d'un client (un fichier chacun : deux clients à la fois ne s'écrasent pas) ;
 *   · `<menu>/h/<heure>.json` : ⏰ (métiers à rendez-vous) qui a cette heure ; le fichier ne se crée qu'une fois, donc une seule personne ;
 *   · `pro-<empreinte>.webp` : son Mini-moi au plus juste, pour l'asseoir au bord du comptoir.
 * Rien ne s'écrit chez les clients : leur Messages lit les menus des pros à qui ils ont dit oui.
 *
 * 🤝 Qui peut écrire à qui : seulement un pro chez qui il a laissé son avis ET à qui il a dit oui (la case de son avis, ou l'interrupteur de
 * « Mes pros »). Un pro ne voit que ceux-là, et aucun client ne voit jamais qui d'autre a reçu le menu ou pris une heure.
 */
import { createHash } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import { GROUPES, HEURE, HEURES_MAX, PLATS_MAX, PLAT_MAX, PRIX_MAX, TABLES_PAR_JOUR, estService, finDe, heuresDe, heureEnMots, heuresLibres, joursPossibles, menuDeQuand, nomDuJour, onYMange, prixEnMots, quandPossibles, surRendezVous, type ClientDuPro, type Groupe, type MesPros, type MesTables, type Plat, type Quand, type TableEnvoyee, type TableRecue } from "./mes-pros";
import { SEAU_FIGURINES, depotDans, ecrireJson, lireJson, signer } from "./ma-figurine-serveur";
import { ID_MINI, type Carnet } from "./mini-clikme";
import { dossier, lireCarnet, nouvelId } from "./mini-clikme-serveur";
import { apres, prevenirMini } from "./mini-notif-serveur";
import { MAIL_FROM } from "@/lib/site-internet/ville-mail";
import { motInterdit } from "./mots-interdits";
import { dossierPerso, lireSerie, photoDe } from "./serie-pro-serveur";
import type { Serie } from "./serie-pro";
import type { AvisClient } from "./serie-pro-avis";
import { avisDuClientParId, direSesPros, lesAvis } from "./serie-pro-avis-serveur";
import { lireEmailPro } from "./serie-pro-lien-serveur";
import { court } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
type Table = { id: string; le: string; quand: Quand; plats: Plat[]; menu: boolean; /** son Mini-moi ce jour-là */ pro: string; /** les carnets qui l'ont reçu */ a: string[]; complet?: boolean };
type Reponse = { vue?: string; heure?: string; le?: string };
const ID_TABLE = /^[a-f0-9]{12}$/;
/** Au-delà, les photos des plus anciens s'en vont. */
const TABLES_GARDEES = 12;
const CLIENTS_MAX = 1000;
const TROIS_MOIS = 90 * 86_400_000;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const racine = (site: string) => `serie-pro/${site}/tables`;
const ditOui = (a: AvisClient) => !a.stop && (a.pros ?? a.contact?.cadeaux ?? false);

const lireTables = async (supabase: Supabase, site: string): Promise<Table[]> => (await lireJson<{ tables: Table[] }>(supabase, `${racine(site)}/tables.json`)).tables ?? [];
const cheminReponse = (site: string, table: string, carnet: string) => `${racine(site)}/${table}/r/${carnet}.json`;
// ⏰ une heure, une personne
const dossierHeures = (site: string, table: string) => `${racine(site)}/${table}/h`;
const cheminHeure = (site: string, table: string, heure: string) => `${dossierHeures(site, table)}/${heure.replace(":", "")}.json`;
/** Vide : c'est le pro qui l'a fermée. */
type Prise = { carnet: string };
/** Celles qui sont prises, sans dire par qui. */
async function heuresPrises(supabase: Supabase, site: string, t: Table): Promise<string[]> {
  if (!t.quand.heures) return [];
  const noms = await depotDans(supabase, dossierHeures(site, t.id)).lister();
  return t.quand.heures.filter((h) => noms.includes(`${h.replace(":", "")}.json`));
}
/** Vrai : elle est à lui (elle l'était déjà, ou personne ne l'avait). */
async function prendreHeure(supabase: Supabase, site: string, t: Table, heure: string, carnet: string): Promise<boolean> {
  const chemin = cheminHeure(site, t.id, heure);
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(chemin, Buffer.from(JSON.stringify({ carnet } satisfies Prise)), { contentType: "application/json", upsert: false });
  return !error || (await lireJson<Prise>(supabase, chemin)).carnet === carnet;
}
/** Il la rend (seulement si elle est à lui). */
async function rendreHeure(supabase: Supabase, site: string, t: Table, heure: string, carnet: string): Promise<void> {
  const chemin = cheminHeure(site, t.id, heure);
  if ((await lireJson<Prise>(supabase, chemin)).carnet === carnet) await supabase.storage.from(SEAU_FIGURINES).remove([chemin]);
}
const ouverte = (t: Table, d = new Date()) => finDe(t.quand) > d;

// ─── le pro : à qui, et quoi ─────────────────────────────────────────────────────────────────────────────────────────────

/** Ses clients qui ont gardé leur Mini-moi et lui ont dit oui, une fois chacun. */
async function sesClients(supabase: Supabase, site: string): Promise<{ carnet: Carnet; groupes: Groupe[] }[]> {
  const avis = (await lesAvis(supabase, site, CLIENTS_MAX)).filter((a) => a.carnet);
  const parCarnet = new Map<string, AvisClient[]>();
  for (const a of avis) parCarnet.set(a.carnet!, [...(parCarnet.get(a.carnet!) ?? []), a]);
  const lus = await Promise.all(
    [...parCarnet].map(async ([id, siens]) => {
      if (!siens.some(ditOui)) return null;
      const carnet = await lireCarnet(supabase, id);
      if (!carnet || carnet.billet?.dort || !carnet.roles[carnet.role]) return null;
      const venues = [...siens.map((a) => a.cree), ...(carnet.retours ?? []).filter((r) => r.site === site).map((r) => r.le)].map((x) => Date.parse(x));
      const [premiere, derniere] = [Math.min(...venues), Math.max(...venues)];
      const groupes = GROUPES.map((g) => g.cle).filter((g) => (g === "habitues" ? venues.length > 1 : g === "nouveaux" ? Date.now() - premiere < 30 * 86_400_000 : Date.now() - derniere > TROIS_MOIS));
      return { carnet, groupes };
    }),
  );
  return lus.filter((x) => x !== null).sort((a, b) => a.carnet.prenom.localeCompare(b.carnet.prenom, "fr"));
}
const imageDe = (supabase: Supabase, c: Carnet) => signer(supabase, `${dossier(c.id)}/roles/${c.role}/mini.webp`, 86_400).catch(() => "");

/** Le Mini-moi du patron, les bords vides retirés (refait seulement quand il a changé). Vide : il n'est pas encore prêt. */
async function sonMiniMoi(supabase: Supabase, site: string, serie: Serie): Promise<string> {
  const patron = serie.personnages.find((p) => p.role === "patron");
  const image = patron ? await depotDans(supabase, dossierPerso(site, patron.id)).lire("assis.webp").catch(() => null) : null;
  if (!image) return "";
  const nom = `pro-${createHash("sha1").update(image).digest("hex").slice(0, 10)}.webp`;
  const d = depotDans(supabase, racine(site));
  if ((await d.lister()).includes(nom)) return nom;
  const juste = await sharp(image).ensureAlpha().trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 12 }).webp({ quality: 88 }).toBuffer();
  return (await d.ecrire(nom, juste, "image/webp")) ? nom : "";
}

/** 🔁 Le même, signé, pour l'onglet « Troc » de ses voisins. Vide : il n'a pas encore de Mini-moi. */
export async function miniMoiDuPro(supabase: Supabase, site: string): Promise<string> {
  const serie = await lireSerie(supabase, site).catch(() => null);
  const nom = serie ? await sonMiniMoi(supabase, site, serie).catch(() => "") : "";
  return nom ? signer(supabase, `${racine(site)}/${nom}`, 86_400).catch(() => "") : "";
}

async function tableEnvoyee(supabase: Supabase, site: string, t: Table): Promise<TableEnvoyee> {
  const d = `${racine(site)}/${t.id}`;
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(`${d}/r`, { limit: CLIENTS_MAX });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name).replace(/\.json$/, "")).filter((x) => t.a.includes(x));
  const [prises, plat, menu, reponses] = await Promise.all([
    heuresPrises(supabase, site, t),
    t.quand.heures ? "" : signer(supabase, `${d}/plat.jpg`, 86_400).catch(() => ""),
    t.menu ? signer(supabase, `${d}/menu.jpg`, 86_400).catch(() => "") : "",
    Promise.all(
      ids.map(async (id) => {
        const r = await lireJson<Reponse>(supabase, cheminReponse(site, t.id, id));
        const c = r.heure ? await lireCarnet(supabase, id) : null;
        return c ? { prenom: c.prenom, image: await imageDe(supabase, c), heure: r.heure!, le: r.le ?? "" } : null;
      }),
    ),
  ]);
  const viennent = reponses.filter((x) => x !== null).sort((a, b) => a.heure.localeCompare(b.heure) || a.le.localeCompare(b.le));
  return { id: t.id, le: t.le, quand: t.quand, plats: t.plats, plat, menu, complet: t.complet === true, envoyes: t.a.length, ouverts: ids.length, viennent: viennent.map(({ prenom, image, heure }) => ({ prenom, image, heure })), fermees: prises.filter((h) => !viennent.some((v) => v.heure === h)) };
}
/** Ses menus encore ouverts, et qui vient. */
export async function tablesDuPro(supabase: Supabase, site: string): Promise<TableEnvoyee[]> {
  return Promise.all((await lireTables(supabase, site)).filter((t) => ouverte(t)).map((t) => tableEnvoyee(supabase, site, t)));
}
export async function mesTables(supabase: Supabase, site: string, serie: Serie): Promise<MesTables> {
  const [pro, clients, tables] = await Promise.all([sonMiniMoi(supabase, site, serie), sesClients(supabase, site), tablesDuPro(supabase, site)]);
  return {
    pro: pro ? await signer(supabase, `${racine(site)}/${pro}`, 86_400).catch(() => "") : "",
    clients: await Promise.all(clients.map(async ({ carnet, groupes }): Promise<ClientDuPro> => ({ id: carnet.id, prenom: carnet.prenom, image: await imageDe(supabase, carnet), groupes }))),
    tables,
  };
}

const enPhoto = (b: Buffer, cote: number) => sharp(b).rotate().resize(cote, cote, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 84 }).toBuffer().catch(() => null);
type Pose = { quand: Quand; plats: Plat[]; plat: Buffer | null; menu: Buffer | null };
/** ⏰ Ses heures libres : un jour, une à six heures encore devant nous. */
function lesHeures(v: unknown): Resultat<Pose> {
  const q = (v ?? {}) as Partial<Quand>;
  const jour = joursPossibles().find((j) => j === q.jour);
  if (!jour) return { erreur: "Quel jour ?", statut: 400 };
  const heures = [...new Set((Array.isArray(q.heures) ? q.heures : []).map(s))].filter((h) => HEURE.test(h)).sort();
  if (!heures.length || heures.length > HEURES_MAX) return { erreur: "Choisis une à six heures.", statut: 400 };
  // (le service ne sert qu'aux menus)
  const quand: Quand = { jour, service: "midi", heures };
  if (heuresLibres(quand).length < heures.length) return { erreur: "Une de ces heures est déjà passée.", statut: 409 };
  return { quand, plats: [], plat: null, menu: null };
}
/** 🍽️ Son menu : la photo du plat, celle du menu s'il veut, et les prix. */
async function leMenu(o: { plat: unknown; menu: unknown; plats: unknown; quand: unknown }): Promise<Resultat<Pose>> {
  const q = (o.quand ?? {}) as Partial<Quand>;
  const quand = quandPossibles().find((x) => x.jour === q.jour && estService(q.service) && x.service === q.service);
  if (!quand) return { erreur: "Ce service est déjà fini. Choisis-en un autre.", statut: 409 };
  const plats = (Array.isArray(o.plats) ? o.plats : [])
    .slice(0, PLATS_MAX)
    .map((x: Partial<Plat> | null) => ({ nom: court(x?.nom, PLAT_MAX), prix: prixEnMots(court(x?.prix, PRIX_MAX)) }))
    .filter((x) => x.nom);
  if (plats.some((x) => motInterdit(`${x.nom} ${x.prix}`))) return { erreur: "Pas ce mot-là sur ton menu.", statut: 400 };
  const recue = photoDe(o.plat);
  const plat = recue && (await enPhoto(recue, 1280));
  if (!plat) return { erreur: "Il faut la photo de ton plat du jour.", statut: 400 };
  const recu = o.menu ? photoDe(o.menu) : null;
  const menu = recu && (await enPhoto(recu, 1600));
  if (o.menu && !menu) return { erreur: "La photo de ton menu n’est pas arrivée. Réessaie.", statut: 400 };
  return { quand: { jour: quand.jour, service: quand.service }, plats, plat, menu: menu || null };
}
/** 📨 Il pose son menu, et l'envoie à ceux qu'il a cochés (jamais à quelqu'un qui n'a pas dit oui, même demandé). */
export async function envoyerTable(supabase: Supabase, site: string, serie: Serie, o: { plat: unknown; menu: unknown; plats: unknown; quand: unknown; clients: unknown }): Promise<Resultat<{ ok: true }>> {
  const rdv = surRendezVous(serie.commerce.metier);
  if (!rdv && !onYMange(serie.commerce.metier)) return { erreur: "Ce n’est pas encore ouvert pour ton métier.", statut: 409 };
  const pose = rdv ? lesHeures(o.quand) : await leMenu(o);
  if ("erreur" in pose) return pose;
  const { quand, plats, plat, menu } = pose;
  const demandes = new Set((Array.isArray(o.clients) ? o.clients : []).map(s));
  const a = (await sesClients(supabase, site)).map((x) => x.carnet.id).filter((id) => demandes.has(id));
  if (!a.length) return { erreur: "Choisis au moins un client.", statut: 400 };
  const pro = await sonMiniMoi(supabase, site, serie);
  if (!pro) return { erreur: "Ton Mini-moi n’est pas encore prêt.", statut: 409 };
  const avant = await lireTables(supabase, site);
  const le = new Date();
  if (avant.filter((t) => jourParis(new Date(t.le)) === jourParis(le)).length >= TABLES_PAR_JOUR) return { erreur: "Deux envois par jour, c’est le maximum. Reviens demain !", statut: 429 };
  const t: Table = { id: nouvelId(12), le: le.toISOString(), quand, plats, menu: Boolean(menu), pro, a };
  const d = depotDans(supabase, `${racine(site)}/${t.id}`);
  const ecrits = await Promise.all([plat ? d.ecrire("plat.jpg", plat, "image/jpeg") : true, menu ? d.ecrire("menu.jpg", menu, "image/jpeg") : true]);
  const tables = [t, ...avant];
  if (ecrits.includes(false) || !(await ecrireJson(supabase, `${racine(site)}/tables.json`, { tables: tables.slice(0, TABLES_GARDEES) }))) throw new Error("menu refusé par le stockage");
  apres(async () => {
    for (const vieux of tables.slice(TABLES_GARDEES)) await effacerTable(supabase, site, vieux);
    // (🤫 un rendez-vous se lit sur un écran verrouillé, devant n'importe qui : ni le nom, ni le métier)
    const n = rdv ? { titre: "Mes pros", corps: `Des heures libres t’attendent, ${nomDuJour(t.quand.jour).toLowerCase()}`, url: `/m#pro-${t.id}`, tag: `pro-${site}` } : { titre: serie.commerce.nom, corps: `Son menu ${menuDeQuand(t.quand)} t’attend`, url: `/m#pro-${t.id}`, tag: `pro-${site}` };
    // (par vingt : huit cents téléphones d'un coup, c'est trop pour une seule fonction)
    for (let i = 0; i < a.length; i += 20) await Promise.all(a.slice(i, i + 20).map((id) => prevenirMini(supabase, id, n).catch(() => undefined)));
  });
  return { ok: true };
}
async function effacerTable(supabase: Supabase, site: string, t: Table): Promise<void> {
  const d = `${racine(site)}/${t.id}`;
  await supabase.storage.from(SEAU_FIGURINES).remove([`${d}/plat.jpg`, `${d}/menu.jpg`, ...t.a.map((id) => `${d}/r/${id}.json`), ...(t.quand.heures ?? []).map((h) => cheminHeure(site, t.id, h))]);
}
/** « C'est complet » : plus personne ne peut prendre d'heure (ceux qui viennent viennent). */
export async function direComplet(supabase: Supabase, site: string, id: unknown, complet: boolean): Promise<void> {
  const tables = await lireTables(supabase, site);
  if (!tables.some((t) => t.id === id)) return;
  if (!(await ecrireJson(supabase, `${racine(site)}/tables.json`, { tables: tables.map((t) => (t.id === id ? { ...t, complet } : t)) }))) throw new Error("menu refusé par le stockage");
}

/** ⏰ Il ferme une heure (prise au téléphone), ou la rouvre. Celle d'un client reste à son client. */
export async function fermerHeure(supabase: Supabase, site: string, id: unknown, heure: unknown, fermer: boolean): Promise<Resultat<{ ok: true }>> {
  const t = (await lireTables(supabase, site)).find((x) => x.id === id);
  const h = t?.quand.heures?.find((x) => x === heure);
  if (!t || !h) return { erreur: "Cette heure n’est plus là.", statut: 410 };
  if (!fermer) await rendreHeure(supabase, site, t, h, "");
  else if (!(await prendreHeure(supabase, site, t, h, ""))) return { erreur: "Un client vient de la prendre.", statut: 409 };
  return { ok: true };
}
/** 📮 Quelqu'un prend une heure, ou la rend : un e-mail au pro, s'il a donné le sien (son écran est rarement ouvert). */
async function direAuPro(supabase: Supabase, site: string, prenom: string, jour: string, avant: string, heure: string): Promise<void> {
  const [to, cle] = [await lireEmailPro(supabase, site), s(process.env.RESEND_API_KEY)];
  if (!to || !cle) return;
  const quand = nomDuJour(jour).toLowerCase();
  const mot = !heure ? `${prenom} annule ${heureEnMots(avant)}, ${quand}` : avant ? `${prenom} passe de ${heureEnMots(avant)} à ${heureEnMots(heure)}, ${quand}` : `${prenom} prend ${heureEnMots(heure)}, ${quand}`;
  const { Resend } = await import("resend");
  const { error } = await new Resend(cle).emails.send({ from: MAIL_FROM, to, subject: mot, text: `${mot}.\n\nTout est dans ta série : Mes heures libres.` });
  if (error) throw new Error(error.message);
}

// ─── le client : ce qu'il reçoit, ce qu'il répond ────────────────────────────────────────────────────────────────────────

type Chez = { site: string; avis: AvisClient[]; serie: Serie };
/** Les pros chez qui il est allé (le dernier d'abord). */
async function sesPros(supabase: Supabase, c: Carnet): Promise<Chez[]> {
  const sites = [...new Set([...c.commerces].reverse().map((x) => x.site))];
  const lus = await Promise.all(
    sites.map(async (site): Promise<Chez | null> => {
      const [serie, ...avis] = await Promise.all([lireSerie(supabase, site), ...c.commerces.filter((x) => x.site === site).map((x) => avisDuClientParId(supabase, site, x.avis))]);
      const siens = avis.filter((a) => a !== null && a.carnet === c.id) as AvisClient[];
      return serie && siens.length ? { site, serie, avis: siens } : null;
    }),
  );
  return lus.filter((x) => x !== null);
}
const sesTables = async (supabase: Supabase, c: Carnet, p: Chez) => (p.avis.some(ditOui) ? (await lireTables(supabase, p.site)).filter((t) => t.a.includes(c.id) && ouverte(t)) : []);

export async function prosPublics(supabase: Supabase, c: Carnet): Promise<MesPros> {
  const pros = await sesPros(supabase, c);
  const tables = await Promise.all(
    pros.map(async (p) =>
      Promise.all(
        (await sesTables(supabase, c, p)).map(async (t): Promise<TableRecue> => {
          const d = `${racine(p.site)}/${t.id}`;
          const [prises, plat, menu, pro, r] = await Promise.all([heuresPrises(supabase, p.site, t), t.quand.heures ? "" : signer(supabase, `${d}/plat.jpg`, 86_400).catch(() => ""), t.menu ? signer(supabase, `${d}/menu.jpg`, 86_400).catch(() => "") : "", signer(supabase, `${racine(p.site)}/${t.pro}`, 86_400).catch(() => ""), lireJson<Reponse>(supabase, cheminReponse(p.site, t.id, c.id))]);
          return { id: t.id, commerce: p.serie.commerce.nom, metier: p.serie.commerce.metier, quand: t.quand, le: t.le, plats: t.plats, plat, menu, pro, neuf: !r.vue, heure: r.heure ?? "", prises: prises.filter((h) => h !== r.heure), complet: t.complet === true };
        }),
      ),
    ),
  );
  return {
    pros: pros.map((p) => ({ cle: p.avis[0].id, nom: p.serie.commerce.nom, metier: p.serie.commerce.metier, oui: p.avis.some(ditOui) })),
    tables: tables.flat().sort((a, b) => b.le.localeCompare(a.le)),
  };
}

/** 🍽️ Il a levé la cloche ; ou il prend une heure (vide : finalement, il ne vient pas). */
export async function repondreTable(supabase: Supabase, c: Carnet, id: unknown, heure?: unknown): Promise<Resultat<{ ok: true }>> {
  if (!ID_TABLE.test(s(id)) || !ID_MINI.test(c.id)) return { erreur: "Ce menu n’est plus là.", statut: 410 };
  for (const p of await sesPros(supabase, c)) {
    const t = (await sesTables(supabase, c, p)).find((x) => x.id === id);
    if (!t) continue;
    const chemin = cheminReponse(p.site, t.id, c.id);
    const r = await lireJson<Reponse>(supabase, chemin);
    const le = new Date().toISOString();
    if (heure === undefined) {
      if (r.vue) return { ok: true };
    } else if (heure) {
      if (!heuresDe(t.quand).includes(s(heure))) return { erreur: "Quelle heure ?", statut: 400 };
      if (t.complet) return { erreur: `${p.serie.commerce.nom} est complet.`, statut: 409 };
      if (!heuresLibres(t.quand).includes(s(heure))) return { erreur: "Cette heure est déjà passée.", statut: 409 };
    }
    const rdv = heure !== undefined && t.quand.heures;
    if (rdv && heure && !(await prendreHeure(supabase, p.site, t, s(heure), c.id))) return { erreur: "Quelqu’un vient de prendre cette heure.", statut: 409 };
    if (!(await ecrireJson(supabase, chemin, { ...r, vue: r.vue ?? le, ...(heure === undefined ? {} : { heure: s(heure), le }) } satisfies Reponse))) throw new Error("réponse refusée par le stockage");
    if (rdv && r.heure !== s(heure)) {
      if (r.heure) await rendreHeure(supabase, p.site, t, r.heure, c.id);
      if (r.heure || heure) apres(() => direAuPro(supabase, p.site, c.prenom, t.quand.jour, r.heure ?? "", s(heure)));
    }
    return { ok: true };
  }
  return { erreur: "Ce menu n’est plus là.", statut: 410 };
}
/** 🤝 « Qui peut m'écrire ? » */
export async function choisirPro(supabase: Supabase, c: Carnet, cle: unknown, oui: boolean): Promise<Resultat<{ ok: true }>> {
  const p = (await sesPros(supabase, c)).find((x) => x.avis[0].id === cle);
  if (!p) return { erreur: "Ce pro n’est plus là.", statut: 410 };
  for (const a of p.avis) await direSesPros(supabase, p.site, a, oui);
  return { ok: true };
}
/** 🗑️ « Tout effacer » : ses réponses aussi. */
export async function oublierPros(supabase: Supabase, c: Carnet): Promise<void> {
  for (const site of new Set(c.commerces.map((x) => x.site))) {
    const recues = (await lireTables(supabase, site)).filter((t) => t.a.includes(c.id));
    for (const t of recues.filter((x) => x.quand.heures)) {
      const { heure } = await lireJson<Reponse>(supabase, cheminReponse(site, t.id, c.id));
      if (heure) await rendreHeure(supabase, site, t, heure, c.id);
    }
    const siennes = recues.map((t) => cheminReponse(site, t.id, c.id));
    if (siennes.length) await supabase.storage.from(SEAU_FIGURINES).remove(siennes);
  }
}
