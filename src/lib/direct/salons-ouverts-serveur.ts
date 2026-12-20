/**
 * 🛋️ LES SALONS OUVERTS, CÔTÉ SERVEUR — les lots D3 et D4 de Découvrir (`docs/univers/decouvrir.md`, section 18 ; les
 * règles : `salons-ouverts.ts`).
 *
 * Tout est rangé dans le seau, **un fichier par personne et par message** : personne n'écrit jamais le fichier d'un
 * autre, rien ne se perd quand deux écrivent en même temps.
 *
 * - `decouvrir/salons/<maison>/<thème>-<n>/presents/<q>.json` : qui est là (son prénom, sa figurine, sa place) ; sa date
 *   d'écriture dit quand on l'a vu (redite toutes les 30 s au plus) ; présent : vu depuis moins de 2 min 30.
 * - `decouvrir/salons/<maison>/<thème>-<n>/messages/<ms>-<q>-<x>.json` : un message (texte, réaction, geste) ; leur nom
 *   commence par l'heure, la liste les donne dans l'ordre ; effacés après 48 h.
 * - `decouvrir/signalements/<q>/<ms>-<q de l'auteur>.json` ; `decouvrir/exclus/<q>.json` (24 h hors des salons).
 * - `<habitant>/salons-caches.json` : ceux qu'il ne veut plus voir.
 *
 * `<maison>` : « adultes » ou « jeunes » (les 15-17 ans) — ils ne se croisent jamais. `<q>` : l'identifiant court de
 * quelqu'un (`qui8`) ; son compte n'est jamais montré.
 *
 * FICHIER SERVEUR.
 */
import { randomBytes } from "node:crypto";
import { ornementsDe } from "./ornements-serveur";
import { noterVusAuSalon } from "./journee-figurine-serveur";
import { bonjourDe } from "./bonjour-serveur";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { SEAU_FIGURINES, ajouterProche, ecrireJson, lireJson, prenomDe, prochesDe, telecharger } from "./ma-figurine-serveur";
import { hDeCle, poserProfil, qui8, seParlent } from "./talkie-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import type { ProcheDevantVideo, ReactionVideo } from "./reactions-video";
import { cheminMesSalons, figurineDeLaMaison, figurineDesSalles, teteDeLaMaison, lireSaPiece, sceneDeLaMaison, vignetteDeLaPiece, visibiliteDeLaMaison } from "./ma-maison-serveur";
import { gradinDuSalon } from "./salons-gradins-serveur";
import { gradinDuTheme, type GradinScene, type IdGradin } from "./salons-gradins";
import { ajouterChezMoi, poserSouvenirCommun } from "./etagere-serveur";
import { LIEN_REGARDER_MAX, PHRASES_REGARDER, SECONDES_ENSEMBLE, SOUVENIR_DIT_MS, TITRE_PAR_DEFAUT } from "./regarder-a-deux";
import { videoYouTube } from "./tele";
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { maTeleDuJour, maVideo } from "./tele-du-jour-serveur";
import { details, lireSelection } from "./selection-serveur";
import { expressionValide, type ExpressionVisage } from "./visage-essai";
import { figurineVivante } from "./expressions-figurine-serveur";
import { pancarteDe } from "./mon-double-serveur";
import type { FigurineVivante } from "./expressions-figurine";
import { lirePassions } from "./passions-serveur";
import { PIECES_DUO, type PieceDuo } from "./pieces-duo";
import type { ScenePiece } from "./ma-maison";
import { themeDe, type IdTheme } from "./decouvrir";
import { noterPresence } from "./groupes-journal-serveur";
import { cheminGroupe, dossierPassages, estMembre, groupeDuSalon, idGroupeValide, idSalonDuGroupe, themesDuGroupe, videosRetenues } from "./groupes-chemins-serveur";
import { themeDuJour } from "./groupes";
import { cleProfil } from "./autour-serveur";
import { jeuDuSalon } from "./jeux-salon-serveur";
import type { JeuVu } from "./jeux-salon";
import { PHRASES_PLATINE, estSalonMusique, reactionMusiqueDe, vueDeLaPlatine, type PlatineVue } from "./platine";
import { aimer as aimerMorceau, morceauPropose, platineAJour, proposer as proposerMorceau, retirer as retirerMorceau } from "./platine-serveur";
import { entrerDansLaSeance, noterDansLaSeance } from "./rattrapage-serveur";
import { cleDuRdv, ouValide } from "./rattrapage";
import { BULLES_FRAICHES_MS, PHRASES_FIL, TRACES_MS, type BulleFil, type MomentFil, type SalonFil, type SeanceFil } from "./fil-decouvrir";
import { momentDeReaction, motDuMoment } from "./grands-moments";
import { noterAimee } from "./fil-aimees-serveur";
import { noterALaSeconde } from "./frise-serveur";
import { oublier, souvenu } from "./memoire-courte";
import { lieuxAvecLignes, ecrireFicheIci, ecrireLigneIci, effacerFicheIci, effacerLignesAvant, fichesDesLieux, fichesIci, ligneIci, lignesIci, lireFicheIci, presentsParLieu } from "./salle-direct-serveur";
import {
  AIMES_POUR_ETAGERE,
  CONSERVE_MS,
  DEMANDES_PAR_JOUR,
  INVITATION_MS,
  INVITES_MAX,
  PLACES_SEANCE,
  EXCLUSION_MS,
  MOTIFS_SIGNALEMENT,
  PHRASES_SALONS,
  PLACES_SALON,
  SOMMEIL_MAX_MS,
  SOMMEIL_MIN_MS,
  type DormeurSalon,
  PRESENCE_MS,
  REDIRE_MS,
  SALONS,
  SPECTATEURS_AVANT,
  SIGNALEMENTS_FENETRE_MS,
  SIGNALEMENTS_SEUIL,
  TEXTE_SALON_MAX,
  gesteDe,
  idSalon,
  maisonDe,
  nomDuSalon,
  positionSeance,
  positionTele,
  reactionDe,
  refusDuMessage,
  salonDe,
  themesDesSalons,
  type CarteSalon,
  type DemandeProche,
  type DemandeRejoindre,
  type InvitationTele,
  type MaisonSalons,
  type MomentSalon,
  type TeleSeance,
  type MessageSalon,
  type PresentSalon,
  type VideoSalon,
  type VitrineSalon,
} from "./salons-ouverts";
import { canalDe, pinger } from "./canal-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T = object> = T & { error?: string; statut?: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

/** 🧭 (menu à 4, lot L3) deux proches réciproques s'assoient à la même table de Mes bandes, s'il reste une place */
const asseoirLesProches = (supabase: Supabase, nouveau: string, ami: string) => import("./bande-amis-serveur").then((m) => m.asseoirLesProches(supabase, nouveau, ami)).catch(() => "rien" as const);

// ─── les chemins ───
/** Une maison de salons ouverts, ou « prives » : les séances chez quelqu'un (lot D2). */
export type Lieu = MaisonSalons | "prives";
const base = (m: Lieu) => `decouvrir/salons/${m}`;
export const dossierSalon = (m: Lieu, id: string) => `${base(m)}/${id}`;
const dossierPresents = (m: Lieu, id: string) => `${dossierSalon(m, id)}/presents`;
const dossierMessages = (m: Lieu, id: string) => `${dossierSalon(m, id)}/messages`;
/** 😴 (26 novembre 2026) ceux qui sont partis avant la fin de la vidéo : leur figurine dort à sa place */
const dossierDorment = (m: Lieu, id: string) => `${dossierSalon(m, id)}/dorment`;
/** (où je dors : pour m'en aller tout de suite si j'entre dans un autre salon) */
const cheminOuJeDors = (h: string) => `${h}/salon-dort.json`;
const dossierSignalements = (q: string) => `decouvrir/signalements/${q}`;
const cheminExclu = (q: string) => `decouvrir/exclus/${q}.json`;
const cheminCaches = (h: string) => `${h}/salons-caches.json`;

/** La fiche de présence (dans le seau, jamais montrée telle quelle : elle porte son compte). */
type FichePresent = PresentSalon & { h: string; ecrits?: number[] };
type FicheMessage = MessageSalon & { h: string };
type Entree = { nom: string; ms: number };

/** Un dossier du seau : ses noms, et quand chacun a été écrit (les sous-dossiers n'ont pas de date). */
async function lister(supabase: Supabase, dossier: string, o: { limite?: number; recents?: boolean } = {}): Promise<Entree[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossier, { limit: o.limite ?? 100, sortBy: { column: "name", order: o.recents ? "desc" : "asc" } });
  return ((Array.isArray(data) ? data : []) as { name?: string; updated_at?: string | null; created_at?: string | null }[])
    .map((f) => ({ nom: s(f.name), ms: Date.parse(s(f.updated_at) || s(f.created_at)) || 0 }))
    .filter((f) => f.nom && f.nom !== ".emptyFolderPlaceholder");
}
const effacer = (supabase: Supabase, chemins: string[]) => (chemins.length ? supabase.storage.from(SEAU_FIGURINES).remove(chemins).then(() => undefined, () => undefined) : Promise.resolve());

// (🛋️ 2 décembre 2026, lot S5 : la fiche de chaque présent est une ligne de `clik_salle_presence` — le lieu est le
// dossier du salon — dès que la migration est appliquée ; ses fichiers `presents/<q>.json` en attendant)

/** Les présents d'un salon (vus depuis moins de 2 min 30) : leur `q` et quand on les a vus. */
export async function presentsFrais(supabase: Supabase, m: Lieu, id: string, maintenant = Date.now()): Promise<Entree[]> {
  const t = await fichesIci<FichePresent>(supabase, dossierSalon(m, id), maintenant - PRESENCE_MS);
  if (t) return t.map((x) => ({ nom: x.q, ms: x.ms }));
  return presentsFraisFichiers(supabase, m, id, maintenant);
}
async function presentsFraisFichiers(supabase: Supabase, m: Lieu, id: string, maintenant: number): Promise<Entree[]> {
  const l = await lister(supabase, dossierPresents(m, id));
  const frais = l.filter((e) => e.nom.endsWith(".json") && maintenant - e.ms < PRESENCE_MS);
  // (les fiches de ceux partis depuis plus d'un jour : effacées en passant)
  const vieux = l.filter((e) => maintenant - e.ms > 24 * 3600_000).map((e) => `${dossierPresents(m, id)}/${e.nom}`);
  if (vieux.length) void effacer(supabase, vieux);
  return frais.map((e) => ({ nom: e.nom.replace(/\.json$/, ""), ms: e.ms }));
}
export async function lirePresent(supabase: Supabase, m: Lieu, id: string, q: string): Promise<Partial<FichePresent>> {
  const t = await lireFicheIci<FichePresent>(supabase, dossierSalon(m, id), q);
  if (t !== null) return t?.fiche ?? {};
  return lireJson<Partial<FichePresent>>(supabase, `${dossierPresents(m, id)}/${q}.json`);
}
/** Il est là (sa fiche ; redite, la date avance). */
async function ecrirePresent(supabase: Supabase, m: Lieu, id: string, q: string, fiche: Partial<FichePresent>, o: { arrive?: true } = {}): Promise<boolean> {
  const t = await ecrireFicheIci(supabase, dossierSalon(m, id), q, s(fiche.h), fiche);
  // (📡 il arrive : ceux du salon le voient tout de suite)
  if (t && o.arrive) pinger(dossierSalon(m, id));
  if (t !== null) return t;
  return ecrireJson(supabase, `${dossierPresents(m, id)}/${q}.json`, fiche);
}
/** Il n'est plus là. */
async function effacerPresent(supabase: Supabase, m: Lieu, id: string, q: string): Promise<void> {
  pinger(dossierSalon(m, id));
  if ((await effacerFicheIci(supabase, dossierSalon(m, id), q).catch(() => null)) === null) await effacer(supabase, [`${dossierPresents(m, id)}/${q}.json`]);
}
/**
 * Les salons d'une maison et leurs présents frais : ceux du seau (leurs dossiers), et ceux de la table — en une requête
 * au lieu d'une liste par salon.
 */
async function salonsEtPresents(supabase: Supabase, m: Lieu, maintenant = Date.now()): Promise<{ id: string; presents: Entree[] }[]> {
  const [noms, parLieu, parles] = await Promise.all([
    lister(supabase, base(m)).then((l) => l.map((e) => e.nom)),
    presentsParLieu(supabase, base(m), maintenant - PRESENCE_MS).catch(() => null),
    // (💬 les salons où l'on a parlé ces dernières 48 h, même vides : leurs traces)
    lieuxAvecLignes(supabase, base(m), maintenant - CONSERVE_MS).catch(() => null),
  ]);
  if (!parLieu) return Promise.all(noms.map(async (id) => ({ id, presents: await presentsFraisFichiers(supabase, m, id, maintenant) })));
  const ids = new Set(noms);
  for (const lieu of [...parLieu.keys(), ...(parles ?? [])]) ids.add(lieu.slice(base(m).length + 1));
  return [...ids].filter((id) => id && !id.includes("/")).map((id) => ({ id, presents: (parLieu.get(dossierSalon(m, id)) ?? []).map((x) => ({ nom: x.q, ms: x.ms })) }));
}
const publicDe = (f: Partial<FichePresent>): PresentSalon => ({
  q: s(f.q),
  prenom: s(f.prenom) || "Quelqu’un",
  figurine: f.figurine ?? null,
  place: Number(f.place) || 0,
  arrive: Number(f.arrive) || 0,
  ...(Array.isArray(f.passions) && f.passions.length ? { passions: f.passions.map(s).slice(0, 5) } : {}),
  ...(s(f.maison) ? { maison: s(f.maison) } : {}),
  ...(f.tete && s(f.tete.src) && s(f.tete.corps) ? { tete: f.tete } : {}),
  ...(s(f.pancarte) ? { pancarte: s(f.pancarte) } : {}),
  ...(f.ornements && typeof f.ornements === "object" ? { ornements: f.ornements } : {}),
  ...(s(f.bonjour).startsWith("/api/direct/bonjour/") ? { bonjour: s(f.bonjour) } : {}),
});
/**
 * 👯 (l'entrée au salon, 26 novembre 2026) sa fiche publique, et « c'est ton proche » s'il l'est — pour moi seul : les
 * autres du salon ne savent pas qui est proche de qui.
 */
const avecProche = (f: Partial<FichePresent>, proches: Set<string>): PresentSalon => ({
  ...publicDe(f),
  // (💬 les jeux du salon, 26 novembre 2026 : la clé de notre conversation, pour « Lui écrire » — à moi seul)
  ...(f.h && proches.has(f.h) ? { proche: true as const, cle: cleProfil(f.h) } : {}),
});

// ─── 😴 (26 novembre 2026) parti avant la fin : sa figurine dort à sa place ───
/** J'entre dans un salon (n'importe lequel) : ma figurine endormie ailleurs s'en va. */
async function reveiller(supabase: Supabase, h: string): Promise<void> {
  const o = await lireJson<{ chemin?: string }>(supabase, cheminOuJeDors(h)).catch(() => ({}) as { chemin?: string });
  if (s(o.chemin)) await effacer(supabase, [s(o.chemin), cheminOuJeDors(h)]);
}
/** Je pars avant la fin de la vidéo (`t` secondes sur `duree`) : ma figurine s'endort à ma place, jusqu'à la fin. */
async function endormir(supabase: Supabase, m: Lieu, id: string, h: string, f: Partial<FichePresent>, t: number, duree: number, maintenant = Date.now()): Promise<void> {
  if (!f.q || !(t > 3) || !(duree > 0) || t >= duree - 5) return;
  await reveiller(supabase, h);
  const chemin = `${dossierDorment(m, id)}/${f.q}.json`;
  const d: DormeurSalon = { q: f.q, prenom: s(f.prenom) || "Quelqu’un", figurine: f.figurine ?? null, place: Number(f.place) || 0, t: Math.round(t), fin: maintenant + Math.min(SOMMEIL_MAX_MS, Math.max(SOMMEIL_MIN_MS, (duree - t) * 1000)) };
  if (await ecrireJson(supabase, chemin, d)) await ecrireJson(supabase, cheminOuJeDors(h), { chemin, fin: d.fin });
}
/** Ceux qui dorment dans un salon (pas ceux qui sont revenus) ; les vieux s'effacent en passant. */
async function dormeurs(supabase: Supabase, m: Lieu, id: string, eveilles: Set<string>, maintenant = Date.now()): Promise<DormeurSalon[]> {
  const l = await lister(supabase, dossierDorment(m, id)).catch(() => [] as Entree[]);
  const limite = SOMMEIL_MAX_MS + 60_000;
  const vieux = l.filter((e) => maintenant - e.ms > limite).map((e) => `${dossierDorment(m, id)}/${e.nom}`);
  if (vieux.length) void effacer(supabase, vieux);
  const frais = l.filter((e) => e.nom.endsWith(".json") && maintenant - e.ms <= limite && !eveilles.has(e.nom.replace(/\.json$/, "")));
  const fiches = await Promise.all(frais.map((e) => lireJson<Partial<DormeurSalon>>(supabase, `${dossierDorment(m, id)}/${e.nom}`).catch(() => ({}) as Partial<DormeurSalon>)));
  return fiches
    .filter((d): d is DormeurSalon => Boolean(d.q) && Number(d.fin) > maintenant)
    .map((d) => ({ q: s(d.q), prenom: s(d.prenom) || "Quelqu’un", figurine: d.figurine ?? null, place: Number(d.place) || 0, t: Number(d.t) || 0, fin: Number(d.fin) }));
}
/**
 * Ma place en entrant : la mienne si elle est libre ; sinon la première que personne n'occupe, ni éveillé ni endormi ;
 * sinon celle d'un endormi (le plus ancien) — il s'en va.
 */
async function placeEnEntrant(supabase: Supabase, m: Lieu, id: string, prises: Set<number>, dorment: DormeurSalon[], ancienne?: number): Promise<{ place: number; dorment: DormeurSalon[] }> {
  if (ancienne !== undefined && !prises.has(ancienne)) return { place: ancienne, dorment: dorment.filter((d) => d.place !== ancienne) };
  const occupees = new Set([...prises, ...dorment.map((d) => d.place)]);
  const libre = [...Array(PLACES_SALON).keys()].find((k) => !occupees.has(k));
  if (libre !== undefined) return { place: libre, dorment };
  const d = [...dorment].filter((x) => !prises.has(x.place)).sort((a, b) => a.fin - b.fin)[0];
  if (!d) return { place: [...Array(PLACES_SALON).keys()].find((k) => !prises.has(k)) ?? 0, dorment };
  await effacer(supabase, [`${dossierDorment(m, id)}/${d.q}.json`]);
  return { place: d.place, dorment: dorment.filter((x) => x.q !== d.q) };
}
/** (lot D5) ce que sa fiche montre en plus : ses passions, sa maison si elle est ouverte à tous. */
export async function sonProfilDeSalon(supabase: Supabase, h: string): Promise<{ passions?: string[]; maison?: string }> {
  const [p, v] = await Promise.all([lirePassions(supabase, h).catch(() => null), visibiliteDeLaMaison(supabase, h).catch(() => "proches")]);
  const maison = v === "tous" ? await poserProfil(supabase, h).catch(() => "") : "";
  return { ...(p?.passions?.length ? { passions: p.passions.slice(0, 5) } : {}), ...(maison ? { maison } : {}) };
}
/**
 * ✨ (« Ma figurine », 25 novembre 2026) sa figurine telle qu'elle est aujourd'hui, partout : sa tête du jour posée sur son
 * corps sans sa tête (quand elle est prête) et sa pancarte.
 */
