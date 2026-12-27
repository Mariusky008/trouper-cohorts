/**
 * 📣 CLIKME PRO — LE SERVEUR DES ANNONCES (lot P5). La forme et les consignes : `serie-pro-annonce.ts`.
 *
 * Rangé sous `serie-pro/<id du commerce>/annonces/<id>/` : `annonce.json`, `photo.jpg`, `scene.png` (dans la scène),
 * `animee/` (la scène animée), `voix/*.wav|webm` (leurs voix, ou la sienne), `annonce-<t>.mp4|webm` (montée par le
 * téléphone). L'index des annonces : `serie-pro/<id>/annonces.json` (les 30 dernières). Les quotas du mois : `serie.json`
 * (`annoncesMois`).
 */
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { baseGoogle, cleGoogle, commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import { MOT_PLAFOND, auPlafond, compter, ecrireSerie } from "./serie-pro-serveur";
import { peutJouer, presents, type Serie } from "./serie-pro";
import { COUTS_SEMAINE, PARTAGES, court, jsonSouple, lundiDe, texteDit, type OuPartage, type Replique } from "./serie-pro-semaine";
import { creerLienPublic, direUneReplique, imageAvecReferences, lireMemoire } from "./serie-pro-semaine-serveur";
import {
  ANNONCES_PAR_MOIS,
  COUT_ANNONCE,
  EPINGLE_JOURS,
  ETIQUETTE_MAX,
  ID_ANNONCE,
  MINI_MOI_PAR_ANNONCE,
  OU_ANNONCE,
  VOIX_ANNONCE,
  consigneAnnonce,
  consigneImageAnnonce,
  consigneVideoAnnonce,
  lirePropositions,
  minuitParis,
  texteAnnonce,
  type Annonce,
  type OuAnnonce,
  type VoixAnnonce,
} from "./serie-pro-annonce";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const racine = (siteId: string) => `serie-pro/${siteId}`;
const dossier = (siteId: string, id: string) => `serie-pro/${siteId}/annonces/${id}`;
const modeleTexte = () => s(process.env.CLIKME_PRO_TEXTE_MODEL) || "gemini-3.8-flash";
/** L'image « dans la scène » : le moteur rapide (≈ 0,067 $). */
const modeleImageAnnonce = () => s(process.env.CLIKME_PRO_ANNONCE_IMAGE_MODEL) || "gemini-3.1-flash-image";
const mois = (d = new Date()) => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

// ─── lire, écrire ────────────────────────────────────────────────────────────────────────────────────────────────────────

export async function lireAnnonce(supabase: Supabase, siteId: string, id: string): Promise<Annonce | null> {
  if (!ID_ANNONCE.test(id)) return null;
  const o = json(await depotDans(supabase, dossier(siteId, id)).lire("annonce.json").catch(() => null));
  return o.id === id ? (o as unknown as Annonce) : null;
}
async function ecrireAnnonce(supabase: Supabase, siteId: string, a: Annonce) {
  await depotDans(supabase, dossier(siteId, a.id)).ecrire("annonce.json", Buffer.from(JSON.stringify(a)), "application/json");
}
async function lireIndex(supabase: Supabase, siteId: string): Promise<string[]> {
  const o = json(await depotDans(supabase, racine(siteId)).lire("annonces.json").catch(() => null));
  return Array.isArray(o.ids) ? (o.ids as unknown[]).map(s).filter((x) => ID_ANNONCE.test(x)) : [];
}
async function ecrireIndex(supabase: Supabase, siteId: string, ids: string[]) {
  await depotDans(supabase, racine(siteId)).ecrire("annonces.json", Buffer.from(JSON.stringify({ ids: ids.slice(0, 30) })), "application/json");
}

export type AnnoncePublique = Omit<Annonce, "repliques" | "video"> & { repliques: (Replique & { son?: string })[]; photoUrl?: string; sceneUrl?: string; animeeUrl?: string; video?: string; epinglee: boolean };

export async function annoncePublique(supabase: Supabase, siteId: string, a: Annonce): Promise<AnnoncePublique> {
  const d = dossier(siteId, a.id);
  const signe = (f: string) => signer(supabase, `${d}/${f}`, 86_400).catch(() => "");
  const [photoUrl, sceneUrl, animeeUrl, video, repliques] = await Promise.all([
    signe("photo.jpg"),
    a.scene?.etat === "pret" ? signe("scene.png") : Promise.resolve(""),
    a.animee?.etat === "pret" ? signe("animee/video.mp4") : Promise.resolve(""),
    a.video ? signe(a.video) : Promise.resolve(""),
    Promise.all(a.repliques.map(async (r) => ({ ...r, ...(r.voix ? { son: await signe(`voix/${r.voix}`) } : {}) }))),
  ]);
  return {
    ...a,
    repliques,
    ...(photoUrl ? { photoUrl } : {}),
    ...(sceneUrl ? { sceneUrl } : {}),
    ...(animeeUrl ? { animeeUrl } : {}),
    video: video || undefined,
    epinglee: Boolean(a.epingleeJusqua && a.epingleeJusqua > new Date().toISOString()),
  };
}

/** Ses annonces, les plus récentes d'abord. */
export async function lesAnnonces(supabase: Supabase, siteId: string): Promise<AnnoncePublique[]> {
  const ids = (await lireIndex(supabase, siteId)).slice(0, 12);
  const toutes = (await Promise.all(ids.map((id) => lireAnnonce(supabase, siteId, id)))).filter((a): a is Annonce => Boolean(a));
  return Promise.all(toutes.map((a) => annoncePublique(supabase, siteId, a)));
}

/** Ce qu'il reste ce mois-ci (dans la scène, animée). */
export function quotasAnnonces(serie: Serie) {
  const m = serie.annoncesMois?.[mois()] ?? { scene: 0, animee: 0 };
  return { scene: Math.max(0, ANNONCES_PAR_MOIS.scene - m.scene), animee: Math.max(0, ANNONCES_PAR_MOIS.animee - m.animee) };
}
function compterAnnonce(serie: Serie, quoi: "scene" | "animee"): Serie {
  const m = mois();
  const avant = serie.annoncesMois?.[m] ?? { scene: 0, animee: 0 };
  return { ...serie, annoncesMois: { [m]: { ...avant, [quoi]: avant[quoi] + 1 } } };
}

/** ✍️ Les répliques qu'il a écrites lui-même : seuls les Mini-moi de l'annonce parlent, cinq au plus. */
function lignesAnnonce(v: unknown, qui: string[]): Replique[] {
  return (Array.isArray(v) ? v : [])
    .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
    .filter((x) => qui.includes(s(x.qui)) && texteAnnonce(x.texte))
    .slice(0, 5)
    .map((x) => ({ qui: s(x.qui), texte: texteAnnonce(x.texte).slice(0, 140) }));
}

// ─── 1. quoi et qui ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** 📣 Une nouvelle annonce : ses mots, ses Mini-moi (1 à 3), où, la voix, et la photo (la sienne, ou celle de la semaine). */
export async function nouvelleAnnonce(
  supabase: Supabase,
  siteId: string,
  serie: Serie,
  o: { texte: unknown; qui: unknown; ou: unknown; voix: unknown; photo: Buffer | null; express?: unknown; etiquette?: unknown; lignes?: unknown },
): Promise<Resultat<{ annonce: Annonce }>> {
  const texte = texteAnnonce(o.texte);
  if (texte.length < 3) return { erreur: "Qu’est-ce que tu veux annoncer ?", statut: 400 };
  const jouent = presents(serie).filter(peutJouer);
  const qui = Array.from(new Set((Array.isArray(o.qui) ? o.qui : []).map(s))).filter((id) => jouent.some((p) => p.id === id));
  if (qui.length < 1 || qui.length > MINI_MOI_PAR_ANNONCE) return { erreur: `Choisis un à ${MINI_MOI_PAR_ANNONCE} Mini-moi prêts.`, statut: 400 };
  const ou = (OU_ANNONCE.some((x) => x.cle === o.ou) ? o.ou : "bord") as OuAnnonce;
  const voix = (VOIX_ANNONCE.includes(o.voix as VoixAnnonce) ? o.voix : "ia") as VoixAnnonce;
  const q = quotasAnnonces(serie);
  if (ou !== "bord" && q[ou] <= 0) return { erreur: ou === "animee" ? "Ton annonce animée du mois est déjà faite." : "Tes annonces dans la scène du mois sont faites. Au bord, c’est illimité.", statut: 429 };
  const photo = o.photo ?? (await depotDans(supabase, `${racine(siteId)}/semaines/${lundiDe()}`).lire("photo.jpg").catch(() => null));
  if (!photo) return { erreur: "Il faut une photo : prends-en une.", statut: 400 };
  const id = randomBytes(8).toString("hex").slice(0, 10).replace(/[^a-z0-9]/g, "0");
  const jpeg = await sharp(photo).rotate().resize(1080, 1440, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 86 }).toBuffer();
  await depotDans(supabase, dossier(siteId, id)).ecrire("photo.jpg", jpeg, "image/jpeg");
  const annonce: Annonce = { id, creee: new Date().toISOString(), texte, qui, ou, voix, repliques: [] };
  // ⚡ l'annonce express : au bord, ses répliques déjà écrites (sa phrase, et peut-être celle de son Démon), sa pastille
  if (o.express === true) {
    if (ou !== "bord") return { erreur: "L’annonce express se dit au bord.", statut: 400 };
    annonce.express = true;
    annonce.etiquette = court(o.etiquette, ETIQUETTE_MAX) || null;
    annonce.repliques = lignesAnnonce(o.lignes, qui);
    if (!annonce.repliques.length) annonce.repliques = [{ qui: qui[0], texte: texte.slice(0, 140) }];
  }
  await ecrireAnnonce(supabase, siteId, annonce);
  await ecrireIndex(supabase, siteId, [id, ...(await lireIndex(supabase, siteId)).filter((x) => x !== id)]);
  return { annonce };
}

