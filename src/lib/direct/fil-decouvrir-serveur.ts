/**
 * 🎞️ DÉCOUVRIR, LE FIL « DE PIÈCE EN PIÈCE », CÔTÉ SERVEUR (le lot F1, 23 novembre 2026 ; `fil-decouvrir.ts`,
 * `docs/univers/fil.md`). Rien de nouveau n'est rangé : le fil lit ce qui existe déjà.
 *
 * - 🛋️ les salons où il y a quelqu'un d'autre que lui, en ce moment (`salonsEnDirect`) ;
 * - 📍 les figurines posées dans Autour, dans sa ville (les plus récentes, pas les siennes), assises avec leur mot ;
 * - ☀️ l'humeur du jour de ses proches (ceux à qui il parle), leur figurine qui en fait la tête ;
 * - sa figurine à lui, avec la tête de son humeur : elle est au bord de chaque pièce ;
 * - ce qui l'attend ailleurs : une invitation devant la télé d'un proche, des demandes de proche ;
 * - 🏡 (lot F2) les maisons ouvertes de ceux de son âge qui partagent une de ses passions (`maisonsPourLeFil`) ;
 * - 🎬 (lot F3) les séances en cours chez ses proches (`seancesDesProches`) ;
 * - 🧭 (lot F4) l'ordre (`ordreDuFil`) : ses proches en direct (leurs séances, les salons où ils sont), l'humeur de ses
 *   proches, ses passions, les maisons, Autour, les autres salons, puis ceux sans personne ; jamais deux fois de suite ;
 * - 🎁🚪 (lot F2) la surprise d'une visite qui l'attend dans « Messages » (un cadeau, quelqu'un qui a frappé) ;
 * - 🪑 à la fin, tous les autres salons, sans personne en ce moment (ses passions, la musique, le reste), avec ce qui s'y
 *   est dit aujourd'hui : on peut s'y asseoir le premier sans passer par « Tous les salons ».
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { ornementsDe } from "./ornements-serveur";
import type { Habitant } from "./habitant";
import { salonsOuverts } from "./interrupteurs-serveur";
import { mesDemandes, mesInvitations, salonsEnDirect, seancesDesProches } from "./salons-ouverts-serveur";
import { carteDesFigurines, figurinesDuLieu } from "./autour-serveur";
import { lireLigne, prenomDe, prochesDe, saFigurineSignee } from "./ma-figurine-serveur";
import { humeurDuJour, poserProfil, qui8, seParlent } from "./talkie-serveur";
import { figurineDeLaMaison, teteDeLaMaison } from "./ma-maison-serveur";
import { pancarteDe } from "./mon-double-serveur";
import { humeurDe } from "./rituel";
import { prochaineDuFil } from "./groupes-serveur";
import { lirePassions } from "./passions-serveur";
import { estDouce } from "./humeur-reponse";
import { maisonsPourLeFil, mesVisites } from "./visites-serveur";
import { themeDe } from "./decouvrir";
import { bonjourDe } from "./bonjour-serveur";
import type { AutourDesVideos, ReactionDuMoment } from "./fil-videos";
import { QUOI_DE_NEUF_MAX, ordreDuFil, type AutourFil, type FilVue, type MaisonFil, type QuoiDeNeufFil, type PieceFil, type ProcheHumeurFil, type SalonFil, type SeanceFil, type SilhouetteFil } from "./fil-decouvrir";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

/**
 * Sa figurine telle que le fil la montre : sa tête du jour (✨ choisie dans « Ma figurine », sinon celle de son humeur)
 * posée sur son corps, sinon sa figurine assise ; ✨ et sa pancarte, s'il en a une.
 */
export async function silhouetteDuFil(supabase: Supabase, h: string): Promise<SilhouetteFil | null> {
  const [tete, assise, pancarte, ornements] = await Promise.all([teteDeLaMaison(supabase, h).catch(() => null), figurineDeLaMaison(supabase, h).catch(() => null), pancarteDe(supabase, h).catch(() => ""), ornementsDe(supabase, h).catch(() => null)]);
  const p = { ...(pancarte ? { pancarte } : {}), ...(ornements ? { ornements } : {}) };
  if (tete) return { tete: tete.src, corps: { src: tete.corps, ratio: tete.ratio, boite: tete.boite }, ...(tete.parle ? { parle: tete.parle } : {}), ...p };
  const image = assise?.src || (await saFigurineSignee(supabase, h).catch(() => ""));
  return image ? { tete: image, image, ...p } : null;
}

