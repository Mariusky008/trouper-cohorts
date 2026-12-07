/**
 * 🤖 LES POTES IA — LE SERVEUR DU LOT P1 (`docs/univers/potes-ia.md`, section 8) : la fiche de chaque vidéo du jour, et
 * l'essai à l'aveugle des deux modèles, pour la page admin `/admin/humain/potes-ia`.
 *
 * LE SEAU (le seau privé des figurines) :
 *   · `potes-ia/fiches/<id>.json` = `FicheVideo` : faite une fois pour tous, par Gemini qui lit la vidéo YouTube
 *     (images et son, en basse résolution) ; `POTES_IA_FICHE_MODEL` (par défaut `gemini-2.5-flash`), la clé Gemini déjà
 *     branchée (`GEMINI_API_KEY`, ou celle du moteur vidéo) ;
 *   · `potes-ia/essai/tours/<tour>.json` : qui est A, qui est B (le serveur seul le sait jusqu'à l'avis) ;
 *   · `potes-ia/essai/avis.json` : le décompte, et les derniers avis.
 *
 * Les messages : Claude Haiku 5.5 (`ANTHROPIC_API_KEY`, `POTES_IA_MODELE_HAIKU`) ou GPT-5.4 mini (`OPENAI_API_KEY`,
 * `POTES_IA_MODELE_GPT`). Rien n'est montré aux habitants dans ce lot.
 *
 * FICHIER SERVEUR.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import { signaler } from "@/lib/signaler";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { selectionsDuJour } from "./selection-serveur";
import { motInterdit } from "./mots-interdits";
import type { Camp } from "./camps";
import {
  MODELES_POTES,
  POTES_IA_REGLES,
  consigneDuelPote,
  consigneFiche,
  consignePote,
  conversationPourModele,
  ficheDepuisModele,
  lireTourPote,
  nettoyerReponse,
  potePourCle,
  type CleModelePote,
  type DecompteEssai,
  type FicheVideo,
  type MessageConversation,
  type PoteIA,
  type ReponseEssai,
  type TourEssai,
  type TourPoteDuel,
  type VideoEssai,
} from "./potes-ia";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

export const cheminFiche = (id: string) => `potes-ia/fiches/${id}.json`;
const cheminTour = (tour: string) => `potes-ia/essai/tours/${tour}.json`;
const CHEMIN_AVIS = "potes-ia/essai/avis.json";
const ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;
const ID_TOUR = /^[a-f0-9]{16}$/;

// ─── la fiche d'une vidéo ─────────────────────────────────────────────────────────────────────────

const cleGemini = () => s(process.env.POTES_IA_GEMINI_API_KEY) || s(process.env.GEMINI_API_KEY) || s(process.env.GEMINI_VIDEO_API_KEY) || s(process.env.FIGURINE_GEMINI_API_KEY) || s(process.env.GOOGLE_API_KEY);
const baseGemini = () => s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
const modeleFiche = () => s(process.env.POTES_IA_FICHE_MODEL) || "gemini-2.5-flash";

export async function lireFiche(supabase: Supabase, id: string): Promise<FicheVideo | null> {
  if (!ID_YOUTUBE.test(id)) return null;
  const f = await lireJson<FicheVideo>(supabase, cheminFiche(id)).catch(() => ({}) as Partial<FicheVideo>);
  return f && f.id === id && typeof f.resume === "string" && Array.isArray(f.moments) ? (f as FicheVideo) : null;
}

/** La fiche d'une vidéo : gardée si elle existe, sinon faite par Gemini (une minute au plus), puis gardée. */
export async function ficheDeLaVideo(
  supabase: Supabase,
  video: { id: string; titre: string; chaine?: string; duree: number },
  o: { refaire?: boolean; maintenant?: number } = {},
): Promise<{ fiche?: FicheVideo; erreur?: string }> {
  if (!ID_YOUTUBE.test(video.id)) return { erreur: "Ce n’est pas une vidéo YouTube." };
  if (!o.refaire) {
    const deja = await lireFiche(supabase, video.id);
    if (deja) return { fiche: deja };
  }
  if (!cleGemini()) return { erreur: "Gemini n’est pas branché ici (GEMINI_API_KEY)." };
  const modele = modeleFiche();
  const r = await fetch(`${baseGemini()}/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": cleGemini() },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ file_data: { file_uri: `https://www.youtube.com/watch?v=${video.id}` } }, { text: consigneFiche(video) }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2, mediaResolution: "MEDIA_RESOLUTION_LOW" },
    }),
    signal: AbortSignal.timeout(110_000),
  }).catch((e: unknown) => {
    signaler("potes IA · fiche (Gemini)", e);
    return null;
  });
  if (!r) return { erreur: "Gemini ne répond pas. Réessaie dans un instant." };
  const j = (await r.json().catch(() => null)) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message?: string } } | null;
  if (!r.ok) return { erreur: `Gemini refuse : ${s(j?.error?.message).slice(0, 200) || r.status}` };
  const texte = (j?.candidates?.[0]?.content?.parts ?? []).map((p) => s(p.text)).join("");
  let brut: unknown = null;
  try {
    brut = JSON.parse(texte.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return { erreur: "Gemini a répondu sans fiche lisible." };
  }
  const fiche = ficheDepuisModele(brut, video, o.maintenant ?? Date.now(), modele);
  if (!fiche) return { erreur: "La fiche est vide (aucun moment repéré)." };
  await ecrireJson(supabase, cheminFiche(video.id), fiche);
  return { fiche };
}