async function sonDoubleDeSalon(supabase: Supabase, h: string): Promise<Pick<PresentSalon, "tete" | "pancarte" | "ornements" | "bonjour">> {
  const [t, pancarte, ornements, bonjour] = await Promise.all([teteDeLaMaison(supabase, h).catch(() => null), pancarteDe(supabase, h).catch(() => ""), ornementsDe(supabase, h).catch(() => null), bonjourDe(supabase, h).catch(() => null)]);
  return { ...(t ? { tete: { src: t.src, corps: t.corps, ratio: t.ratio, boite: t.boite, ...(t.parle ? { parle: t.parle } : {}) } } : {}), ...(pancarte ? { pancarte } : {}), ...(ornements ? { ornements } : {}), ...(bonjour ? { bonjour: bonjour.src } : {}) };
}
const messagePublic = (f: Partial<FicheMessage>): MessageSalon => {
  const { h: _h, ...m } = f as FicheMessage;
  void _h;
  return m;
};

// ─── son âge, son exclusion, ceux qu'il ne veut plus voir ───
export async function maisonDeMoi(supabase: Supabase, h: string): Promise<MaisonSalons | null> {
  // (⏳ lot S5 : lue à chaque pouls ; une réponse connue ne change plus — gardée 10 min sur ce serveur)
  const adulte = await souvenu(`majeur:${h}`, 600_000, async () => {
    const x = await sesDixHuitAns(supabase, h).catch(() => null);
    if (x === null) throw new Error("pas encore");
    return x;
  }).catch(() => null);
  return maisonDe(adulte);
}
export async function exclusion(supabase: Supabase, q: string, maintenant = Date.now()): Promise<number> {
  const e = await lireJson<{ jusqua?: number }>(supabase, cheminExclu(q)).catch(() => ({}) as { jusqua?: number });
  return Number(e.jusqua) > maintenant ? Number(e.jusqua) : 0;
}
export async function mesCaches(supabase: Supabase, h: string): Promise<string[]> {
  // (⏳ lot S5 : lue à chaque pouls — gardée 20 s sur ce serveur ; « ne plus voir » l'oublie)
  const c = await souvenu(`caches:${h}`, 20_000, () => lireJson<{ qs?: string[] }>(supabase, cheminCaches(h))).catch(() => ({}) as { qs?: string[] });
  return Array.isArray(c.qs) ? c.qs.map(s).filter(Boolean) : [];
}

// ─── 🖼️ le décor et la télé d'un salon ───
/**
 * Le décor d'un salon : sa pièce préférée du catalogue si elle est prête, sinon la première prête (relu à chaque fois :
 * une image refaite se voit tout de suite ; ses images, publiées une fois, ont une adresse stable). Depuis le 20 novembre
 * 2026, l'image de la pièce est celle de la messagerie (en hauteur), plus le panorama.
 */
export async function decorDuSalon(supabase: Supabase, theme: IdTheme): Promise<ScenePiece | null> {
  const ordre: PieceDuo[] = [SALONS[theme].decor, ...PIECES_DUO.map((p) => p.cle as PieceDuo).filter((p) => p !== SALONS[theme].decor)];
  for (const p of ordre) {
    const scene = await sceneDeLaMaison(supabase, p).catch(() => null);
    if (scene) return scene;
  }
  return null;
}
/** La télé d'un salon : la sélection du jour de son thème (celle d'hier si la nuit n'est pas passée). */
export async function videosDuSalon(supabase: Supabase, theme: IdTheme, m: MaisonSalons): Promise<VideoSalon[]> {
  const jeunes = m === "jeunes" && !themeDe(theme)?.adultes;
  const jour = jourParis();
  const sel = (await lireSelection(supabase, jour, theme, jeunes).catch(() => null)) ?? (await lireSelection(supabase, jourAvant(jour, 1), theme, jeunes).catch(() => null));
  return (sel?.videos ?? []).map((v) => ({ id: v.id, titre: v.titre, chaine: v.chaine, duree: v.duree, ...(v.publiee ? { publiee: v.publiee } : {}), ...(typeof v.vues === "number" ? { vues: v.vues } : {}) }));
}

// ─── 🚪 entrer ───
/** Les salons d'un thème (« foot-1 », « foot-2 »…), et combien y sont. */
async function salonsDuTheme(supabase: Supabase, m: MaisonSalons, theme: IdTheme, maintenant = Date.now()): Promise<{ id: string; n: number; presents: Entree[] }[]> {
  const l = (await salonsEtPresents(supabase, m, maintenant)).filter((x) => salonDe(x.id)?.theme === theme).map((x) => ({ ...x, n: salonDe(x.id)!.n }));
  return l.sort((a, b) => a.n - b.n);
}

export type OuvertureSalonOuvert = {
  salon: { id: string; theme?: IdTheme; n: number; nom: string; maison: Lieu; plein?: boolean; seance?: { hote: boolean; prenom: string; cle: string } };
  moi: string;
  presents: PresentSalon[];
  /** 😴 (26 novembre 2026) ceux qui sont partis avant la fin de la vidéo, endormis à leur place */
  dorment?: DormeurSalon[];
  messages: MessageSalon[];
  caches: string[];
  decor: ScenePiece | null;
  /** 🎭 le gradin de sa passion, validé par le propriétaire (sinon `null` : la pièce du décor) ; jamais dans la séance */
  gradin: GradinScene | null;
  tele: {
    videos: VideoSalon[];
    maintenant: number;
    seance?: TeleSeance | null;
    /** 🎞️ (21 novembre 2026, « il garde sa vidéo ») l'invité avec une vidéo : il la regarde depuis le début, à son rythme */
    gardee?: VideoSalon;
    /** 🎵 (le lot M1) dans le salon de la musique : sa platine — le morceau qui passe, la file (sans : la radio) */
    platine?: PlatineVue;
  };
};

/**
 * 🚪 Entrer dans le salon d'un thème : le plus rempli qui a une place (celui où il est déjà, s'il revient) ; sa figurine
 * s'assoit sur la première place libre.
 */
export async function entrerAuSalon(supabase: Supabase, moi: Habitant, theme: unknown): Promise<Resultat<{ ouverture?: OuvertureSalonOuvert; age?: true; figurine?: true; exclu?: true }>> {
  const t = themeDe(theme);
  if (!t) return { error: "Ce salon n’existe pas.", statut: 404 };
  const q = qui8(moi.id);
  // ⚡ (27 novembre 2026, « quand je clique sur « Ta place » […] ça prend une éternité ») tout ce qui ne dépend de rien part
  // en même temps : avant, l'âge, l'exclusion, puis le reste, puis le décor, puis le réveil… attendaient chacun le
  // précédent (17 allers-retours à la file ; 8 maintenant). Les salons du thème et la télé partent dès que l'âge est lu.
  const maisonP = maisonDeMoi(supabase, moi.id);
  const salonsP = maisonP.then((m) => (m ? salonsDuTheme(supabase, m, t.id) : []));
  const videosP = maisonP.then((m) => (m ? videosDuSalon(supabase, t.id, m) : []));
  const gradinP = gradinDuSalon(supabase, t.id).catch(() => null);
  // (🖼️ sans gradin validé : la pièce de son décor, cherchée dès qu'on le sait)
  const decorP = gradinP.then((g) => (g ? null : decorDuSalon(supabase, t.id)));
  // (😴 où ma figurine dort ailleurs : lu tout de suite, effacé une fois sûr d'entrer)
  const dortP = lireJson<{ chemin?: string }>(supabase, cheminOuJeDors(moi.id)).catch(() => ({}) as { chemin?: string });
  const [m, exclu, figurine, prenom, salons, caches, gradin, videos, profil, double, proches] = await Promise.all([
    maisonP,
    exclusion(supabase, q),
    figurineDeLaMaison(supabase, moi.id).catch(() => null),
    prenomDe(supabase, moi).catch(() => ""),
    salonsP,
    mesCaches(supabase, moi.id),
    gradinP,
    videosP,
    sonProfilDeSalon(supabase, moi.id),
    sonDoubleDeSalon(supabase, moi.id),
    prochesDe(supabase, moi.id).catch(() => new Set<string>()),
  ]);
  if (!m) return { error: PHRASES_SALONS.age, statut: 409, age: true };
  if (t.adultes && m !== "adultes") return { error: "Le salon des jeunes parents est réservé aux adultes.", statut: 403 };
  if (exclu) return { error: PHRASES_SALONS.exclu, statut: 403, exclu: true };
  if (!figurine) return { error: PHRASES_SALONS.sansFigurine, statut: 409, figurine: true };
  // (celui où il est déjà ; sinon le plus rempli qui a une place ; sinon un nouveau)
  const ou = salons.find((x) => x.presents.some((p) => p.nom === q)) ?? [...salons].filter((x) => x.presents.length < PLACES_SALON).sort((a, b) => b.presents.length - a.presents.length || a.n - b.n)[0];
  const n = ou?.n ?? (salons.length ? Math.max(...salons.map((x) => x.n)) + 1 : 1);
  const id = idSalon(t.id, n);
  const autres = (ou?.presents ?? []).filter((p) => p.nom !== q);
  const maintenant = Date.now();
  // (😴 j'entre : ma figurine endormie ailleurs s'en va — en même temps que je lis ceux qui sont là, et ceux qui dorment)
  const dort = s((await dortP).chemin);
  const [fiches, ancienne, endormis, decor] = await Promise.all([
    Promise.all(autres.map((p) => lirePresent(supabase, m, id, p.nom))),
    ou?.presents.some((p) => p.nom === q) ? lirePresent(supabase, m, id, q) : Promise.resolve(null),
    dormeurs(supabase, m, id, new Set([q, ...autres.map((p) => p.nom)]), maintenant),
    decorP,
    dort ? effacer(supabase, [dort, cheminOuJeDors(moi.id)]) : Promise.resolve(),
  ]);
  const prises = new Set(fiches.map((f) => Number(f.place)));
  const { place, dorment } = await placeEnEntrant(supabase, m, id, prises, endormis, ancienne ? Number(ancienne.place) : undefined);
  const fiche: FichePresent = { q, h: moi.id, prenom: prenom || "Quelqu’un", figurine, place, arrive: ancienne?.arrive ?? maintenant, ecrits: ancienne?.ecrits ?? [], ...profil, ...double };
  // (ma fiche s'écrit pendant qu'on lit les messages et la platine ; 👀 « Ma figurine », lot 2 : ceux qui sont là voient
  // sa figurine, et il les voit — leur journée, et la sienne)
  const [ecrit, , messages, platine] = await Promise.all([
    ecrirePresent(supabase, m, id, q, fiche, { arrive: true }),
    noterVusAuSalon(supabase, { h: moi.id, prenom: fiche.prenom }, fiches),
    derniersMessages(supabase, m, id, { depuis: maintenant - CONSERVE_MS, limite: 20, caches, aussiFichiers: true }),
    estSalonMusique(t.id) ? platineAJour(supabase, m, id, maintenant).catch(() => null) : Promise.resolve(null),
  ]);
  if (!ecrit) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  // (en passant : les messages de plus de 48 h s'effacent ; 🏠 « Mes salons » retient celui-ci)
  void nettoyerMessages(supabase, m, id, maintenant);
  void noterMonSalon(supabase, moi.id, t.id, maintenant);
  return {
    ouverture: {
      salon: { id, theme: t.id, n, nom: nomDuSalon(t.id, n), maison: m, ...(salons.length && !ou ? { plein: true } : {}) },
      moi: q,
      presents: [...fiches.filter((f) => f.q).map((f) => avecProche(f, proches)), publicDe(fiche)],
      ...(dorment.length ? { dorment } : {}),
      messages,
      caches,
      decor,
      gradin,
      tele: { videos, maintenant, ...(platine ? { platine: vueDeLaPlatine(platine, q) } : {}) },
    },
  };
}

/**
 * 🛋️ (lot G4, 26 novembre 2026) LE SALON D'UN GROUPE : son salon attitré, toujours ouvert, même vide — à ses membres
 * seulement. Comme un salon ouvert de sa passion (le gradin, les vidéos de la passion, huit places), mais à lui. En
 * entrant, je laisse mon passage (« 🕑 Passage de Léa à 14 h ») : les suivants le voient.
 */
/**
 * 🎬 La télé du salon d'un groupe : (lot G6) les vidéos retenues ce soir par le groupe, puis (lot G8) celles du thème du
 * jour du groupe (sinon de sa passion).
 */
export async function videosDuSalonDuGroupe(supabase: Supabase, gid: string, theme: IdTheme, m: MaisonSalons): Promise<VideoSalon[]> {
  const [a, b] = await Promise.all([
    videosRetenues(supabase, gid, jourParis()).catch(() => [] as VideoSalon[]),
    themesDuGroupe(supabase, gid, theme).then((l) => videosDuSalon(supabase, themeDuJour(l, jourParis()) ?? theme, m)),
  ]);
  const l = a.filter((v) => v.duree > 0);
  return [...l, ...b.filter((v) => !l.some((x) => x.id === v.id))];
}

