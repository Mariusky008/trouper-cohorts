/**
 * 📷 LA PHOTO COMMENTÉE, CÔTÉ SERVEUR (lot PC1 ; `photo-commentee.ts`, `docs/univers/figurines-photo.md`).
 *
 * - `proposer` : la photo (un JPEG réduit et ré-encodé par le téléphone, donc sans EXIF) part au modèle de Google, qui écrit
 *   une phrase par ton pour SA figurine (elle parle en son nom). La photo est gardée en brouillon chez la personne
 *   (`<h>/photo-commentee/brouillon.jpg`) : c'est elle que « Publier » publie, le téléphone ne la renvoie pas.
 * - `publier` : la photo et la phrase (écrite par la personne, ou une des propositions qu'elle a choisie) deviennent
 *   `photos-commentees/<id>.json` (+ `.jpg`) ; la liste de ses publications est rangée chez lui.
 * - `filDesPhotos` : ses photos et celles de ses proches (réciproques) des deux derniers jours, les plus récentes d'abord,
 *   avec le rush assis de chaque auteur (un des six rushes du lieu, offerts avec les douze), s'il est tourné.
 *
 * Le modèle : `PHOTO_COMMENTEE_MODEL`, sinon `ANGE_DEMON_MODEL`, sinon `gemini-3.8-flash` en réflexion basse.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import type { Habitant } from "./habitant";
import { consignePhoto, lireRepliques, photoRecue } from "./ange-demon-photo-serveur";
import { deposer, ecrireJson, lireJson, prochesDe, signer, telecharger } from "./ma-figurine-serveur";
import { motInterdit } from "./mots-interdits";
import { amisDe, cacheQui, quiEst } from "./scene-du-jour-serveur";
import { demanderLesRushesDuLieu, rushVu } from "./rushes-serveur";
import { faireParlerSurLaPhoto } from "./ange-demon-photo-serveur";
import { monAngeEtMonDemon } from "./ange-demon-fabrique-serveur";
import { PHRASES_AMI, quiParleValide, type QuiParle, regleEntre, regleSceneValide, type RegleScene, type StatutMise, EXTRAIT_S, extraitValide, type Extrait, CHOIX_MAX, fondSansValide, genreSansValide, type SansPhoto, FORMATS_VOIX_PHOTO, VOIX_MAX_OCTETS, VOIX_MAX_S, VOIX_MIN_S, idVoixValide, type VoixVue, ATTITUDES, COMMENTAIRES_MAX, FIL_JOURS, SCENES_JOURS, type SceneVue, PLACE_HEURES, type ProcheVu, RUSH_DEBOUT, attitudeValide, quiValide, type Acteur, type Qui, type Rush, NOMS_TONS, PHRASE_MAX, PROPOSITIONS_PAR_JOUR, PUBLICATIONS_PAR_JOUR, RUSH_ASSIS, TONS, idCommentaireValide, idPhotoValide, tonValide, type CommentaireVue, type PhotoVue, type Ton } from "./photo-commentee";
import { prevenirUnHabitant as prevenirParLesSalons } from "./push-salons";
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { prevenirSurUnePhoto } from "./activite-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { monReglagePartage } from "./reglage-partage-serveur";
import { BONS_PLANS_JOURS, BONS_PLANS_PAR_PERSONNE, avisValide, lieuRecu, type Avis, type Lieu, type LieuVu, type PassageVu } from "./bons-plans";
import { DEMANDES_MAX, ID_QUESTION_WA, PHRASES_VERDICT, PHRASES_WA, PRENOM_WA_MAX, QUESTION_HEURES, REPONSES_WA_MAX, campValide, type Camp, type QuestionVue, type QuestionWaVue } from "./double-verdict";
import { CONVERSATION_PARTAGE_MAX, memeTrancheAge, type MessagePartage } from "./amis";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

const brouillonPhoto = (h: string) => `${h}/photo-commentee/brouillon.jpg`;
const compteurIa = (h: string) => `${h}/photo-commentee/propositions-jour.json`;
const compteurPublications = (h: string) => `${h}/photo-commentee/publications-jour.json`;
const sesPhotos = (h: string) => `${h}/photo-commentee/photos.json`;
/**
 * 🔔 (🐞 l'audit du 18 décembre 2026, B12) Prévenir un habitant : l'appli /collection abonne ses téléphones dans
 * `notif/abonnes/` (« ma-figurine », action « abonner »), pas dans `human_push_abonnements` (les salons d'une ville) — les
 * notifications des photos commentées partaient seulement par les salons et n'arrivaient presque jamais. D'abord l'appli ;
 * sinon, l'ancienne voie.
 */
async function prevenirUnHabitant(supabase: Supabase, h: string, n: { titre: string; corps: string; url: string; tag: string }): Promise<number> {
  if ((await prevenirUnHabitantAppli(supabase, h, n).catch(() => "rien")) === "envoye") return 1;
  return prevenirParLesSalons(supabase, h, n);
}

const ficheJson = (id: string) => `photos-commentees/${id}.json`;
const fichePhoto = (id: string) => `photos-commentees/${id}.jpg`;
const ficheCommentaires = (id: string) => `photos-commentees/${id}-commentaires.json`;
const dossierVoix = (h: string) => `${h}/photo-commentee/voix`;
const fichePlace = (id: string) => `photos-commentees/${id}-place.json`;
type Place = { pour: string; jusqua: string };
/** 👯 (lot PC7) l'ami mis en scène : `texte` = ce que l'auteur lui fait dire ; `propre` = ce qu'il a dit lui-même (« vrai ») */
type AmiFiche = { h: string; statut: StatutMise | "refuse"; texte: string; propre?: string; jeunes?: true };
const reglages = (h: string) => `${h}/photo-commentee/reglages.json`;

type VoixFiche = { chemin: string; duree: number };
type Fiche = { h: string; prenom: string; texte: string; ton: Ton | null; ia: boolean; cree: string; qui?: Qui; texte2?: string; attitude?: string; voix?: VoixFiche; sans?: SansPhoto; extrait?: Extrait; ami?: AmiFiche; lieu?: Lieu; avis?: Avis; verdict?: Camp; question?: QuestionFiche };
/** 🤔 (lot DV2) « Vous feriez quoi ? » : la question, les proches à qui elle est posée, jusqu'à quand on peut répondre */
type QuestionFiche = { texte: string; pour: string[]; jusqua: string; /** 💬 (lot DV2b) le lien WhatsApp, une fois demandé */ wa?: string };
type Commentaire = { id: string; h: string; prenom: string; texte: string; ton: Ton | null; ia: boolean; prive: boolean; cree: string; reponseA?: string; pour?: string; voix?: VoixFiche ; camp?: 1 | 2; choix?: Camp; /** (lot F2) qui parle */ qui?: QuiParle; att?: string };

/** (lot F2) Qui parle, reçu du téléphone : son Ange, son Démon, une attitude connue ; sinon rien (son Mini-moi). */
/** 📰 (F3) pour la notification : « Le Démon de X te répond » */
const coteDe = (quiBrut: unknown) => { const q = parleRecu(quiBrut, undefined).qui; return q === "ange" || q === "demon" ? { cote: q } : {}; };
function parleRecu(quiBrut: unknown, attBrut: unknown): { qui?: QuiParle; att?: string } {
  const qui = quiParleValide(quiBrut);
  if (qui === "reaction") { const att = attitudeValide(attBrut); return att ? { qui, att } : {}; }
  return qui ? { qui } : {};
}

const cles = () => [...new Set([process.env.GEMINI_API_KEY, process.env.GEMINI_VIDEO_API_KEY, process.env.GOOGLE_API_KEY].map(s).filter(Boolean))];
const modele = () => s(process.env.PHOTO_COMMENTEE_MODEL) || s(process.env.ANGE_DEMON_MODEL) || "gemini-3.8-flash";

/** Une phrase reçue (de la personne ou du modèle) : une ligne, sans guillemets autour, 140 signes au plus. */
export function phraseRecue(v: unknown): string {
  const t = s(v).replace(/\s+/g, " ").replace(/^["«»\s]+|["«»\s]+$/g, "");
  return t.length > PHRASE_MAX ? `${t.slice(0, PHRASE_MAX - 1).replace(/\s+\S*$/, "")}…` : t;
}

export function consignePhotoCommentee(prenom: string): string {
  const qui = prenom || "la personne";
  return [
    `Tu écris ce que dit le petit Mini-moi de ${qui}, assis sur le bord bas de la photo que ${qui} publie pour ses proches.`,
    `Le Mini-moi parle AU NOM de ${qui}, à la première personne, à ses amis qui verront la photo.`,
    "Il réagit à un détail qu'on voit vraiment sur la photo (un objet, une couleur, un mot écrit, une expression, la lumière) : il ne décrit pas la photo.",
    "Écris UNE phrase pour chacun de ces cinq tons :",
    ...TONS.map((t) => `- ${t} : ${NOMS_TONS[t].aide}`),
    `Chaque phrase : courte, ${PHRASE_MAX - 40} caractères au plus, en français parlé. Pas d'émoji, pas de hashtag, pas de guillemets.`,
    `N'accorde jamais un adjectif ou un participe au genre de ${qui} : tourne la phrase autrement.`,
    "Jamais méchant, jamais vulgaire, jamais blessant sur le corps, le poids, la peau, l'origine, l'âge ou un handicap.",
    "Si la photo touche à quelque chose de grave (santé, danger, détresse), les cinq phrases restent douces.",
    `Réponds seulement en JSON : {${TONS.map((t) => `"${t}": "…"`).join(", ")}}`,
  ].join("\n");
}