/** ☀️ Ses proches (ceux à qui il parle) qui ont dit leur humeur aujourd'hui — les plus doux d'abord : on leur répond. */
async function humeursDesProches(supabase: Supabase, moi: Habitant, max = 4): Promise<ProcheHumeurFil[]> {
  const miens = [...(await prochesDe(supabase, moi.id))].filter((h) => h !== moi.id).slice(0, 30);
  const vus = await Promise.all(
    miens.map(async (h): Promise<ProcheHumeurFil | null> => {
      const [humeur, parlent] = await Promise.all([humeurDuJour(supabase, h).catch(() => null), seParlent(supabase, moi.id, h).catch(() => false)]);
      const v = humeur && parlent ? humeurDe(humeur) : null;
      if (!humeur || !v) return null;
      const [cle, ligne, figurine] = await Promise.all([poserProfil(supabase, h), lireLigne(supabase, h).catch(() => ({ ligne: null })), silhouetteDuFil(supabase, h)]);
      if (!figurine) return null;
      return { cle, prenom: s(ligne.ligne?.prenom) || "Ton proche", humeur, emoji: v.emoji, nom: v.court, doux: estDouce(humeur), figurine };
    }),
  );
  return vus.filter((x): x is ProcheHumeurFil => Boolean(x)).sort((a, b) => Number(b.doux) - Number(a.doux)).slice(0, max);
}

/** 📍 Les figurines posées dans sa ville (les plus récentes, pas les siennes), assises : deux au plus. */
async function poseesAutour(supabase: Supabase, moi: Habitant): Promise<AutourFil[]> {
  const ville = moi.villeSlug;
  if (!ville) return [];
  const carte = await carteDesFigurines(supabase, ville, moi);
  const recentes = carte.derniers.filter((f) => !f.moi).slice(0, 2);
  const vues = await Promise.all(
    recentes.map(async (f): Promise<AutourFil | null> => {
      const lieu = await figurinesDuLieu(supabase, ville, f.lieu, moi);
      const assise = lieu.figurines.find((x) => x.id === f.id) ?? f;
      return lieu.lieu ? { sorte: "autour", lieu: f.lieu, nomLieu: lieu.lieu.nom, figurine: assise } : null;
    }),
  );
  return vues.filter((x): x is AutourFil => Boolean(x));
}

/** 🏡 (lot F2) Les maisons ouvertes pour lui, avec la figurine de chacun (sans figurine, la maison ne vient pas). */
async function maisonsOuvertes(supabase: Supabase, moi: Habitant): Promise<MaisonFil[]> {
  const maisons = await maisonsPourLeFil(supabase, moi.id);
  const vues = await Promise.all(
    maisons.map(async (m): Promise<MaisonFil | null> => {
      const [[figurine, bonjour], t] = [await Promise.all([silhouetteDuFil(supabase, m.h).catch(() => null), bonjourDe(supabase, m.h).catch(() => null)]), themeDe(m.passion)];
      if (!figurine || !t) return null;
      return { sorte: "maison", cle: m.cle, prenom: m.prenom, image: m.image, figurine, passion: { e: t.e, nom: t.nom, court: t.court, id: t.id }, ...(m.coucou ? { coucou: m.coucou } : {}), ...(bonjour ? { bonjour: bonjour.src } : {}) };
    }),
  );
  return vues.filter((x): x is MaisonFil => Boolean(x));
}

/** 🎁🚪 (lot F2) La surprise d'une visite qui l'attend : un cadeau à ouvrir d'abord, sinon quelqu'un qui a frappé. */
async function surpriseDeVisite(supabase: Supabase, moi: Habitant): Promise<FilVue["surprise"]> {
  const v = await mesVisites(supabase, moi.id);
  const cadeau = v?.enAttente[0];
  if (cadeau) return { genre: "cadeau", prenom: cadeau.de };
  const toc = v?.passes.find((x) => x.nouveau && !x.ignore);
  return toc ? { genre: "toc", prenom: toc.prenom } : undefined;
}