export async function entrerAuGroupe(supabase: Supabase, moi: Habitant, groupe: unknown): Promise<Resultat<{ ouverture?: OuvertureSalonOuvert; age?: true; figurine?: true; exclu?: true }>> {
  const gid = idGroupeValide(groupe);
  const q = qui8(moi.id);
  if (!gid || !(await estMembre(supabase, gid, q))) return { error: "Ce groupe n’existe pas.", statut: 404 };
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return { error: PHRASES_SALONS.age, statut: 409, age: true };
  if (await exclusion(supabase, q)) return { error: PHRASES_SALONS.exclu, statut: 403, exclu: true };
  const g = await lireJson<{ nom?: string; theme?: string }>(supabase, cheminGroupe(gid)).catch(() => ({}) as { nom?: string; theme?: string });
  const t = themeDe(g.theme) ?? themeDe("series")!;
  const lieu: Lieu = "prives";
  const id = idSalonDuGroupe(gid);
  const maintenant = Date.now();
  const [figurine, prenom, presents, caches, gradin, videos, profil, double, proches] = await Promise.all([
    figurineDeLaMaison(supabase, moi.id).catch(() => null),
    prenomDe(supabase, moi).catch(() => ""),
    presentsFrais(supabase, lieu, id, maintenant),
    mesCaches(supabase, moi.id),
    gradinDuSalon(supabase, t.id).catch(() => null),
    videosDuSalonDuGroupe(supabase, gid, t.id, m),
    sonProfilDeSalon(supabase, moi.id),
    sonDoubleDeSalon(supabase, moi.id),
    prochesDe(supabase, moi.id).catch(() => new Set<string>()),
  ]);
  if (!figurine) return { error: PHRASES_SALONS.sansFigurine, statut: 409, figurine: true };
  await reveiller(supabase, moi.id);
  const decor = gradin ? null : await decorDuSalon(supabase, t.id);
  const autres = presents.filter((p) => p.nom !== q);
  if (autres.length >= PLACES_SALON) return { error: "Toutes les places sont prises.", statut: 409 };
  const fiches = await Promise.all(autres.map((p) => lirePresent(supabase, lieu, id, p.nom)));
  const ancienne = presents.some((p) => p.nom === q) ? await lirePresent(supabase, lieu, id, q) : null;
  const prises = new Set(fiches.map((f) => Number(f.place)));
  const { place, dorment } = await placeEnEntrant(supabase, lieu, id, prises, await dormeurs(supabase, lieu, id, new Set([q, ...autres.map((p) => p.nom)]), maintenant), ancienne ? Number(ancienne.place) : undefined);
  const fiche: FichePresent = { q, h: moi.id, prenom: prenom || "Quelqu’un", figurine, place, arrive: ancienne?.arrive ?? maintenant, ecrits: ancienne?.ecrits ?? [], ...profil, ...double };
  if (!(await ecrirePresent(supabase, lieu, id, q, fiche, { arrive: true }))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  await ecrireJson(supabase, `${dossierPassages(gid)}/${q}.json`, { q, prenom: fiche.prenom, le: maintenant });
  // (📖 lot G7 : à l'heure d'un rendez-vous du groupe, j'y étais — le journal s'en souvient)
  const seances = await noterPresence(supabase, gid, { q, prenom: fiche.prenom, src: figurine.src }, maintenant).catch(() => []);
  // (⏪ le rattrapage, lot T1 : la séance est notée, et ce que j'y dirai aussi, avec la vidéo et sa seconde)
  for (const x of seances)
    await entrerDansLaSeance(supabase, { cle: cleDuRdv(gid, x.fois, x.rdv), nom: x.nom, e: x.e, theme: t.id, videos, salon: id, moi: { q, h: moi.id, prenom: fiche.prenom, src: figurine.src } }, maintenant).catch(() => undefined);
  await noterVusAuSalon(supabase, { h: moi.id, prenom: fiche.prenom }, fiches);
  void nettoyerMessages(supabase, lieu, id, maintenant);
  const messages = await derniersMessages(supabase, lieu, id, { depuis: maintenant - CONSERVE_MS, limite: 20, caches, aussiFichiers: true });
  return {
    ouverture: {
      salon: { id, theme: t.id, n: 1, nom: `${t.e} ${s(g.nom) || nomDuSalon(t.id).replace(/^\S+\s/, "")}`, maison: lieu },
      moi: q,
      presents: [...fiches.filter((f) => f.q).map((f) => avecProche(f, proches)), publicDe(fiche)],
      ...(dorment.length ? { dorment } : {}),
      messages,
      caches,
      decor,
      gradin,
      tele: { videos, maintenant },
    },
  };
}

/** 🛋️ (lot G4) Qui est dans le salon d'un groupe, en ce moment (leur `q`). */
export async function presentsDuGroupe(supabase: Supabase, gid: string, maintenant = Date.now()): Promise<string[]> {
  return (await presentsFrais(supabase, "prives", idSalonDuGroupe(gid), maintenant)).map((p) => p.nom);
}

/** Un message de plus (la table ; le seau si elle manque). */
async function ecrireMessage(supabase: Supabase, m: Lieu, id: string, message: FicheMessage): Promise<boolean> {
  const t = await ecrireLigneIci(supabase, dossierSalon(m, id), message.id, message.de, message.le, message);
  if (t) pinger(dossierSalon(m, id));
  if (t !== null) return t;
  return ecrireJson(supabase, `${dossierMessages(m, id)}/${message.id}.json`, message);
}
/** Un message par son identifiant (la table, puis le seau : ceux d'avant). */
async function lireMessage(supabase: Supabase, m: Lieu, id: string, idm: string): Promise<Partial<FicheMessage>> {
  const t = await ligneIci<FicheMessage>(supabase, dossierSalon(m, id), idm).catch(() => null);
  if (t) return t;
  return lireJson<Partial<FicheMessage>>(supabase, `${dossierMessages(m, id)}/${idm}.json`);
}

async function nettoyerMessages(supabase: Supabase, m: Lieu, id: string, maintenant: number): Promise<void> {
  await effacerLignesAvant(supabase, dossierSalon(m, id), maintenant - CONSERVE_MS).catch(() => null);
  const l = await lister(supabase, dossierMessages(m, id), { limite: 60 }).catch(() => [] as Entree[]);
  const vieux = l.filter((e) => maintenant - (Number(e.nom.split("-")[0]) || 0) > CONSERVE_MS).map((e) => `${dossierMessages(m, id)}/${e.nom}`);
  await effacer(supabase, vieux);
}

/**
 * Les messages d'un salon après `depuis` (ms), les plus récents (`limite`), sans ceux de qui il ne veut plus voir.
 * (🛋️ lot S5, 2 décembre 2026 : dans la table `clik_salle_evenements` — le pouls ne relit plus un fichier par message ;
 * `aussiFichiers` : en entrant, ceux d'avant, encore dans le seau, les 48 premières heures)
 */
async function derniersMessages(supabase: Supabase, m: Lieu, id: string, o: { depuis: number; limite: number; caches: string[]; avecH?: true; aussiFichiers?: true }): Promise<(MessageSalon & { h?: string })[]> {
  const caches = new Set(o.caches);
  const t = await lignesIci<FicheMessage>(supabase, dossierSalon(m, id), o.depuis, o.limite).catch(() => null);
  let lus: Partial<FicheMessage>[] = t ? t.map((x) => x.fiche).filter((x) => !caches.has(s(x.de))) : [];
  if (!t || o.aussiFichiers) {
    const l = await lister(supabase, dossierMessages(m, id), { limite: o.limite, recents: true });
    const deja = new Set(lus.map((x) => s(x.id)));
    const noms = l.filter((e) => {
      const [ms, q] = e.nom.split("-");
      return Number(ms) > o.depuis && !caches.has(q) && !deja.has(e.nom.replace(/\.json$/, ""));
    });
    lus = [...lus, ...(await Promise.all(noms.map((e) => lireJson<Partial<FicheMessage>>(supabase, `${dossierMessages(m, id)}/${e.nom}`))))];
  }
  return lus
    .filter((x) => x.id && x.de)
    .map((x) => (o.avecH && x.h ? { ...messagePublic(x), h: s(x.h) } : messagePublic(x)))
    .sort((a, b) => a.le - b.le);
}

/**
 * Le salon où il dit être (son identifiant) : un salon ouvert, dans sa maison à lui ; ou (lot D2) une séance chez
 * quelqu'un (« chez-<q> »), s'il en est l'hôte ou s'il y est invité.
 */
export async function sonSalon(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ m?: Lieu; id?: string; seance?: { qHote: string; hote: boolean } }>> {
  // (👥 lot G4 : le salon d'un groupe — à ses membres seulement)
  const gid = groupeDuSalon(id);
  if (gid) {
    if (!(await estMembre(supabase, gid, qui8(moi.id)))) return { error: "Ce salon est celui d’un groupe.", statut: 403 };
    return { m: "prives", id: idSalonDuGroupe(gid) };
  }
  const qHote = seanceDe(id);
  if (qHote) {
    const hote = qHote === qui8(moi.id);
    if (!hote && !(await invite(supabase, qHote, qui8(moi.id)))) return { error: PHRASES_SALONS.pasInvite, statut: 403 };
    return { m: "prives", id: idSeance(qHote), seance: { qHote, hote } };
  }
  const x = salonDe(id);
  if (!x) return { error: "Ce salon n’existe pas.", statut: 404 };
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return { error: PHRASES_SALONS.age, statut: 409 };
  return { m, id: idSalon(x.theme, x.n) };
}

// ─── 💓 le pouls : qui est là, ce qui s'est dit depuis ───
export type PoulsSalonOuvert = {
  /** 📡 (lot S5) le canal du direct : un « ping » dessus, et l’on relit tout de suite */
  canal?: string;
  ici: string[];
  nouveaux: PresentSalon[];
  messages: MessageSalon[];
  maintenant: number;
  exclu?: true;
  dehors?: true;
  seance?: TeleSeance | null;
  /** 🎬 (« Regarder à deux ») le titre du souvenir commun qui vient de se poser */
  souvenir?: string;
  /** 📷 (21 novembre 2026, « tout pour tous ») dans la séance : la tête que fait en ce moment chacun de ceux dont la caméra
   * marche (`null` : neutre) — leur figurine la copie, en direct */
  tetes?: Record<string, ExpressionVisage | null>;
  /** 🎵 (le lot M1) dans le salon de la musique : sa platine, à l'heure */
  platine?: PlatineVue;
  /** 🙋 (lot F3) l'hôte, dans sa séance : ses proches qui demandent à les rejoindre, depuis le fil */
  rejoindre?: DemandeRejoindre[];
  /** 😴 (26 novembre 2026) ceux qui sont partis avant la fin de la vidéo, endormis à leur place (pas dans une séance) */
  dorment?: DormeurSalon[];
  /** 🙋 (les jeux du salon, 26 novembre 2026) le jeu en cours (`null` : aucun) */
  jeu?: JeuVu | null;
};
/**
 * 💓 Le pouls (toutes les quelques secondes) : les présents (`ici`, et le détail de ceux qu'il ne connaît pas encore),
 * les messages après `depuis` ; il redit qu'il est là (toutes les 30 s au plus).
 */
export async function poulsDuSalon(supabase: Supabase, moi: Habitant, id: unknown, depuis: unknown, connus: unknown): Promise<Resultat<{ pouls?: PoulsSalonOuvert }>> {
  const r = await sonSalon(supabase, moi, id);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  const { m } = r;
  const sid = r.id;
  const q = qui8(moi.id);
  const maintenant = Date.now();
  const [presents, caches] = await Promise.all([presentsFrais(supabase, m, sid, maintenant), mesCaches(supabase, moi.id)]);
  const mien = presents.find((p) => p.nom === q);
  if (!mien) {
    // (parti trop longtemps, ou exclu : le téléphone le dit, et il rentre s'il le peut)
    return { pouls: { ici: [], nouveaux: [], messages: [], maintenant, ...((await exclusion(supabase, q, maintenant)) ? { exclu: true as const } : { dehors: true as const }) } };
  }
  if (maintenant - mien.ms > REDIRE_MS) {
    if (await exclusion(supabase, q, maintenant)) {
      await effacerPresent(supabase, m, sid, q);
      return { pouls: { ici: [], nouveaux: [], messages: [], maintenant, exclu: true } };
    }
    const f = await lirePresent(supabase, m, sid, q);
    if (f.q) await ecrirePresent(supabase, m, sid, q, f);
  }
  const deja = new Set(s(connus).split(",").filter(Boolean));
  const inconnus = presents.filter((p) => !deja.has(p.nom));
  const musique = !r.seance && m !== "prives" && estSalonMusique(salonDe(sid)?.theme);
  const [nouveaux, messages, seance, tetes, platine, dorment] = await Promise.all([
    Promise.all(inconnus.map((p) => lirePresent(supabase, m, sid, p.nom))),
    derniersMessages(supabase, m, sid, { depuis: Math.max(Number(depuis) || 0, maintenant - CONSERVE_MS), limite: 30, caches }),
    r.seance ? lireTeleSeance(supabase, r.seance.qHote) : Promise.resolve(undefined),
    r.seance ? tetesDeLaSeance(supabase, r.seance.qHote, presents, q, maintenant) : Promise.resolve(null),
    musique ? platineAJour(supabase, m, sid, maintenant).catch(() => null) : Promise.resolve(null),
    r.seance ? Promise.resolve([] as DormeurSalon[]) : dormeurs(supabase, m, sid, new Set(presents.map((p) => p.nom)), maintenant),
  ]);
  // (🙋 les jeux du salon : celui en cours, s'il y en a un)
  const jeu = await jeuDuSalon(supabase, m, sid, caches, maintenant, q).catch(() => null);
  // (👯 l'entrée au salon : ceux qui arrivent et qui sont mes proches — le check ✋, chez moi seulement)
  const proches = !r.seance && nouveaux.some((f) => f.q) ? await prochesDe(supabase, moi.id).catch(() => new Set<string>()) : new Set<string>();
  const rejoindre = r.seance?.hote ? await demandesARejoindre(supabase, r.seance.qHote, maintenant).catch(() => []) : [];
  // (🎬 « Regarder à deux » : vue ensemble, la vidéo devient un souvenir commun)
  const souvenir = r.seance && seance && presents.length >= 2 ? await souvenirSiEnsemble(supabase, r.seance.qHote, q, presents, seance, maintenant).catch(() => null) : null;
  return { pouls: { canal: canalDe(dossierSalon(m, sid)), ici: presents.map((p) => p.nom), nouveaux: nouveaux.filter((f) => f.q).map((f) => avecProche(f, proches)), messages, maintenant, ...(r.seance ? { seance: seance ?? null } : {}), ...(souvenir ? { souvenir } : {}), ...(tetes ? { tetes } : {}), ...(platine ? { platine: vueDeLaPlatine(platine, q) } : {}), ...(rejoindre.length ? { rejoindre } : {}), ...(r.seance ? {} : { dorment }), jeu } };
}

// ─── 📷 (21 novembre 2026, « tout pour tous ») LA TÊTE EN DIRECT, DANS LA SÉANCE ───
// La maquette : « 👀 Si tes proches regardent en même temps, ta figurine copie ta tête en direct. » Le téléphone dit au
// serveur la tête qu'il voit quand elle change (un mot : « rire » — jamais une image) ; chacun l'écrit dans son propre
// fichier (`…/chez-<q>/tetes/<q>.json`), le pouls des autres la rapporte (quatre secondes au plus). Une tête de plus de
// vingt secondes ne compte plus (la caméra s'est arrêtée sans le dire).
const TETE_MS = 20_000;
const dossierTetes = (qHote: string) => `${dossierSalon("prives", idSeance(qHote))}/tetes`;
async function tetesDeLaSeance(supabase: Supabase, qHote: string, presents: Entree[], q: string, maintenant: number): Promise<Record<string, ExpressionVisage | null> | null> {
  const ici = new Set(presents.map((p) => p.nom));
  const l = (await lister(supabase, dossierTetes(qHote))).filter((e) => maintenant - e.ms < TETE_MS && ici.has(e.nom.replace(/\.json$/, "")) && e.nom !== `${q}.json`);
  if (!l.length) return null;
  const lus = await Promise.all(l.map(async (e) => [e.nom.replace(/\.json$/, ""), await lireJson<{ e?: string; off?: boolean }>(supabase, `${dossierTetes(qHote)}/${e.nom}`).catch(() => ({}) as { e?: string; off?: boolean })] as const));
  const tetes = Object.fromEntries(lus.filter(([, x]) => !x.off).map(([k, x]) => [k, expressionValide(x.e) ? x.e : null]));
  return Object.keys(tetes).length ? tetes : null;
}
/** 📷 Ma tête, en ce moment (un mot ; `null` : neutre ; `off` : ma caméra s'arrête). Dans une séance seulement. */
export async function poserMaTete(supabase: Supabase, moi: Habitant, salon: unknown, e: unknown): Promise<Resultat> {
  const r = await sonSalon(supabase, moi, salon);
  if (r.error || !r.seance) return { error: r.error ?? "Dans une séance seulement.", statut: r.statut ?? 400 };
  const corps = e === "off" ? { off: true, le: Date.now() } : { e: expressionValide(e) ? e : null, le: Date.now() };
  if (!(await ecrireJson(supabase, `${dossierTetes(r.seance.qHote)}/${qui8(moi.id)}.json`, corps))) return { error: "Ça n’a pas marché.", statut: 502 };
  return {};
}
/** 📷 La figurine vivante de quelqu'un de la séance (ses calques et ses cinq têtes), pour copier sa tête ; sinon `null`. */
export async function vivanteDeLaSeance(supabase: Supabase, moi: Habitant, salon: unknown, q: unknown): Promise<Resultat<{ vivante?: FigurineVivante | null }>> {
  // (🎆 27 novembre 2026, les grands moments : dans un salon ouvert aussi — sa tête de l'émotion, quand il réagit)
  const r = await sonSalon(supabase, moi, salon);
  if (r.error || !r.m || !r.id) return { error: r.error ?? "Ce salon n’existe pas.", statut: r.statut ?? 400 };
  const x = s(q);
  if (!/^[A-Za-z0-9_-]{4,16}$/.test(x)) return { error: "Qui ?", statut: 400 };
  const f = await lirePresent(supabase, r.m, r.id, x);
  return { vivante: s(f.h) ? await figurineVivante(supabase, s(f.h)).catch(() => null) : null };
}

// ─── ✍️ écrire, réagir, un geste ───
const ECRITS_PAR_MINUTE = 12;
const ECART_MS = 1500;
/** ✍️ Un message au salon : un texte (relu avant de partir), une réaction, ou un geste à quelqu'un qui est là. */
export async function ecrireAuSalon(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ message?: MessageSalon; refus?: string }>> {
  const r = await sonSalon(supabase, moi, p.salon);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  const { m } = r;
  const sid = r.id;
  const q = qui8(moi.id);
  const maintenant = Date.now();
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_SALONS.exclu, statut: 403 };
  const presents = await presentsFrais(supabase, m, sid, maintenant);
  if (!presents.some((x) => x.nom === q)) return { error: "Tu n’es plus dans ce salon : rentre d’abord.", statut: 409 };
  const sorte = p.sorte === "reaction" || p.sorte === "geste" ? p.sorte : "texte";
  let corps: Pick<MessageSalon, "sorte" | "texte" | "cle" | "a" | "n" | "ou">;
  if (sorte === "texte") {
    const texte = s(p.texte).replace(/\s+/g, " ");
    // (dans une séance, entre proches : comme leur conversation — seulement pas vide, 90 signes au plus)
    const refus = r.seance ? (texte ? null : "il est vide") : refusDuMessage(texte);
    if (refus) return { error: PHRASES_SALONS.refus(refus), statut: 400, refus };
    corps = { sorte, texte: [...texte].slice(0, TEXTE_SALON_MAX).join("") };
  } else if (sorte === "reaction") {
    // (🎵 le lot M1 : dans le salon de la musique, 🔥 🎶 💃 aussi)
    const x = reactionDe(p.cle) ?? (!r.seance && estSalonMusique(salonDe(sid)?.theme) ? reactionMusiqueDe(p.cle) : undefined);
    if (!x) return { error: "Quelle réaction ?", statut: 400 };
    // (🎆 les grands moments, lot R2 : ×2 ×3 — la même émotion touchée encore, vite ; le téléphone regroupe les touchers)
    const n = Math.round(Number(p.n));
    // (📺 27 novembre 2026 : dans un salon ouvert, chacun sa vidéo — sa réaction porte la vidéo et sa seconde ; les autres
    // la voient quand ils en sont là)
    const o = r.seance ? null : ouValide(p.ou);
    corps = { sorte, cle: x.cle, ...(n >= 2 && n <= 3 ? { n } : {}), ...(o ? { ou: o } : {}) };
  } else {
    const x = gesteDe(p.cle);
    const a = s(p.a);
    if (!x || !a || a === q || !presents.some((y) => y.nom === a)) return { error: "Cette personne n’est plus là.", statut: 400 };
    corps = { sorte, cle: x.cle, a };
  }
  // (pas plus d'un message toutes les secondes et demie, douze par minute)
  const f = await lirePresent(supabase, m, sid, q);
  const ecrits = (Array.isArray(f.ecrits) ? f.ecrits : []).filter((t) => maintenant - t < 60_000);
  if (ecrits.length >= ECRITS_PAR_MINUTE || (ecrits.length && maintenant - Math.max(...ecrits) < ECART_MS)) return { error: "Doucement 🙂 Un message à la fois.", statut: 429 };
  const id = `${maintenant}-${q}-${randomBytes(3).toString("hex")}`;
  const message: FicheMessage = { id, de: q, prenom: s(f.prenom) || "Quelqu’un", le: maintenant, ...corps, h: moi.id };
  if (!(await ecrireMessage(supabase, m, sid, message))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  await ecrirePresent(supabase, m, sid, q, { ...f, ecrits: [...ecrits, maintenant] });
  // (👥 discussions des vidéos, lot A6 : au salon d'un groupe, ce qu'on écrit pendant une vidéo va aussi dans le cercle
  // du groupe pour cette vidéo — ce qu'on dit dans le salon du groupe y reste)
  const gid = groupeDuSalon(sid);
  if (gid && sorte === "texte" && corps.texte && s(p.video)) await laisserAuGroupe(supabase, moi, gid, s(p.video), corps.texte).catch(() => undefined);
  // (⏪ le rattrapage, lot T1 : dans une séance — d'un groupe, d'un essai —, la réaction est notée à sa seconde)
  const ouJeSuis = r.seance ? `chez:${r.seance.qHote}` : gid ? sid : `theme:${salonDe(sid)?.theme ?? ""}`;
  await noterDansLaSeance(supabase, { q, h: moi.id, prenom: s(f.prenom) }, ouJeSuis, corps, p.ou, maintenant).catch(() => undefined);
  // (🛋️ « salon toujours rempli » : dans un salon ouvert, ma réaction à sa seconde — ceux qui viendront après moi sur
  // cette vidéo me verront réagir)
  if (!r.seance && !gid && corps.sorte === "reaction" && corps.ou && corps.cle) await noterVuAuSalon(supabase, m, corps.ou, { q, h: moi.id, prenom: s(f.prenom) }, corps.cle, corps.n, maintenant).catch(() => undefined);
  return { message: messagePublic(message) };
}

// ─── 🛋️ (maquette « Salon toujours rempli », validée le 27/11) CEUX QUI L'ONT VUE AVANT MOI ───
// `decouvrir/salons-vus/<maison>/<vidéo>/<q>.json` = { h, prenom, vu, reactions } : leurs vraies réactions dans un salon
// ouvert, à leur seconde ; jamais montré ailleurs que dans les salons de la même maison (les 15-17 ans entre eux).
const cheminVus = (m: Lieu, video: string, q: string) => `decouvrir/salons-vus/${m}/${video}/${q}.json`;
const cheminReapparaitre = (h: string) => `${h}/salons-reapparaitre.json`;
type FicheVue = { h?: string; prenom?: string; vu?: number; reactions?: { t?: number; sorte?: string; le?: number; n?: number; cote?: string }[] };

/**
 * ☀️ (« Quoi de neuf ? », 30 novembre 2026) Sa fiche de « ceux qui l'ont vue » : qui, quand, ses réactions à leur seconde
 * (rien : pas de fiche).
 */
export async function saFicheVue(supabase: Supabase, m: Lieu, video: string, q: string): Promise<{ h: string; prenom: string; vu: number; reactions: { t: number; sorte: string; le: number }[] } | null> {
  const f = await lireJson<FicheVue>(supabase, cheminVus(m, video, q)).catch(() => ({}) as FicheVue);
  if (!s(f.h)) return null;
  const reactions = (Array.isArray(f.reactions) ? f.reactions : []).map((y) => ({ t: Number(y.t), sorte: s(y.sorte), le: Number(y.le) || 0 })).filter((y) => Number.isFinite(y.t) && y.t >= 0 && y.sorte);
  return { h: s(f.h), prenom: s(f.prenom) || "Quelqu’un", vu: Number(f.vu) || 0, reactions };
}
/** (un dossier du seau : ses noms et leur date — pour « Quoi de neuf ? ») */
export const listerLeSeau = (supabase: Supabase, dossier: string, o: { limite?: number; recents?: boolean } = {}) => lister(supabase, dossier, o);

/** « Ma figurine peut réapparaître dans les salons » (allumé d'office). */
export async function reapparaitDansLesSalons(supabase: Supabase, h: string): Promise<boolean> {
  const x = await lireJson<{ non?: boolean }>(supabase, cheminReapparaitre(h)).catch(() => ({}) as { non?: boolean });
  return x.non !== true;
}
export async function reglerReapparaitre(supabase: Supabase, moi: Habitant, oui: unknown): Promise<{ oui: boolean }> {
  const v = oui !== false;
  await ecrireJson(supabase, cheminReapparaitre(moi.id), { non: !v });
  return { oui: v };
}

/**
 * Ma réaction à sa seconde, gardée pour ceux qui verront cette vidéo après moi (dans un salon ouvert, ou dans le fil des
 * vidéos, lot FV1 : la même mémoire). Rien n'est gardé si « Ma figurine peut réapparaître » est coupé. Rend `true` si
 * elle est gardée.
 */
export async function noterVuAuSalon(supabase: Supabase, m: Lieu, ou: { video: string; t: number }, moi: { q: string; h: string; prenom: string }, cle: string, n: number | undefined, maintenant: number, cote?: "ange" | "demon"): Promise<boolean> {
  if (!(await reapparaitDansLesSalons(supabase, moi.h))) return false;
  const chemin = cheminVus(m, ou.video, moi.q);
  const f = await lireJson<FicheVue>(supabase, chemin).catch(() => ({}) as FicheVue);
  const avant = Array.isArray(f.reactions) ? f.reactions : [];
  // (une autre fois, plus tard : la nouvelle séance remplace l'ancienne — on rejoue une seule façon de l'avoir vue)
  const garder = Number(f.vu) > maintenant - 6 * 3600_000 ? avant : [];
  const reactions = [...garder, { t: ou.t, sorte: cle, le: maintenant, ...(n ? { n } : {}), ...(cote ? { cote } : {}) }].slice(-SPECTATEURS_AVANT.reactions);
  await ecrireJson(supabase, chemin, { h: moi.h, prenom: moi.prenom, vu: maintenant, reactions });
  // (💗 le fil des vidéos : ses proches verront « Léa a réagi » en tête de leur fil, aujourd'hui)
  if (m !== "prives") await noterAimee(supabase, m, moi, ou.video, maintenant).catch(() => undefined);
  // (⚡ phase 1, P2 : la frise des moments — une ligne à sa seconde)
  if (m !== "prives") await noterALaSeconde(supabase, m, ou.video, moi.q, ou.t, cle, maintenant).catch(() => undefined);
  return true;
}

/** 😂 (la rencontre du jour) Les réactions d'une personne sur cette vidéo, à leur seconde (sa dernière séance, ce jour). */
export async function reactionsVuesDe(supabase: Supabase, m: MaisonSalons, video: string, q: string, maintenant = Date.now()): Promise<{ t: number; sorte: string }[]> {
  const f = await lireJson<FicheVue>(supabase, cheminVus(m, video, q)).catch(() => ({}) as FicheVue);
  if (!(Number(f.vu) > maintenant - 86_400_000)) return [];
  return (Array.isArray(f.reactions) ? f.reactions : []).map((r) => ({ t: Number(r.t), sorte: String(r.sorte ?? "") })).filter((r) => Number.isFinite(r.t) && r.sorte);
}

/** Mes réactions déjà laissées sur cette vidéo (ma fiche de « ceux qui l'ont vue », moins de 6 h). */
export async function mesReactionsVues(supabase: Supabase, m: MaisonSalons, video: string, q: string, maintenant = Date.now()): Promise<{ t: number; sorte: string; le: number }[]> {
  const f = await lireJson<FicheVue>(supabase, cheminVus(m, video, q)).catch(() => ({}) as FicheVue);
  if (!(Number(f.vu) > maintenant - 6 * 3600_000)) return [];
  return (Array.isArray(f.reactions) ? f.reactions : []).map((y) => ({ t: Number(y.t), sorte: s(y.sorte), le: Number(y.le) || 0 })).filter((y) => Number.isFinite(y.t) && y.t >= 0 && y.sorte);
}

/** Quelqu'un qui a vu la vidéo avant moi : `proche` en plus (le fil le dit). */
export type SpectateurAvant = ProcheDevantVideo & { proche: boolean };

/**
 * Ceux qui ont vu cette vidéo avant moi (`places` au plus) : mes proches d'abord, puis ceux qui ont le plus réagi, puis
 * les plus récents — les sept derniers jours, au moins une réaction, pas ceux de `exclus` ; leur figurine, leurs
 * réactions à leur seconde. `total` : combien ont réagi en tout (les fiches du dossier, sans les exclus).
 */
export async function spectateursDeLaVideo(supabase: Supabase, moi: Habitant, m: Lieu, id: string, o: { exclus: Set<string>; places: number; maintenant?: number }): Promise<{ avant: SpectateurAvant[]; total: number }> {
  const maintenant = o.maintenant ?? Date.now();
  const [noms, proches] = await Promise.all([lister(supabase, `decouvrir/salons-vus/${m}/${id}`, { limite: 1000, recents: true }), prochesDe(supabase, moi.id).catch(() => new Set<string>())]);
  const candidats = noms.map((e) => e.nom.replace(/\.json$/, "")).filter((x) => !o.exclus.has(x));
  const fiches = await Promise.all(candidats.slice(0, SPECTATEURS_AVANT.lus).map(async (x) => ({ q: x, f: await lireJson<FicheVue>(supabase, `decouvrir/salons-vus/${m}/${id}/${x}.json`).catch(() => ({}) as FicheVue) })));
  const ok = fiches.filter(({ f }) => s(f.h) && Number(f.vu) > maintenant - SPECTATEURS_AVANT.jours * 86_400_000 && Array.isArray(f.reactions) && f.reactions.length > 0);
  ok.sort((a, b) => Number(proches.has(s(b.f.h))) - Number(proches.has(s(a.f.h))) || (b.f.reactions?.length ?? 0) - (a.f.reactions?.length ?? 0) || Number(b.f.vu) - Number(a.f.vu));
  const avant: SpectateurAvant[] = [];
  for (const { q: x, f } of ok) {
    if (avant.length >= o.places) break;
    const h = s(f.h);
    if (!(await reapparaitDansLesSalons(supabase, h))) continue;
    // (🪑 30 novembre 2026 : une figurine d'avant le nouveau style apparaît aussi — son image de « Ma collection »)
    const figurine = await figurineDesSalles(supabase, h).catch(() => null);
    if (!figurine) continue;
    const reactions = (f.reactions ?? [])
      .map((y) => ({ t: Number(y.t), sorte: s(y.sorte) as ReactionVideo["sorte"], source: "rangee" as const, le: Number(y.le) || 0, ...(y.cote === "ange" || y.cote === "demon" ? { cote: y.cote as "ange" | "demon" } : {}) }))
      .filter((y) => Number.isFinite(y.t) && y.t >= 0 && y.sorte)
      .sort((a, b) => a.t - b.t);
    // 😇😈 (lot AD4) une de ses réactions vient de son ange ou de son démon : leurs rushes, pour la rejouer pareil
    const angeDemon = reactions.some((y) => y.cote) ? await import("./ange-demon-fabrique-serveur").then((x) => x.angeDemonDeQuelquun(supabase, h)).catch(() => null) : null;
    avant.push({ cle: x, prenom: s(f.prenom) || "Quelqu’un", figurine, vu: Number(f.vu) || 0, reactions, proche: proches.has(h), ...(angeDemon ? { angeDemon } : {}) });
  }
  return { avant, total: candidats.length };
}

/**
 * Ceux qui ont vu cette vidéo avant moi dans un salon ouvert (cinq au plus), comme `spectateursDeLaVideo` : pas moi, pas
 * ceux que je ne veux plus voir, pas ceux qui sont dans le salon en ce moment.
 */
export async function spectateursAvant(supabase: Supabase, moi: Habitant, salon: unknown, video: unknown, maintenant = Date.now()): Promise<Resultat<{ avant?: ProcheDevantVideo[] }>> {
  const r = await sonSalon(supabase, moi, salon);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  if (r.seance || groupeDuSalon(r.id)) return { avant: [] };
  const id = s(video);
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return { error: "Quelle vidéo ?", statut: 400 };
  const q = qui8(moi.id);
  const [caches, presents] = await Promise.all([mesCaches(supabase, moi.id), presentsFrais(supabase, r.m, r.id, maintenant)]);
  const { avant } = await spectateursDeLaVideo(supabase, moi, r.m, id, { exclus: new Set([q, ...caches, ...presents.map((p) => p.nom)]), places: SPECTATEURS_AVANT.places, maintenant });
  return {
    avant: avant.map(({ proche, ...x }) => {
      void proche;
      return x;
    }),
  };
}

/** (👥 lot A6) La vidéo est bien à la télé du salon du groupe : le mot va dans le cercle du groupe. */
async function laisserAuGroupe(supabase: Supabase, moi: Habitant, gid: string, video: string, texte: string): Promise<void> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return;
  const g = await lireJson<{ theme?: string }>(supabase, cheminGroupe(gid)).catch(() => ({}) as { theme?: string });
  const t = themeDe(g.theme) ?? themeDe("series")!;
  const v = (await videosDuSalonDuGroupe(supabase, gid, t.id, m)).find((x) => x.id === video);
  if (!v) return;
  const { publierAuGroupe } = await import("./discussion-groupe-serveur");
  await publierAuGroupe(supabase, moi, { id: v.id, titre: s(v.titre), chaine: s((v as { chaine?: string }).chaine), duree: Number(v.duree) || 0 }, { groupe: gid, texte, auSalon: true });
}

