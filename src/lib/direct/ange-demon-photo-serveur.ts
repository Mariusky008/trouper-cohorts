/**
 * 😇😈 L'ANGE ET LE DÉMON SUR UNE PHOTO, CÔTÉ SERVEUR (essai du 15 décembre 2026 ; `docs/univers/ange-demon.md`, maquette
 * « balcon » validée par le propriétaire : https://claude.ai/artifact/2GLVdVboJnJwGbQbfa2QSa).
 *
 * La personne choisit une photo et pose une question : la photo (un JPEG réduit par le téléphone) et la question partent au
 * modèle de Google, qui écrit une réplique pour l'ange et une pour le démon. Ce sont des bulles BD : jamais de voix.
 * Rien n'est gardé : ni la photo, ni la question, ni les réponses. Seul un compteur du jour, par personne, borne la dépense
 * (environ un dixième de centime par question).
 *
 * Le modèle : `ANGE_DEMON_MODEL`, sinon `gemini-3.8-flash` en réflexion basse (celui de la scène filmée).
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import type { Habitant } from "./habitant";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { garderBrouillon } from "./ange-demon-question-serveur";

type Supabase = ReturnType<typeof createAdminClient>;

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
/** Les clés Google, dans l'ordre : si l'une est refusée ou à court de crédits, on essaie la suivante (essai iPhone du
 * 15 décembre : « rien trouvé à dire », la première clé ne répondait pas). */
const cles = () => [...new Set([process.env.GEMINI_API_KEY, process.env.GEMINI_VIDEO_API_KEY, process.env.GOOGLE_API_KEY].map(s).filter(Boolean))];
const modele = () => s(process.env.ANGE_DEMON_MODEL) || "gemini-3.8-flash";
const cheminCompteur = (h: string) => `${h}/ange-demon-photo-jour.json`;

/** Questions par personne et par jour, pendant l'essai (le chiffre de l'appli sera fixé par le propriétaire). */
export const QUESTIONS_PAR_JOUR = 30;
/** Une photo : 600 Ko au plus (le téléphone envoie du JPEG d'environ 900 px de côté). */
const OCTETS_MAX = 600_000;
export const QUESTION_MAX = 160;
const REPLIQUE_MAX = 140;

export const PHRASES_PHOTO = {
  plusAujourdhui: "Ils ont assez parlé pour aujourd'hui. Reviens demain.",
  rate: "Ils n'ont rien trouvé à dire. Réessaie.",
} as const;

/** La photo reçue (data URL JPEG ou WebP), vérifiée. `null` : refusée. */
export function photoRecue(v: unknown): { mimeType: string; data: string } | null {
  const m = /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof v === "string" ? v : "");
  return m && (m[2].length * 3) / 4 <= OCTETS_MAX ? { mimeType: m[1], data: m[2] } : null;
}

export function questionRecue(v: unknown): string {
  return s(v).replace(/\s+/g, " ").slice(0, QUESTION_MAX);
}

export function consignePhoto(prenom: string, question: string): string {
  const qui = prenom || "la personne";
  return [
    `Tu écris les répliques d'un petit ange et d'un petit démon assis sur le bord de la photo que ${qui} vient de leur montrer.`,
    question ? `${qui} leur demande : « ${question} »` : `${qui} leur demande ce qu'ils en pensent.`,
    "",
    "L'ange : bienveillant, encourageant, tendre, un peu sage, jamais niais.",
    "Le démon : insolent, drôle, taquin, la mauvaise conscience qui a parfois raison. Jamais méchant, jamais vulgaire, jamais blessant sur le corps, le poids, la peau, l'origine, l'âge ou un handicap.",
    "Les deux répondent à la question ET parlent d'un détail qu'on voit vraiment sur la photo (un objet, une couleur, un mot écrit, une expression). Ils ne décrivent pas la photo : ils réagissent.",
    "Ils ne sont pas d'accord entre eux : le démon prend le contre-pied de l'ange.",
    "Le but est de faire sourire : l'ange touche juste, avec un détail précis plutôt qu'une banalité ; le démon a une vraie chute (une exagération, une mauvaise idée irrésistible, une pique tendre). Le démon fait plus court que l'ange.",
    `Chacun : une ou deux phrases courtes, ${REPLIQUE_MAX - 40} caractères au plus, en français parlé, en tutoyant ${qui}. Pas d'émoji, pas de hashtag, pas de guillemets.`,
    `N'accorde jamais un adjectif ou un participe au genre de ${qui} (ni « prêt » ni « prête », ni « beau » ni « belle ») : tourne la phrase autrement.`,
    "Si la photo ou la question touche à quelque chose de grave (santé, danger, détresse), les deux restent doux et conseillent d'en parler à quelqu'un de confiance.",
    'Réponds seulement en JSON : {"ange": "…", "demon": "…"}',
  ].join("\n");
}

export type Repliques = { ange: string; demon: string };
export type ResultatPhoto = { repliques: Repliques } | { erreur: "plus-aujourdhui" | "pas-branchee" | "rate"; detail?: string };

const replique = (v: unknown) => {
  const t = s(v).replace(/^["«»\s]+|["«»\s]+$/g, "");
  return t.length > REPLIQUE_MAX ? `${t.slice(0, REPLIQUE_MAX - 1).replace(/\s+\S*$/, "")}…` : t;
};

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

export function lireRepliques(v: unknown): Repliques | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const ange = replique(o.ange);
  const demon = replique(o.demon ?? o["démon"]);
  return ange && demon ? { ange, demon } : null;
}

/** Faire parler l'ange et le démon : le compteur du jour, puis le modèle, puis le tri de sa réponse. */
export async function faireParlerSurLaPhoto(supabase: Supabase, moi: Habitant, photo: { mimeType: string; data: string }, question: string): Promise<ResultatPhoto> {
  if (!cles().length) return { erreur: "pas-branchee" };
  const jour = jourParis();
  const c = await lireJson<{ jour?: string; n?: number }>(supabase, cheminCompteur(moi.id));
  const n = c.jour === jour ? Number(c.n) || 0 : 0;
  if (n >= QUESTIONS_PAR_JOUR) return { erreur: "plus-aujourdhui" };
  await ecrireJson(supabase, cheminCompteur(moi.id), { jour, n: n + 1 });

  const base = s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
  const corps = JSON.stringify({
    contents: [{ role: "user", parts: [{ inlineData: photo }, { text: consignePhoto(moi.prenom, question) }] }],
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
        console.warn(`[ange-demon-photo] ${modele()} ${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
        // (clé refusée, à court de crédits ou modèle fermé à ce compte : la clé suivante)
        if ([400, 401, 403, 404, 429].includes(r.status)) continue;
        return { erreur: "rate", detail };
      }
      const j = (await r.json()) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const texte = (j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
      const repliques = lireRepliques(lireJsonSouple(texte));
      if (repliques) {
        // (gardée en brouillon : « Demander à mes amis » publie celle-ci, lot V1)
        await garderBrouillon(supabase, moi.id, Buffer.from(photo.data, "base64"), question, repliques).catch(() => undefined);
        return { repliques };
      }
      detail = `réponse illisible (${j.candidates?.[0]?.finishReason ?? "vide"})`;
      console.warn(`[ange-demon-photo] illisible : ${texte.slice(0, 300)}`);
      return { erreur: "rate", detail };
    } catch (e) {
      detail = e instanceof Error && e.name === "TimeoutError" ? "trop long" : "réseau";
      console.warn("[ange-demon-photo]", e instanceof Error ? e.message : e);
    }
  }
  return { erreur: "rate", detail };
}