/** 🧭 (lot F4) Ses proches (des deux côtés) qui sont dans ces salons en ce moment : leurs identifiants courts. */
async function prochesDansLesSalons(supabase: Supabase, moi: Habitant, salons: SalonFil[]): Promise<Set<string>> {
  const ici = new Set(salons.flatMap((x) => x.presents.map((p) => p.q)));
  if (!ici.size) return new Set();
  const miens = [...(await prochesDe(supabase, moi.id))].filter((h) => h !== moi.id && ici.has(qui8(h))).slice(0, 30);
  const parlent = await Promise.all(miens.map((h) => seParlent(supabase, moi.id, h).catch(() => false)));
  return new Set(miens.filter((_, i) => parlent[i]).map(qui8));
}

/**
 * 🧭 (lot FV4, 29 novembre 2026) Ce qui vit autour des vidéos du nouveau fil (`AutourDesVideos`, dans `fil-videos.ts`) :
 * « Quoi de neuf ? », la surprise d'une visite, les séances de ses proches, un rendez-vous de Mes groupes. Les mêmes
 * lectures que le fil « de pièce en pièce », sans les salons ni Autour.
 */
export async function autourDesVideos(supabase: Supabase, moi: Habitant): Promise<AutourDesVideos> {
  const [figurine, mienne, humeurs, maisons, surprise, seances, rdv, reactions, debats, duel] = await Promise.all([
    silhouetteDuFil(supabase, moi.id).catch(() => null),
    humeurDuJour(supabase, moi.id).catch(() => null),
    humeursDesProches(supabase, moi, QUOI_DE_NEUF_MAX).catch(() => [] as ProcheHumeurFil[]),
    maisonsOuvertes(supabase, moi).catch(() => [] as MaisonFil[]),
    surpriseDeVisite(supabase, moi).catch(() => undefined),
    seancesDesProches(supabase, moi).catch(() => [] as SeanceFil[]),
    lirePassions(supabase, moi.id)
      .catch(() => null)
      .then((p) => prochaineDuFil(supabase, moi, (p?.passions ?? []).map(String)))
      .catch(() => null),
    // (☀️ 30 novembre 2026 : en haut de « Quoi de neuf ? », les réactions du moment)
    import("./fil-videos-serveur").then((x) => x.reactionsDuMoment(supabase, moi)).catch(() => [] as ReactionDuMoment[]),
    // (⚔️ phase 3, lot E2 : les débats terminés hier, sur une vidéo que j'ai vue)
    import("./fil-videos-serveur").then((x) => x.debatsDuFil(supabase, moi)).catch(() => []),
    // (⚔️ lot D3c de « Découvrir simplifié » : le duel du moment)
    import("./fil-videos-serveur").then((x) => x.duelDuMomentDuFil(supabase, moi)).catch(() => null),
  ]);
  const h = humeurDe(mienne);
  return {
    moi: figurine,
    reactions,
    quoiDeNeuf: { mienne: h ? { emoji: h.emoji, nom: h.court } : null, proches: humeurs, decouvrir: humeurs.length ? [] : maisons.slice(0, QUOI_DE_NEUF_MAX) },
    ...(surprise ? { surprise } : {}),
    seances,
    rdv: rdv ?? null,
    ...(debats.length ? { debats } : {}),
    ...(duel ? { duelDuMoment: duel } : {}),
  };
}

/**
 * 🙂 (30 novembre 2026, le propriétaire : « les humeurs, je les garderais dans Ma maison ») Les humeurs du jour de ses
 * proches — sinon des maisons ouvertes à découvrir —, et la sienne : l'ancien « Quoi de neuf ? », dans « Ma maison ».
 */
export async function humeursDuJourDeMesProches(supabase: Supabase, moi: Habitant): Promise<Pick<AutourDesVideos, "moi" | "quoiDeNeuf">> {
  const [figurine, mienne, humeurs, maisons] = await Promise.all([
    silhouetteDuFil(supabase, moi.id).catch(() => null),
    humeurDuJour(supabase, moi.id).catch(() => null),
    humeursDesProches(supabase, moi, QUOI_DE_NEUF_MAX).catch(() => [] as ProcheHumeurFil[]),
    maisonsOuvertes(supabase, moi).catch(() => [] as MaisonFil[]),
  ]);
  const h = humeurDe(mienne);
  return { moi: figurine, quoiDeNeuf: { mienne: h ? { emoji: h.emoji, nom: h.court } : null, proches: humeurs, decouvrir: humeurs.length ? [] : maisons.slice(0, QUOI_DE_NEUF_MAX) } };
}

