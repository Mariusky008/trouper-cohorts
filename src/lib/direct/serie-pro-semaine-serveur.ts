/**
 * 🎬 CLIKME PRO — LE SERVEUR DE LA SEMAINE (lot P2). La forme et la consigne : `serie-pro-semaine.ts`.
 *
 * Rangé sous `serie-pro/<id du commerce>/semaines/<lundi>/` : `semaine.json`, `photo.jpg`, `voix/<épisode>-<réplique>.wav`
 * (chaque réplique dite une fois, rejouée sans payer), `ep<n>.mp4|webm` (l'épisode monté par le téléphone, déposé par une
 * adresse signée : il ne passe pas par Vercel).
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { baseGoogle, cleGoogle } from "./pieces-vivantes-serveur";
import { compter, ecrireSerie } from "./serie-pro-serveur";
import { peutJouer, presents, type Serie } from "./serie-pro";
import { COUTS_SEMAINE, consigneSemaine, jsonSouple, lireSemaine, lundiDe, texteDit, type Episode, type Semaine } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const dossier = (siteId: string, id: string) => `serie-pro/${siteId}/semaines/${id}`;
const modeleTexte = () => s(process.env.CLIKME_PRO_TEXTE_MODEL) || "gemini-3.8-flash";
const modeleVoix = () => s(process.env.CLIKME_PRO_VOIX_MODEL) || "gemini-3.8-flash-tts";
const ID_SEMAINE = /^\d{4}-\d{2}-\d{2}$/;

const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

export async function lireLaSemaine(supabase: Supabase, siteId: string, id = lundiDe()): Promise<Semaine | null> {
  if (!ID_SEMAINE.test(id)) return null;
  const o = json(await depotDans(supabase, dossier(siteId, id)).lire("semaine.json").catch(() => null));
  return o.id === id && Array.isArray(o.episodes) ? (o as unknown as Semaine) : null;
}
export async function ecrireLaSemaine(supabase: Supabase, siteId: string, sem: Semaine) {
  await depotDans(supabase, dossier(siteId, sem.id)).ecrire("semaine.json", Buffer.from(JSON.stringify(sem)), "application/json");
}

export type EpisodePublic = Omit<Episode, "repliques" | "video"> & { repliques: (Episode["repliques"][number] & { son?: string })[]; video?: string };
export type SemainePublique = Omit<Semaine, "episodes"> & { photoUrl?: string; episodes: EpisodePublic[] };

export async function semainePublique(supabase: Supabase, siteId: string, sem: Semaine): Promise<SemainePublique> {
  const d = dossier(siteId, sem.id);
  const photoUrl = sem.photo ? await signer(supabase, `${d}/photo.jpg`, 86_400).catch(() => "") : "";
  const episodes = await Promise.all(
    sem.episodes.map(async (e) => ({
      ...e,
      video: e.video ? await signer(supabase, `${d}/${e.video}`, 86_400).catch(() => "") : undefined,
      repliques: await Promise.all(e.repliques.map(async (r) => ({ ...r, ...(r.voix ? { son: await signer(supabase, `${d}/voix/${r.voix}`, 86_400).catch(() => "") } : {}) }))),
    })),
  );
  return { ...sem, ...(photoUrl ? { photoUrl } : {}), episodes };
}

/** 📸 La photo de la semaine (une nouvelle photo recommence la semaine, tant qu'aucun épisode n'est validé). */
export async function deposerPhoto(supabase: Supabase, siteId: string, photo: Buffer): Promise<{ semaine: Semaine } | { erreur: string }> {
  const id = lundiDe();
  const avant = await lireLaSemaine(supabase, siteId, id);
  if (avant?.episodes.some((e) => e.etat === "valide")) return { erreur: "Un épisode de cette semaine est déjà validé : la photo reste celle-ci." };
  const jpeg = await sharp(photo).rotate().resize(1080, 1440, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 86 }).toBuffer();
  await depotDans(supabase, dossier(siteId, id)).ecrire("photo.jpg", jpeg, "image/jpeg");
  const semaine: Semaine = { id, creee: new Date().toISOString(), photo: true, titre: "", episodes: [] };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine };
}

/** Ceux qui peuvent jouer cette semaine (fabriqués, et d'accord). */
export const troupeQuiJoue = (serie: Serie) => presents(serie).filter(peutJouer);