// ─── un message d'un pote ─────────────────────────────────────────────────────────────────────────

const modeleId = (m: CleModelePote) => (m === "haiku" ? s(process.env.POTES_IA_MODELE_HAIKU) || "claude-haiku-5-5" : s(process.env.POTES_IA_MODELE_GPT) || "gpt-5.4-mini");

async function demanderAuModele(m: CleModelePote, systeme: string, messages: { role: "user" | "assistant"; content: string }[]): Promise<{ texte?: string; erreur?: string }> {
  if (m === "haiku") {
    const cle = s(process.env.ANTHROPIC_API_KEY);
    if (!cle) return { erreur: "ANTHROPIC_API_KEY absente." };
    const r = await fetch(`${s(process.env.ANTHROPIC_BASE_URL) || "https://api.anthropic.com"}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": cle, "anthropic-version": "2023-06-01" },
      // (🚨 7 décembre 2026, Sentry : « Claude refuse : `temperature` is deprecated for this model ». Haiku 5.5 refuse
      // `temperature`, `top_p` et `top_k` : le ton vient de la consigne. Sa réflexion, allumée d'office, est coupée : une
      // réplique de pote n'en a pas besoin, et elle mangerait les 220 jetons de la réponse.)
      body: JSON.stringify({ model: modeleId(m), max_tokens: 220, thinking: { type: "disabled" }, system: systeme, messages }),
      signal: AbortSignal.timeout(25_000),
    }).catch(() => null);
    if (!r) return { erreur: "Claude ne répond pas." };
    const j = (await r.json().catch(() => null)) as { content?: { type?: string; text?: string }[]; error?: { message?: string } } | null;
    if (!r.ok) return { erreur: `Claude refuse : ${s(j?.error?.message).slice(0, 160) || r.status}` };
    return { texte: (j?.content ?? []).filter((c) => c.type === "text").map((c) => s(c.text)).join(" ") };
  }
  const cle = s(process.env.OPENAI_API_KEY);
  if (!cle) return { erreur: "OPENAI_API_KEY absente." };
  const r = await fetch(`${s(process.env.OPENAI_BASE_URL) || "https://api.openai.com"}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${cle}` },
    body: JSON.stringify({ model: modeleId(m), max_completion_tokens: 220, messages: [{ role: "system", content: systeme }, ...messages] }),
    signal: AbortSignal.timeout(25_000),
  }).catch(() => null);
  if (!r) return { erreur: "GPT ne répond pas." };
  const j = (await r.json().catch(() => null)) as { choices?: { message?: { content?: string } }[]; error?: { message?: string } } | null;
  if (!r.ok) return { erreur: `GPT refuse : ${s(j?.error?.message).slice(0, 160) || r.status}` };
  return { texte: s(j?.choices?.[0]?.message?.content) };
}

/** La réponse d'un pote, nettoyée (`nettoyerReponse`) : `texte` null si rien à dire (vide, un mot interdit). */
export async function reponseDUnPote(
  m: CleModelePote,
  pote: PoteIA,
  fiche: FicheVideo | null,
  messages: readonly MessageConversation[],
  o: { prenom?: string; passions?: readonly string[]; jeunes?: boolean } = {},
): Promise<ReponseEssai> {
  const debut = Date.now();
  const r: { texte?: string; erreur?: string } = await demanderAuModele(m, consignePote(pote, fiche, o), conversationPourModele(pote, messages, o.prenom || "Moi")).catch((e: unknown) => {
    signaler("potes IA · réponse", e);
    return { erreur: "Le modèle ne répond pas." };
  });
  const ms = Date.now() - debut;
  if (r.erreur) return { texte: null, ms, erreur: r.erreur };
  return { texte: nettoyerReponse(r.texte, pote, fiche)?.texte ?? null, ms };
}

/**
 * ⚔️ (lot P4) Le tour d'un pote IA dans un duel d'entraînement : une pancarte, une preuve prise dans la fiche, une phrase.
 * Le modèle ne répond pas : un tour de secours (sa pancarte de toujours, le premier moment de la fiche).
 */
export async function tourDuelDUnPote(
  m: CleModelePote,
  pote: PoteIA,
  fiche: FicheVideo,
  question: string,
  sonCamp: Camp,
  campAdverse: Camp,
  o: { prenom?: string; jeunes?: boolean } = {},
): Promise<{ tour: TourPoteDuel; erreur?: string }> {
  const r: { texte?: string; erreur?: string } = await demanderAuModele(m, consigneDuelPote(pote, fiche, question, sonCamp, campAdverse, o), [
    { role: "user", content: "À toi de jouer ton tour." },
  ]).catch((e: unknown) => {
    signaler("potes IA · tour de duel", e);
    return { erreur: "Le modèle ne répond pas." };
  });
  return { tour: lireTourPote(r.texte, pote, fiche), ...(r.erreur ? { erreur: r.erreur } : {}) };
}

// ─── l'essai à l'aveugle (la page admin) ──────────────────────────────────────────────────────────

/** Les vidéos du jour (la sélection des adultes, et des 15-17 ans à part), et leur fiche si elle est faite. */
export async function videosDeLEssai(supabase: Supabase, jour = jourParis()): Promise<VideoEssai[]> {
  const themes = await selectionsDuJour(supabase, jour);
  const vues = new Set<string>();
  const videos: Omit<VideoEssai, "fiche">[] = [];
  for (const t of themes) {
    for (const v of [...(t.adultes?.videos ?? []).slice(0, 4), ...(t.jeunes?.videos ?? []).slice(0, 2)]) {
      if (vues.has(v.id)) continue;
      vues.add(v.id);
      videos.push({ id: v.id, titre: s(v.titre), chaine: s(v.chaine), duree: Number(v.duree) || 0, theme: t.theme });
    }
  }
  const fiches = await Promise.all(videos.map((v) => lireFiche(supabase, v.id)));
  return videos.map((v, i) => ({ ...v, fiche: fiches[i] }));
}

const messagesValides = (x: unknown): MessageConversation[] =>
  (Array.isArray(x) ? x : [])
    .map((m) => m as Record<string, unknown>)
    .map((m) => ({ qui: (m.qui === "moi" || m.qui === "autre" || potePourCle(m.qui) ? m.qui : "moi") as MessageConversation["qui"], ...(s(m.prenom) ? { prenom: s(m.prenom).slice(0, 30) } : {}), texte: s(m.texte).slice(0, POTES_IA_REGLES.messageMax) }))
    .filter((m) => m.texte)
    .slice(-POTES_IA_REGLES.historique);

/** Un tour : le même pote répond avec les deux modèles ; A et B mélangés, le serveur garde qui est qui. */
export async function tourDEssai(supabase: Supabase, p: Record<string, unknown>): Promise<{ tour?: TourEssai; error?: string; statut?: number }> {
  const pote = potePourCle(p.pote);
  if (!pote) return { error: "Quel pote ?", statut: 400 };
  const messages = messagesValides(p.messages);
  const dernier = messages[messages.length - 1];
  if (!dernier || dernier.qui !== "moi") return { error: "Écris d’abord quelque chose à la bande.", statut: 400 };
  if (motInterdit(dernier.texte)) return { error: "Ce message ne passe pas (un mot interdit).", statut: 400 };
  const id = s(p.video);
  const fiche = id ? await lireFiche(supabase, id) : null;
  if (id && !fiche) return { error: "Fais d’abord la fiche de cette vidéo.", statut: 400 };
  const o = { prenom: s(p.prenom).slice(0, 30) || undefined, jeunes: p.jeunes === true, passions: (Array.isArray(p.passions) ? p.passions : []).map(s).filter(Boolean).slice(0, 5) };
  const [haiku, gpt] = await Promise.all([reponseDUnPote("haiku", pote, fiche, messages, o), reponseDUnPote("gpt", pote, fiche, messages, o)]);
  const haikuEnA = randomBytes(1)[0] % 2 === 0;
  const tour = randomBytes(8).toString("hex");
  await ecrireJson(supabase, cheminTour(tour), { A: haikuEnA ? "haiku" : "gpt", B: haikuEnA ? "gpt" : "haiku", pote: pote.k, video: id || null, le: Date.now() });
  return { tour: { tour, pote: pote.k, A: haikuEnA ? haiku : gpt, B: haikuEnA ? gpt : haiku } };
}

type FicheAvis = DecompteEssai & { journal?: { tour: string; gagnant: CleModelePote | "egal"; le: number }[] };

export async function decompteDeLEssai(supabase: Supabase): Promise<DecompteEssai> {
  const a = await lireJson<FicheAvis>(supabase, CHEMIN_AVIS).catch(() => ({}) as Partial<FicheAvis>);
  return { haiku: Number(a.haiku) || 0, gpt: Number(a.gpt) || 0, egal: Number(a.egal) || 0 };
}

/** L'avis sur un tour (« A », « B » ou « egal ») : une seule fois par tour ; on apprend alors qui était qui. */
export async function avisDEssai(supabase: Supabase, p: Record<string, unknown>): Promise<{ reveles?: { A: string; B: string }; decompte?: DecompteEssai; error?: string; statut?: number }> {
  const tour = s(p.tour);
  if (!ID_TOUR.test(tour)) return { error: "Quel tour ?", statut: 400 };
  const choix = p.choix;
  if (choix !== "A" && choix !== "B" && choix !== "egal") return { error: "A, B, ou à égalité ?", statut: 400 };
  const t = await lireJson<{ A?: CleModelePote; B?: CleModelePote; avis?: string }>(supabase, cheminTour(tour)).catch(() => ({}) as { A?: CleModelePote; B?: CleModelePote; avis?: string });
  if (!t.A || !t.B) return { error: "Ce tour n’existe plus.", statut: 404 };
  const reveles = { A: MODELES_POTES[t.A].nom, B: MODELES_POTES[t.B].nom };
  if (t.avis) return { reveles, decompte: await decompteDeLEssai(supabase) };
  const gagnant: CleModelePote | "egal" = choix === "egal" ? "egal" : t[choix]!;
  const a = await lireJson<FicheAvis>(supabase, CHEMIN_AVIS).catch(() => ({}) as Partial<FicheAvis>);
  const suite: FicheAvis = {
    haiku: (Number(a.haiku) || 0) + (gagnant === "haiku" ? 1 : 0),
    gpt: (Number(a.gpt) || 0) + (gagnant === "gpt" ? 1 : 0),
    egal: (Number(a.egal) || 0) + (gagnant === "egal" ? 1 : 0),
    journal: [...(Array.isArray(a.journal) ? a.journal : []), { tour, gagnant, le: Date.now() }].slice(-200),
  };
  await Promise.all([ecrireJson(supabase, CHEMIN_AVIS, suite), ecrireJson(supabase, cheminTour(tour), { ...t, avis: choix })]);
  return { reveles, decompte: { haiku: suite.haiku, gpt: suite.gpt, egal: suite.egal } };
}

// ─── les fiches de la nuit (lot P2) ───────────────────────────────────────────────────────────────

/**
 * 🌙 Après la sélection de la nuit : la fiche de chaque vidéo du jour qui n'en a pas (les adultes et les 15-17 ans), huit à
 * la fois, jusqu'à `fin`. Une vidéo que Gemini ne sait pas lire est notée et laissée (les potes n'en parleront pas).
 */
export async function fichesDeLaNuit(supabase: Supabase, o: { jour?: string; fin: number; parTour?: number }): Promise<{ faites: number; deja: number; echecs: number; restent: number }> {
  const jour = o.jour ?? jourParis();
  const themes = await selectionsDuJour(supabase, jour);
  const vues = new Set<string>();
  const videos: { id: string; titre: string; chaine?: string; duree: number }[] = [];
  for (const t of themes) {
    for (const v of [...(t.adultes?.videos ?? []), ...(t.jeunes?.videos ?? [])]) {
      if (vues.has(v.id) || !ID_YOUTUBE.test(v.id)) continue;
      vues.add(v.id);
      videos.push({ id: v.id, titre: s(v.titre), chaine: s(v.chaine), duree: Number(v.duree) || 0 });
    }
  }
  const aFaire: typeof videos = [];
  let deja = 0;
  for (const v of videos) (await lireFiche(supabase, v.id)) ? deja++ : aFaire.push(v);
  let faites = 0;
  let echecs = 0;
  const parTour = o.parTour ?? 8;
  let i = 0;
  // (un tour de huit dure une minute environ : on n'en commence pas un sans deux minutes devant soi)
  while (i < aFaire.length && Date.now() + 120_000 < o.fin) {
    const lot = aFaire.slice(i, i + parTour);
    i += lot.length;
    const r = await Promise.all(lot.map((v) => ficheDeLaVideo(supabase, v).catch(() => ({ erreur: "plantée" }) as { fiche?: FicheVideo; erreur?: string })));
    for (const x of r) x.fiche ? faites++ : echecs++;
  }
  return { faites, deja, echecs, restent: aFaire.length - i };
}