/** 🎞️ Le fil : ses pièces, dans l'ordre (`ordreDuFil`, lot F4), et sa figurine. */
export async function filDecouvrir(supabase: Supabase, moi: Habitant): Promise<FilVue> {
  const ouverts = salonsOuverts();
  // ⚡ (27 novembre 2026, « tout prend trop de temps à s'ouvrir ») ce qui attendait la fin de tout le reste — la proposition
  // de ses groupes (après ses passions), ses proches dans les salons (après les salons) — part avec le reste.
  const directP = ouverts ? salonsEnDirect(supabase, moi).catch((): Awaited<ReturnType<typeof salonsEnDirect>> => ({ salons: [] })) : Promise.resolve<Awaited<ReturnType<typeof salonsEnDirect>>>({ salons: [] });
  const prochainP = lirePassions(supabase, moi.id)
    .catch(() => null)
    .then((p) => prochaineDuFil(supabase, moi, (p?.passions ?? []).map(String)))
    .catch(() => null);
  const prochesP = directP.then((d) => prochesDansLesSalons(supabase, moi, d.salons)).catch(() => new Set<string>());
  const [mienne, prenom, figurine, direct, autour, humeurs, invitations, demandes, maisons, surprise, seances, prochaine, proches] = await Promise.all([
    humeurDuJour(supabase, moi.id).catch(() => null),
    prenomDe(supabase, moi).catch(() => ""),
    silhouetteDuFil(supabase, moi.id),
    directP,
    poseesAutour(supabase, moi).catch(() => [] as AutourFil[]),
    humeursDesProches(supabase, moi, QUOI_DE_NEUF_MAX).catch(() => [] as ProcheHumeurFil[]),
    mesInvitations(supabase, moi).catch(() => []),
    ouverts ? mesDemandes(supabase, moi).catch(() => []) : Promise.resolve([]),
    maisonsOuvertes(supabase, moi).catch(() => [] as MaisonFil[]),
    surpriseDeVisite(supabase, moi).catch(() => undefined),
    seancesDesProches(supabase, moi).catch(() => [] as SeanceFil[]),
    prochainP,
    prochesP,
  ]);
  // (📣 Mes groupes, lot G2 : une proposition « On se retrouve ? », ses passions d'abord)
  const rdv: PieceFil[] = prochaine ? [{ sorte: "rdv", proposition: prochaine }] : [];
  const vivants = direct.salons
    .filter((x) => x.presents.length)
    .map((x): SalonFil => {
      const la = x.presents.filter((p) => proches.has(p.q)).map((p) => p.prenom);
      return la.length ? { ...x, proches: la } : x;
    });
  const vides = direct.salons.filter((x) => !x.presents.length);
  // (🧭 lot F4 : ses proches en direct — leurs séances, les salons où ils sont —, l'humeur de ses proches, ses passions,
  // les maisons, Autour, les autres salons ; puis ceux sans personne)
  const avecProches = vivants.filter((x) => x.proches);
  const passions = vivants.filter((x) => !x.proches && x.mien);
  const autres = vivants.filter((x) => !x.proches && !x.mien);
  // (☀️ 26 novembre 2026 : l'humeur du jour de ses proches a quitté le fil pour « Quoi de neuf ? », en haut — sans proche
  // qui l'a dite, ce sont les maisons ouvertes de ceux qui partagent une de ses passions)
  const h = humeurDe(mienne);
  // (27 novembre 2026 : toujours là, au moins « Ton humeur » — sans lui, d'un appareil à l'autre on ne le voyait pas)
  const quoiDeNeuf: QuoiDeNeufFil = { mienne: h ? { emoji: h.emoji, nom: h.court } : null, proches: humeurs, decouvrir: humeurs.length ? [] : maisons.slice(0, QUOI_DE_NEUF_MAX) };
  const groupes: PieceFil[][] = [seances, avecProches, passions, rdv, maisons, autour, autres, vides];
  const inv = invitations[0];
  return {
    moi: { prenom: prenom || "Toi", figurine },
    ...(direct.age ? { age: true as const } : {}),
    pieces: ordreDuFil(groupes),
    quoiDeNeuf,
    ...(inv ? { invitation: { cle: inv.cle, prenom: inv.prenom } } : {}),
    ...(demandes.length ? { demandes: demandes.length } : {}),
    ...(surprise ? { surprise } : {}),
  };
}