// ─── 2. ce qu'ils disent ─────────────────────────────────────────────────────────────────────────────────────────────────

/** ✨ L'IA écrit : trois dialogues à partir de ses seuls mots (≈ 0,004 $). */
export async function proposerAnnonce(supabase: Supabase, siteId: string, serie: Serie, a: Annonce): Promise<Resultat<{ annonce: Annonce; serie: Serie }>> {
  if (!cleGoogle()) return { erreur: "Le moteur de texte n’est pas branché ici.", statut: 503 };
  if (a.video) return { erreur: "Cette annonce est déjà faite.", statut: 400 };
  const qui = a.qui.map((id) => serie.personnages.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const suiteSerie = compter(serie, COUT_ANNONCE.texte);
  await ecrireSerie(supabase, siteId, suiteSerie);
  const r = await fetch(`${baseGoogle()}/v1beta/models/${modeleTexte()}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: consigneAnnonce({ commerce: serie.commerce, ton: serie.ton, qui, texte: a.texte }) }] }], generationConfig: { responseMimeType: "application/json", temperature: 1 } }),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  if (!r?.ok) return { erreur: "Le moteur de texte n’a pas répondu. Réessaie.", statut: 502 };
  const j = (await r.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const texte = (j.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
  const propositions = lirePropositions(jsonSouple(texte), a.qui);
  if (!propositions.length) return { erreur: "Les propositions ne sont pas sorties comme il faut. Réessaie.", statut: 502 };
  const annonce: Annonce = { ...a, propositions };
  await ecrireAnnonce(supabase, siteId, annonce);
  return { annonce, serie: suiteSerie };
}

/** Le dialogue retenu : une des trois propositions (`k`), ou ses lignes à lui (« ✍️ J'écris », une par Mini-moi). */
export async function choisirTexte(supabase: Supabase, siteId: string, a: Annonce, o: { k?: unknown; lignes?: unknown }): Promise<Resultat<{ annonce: Annonce }>> {
  if (a.video) return { erreur: "Cette annonce est déjà faite.", statut: 400 };
  let repliques: Replique[] | null = null;
  const k = Number(o.k);
  if (Number.isInteger(k) && a.propositions?.[k]) repliques = a.propositions[k];
  else if (Array.isArray(o.lignes)) repliques = lignesAnnonce(o.lignes, a.qui);
  if (!repliques?.length) return { erreur: "Quel texte ?", statut: 400 };
  // (un nouveau texte : les anciennes voix ne vont plus)
  const d = depotDans(supabase, dossier(siteId, a.id));
  await Promise.all(a.repliques.filter((r) => r.voix).map((r) => d.effacer(`voix/${r.voix}`).catch(() => undefined)));
  const annonce: Annonce = { ...a, repliques: repliques.map((r) => ({ qui: r.qui, texte: r.texte })) };
  await ecrireAnnonce(supabase, siteId, annonce);
  return { annonce };
}

/** 🔊 Leurs voix (IA, la voix fixe de chacun). */
export async function direAnnonce(supabase: Supabase, siteId: string, serie: Serie, a: Annonce): Promise<Resultat<{ annonce: Annonce; serie: Serie }>> {
  if (!cleGoogle()) return { erreur: "Le moteur de voix n’est pas branché ici.", statut: 503 };
  if (a.voix !== "ia") return { annonce: a, serie };
  const d = depotDans(supabase, dossier(siteId, a.id));
  let suiteSerie = serie;
  const repliques = [...a.repliques];
  for (let i = 0; i < repliques.length; i++) {
    const r = repliques[i];
    if (r.voix) continue;
    const p = serie.personnages.find((x) => x.id === r.qui);
    suiteSerie = compter(suiteSerie, COUTS_SEMAINE.voix);
    const wav = await direUneReplique(texteDit(r.texte, serie.ton), p?.voix || "Puck");
    if (!wav) {
      await ecrireSerie(supabase, siteId, suiteSerie);
      return { erreur: "Une voix n’est pas sortie. Réessaie.", statut: 502 };
    }
    const nom = `ia-${i}-${Date.now().toString(36)}.wav`;
    await d.ecrire(`voix/${nom}`, wav, "audio/wav");
    repliques[i] = { ...r, voix: nom };
  }
  const annonce: Annonce = { ...a, repliques };
  await ecrireAnnonce(supabase, siteId, annonce);
  await ecrireSerie(supabase, siteId, suiteSerie);
  return { annonce, serie: suiteSerie };
}

/** 🎙️ Sa voix : où le téléphone dépose l'enregistrement d'une réplique (une adresse signée, pour lui seul). */
export async function depotDansAnnonce(supabase: Supabase, siteId: string, a: Annonce, quoi: "voix" | "video", type: string, i = 0): Promise<Resultat<{ seau: string; chemin: string; jeton: string; fichier: string }>> {
  const ext = type.includes("mp4") ? (quoi === "voix" ? "m4a" : "mp4") : "webm";
  const fichier = quoi === "voix" ? `voix/moi-${i}-${Date.now().toString(36)}.${ext}` : `annonce-${Date.now().toString(36)}.${ext}`;
  const chemin = `${dossier(siteId, a.id)}/${fichier}`;
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).createSignedUploadUrl(chemin, { upsert: true });
  if (error || !data?.token) return { erreur: "Le dépôt n’a pas pu s’ouvrir. Réessaie.", statut: 502 };
  return { seau: SEAU_FIGURINES, chemin: data.path ?? chemin, jeton: data.token, fichier };
}

/** 🎙️ L'enregistrement est arrivé : il devient la voix de cette réplique. */
export async function garderMaVoix(supabase: Supabase, siteId: string, a: Annonce, i: number, fichier: string): Promise<Resultat<{ annonce: Annonce }>> {
  if (!a.repliques[i] || !new RegExp(`^voix/moi-${i}-[a-z0-9]+\\.(webm|m4a)$`).test(fichier)) return { erreur: "Quelle réplique ?", statut: 400 };
  const d = depotDans(supabase, dossier(siteId, a.id));
  if (!(await depotDans(supabase, `${dossier(siteId, a.id)}/voix`).lister().catch(() => [] as string[])).includes(fichier.slice(5))) return { erreur: "Ta voix n’est pas arrivée. Réessaie.", statut: 400 };
  const avant = a.repliques[i].voix;
  if (avant && avant !== fichier.slice(5)) await d.effacer(`voix/${avant}`).catch(() => undefined);
  const annonce: Annonce = { ...a, repliques: a.repliques.map((r, j) => (j === i ? { ...r, voix: fichier.slice(5) } : r)) };
  await ecrireAnnonce(supabase, siteId, annonce);
  return { annonce };
}

// ─── 3. dans la scène, animée ────────────────────────────────────────────────────────────────────────────────────────────

/** 🖼️ Dans la scène : les Mini-moi posés dans la photo (une image, ≈ 0,067 $), 10 par mois. Puis 🎬 animée si demandé. */
export async function fabriquerScene(supabase: Supabase, siteId: string, serie: Serie, a: Annonce): Promise<Resultat<{ annonce: Annonce; serie: Serie }>> {
  if (!cleGoogle()) return { erreur: "Le moteur d’image n’est pas branché ici.", statut: 503 };
  if (a.ou === "bord") return { erreur: "Cette annonce se dit au bord de la photo.", statut: 400 };
  if (a.scene?.etat === "pret" && a.ou === "scene") return { annonce: a, serie };
  if (a.scene?.etat === "commande" || a.animee?.etat === "commande") return { erreur: "Ta scène se fabrique déjà.", statut: 400 };
  if (a.ou === "animee" && !a.repliques.length) return { erreur: "Choisis d’abord ce qu’ils disent.", statut: 400 };
  const d = depotDans(supabase, dossier(siteId, a.id));
  let suiteSerie = serie;
  let annonce = a;
  const rater = async (quoi: "scene" | "animee", erreur: string) => {
    annonce = { ...annonce, [quoi]: { etat: "rate", erreur, le: new Date().toISOString() } };
    await ecrireAnnonce(supabase, siteId, annonce);
    return { annonce, serie: suiteSerie };
  };
  let image = a.scene?.etat === "pret" ? await d.lire("scene.png").catch(() => null) : null;
  if (!image) {
    // (le quota compte la première image de l'annonce seulement ; l'animée a le sien)
    if (!a.scene && a.ou === "scene" && quotasAnnonces(serie).scene <= 0) return { erreur: "Tes annonces dans la scène du mois sont faites.", statut: 429 };
    const photo = await d.lire("photo.jpg").catch(() => null);
    const cast = a.qui.map((id) => serie.personnages.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
    const bases = (await Promise.all(cast.map((p) => depotDans(supabase, `${racine(siteId)}/p/${p.id}`).lire("base.png").catch(() => null)))).filter((b): b is Buffer => Boolean(b));
    if (!photo || !bases.length) return { erreur: "La photo ou tes Mini-moi manquent.", statut: 400 };
    if (auPlafond(serie, COUT_ANNONCE.scene + (a.ou === "animee" ? COUT_ANNONCE.animee : 0))) return { erreur: MOT_PLAFOND, statut: 402 };
    suiteSerie = compter(suiteSerie, COUT_ANNONCE.scene);
    if (!a.scene && a.ou === "scene") suiteSerie = compterAnnonce(suiteSerie, "scene");
    annonce = { ...annonce, scene: { etat: "commande", le: new Date().toISOString() } };
    await ecrireSerie(supabase, siteId, suiteSerie);
    await ecrireAnnonce(supabase, siteId, annonce);
    const faite = await imageAvecReferences([photo, ...bases], consigneImageAnnonce({ noms: cast.map((p) => p.nom) }), modeleImageAnnonce());
    if ("erreur" in faite) return rater("scene", faite.erreur);
    await d.ecrire("scene.png", faite, "image/png");
    image = faite;
    annonce = { ...annonce, scene: { etat: "pret", le: new Date().toISOString() } };
    await ecrireAnnonce(supabase, siteId, annonce);
  }
  if (a.ou !== "animee") return { annonce, serie: suiteSerie };
  // 🎬 animée : 8 s en 720p (≈ 0,56 $), une par mois
  if (annonce.animee) return { annonce, serie: suiteSerie };
  if (quotasAnnonces(suiteSerie).animee <= 0) return { erreur: "Ton annonce animée du mois est déjà faite.", statut: 429 };
  if (!annonce.repliques.length) return { erreur: "Choisis d’abord ce qu’ils disent.", statut: 400 };
  if (auPlafond(suiteSerie, COUT_ANNONCE.animee)) return { erreur: MOT_PLAFOND, statut: 402 };
  suiteSerie = compterAnnonce(compter(suiteSerie, COUT_ANNONCE.animee), "animee");
  annonce = { ...annonce, animee: { etat: "commande", le: new Date().toISOString() } };
  await ecrireSerie(supabase, siteId, suiteSerie);
  await ecrireAnnonce(supabase, siteId, annonce);
  const nom = (id: string) => serie.personnages.find((p) => p.id === id)?.nom ?? "";
  const c = await commanderUneVideoGoogle(consigneVideoAnnonce({ repliques: annonce.repliques.map((r) => ({ nom: nom(r.qui), texte: r.texte })) }), image, { resolution: "720p", secondes: 8, boucle: false });
  if ("erreur" in c) return rater("animee", c.erreur);
  await depotDans(supabase, `${dossier(siteId, a.id)}/animee`).ecrire("video.json", Buffer.from(JSON.stringify({ id: c.id, le: new Date().toISOString(), modele: c.modele })), "application/json");
  return { annonce, serie: suiteSerie };
}

/** 🎬 Où en est l'annonce animée (le téléphone redemande toutes les 15 s). */
export async function suivreAnnonce(supabase: Supabase, siteId: string, a: Annonce): Promise<Annonce> {
  if (a.animee?.etat !== "commande") return a;
  const sd = depotDans(supabase, `${dossier(siteId, a.id)}/animee`);
  const commande = json(await sd.lire("video.json").catch(() => null));
  if (!s(commande.id)) return a;
  const suite = await suivreChezGoogle(sd, s(commande.id), s(commande.le));
  if ("progres" in suite) return a;
  const animee = "erreur" in suite ? { etat: "rate" as const, erreur: suite.erreur, le: new Date().toISOString() } : { etat: "pret" as const, le: new Date().toISOString() };
  const annonce = { ...a, animee };
  await ecrireAnnonce(supabase, siteId, annonce);
  return annonce;
}

// ─── 4. garder, partager, épingler ───────────────────────────────────────────────────────────────────────────────────────

/** ✓ L'annonce montée est arrivée : gardée, épinglée 7 jours dans « Ma série », et notée dans la mémoire (« déjà annoncé »). */
export async function validerAnnonce(supabase: Supabase, siteId: string, a: Annonce, fichier: string): Promise<Resultat<{ annonce: Annonce }>> {
  if (!/^annonce-[a-z0-9]+\.(mp4|webm)$/.test(fichier)) return { erreur: "Quelle vidéo ?", statut: 400 };
  const d = depotDans(supabase, dossier(siteId, a.id));
  if (!(await d.lister().catch(() => [] as string[])).includes(fichier)) return { erreur: "L’annonce n’est pas arrivée. Réessaie.", statut: 400 };
  if (a.video && a.video !== fichier) await d.effacer(a.video).catch(() => undefined);
  const annonce: Annonce = { ...a, video: fichier, epingleeJusqua: a.epingleeJusqua ?? (a.express ? minuitParis() : new Date(Date.now() + EPINGLE_JOURS * 86_400_000).toISOString()) };
  await ecrireAnnonce(supabase, siteId, annonce);
  if (!a.video) {
    const m = await lireMemoire(supabase, siteId);
    const annonces = [...(m.annonces ?? []), { le: annonce.creee, texte: a.texte }].slice(-10);
    await depotDans(supabase, racine(siteId)).ecrire("memoire.json", Buffer.from(JSON.stringify({ ...m, annonces })), "application/json");
  }
  return { annonce };
}

export async function epinglerAnnonce(supabase: Supabase, siteId: string, a: Annonce, oui: boolean): Promise<Annonce> {
  const annonce: Annonce = { ...a, epingleeJusqua: oui ? new Date(Date.now() + EPINGLE_JOURS * 86_400_000).toISOString() : null };
  await ecrireAnnonce(supabase, siteId, annonce);
  return annonce;
}

export async function lienAnnonce(supabase: Supabase, siteId: string, a: Annonce): Promise<Resultat<{ annonce: Annonce; jeton: string }>> {
  if (!a.video) return { erreur: "Garde d’abord ton annonce.", statut: 400 };
  if (a.lien) return { annonce: a, jeton: a.lien };
  const jeton = await creerLienPublic(supabase, { site: siteId, annonce: a.id });
  const annonce: Annonce = { ...a, lien: jeton };
  await ecrireAnnonce(supabase, siteId, annonce);
  return { annonce, jeton };
}

export async function partageAnnonce(supabase: Supabase, siteId: string, a: Annonce, ou: string): Promise<Resultat<{ annonce: Annonce }>> {
  if (!a.video) return { erreur: "Garde d’abord ton annonce.", statut: 400 };
  if (!PARTAGES.includes(ou as OuPartage)) return { erreur: "Partagé où ?", statut: 400 };
  const avant = a.partage?.ou ?? [];
  const annonce: Annonce = { ...a, partage: { le: a.partage?.le ?? new Date().toISOString(), ou: avant.includes(ou) ? avant : [...avant, ou] } };
  await ecrireAnnonce(supabase, siteId, annonce);
  return { annonce };
}

/** 🗑️ Effacer une annonce (ses fichiers, son lien). */
export async function effacerAnnonce(supabase: Supabase, siteId: string, a: Annonce) {
  const d = depotDans(supabase, dossier(siteId, a.id));
  const fichiers = [
    "annonce.json",
    "photo.jpg",
    "scene.png",
    "animee/video.json",
    "animee/video.mp4",
    ...(a.video ? [a.video] : []),
    ...a.repliques.filter((r) => r.voix).map((r) => `voix/${r.voix}`),
  ];
  await Promise.all(fichiers.map((f) => d.effacer(f).catch(() => undefined)));
  if (a.lien) await depotDans(supabase, "serie-pro/_episodes").effacer(`${a.lien}.json`).catch(() => undefined);
  await ecrireIndex(
    supabase,
    siteId,
    (await lireIndex(supabase, siteId)).filter((x) => x !== a.id),
  );
}