/** Le JSON du modèle, même entouré de texte ou de balises de code, ou rangé dans un tableau. */
function lireJsonSouple(texte: string): unknown {
  const t = texte.replace(/```(?:json)?/g, "").trim();
  const debut = t.search(/[[{]/);
  if (debut < 0) return null;
  try {
    const v = JSON.parse(t.slice(debut, Math.max(t.lastIndexOf("}"), t.lastIndexOf("]")) + 1)) as unknown;
    return Array.isArray(v) ? v[0] : v;
  } catch {
    return null;
  }
}

/** Les cinq phrases du modèle ; `null` s'il en manque une, ou si l'une ne peut pas partir. */
export function lirePropositions(v: unknown): Record<Ton, string> | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const r = {} as Record<Ton, string>;
  for (const t of TONS) {
    const p = phraseRecue(o[t]);
    if (!p || motInterdit(p)) return null;
    r[t] = p;
  }
  return r;
}

async function compter(supabase: Supabase, chemin: string, max: number): Promise<boolean> {
  const jour = jourParis();
  const c = await lireJson<{ jour?: string; n?: number }>(supabase, chemin);
  const n = c.jour === jour ? Number(c.n) || 0 : 0;
  if (n >= max) return false;
  await ecrireJson(supabase, chemin, { jour, n: n + 1 });
  return true;
}

export type ResultatProposer = { propositions: Record<Ton, string> } | { erreur: "plus-aujourdhui" | "pas-branchee" | "rate" | "photo" | "interdit"; detail?: string };

/** (lot PC5) Le moment d'une vidéo du jour, pour le modèle de Google : il regarde ces 6 secondes sur YouTube (rien n'est copié). */
const partieExtrait = (e: Extrait) => ({ fileData: { fileUri: `https://www.youtube.com/watch?v=${e.youtube}` }, videoMetadata: { startOffset: `${e.debut}s`, endOffset: `${e.debut + EXTRAIT_S}s` } });
/** (lot PC5) Les consignes écrites pour une photo, relues pour un moment de vidéo. */
const pourUnExtrait = (consigne: string, e: Extrait) =>
  [`Ce n'est pas une photo : c'est un moment de ${EXTRAIT_S} secondes d'une vidéo YouTube${e.titre ? ` (« ${e.titre} »)` : ""}. Partout où la consigne dit « la photo », lis « ce moment de la vidéo » ; réagis à ce qu'on voit ou entend vraiment pendant ces secondes-là.`, consigne].join("\n");

/** Le modèle de Google lit la photo (ou regarde le moment d'une vidéo) et écrit une phrase par ton (compté dans les propositions du jour de `moi`). */
async function demanderAuModele(supabase: Supabase, moi: Habitant, photo: { mimeType: string; data: string } | Extrait, consigne: string): Promise<ResultatProposer> {
  if (!cles().length) return { erreur: "pas-branchee" };
  if (!(await compter(supabase, compteurIa(moi.id), PROPOSITIONS_PAR_JOUR))) return { erreur: "plus-aujourdhui" };
  const base = s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
  const corps = JSON.stringify({
    contents: [{ role: "user", parts: ["youtube" in photo ? partieExtrait(photo) : { inlineData: photo }, { text: "youtube" in photo ? pourUnExtrait(consigne, photo) : consigne }] }],
    generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } },
  });
  let detail = "";
  for (const cle of cles()) {
    try {
      const r = await fetch(`${base}/v1beta/models/${modele()}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": cle },
        body: corps,
        signal: AbortSignal.timeout(40_000),
      });
      if (!r.ok) {
        detail = `Google ${r.status}`;
        console.warn(`[photo-commentee] ${modele()} ${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
        if ([400, 401, 403, 404, 429].includes(r.status)) continue;
        return { erreur: "rate", detail };
      }
      const j = (await r.json()) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const texte = (j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
      const propositions = lirePropositions(lireJsonSouple(texte));
      if (propositions) return { propositions };
      detail = `réponse illisible (${j.candidates?.[0]?.finishReason ?? "vide"})`;
      console.warn(`[photo-commentee] illisible : ${texte.slice(0, 300)}`);
      return { erreur: "rate", detail };
    } catch (e) {
      detail = e instanceof Error && e.name === "TimeoutError" ? "trop long" : "réseau";
      console.warn("[photo-commentee]", e instanceof Error ? e.message : e);
    }
  }
  return { erreur: "rate", detail };
}

/** (lot PC5) L'ange et le démon regardent le moment de la vidéo et se répondent (compté dans les propositions du jour). */
async function angeDemonSurLExtrait(supabase: Supabase, moi: Habitant, e: Extrait): Promise<ResultatProposer | { repliques: { ange: string; demon: string } }> {
  if (!cles().length) return { erreur: "pas-branchee" };
  if (!(await compter(supabase, compteurIa(moi.id), PROPOSITIONS_PAR_JOUR))) return { erreur: "plus-aujourdhui" };
  const base = s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
  const corps = JSON.stringify({
    contents: [{ role: "user", parts: [partieExtrait(e), { text: pourUnExtrait(consignePhoto(moi.prenom, ""), e) }] }],
    generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } },
  });
  let detail = "";
  for (const cle of cles()) {
    try {
      const r = await fetch(`${base}/v1beta/models/${modele()}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": cle }, body: corps, signal: AbortSignal.timeout(40_000) });
      if (!r.ok) {
        detail = `Google ${r.status}`;
        console.warn(`[photo-commentee] extrait ${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
        if ([400, 401, 403, 404, 429].includes(r.status)) continue;
        return { erreur: "rate", detail };
      }
      const j = (await r.json()) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const repliques = lireRepliques(lireJsonSouple((j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("")));
      if (repliques) return { repliques };
      return { erreur: "rate", detail: `réponse illisible (${j.candidates?.[0]?.finishReason ?? "vide"})` };
    } catch (x) {
      detail = x instanceof Error && x.name === "TimeoutError" ? "trop long" : "réseau";
      console.warn("[photo-commentee] extrait", x instanceof Error ? x.message : x);
    }
  }
  return { erreur: "rate", detail };
}

/** La photo choisie : gardée en brouillon, puis (si `ia`) les cinq phrases du modèle ; avec l'ange et le démon, leurs deux
 * répliques (ils se répondent). Son rush assis est demandé s'il ne l'a pas (les six rushes du lieu, offerts avec les douze). */
export async function proposer(supabase: Supabase, moi: Habitant, photoBrute: unknown, ia: boolean, quiBrut?: unknown, extraitBrut?: unknown): Promise<ResultatProposer | { repliques: { ange: string; demon: string } }> {
  // (🎬 lot PC5 : un moment d'une vidéo du jour, pas de photo à garder)
  const extrait = extraitBrut ? extraitValide(extraitBrut) : null;
  if (extraitBrut) {
    if (!extrait) return { erreur: "photo" };
    if (!(await rushVu(supabase, moi.id, RUSH_ASSIS).catch(() => null))) await demanderLesRushesDuLieu(supabase, moi.id).catch(() => false);
    if (!ia) return { propositions: Object.fromEntries(TONS.map((t) => [t, ""])) as Record<Ton, string> };
    if (quiValide(quiBrut) === "ange-demon") return angeDemonSurLExtrait(supabase, moi, extrait);
    return demanderAuModele(supabase, moi, extrait, consignePhotoCommentee(moi.prenom));
  }
  const photo = photoRecue(photoBrute);
  if (!photo) return { erreur: "photo" };
  if (!(await deposer(supabase, brouillonPhoto(moi.id), Buffer.from(photo.data, "base64"), "image/jpeg"))) return { erreur: "rate", detail: "brouillon" };
  if (!(await rushVu(supabase, moi.id, RUSH_ASSIS).catch(() => null))) await demanderLesRushesDuLieu(supabase, moi.id).catch(() => false);
  if (!ia) return { propositions: Object.fromEntries(TONS.map((t) => [t, ""])) as Record<Ton, string> };
  if (quiValide(quiBrut) === "ange-demon") {
    const r = await faireParlerSurLaPhoto(supabase, moi, photo, "");
    return "repliques" in r ? { repliques: r.repliques } : { erreur: r.erreur, ...(r.detail ? { detail: r.detail } : {}) };
  }
  return demanderAuModele(supabase, moi, photo, consignePhotoCommentee(moi.prenom));
}

/** (lot PC13) Sa vraie voix (1 à 5 s), gardée chez lui ; le modèle de Google l'écoute pour écrire le sous-titre. */
export async function deposerVoix(supabase: Supabase, moi: Habitant, son: unknown, dureeBrute: unknown): Promise<{ id?: string; duree?: number; sousTitre?: string; error?: string; statut?: number }> {
  const m = /^data:([a-z0-9.+/-]+)(?:;[a-z0-9=.-]+)*;base64,([A-Za-z0-9+/=]+)$/i.exec(typeof son === "string" ? son : "");
  const type = (m?.[1] ?? "").toLowerCase() as keyof typeof FORMATS_VOIX_PHOTO;
  const octets = m ? Buffer.from(m[2], "base64") : null;
  const duree = Math.round(Number(dureeBrute) * 10) / 10;
  if (!m || !FORMATS_VOIX_PHOTO[type] || !octets?.length || octets.length > VOIX_MAX_OCTETS || !(duree >= VOIX_MIN_S - 0.2 && duree <= VOIX_MAX_S + 0.5)) return { error: "Ta voix n'est pas passée. Réessaie.", statut: 400 };
  const id = `${nouvelId().slice(0, 10)}.${FORMATS_VOIX_PHOTO[type]}`;
  if (!(await deposer(supabase, `${dossierVoix(moi.id)}/${id}`, octets, type))) return { error: "Ta voix n'est pas passée. Réessaie.", statut: 502 };
  return { id, duree, sousTitre: await sousTitrer(supabase, moi, { mimeType: type === "audio/x-m4a" ? "audio/mp4" : type, data: m[2] }) };
}

/** Le sous-titre de sa voix (vide si le modèle ne l'a pas compris : il l'écrit lui-même). Compté dans les propositions du jour. */
async function sousTitrer(supabase: Supabase, moi: Habitant, son: { mimeType: string; data: string }): Promise<string> {
  if (!cles().length || !(await compter(supabase, compteurIa(moi.id), PROPOSITIONS_PAR_JOUR))) return "";
  const base = s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
  const corps = JSON.stringify({
    contents: [{ role: "user", parts: [{ inlineData: son }, { text: "Écris exactement ce que dit cette personne, en français, une seule ligne, sans guillemets et sans rien ajouter. Si on n'entend aucune parole, réponds seulement : -" }] }],
    generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
  });
  for (const cle of cles()) {
    try {
      const r = await fetch(`${base}/v1beta/models/${modele()}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": cle }, body: corps, signal: AbortSignal.timeout(30_000) });
      if (!r.ok) {
        console.warn(`[photo-commentee] voix ${r.status} ${(await r.text().catch(() => "")).slice(0, 200)}`);
        if ([400, 401, 403, 404, 429].includes(r.status)) continue;
        return "";
      }
      const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const t = phraseRecue((j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join(""));
      return t === "-" || motInterdit(t) ? "" : t;
    } catch (e) {
      console.warn("[photo-commentee] voix", e instanceof Error ? e.message : e);
    }
  }
  return "";
}

/** (lot PC13) La voix qu'il a déposée (son identifiant), vérifiée chez lui, pour la ranger dans sa photo ou son commentaire. */
async function voixDeposee(supabase: Supabase, moi: Habitant, idBrut: unknown, dureeBrute: unknown): Promise<VoixFiche | null> {
  const id = idVoixValide(idBrut);
  const duree = Math.round(Number(dureeBrute) * 10) / 10;
  if (!id || !(duree >= VOIX_MIN_S - 0.2 && duree <= VOIX_MAX_S + 0.5)) return null;
  const chemin = `${dossierVoix(moi.id)}/${id}`;
  return (await telecharger(supabase, chemin)) ? { chemin, duree } : null;
}
const voixVue = async (supabase: Supabase, v: VoixFiche | undefined): Promise<VoixVue | null> => {
  if (!v?.chemin) return null;
  const url = await signer(supabase, v.chemin, 86_400).catch(() => "");
  return url ? { url, duree: Number(v.duree) || 0 } : null;
};

const nouvelId = () => {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...randomBytes(12)].map((x) => a[x % a.length]).join("");
};

/** (lot PC4) Sans photo : le genre, la phrase (ou les deux choix), le fond et sa variante. */
function sansRecue(v: unknown): SansPhoto | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const genre = genreSansValide(o.genre);
  if (!genre) return null;
  const choix = (x: unknown) => s(x).replace(/\s+/g, " ").slice(0, CHOIX_MAX);
  const phrase = genre === "deux-choix" ? "" : phraseRecue(o.phrase);
  const a = genre === "deux-choix" ? choix(o.a) : "";
  const b = genre === "deux-choix" ? choix(o.b) : "";
  if (genre === "deux-choix" ? !a || !b : !phrase) return null;
  return { genre, phrase, a, b, fond: fondSansValide(o.fond), variante: Math.max(0, Math.min(20, Math.floor(Number(o.variante) || 0))) };
}

/** Publie la photo du brouillon avec ce que dit sa figurine (ou son ange et son démon, ou sa figurine dans une attitude). */
export async function publier(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<{ id?: string; error?: string; statut?: number }> {
  const qui = quiValide(p.qui);
  const texte = phraseRecue(p.texte);
  const texte2 = qui === "ange-demon" ? phraseRecue(p.texte2) : "";
  if (!texte || (qui === "ange-demon" && !texte2)) return { error: qui === "ange-demon" ? "Écris ce que disent l'ange et le démon." : "Écris ce que dit ton Mini-moi.", statut: 400 };
  if (motInterdit(texte) || (texte2 && motInterdit(texte2))) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const attitude = qui === "reaction" ? attitudeValide(p.attitude) : null;
  if (qui === "reaction" && (!attitude || !(await rushVu(supabase, moi.id, attitude).catch(() => null)))) return { error: "Choisis une attitude.", statut: 400 };
  if (qui === "ange-demon" && !(await monAngeEtMonDemon(supabase, moi.id).catch(() => null))) return { error: "Ton Ange et ton Démon ne sont pas encore faits.", statut: 400 };
  // (📝 lot PC4 : sans photo, la phrase — ou les deux choix — fait l'image)
  const sans = sansRecue(p.sans);
  if (p.sans && !sans) return { error: "Écris ta phrase.", statut: 400 };
  if (sans && [sans.phrase, sans.a, sans.b].some((x) => x && motInterdit(x))) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  // (🎬 lot PC5 : un moment d'une vidéo du jour à la place de la photo)
  const extrait = sans ? null : p.extrait ? extraitValide(p.extrait) : null;
  if (p.extrait && !sans && !extrait) return { error: "Choisis le moment de la vidéo.", statut: 400 };
  const photo = sans || extrait ? null : await telecharger(supabase, brouillonPhoto(moi.id));
  if (!sans && !extrait && !photo) return { error: "La photo n'est plus là. Choisis-la à nouveau.", statut: 400 };
  // (👯 lot PC7 : un proche mis en scène, selon ce qu'il permet ; sa phrase est celle que l'auteur lui fait dire)
  let ami: AmiFiche | null = null;
  if (p.ami) {
    const cle = s(p.ami);
    const dit = phraseRecue(p.texteAmi);
    if (!dit) return { error: "Écris ce que tu fais dire à ton ami.", statut: 400 };
    if (motInterdit(dit)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
    const cache = cacheQui();
    const amis = await amisDe(supabase, moi.id).catch(() => [] as string[]);
    const trouve = (await Promise.all(amis.map(async (h) => ({ h, q: await quiEst(supabase, h, cache) })))).find((x) => x.q?.cle === cle);
    if (!trouve) return { error: "Ce proche n'est plus dans ta liste.", statut: 404 };
    const r = await reglePour(supabase, moi.id, trouve.h);
    if (r.regle === "personne") return { error: `${trouve.q?.prenom || "Ce proche"} ne laisse personne faire parler son Mini-moi.`, statut: 403 };
    ami = { h: trouve.h, statut: r.regle === "libre" ? "jeu" : "demande", texte: dit, ...(r.jeunes ? { jeunes: true as const } : {}) };
  }
  // (📍 lot BP1 : le lieu où la photo a été prise, seulement avec une vraie photo ; un nom écrit à la main passe le filtre des mots)
  const lieu = photo ? lieuRecu(p.lieu) : null;
  if (lieu && motInterdit(lieu.nom)) return { error: "Ce nom de lieu ne peut pas partir.", statut: 400 };
  const avis = lieu ? avisValide(p.avis) : null;
  // (😇😈 lot DV1 : un Double Verdict, l'ange et le démon sur la photo, et le camp choisi)
  const verdict = photo && qui === "ange-demon" ? campValide(p.verdict) : null;
  // (🤔 lot DV2 : « Vous feriez quoi ? », posée à quelques proches ; l'auteur tranchera après eux)
  let question: QuestionFiche | null = null;
  if (photo && qui === "ange-demon" && Array.isArray(p.demander) && p.demander.length) {
    const texteQ = phraseRecue(p.question);
    if (!texteQ) return { error: "Écris ta question.", statut: 400 };
    if (motInterdit(texteQ)) return { error: "Cette question ne peut pas partir.", statut: 400 };
    const voulues = new Set(p.demander.slice(0, DEMANDES_MAX).map(s).filter(Boolean));
    const cache = cacheQui();
    const amis = await amisDe(supabase, moi.id).catch(() => [] as string[]);
    const pour = (await Promise.all(amis.map(async (h) => ({ h, q: await quiEst(supabase, h, cache) })))).filter((x) => x.q?.cle && voulues.has(x.q.cle)).map((x) => x.h);
    if (!pour.length) return { error: "Ces proches ne sont plus dans ta liste.", statut: 404 };
    question = { texte: texteQ, pour, jusqua: new Date(Date.now() + QUESTION_HEURES * 3_600_000).toISOString() };
  }
  if (!(await compter(supabase, compteurPublications(moi.id), PUBLICATIONS_PAR_JOUR))) return { error: "Assez de photos pour aujourd'hui. Reviens demain.", statut: 429 };
  const id = nouvelId();
  const fiche: Fiche = {
    h: moi.id,
    prenom: s(moi.prenom).slice(0, 40),
    texte,
    ton: tonValide(p.ton),
    ia: p.ia === true,
    cree: new Date().toISOString(),
    qui,
    ...(texte2 ? { texte2 } : {}),
    ...(attitude ? { attitude } : {}),
    ...(sans ? { sans } : {}),
    ...(extrait ? { extrait } : {}),
    ...(ami ? { ami } : {}),
    ...(lieu ? { lieu } : {}),
    ...(avis ? { avis } : {}),
    ...(verdict && !question ? { verdict } : {}),
    ...(question ? { question } : {}),
  };
  if (qui !== "ange-demon" && p.voix) {
    const v = await voixDeposee(supabase, moi, p.voix, p.duree);
    if (v) fiche.voix = v;
  }
  if (photo && !(await deposer(supabase, fichePhoto(id), photo, "image/jpeg"))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
  if (!(await ecrireJson(supabase, ficheJson(id), fiche))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
  const l = await lireJson<{ p?: { id: string; cree: string }[] }>(supabase, sesPhotos(moi.id));
  // (« sans » : pas d'image à reprendre — ni pour « Notre photo », ni pour « Ma photo du moment » ; un moment de vidéo non plus)
  await ecrireJson(supabase, sesPhotos(moi.id), { p: [{ id, cree: fiche.cree, ...(sans || extrait ? { sans: true } : {}) }, ...(Array.isArray(l.p) ? l.p : [])].slice(0, 30) });
  if (question) {
    // (une seule notification par proche ; elle ouvre la photo, prête à s'asseoir)
    const prenom = s(moi.prenom) || "Un proche";
    await Promise.all(question.pour.map((h) => prevenirUnHabitant(supabase, h, { titre: PHRASES_VERDICT.notifTitre(prenom), corps: `« ${question!.texte} »`, url: `/collection?place=${id}`, tag: `question-${id}` }).catch(() => 0)));
  }
  if (ami) {
    const prenom = s(moi.prenom) || "Un proche";
    await prevenirUnHabitant(supabase, ami.h, {
      titre: ami.statut === "demande" ? `🎭 ${PHRASES_AMI.demandeTitre(prenom)}` : `🎭 ${prenom} te met en scène sur sa photo`,
      corps: ami.statut === "demande" ? `Son Mini-moi te fait dire : « ${ami.texte} » ${PHRASES_AMI.rienNePart}` : `Son Mini-moi te fait dire : « ${ami.texte} » Tu peux répondre pour de vrai.`,
      url: `/collection#figurines`,
      tag: `mise-${id}`,
    }).catch(() => 0);
  }
  return { id };
}

/** Ses photos et celles de ses proches, des deux derniers jours, les plus récentes d'abord, avec les commentaires qu'il peut voir (`vivantes` : le fil d'actualité, voir plus bas). */
export async function filDesPhotos(supabase: Supabase, moi: Habitant, o: { jours?: number; max?: number; /** 📰 le fil d'actualité : une photo de moins de deux semaines y reste tant qu'on y parle */ vivantes?: boolean } = {}): Promise<PhotoVue[]> {
  const depuis = Date.now() - (o.vivantes ? SCENES_JOURS : (o.jours ?? FIL_JOURS)) * 86_400_000;
  const proches = await amisDe(supabase, moi.id).catch(() => [] as string[]);
  const qui = [moi.id, ...proches];
  const cache = cacheQui();
  const listes = await Promise.all(
    qui.map(async (h) => {
      const l = await lireJson<{ p?: { id: string; cree: string }[] }>(supabase, sesPhotos(h));
      return (Array.isArray(l.p) ? l.p : []).filter((x) => idPhotoValide(x?.id) && Date.parse(x.cree) >= depuis).map((x) => ({ h, id: x.id, cree: x.cree }));
    }),
  );
  // (les commentaires d'une photo, lus une fois)
  const lusC = new Map<string, Promise<{ c?: Commentaire[] }>>();
  const commentairesDe = (id: string) => {
    if (!lusC.has(id)) lusC.set(id, lireJson<{ c?: Commentaire[] }>(supabase, ficheCommentaires(id)).catch(() => ({})));
    return lusC.get(id)!;
  };
  let recents = listes.flat().sort((a, b) => b.cree.localeCompare(a.cree)).slice(0, o.vivantes ? 60 : (o.max ?? 30));
  if (o.vivantes) {
    // 📰 (19 et 20 décembre 2026, Marius : « ça apparaît dans les scènes mais pas sur le fil ») le fil montre toutes les
    // photos de « Mes scènes » et des proches (deux semaines), la plus vivante d'abord (son dernier message, sinon sa date)
    const vie = await Promise.all(
      recents.map(async (r) => {
        const c = await commentairesDe(r.id);
        // (seulement les messages que je peux voir : un privé entre deux autres ne fait pas remonter la photo)
        const dernier = (Array.isArray(c.c) ? c.c : []).filter((x) => x && (!x.prive || x.h === moi.id || r.h === moi.id || x.pour === moi.id)).reduce((m, x) => (s(x.cree) > m ? s(x.cree) : m), r.cree);
        return { ...r, vie: dernier };
      }),
    );
    recents = vie
      .sort((a, b) => b.vie.localeCompare(a.vie))
      .slice(0, o.max ?? 30);
  }
  // (🔔 F5 : les conversations que je suis, une seule lecture)
  const suivies = new Set(await mesPhotosSuivies(supabase, moi.id));
  const rushes = new Map<string, Promise<Rush | null>>();
  const rushDe = (h: string, cle: string) => {
    const k = `${h}/${cle}`;
    if (!rushes.has(k)) rushes.set(k, rushVu(supabase, h, cle).catch(() => null));
    return rushes.get(k)!;
  };
  const assisDe = (h: string) => rushDe(h, RUSH_ASSIS);
  const ad = new Map<string, Promise<PhotoVue["angeDemon"]>>();
  const angeDemonDe = (h: string) => {
    if (!ad.has(h)) ad.set(h, monAngeEtMonDemon(supabase, h).then((x) => (x ? { ange: x.ange.calme, demon: x.demon.calme } : null)).catch(() => null));
    return ad.get(h)!;
  };
  // 📰 (lot F2) qui parle dans un commentaire : le rush de son Ange, de son Démon ou de l'attitude (sinon son Mini-moi)
  const parleDe = async (x: Commentaire): Promise<{ parle?: CommentaireVue["parle"] }> => {
    const qui = quiParleValide(x.qui);
    if (!qui) return {};
    const rush = qui === "reaction" ? (attitudeValide(x.att) ? await rushDe(x.h, x.att!) : null) : (await angeDemonDe(x.h))?.[qui === "ange" ? "ange" : "demon"] ?? null;
    return rush ? { parle: { qui, rush } } : {};
  };
  // ✊ (lot AM4) qui je peux aller ajouter : pas encore mon proche, la même tranche d'âge que moi
  const [mesProches, monAge] = await Promise.all([prochesDe(supabase, moi.id).catch(() => new Set<string>()), sesDixHuitAns(supabase, moi.id).catch(() => null)]);
  const ages = new Map<string, Promise<boolean | null>>();
  const ageDe = (h: string) => {
    if (!ages.has(h)) ages.set(h, sesDixHuitAns(supabase, h).catch(() => null));
    return ages.get(h)!;
  };
  const ajoutDe = async (h: string, cle: string | undefined): Promise<{ ajout?: string }> =>
    cle && h !== moi.id && !mesProches.has(h) && memeTrancheAge(monAge, await ageDe(h)) ? { ajout: cle } : {};
  const vues = await Promise.all(
    recents.map(async (r): Promise<PhotoVue | null> => {
      const [f, c, pl] = await Promise.all([lireJson<Fiche>(supabase, ficheJson(r.id)), commentairesDe(r.id), lireJson<Place>(supabase, fichePlace(r.id))]);
      if (s(f.h) !== r.h || !s(f.texte)) return null;
      // (👯 lot PC7 : une mise en scène qui attend l'accord de l'ami ne se voit que de l'auteur et de cet ami)
      const ami = f.ami && s(f.ami.h) && f.ami.statut !== "refuse" ? f.ami : null;
      if (ami?.statut === "demande" && moi.id !== r.h && moi.id !== s(ami.h)) return null;
      const sans = f.sans ? sansRecue(f.sans) : null;
      const extrait = !sans && f.extrait ? extraitValide(f.extrait) : null;
      const [q, photo, rush] = await Promise.all([quiEst(supabase, r.h, cache), sans || extrait ? "" : signer(supabase, fichePhoto(r.id), 86_400).catch(() => ""), assisDe(r.h)]);
      if (!photo && !sans && !extrait) return null;
      const auteur = q?.prenom || s(f.prenom) || "Ton ami";
      // (🔒 un commentaire privé : vu seulement de l'auteur de la photo et de celui qui l'a écrit)
      // (une réponse de l'auteur à un commentaire privé reste privée entre eux deux : `pour`)
      const visibles = (Array.isArray(c.c) ? c.c : []).filter((x) => x && s(x.h) && s(x.texte) && (!x.prive || x.h === moi.id || r.h === moi.id || x.pour === moi.id));
      const commentaires = await Promise.all(
        visibles.map(async (x): Promise<CommentaireVue> => {
          const [qc, ac] = await Promise.all([quiEst(supabase, x.h, cache), assisDe(x.h)]);
          const prenom = qc?.prenom || s(x.prenom) || "Ton ami";
          // (privé : « X et toi » nomme l'autre des deux)
          const avec = !x.prive ? "" : x.h === moi.id ? (x.pour ? (await quiEst(supabase, x.pour, cache))?.prenom || "ton ami" : auteur) : prenom;
          return { id: x.id, moi: x.h === moi.id, prenom, figurine: qc?.image ?? "", texte: s(x.texte), ton: tonValide(x.ton), ia: x.ia === true, prive: x.prive === true, avec, assis: ac ?? null, cree: s(x.cree), ...(x.reponseA ? { reponseA: x.reponseA } : {}), ...(x.camp === 1 || x.camp === 2 ? { camp: x.camp } : {}), ...(campValide(x.choix) ? { choix: campValide(x.choix)! } : {}), voix: await voixVue(supabase, x.voix), ...(await ajoutDe(x.h, qc?.cle)), ...(await parleDe(x)) };
        }),
      );
      // (🪑 la place gardée : vue de l'auteur et de l'ami, tant qu'il ne s'est pas assis et pendant 24 h)
      const pour = s(pl.pour);
      const placeVive = pour && Date.parse(s(pl.jusqua)) > Date.now() && !(Array.isArray(c.c) ? c.c : []).some((x) => x?.h === pour && !x.reponseA);
      const place = placeVive && (r.h === moi.id || pour === moi.id) ? { prenom: (await quiEst(supabase, pour, cache))?.prenom || "ton ami", pourMoi: pour === moi.id, jusqua: s(pl.jusqua) } : null;
      const qui = quiValide(f.qui);
      const att = qui === "reaction" ? attitudeValide(f.attitude) : null;
      // (👯 l'ami mis en scène s'assoit à côté, en premier, comme un invité : en pointillés tant qu'il ne parle pas lui-même)
      const mise: CommentaireVue | null = ami
        ? await (async () => {
            const [qa, aa] = await Promise.all([quiEst(supabase, s(ami.h), cache), assisDe(s(ami.h))]);
            const vrai = ami.statut === "vrai" && s(ami.propre);
            return { id: `mise${r.id.slice(0, 6)}`, moi: s(ami.h) === moi.id, prenom: qa?.prenom || "Ton ami", figurine: qa?.image ?? "", texte: vrai ? s(ami.propre) : s(ami.texte), ton: null, ia: false, prive: false, avec: "", assis: aa ?? null, cree: r.cree, voix: null, mise: { statut: vrai ? "vrai" : ami.statut === "demande" ? "demande" : "jeu", par: auteur, ...(vrai ? { original: s(ami.texte) } : {}) } };
          })()
        : null;
      const [debout, attitude, angeDemon, voix] = await Promise.all([rush ? null : rushDe(r.h, RUSH_DEBOUT), att ? rushDe(r.h, att) : null, qui === "ange-demon" ? angeDemonDe(r.h) : null, voixVue(supabase, f.voix)]);
      return {
        id: r.id,
        moi: r.h === moi.id,
        prenom: auteur,
        figurine: q?.image ?? "",
        photo,
        texte: s(f.texte),
        ton: tonValide(f.ton),
        ia: f.ia === true,
        assis: rush ?? null,
        debout: debout ?? null,
        qui: qui === "ange-demon" && !angeDemon ? "moi" : qui,
        texte2: s(f.texte2),
        attitude: attitude ?? null,
        angeDemon: angeDemon ?? null,
        voix,
        cree: r.cree,
        commentaires: mise ? [mise, ...commentaires] : commentaires,
        ...(ami && s(ami.h) === moi.id && ami.statut !== "vrai" ? { miseDemandee: ami.statut as StatutMise } : {}),
        peutCommenter: r.h !== moi.id && !(ami?.statut === "demande" && s(ami.h) === moi.id),
        ...(r.h !== moi.id && suivies.has(r.id) ? { suivie: true } : {}),
        place,
        sans,
        extrait,
        lieu: !sans && !extrait ? lieuRecu(f.lieu) : null,
        avis: !sans && !extrait && f.lieu ? avisValide(f.avis) : null,
        verdict: qui === "ange-demon" ? campValide(f.verdict) : null,
        question: await questionVue(supabase, moi, r.h, f, Array.isArray(c.c) ? c.c : [], cache),
      };
    }),
  );
  return vues.filter((v): v is PhotoVue => Boolean(v));
}

/** 🤔 (lot DV2) La question « Vous feriez quoi ? », vue seulement de l'auteur et des proches à qui elle est posée. */
async function questionVue(supabase: Supabase, moi: Habitant, auteur: string, f: Partial<Fiche>, liste: Commentaire[], cache: ReturnType<typeof cacheQui>): Promise<QuestionVue | null> {
  const q = f.question;
  if (!q || !s(q.texte) || !Array.isArray(q.pour)) return null;
  const pourMoi = q.pour.includes(moi.id);
  if (auteur !== moi.id && !pourMoi) return null;
  const repondus = new Set(liste.filter((x) => x && campValide(x.choix)).map((x) => x.h));
  const attendus = auteur === moi.id ? (await Promise.all(q.pour.filter((h) => !repondus.has(h)).map(async (h) => (await quiEst(supabase, h, cache))?.prenom || ""))).filter(Boolean) : [];
  if (auteur !== moi.id) return { texte: s(q.texte), ouverte: questionOuverte(f), pourMoi, aRepondu: repondus.has(moi.id), attendus };
  // 💬 (lot DV2b) ceux qui ont répondu par WhatsApp, sans compte ; le lien ne part que des 18 ans et plus
  const [wa, majeur] = await Promise.all([f.question?.wa ? lireJson<ReponsesWa>(supabase, reponsesWaJson(f.question.wa)) : Promise.resolve({} as ReponsesWa), adulte(supabase, moi.id)]);
  const whatsapp = (Array.isArray(wa.v) ? wa.v : []).filter((x) => campValide(x?.c)).map((x) => ({ prenom: s(x.p) || "Quelqu’un", camp: x.c }));
  return { texte: s(q.texte), ouverte: questionOuverte(f), pourMoi, aRepondu: repondus.has(moi.id), attendus, whatsapp, partageable: majeur };
}
const questionOuverte = (f: Partial<Fiche>) => Boolean(f.question && !campValide(f.verdict) && Date.parse(s(f.question.jusqua)) > Date.now());

/** 🤔 (lot DV2) L'auteur tranche après ses proches : le camp est gardé sur la photo, ceux qui ont répondu sont prévenus. */
export async function trancher(supabase: Supabase, moi: Habitant, idBrut: unknown, campBrut: unknown): Promise<{ ok?: true; error?: string; statut?: number }> {
  const id = idPhotoValide(idBrut);
  const camp = campValide(campBrut);
  if (!id || !camp) return { error: "Choisis ton camp.", statut: 400 };
  const f = await lireJson<Fiche>(supabase, ficheJson(id));
  if (s(f.h) !== moi.id || !f.question) return { error: "Seule la personne qui a posé la question peut trancher.", statut: 403 };
  if (campValide(f.verdict)) return { error: "C'est déjà tranché.", statut: 409 };
  if (!(await ecrireJson(supabase, ficheJson(id), { ...f, verdict: camp }))) return { error: "Ton choix n'est pas parti. Réessaie.", statut: 502 };
  const l = await lireJson<{ c?: Commentaire[] }>(supabase, ficheCommentaires(id));
  const qui = [...new Set((Array.isArray(l.c) ? l.c : []).filter((x) => x && campValide(x.choix) && x.h !== moi.id).map((x) => x.h))];
  const prenom = s(moi.prenom) || "Ton proche";
  await Promise.all(qui.map((h) => prevenirUnHabitant(supabase, h, { titre: PHRASES_VERDICT.notifTranche(prenom, camp), corps: `« ${s(f.question!.texte)} »`, url: `/collection#figurines`, tag: `tranche-${id}` }).catch(() => 0)));
  return { ok: true };
}

/**
 * 📍 (lots BP2 et BP4, 20 décembre 2026) « Bons plans » : les lieux où mes proches et moi avons posé une photo depuis
 * `BONS_PLANS_JOURS` jours, le plus récent d'abord ; chaque lieu avec ses passages (photo signée, phrase, avis). Une mise en
 * scène qui attend l'accord d'un ami n'y est pas.
 */
export async function mesBonsPlans(supabase: Supabase, moi: Habitant): Promise<LieuVu[]> {
  const depuis = Date.now() - BONS_PLANS_JOURS * 86_400_000;
  const proches = await amisDe(supabase, moi.id).catch(() => [] as string[]);
  const cache = cacheQui();
  const listes = await Promise.all(
    [moi.id, ...proches].map(async (h) => {
      const l = await lireJson<{ p?: { id: string; cree: string; sans?: boolean }[] }>(supabase, sesPhotos(h));
      return (Array.isArray(l.p) ? l.p : [])
        .filter((x) => idPhotoValide(x?.id) && !x.sans && Date.parse(x.cree) >= depuis)
        .slice(0, BONS_PLANS_PAR_PERSONNE)
        .map((x) => ({ h, id: x.id }));
    }),
  );
  const passages = await Promise.all(
    listes.flat().map(async (r): Promise<{ lieu: Lieu; p: PassageVu } | null> => {
      const f = await lireJson<Fiche>(supabase, ficheJson(r.id)).catch(() => ({}) as Partial<Fiche>);
      const lieu = s(f.h) === r.h && !f.sans && !f.extrait ? lieuRecu(f.lieu) : null;
      if (!lieu || !s(f.texte) || (f.ami?.statut === "demande" && moi.id !== r.h && moi.id !== s(f.ami.h))) return null;
      const [q, image] = await Promise.all([quiEst(supabase, r.h, cache), signer(supabase, fichePhoto(r.id), 86_400).catch(() => "")]);
      if (!image) return null;
      return {
        lieu,
        p: { photo: r.id, image, moi: r.h === moi.id, prenom: q?.prenom || s(f.prenom) || "Un proche", figurine: q?.image ?? "", texte: s(f.texte), avis: avisValide(f.avis), cree: s(f.cree) },
      };
    }),
  );
  const lieux = new Map<string, LieuVu>();
  for (const x of passages) {
    if (!x) continue;
    const l = lieux.get(x.lieu.id) ?? { lieu: x.lieu, passages: [], avis: { oui: 0, bof: 0, non: 0 }, dernier: "" };
    l.passages.push(x.p);
    if (x.p.avis) l.avis[x.p.avis] += 1;
    if (x.p.cree > l.dernier) l.dernier = x.p.cree;
    lieux.set(x.lieu.id, l);
  }
  return [...lieux.values()].map((l) => ({ ...l, passages: l.passages.sort((a, b) => b.cree.localeCompare(a.cree)) })).sort((a, b) => b.dernier.localeCompare(a.dernier));
}

/** 🗂 (lot PC8) « Mes scènes » : les photos (deux semaines) où ma figurine a parlé — les miennes, celles où je me suis assis,
 * celles où l'on me met en scène — avec la dernière phrase et « À toi de répondre » quand c'est mon tour. */
export async function mesScenes(supabase: Supabase, moi: Habitant): Promise<SceneVue[]> {
  const toutes = await filDesPhotos(supabase, moi, { jours: SCENES_JOURS, max: 60 });
  return toutes
    .filter((p) => p.moi || p.miseDemandee || p.commentaires.some((c) => c.moi))
    .map((p): SceneVue => {
      const invites = p.commentaires.filter((c) => !c.reponseA && !c.mise);
      const dernierDe = (c: CommentaireVue) => p.commentaires.filter((r) => r.reponseA === c.id).at(-1);
      // (à moi : sur ma photo, un invité attend ma réponse ; chez un proche, il m'a répondu en dernier ; ou on me met en scène)
      const mesFils = p.commentaires.filter((c) => (c.moi && !c.reponseA && !c.mise) || (c.reponseA && invites.some((i) => i.moi && i.id === c.reponseA)));
      const finDuMien = [...mesFils].sort((a, b) => a.cree.localeCompare(b.cree)).at(-1);
      const aMoi = p.moi ? invites.some((c) => !c.moi && !dernierDe(c)) : Boolean(p.miseDemandee) || Boolean(finDuMien && !finDuMien.moi);
      const derniere = [...p.commentaires].filter((c) => !c.mise).sort((a, b) => a.cree.localeCompare(b.cree)).at(-1);
      const dernier = derniere ? `${derniere.moi ? "Toi" : derniere.prenom} : « ${derniere.texte} »` : `${p.moi ? "Toi" : p.prenom} : « ${p.texte} »`;
      return { p, aMoi, dernier };
    });
}

/** (lot PC2) La photo d'un proche que `moi` peut commenter (sa fiche), ou `null`. */
async function photoDUnProche(supabase: Supabase, moi: Habitant, idBrut: unknown): Promise<{ id: string; fiche: Fiche } | null> {
  const id = idPhotoValide(idBrut);
  if (!id) return null;
  const f = await lireJson<Fiche>(supabase, ficheJson(id));
  const h = s(f.h);
  if (!h || h === moi.id || !s(f.texte)) return null;
  // (seulement chez un proche réciproque, et seulement une photo encore dans le fil)
  if (!(await amisDe(supabase, moi.id).catch(() => [] as string[])).includes(h)) return null;
  // (🗂 lot PC8 : on revient sur ses scènes depuis « Mes scènes », jusqu'à deux semaines)
  if (Date.parse(s(f.cree)) < Date.now() - SCENES_JOURS * 86_400_000) return null;
  return { id, fiche: f as Fiche };
}

export function consigneCommentaire(prenom: string, auteur: string, sonTexte: string): string {
  const qui = prenom || "la personne";
  const lui = auteur || "son ami";
  return [
    `${lui} a publié cette photo pour ses proches. Son petit Mini-moi, assis sur le bord bas, dit : « ${sonTexte} »`,
    `Le Mini-moi de ${qui} vient s'asseoir à côté et lui répond. Tu écris ce qu'il dit, à la première personne, en tutoyant ${lui}.`,
    "Il rebondit sur ce que dit le Mini-moi de " + lui + " ET sur un détail qu'on voit vraiment sur la photo : il ne décrit pas la photo.",
    "Écris UNE phrase pour chacun de ces cinq tons :",
    ...TONS.map((t) => `- ${t} : ${NOMS_TONS[t].aide}`),
    `Chaque phrase : courte, ${PHRASE_MAX - 40} caractères au plus, en français parlé. Pas d'émoji, pas de hashtag, pas de guillemets.`,
    `N'accorde jamais un adjectif ou un participe au genre de ${qui} ni de ${lui} : tourne la phrase autrement.`,
    "Jamais méchant, jamais vulgaire, jamais blessant sur le corps, le poids, la peau, l'origine, l'âge ou un handicap.",
    "Si la photo touche à quelque chose de grave (santé, danger, détresse), les cinq phrases restent douces.",
    `Réponds seulement en JSON : {${TONS.map((t) => `"${t}": "…"`).join(", ")}}`,
  ].join("\n");
}

/** (lot PC2) Les cinq phrases du modèle pour venir s'asseoir à côté de la photo d'un proche. */
export async function proposerCommentaire(supabase: Supabase, moi: Habitant, idBrut: unknown): Promise<ResultatProposer> {
  const p = await photoDUnProche(supabase, moi, idBrut);
  if (!p) return { erreur: "interdit" };
  const extrait = p.fiche.extrait ? extraitValide(p.fiche.extrait) : null;
  if (extrait) return demanderAuModele(supabase, moi, extrait, consigneCommentaire(moi.prenom, s(p.fiche.prenom), s(p.fiche.texte)));
  const octets = await telecharger(supabase, fichePhoto(p.id));
  if (!octets) return { erreur: "photo" };
  return demanderAuModele(supabase, moi, { mimeType: "image/jpeg", data: octets.toString("base64") }, consigneCommentaire(moi.prenom, s(p.fiche.prenom), s(p.fiche.texte)));
}

/** (lot PC2) Venir s'asseoir à côté de la photo d'un proche, avec sa phrase, en public ou en privé. */
export async function commenter(supabase: Supabase, moi: Habitant, idBrut: unknown, texteBrut: unknown, tonBrut: unknown, iaBrut: unknown, priveBrut: unknown, voixBrute?: unknown, dureeBrute?: unknown, campBrut?: unknown, choixBrut?: unknown, quiBrut?: unknown, attBrut?: unknown): Promise<{ id?: string; error?: string; statut?: number }> {
  const texte = phraseRecue(texteBrut);
  if (!texte) return { error: "Écris ce que dit ton Mini-moi.", statut: 400 };
  if (motInterdit(texte)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const p = await photoDUnProche(supabase, moi, idBrut);
  if (!p) return { error: "Cette photo n'est plus là.", statut: 404 };
  const l = await lireJson<{ c?: Commentaire[] }>(supabase, ficheCommentaires(p.id));
  const liste = Array.isArray(l.c) ? l.c : [];
  if (liste.length >= COMMENTAIRES_MAX) return { error: "Il n'y a plus de place sous cette photo.", statut: 409 };
  const id = nouvelId().slice(0, 10);
  const voix = voixBrute ? await voixDeposee(supabase, moi, voixBrute, dureeBrute) : null;
  // (⚖️ lot PC4 : deux choix, il s'assoit d'un côté)
  const camp = p.fiche.sans?.genre === "deux-choix" ? (campBrut === 1 || campBrut === 2 ? campBrut : null) : null;
  if (p.fiche.sans?.genre === "deux-choix" && !camp) return { error: "Choisis ton camp.", statut: 400 };
  // (🤔 lot DV2 : « Vous feriez quoi ? » : seulement ceux à qui elle est posée, une fois, tant qu'elle est ouverte)
  const choix = campValide(choixBrut);
  if (choix) {
    if (!p.fiche.question?.pour?.includes(moi.id)) return { error: "Cette question ne t'est pas posée.", statut: 403 };
    if (!questionOuverte(p.fiche)) return { error: PHRASES_VERDICT.ferme, statut: 409 };
    if (liste.some((x) => x?.h === moi.id && campValide(x.choix))) return { error: "Tu as déjà tranché.", statut: 409 };
  }
  liste.push({ id, h: moi.id, prenom: s(moi.prenom).slice(0, 40), texte, ton: tonValide(tonBrut), ia: iaBrut === true, prive: choix ? false : priveBrut === true, cree: new Date().toISOString(), ...(voix ? { voix } : {}), ...(camp ? { camp } : {}), ...(choix ? { choix } : {}), ...parleRecu(quiBrut, attBrut) });
  if (!(await ecrireJson(supabase, ficheCommentaires(p.id), { c: liste }))) return { error: "Ton Mini-moi ne s'est pas assis. Réessaie.", statut: 502 };
  // (l'auteur est prévenu ; le même `tag` remplace la notification d'avant sur son téléphone)
  if (choix) await prevenirUnHabitant(supabase, p.fiche.h, { titre: PHRASES_VERDICT.notifReponse(s(moi.prenom) || "Un proche"), corps: `« ${texte} »`, url: `/collection#figurines`, tag: `reponses-${p.id}` }).catch(() => 0);
  // (📸 B12 : l'auteur le voit dans Activité, et son téléphone sonne — sauf pour « Vous feriez quoi ? », déjà prévenu)
  await prevenirSurUnePhoto(supabase, p.fiche.h, { auteur: moi.id, prenom: s(moi.prenom) || "Un proche", photo: p.id, titre: s(p.fiche.texte), texte, vocal: Boolean(voix), sorte: "n", sansTelephone: Boolean(choix), ...coteDe(quiBrut) }).catch(() => undefined);
  // (🔔 F5 : ceux qui suivent la conversation, seulement pour un message public)
  if (!liste.at(-1)?.prive) await prevenirLesSuiveurs(supabase, { photo: p.id, titre: s(p.fiche.texte), auteurPhoto: s(p.fiche.h), moi, texte, vocal: Boolean(voix) }).catch(() => undefined);
  return { id };
}

/** (lot PC3) L'auteur de la photo répond à un commentaire (ping-pong) ; privé si le commentaire l'était. */
export async function repondre(supabase: Supabase, moi: Habitant, idBrut: unknown, aBrut: unknown, texteBrut: unknown, tonBrut: unknown, iaBrut: unknown, voixBrute?: unknown, dureeBrute?: unknown, quiBrut?: unknown, attBrut?: unknown): Promise<{ id?: string; error?: string; statut?: number }> {
  const texte = phraseRecue(texteBrut);
  if (!texte) return { error: "Écris ce que dit ton Mini-moi.", statut: 400 };
  if (motInterdit(texte)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const id = idPhotoValide(idBrut);
  const a = idCommentaireValide(aBrut);
  if (!id || !a) return { error: "Ce commentaire n'est plus là.", statut: 404 };
  const f = await lireJson<Fiche>(supabase, ficheJson(id));
  if (s(f.h) !== moi.id) return { error: "Seule la personne qui a publié la photo peut répondre ici.", statut: 403 };
  const l = await lireJson<{ c?: Commentaire[] }>(supabase, ficheCommentaires(id));
  const liste = Array.isArray(l.c) ? l.c : [];
  const cible = liste.find((x) => x.id === a && !x.reponseA);
  if (!cible || cible.h === moi.id) return { error: "Ce commentaire n'est plus là.", statut: 404 };
  if (liste.length >= COMMENTAIRES_MAX) return { error: "Il n'y a plus de place sous cette photo.", statut: 409 };
  const nouveau = nouvelId().slice(0, 10);
  const voix = voixBrute ? await voixDeposee(supabase, moi, voixBrute, dureeBrute) : null;
  liste.push({ id: nouveau, h: moi.id, prenom: s(moi.prenom).slice(0, 40), texte, ton: tonValide(tonBrut), ia: iaBrut === true, prive: cible.prive === true, cree: new Date().toISOString(), reponseA: cible.id, pour: cible.h, ...(voix ? { voix } : {}), ...parleRecu(quiBrut, attBrut) });
  if (!(await ecrireJson(supabase, ficheCommentaires(id), { c: liste }))) return { error: "Ton Mini-moi n'a pas répondu. Réessaie.", statut: 502 };
  // (📸 B12 : celui à qui l'auteur répond le voit dans Activité, et son téléphone sonne)
  await prevenirSurUnePhoto(supabase, cible.h, { auteur: moi.id, prenom: s(moi.prenom) || "Ton proche", photo: id, titre: s(f.texte), texte, vocal: Boolean(voix), sorte: "r", ...coteDe(quiBrut) }).catch(() => undefined);
  if (cible.prive !== true) await prevenirLesSuiveurs(supabase, { photo: id, titre: s(f.texte), auteurPhoto: moi.id, moi, pour: cible.h, texte, vocal: Boolean(voix) }).catch(() => undefined);
  return { id: nouveau };
}

// ─── 🔔 (lot F5, 19 décembre 2026) « ME PRÉVENIR » : SUIVRE LA CONVERSATION SOUS LA PHOTO D'UN PROCHE ───
const ficheSuiveurs = (id: string) => `photos-commentees/${id}-suiveurs.json`;
const mesSuivies = (h: string) => `${h}/photo-commentee/suivies.json`;
const SUIVEURS_MAX = 50;
async function mesPhotosSuivies(supabase: Supabase, h: string): Promise<string[]> {
  const f = await lireJson<{ p?: unknown[] }>(supabase, mesSuivies(h)).catch(() => ({}) as { p?: unknown[] });
  return (Array.isArray(f.p) ? f.p : []).map(s).filter((x) => Boolean(idPhotoValide(x)));
}
async function suiveursDe(supabase: Supabase, id: string): Promise<string[]> {
  const f = await lireJson<{ h?: unknown[] }>(supabase, ficheSuiveurs(id)).catch(() => ({}) as { h?: unknown[] });
  return (Array.isArray(f.h) ? f.h : []).map(s).filter(Boolean);
}
/** Suivre (ou ne plus suivre) la conversation sous la photo d'un proche. */
export async function suivrePhoto(supabase: Supabase, moi: Habitant, idBrut: unknown, oui: unknown): Promise<{ suivie?: boolean; error?: string; statut?: number }> {
  const p = await photoDUnProche(supabase, moi, idBrut);
  if (!p) return { error: "Cette photo n'est plus là.", statut: 404 };
  const avant = await suiveursDe(supabase, p.id);
  const apres = oui === true ? [...new Set([...avant, moi.id])].slice(-SUIVEURS_MAX) : avant.filter((h) => h !== moi.id);
  if (!(await ecrireJson(supabase, ficheSuiveurs(p.id), { h: apres }))) return { error: "Ça n'est pas passé. Réessaie.", statut: 502 };
  const miennes = await mesPhotosSuivies(supabase, moi.id);
  await ecrireJson(supabase, mesSuivies(moi.id), { p: oui === true ? [...new Set([...miennes, p.id])].slice(-200) : miennes.filter((x) => x !== p.id) });
  return { suivie: oui === true };
}
/** Un message public sous la photo : ceux qui la suivent sont prévenus (pas celui qui écrit, ni l'auteur ni le destinataire, déjà prévenus). */
async function prevenirLesSuiveurs(supabase: Supabase, o: { photo: string; titre: string; auteurPhoto: string; moi: Habitant; pour?: string; texte: string; vocal: boolean }): Promise<void> {
  const l = (await suiveursDe(supabase, o.photo)).filter((h) => h !== o.moi.id && h !== o.auteurPhoto && h !== o.pour);
  if (!l.length) return;
  // (toujours proche de l'auteur : sinon il ne voit plus la photo, il n'est plus prévenu)
  const amis = new Set(await amisDe(supabase, o.auteurPhoto).catch(() => [] as string[]));
  await Promise.all(l.filter((h) => amis.has(h)).map((h) => prevenirSurUnePhoto(supabase, h, { auteur: o.moi.id, prenom: s(o.moi.prenom) || "Un proche", photo: o.photo, titre: o.titre, texte: o.texte, vocal: o.vocal, sorte: "n", suivi: true }).catch(() => undefined)));
}

// ─── 👯 (lot PC7) L'AMI MIS EN SCÈNE ───
/** Son réglage « Qui peut me mettre en scène ? » (par défaut : avec mon accord à chaque fois). */
export async function maRegleScene(supabase: Supabase, h: string): Promise<RegleScene> {
  return regleSceneValide((await lireJson<{ scene?: string }>(supabase, reglages(h))).scene);
}
export async function changerRegleScene(supabase: Supabase, moi: Habitant, regleBrute: unknown): Promise<{ scene?: RegleScene; error?: string; statut?: number }> {
  const scene = regleSceneValide(regleBrute);
  const l = await lireJson<Record<string, unknown>>(supabase, reglages(moi.id));
  if (!(await ecrireJson(supabase, reglages(moi.id), { ...l, scene }))) return { error: "Ton choix n'est pas passé. Réessaie.", statut: 502 };
  return { scene };
}
/** (un âge inconnu compte comme 15-17 ans : le plus prudent) */
const adulte = async (supabase: Supabase, h: string) => (await sesDixHuitAns(supabase, h).catch(() => null)) === true;
/** Ce que `ami` permet vraiment à `auteur` : son réglage, corrigé par les âges (15-17 ans entre eux seulement, avec accord). */
async function reglePour(supabase: Supabase, auteur: string, ami: string): Promise<{ regle: RegleScene; jeunes: boolean }> {
  const [r, a, b] = await Promise.all([maRegleScene(supabase, ami), adulte(supabase, auteur), adulte(supabase, ami)]);
  return { regle: regleEntre(r, a, b), jeunes: !b };
}

/** (lot PC7) L'ami répond à sa mise en scène : accepter, refuser, ou le dire à sa façon (sa vraie phrase prend la place). */
export async function repondreMiseEnScene(supabase: Supabase, moi: Habitant, idBrut: unknown, reponseBrute: unknown, texteBrut: unknown): Promise<{ ok?: true; error?: string; statut?: number }> {
  const id = idPhotoValide(idBrut);
  const f = id ? await lireJson<Fiche>(supabase, ficheJson(id)) : ({} as Fiche);
  const ami = f.ami;
  if (!id || !ami || s(ami.h) !== moi.id || ami.statut === "refuse" || ami.statut === "vrai") return { error: "Cette mise en scène n'est plus là.", statut: 404 };
  const reponse = s(reponseBrute);
  if (reponse === "accepter" && ami.statut !== "demande") return { ok: true };
  if (reponse !== "accepter" && reponse !== "refuser" && reponse !== "vrai") return { error: "Choisis ta réponse.", statut: 400 };
  const propre = reponse === "vrai" ? phraseRecue(texteBrut) : "";
  if (reponse === "vrai" && !propre) return { error: "Écris ce que tu dis.", statut: 400 };
  if (propre && motInterdit(propre)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const statut: AmiFiche["statut"] = reponse === "accepter" ? "jeu" : reponse === "refuser" ? "refuse" : "vrai";
  if (!(await ecrireJson(supabase, ficheJson(id), { ...f, ami: { ...ami, statut, ...(propre ? { propre } : {}) } }))) return { error: "Ta réponse n'est pas partie. Réessaie.", statut: 502 };
  const prenom = s(moi.prenom) || "Ton proche";
  await prevenirUnHabitant(supabase, s(f.h), {
    titre: statut === "refuse" ? `👯 ${prenom} préfère ne pas jouer dans ta scène` : statut === "jeu" ? `👯 ${prenom} a dit oui` : `👯 ${prenom} a répondu pour de vrai`,
    corps: statut === "refuse" ? "Ta photo reste, sans son Mini-moi." : statut === "jeu" ? "Ta mise en scène est dans le fil de vos proches." : `« ${propre} »`,
    url: `/collection#figurines`,
    tag: `mise-${id}`,
  }).catch(() => 0);
  return { ok: true };
}

/** (lot PC12) Ses proches réciproques, pour lui garder une place (leur clé de profil, jamais leur identifiant). */
export async function mesProches(supabase: Supabase, moi: Habitant): Promise<ProcheVu[]> {
  const cache = cacheQui();
  const l = await Promise.all(
    (await amisDe(supabase, moi.id).catch(() => [] as string[])).map(async (h) => {
      const [q, r, assis] = await Promise.all([quiEst(supabase, h, cache), reglePour(supabase, moi.id, h).catch(() => ({ regle: "personne" as const })), rushVu(supabase, h, RUSH_ASSIS).catch(() => null)]);
      return q?.cle ? { cle: q.cle, prenom: q.prenom, figurine: q.image ?? "", scene: r.regle, assis: assis ?? null } : null;
    }),
  );
  return l.filter((q): q is NonNullable<typeof q> => Boolean(q));
}

/** (lot PC12) L'auteur garde la place à côté de lui à un proche précis (24 h) ; `prevenir` : une notification lui part. */
export async function garderPlace(supabase: Supabase, moi: Habitant, idBrut: unknown, cleBrute: unknown, prevenir: boolean): Promise<{ prenom?: string; error?: string; statut?: number }> {
  const id = idPhotoValide(idBrut);
  const cle = s(cleBrute);
  if (!id || !cle) return { error: "Choisis un proche.", statut: 400 };
  const f = await lireJson<Fiche>(supabase, ficheJson(id));
  if (s(f.h) !== moi.id) return { error: "Seule la personne qui a publié la photo peut garder une place.", statut: 403 };
  const cache = cacheQui();
  const amis = await amisDe(supabase, moi.id).catch(() => [] as string[]);
  const qui = await Promise.all(amis.map(async (h) => ({ h, q: await quiEst(supabase, h, cache) })));
  const ami = qui.find((x) => x.q?.cle === cle);
  if (!ami) return { error: "Ce proche n'est plus dans ta liste.", statut: 404 };
  const jusqua = new Date(Date.now() + PLACE_HEURES * 3_600_000).toISOString();
  if (!(await ecrireJson(supabase, fichePlace(id), { pour: ami.h, jusqua } satisfies Place))) return { error: "La place n'a pas été gardée. Réessaie.", statut: 502 };
  if (prevenir)
    await prevenirUnHabitant(supabase, ami.h, {
      titre: `🪑 ${s(moi.prenom) || "Un proche"} te garde une place`,
      corps: `Sur sa photo, son Mini-moi dit : « ${s(f.texte)} » À toi de répondre.`,
      url: `/collection?place=${id}`,
      tag: `place-${id}`,
    });
  return { prenom: ami.q?.prenom || "ton ami" };
}

/** Sa propre figurine : ses rushes (assis, sinon debout), son image, ses attitudes tournées, son ange et son démon. */
export async function moiAssis(supabase: Supabase, moi: Habitant): Promise<Acteur & { attitudes: { cle: string; rush: Rush }[]; angeDemon: PhotoVue["angeDemon"] }> {
  const [assis, q, attitudes, ad] = await Promise.all([
    rushVu(supabase, moi.id, RUSH_ASSIS).catch(() => null),
    quiEst(supabase, moi.id, cacheQui()),
    Promise.all(ATTITUDES.map(async (a) => ({ cle: a.cle as string, rush: await rushVu(supabase, moi.id, a.cle).catch(() => null) }))),
    monAngeEtMonDemon(supabase, moi.id).catch(() => null),
  ]);
  const faites = attitudes.filter((a): a is { cle: string; rush: Rush } => Boolean(a.rush));
  return {
    assis: assis ?? null,
    debout: assis ? null : (faites.find((a) => a.cle === RUSH_DEBOUT)?.rush ?? null),
    figurine: q?.image ?? "",
    attitudes: faites,
    angeDemon: ad ? { ange: ad.ange.calme, demon: ad.demon.calme } : null,
  };
}

/**
 * 🎬 (lot AM3, `docs/univers/inviter-ajouter-partager.md`) Le dernier vrai post de celui qui invite, montré à son invité
 * sans compte dans la bande-annonce : une photo à lui (pas une phrase sans photo, pas un moment de vidéo, pas un ami mis
 * en scène), sa phrase seule (jamais les commentaires des autres), de moins de `FIL_JOURS` jours. Jamais pour un 15-17 ans
 * (`sesDixHuitAns` doit dire oui) : rien de lui ne sort de ClikMe sans son accord.
 */
// (19 décembre 2026, le propriétaire : le post d'un 15-17 ans s'ouvre aussi dans le portail, comme il peut déjà partager
// ses propres posts ; seulement le sien, avec sa phrase, jamais un ami mis en scène)
export async function dernierPostPourInvite(supabase: Supabase, h: string): Promise<{ photo: string; texte: string } | null> {
  const depuis = Date.now() - FIL_JOURS * 86_400_000;
  const l = await lireJson<{ p?: { id: string; cree: string }[] }>(supabase, sesPhotos(h));
  const ids = (Array.isArray(l.p) ? l.p : []).filter((x) => idPhotoValide(x?.id) && Date.parse(x.cree) >= depuis).sort((a, b) => b.cree.localeCompare(a.cree)).slice(0, 6);
  for (const x of ids) {
    const f = await lireJson<Fiche>(supabase, ficheJson(x.id));
    if (s(f.h) !== h || !s(f.texte) || f.sans || f.extrait || f.ami) continue;
    const photo = await signer(supabase, fichePhoto(x.id), 86_400).catch(() => "");
    if (photo) return { photo, texte: s(f.texte) };
  }
  return null;
}

/**
 * 📤 (lot AM6) Une de MES photos, à partager hors de ClikMe : jamais une photo sans photo, ni un moment d'une vidéo du
 * jour, ni un post où un ami est mis en scène (ses mots ne sortent pas de ClikMe). Null : pas la mienne, ou pas partageable.
 */
export async function maPhotoAPartager(supabase: Supabase, moi: Habitant, idBrut: unknown): Promise<{ id: string; texte: string } | null> {
  const id = s(idBrut);
  if (!idPhotoValide(id)) return null;
  const f = await lireJson<Fiche>(supabase, ficheJson(id));
  if (s(f.h) !== moi.id || !s(f.texte) || f.sans || f.extrait || f.ami) return null;
  return { id, texte: s(f.texte) };
}

/**
 * 💬 (lot F5) La conversation d'un de mes posts, telle qu'elle peut sortir de ClikMe : les messages publics seulement, les
 * plus récents (`CONVERSATION_PARTAGE_MAX`) ; les miens avec mon texte ; ceux d'un adulte qui a dit oui, avec son prénom ;
 * ceux d'un adulte qui n'a pas dit oui, une silhouette sans texte ; jamais ceux d'un 15-17 ans (ni d'un âge inconnu).
 */
export async function conversationDuPost(supabase: Supabase, idPhoto: string, auteur: string): Promise<MessagePartage[]> {
  if (!idPhotoValide(idPhoto)) return [];
  const f = await lireJson<{ c?: Commentaire[] }>(supabase, ficheCommentaires(idPhoto));
  const publics = (Array.isArray(f.c) ? f.c : []).filter((c) => c && !c.prive && s(c.texte)).sort((a, b) => s(a.cree).localeCompare(s(b.cree)));
  const gens = [...new Set(publics.map((c) => s(c.h)).filter((h) => h && h !== auteur))];
  const etat = new Map(await Promise.all(gens.map(async (h) => [h, { adulte: (await sesDixHuitAns(supabase, h).catch(() => null)) === true, oui: (await monReglagePartage(supabase, h)) === true }] as const)));
  const l: MessagePartage[] = [];
  for (const c of publics) {
    const h = s(c.h);
    if (h === auteur) l.push({ auteur: true, prenom: null, texte: s(c.texte).slice(0, PHRASE_MAX) });
    else {
      const e = etat.get(h);
      if (!e?.adulte) continue;
      l.push(e.oui ? { auteur: false, prenom: s(c.prenom).slice(0, 40) || null, texte: s(c.texte).slice(0, PHRASE_MAX) } : { auteur: false, prenom: null, texte: null });
    }
  }
  return l.slice(-CONVERSATION_PARTAGE_MAX);
}

/** 📤 (lot AM6) Les octets de la photo d'un post (la page sans compte la sert depuis notre adresse). */
export const octetsDeLaPhoto = (supabase: Supabase, id: string): Promise<Buffer | null> => (idPhotoValide(id) ? telecharger(supabase, fichePhoto(id)) : Promise.resolve(null));

// ─── 💬 (lot DV2b) « VOUS FERIEZ QUOI ? » DEPUIS WHATSAPP, SANS COMPTE (`double-verdict.ts`, maquette écran 15) ───
/**
 * L'auteur demande le lien (une fois : redemandé, c'est le même) : `question-wa/<w>.json` { photo } ; les réponses sans
 * compte vivent dans `question-wa/<w>-reponses.json` { v: [{ c, j, p, le }] } : un camp, le jeton du téléphone (cookie
 * `clikme_vote`, comme le vote de l'ange et du démon), un prénom. Un seul toucher par téléphone, jamais de changement de
 * camp, rien après la fermeture (24 h, ou dès que l'auteur a tranché), 60 réponses au plus. Seulement les 18 ans et plus :
 * rien d'un 15-17 ans ne sort de ClikMe.
 */
type ReponseWa = { c: Camp; j: string; p: string; le: string };
type ReponsesWa = { v?: ReponseWa[] };
const lienWaJson = (w: string) => `question-wa/${w}.json`;
const reponsesWaJson = (w: string) => `question-wa/${w}-reponses.json`;
const nouvelIdWa = () => "w" + Array.from(randomBytes(11), (o) => "0123456789abcdefghijklmnopqrstuvwxyz"[o % 36]).join("");

export async function lienQuestionWa(supabase: Supabase, moi: Habitant, idBrut: unknown): Promise<{ id?: string; error?: string; statut?: number }> {
  const id = idPhotoValide(idBrut);
  if (!id) return { error: "Photo inconnue.", statut: 400 };
  const f = await lireJson<Fiche>(supabase, ficheJson(id));
  if (s(f.h) !== moi.id || !f.question) return { error: "Seule la personne qui a posé la question peut la partager.", statut: 403 };
  if (!questionOuverte(f)) return { error: PHRASES_VERDICT.ferme, statut: 409 };
  if (!(await adulte(supabase, moi.id))) return { error: "Chez les 15-17 ans, la question reste entre proches.", statut: 403 };
  if (f.question.wa && ID_QUESTION_WA.test(f.question.wa)) return { id: f.question.wa };
  const w = nouvelIdWa();
  if (!(await ecrireJson(supabase, lienWaJson(w), { photo: id }))) return { error: "Le lien n'est pas prêt. Réessaie.", statut: 502 };
  if (!(await ecrireJson(supabase, ficheJson(id), { ...f, question: { ...f.question, wa: w } }))) return { error: "Le lien n'est pas prêt. Réessaie.", statut: 502 };
  return { id: w };
}

async function ficheWa(supabase: Supabase, w: unknown): Promise<{ w: string; id: string; f: Fiche } | null> {
  if (typeof w !== "string" || !ID_QUESTION_WA.test(w)) return null;
  const id = idPhotoValide((await lireJson<{ photo?: string }>(supabase, lienWaJson(w))).photo);
  if (!id) return null;
  const f = await lireJson<Fiche>(supabase, ficheJson(id));
  // (la photo retirée, le lien changé, ou l'auteur passé sous 18 ans : plus rien)
  if (!s(f.h) || !f.question || f.question.wa !== w || !(await adulte(supabase, s(f.h)))) return null;
  return { w, id, f: f as Fiche };
}

const vueWa = (x: { w: string; id: string; f: Fiche }, photo: string, reponses: ReponseWa[], jeton: string | null): QuestionWaVue => {
  const angeDemon = x.f.qui === "ange-demon";
  return {
    id: x.w,
    prenom: s(x.f.prenom),
    question: s(x.f.question?.texte),
    photo,
    ange: angeDemon ? s(x.f.texte) : "",
    demon: angeDemon ? s(x.f.texte2) : "",
    ouverte: questionOuverte(x.f),
    verdict: campValide(x.f.verdict),
    monCamp: (jeton && reponses.find((r) => r.j === jeton)?.c) || null,
  };
};

/** Ce que voit celui qui ouvre le lien, sans compte ; `jeton` : celui de son téléphone, s'il en a un. */
export async function questionWaVue(supabase: Supabase, w: unknown, jeton: string | null): Promise<QuestionWaVue | null> {
  const x = await ficheWa(supabase, w);
  if (!x) return null;
  const [photo, l] = await Promise.all([signer(supabase, fichePhoto(x.id), 6 * 3600).catch(() => ""), lireJson<ReponsesWa>(supabase, reponsesWaJson(x.w))]);
  return vueWa(x, photo, Array.isArray(l.v) ? l.v : [], jeton);
}

/** Les octets de la photo (l'aperçu WhatsApp). */
export async function photoDeQuestionWa(supabase: Supabase, w: unknown): Promise<Buffer | null> {
  const x = await ficheWa(supabase, w);
  return x ? telecharger(supabase, fichePhoto(x.id)) : null;
}

/** Répondre d'un toucher : un seul camp par téléphone, jamais changé, rien après la fermeture. L'auteur est prévenu. */
export async function repondreWa(supabase: Supabase, w: unknown, jeton: string, campBrut: unknown, prenomBrut: unknown): Promise<{ vue?: QuestionWaVue; error?: string; statut?: number }> {
  const c = campValide(campBrut);
  if (!c) return { error: "Choisis ton camp.", statut: 400 };
  const x = await ficheWa(supabase, w);
  if (!x) return { error: PHRASES_WA.introuvable, statut: 404 };
  const p = s(prenomBrut).replace(/\s+/g, " ").slice(0, PRENOM_WA_MAX);
  if (p && motInterdit(p)) return { error: "Choisis un autre prénom.", statut: 400 };
  const l = await lireJson<ReponsesWa>(supabase, reponsesWaJson(x.w));
  const reponses = Array.isArray(l.v) ? l.v : [];
  const photo = await signer(supabase, fichePhoto(x.id), 6 * 3600).catch(() => "");
  if (reponses.some((r) => r.j === jeton)) return { vue: vueWa(x, photo, reponses, jeton) };
  if (!questionOuverte(x.f)) return { error: PHRASES_WA.ferme, statut: 409 };
  if (reponses.length >= REPONSES_WA_MAX) return { error: PHRASES_WA.ferme, statut: 409 };
  reponses.push({ c, j: jeton, p, le: new Date().toISOString() });
  if (!(await ecrireJson(supabase, reponsesWaJson(x.w), { v: reponses }))) return { error: "Ta réponse n'est pas partie. Réessaie.", statut: 502 };
  // (l'auteur : la même notification que pour ses proches, remplacée à chaque réponse)
  await prevenirUnHabitant(supabase, s(x.f.h), { titre: PHRASES_VERDICT.notifReponse(p || "Quelqu’un"), corps: `« ${s(x.f.question?.texte)} »`, url: `/collection#figurines`, tag: `question-${x.id}` }).catch(() => 0);
  return { vue: vueWa(x, photo, reponses, jeton) };
}