/**
 * ✍️ ÉCRIRE LA SEMAINE (les quatre épisodes), ou un seul (`seul`, « ↻ Refaire ») : la photo et la bible partent au moteur
 * de texte (≈ 0,004 $). Les épisodes validés ne sont jamais réécrits.
 */
export async function ecrireLHistoire(supabase: Supabase, siteId: string, serie: Serie, sem: Semaine, seul?: number): Promise<{ semaine: Semaine; serie: Serie } | { erreur: string; statut: number }> {
  if (!cleGoogle()) return { erreur: "Le moteur de texte n’est pas branché ici.", statut: 503 };
  const troupe = troupeQuiJoue(serie);
  if (troupe.length < 2) return { erreur: "Il faut au moins deux personnages prêts.", statut: 400 };
  if (seul && sem.episodes.find((e) => e.n === seul)?.etat === "valide") return { erreur: "Cet épisode est déjà validé.", statut: 400 };
  if (!seul && sem.episodes.some((e) => e.etat === "valide")) return { erreur: "Un épisode est déjà validé : refais seulement ceux qui ne le sont pas.", statut: 400 };
  const photo = await depotDans(supabase, dossier(siteId, sem.id)).lire("photo.jpg").catch(() => null);
  if (!photo) return { erreur: "Prends d’abord la photo de la semaine.", statut: 400 };
  const consigne = consigneSemaine({ commerce: serie.commerce, ton: serie.ton, troupe, avant: seul ? sem : null, seul });
  const suiteSerie = compter(serie, COUTS_SEMAINE.texte);
  await ecrireSerie(supabase, siteId, suiteSerie);
  const r = await fetch(`${baseGoogle()}/v1beta/models/${modeleTexte()}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ inlineData: { mimeType: "image/jpeg", data: photo.toString("base64") } }, { text: consigne }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 1.1 },
    }),
    signal: AbortSignal.timeout(90_000),
  }).catch(() => null);
  if (!r) return { erreur: "Le moteur de texte ne répond pas. Réessaie.", statut: 502 };
  if (!r.ok) {
    console.warn(`[serie-pro semaine] ${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
    return { erreur: "Le moteur de texte a refusé. Réessaie.", statut: 502 };
  }
  const j = (await r.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const texte = (j.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
  const lu = lireSemaine(jsonSouple(texte), troupe.map((p) => p.id), seul);
  if (!lu) {
    console.warn(`[serie-pro semaine] réponse illisible : ${texte.slice(0, 300)}`);
    return { erreur: "L’histoire n’est pas sortie comme il faut. Réessaie.", statut: 502 };
  }
  // (les voix d'un épisode réécrit sont à refaire)
  const d = depotDans(supabase, dossier(siteId, sem.id));
  const anciens = seul ? sem.episodes.filter((e) => e.n === seul) : sem.episodes;
  await Promise.all(anciens.flatMap((e) => e.repliques.filter((x) => x.voix).map((x) => d.effacer(`voix/${x.voix}`).catch(() => undefined))));
  const neufs = lu.episodes.map((e): Episode => ({ ...e, etat: "ecrit", refaits: (sem.episodes.find((x) => x.n === e.n)?.refaits ?? -1) + 1 }));
  const semaine: Semaine = seul ? { ...sem, episodes: sem.episodes.map((e) => neufs.find((x) => x.n === e.n) ?? e) } : { ...sem, titre: lu.titre, episodes: neufs };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine, serie: suiteSerie };
}

/** Un son PCM 16 bits (Gemini TTS : 24 kHz, mono) en WAV. */
function enWav(pcm: Buffer, taux = 24_000): Buffer {
  const t = Buffer.alloc(44);
  t.write("RIFF", 0);
  t.writeUInt32LE(36 + pcm.length, 4);
  t.write("WAVE", 8);
  t.write("fmt ", 12);
  t.writeUInt32LE(16, 16);
  t.writeUInt16LE(1, 20);
  t.writeUInt16LE(1, 22);
  t.writeUInt32LE(taux, 24);
  t.writeUInt32LE(taux * 2, 28);
  t.writeUInt16LE(2, 32);
  t.writeUInt16LE(16, 34);
  t.write("data", 36);
  t.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([t, pcm]);
}

/** 🔊 Les voix d'un épisode : chaque réplique dite par la voix fixe de son personnage (≈ 0,0015 $ chacune), gardée. */
export async function direLEpisode(supabase: Supabase, siteId: string, serie: Serie, sem: Semaine, n: number): Promise<{ semaine: Semaine; serie: Serie } | { erreur: string; statut: number }> {
  if (!cleGoogle()) return { erreur: "Le moteur de voix n’est pas branché ici.", statut: 503 };
  const e = sem.episodes.find((x) => x.n === n);
  if (!e) return { erreur: "Quel épisode ?", statut: 400 };
  const d = depotDans(supabase, dossier(siteId, sem.id));
  let suiteSerie = serie;
  const repliques = [...e.repliques];
  for (let i = 0; i < repliques.length; i++) {
    const r = repliques[i];
    if (r.voix) continue;
    const p = serie.personnages.find((x) => x.id === r.qui);
    const voix = p?.voix || "Puck";
    suiteSerie = compter(suiteSerie, COUTS_SEMAINE.voix);
    const rep = await fetch(`${baseGoogle()}/v1beta/models/${modeleVoix()}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: texteDit(r.texte, serie.ton) }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voix } } } },
      }),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null);
    const j = rep?.ok ? ((await rep.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[] }) : null;
    const son = (j?.candidates?.[0]?.content?.parts ?? []).find((x) => x.inlineData?.data)?.inlineData;
    if (!son?.data) {
      await ecrireSerie(supabase, siteId, suiteSerie);
      return { erreur: "Une voix n’est pas sortie. Réessaie.", statut: 502 };
    }
    const taux = Number(/rate=(\d+)/.exec(son.mimeType ?? "")?.[1]) || 24_000;
    const nom = `${n}-${i}-${Date.now().toString(36)}.wav`;
    await d.ecrire(`voix/${nom}`, enWav(Buffer.from(son.data, "base64"), taux), "audio/wav");
    repliques[i] = { ...r, voix: nom };
  }
  const semaine: Semaine = { ...sem, episodes: sem.episodes.map((x) => (x.n === n ? { ...x, repliques, etat: x.etat === "valide" ? "valide" : "voix" } : x)) };
  await ecrireLaSemaine(supabase, siteId, semaine);
  await ecrireSerie(supabase, siteId, suiteSerie);
  return { semaine, serie: suiteSerie };
}

/** 📤 Où le téléphone dépose l'épisode monté (une adresse signée, pour lui seul). */
export async function depotEpisode(supabase: Supabase, siteId: string, sem: Semaine, n: number, type: string): Promise<{ seau: string; chemin: string; jeton: string; fichier: string } | { erreur: string }> {
  if (!sem.episodes.some((e) => e.n === n)) return { erreur: "Quel épisode ?" };
  const ext = type.startsWith("video/mp4") ? "mp4" : "webm";
  const fichier = `ep${n}-${Date.now().toString(36)}.${ext}`;
  const chemin = `${dossier(siteId, sem.id)}/${fichier}`;
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).createSignedUploadUrl(chemin);
  if (error || !data?.token) return { erreur: "L’épisode n’a pas pu partir. Réessaie." };
  return { seau: SEAU_FIGURINES, chemin: data.path ?? chemin, jeton: data.token, fichier };
}

/** ✓ L'épisode monté est déposé : il est validé (l'ancien montage s'en va). */
export async function validerEpisode(supabase: Supabase, siteId: string, sem: Semaine, n: number, fichier: string): Promise<{ semaine: Semaine } | { erreur: string }> {
  const e = sem.episodes.find((x) => x.n === n);
  if (!e || !new RegExp(`^ep${n}-[a-z0-9]+\\.(mp4|webm)$`).test(fichier)) return { erreur: "Quel épisode ?" };
  const d = depotDans(supabase, dossier(siteId, sem.id));
  if (!(await d.lister().catch(() => [] as string[])).includes(fichier)) return { erreur: "L’épisode n’est pas arrivé. Réessaie." };
  if (e.video && e.video !== fichier) await d.effacer(e.video).catch(() => undefined);
  const semaine: Semaine = { ...sem, episodes: sem.episodes.map((x) => (x.n === n ? { ...x, etat: "valide", video: fichier } : x)) };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine };
}
