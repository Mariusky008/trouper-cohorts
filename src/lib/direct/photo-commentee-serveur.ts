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
import { deposer, ecrireJson, lireJson, signer, telecharger } from "./ma-figurine-serveur";
import { motInterdit } from "./mots-interdits";
import { photoRecue } from "./ange-demon-photo-serveur";
import { amisDe, cacheQui, quiEst } from "./scene-du-jour-serveur";
import { rushVu } from "./rushes-serveur";
import { FIL_JOURS, NOMS_TONS, PHRASE_MAX, PROPOSITIONS_PAR_JOUR, PUBLICATIONS_PAR_JOUR, RUSH_ASSIS, TONS, idPhotoValide, tonValide, type PhotoVue, type Ton } from "./photo-commentee";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

const brouillonPhoto = (h: string) => `${h}/photo-commentee/brouillon.jpg`;
const compteurIa = (h: string) => `${h}/photo-commentee/propositions-jour.json`;
const compteurPublications = (h: string) => `${h}/photo-commentee/publications-jour.json`;
const sesPhotos = (h: string) => `${h}/photo-commentee/photos.json`;
const ficheJson = (id: string) => `photos-commentees/${id}.json`;
const fichePhoto = (id: string) => `photos-commentees/${id}.jpg`;

type Fiche = { h: string; prenom: string; texte: string; ton: Ton | null; ia: boolean; cree: string };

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
    `Tu écris ce que dit la petite figurine de ${qui}, assise sur le bord bas de la photo que ${qui} publie pour ses proches.`,
    `La figurine parle AU NOM de ${qui}, à la première personne, à ses amis qui verront la photo.`,
    "Elle réagit à un détail qu'on voit vraiment sur la photo (un objet, une couleur, un mot écrit, une expression, la lumière) : elle ne décrit pas la photo.",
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

export type ResultatProposer = { propositions: Record<Ton, string> } | { erreur: "plus-aujourdhui" | "pas-branchee" | "rate" | "photo"; detail?: string };

/** La photo choisie : gardée en brouillon, puis (si `ia`) les cinq phrases du modèle. */
export async function proposer(supabase: Supabase, moi: Habitant, photoBrute: unknown, ia: boolean): Promise<ResultatProposer> {
  const photo = photoRecue(photoBrute);
  if (!photo) return { erreur: "photo" };
  if (!(await deposer(supabase, brouillonPhoto(moi.id), Buffer.from(photo.data, "base64"), "image/jpeg"))) return { erreur: "rate", detail: "brouillon" };
  if (!ia) return { propositions: Object.fromEntries(TONS.map((t) => [t, ""])) as Record<Ton, string> };
  if (!cles().length) return { erreur: "pas-branchee" };
  if (!(await compter(supabase, compteurIa(moi.id), PROPOSITIONS_PAR_JOUR))) return { erreur: "plus-aujourdhui" };
  const base = s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
  const corps = JSON.stringify({
    contents: [{ role: "user", parts: [{ inlineData: photo }, { text: consignePhotoCommentee(moi.prenom) }] }],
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

const nouvelId = () => {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...randomBytes(12)].map((x) => a[x % a.length]).join("");
};

/** Publie la photo du brouillon avec la phrase de sa figurine. */
export async function publier(supabase: Supabase, moi: Habitant, texteBrut: unknown, tonBrut: unknown, iaBrut: unknown): Promise<{ id?: string; error?: string; statut?: number }> {
  const texte = phraseRecue(texteBrut);
  if (!texte) return { error: "Écris ce que dit ta figurine.", statut: 400 };
  if (motInterdit(texte)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const photo = await telecharger(supabase, brouillonPhoto(moi.id));
  if (!photo) return { error: "La photo n'est plus là. Choisis-la à nouveau.", statut: 400 };
  if (!(await compter(supabase, compteurPublications(moi.id), PUBLICATIONS_PAR_JOUR))) return { error: "Assez de photos pour aujourd'hui. Reviens demain.", statut: 429 };
  const id = nouvelId();
  const fiche: Fiche = { h: moi.id, prenom: s(moi.prenom).slice(0, 40), texte, ton: tonValide(tonBrut), ia: iaBrut === true, cree: new Date().toISOString() };
  if (!(await deposer(supabase, fichePhoto(id), photo, "image/jpeg"))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
  if (!(await ecrireJson(supabase, ficheJson(id), fiche))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
  const l = await lireJson<{ p?: { id: string; cree: string }[] }>(supabase, sesPhotos(moi.id));
  await ecrireJson(supabase, sesPhotos(moi.id), { p: [{ id, cree: fiche.cree }, ...(Array.isArray(l.p) ? l.p : [])].slice(0, 30) });
  return { id };
}

/** Ses photos et celles de ses proches, des deux derniers jours, les plus récentes d'abord. */
export async function filDesPhotos(supabase: Supabase, moi: Habitant): Promise<PhotoVue[]> {
  const depuis = Date.now() - FIL_JOURS * 86_400_000;
  const qui = [moi.id, ...(await amisDe(supabase, moi.id).catch(() => [] as string[]))];
  const cache = cacheQui();
  const listes = await Promise.all(
    qui.map(async (h) => {
      const l = await lireJson<{ p?: { id: string; cree: string }[] }>(supabase, sesPhotos(h));
      return (Array.isArray(l.p) ? l.p : []).filter((x) => idPhotoValide(x?.id) && Date.parse(x.cree) >= depuis).map((x) => ({ h, id: x.id, cree: x.cree }));
    }),
  );
  const recents = listes.flat().sort((a, b) => b.cree.localeCompare(a.cree)).slice(0, 30);
  const assis = new Map<string, Promise<PhotoVue["assis"]>>();
  const vues = await Promise.all(
    recents.map(async (r): Promise<PhotoVue | null> => {
      const f = await lireJson<Fiche>(supabase, ficheJson(r.id));
      if (s(f.h) !== r.h || !s(f.texte)) return null;
      if (!assis.has(r.h)) assis.set(r.h, rushVu(supabase, r.h, RUSH_ASSIS).catch(() => null));
      const [q, photo, rush] = await Promise.all([quiEst(supabase, r.h, cache), signer(supabase, fichePhoto(r.id), 86_400).catch(() => ""), assis.get(r.h)!]);
      if (!photo) return null;
      return { id: r.id, moi: r.h === moi.id, prenom: q?.prenom || s(f.prenom) || "Ton ami", figurine: q?.image ?? "", photo, texte: s(f.texte), ton: tonValide(f.ton), ia: f.ia === true, assis: rush ?? null, cree: r.cree };
    }),
  );
  return vues.filter((v): v is PhotoVue => Boolean(v));
}

/** Sa propre figurine : son rush assis (pour se voir au bord de sa photo avant de publier) et son image (s'il n'est pas tourné). */
export async function moiAssis(supabase: Supabase, moi: Habitant): Promise<{ assis: PhotoVue["assis"]; figurine: string }> {
  const [assis, q] = await Promise.all([rushVu(supabase, moi.id, RUSH_ASSIS).catch(() => null), quiEst(supabase, moi.id, cacheQui())]);
  return { assis: assis ?? null, figurine: q?.image ?? "" };
}