// ─── 🎵 (le lot M1) LA PLATINE DU SALON DE LA MUSIQUE ───
/**
 * 🎵 Proposer un morceau (`proposer-morceau` : un lien YouTube, ou un clip de la radio du jour), ❤️ en faire monter un
 * (`coeur-morceau`, celui de `q`), ↩️ retirer le sien (`retirer-morceau`) — dans le salon de la musique, quand on y est.
 */
export async function actionDePlatine(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ platine?: PlatineVue; part?: boolean; titre?: string }>> {
  const r = await sonSalon(supabase, moi, p.salon);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  if (r.seance || r.m === "prives" || !estSalonMusique(salonDe(r.id)?.theme)) return { error: PHRASES_PLATINE.pasMusique, statut: 400 };
  const m = r.m;
  const sid = r.id;
  const q = qui8(moi.id);
  const maintenant = Date.now();
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_SALONS.exclu, statut: 403 };
  const presents = await presentsFrais(supabase, m, sid, maintenant);
  if (!presents.some((x) => x.nom === q)) return { error: "Tu n’es plus dans ce salon : rentre d’abord.", statut: 409 };
  if (p.action === "proposer-morceau") {
    const [f, radio] = await Promise.all([lirePresent(supabase, m, sid, q), videosDuSalon(supabase, "musique", m).catch(() => [] as VideoSalon[])]);
    const choisi = await morceauPropose({ id: p.id, lien: p.lien }, radio);
    if (!choisi.video) return { error: choisi.error ?? PHRASES_PLATINE.pasIci, statut: 400 };
    const x = await proposerMorceau(supabase, { m, salon: sid, q, prenom: s(f.prenom) || "Quelqu’un", video: choisi.video }, maintenant);
    if (!x.platine) return { error: x.error, statut: x.statut };
    return { platine: vueDeLaPlatine(x.platine, q), titre: choisi.video.titre, ...(x.part ? { part: true } : {}) };
  }
  if (p.action === "coeur-morceau") {
    const de = s(p.q);
    const x = await aimerMorceau(supabase, { m, salon: sid, q, de }, maintenant);
    return x.platine ? { platine: vueDeLaPlatine(x.platine, q) } : { error: x.error, statut: x.statut };
  }
  if (p.action === "retirer-morceau") {
    const x = await retirerMorceau(supabase, { m, salon: sid, q }, maintenant);
    return x.platine ? { platine: vueDeLaPlatine(x.platine, q) } : { error: x.error, statut: x.statut };
  }
  return { error: "Demande incomplète.", statut: 400 };
}

/** 💬 La conversation du salon : tout ce qui s'est dit ces dernières 48 heures (les 80 derniers messages). */
export async function conversationDuSalon(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ messages?: MessageSalon[] }>> {
  const r = await sonSalon(supabase, moi, id);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  const caches = await mesCaches(supabase, moi.id);
  return { messages: await derniersMessages(supabase, r.m, r.id, { depuis: Date.now() - CONSERVE_MS, limite: 80, caches, aussiFichiers: true }) };
}

/**
 * 🚪 Sortir : sa place se libère tout de suite. 😴 (26 novembre 2026) Parti avant la fin de la vidéo (`t` secondes sur
 * `duree`, ce que sa télé montrait) : sa figurine s'endort à sa place — pas dans une séance chez quelqu'un.
 */
export async function sortirDuSalon(supabase: Supabase, moi: Habitant, id: unknown, vu: { t?: unknown; duree?: unknown } = {}): Promise<Resultat> {
  const r = await sonSalon(supabase, moi, id);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  if (!r.seance && Number(vu.t) > 0) {
    const f = await lirePresent(supabase, r.m, r.id, qui8(moi.id)).catch(() => ({}) as Partial<FichePresent>);
    if (f.q === qui8(moi.id)) await endormir(supabase, r.m, r.id, moi.id, f, Number(vu.t), Number(vu.duree));
  }
  await effacerPresent(supabase, r.m, r.id, qui8(moi.id));
  return {};
}

