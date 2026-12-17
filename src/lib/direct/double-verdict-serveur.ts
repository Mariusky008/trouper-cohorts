/**
 * 😇😈 LE DOUBLE VERDICT, CÔTÉ SERVEUR (lot DV1 ; `double-verdict.ts`, `docs/univers/bons-plans.md` § 5).
 *
 * La photo (un JPEG réduit par le téléphone, sans EXIF) est gardée en brouillon comme pour « Publier une photo » (le même
 * fichier : « Publier » la reprend). Si un lieu est donné (« 📍 Où es-tu ? »), on cherche les scènes que ses proches y ont
 * posées (deux semaines) : ce sont les seules choses que le modèle « sait ». Puis le modèle de Google écrit la scène.
 *
 * Le modèle : `ANGE_DEMON_MODEL`, sinon `gemini-3.8-flash` en réflexion basse.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { jourParis } from "@/lib/jour-paris";
import { deposer, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { photoRecue } from "./ange-demon-photo-serveur";
import { monAngeEtMonDemon } from "./ange-demon-fabrique-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { filDesPhotos } from "./photo-commentee-serveur";
import { lieuRecu } from "./bons-plans";
import { SCENES_JOURS, type Rush } from "./photo-commentee";
import { VERDICTS_PAR_JOUR, consigneVerdict, lireScene, type AmiPasse, type Replique } from "./double-verdict";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const cles = () => [...new Set([process.env.GEMINI_API_KEY, process.env.GEMINI_VIDEO_API_KEY, process.env.GOOGLE_API_KEY].map(s).filter(Boolean))];
const modele = () => s(process.env.ANGE_DEMON_MODEL) || "gemini-3.8-flash";
// (le même brouillon que « Publier une photo » : `photo-commentee-serveur.ts`)
const brouillonPhoto = (h: string) => `${h}/photo-commentee/brouillon.jpg`;
const compteur = (h: string) => `${h}/photo-commentee/verdicts-jour.json`;

/** Le proche passé au même lieu, tel que le téléphone le montre à la fin de la scène. */
export type AmiVu = AmiPasse & { figurine: string; assis: Rush | null };
export type ResultatVerdict = { scene: Replique[]; ami: AmiVu | null } | { erreur: "plus-aujourdhui" | "pas-branchee" | "rate" | "photo" | "pas-faits"; detail?: string };

function lireJsonSouple(texte: string): unknown {
  const t = texte.replace(/```(?:json)?/g, "").trim();
  const debut = t.search(/[[{]/);
  if (debut < 0) return null;
  try {
    return JSON.parse(t.slice(debut, Math.max(t.lastIndexOf("}"), t.lastIndexOf("]")) + 1)) as unknown;
  } catch {
    return null;
  }
}

export async function doubleVerdict(supabase: Supabase, moi: Habitant, photoBrute: unknown, lieuBrut: unknown): Promise<ResultatVerdict> {
  if (!cles().length) return { erreur: "pas-branchee" };
  const photo = photoRecue(photoBrute);
  if (!photo) return { erreur: "photo" };
  if (!(await monAngeEtMonDemon(supabase, moi.id).catch(() => null))) return { erreur: "pas-faits" };
  const jour = jourParis();
  const c = await lireJson<{ jour?: string; n?: number }>(supabase, compteur(moi.id));
  const n = c.jour === jour ? Number(c.n) || 0 : 0;
  if (n >= VERDICTS_PAR_JOUR) return { erreur: "plus-aujourdhui" };
  if (!(await deposer(supabase, brouillonPhoto(moi.id), Buffer.from(photo.data, "base64"), "image/jpeg"))) return { erreur: "rate", detail: "brouillon" };
  await ecrireJson(supabase, compteur(moi.id), { jour, n: n + 1 });

  // (ses proches passés au même lieu : leurs vraies scènes, les plus récentes d'abord)
  const lieu = lieuRecu(lieuBrut);
  const [scenes, adulte] = await Promise.all([
    lieu ? filDesPhotos(supabase, moi, { jours: SCENES_JOURS, max: 60 }).catch(() => []) : Promise.resolve([]),
    sesDixHuitAns(supabase, moi.id).catch(() => null),
  ]);
  const passes = scenes.filter((p) => !p.moi && p.lieu?.id === lieu?.id && s(p.texte)).slice(0, 3);
  const amis: AmiPasse[] = passes.map((p) => ({ prenom: p.prenom, texte: s(p.texte), avis: p.avis ?? null }));
  const premier = passes[0];
  const ami: AmiVu | null = premier ? { ...amis[0], figurine: premier.figurine, assis: premier.assis } : null;

  const base = s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
  const corps = JSON.stringify({
    contents: [{ role: "user", parts: [{ inlineData: photo }, { text: consigneVerdict({ prenom: s(moi.prenom), lieu: lieu?.nom ?? "", amis, mineur: adulte !== true }) }] }],
    generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } },
  });
  const connus = [lieu?.nom ?? "", ...amis.map((a) => a.texte)].filter(Boolean);
  let detail = "";
  for (const cle of cles()) {
    try {
      const r = await fetch(`${base}/v1beta/models/${modele()}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": cle },
        body: corps,
        signal: AbortSignal.timeout(45_000),
      });
      if (!r.ok) {
        detail = `Google ${r.status}`;
        console.warn(`[double-verdict] ${modele()} ${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
        if ([400, 401, 403, 404, 429].includes(r.status)) continue;
        return { erreur: "rate", detail };
      }
      const j = (await r.json()) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const texte = (j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
      const scene = lireScene(lireJsonSouple(texte), connus);
      if (scene) return { scene, ami };
      detail = `scène refusée (${j.candidates?.[0]?.finishReason ?? "vide"})`;
      console.warn(`[double-verdict] refusée : ${texte.slice(0, 300)}`);
      return { erreur: "rate", detail };
    } catch (e) {
      detail = e instanceof Error && e.name === "TimeoutError" ? "trop long" : "réseau";
      console.warn("[double-verdict]", e instanceof Error ? e.message : e);
    }
  }
  return { erreur: "rate", detail };
}