// ─── 🛡️ ne plus voir, signaler ───
/** 🙈 Ne plus voir quelqu'un : ses bulles disparaissent, partout (ou il revient, `non`). */
export async function nePlusVoir(supabase: Supabase, moi: Habitant, q: unknown, revoir = false): Promise<Resultat<{ caches?: string[] }>> {
  const x = s(q);
  if (!/^[A-Za-z0-9_-]{4,16}$/.test(x) || x === qui8(moi.id)) return { error: "Qui ?", statut: 400 };
  const avant = await mesCaches(supabase, moi.id);
  const caches = revoir ? avant.filter((y) => y !== x) : [...new Set([...avant, x])].slice(-200);
  oublier(`caches:${moi.id}`);
  if (!(await ecrireJson(supabase, cheminCaches(moi.id), { qs: caches, le: new Date().toISOString() }))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  return { caches };
}

/**
 * 🚩 Signaler quelqu'un (et le message en cause) : trois personnes différentes en une heure, et il quitte les salons
 * ouverts pour 24 heures ; l'administrateur le voit.
 */
export async function signalerAuSalon(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ exclu?: boolean }>> {
  const r = await sonSalon(supabase, moi, p.salon);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  // (👥 21 novembre 2026 : devant une télé aussi — un proche de proche peut y être ; l'administrateur le voit)
  const { m } = r;
  const sid = r.id;
  const auteur = qui8(moi.id);
  const cible = s(p.q);
  const motif = MOTIFS_SIGNALEMENT.find((x) => x === p.motif) ?? MOTIFS_SIGNALEMENT[3];
  if (!/^[A-Za-z0-9_-]{4,16}$/.test(cible) || cible === auteur) return { error: "Qui ?", statut: 400 };
  const f = await lirePresent(supabase, m, sid, cible);
  if (!f.q) return { error: "Cette personne n’est plus là.", statut: 404 };
  // (le message en cause, s'il est donné : sa copie, pour l'administrateur)
  const idm = s(p.message);
  const msg = /^\d{13}-[A-Za-z0-9_-]{4,16}-[0-9a-f]{6}$/.test(idm) ? await lireMessage(supabase, m, sid, idm) : {};
  return signalerHorsSalon(supabase, moi, { cible: { q: cible, h: s(f.h), prenom: s(f.prenom) }, salon: sid, lieu: m, motif, ...(msg.de === cible && msg.texte ? { texte: msg.texte } : {}) });
}

/**
 * 🚩 Le signalement lui-même (les salons, et 👥 le lot G8 : un membre d'un groupe) : rangé pour l'administrateur ; trois
 * personnes différentes en une heure, et il quitte les salons ouverts pour 24 heures.
 */
export async function signalerHorsSalon(
  supabase: Supabase,
  moi: Habitant,
  x: { cible: { q: string; h: string; prenom: string }; salon: string; lieu?: Lieu; motif: string; texte?: string },
): Promise<{ exclu: boolean }> {
  const auteur = qui8(moi.id);
  const m = x.lieu ?? "prives";
  const maintenant = Date.now();
  await ecrireJson(supabase, `${dossierSignalements(x.cible.q)}/${maintenant}-${auteur}.json`, {
    le: maintenant,
    motif: x.motif,
    salon: x.salon,
    maison: m,
    q: x.cible.q,
    h: x.cible.h,
    prenom: x.cible.prenom,
    auteur: { q: auteur, h: moi.id },
    ...(x.texte ? { texte: x.texte } : {}),
  });
  const l = await lister(supabase, dossierSignalements(x.cible.q), { limite: 60, recents: true });
  const auteurs = new Set(
    l
      .map((e) => e.nom.replace(/\.json$/, "").split("-"))
      .filter(([ms]) => maintenant - (Number(ms) || 0) < SIGNALEMENTS_FENETRE_MS)
      .map(([, a]) => a),
  );
  if (auteurs.size < SIGNALEMENTS_SEUIL) return { exclu: false };
  await exclureDesSalons(supabase, { q: x.cible.q, h: x.cible.h, prenom: x.cible.prenom, salon: x.salon, ...(m !== "prives" ? { maison: m } : {}), par: "signalements", ms: EXCLUSION_MS });
  return { exclu: true };
}

/** 🚫 Hors des salons ouverts pour un temps : sa fiche d'exclusion, et sa place libérée. */
async function exclureDesSalons(supabase: Supabase, x: { q: string; h: string; prenom: string; salon?: string; maison?: MaisonSalons; par: "signalements" | "administrateur"; ms: number }): Promise<void> {
  const maintenant = Date.now();
  await ecrireJson(supabase, cheminExclu(x.q), { q: x.q, h: x.h, prenom: x.prenom, salon: x.salon ?? "", par: x.par, le: maintenant, jusqua: maintenant + x.ms });
  if (x.maison && x.salon) await effacerPresent(supabase, x.maison, x.salon, x.q);
}

// ─── 🧭 l'accueil de Découvrir : les salons de mes passions, puis les autres ───
async function comptesDesSalons(supabase: Supabase, m: MaisonSalons): Promise<{ parTheme: Map<IdTheme, { presents: number; salons: number }>; plusVivant: { id: string; theme: IdTheme; presents: Entree[] } | null }> {
  const l = (await salonsEtPresents(supabase, m)).filter((x) => salonDe(x.id)).map((x) => ({ ...x, theme: salonDe(x.id)!.theme }));
  const parTheme = new Map<IdTheme, { presents: number; salons: number }>();
  for (const x of l) {
    const c = parTheme.get(x.theme) ?? { presents: 0, salons: 0 };
    parTheme.set(x.theme, { presents: c.presents + x.presents.length, salons: c.salons + (x.presents.length ? 1 : 0) });
  }
  // (🟢 la vitrine : le salon le plus rempli en ce moment)
  const plusVivant = l.filter((x) => x.presents.length).sort((a, b) => b.presents.length - a.presents.length)[0] ?? null;
  return { parTheme, plusVivant };
}

/**
 * 🟢 LA VITRINE (la maquette B) : le salon le plus rempli — ce qui passe à sa télé (la sélection du jour, à la même
 * seconde pour tous), les figurines de ceux qui y sont (cinq au plus) ; personne nulle part : le premier de ses salons.
 */
async function vitrineDesSalons(supabase: Supabase, m: MaisonSalons, plusVivant: { id: string; theme: IdTheme; presents: Entree[] } | null, premier: IdTheme | undefined): Promise<VitrineSalon | undefined> {
  const theme = plusVivant?.theme ?? premier;
  const t = theme ? themeDe(theme) : null;
  if (!theme || !t) return undefined;
  const [videos, figurines] = await Promise.all([
    videosDuSalon(supabase, theme, m).catch(() => [] as VideoSalon[]),
    plusVivant ? Promise.all(plusVivant.presents.slice(0, 5).map((e) => lirePresent(supabase, m, plusVivant.id, e.nom).then((f) => s(f.figurine?.src)).catch(() => ""))) : Promise.resolve([] as string[]),
  ]);
  const pos = videos.length ? positionTele(videos, Date.now()) : null;
  const v = pos ? videos[pos.i] : null;
  return { theme, e: t.e, nom: SALONS[theme].nom, presents: plusVivant?.presents.length ?? 0, ...(v ? { video: { id: v.id, titre: v.titre } } : {}), figurines: figurines.filter(Boolean) };
}

/** 🧭 Les cartes des salons (ses passions d'abord) ; `age` : il doit d'abord dire s'il a 18 ans. */
export async function accueilDesSalons(supabase: Supabase, moi: Habitant): Promise<{ age?: true; maison?: MaisonSalons; cartes: CarteSalon[]; vitrine?: VitrineSalon; invitations?: InvitationTele[]; demandes?: DemandeProche[] }> {
  // (🎬 lot D2 : les invitations devant la télé d'un proche ; 👯 lot D5 : les demandes de proche reçues dans un salon)
  const [invitations, demandes] = await Promise.all([mesInvitations(supabase, moi).catch(() => []), mesDemandes(supabase, moi).catch(() => [])]);
  const enPlus = { ...(invitations.length ? { invitations } : {}), ...(demandes.length ? { demandes } : {}) };
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return { age: true, cartes: [], ...enPlus };
  const themes = themesDesSalons(m);
  const [passions, { parTheme, plusVivant }] = await Promise.all([lirePassions(supabase, moi.id).catch(() => null), comptesDesSalons(supabase, m)]);
  const miens = new Set(passions?.passions ?? []);
  const premier = themes.find((t) => miens.has(t.id))?.id ?? themes[0]?.id;
  const decorsVus = new Map<PieceDuo, Promise<ScenePiece | null>>();
  const gradinsVus = new Map<IdGradin, Promise<GradinScene | null>>();
  const [cartes, vitrine] = await Promise.all([
    Promise.all(
    themes.map(async (t): Promise<CarteSalon> => {
      // (🎭 son gradin validé d'abord ; sinon la pièce de son décor)
      const g = gradinDuTheme(t.id);
      if (!gradinsVus.has(g)) gradinsVus.set(g, gradinDuSalon(supabase, t.id).catch(() => null));
      const gradin = await gradinsVus.get(g)!;
      const piece = SALONS[t.id].decor;
      if (!gradin && !decorsVus.has(piece)) decorsVus.set(piece, decorDuSalon(supabase, t.id));
      const scene = gradin ? null : await decorsVus.get(piece)!;
      const image = gradin?.image ?? scene?.panorama;
      const c = parTheme.get(t.id) ?? { presents: 0, salons: 0 };
      return { theme: t.id, e: t.e, nom: SALONS[t.id].nom, presents: c.presents, salons: c.salons, mien: miens.has(t.id), decor: image ? { src: image.src, flou: image.flou } : null };
    }),
    ),
    vitrineDesSalons(supabase, m, plusVivant, premier).catch(() => undefined),
  ]);
  return { maison: m, cartes: [...cartes.filter((c) => c.mien), ...cartes.filter((c) => !c.mien)], ...(vitrine ? { vitrine } : {}), ...enPlus };
}

// ─── 🎞️ (le lot F1, 23 novembre 2026 ; `docs/univers/fil.md`) LE FIL DE DÉCOUVRIR : TOUS LES SALONS ───
/** Une bulle, en quelques signes : le texte, ou l'emoji d'une réaction, d'un geste. */
function texteDeBulle(x: MessageSalon): string {
  if (x.sorte === "texte") return s(x.texte);
  if (x.sorte === "reaction") return (reactionDe(x.cle) ?? reactionMusiqueDe(x.cle))?.e ?? "";
  return gesteDe(x.cle)?.e ?? "";
}
/** 🎆 Une vraie réaction passée d'un salon vide, pour son grand moment sur la carte du fil (un proche d'abord). */
async function momentDuFil(supabase: Supabase, messages: (MessageSalon & { h?: string })[], q: string, proches: Set<string>): Promise<MomentFil | null> {
  const candidats = messages
    .filter((msg) => msg.de !== q && msg.sorte === "reaction" && msg.h && momentDeReaction(msg.cle))
    .sort((a, b) => b.le - a.le);
  // (un proche d'abord, sinon la plus récente ; une personne, une fois)
  const ordre = [...candidats.filter((x) => proches.has(x.h!)), ...candidats.filter((x) => !proches.has(x.h!))].filter((x, i, l) => l.findIndex((y) => y.h === x.h) === i).slice(0, 3);
  let choisi: { msg: (typeof ordre)[number]; src: string } | null = null;
  for (const msg of ordre) {
    const src = s((await figurineDeLaMaison(supabase, msg.h!).catch(() => null))?.src);
    if (src) {
      choisi = { msg, src };
      break;
    }
  }
  if (!choisi) return null;
  const mo = momentDeReaction(choisi.msg.cle)!;
  return { id: choisi.msg.id, q: choisi.msg.de, prenom: choisi.msg.prenom || "Quelqu’un", cle: mo.cle, mot: motDuMoment(mo, choisi.msg.id), le: choisi.msg.le, src: choisi.src };
}

/**
 * 🎞️ Les salons du fil : d'abord ceux où il y a quelqu'un d'autre que lui, en ce moment — pour chaque thème, le plus
 * rempli : ses présents (prénom, figurine, place), les bulles des dix dernières minutes (sans ceux qu'il ne veut plus
 * voir), ses passions d'abord, puis les plus remplis. Puis (le propriétaire, le 23 novembre 2026 : « on ne me propose pas
 * de salon, même s'il est vide ? ») tous les autres, sans personne en ce moment : ses passions, la musique, puis le reste —
 * avec ce qui s'y est dit aujourd'hui (`traces` : qui, quoi, quand ; jamais une fausse présence). Pour chacun : son
 * gradin, ce qui passe à sa télé (🎵 le morceau proposé, et qui l'a choisi). `age` : il doit d'abord dire s'il a 18 ans.
 */
export async function salonsEnDirect(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<{ age?: true; salons: SalonFil[] }> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return { age: true, salons: [] };
  const q = qui8(moi.id);
  const themes = themesDesSalons(m);
  const permis = new Set(themes.map((t) => t.id));
  const l = (await salonsEtPresents(supabase, m, maintenant))
    .filter((x) => salonDe(x.id) && permis.has(salonDe(x.id)!.theme))
    .map((x) => ({ id: x.id, n: salonDe(x.id)!.n, theme: salonDe(x.id)!.theme, presents: x.presents.filter((p) => p.nom !== q) }));
  const parTheme = new Map<IdTheme, (typeof l)[number]>();
  for (const x of l) if (x.presents.length && x.presents.length > (parTheme.get(x.theme)?.presents.length ?? 0)) parTheme.set(x.theme, x);
  const [passions, caches, proches] = await Promise.all([lirePassions(supabase, moi.id).catch(() => null), mesCaches(supabase, moi.id), prochesDe(supabase, moi.id).catch(() => new Set<string>())]);
  const miens = new Set(passions?.passions ?? []);
  const gradinsVus = new Map<IdGradin, Promise<GradinScene | null>>();
  const enDirect = [...parTheme.values()].sort((a, b) => Number(miens.has(b.theme)) - Number(miens.has(a.theme)) || b.presents.length - a.presents.length).slice(0, 8);
  // (🪑 les autres, sans personne : ses passions, la musique, puis le reste, dans l'ordre du catalogue ; leur premier salon)
  const rang = (t: IdTheme) => (miens.has(t) ? 0 : estSalonMusique(t) ? 1 : 2);
  const vides = themes
    .map((t) => t.id)
    .filter((t) => !parTheme.has(t))
    .sort((a, b) => rang(a) - rang(b))
    .map((theme) => {
      const siens = l.filter((x) => x.theme === theme).sort((a, b) => a.n - b.n);
      return { id: siens[0]?.id ?? idSalon(theme, 1), theme, presents: [] as Entree[], existe: siens.length > 0, ids: siens.map((x) => x.id) };
    });
  const bulleDuFil = (msg: MessageSalon): BulleFil => ({ id: msg.id, q: msg.de, prenom: msg.prenom, texte: texteDeBulle(msg), le: msg.le });
  const salons = await Promise.all(
    [...enDirect.map((x) => ({ ...x, existe: true, ids: [x.id] })), ...vides].map(async (x): Promise<SalonFil> => {
      const t = themeDe(x.theme)!;
      const vide = !x.presents.length;
      const g = gradinDuTheme(x.theme);
      if (!gradinsVus.has(g)) gradinsVus.set(g, gradinDuSalon(supabase, x.theme).catch(() => null));
      const [fiches, messages, gradin, videos, platine] = await Promise.all([
        Promise.all(x.presents.slice(0, PLACES_SALON).map((p) => lirePresent(supabase, m, x.id, p.nom))),
        // (en direct : les bulles des dix dernières minutes ; vide : ce qui s'est dit aujourd'hui, dans ses salons)
        vide
          ? Promise.all(x.ids.slice(0, 3).map((id) => derniersMessages(supabase, m, id, { depuis: maintenant - TRACES_MS, limite: 6, caches, avecH: true }).catch(() => [] as (MessageSalon & { h?: string })[]))).then((ll) => ll.flat())
          : derniersMessages(supabase, m, x.id, { depuis: maintenant - BULLES_FRAICHES_MS, limite: 8, caches }),
        gradinsVus.get(g)!,
        videosDuSalon(supabase, x.theme, m).catch(() => [] as VideoSalon[]),
        estSalonMusique(x.theme) && x.existe ? platineAJour(supabase, m, x.id, maintenant).catch(() => null) : Promise.resolve(null),
      ]);
      const pos = videos.length ? positionTele(videos, maintenant) : null;
      const v = platine?.enCours ? platine.enCours.video : pos ? videos[pos.i] : null;
      // 🎆 (maquette « Salon et réactions », validée le 27/11 : « je préférerais voir une seule réaction d'une personne avec
      // le nouveau design ») salon vide : UNE vraie réaction de la journée, en grand moment — un proche d'abord, sinon la
      // plus récente ; sa figurine lue sur sa fiche du salon (sans elle : pas de grand moment, jamais une figurine inventée)
      const moment = vide ? await momentDuFil(supabase, messages as (MessageSalon & { h?: string })[], q, proches) : null;
      const bulles = messages
        .filter((msg) => msg.de !== q)
        .sort((a, b) => a.le - b.le)
        .map(bulleDuFil)
        .filter((b) => b.texte);
      return {
        sorte: "salon",
        id: x.id,
        theme: x.theme,
        e: t.e,
        nom: SALONS[x.theme].nom,
        mien: miens.has(x.theme),
        presents: fiches.filter((f) => f.q).map((f) => ({ q: s(f.q), prenom: s(f.prenom) || "Quelqu’un", src: s(f.figurine?.src), place: Number(f.place) || 0, ...(s(f.bonjour).startsWith("/api/direct/bonjour/") ? { bonjour: s(f.bonjour) } : {}) })),
        bulles: vide ? [] : bulles.slice(-4),
        ...(vide ? { traces: bulles.slice(-3) } : {}),
        ...(moment ? { moment } : {}),
        gradin: gradin ? { src: gradin.image.src, flou: gradin.image.flou, places: gradin.places } : null,
        video: v ? { id: v.id, titre: v.titre, chaine: v.chaine, ...(v.publiee ? { publiee: v.publiee } : {}), ...(typeof v.vues === "number" ? { vues: v.vues } : {}) } : null,
        ...(estSalonMusique(x.theme) ? { morceau: platine?.enCours ? { titre: platine.enCours.video.titre, prenom: platine.enCours.prenom } : null } : {}),
      };
    }),
  );
  // (un salon « en direct » dont les fiches ont disparu entre-temps n'est pas montré comme plein)
  return { salons: salons.filter((x, i) => i >= enDirect.length || x.presents.length) };
}

// ─── 🛡️ l'administration (`/admin/humain/salons`) ───
export type SalonEnCours = { maison: MaisonSalons; id: string; nom: string; presents: { q: string; prenom: string }[]; messages24h: number };
export type SignalementVu = { le: number; q: string; prenom: string; motif: string; salon: string; texte?: string; par: string; ecrit?: string };
export type ExclusionVue = { q: string; prenom: string; jusqua: number; par: string; salon: string };

/** 🗑️ (discussions des vidéos, lot A7) un mot écrit sous une vidéo (🌍) ou dans le cercle d'un groupe (👥) */
// (🪧 phase 1, lot P3 : une pancarte plantée à la seconde s'efface pareil — `decouvrir/pancartes/<maison>/<vidéo>/<q>.json`)
const CHEMIN_ECRIT = /^((decouvrir\/ecrits\/(adultes|jeunes)\/[A-Za-z0-9_-]{11}|groupes\/videos\/g-\d{13}-[A-Za-z0-9_-]{4,16}-[0-9a-f]{6}\/[A-Za-z0-9_-]{11})\/\d{13}-[A-Za-z0-9_-]{4,16}-[0-9a-f]{6}|decouvrir\/pancartes\/(adultes|jeunes)\/[A-Za-z0-9_-]{11}\/[A-Za-z0-9_-]{4,16})\.json$/;
export async function effacerEcritParAdministrateur(supabase: Supabase, chemin: unknown): Promise<{ ok?: true; error?: string; statut?: number }> {
  const c = s(chemin);
  if (!CHEMIN_ECRIT.test(c)) return { error: "Quel mot ?", statut: 400 };
  await effacer(supabase, [c]);
  return { ok: true };
}

export async function administrationDesSalons(supabase: Supabase): Promise<{ salons: SalonEnCours[]; signalements: SignalementVu[]; exclus: ExclusionVue[] }> {
  const maintenant = Date.now();
  const salons = (
    await Promise.all(
      (["adultes", "jeunes"] as const).map(async (m) => {
        const noms = (await salonsEtPresents(supabase, m, maintenant)).map((x) => x.id).filter((n) => salonDe(n));
        return Promise.all(
          noms.map(async (id): Promise<SalonEnCours> => {
            const [presents, messages, enTable] = await Promise.all([
              presentsFrais(supabase, m, id, maintenant),
              lister(supabase, dossierMessages(m, id), { limite: 100, recents: true }),
              lignesIci(supabase, dossierSalon(m, id), maintenant - 24 * 3600_000, 100).catch(() => null),
            ]);
            const fiches = await Promise.all(presents.map((p) => lirePresent(supabase, m, id, p.nom)));
            const x = salonDe(id)!;
            return { maison: m, id, nom: nomDuSalon(x.theme, x.n), presents: fiches.filter((f) => f.q).map((f) => ({ q: s(f.q), prenom: s(f.prenom) })), messages24h: messages.filter((e) => maintenant - (Number(e.nom.split("-")[0]) || 0) < 24 * 3600_000).length + (enTable?.length ?? 0) };
          }),
        );
      }),
    )
  ).flat();
  const cibles = (await lister(supabase, "decouvrir/signalements")).map((e) => e.nom).slice(0, 40);
  const signalements = (
    await Promise.all(
      cibles.map(async (q) => {
        const l = (await lister(supabase, dossierSignalements(q), { limite: 10, recents: true })).filter((e) => maintenant - (Number(e.nom.split("-")[0]) || 0) < 7 * 24 * 3600_000);
        const lus = await Promise.all(l.map((e) => lireJson<Record<string, unknown>>(supabase, `${dossierSignalements(q)}/${e.nom}`)));
        return lus.map((x): SignalementVu => ({ le: Number(x.le) || 0, q, prenom: s(x.prenom), motif: s(x.motif), salon: s(x.salon), ...(s(x.texte) ? { texte: s(x.texte) } : {}), par: s((x.auteur as { q?: string } | undefined)?.q), ...(CHEMIN_ECRIT.test(s(x.ecrit)) ? { ecrit: s(x.ecrit) } : {}) }));
      }),
    )
  )
    .flat()
    .sort((a, b) => b.le - a.le)
    .slice(0, 60);
  const exclusFichiers = await lister(supabase, "decouvrir/exclus");
  const exclus = (await Promise.all(exclusFichiers.map((e) => lireJson<Record<string, unknown>>(supabase, `decouvrir/exclus/${e.nom}`))))
    .filter((x) => Number(x.jusqua) > maintenant)
    .map((x): ExclusionVue => ({ q: s(x.q), prenom: s(x.prenom), jusqua: Number(x.jusqua), par: s(x.par), salon: s(x.salon) }));
  return { salons: salons.filter((x) => x.presents.length || x.messages24h), signalements, exclus };
}

/** L'administrateur exclut quelqu'un des salons ouverts (24 h, ou plus), ou le réintègre. */
export async function exclusionParAdministrateur(supabase: Supabase, p: Record<string, unknown>): Promise<Resultat> {
  const q = s(p.q);
  if (!/^[A-Za-z0-9_-]{4,16}$/.test(q)) return { error: "Qui ?", statut: 400 };
  if (p.action === "reintegrer") {
    await effacer(supabase, [cheminExclu(q)]);
    return {};
  }
  const heures = Math.min(24 * 365, Math.max(1, Math.round(Number(p.heures) || 24)));
  // (son prénom, d'après le salon où il est, ou un signalement)
  const salons = await administrationDesSalons(supabase);
  const ici = salons.salons.find((x) => x.presents.some((y) => y.q === q));
  const prenom = ici?.presents.find((y) => y.q === q)?.prenom ?? salons.signalements.find((x) => x.q === q)?.prenom ?? "";
  await exclureDesSalons(supabase, { q, h: "", prenom, ...(ici ? { salon: ici.id, maison: ici.maison } : {}), par: "administrateur", ms: heures * 3600_000 });
  return {};
}


// ═══ 🛋️ LE LOT D2 : LA SÉANCE CHEZ MOI — ma pièce, ma télé, jusqu'à trois proches ═══════════════════════════════════
// `decouvrir/salons/prives/chez-<q de l'hôte>/` : `presents/`, `messages/` (comme un salon ouvert), `invites/<q>.json`
// (qui peut entrer), `tele.json` (la télé que l'hôte mène). Chez l'invité : `<habitant>/invitations-tele/<q>.json`.
const idSeance = (qHote: string) => `chez-${qHote}`;
const seanceDe = (id: unknown): string | null => /^chez-([A-Za-z0-9_-]{4,16})$/.exec(String(id ?? ""))?.[1] ?? null;
const cheminInvite = (qHote: string, q: string) => `${dossierSalon("prives", idSeance(qHote))}/invites/${q}.json`;
const cheminTeleSeance = (qHote: string) => `${dossierSalon("prives", idSeance(qHote))}/tele.json`;
const dossierInvitations = (h: string) => `${h}/invitations-tele`;
/** ➕ (le lot B) une place libre réservée par un lien WhatsApp : `places/<jeton>.json` ({ h, le, pris?, prisLe? }). */
const cheminPlace = (qHote: string, jeton: string) => `${dossierSalon("prives", idSeance(qHote))}/places/${jeton}.json`;
const jetonValide = (x: unknown) => (/^[A-Za-z0-9_-]{12,32}$/.test(String(x ?? "")) ? String(x) : null);
/** 🎬 (« Regarder à deux ») ce que la séance attend : la vidéo proposée, à regarder avec lui. */
const cheminEnsemble = (qHote: string) => `${dossierSalon("prives", idSeance(qHote))}/ensemble.json`;
type Ensemble = { de?: string; avec?: string | string[]; video?: VideoSalon; le?: number; fait?: number; faits?: string[]; prevenu?: number };
/** (avec qui : un proche — « Regarder à deux » —, ou ceux qu'il a invités sur une vidéo de sa télé du jour) */
const avecQui = (e: Ensemble): string[] => (Array.isArray(e.avec) ? e.avec : e.avec ? [e.avec] : []).map(s).filter(Boolean);

/** (son invitation devant cette télé : quand, 🎞️ la vidéo qu'il garde, 👥 l'invité qui l'a invité à sa place libre) */
type FicheInvite = { h?: string; le?: number; titre?: string; video?: VideoSalon; par?: string };
async function lireInvite(supabase: Supabase, qHote: string, q: string): Promise<FicheInvite | null> {
  const f = await lireJson<FicheInvite>(supabase, cheminInvite(qHote, q)).catch(() => ({}) as FicheInvite);
  return Date.now() - (Number(f.le) || 0) < INVITATION_MS ? f : null;
}
async function invite(supabase: Supabase, qHote: string, q: string): Promise<boolean> {
  return Boolean(await lireInvite(supabase, qHote, q));
}
const videoValide = (v: unknown): VideoSalon | null => {
  const x = (v ?? {}) as Partial<VideoSalon>;
  return /^[A-Za-z0-9_-]{11}$/.test(s(x.id)) ? { id: s(x.id), titre: s(x.titre), chaine: s(x.chaine), duree: Number(x.duree) || 0 } : null;
};
async function lireTeleSeance(supabase: Supabase, qHote: string): Promise<TeleSeance | null> {
  const t = await lireJson<TeleSeance>(supabase, cheminTeleSeance(qHote)).catch(() => ({}) as Partial<TeleSeance>);
  return t.video?.id && Number.isFinite(t.depart) ? (t as TeleSeance) : null;
}

/**
 * 🚪 Entrer dans une séance : chez moi (`chez` = « moi ») ou chez un proche qui m'a invité (sa clé). Quatre places ; sa
 * pièce de Ma maison (sinon le salon du catalogue) ; la télé qu'il mène — l'hôte, en arrivant, la trouve prête (la
 * première vidéo de sa télé du jour).
 */
export async function entrerChez(supabase: Supabase, moi: Habitant, chez: unknown, jetonPlace?: unknown, revoir?: unknown): Promise<Resultat<{ ouverture?: OuvertureSalonOuvert; figurine?: true }>> {
  const hHote = chez === "moi" ? moi.id : await hDeCle(supabase, chez).catch(() => null);
  if (!hHote) return { error: "Cette maison n’existe pas.", statut: 404 };
  const qHote = qui8(hHote);
  const q = qui8(moi.id);
  const hote = hHote === moi.id;
  // (➕ le lot B : un lien WhatsApp qui réserve une place libre — il s'y assoit, et ils deviennent proches ; 🎞️ son
  // invitation, lue une fois : elle porte peut-être la vidéo qu'il garde)
  let monInvite = hote ? null : await lireInvite(supabase, qHote, q);
  if (!hote && !monInvite) {
    const jeton = jetonValide(jetonPlace);
    if (!jeton) return { error: PHRASES_SALONS.pasInvite, statut: 403 };
    if (!(await figurineDeLaMaison(supabase, moi.id).catch(() => null))) return { error: PHRASES_SALONS.sansFigurine, statut: 409, figurine: true };
    const r = await prendrePlace(supabase, hHote, qHote, moi, jeton);
    if (r) return { error: r, statut: 403 };
    monInvite = await lireInvite(supabase, qHote, q);
  }
  // (😴 j'entre : ma figurine endormie ailleurs s'en va)
  await reveiller(supabase, moi.id);
  const m: Lieu = "prives";
  const id = idSeance(qHote);
  const [figurine, prenom, prenomHote, presents, piece, cle, teleDuJour, deja, saCle] = await Promise.all([
    figurineDeLaMaison(supabase, moi.id).catch(() => null),
    prenomDe(supabase, moi).catch(() => ""),
    hote ? Promise.resolve("") : prenomDuCompte(supabase, hHote),
    presentsFrais(supabase, m, id),
    lireSaPiece(supabase, hHote).catch(() => null),
    poserProfil(supabase, hHote).catch(() => ""),
    hote ? maTeleDuJour(supabase, moi.id).catch(() => null) : Promise.resolve(null),
    lireTeleSeance(supabase, qHote),
    hote ? Promise.resolve("") : poserProfil(supabase, moi.id).catch(() => ""),
  ]);
  const maCle = hote ? cle : saCle;
  if (!figurine) return { error: PHRASES_SALONS.sansFigurine, statut: 409, figurine: true };
  const autres = presents.filter((p) => p.nom !== q);
  if (autres.length >= PLACES_SEANCE) return { error: "Toutes les places sont prises.", statut: 409 };
  const fiches = await Promise.all(autres.map((p) => lirePresent(supabase, m, id, p.nom)));
  const prises = new Set(fiches.map((f) => Number(f.place)));
  // (l'hôte au milieu, devant ; ses proches à côté)
  const place = hote && !prises.has(0) ? 0 : [...Array(PLACES_SEANCE).keys()].find((k) => !prises.has(k)) ?? 0;
  const maintenant = Date.now();
  // (👥 sa maison, sur sa fiche : entre proches et proches de proches, « 🏠 Voir sa maison » — sa maison décide qui entre)
  const double = await sonDoubleDeSalon(supabase, moi.id);
  const fiche: FichePresent = { q, h: moi.id, prenom: prenom || "Quelqu’un", figurine, place, arrive: maintenant, ecrits: [], ...(maCle ? { maison: maCle } : {}), ...double };
  if (!(await ecrirePresent(supabase, m, id, q, fiche, { arrive: true }))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  // (👀 « Ma figurine », lot 2 : ceux de la séance voient sa figurine, et il les voit)
  await noterVusAuSalon(supabase, { h: moi.id, prenom: fiche.prenom }, fiches);
  void nettoyerMessages(supabase, m, id, maintenant);
  // (🎬 « Regarder à deux » : son proche arrive pour la vidéo proposée, et l'hôte n'est pas là — il est prévenu, une fois)
  if (!hote && !presents.some((p) => p.nom === qHote)) await prevenirLHote(supabase, hHote, qHote, moi.id, prenom, maintenant).catch(() => undefined);
  // (l'hôte arrive : sa télé est prête — la première vidéo de sa télé du jour, si rien ne passe depuis six heures)
  const videos: VideoSalon[] = (teleDuJour?.videos ?? []).map((v) => ({ id: v.id, titre: v.titre, chaine: v.chaine, duree: v.duree }));
  let seance = deja && maintenant - deja.depart < INVITATION_MS ? deja : null;
  // (📼 section 31 : « Revoir » — chez moi, la télé se cale sur cette vidéo déjà vue, depuis le début ; mes amis qui l'ont
  // vue y rejouent leurs réactions)
  const aRevoir = hote && revoir ? await maVideo(supabase, moi.id, revoir).catch(() => null) : null;
  if (aRevoir) {
    seance = { video: { id: aRevoir.id, titre: aRevoir.titre, chaine: aRevoir.chaine, duree: aRevoir.duree }, depart: maintenant, n: (deja?.n ?? 0) + 1 };
    await ecrireJson(supabase, cheminTeleSeance(qHote), seance);
  }
  if (hote && !seance && videos.length) {
    seance = { video: videos[0], depart: maintenant, n: (deja?.n ?? 0) + 1 };
    await ecrireJson(supabase, cheminTeleSeance(qHote), seance);
  }
  const decor = (piece ? await sceneDeLaMaison(supabase, piece).catch(() => null) : null) ?? (await decorDuSalon(supabase, "series"));
  const messages = await derniersMessages(supabase, m, id, { depuis: maintenant - CONSERVE_MS, limite: 20, caches: [], aussiFichiers: true });
  const nomHote = hote ? prenom : prenomHote;
  // (🎞️ « il garde sa vidéo » : invité avec une vidéo, il la regarde depuis le début, à son rythme — ensemble en direct
  // tant que l'hôte est dessus)
  const gardee = videoValide(monInvite?.video);
  return {
    ouverture: {
      salon: { id, n: 1, nom: PHRASES_SALONS.chez(nomHote || "toi"), maison: m, seance: { hote, prenom: nomHote, cle } },
      moi: q,
      presents: [...fiches.filter((f) => f.q).map(publicDe), publicDe(fiche)],
      messages,
      caches: [],
      decor,
      gradin: null,
      tele: { videos, maintenant, seance, ...(gardee ? { gardee } : {}) },
    },
  };
}
/**
 * 🎞️ (21 novembre 2026) LA VIDÉO D'UNE SÉANCE, POUR Y RÉAGIR : l'hôte ou un invité — celle qui passe à la télé de l'hôte,
 * ou celle que l'invité garde (son invitation). Ses réactions s'y gardent à la seconde, même si elle n'est pas à sa télé
 * du jour ; et il y voit celles de ses proches. Rien d'autre : `null`.
 */
export async function videoDeLaSeance(supabase: Supabase, moi: Habitant, salon: unknown, id: unknown): Promise<VideoSalon | null> {
  const qHote = seanceDe(salon);
  const i = s(id);
  if (!qHote || !/^[A-Za-z0-9_-]{11}$/.test(i)) return null;
  const hote = qHote === qui8(moi.id);
  const [tele, monInvite] = await Promise.all([lireTeleSeance(supabase, qHote), hote ? Promise.resolve(null) : lireInvite(supabase, qHote, qui8(moi.id))]);
  if (!hote && !monInvite) return null;
  if (tele?.video.id === i) return tele.video;
  const gardee = videoValide(monInvite?.video);
  return gardee?.id === i ? gardee : null;
}
/** Le prénom de l'hôte (son compte, sinon sa fiche de figurine). */
async function prenomDuCompte(supabase: Supabase, h: string): Promise<string> {
  const { data } = await supabase.from("human_habitants").select("prenom").eq("id", h).maybeSingle();
  const p = s((data as { prenom?: string } | null)?.prenom) || (await prenomDe(supabase, { id: h } as Habitant).catch(() => ""));
  return p || "Ton proche";
}

/** 📺 L'hôte mène la télé : une vidéo de sa télé du jour, « Suivante », la pause, la reprise. */
export async function teleDeLaSeance(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ seance?: TeleSeance }>> {
  const qHote = seanceDe(p.salon);
  // (🎞️ 21 novembre 2026 : ensemble sur la même vidéo, l'invité aussi la met en pause et la reprend — pour tout le monde ;
  // choisir la vidéo reste à l'hôte : c'est sa télé du jour)
  const hote = qHote === qui8(moi.id);
  const pauseOuReprise = p.quoi === "pause" || p.quoi === "jouer" || p.quoi === "aller";
  if (!qHote || (!hote && !(pauseOuReprise && (await invite(supabase, qHote, qui8(moi.id)))))) return { error: "C’est l’hôte qui mène la télé.", statut: 403 };
  const t = await lireTeleSeance(supabase, qHote);
  const maintenant = Date.now();
  let seance: TeleSeance | null = null;
  // (🎞️ à plusieurs, deux peuvent toucher en même temps : déjà en pause, ou déjà partie — rien ne bouge)
  if ((p.quoi === "pause" && t?.pause !== undefined) || (p.quoi === "jouer" && t && t.pause === undefined)) return { seance: t! };
  // (💬 « Ce qui s'est dit » : toucher une ligne revoit le moment — ensemble, pour tout le monde)
  if (p.quoi === "aller" && t) {
    const a = Math.max(0, Math.min(Number(p.t) || 0, Math.max(0, (t.video.duree || 1e6) - 1)));
    seance = t.pause !== undefined ? { ...t, pause: a, depart: maintenant - a * 1000, n: t.n + 1 } : { ...t, depart: maintenant - a * 1000, n: t.n + 1 };
  } else if (p.quoi === "pause" && t) seance = { ...t, pause: (maintenant - t.depart) / 1000, n: t.n + 1 };
  else if (p.quoi === "jouer" && t) seance = { ...t, depart: maintenant - (t.pause ?? 0) * 1000, pause: undefined, n: t.n + 1 };
  else if (p.quoi === "video" || p.quoi === "suivante") {
    const videos = (await maTeleDuJour(supabase, moi.id).catch(() => null))?.videos ?? [];
    const k = p.quoi === "suivante" ? videos.findIndex((v) => v.id === t?.video.id) + 1 : videos.findIndex((v) => v.id === s(p.id));
    const v = videos[k] ?? (p.quoi === "suivante" ? videos[0] : undefined);
    if (!v) return { error: "Cette vidéo n’est pas à ta télé.", statut: 404 };
    seance = { video: { id: v.id, titre: v.titre, chaine: v.chaine, duree: v.duree }, depart: maintenant, n: (t?.n ?? 0) + 1 };
  }
  if (!seance) return { error: "Demande incomplète.", statut: 400 };
  const { pause, ...reste } = seance;
  const ecrit = pause === undefined ? reste : seance;
  if (!(await ecrireJson(supabase, cheminTeleSeance(qHote), ecrit))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  return { seance: ecrit as TeleSeance };
}

/**
 * 👥 Inviter jusqu'à trois proches (des deux côtés) devant ma télé : chacun voit l'invitation dans Découvrir (« Venir »
 * / « Pas maintenant ») et reçoit une notification ; elle tient six heures.
 */
export async function inviterChezMoi(supabase: Supabase, moi: Habitant, cles: unknown, o: { titre?: string; video?: VideoSalon } = {}): Promise<Resultat<{ invites?: string[] }>> {
  const l = (Array.isArray(cles) ? cles : []).map(s).filter(Boolean);
  if (!l.length) return { error: "Qui invites-tu ?", statut: 400 };
  if (l.length > INVITES_MAX) return { error: `${INVITES_MAX} proches au plus.`, statut: 400 };
  const [prenom, maCle] = await Promise.all([prenomDe(supabase, moi).catch(() => ""), poserProfil(supabase, moi.id)]);
  const qMoi = qui8(moi.id);
  const maintenant = Date.now();
  const invites: string[] = [];
  for (const cle of l) {
    const h = await hDeCle(supabase, cle).catch(() => null);
    if (!h || h === moi.id || !(await seParlent(supabase, moi.id, h).catch(() => false))) continue;
    const q = qui8(h);
    // (une invitation par proche toutes les dix minutes : pas de pluie de notifications)
    const avant = await lireJson<{ le?: number; titre?: string }>(supabase, cheminInvite(qMoi, q)).catch(() => ({}) as { le?: number; titre?: string });
    const recente = maintenant - (Number(avant.le) || 0) < 10 * 60_000;
    const avec = { ...(o.titre ? { titre: o.titre } : {}), ...(o.video ? { video: o.video } : {}) };
    await ecrireJson(supabase, cheminInvite(qMoi, q), { h, le: maintenant, ...avec });
    await ecrireJson(supabase, `${dossierInvitations(h)}/${qMoi}.json`, { cle: maCle, prenom: prenom || "Ton proche", le: maintenant, ...avec });
    // (🙋 lot F3 : il avait demandé à nous rejoindre depuis le fil — c'est fait, sa demande s'en va)
    await effacer(supabase, [cheminDemandeRejoindre(qMoi, q)]);
    // (🎬 « Regarder à deux » : une vidéo proposée se dit — une autre vidéo passe même après une invitation récente ; la
    // même, non : pas de pluie de notifications)
    const notif = o.titre
      ? { titre: PHRASES_REGARDER.notifTitre(prenom || "Ton proche", o.titre), corps: PHRASES_REGARDER.notifCorps }
      : { titre: PHRASES_SALONS.invitation(prenom || "Ton proche"), corps: "Viens t’asseoir : on regarde la même vidéo, en même temps." };
    if (!recente || (o.titre && o.titre !== avant.titre)) await prevenirUnHabitantAppli(supabase, h, { ...notif, url: `/univers/salons?chez=${maCle}`, tag: `tele-${qMoi}` }).catch(() => "rien");
    invites.push(cle);
  }
  if (!invites.length) return { error: "Ces personnes ne sont pas tes proches.", statut: 403 };
  return { invites };
}

/**
 * 👥 (21 novembre 2026, le propriétaire : « s'il reste un siège de libre […] mon ami peut inviter un ami à lui aussi, juste
 * en cliquant sur le siège de libre » ; puis « non, juste invité ») L'INVITÉ INVITE : assis chez un proche, j'invite un de
 * MES proches à une place libre. Il devient invité de la séance (six heures) — pas le proche de l'hôte : l'hôte est
 * prévenu, et l'ajoute s'il veut depuis sa fiche. Chez moi : `inviterChezMoi`.
 */
export async function inviterALaSeance(supabase: Supabase, moi: Habitant, salon: unknown, chez: unknown, cles: unknown): Promise<Resultat<{ invites?: string[] }>> {
  const qHote = seanceDe(salon);
  const q = qui8(moi.id);
  if (!qHote || qHote === q) return inviterChezMoi(supabase, moi, cles);
  const hHote = await hoteDeLaSeance(supabase, qHote, chez);
  if (!hHote) return { error: "Cette maison n’existe pas.", statut: 404 };
  const l = (Array.isArray(cles) ? cles : []).map(s).filter(Boolean);
  if (!l.length) return { error: "Qui invites-tu ?", statut: 400 };
  const [monInvite, presents] = await Promise.all([lireInvite(supabase, qHote, q), presentsFrais(supabase, "prives", idSeance(qHote))]);
  if (!monInvite) return { error: PHRASES_SALONS.pasInvite, statut: 403 };
  const libres = PLACES_SEANCE - presents.length;
  if (libres <= 0) return { error: "Toutes les places sont prises.", statut: 409 };
  if (l.length > libres) return { error: libres > 1 ? `${libres} places libres au plus.` : "Une seule place libre.", statut: 400 };
  const [prenom, prenomHote, cleHote] = await Promise.all([prenomDe(supabase, moi).catch(() => ""), prenomDuCompte(supabase, hHote), poserProfil(supabase, hHote).catch(() => "")]);
  if (!cleHote) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  const maintenant = Date.now();
  const invites: string[] = [];
  for (const cle of l) {
    const h = await hDeCle(supabase, cle).catch(() => null);
    if (!h || h === moi.id || h === hHote || !(await seParlent(supabase, moi.id, h).catch(() => false))) continue;
    const qLui = qui8(h);
    // (déjà invité devant cette télé — par l'hôte, ou par un autre : rien ne change, pas de seconde notification)
    if (await invite(supabase, qHote, qLui)) {
      invites.push(cle);
      continue;
    }
    await ecrireJson(supabase, cheminInvite(qHote, qLui), { h, le: maintenant, par: moi.id });
    await ecrireJson(supabase, `${dossierInvitations(h)}/${qHote}.json`, { cle: cleHote, prenom: prenomHote, le: maintenant, par: prenom || "Ton proche" });
    await prevenirUnHabitantAppli(supabase, h, { titre: PHRASES_SALONS.invitationPar(prenom || "Ton proche", prenomHote), corps: "Viens t’asseoir : on regarde la même vidéo, en même temps.", url: `/univers/salons?chez=${cleHote}`, tag: `tele-${qHote}` }).catch(() => "rien");
    invites.push(cle);
  }
  if (!invites.length) return { error: "Ces personnes ne sont pas tes proches.", statut: 403 };
  await prevenirUnHabitantAppli(supabase, hHote, { titre: PHRASES_SALONS.invitePar(prenom || "Ton proche", invites.length), corps: PHRASES_SALONS.inviteParCorps, url: "/univers/salons?chez=moi", tag: `tele-${qHote}` }).catch(() => "rien");
  return { invites };
}
/** (le compte de l'hôte d'une séance : sa clé — que l'écran connaît, `seance.cle` —, qui doit être celle de la séance) */
async function hoteDeLaSeance(supabase: Supabase, qHote: string, chez: unknown): Promise<string | null> {
  const h = await hDeCle(supabase, chez).catch(() => null);
  return h && qui8(h) === qHote ? h : null;
}

/**
 * ➕ (le lot B, 21 novembre 2026) UNE PLACE LIBRE DE MA TÉLÉ, PAR WHATSAPP : un lien qui la réserve (six heures, une seule
 * personne) — `/univers/salons?chez=<ma clé>&place=<jeton>`. Celui qui l'ouvre (sa figurine faite) s'y assoit, et nous
 * devenons proches des deux côtés (le propriétaire : « oui, proche en s'asseyant »).
 */
export async function reserverUnePlace(supabase: Supabase, moi: Habitant, o: { salon?: unknown; chez?: unknown } = {}): Promise<Resultat<{ lien?: string; prenom?: string; chez?: string }>> {
  // (👥 21 novembre 2026, « l'invité invite » : assis chez un proche, le lien réserve une place chez lui — `par` : moi)
  const qHote = seanceDe(o.salon);
  const chezUnProche = Boolean(qHote && qHote !== qui8(moi.id));
  const hHote = chezUnProche ? await hoteDeLaSeance(supabase, qHote!, o.chez) : moi.id;
  if (!hHote) return { error: "Cette maison n’existe pas.", statut: 404 };
  if (chezUnProche && !(await invite(supabase, qHote!, qui8(moi.id)))) return { error: PHRASES_SALONS.pasInvite, statut: 403 };
  const [cle, prenom, prenomHote] = await Promise.all([poserProfil(supabase, hHote), prenomDe(supabase, moi).catch(() => ""), chezUnProche ? prenomDuCompte(supabase, hHote) : Promise.resolve("")]);
  if (!cle) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  const jeton = randomBytes(12).toString("base64url");
  if (!(await ecrireJson(supabase, cheminPlace(qui8(hHote), jeton), { h: hHote, le: Date.now(), ...(chezUnProche ? { par: moi.id } : {}) }))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  return { lien: `/univers/salons?chez=${encodeURIComponent(cle)}&place=${jeton}`, prenom, ...(chezUnProche ? { chez: prenomHote } : {}) };
}
/**
 * 🖼️ L'APERÇU D'UN LIEN DE PLACE, DANS WHATSAPP (21 novembre 2026, le propriétaire : « la miniature sur WhatsApp parle
 * d'un autre concept ») : le prénom de celui qui invite et sa figurine assise — seulement pour un lien de place qui
 * existe (créé il y a moins d'une semaine) : une clé seule ne montre la figurine de personne.
 */
export async function apercuDeLaPlace(supabase: Supabase, chez: unknown, jeton: unknown): Promise<{ prenom: string; figurine: Buffer | null; chez?: string } | null> {
  const j = jetonValide(jeton);
  if (!j) return null;
  const hHote = await hDeCle(supabase, chez).catch(() => null);
  if (!hHote) return null;
  const f = await lireJson<{ h?: string; le?: number; par?: string }>(supabase, cheminPlace(qui8(hHote), j)).catch(() => ({}) as { h?: string; le?: number; par?: string });
  if (f.h !== hHote || Date.now() - (Number(f.le) || 0) > 7 * 24 * 3600_000) return null;
  // (sa figurine assise, détourée — celle de sa maison : faite ici si elle ne l'est pas encore ; lue dans le seau ; 👥 une
  // place réservée par un invité : son prénom et sa figurine à lui, « chez Léa »)
  const qui = s(f.par) || hHote;
  const [prenom, faite, prenomHote] = await Promise.all([prenomDuCompte(supabase, qui).catch(() => ""), figurineDeLaMaison(supabase, qui).catch(() => null), f.par ? prenomDuCompte(supabase, hHote).catch(() => "") : Promise.resolve("")]);
  const figurine = faite ? await telecharger(supabase, `${qui}/ma-piece/figurine.png`).catch(() => null) : null;
  return { prenom, figurine, ...(prenomHote ? { chez: prenomHote } : {}) };
}
/** (il ouvre le lien d'une place : elle est à lui — l'invitation, et proches des deux côtés ; `null` : c'est fait) */
async function prendrePlace(supabase: Supabase, hHote: string, qHote: string, moi: Habitant, jeton: string): Promise<string | null> {
  const f = await lireJson<{ h?: string; le?: number; pris?: string; par?: string }>(supabase, cheminPlace(qHote, jeton)).catch(() => ({}) as { h?: string; le?: number; pris?: string; par?: string });
  const encore = f.h === hHote && Date.now() - (Number(f.le) || 0) < INVITATION_MS;
  if (!encore || (f.pris && f.pris !== moi.id)) return PHRASES_SALONS.placePerimee;
  const maintenant = Date.now();
  if (!f.pris) await ecrireJson(supabase, cheminPlace(qHote, jeton), { ...f, pris: moi.id, prisLe: maintenant });
  // (👥 une place réservée par un invité : proches de lui seulement — l'hôte est prévenu, et l'ajoute s'il veut)
  const par = s(f.par);
  const ami = par && par !== moi.id ? par : hHote;
  await ecrireJson(supabase, cheminInvite(qHote, qui8(moi.id)), { h: moi.id, le: maintenant, ...(par ? { par } : {}) });
  if (ami !== moi.id) await Promise.all([ajouterProche(supabase, moi.id, ami), ajouterProche(supabase, ami, moi.id)]);
  if (!f.pris) {
    const prenom = (await prenomDe(supabase, moi).catch(() => "")) || "Quelqu’un";
    if (ami === hHote) await prevenirUnHabitantAppli(supabase, hHote, { titre: PHRASES_SALONS.placePrise(prenom), corps: PHRASES_SALONS.placePriseCorps, url: "/univers/salons?chez=moi", tag: `tele-${qHote}` }).catch(() => "rien");
    else {
      const prenomPar = (await prenomDuCompte(supabase, ami).catch(() => "")) || "un proche";
      const cleHote = await poserProfil(supabase, hHote).catch(() => "");
      await prevenirUnHabitantAppli(supabase, hHote, { titre: PHRASES_SALONS.placePriseChez(prenom, prenomPar), corps: PHRASES_SALONS.placePriseChezCorps, url: "/univers/salons?chez=moi", tag: `tele-${qHote}` }).catch(() => "rien");
      await prevenirUnHabitantAppli(supabase, ami, { titre: PHRASES_SALONS.placePrise(prenom), corps: PHRASES_SALONS.placePriseCorps, url: `/univers/salons?chez=${cleHote}`, tag: `tele-${qHote}` }).catch(() => "rien");
    }
  }
  return null;
}

/** 🎬 Mes invitations (de moins de six heures). */
export async function mesInvitations(supabase: Supabase, moi: Habitant): Promise<InvitationTele[]> {
  const l = await lister(supabase, dossierInvitations(moi.id), { limite: 20, recents: true });
  const lus = await Promise.all(l.map((e) => lireJson<Partial<InvitationTele>>(supabase, `${dossierInvitations(moi.id)}/${e.nom}`)));
  return lus
    .filter((x) => s(x.cle) && Date.now() - (Number(x.le) || 0) < INVITATION_MS)
    .map((x) => {
      const video = videoValide(x.video);
      return { cle: s(x.cle), prenom: s(x.prenom), le: Number(x.le), ...(s(x.titre) ? { titre: s(x.titre) } : {}), ...(video ? { video } : {}), ...(s(x.par) ? { par: s(x.par) } : {}) };
    });
}

// ═══ 🎬 REGARDER À DEUX (`ma-maison.md`, section 24) ═══════════════════════════════════════════════════════════════
/**
 * 🎬 En visite chez un proche (des deux côtés) : une vidéo à regarder avec lui — une de ma télé du jour (`id`), ou un
 * lien YouTube (`lien`). Ma séance est prête (la vidéo, en pause au début : on la lance ensemble) ; il est invité devant
 * ma télé (six heures), et sa maison le dit (« Pendant ton absence »).
 */
export async function proposerDeRegarder(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ titre?: string }>> {
  const h = await hDeCle(supabase, p.cle).catch(() => null);
  if (!h) return { error: "Cette maison n’existe pas.", statut: 404 };
  if (h === moi.id) return { error: "C’est chez toi 🙂", statut: 400 };
  if (!(await seParlent(supabase, moi.id, h).catch(() => false))) return { error: PHRASES_REGARDER.pasProche, statut: 403 };
  let video: VideoSalon | null = null;
  if (s(p.id)) {
    const v = ((await maTeleDuJour(supabase, moi.id).catch(() => null))?.videos ?? []).find((x) => x.id === s(p.id));
    if (!v) return { error: PHRASES_REGARDER.pasATaTele, statut: 404 };
    video = { id: v.id, titre: v.titre, chaine: v.chaine, duree: v.duree };
  } else if (s(p.lien)) {
    const y = videoYouTube(s(p.lien).slice(0, LIEN_REGARDER_MAX));
    if (!y) return { error: PHRASES_REGARDER.pasYouTube, statut: 400 };
    // (sa fiche YouTube — le faux YouTube dans les essais : son titre, sa chaîne, sa durée ; une vidéo qui ne se regarde
    // pas ici — réservée aux adultes, pas lisible ailleurs, en direct, des mots d'alcool — est refusée ; YouTube muet :
    // elle passe quand même, sous le nom « Une vidéo YouTube »)
    const fiche = await details([y.id], { min: 1, max: 6 * 3600 }).then(
      (l) => l[0] ?? null,
      () => undefined,
    );
    if (fiche === null) return { error: PHRASES_REGARDER.pasIci, statut: 400 };
    video = fiche ? { id: fiche.id, titre: fiche.titre, chaine: fiche.chaine, duree: fiche.duree } : { id: y.id, titre: TITRE_PAR_DEFAUT, chaine: "", duree: 0 };
  } else return { error: PHRASES_REGARDER.choisis, statut: 400 };
  const qMoi = qui8(moi.id);
  const maintenant = Date.now();
  const avant = await lireTeleSeance(supabase, qMoi);
  const seance: TeleSeance = { video, depart: maintenant, pause: 0, n: (avant?.n ?? 0) + 1 };
  if (!(await ecrireJson(supabase, cheminTeleSeance(qMoi), seance))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  await ecrireJson(supabase, cheminEnsemble(qMoi), { de: moi.id, avec: [h], video, le: maintenant } satisfies Ensemble);
  const cle = await poserProfil(supabase, h).catch(() => "");
  const r = await inviterChezMoi(supabase, moi, [cle], { titre: video.titre, video });
  if (r.error) return { error: r.error, statut: r.statut };
  return { titre: video.titre };
}
/**
 * 👥 (21 novembre 2026, le propriétaire : « au lieu d'avoir directement la liste de nos amis […] on est sorti de la page »)
 * INVITER SUR CETTE VIDÉO, depuis ma télé du jour, sans la quitter : ma séance se cale sur elle (à la seconde où j'en suis,
 * en pause : on la lance ensemble) ; mes proches choisis (trois au plus) sont invités devant ma télé, avec la vidéo
 * (« 🎬 Léa veut regarder « … » avec toi », leur maison le dit) ; regardée ensemble, elle devient un souvenir commun.
 */
export async function inviterSurUneVideo(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ invites?: string[]; titre?: string; cle?: string }>> {
  const v = await maVideo(supabase, moi.id, p.id).catch(() => null);
  if (!v) return { error: PHRASES_REGARDER.pasATaTele, statut: 404 };
  const cles = (Array.isArray(p.cles) ? p.cles : []).map(s).filter(Boolean);
  if (!cles.length) return { error: "Qui invites-tu ?", statut: 400 };
  if (cles.length > INVITES_MAX) return { error: `${INVITES_MAX} proches au plus.`, statut: 400 };
  const video: VideoSalon = { id: v.id, titre: v.titre, chaine: v.chaine, duree: v.duree };
  const qMoi = qui8(moi.id);
  const maintenant = Date.now();
  const t = Math.max(0, Math.min(Number(p.t) || 0, Math.max(0, (v.duree || 1e6) - 5)));
  // (les proches d'abord : personne d'autre ne compte)
  const hs: string[] = [];
  for (const cle of cles) {
    const h = await hDeCle(supabase, cle).catch(() => null);
    if (h && h !== moi.id && (await seParlent(supabase, moi.id, h).catch(() => false))) hs.push(h);
  }
  if (!hs.length) return { error: "Ces personnes ne sont pas tes proches.", statut: 403 };
  const avant = await lireTeleSeance(supabase, qMoi);
  if (!(await ecrireJson(supabase, cheminTeleSeance(qMoi), { video, depart: maintenant - t * 1000, pause: t, n: (avant?.n ?? 0) + 1 } satisfies TeleSeance))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  await ecrireJson(supabase, cheminEnsemble(qMoi), { de: moi.id, avec: hs, video, le: maintenant } satisfies Ensemble);
  const r = await inviterChezMoi(supabase, moi, cles, { titre: video.titre, video });
  if (r.error) return { error: r.error, statut: r.statut };
  return { invites: r.invites, titre: video.titre, cle: await poserProfil(supabase, moi.id).catch(() => "") };
}
/**
 * (le pouls d'une séance : la vidéo proposée, regardée ensemble — les deux là, elle joue, une vingtaine de secondes —
 * devient un souvenir commun ; c'est le pouls de l'hôte qui le pose, une fois ; puis il se dit aux deux un moment)
 */
async function souvenirSiEnsemble(supabase: Supabase, qHote: string, q: string, presents: Entree[], seance: TeleSeance, maintenant: number): Promise<string | null> {
  const e = await lireJson<Ensemble>(supabase, cheminEnsemble(qHote)).catch(() => ({}) as Ensemble);
  const avec = avecQui(e);
  if (!e.de || !avec.length || !e.video?.id) return null;
  const dit = e.fait && maintenant - e.fait < SOUVENIR_DIT_MS ? e.video.titre : null;
  if (q !== qHote || maintenant - (Number(e.le) || 0) > INVITATION_MS) return dit;
  // (ceux qui sont là, avec qui ce n'est pas encore un souvenir)
  const faits = new Set(e.faits ?? (e.fait ? avec : []));
  const ici = new Set(presents.map((p) => p.nom));
  const la = avec.filter((h) => !faits.has(h) && ici.has(qui8(h)));
  if (!la.length || !ici.has(qHote)) return dit;
  if (seance.video.id !== e.video.id || seance.pause !== undefined || positionSeance(seance, maintenant) < SECONDES_ENSEMBLE) return dit;
  if (!(await ecrireJson(supabase, cheminEnsemble(qHote), { ...e, fait: maintenant, faits: [...faits, ...la] }))) return dit;
  for (const h of la) await poserSouvenirCommun(supabase, e.de, h, e.video);
  return e.video.titre;
}
/** (son proche arrive pour la vidéo proposée et l'hôte n'est pas là : « 🎬 Léa est devant ta télé », une fois) */
async function prevenirLHote(supabase: Supabase, hHote: string, qHote: string, hVenu: string, prenom: string, maintenant: number): Promise<void> {
  const e = await lireJson<Ensemble>(supabase, cheminEnsemble(qHote)).catch(() => ({}) as Ensemble);
  if (!avecQui(e).includes(hVenu) || e.fait || e.prevenu || !e.video || maintenant - (Number(e.le) || 0) > INVITATION_MS) return;
  await ecrireJson(supabase, cheminEnsemble(qHote), { ...e, prevenu: maintenant });
  await prevenirUnHabitantAppli(supabase, hHote, { titre: PHRASES_REGARDER.arriveTitre(prenom || "Ton proche"), corps: PHRASES_REGARDER.arriveCorps(e.video.titre), url: "/univers/salons?chez=moi", tag: `tele-${qHote}` }).catch(() => "rien");
}
/** « Pas maintenant » : l'invitation s'en va (celle de cet hôte). */
export async function refuserInvitation(supabase: Supabase, moi: Habitant, cle: unknown): Promise<Resultat> {
  const h = await hDeCle(supabase, cle).catch(() => null);
  if (!h) return { error: "Qui ?", statut: 400 };
  await effacer(supabase, [`${dossierInvitations(moi.id)}/${qui8(h)}.json`]);
  return {};
}

// ═══ 🗄️ LE LOT D5 : L'ÉTAGÈRE DES SALONS, « MES SALONS », AJOUTER EN PROCHE ═══════════════════════════════════════
// ❤️ `…/<salon>/aimes/<message>-<q>.json` (un fichier par cœur) ; 🗄️ `decouvrir/salons/<maison>/etageres/<thème>/<message>.json`
// (sans limite de temps) ; 🏠 `<habitant>/mes-salons.json` ; 👯 `decouvrir/demandes/<habitant>/<q>.json`.
const dossierEtagere = (m: MaisonSalons, theme: IdTheme) => `${base(m)}/etageres/${theme}`;
const dossierDemandes = (h: string) => `decouvrir/demandes/${h}`;
const ID_MESSAGE = /^\d{13}-[A-Za-z0-9_-]{4,16}-[0-9a-f]{6}$/;

/** ❤️ Aimer un message d'un salon ouvert : aimé par trois personnes, il monte sur l'étagère du salon. */
export async function aimerMessage(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ aimes?: number; etagere?: boolean }>> {
  const r = await sonSalon(supabase, moi, p.salon);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  if (r.seance || r.m === "prives") return { error: "L’étagère, c’est dans les salons ouverts.", statut: 400 };
  const x = salonDe(r.id)!;
  const idm = s(p.message);
  if (!ID_MESSAGE.test(idm)) return { error: "Quel message ?", statut: 400 };
  const msg = await lireMessage(supabase, r.m, r.id, idm);
  if (msg.sorte !== "texte" || !msg.texte) return { error: "Ce message n’est plus là.", statut: 404 };
  const q = qui8(moi.id);
  if (msg.de === q) return { error: "Tes propres mots, d’autres les aimeront 🙂", statut: 400 };
  const dossierAimes = `${dossierSalon(r.m, r.id)}/aimes`;
  await ecrireJson(supabase, `${dossierAimes}/${idm}-${q}.json`, { le: Date.now() });
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierAimes, { limit: 100, search: idm });
  const aimes = new Set(((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => n.startsWith(`${idm}-`))).size;
  const etagere = aimes >= AIMES_POUR_ETAGERE;
  if (etagere) {
    const moment: MomentSalon = { id: idm, texte: s(msg.texte), prenom: s(msg.prenom), le: Number(msg.le) || Date.now(), n: aimes };
    await ecrireJson(supabase, `${dossierEtagere(r.m, x.theme)}/${idm}.json`, moment);
  }
  return { aimes, etagere };
}

/** 🗄️ L'étagère d'un salon (de son thème) : les moments aimés, les plus récents d'abord. */
export async function etagereDuSalon(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ moments?: MomentSalon[] }>> {
  const r = await sonSalon(supabase, moi, id);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  if (r.seance || r.m === "prives") return { moments: [] };
  const x = salonDe(r.id)!;
  const l = await lister(supabase, dossierEtagere(r.m, x.theme), { limite: 40, recents: true });
  const lus = await Promise.all(l.map((e) => lireJson<Partial<MomentSalon>>(supabase, `${dossierEtagere(r.m as MaisonSalons, x.theme)}/${e.nom}`)));
  return { moments: lus.filter((m) => m.id && m.texte).map((m) => m as MomentSalon).sort((a, b) => b.le - a.le) };
}

/** 📌 Garder un moment de l'étagère : il va dans ma maison (sur mon étagère), avec le nom du salon. */
export async function garderMoment(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ id?: string }>> {
  const r = await sonSalon(supabase, moi, p.salon);
  if (r.error || !r.m || !r.id || r.m === "prives") return { error: r.error ?? "Quel salon ?", statut: r.statut ?? 400 };
  const x = salonDe(r.id)!;
  const idm = s(p.moment);
  if (!ID_MESSAGE.test(idm)) return { error: "Quel moment ?", statut: 400 };
  const moment = await lireJson<Partial<MomentSalon>>(supabase, `${dossierEtagere(r.m, x.theme)}/${idm}.json`);
  if (!moment.texte) return { error: "Ce moment n’est plus sur l’étagère.", statut: 404 };
  const nom = nomDuSalon(x.theme).replace(/^\S+\s/, "");
  const g = await ajouterChezMoi(supabase, moi, { quoi: "autre", titre: `« ${s(moment.texte)} »`, mot: `${nom} · ${s(moment.prenom)}` });
  if (g.error) return { error: g.error, statut: g.statut };
  return { id: g.id };
}

/** 🏠 « Mes salons » : il est entré dans celui-ci (une fois par heure au plus, pour l'ordre des fanions). */
async function noterMonSalon(supabase: Supabase, h: string, theme: IdTheme, maintenant: number): Promise<void> {
  const f = await lireJson<{ themes?: Record<string, { n?: number; dernier?: number }> }>(supabase, cheminMesSalons(h)).catch(() => ({}) as { themes?: Record<string, { n?: number; dernier?: number }> });
  const themes = f.themes ?? {};
  const avant = themes[theme];
  if (avant && maintenant - (Number(avant.dernier) || 0) < 3600_000) return;
  themes[theme] = { n: (Number(avant?.n) || 0) + 1, dernier: maintenant };
  await ecrireJson(supabase, cheminMesSalons(h), { themes });
}
/**
 * 👯 Ajouter en proche quelqu'un d'un salon ouvert : s'il m'avait déjà demandé, nous voilà proches (la conversation
 * s'ouvre) ; sinon, il reçoit ma demande (dans Découvrir, et une notification). Dix par jour au plus.
 */
export async function demanderProche(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ proches?: boolean; envoyee?: boolean; deja?: boolean }>> {
  const r = await sonSalon(supabase, moi, p.salon);
  if (r.error || !r.m || !r.id) return { error: r.error, statut: r.statut };
  // (👥 21 novembre 2026 : devant une télé aussi — le proche d'un invité, que l'hôte ajoute depuis sa fiche)
  const cible = s(p.q);
  const qMoi = qui8(moi.id);
  if (!/^[A-Za-z0-9_-]{4,16}$/.test(cible) || cible === qMoi) return { error: "Qui ?", statut: 400 };
  const f = await lirePresent(supabase, r.m, r.id, cible);
  const h = s(f.h);
  if (!h) return { error: "Cette personne n’est plus là.", statut: 404 };
  const x = salonDe(r.id);
  const nomSalon = x ? nomDuSalon(x.theme, x.n).replace(/^\S+\s/, "") : r.seance ? "devant la même télé" : "un salon";
  return demanderProcheA(supabase, moi, { h, q: cible, ou: nomSalon });
}

/**
 * 👯 La demande elle-même (les salons ; 🪪 le lot FV7 : la salle d'une vidéo du fil) : déjà proches, rien ; il me l'avait
 * demandé, nous voilà proches des deux côtés ; sinon, la demande lui arrive (dix par jour au plus). `ou` : où on s'est vus.
 */
export async function demanderProcheA(supabase: Supabase, moi: Habitant, c: { h: string; q: string; ou: string }): Promise<Resultat<{ proches?: boolean; envoyee?: boolean; deja?: boolean }>> {
  const { h, q: cible, ou: nomSalon } = c;
  const qMoi = qui8(moi.id);
  if (!h || h === moi.id) return { error: "Qui ?", statut: 400 };
  const prenom = await prenomDe(supabase, moi).catch(() => "");
  if (await seParlent(supabase, moi.id, h).catch(() => false)) return { proches: true, deja: true };
  // (il m'avait demandé : nous voilà proches, des deux côtés)
  const sienne = await lireJson<{ le?: number }>(supabase, `${dossierDemandes(moi.id)}/${cible}.json`).catch(() => ({}) as { le?: number });
  if (Number(sienne.le)) {
    await Promise.all([ajouterProche(supabase, moi.id, h), ajouterProche(supabase, h, moi.id)]);
    await asseoirLesProches(supabase, moi.id, h);
    await effacer(supabase, [`${dossierDemandes(moi.id)}/${cible}.json`, `${dossierDemandes(h)}/${qMoi}.json`]);
    await prevenirUnHabitantAppli(supabase, h, { titre: PHRASES_SALONS.procheFait(prenom || "Ton nouveau proche"), corps: "Votre conversation est ouverte dans 💬, en haut.", url: "/collection#proches", tag: `proche-${qMoi}` }).catch(() => "rien");
    return { proches: true };
  }
  const jour = jourParis();
  const compte = await lireJson<{ jour?: string; n?: number }>(supabase, `${moi.id}/demandes-proche.json`).catch(() => ({}) as { jour?: string; n?: number });
  const n = compte.jour === jour ? Number(compte.n) || 0 : 0;
  if (n >= DEMANDES_PAR_JOUR) return { error: "Assez de demandes pour aujourd’hui : la suite demain 🙂", statut: 429 };
  const deja =await lireJson<{ le?: number }>(supabase, `${dossierDemandes(h)}/${qMoi}.json`).catch(() => ({}) as { le?: number });
  await ecrireJson(supabase, `${dossierDemandes(h)}/${qMoi}.json`, { de: moi.id, q: qMoi, prenom: prenom || "Quelqu’un", salon: nomSalon, le: Date.now() });
  await ecrireJson(supabase, `${moi.id}/demandes-proche.json`, { jour, n: n + 1 });
  if (!Number(deja.le)) await prevenirUnHabitantAppli(supabase, h, { titre: PHRASES_SALONS.demandeProche(prenom || "Quelqu’un", nomSalon), corps: "Accepte-la dans Découvrir : votre conversation s’ouvrira.", url: "/collection#salons", tag: `demande-${qMoi}` }).catch(() => "rien");
  return { envoyee: true };
}

/** 👯 Les demandes de proche que j'ai reçues (de moins de sept jours). */
export async function mesDemandes(supabase: Supabase, moi: Habitant): Promise<DemandeProche[]> {
  const l = await lister(supabase, dossierDemandes(moi.id), { limite: 20, recents: true });
  const lus = await Promise.all(l.map((e) => lireJson<Record<string, unknown>>(supabase, `${dossierDemandes(moi.id)}/${e.nom}`)));
  return lus.filter((x) => s(x.q) && Date.now() - (Number(x.le) || 0) < 7 * 24 * 3600_000).map((x) => ({ q: s(x.q), prenom: s(x.prenom), salon: s(x.salon), le: Number(x.le) }));
}
/** 👯 Accepter (nous voilà proches) ou refuser une demande reçue. */
export async function repondreDemande(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ proches?: boolean }>> {
  const q = s(p.q);
  if (!/^[A-Za-z0-9_-]{4,16}$/.test(q)) return { error: "Qui ?", statut: 400 };
  const d = await lireJson<Record<string, unknown>>(supabase, `${dossierDemandes(moi.id)}/${q}.json`);
  const h = s(d.de);
  if (!h) return { error: "Cette demande n’est plus là.", statut: 404 };
  await effacer(supabase, [`${dossierDemandes(moi.id)}/${q}.json`]);
  if (p.oui !== true) return { proches: false };
  await Promise.all([ajouterProche(supabase, moi.id, h), ajouterProche(supabase, h, moi.id)]);
  await asseoirLesProches(supabase, moi.id, h);
  const prenom = await prenomDe(supabase, moi).catch(() => "");
  await prevenirUnHabitantAppli(supabase, h, { titre: PHRASES_SALONS.procheFait(prenom || "Ton nouveau proche"), corps: "Votre conversation est ouverte dans 💬, en haut.", url: "/collection#proches", tag: `proche-${qui8(moi.id)}` }).catch(() => "rien");
  return { proches: true };
}

// ═══ 🎬 LE LOT F3 : MES PROCHES EN DIRECT, DANS LE FIL (`docs/univers/fil.md`, section 6) ══════════════════════════
// Une séance chez un proche, en cours : le fil la montre (« Léa et Sam regardent ensemble »). Déjà invité, on s'assoit ;
// sinon « 🙋 Demander à les rejoindre » : l'hôte est prévenu, et la demande l'attend dans sa séance
// (`…/chez-<q de l'hôte>/rejoindre/<q>.json`) — « Lui faire une place » (l'invitation habituelle) ou « Pas maintenant ».
// Jamais une fausse réponse : seule l'invitation de l'hôte ouvre la porte.
const cheminDemandeRejoindre = (qHote: string, q: string) => `${dossierSalon("prives", idSeance(qHote))}/rejoindre/${q}.json`;
/** Une demande tient une heure. */
const REJOINDRE_MS = 3600_000;
/** Deux séances au plus dans le fil. */
const SEANCES_FIL_MAX = 2;
type FicheRejoindre = { h?: string; cle?: string; prenom?: string; le?: number };

/** 🎬 Les séances en cours chez ses proches (il n'y est pas) : qui y est, ce qui passe, s'il est invité ou a demandé. */
export async function seancesDesProches(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<SeanceFil[]> {
  const q = qui8(moi.id);
  const miens = [...(await prochesDe(supabase, moi.id))].filter((h) => h !== moi.id).slice(0, 30);
  if (!miens.length) return [];
  // (🐢 4 décembre 2026 : 4,5 s. Avant, une requête de présents PAR proche, puis ses proches à lui, puis sept lectures.
  // Maintenant : les présents de toutes leurs séances en UNE requête ; on ne lit le reste que pour celles où il y a
  // quelqu'un — d'habitude aucune ou une ou deux)
  const lieuDe = (h: string) => dossierSalon("prives", idSeance(qui8(h)));
  const tous = await fichesDesLieux<FichePresent>(supabase, miens.map(lieuDe), maintenant - PRESENCE_MS).catch(() => null);
  const occupes = tous ? miens.filter((h) => tous.get(lieuDe(h))?.length) : miens;
  const vues = await Promise.all(
    occupes.map(async (h): Promise<SeanceFil | null> => {
      const qHote = qui8(h);
      const id = idSeance(qHote);
      const deLaTable = tous?.get(lieuDe(h));
      const presents: Entree[] = deLaTable ? deLaTable.map((x) => ({ nom: x.q, ms: x.ms })) : await presentsFrais(supabase, "prives", id, maintenant).catch(() => [] as Entree[]);
      if (!presents.length || presents.some((p) => p.nom === q)) return null;
      // (il est dans mes proches : reste à savoir si je suis dans les siens)
      if (!(await prochesDe(supabase, h).catch(() => new Set<string>())).has(moi.id)) return null;
      const [fiches, tele, hote, cle, monInvite, demande, piece] = await Promise.all([
        deLaTable
          ? Promise.resolve(deLaTable.map((x) => x.fiche))
          : Promise.all(presents.map((p) => lirePresent(supabase, "prives", id, p.nom).catch(() => ({}) as Partial<FichePresent>))),
        lireTeleSeance(supabase, qHote),
        prenomDuCompte(supabase, h),
        poserProfil(supabase, h).catch(() => ""),
        lireInvite(supabase, qHote, q),
        lireJson<FicheRejoindre>(supabase, cheminDemandeRejoindre(qHote, q)).catch(() => ({}) as FicheRejoindre),
        lireSaPiece(supabase, h).catch(() => null),
      ]);
      const vus = fiches.filter((f) => s(f.q)).map((f) => ({ q: s(f.q), prenom: s(f.prenom) || "Quelqu’un", src: f.figurine?.src ?? "", place: Number(f.place) || 0, ...(s(f.bonjour).startsWith("/api/direct/bonjour/") ? { bonjour: s(f.bonjour) } : {}) }));
      if (!cle || !vus.length) return null;
      const image = piece ? await vignetteDeLaPiece(supabase, piece).catch(() => "") : "";
      const enAttente = maintenant - (Number(demande.le) || 0) < REJOINDRE_MS;
      return {
        sorte: "seance",
        cle,
        hote,
        hoteLa: presents.some((p) => p.nom === qHote),
        presents: vus.sort((a, b) => Number(b.q === qHote) - Number(a.q === qHote)),
        video: tele ? { id: tele.video.id, titre: tele.video.titre } : null,
        ...(image ? { image } : {}),
        ...(monInvite ? { invite: true as const } : enAttente ? { demande: true as const } : {}),
      };
    }),
  );
  return vues
    .filter((x): x is SeanceFil => Boolean(x))
    .sort((a, b) => b.presents.length - a.presents.length)
    .slice(0, SEANCES_FIL_MAX);
}

/** 🙋 Demander à rejoindre la séance d'un proche (depuis le fil) : l'hôte est prévenu, une fois par heure. */
export async function demanderARejoindre(supabase: Supabase, moi: Habitant, chez: unknown): Promise<Resultat<{ invite?: true; demande?: true }>> {
  const hHote = await hDeCle(supabase, chez).catch(() => null);
  if (!hHote) return { error: "Cette maison n’existe pas.", statut: 404 };
  if (hHote === moi.id) return { error: "C’est chez toi 🙂", statut: 400 };
  if (!(await seParlent(supabase, moi.id, hHote).catch(() => false))) return { error: PHRASES_REGARDER.pasProche, statut: 403 };
  const qHote = qui8(hHote);
  const q = qui8(moi.id);
  const maintenant = Date.now();
  // (déjà invité : il entre, rien à demander)
  if (await invite(supabase, qHote, q)) return { invite: true };
  const presents = await presentsFrais(supabase, "prives", idSeance(qHote), maintenant);
  if (!presents.length) return { error: PHRASES_FIL.seanceFinie, statut: 409 };
  if (presents.length >= PLACES_SEANCE) return { error: "Toutes les places sont prises.", statut: 409 };
  const avant = await lireJson<FicheRejoindre>(supabase, cheminDemandeRejoindre(qHote, q)).catch(() => ({}) as FicheRejoindre);
  if (maintenant - (Number(avant.le) || 0) < REJOINDRE_MS) return { demande: true };
  const [prenom, cle] = await Promise.all([prenomDe(supabase, moi).catch(() => ""), poserProfil(supabase, moi.id).catch(() => "")]);
  if (!cle) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  if (!(await ecrireJson(supabase, cheminDemandeRejoindre(qHote, q), { h: moi.id, cle, prenom: prenom || "Ton proche", le: maintenant }))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  await prevenirUnHabitantAppli(supabase, hHote, { titre: PHRASES_FIL.rejoindreNotif(prenom || "Ton proche"), corps: PHRASES_FIL.rejoindreNotifCorps, url: "/univers/salons?chez=moi", tag: `tele-${qHote}` }).catch(() => "rien");
  return { demande: true };
}

/** 🙋 Les demandes à rejoindre ma séance (de moins d'une heure ; pas ceux déjà invités). */
async function demandesARejoindre(supabase: Supabase, qHote: string, maintenant: number): Promise<DemandeRejoindre[]> {
  const dossier = `${dossierSalon("prives", idSeance(qHote))}/rejoindre`;
  const l = (await lister(supabase, dossier)).filter((e) => e.nom.endsWith(".json") && maintenant - e.ms < REJOINDRE_MS).slice(0, 6);
  const vues = await Promise.all(
    l.map(async (e): Promise<DemandeRejoindre | null> => {
      const f = await lireJson<FicheRejoindre>(supabase, `${dossier}/${e.nom}`).catch(() => ({}) as FicheRejoindre);
      const q = e.nom.replace(/\.json$/, "");
      if (!s(f.h) || !s(f.cle) || maintenant - (Number(f.le) || 0) > REJOINDRE_MS || (await invite(supabase, qHote, q))) return null;
      const fig = await figurineDeLaMaison(supabase, s(f.h)).catch(() => null);
      return { cle: s(f.cle), prenom: s(f.prenom) || "Ton proche", ...(fig?.src ? { figurine: fig.src } : {}) };
    }),
  );
  return vues.filter((x): x is DemandeRejoindre => Boolean(x));
}

/** 🙋 « Pas maintenant » : l'hôte laisse la demande (rien n'est dit à l'autre : jamais une fausse réponse). */
export async function laisserLaDemande(supabase: Supabase, moi: Habitant, cle: unknown): Promise<Resultat> {
  const h = await hDeCle(supabase, cle).catch(() => null);
  if (!h) return { error: "Qui ?", statut: 400 };
  await effacer(supabase, [cheminDemandeRejoindre(qui8(moi.id), qui8(h))]);
  return {};
}

/**
 * 👥 (Mes groupes, lot G2) LE RENDEZ-VOUS ENTRE PROCHES, À L'HEURE DITE : la séance de celui qui propose l'attend.
 * `invites` : ceux qui ont leur place deviennent invités de sa séance (six heures, comme une invitation, sans
 * notification : la carte de la proposition les y mène) ; `video` : la télé de la séance se cale dessus, en pause, au
 * début — seulement quand c'est lui qui entre, et pas si elle passe déjà.
 */
export async function preparerLeRendezVous(supabase: Supabase, hHote: string, o: { invites: string[]; video?: VideoSalon | null; hoteEntre?: boolean }): Promise<void> {
  const qHote = qui8(hHote);
  const maintenant = Date.now();
  const [prenom, cle] = await Promise.all([prenomDuCompte(supabase, hHote).catch(() => ""), poserProfil(supabase, hHote).catch(() => "")]);
  const avec = o.video ? { titre: o.video.titre, video: o.video } : {};
  for (const h of o.invites) {
    if (!h || h === hHote) continue;
    const q = qui8(h);
    if (await invite(supabase, qHote, q)) continue;
    await ecrireJson(supabase, cheminInvite(qHote, q), { h, le: maintenant, ...avec });
    if (cle) await ecrireJson(supabase, `${dossierInvitations(h)}/${qHote}.json`, { cle, prenom: prenom || "Ton proche", le: maintenant, ...avec });
  }
  if (o.hoteEntre && o.video) {
    const avant = await lireTeleSeance(supabase, qHote);
    if (avant?.video.id !== o.video.id) await ecrireJson(supabase, cheminTeleSeance(qHote), { video: o.video, depart: maintenant, pause: 0, n: (avant?.n ?? 0) + 1 } satisfies TeleSeance);
  }
}
