/**
 * 🎬 CLIKME PRO — LE SERVEUR DE LA SEMAINE (lot P2). La forme et la consigne : `serie-pro-semaine.ts`.
 *
 * Rangé sous `serie-pro/<id du commerce>/semaines/<lundi>/` : `semaine.json`, `photo.jpg`, `voix/<épisode>-<réplique>.wav`
 * (chaque réplique dite une fois, rejouée sans payer), `ep<n>.mp4|webm` (l'épisode monté par le téléphone, déposé par une
 * adresse signée : il ne passe pas par Vercel).
 */
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { miniAllumee } from "./mini-clikme";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { baseGoogle, cleGoogle, commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import { MOT_PLAFOND, auPlafond, compter, ecrireSerie, lireSerie, mois } from "./serie-pro-serveur";
import { EPISODE_DES_INVITES, persosInvites, phrasesDesFigurants, voisinsARelire } from "./serie-pro-invites";
import { baseInvitee, invitesPubliques, type InvitePublic } from "./serie-pro-invites-serveur";
import { PACK_CREDITS, fichesDeLEpisode, peutJouer, presents, refairesGratuitsRestants, type Serie } from "./serie-pro";
import {
  COUTS_SEMAINE,
  COUT_SPECTACLE,
  JETON_EPISODE,
  PARTAGES,
  SPECTACLES_PAR_SEMAINE,
  consigneControleSpectacle,
  consigneImageSpectacle,
  consigneSemaine,
  lireControle,
  consigneVideoSpectacle,
  jsonSouple,
  lireSemaine,
  lundiDe,
  retenir,
  texteDit,
  type Episode,
  type Memoire,
  type OuPartage,
  type Semaine,
} from "./serie-pro-semaine";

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

// ─── 🧠 la mémoire (P3) : `serie-pro/<id>/memoire.json` ───
export async function lireMemoire(supabase: Supabase, siteId: string): Promise<Memoire> {
  const o = json(await depotDans(supabase, `serie-pro/${siteId}`).lire("memoire.json").catch(() => null));
  return { souvenirs: Array.isArray(o.souvenirs) ? (o.souvenirs as Memoire["souvenirs"]) : [], ...(Array.isArray(o.annonces) ? { annonces: o.annonces as NonNullable<Memoire["annonces"]> } : {}) };
}

export async function lireLaSemaine(supabase: Supabase, siteId: string, id = lundiDe()): Promise<Semaine | null> {
  if (!ID_SEMAINE.test(id)) return null;
  const o = json(await depotDans(supabase, dossier(siteId, id)).lire("semaine.json").catch(() => null));
  return o.id === id && Array.isArray(o.episodes) ? (o as unknown as Semaine) : null;
}
export async function ecrireLaSemaine(supabase: Supabase, siteId: string, sem: Semaine) {
  await depotDans(supabase, dossier(siteId, sem.id)).ecrire("semaine.json", Buffer.from(JSON.stringify(sem)), "application/json");
}

type RepliquePublique = Episode["repliques"][number] & { son?: string };
export type EpisodePublic = Omit<Episode, "repliques" | "precedemment" | "video"> & { repliques: RepliquePublique[]; precedemment?: RepliquePublique[]; video?: string; spectacleVideo?: string };
export type SemainePublique = Omit<Semaine, "episodes" | "invites"> & { photoUrl?: string; episodes: EpisodePublic[]; invites?: InvitePublic[]; figurants?: boolean };

export async function semainePublique(supabase: Supabase, siteId: string, sem: Semaine): Promise<SemainePublique> {
  const d = dossier(siteId, sem.id);
  const photoUrl = sem.photo ? await signer(supabase, `${d}/photo.jpg`, 86_400).catch(() => "") : "";
  const episodes = await Promise.all(
    sem.episodes.map(async (e) => ({
      ...e,
      video: e.video ? await signer(supabase, `${d}/${e.video}`, 86_400).catch(() => "") : undefined,
      repliques: await Promise.all(e.repliques.map(async (r) => ({ ...r, ...(r.voix ? { son: await signer(supabase, `${d}/voix/${r.voix}`, 86_400).catch(() => "") } : {}) }))),
      ...(e.precedemment ? { precedemment: await Promise.all(e.precedemment.map(async (r) => ({ ...r, ...(r.voix ? { son: await signer(supabase, `${d}/voix/${r.voix}`, 86_400).catch(() => "") } : {}) }))) } : {}),
      ...(e.spectacle?.etat === "pret" ? { spectacleVideo: await signer(supabase, `${d}/spectacle/video.mp4`, 86_400).catch(() => "") } : {}),
    })),
  );
  const { invites, ...reste } = sem;
  return { ...reste, ...(photoUrl ? { photoUrl } : {}), ...(miniAllumee() ? { figurants: true } : {}), episodes, ...(invites?.length ? { invites: await invitesPubliques(supabase, siteId, sem) } : {}) };
}
/** Le nom d'un personnage de la série, ou d'un invité de la semaine. */
export const nomDans = (serie: Serie, sem: Semaine) => (id: string) => serie.personnages.find((p) => p.id === id)?.nom ?? persosInvites(sem.invites).find((p) => p.id === id)?.nom ?? "?";
/** ⭐🏘️ Un voisin n'a pas encore relu ses répliques : ni tournage ni validation de l'épisode spectacle. */
export function attendRelecture(sem: Semaine): string {
  const e = sem.episodes.find((x) => x.n === EPISODE_DES_INVITES);
  const l = e ? voisinsARelire(sem.invites, e.repliques) : [];
  return l.length ? `${l.map((i) => i.nom).join(", ")} relit encore ses répliques. Il reçoit la demande dans sa série.` : "";
}

/** 📸 La photo de la semaine (une nouvelle photo recommence la semaine, tant qu'aucun épisode n'est validé). */
export async function deposerPhoto(supabase: Supabase, siteId: string, photo: Buffer): Promise<{ semaine: Semaine } | { erreur: string }> {
  const id = lundiDe();
  const avant = await lireLaSemaine(supabase, siteId, id);
  if (avant?.episodes.some((e) => e.etat === "valide")) return { erreur: "Un épisode de cette semaine est déjà validé : la photo reste celle-ci." };
  const jpeg = await sharp(photo).rotate().resize(1080, 1440, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 86 }).toBuffer();
  await depotDans(supabase, dossier(siteId, id)).ecrire("photo.jpg", jpeg, "image/jpeg");
  // (le compte des spectacles de la semaine reste : une autre photo ne rouvre pas le spectacle)
  const semaine: Semaine = { id, creee: new Date().toISOString(), photo: true, titre: "", episodes: [], ...(avant?.spectacles ? { spectacles: avant.spectacles } : {}), ...(avant?.invites ? { invites: avant.invites } : {}) };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine };
}

// ─── ★ l'épisode spectacle (P3) ─────────────────────────────────────────────────────────────────────────────────────────

const modeleImageSpectacle = () => s(process.env.CLIKME_PRO_SPECTACLE_IMAGE_MODEL) || "gemini-3-pro-image";

/** 🖼️ Une image à partir de plusieurs (la photo, puis les Mini-moi), en 9:16. */
export async function imageAvecReferences(refs: Buffer[], consigne: string, modele = modeleImageSpectacle()): Promise<Buffer | { erreur: string }> {
  const parts = [{ text: consigne }, ...(await Promise.all(refs.map(async (b) => ({ inlineData: { mimeType: "image/png", data: (await sharp(b).png().toBuffer()).toString("base64") } }))))];
  const r = await fetch(`${baseGoogle()}/v1beta/models/${modele}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16" } } }),
    signal: AbortSignal.timeout(200_000),
  }).catch(() => null);
  if (!r) return { erreur: "Le moteur d’image ne répond pas." };
  if (!r.ok) return { erreur: `Le moteur d’image refuse (${r.status}).` };
  const j = (await r.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
  const d = (j.candidates?.[0]?.content?.parts ?? []).find((p) => p.inlineData?.data)?.inlineData?.data;
  if (!d) return { erreur: "Le moteur d’image n’a pas rendu d’image." };
  return sharp(Buffer.from(d, "base64")).resize(720, 1280, { fit: "cover" }).png().toBuffer();
}

/**
 * ★ Tourner l'épisode spectacle (le 1) : la troupe de l'épisode entre dans la photo (une image), puis la scène s'anime
 * 8 s en 720p (≈ 0,70 $ en tout). Un par semaine.
 */
export async function tournerSpectacle(supabase: Supabase, siteId: string, serie: Serie, sem: Semaine): Promise<{ semaine: Semaine; serie: Serie } | { erreur: string; statut: number }> {
  if (!cleGoogle()) return { erreur: "Le moteur vidéo n’est pas branché ici.", statut: 503 };
  const e = sem.episodes.find((x) => x.n === 1);
  if (!e) return { erreur: "Écris d’abord ta semaine.", statut: 400 };
  if (e.spectacle?.etat === "commande") return { erreur: "Le spectacle est déjà en tournage.", statut: 400 };
  if (e.etat === "valide") return { erreur: "Cet épisode est validé : son spectacle ne se refait plus.", statut: 400 };
  const relecture = attendRelecture(sem);
  if (relecture) return { erreur: relecture, statut: 400 };
  // 🎟️ le spectacle de la semaine est compris ; le refaire prend un Refaire gratuit du mois, sinon un crédit acheté
  // (un tournage raté se retente sans rien prendre)
  const refaire = (sem.spectacles ?? 0) >= SPECTACLES_PAR_SEMAINE && e.spectacle?.etat !== "rate";
  const m = mois();
  const paye: "compris" | "gratuit" | "credit" = !refaire ? "compris" : refairesGratuitsRestants(serie, m) > 0 ? "gratuit" : (serie.credits ?? 0) > 0 ? "credit" : "compris";
  if (refaire && paye === "compris") return { erreur: `Tes Refaire gratuits du mois sont pris. Prends ${PACK_CREDITS} crédits pour refaire ton spectacle.`, statut: 402 };
  if (paye !== "credit" && auPlafond(serie, COUT_SPECTACLE.image + COUT_SPECTACLE.video)) return { erreur: MOT_PLAFOND, statut: 402 };
  const quoi = paye === "credit" ? "fabrique" : "usage";
  const d = depotDans(supabase, dossier(siteId, sem.id));
  const photo = await d.lire("photo.jpg").catch(() => null);
  if (!photo) return { erreur: "Prends d’abord la photo de la semaine.", statut: 400 };
  // (⭐🏘️ les invités d'abord : ils sont venus pour ça ; cinq personnages au plus dans la photo)
  const invitesIds = persosInvites(sem.invites).map((p) => p.id);
  const ids = Array.from(new Set(e.repliques.map((r) => r.qui)))
    .sort((a, b) => Number(invitesIds.includes(b)) - Number(invitesIds.includes(a)))
    .slice(0, invitesIds.length ? 5 : 4);
  const cast = (
    await Promise.all(
      ids.map(async (id) => {
        const p = serie.personnages.find((x) => x.id === id);
        if (p) {
          const base = await depotDans(supabase, `serie-pro/${siteId}/p/${p.id}`).lire("base.png").catch(() => null);
          return base ? { nom: p.nom, base } : null;
        }
        return baseInvitee(supabase, siteId, sem, id);
      }),
    )
  ).filter((x): x is { nom: string; base: Buffer } => Boolean(x));
  const bases = cast.map((c) => c.base);
  if (!bases.length) return { erreur: "Ta troupe n’est pas encore prête.", statut: 400 };
  // (tout compte dès que ça part ; un crédit acheté reste hors plafond)
  let suiteSerie = compter(serie, COUT_SPECTACLE.image, new Date(), quoi);
  if (paye === "gratuit") suiteSerie = { ...suiteSerie, refaits: { ...(suiteSerie.refaits ?? {}), [m]: (suiteSerie.refaits?.[m] ?? 0) + 1 } };
  if (paye === "credit") suiteSerie = { ...suiteSerie, credits: Math.max(0, (suiteSerie.credits ?? 0) - 1) };
  let semaine: Semaine = { ...sem, spectacles: (sem.spectacles ?? 0) + 1, episodes: sem.episodes.map((x) => (x.n === 1 ? { ...x, spectacle: { etat: "commande", le: new Date().toISOString() } } : x)) };
  await ecrireSerie(supabase, siteId, suiteSerie);
  await ecrireLaSemaine(supabase, siteId, semaine);
  const rater = async (erreur: string) => {
    semaine = { ...semaine, episodes: semaine.episodes.map((x) => (x.n === 1 ? { ...x, spectacle: { etat: "rate", erreur, le: new Date().toISOString() } } : x)) };
    await ecrireLaSemaine(supabase, siteId, semaine);
    return { semaine, serie: suiteSerie };
  };
  const depart = await imageAvecReferences([photo, ...bases], consigneImageSpectacle({ noms: cast.map((p) => p.nom), titre: e.titre }));
  if ("erreur" in depart) return rater(depart.erreur);
  const sd = depotDans(supabase, `${dossier(siteId, sem.id)}/spectacle`);
  await sd.ecrire("depart.png", depart, "image/png");
  suiteSerie = compter(suiteSerie, COUT_SPECTACLE.video, new Date(), quoi);
  await ecrireSerie(supabase, siteId, suiteSerie);
  const nom = nomDans(serie, sem);
  const c = await commanderUneVideoGoogle(consigneVideoSpectacle({ repliques: e.repliques.map((r) => ({ nom: nom(r.qui), texte: r.texte })) }), depart, { resolution: "720p", secondes: 8, boucle: false });
  if ("erreur" in c) return rater(c.erreur);
  await sd.ecrire("video.json", Buffer.from(JSON.stringify({ id: c.id, le: new Date().toISOString(), modele: c.modele })), "application/json");
  return { semaine, serie: suiteSerie };
}

/** ★ Où en est le tournage du spectacle (le téléphone redemande toutes les 15 s). */
export async function suivreSpectacle(supabase: Supabase, siteId: string, sem: Semaine): Promise<Semaine> {
  const e = sem.episodes.find((x) => x.n === 1);
  if (e?.spectacle?.etat !== "commande") return sem;
  const sd = depotDans(supabase, `${dossier(siteId, sem.id)}/spectacle`);
  const commande = json(await sd.lire("video.json").catch(() => null));
  if (!s(commande.id)) return sem;
  const suite = await suivreChezGoogle(sd, s(commande.id), s(commande.le));
  if ("progres" in suite) return sem;
  let spectacle: NonNullable<Episode["spectacle"]> = "erreur" in suite ? { etat: "rate" as const, erreur: suite.erreur, le: new Date().toISOString() } : { etat: "pret" as const, le: new Date().toISOString() };
  // 🛡️ le contrôle avant que le pro le voie : raté, il se retourne sans rien lui prendre
  if (spectacle.etat === "pret") {
    const noms = Array.from(new Set(e.repliques.map((r) => r.qui))).length;
    const c = await controlerSpectacle(sd, Array.from({ length: Math.min(5, noms) }, (_, i) => `figurine ${i + 1}`));
    if (!c.ok) spectacle = { etat: "rate", erreur: `${c.raison} Retourne-la : c’est gratuit.`, le: new Date().toISOString() };
  }
  const semaine = { ...sem, episodes: sem.episodes.map((x) => (x.n === 1 ? { ...x, spectacle } : x)) };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return semaine;
}

/** 🛡️ Regarder la vidéo du spectacle avant de la montrer (≈ 0,001 $). Le contrôle qui ne répond pas ne bloque rien. */
async function controlerSpectacle(sd: ReturnType<typeof depotDans>, noms: string[]): Promise<{ ok: boolean; raison: string }> {
  if (/^(0|non|off)$/i.test(s(process.env.CLIKME_PRO_CONTROLE_SPECTACLE))) return { ok: true, raison: "" };
  const video = await sd.lire("video.mp4").catch(() => null);
  if (!video || video.length > 18 * 1024 * 1024) return { ok: true, raison: "" };
  const r = await fetch(`${baseGoogle()}/v1beta/models/${modeleTexte()}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ inlineData: { mimeType: "video/mp4", data: video.toString("base64") } }, { text: consigneControleSpectacle({ noms }) }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0 },
    }),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  if (!r?.ok) return { ok: true, raison: "" };
  const j = (await r.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const texte = (j.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("");
  const c = lireControle(jsonSouple(texte));
  await sd.ecrire("controle.json", Buffer.from(JSON.stringify({ ...c, le: new Date().toISOString() })), "application/json").catch(() => undefined);
  return c;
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
  const memoire = await lireMemoire(supabase, siteId);
  const consigne = consigneSemaine({ commerce: serie.commerce, ton: serie.ton, troupe, avant: seul ? sem : null, seul, memoire, lancee: serie.lancee, invites: sem.invites });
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
  const cotes = troupe.filter((p) => p.role === "ange" || p.role === "demon").map((p) => p.id);
  const lu = lireSemaine(jsonSouple(texte), troupe.map((p) => p.id), seul, cotes, persosInvites(sem.invites).map((p) => p.id));
  if (!lu) {
    console.warn(`[serie-pro semaine] réponse illisible : ${texte.slice(0, 300)}`);
    return { erreur: "L’histoire n’est pas sortie comme il faut. Réessaie.", statut: 502 };
  }
  // (les voix d'un épisode réécrit sont à refaire)
  const d = depotDans(supabase, dossier(siteId, sem.id));
  const anciens = seul ? sem.episodes.filter((e) => e.n === seul) : sem.episodes;
  await Promise.all(anciens.flatMap((e) => [...e.repliques, ...(e.precedemment ?? [])].filter((x) => x.voix).map((x) => d.effacer(`voix/${x.voix}`).catch(() => undefined))));
  // (un spectacle déjà tourné reste à l'épisode 1 : il montre la photo, pas les répliques)
  const neufs = lu.episodes.map((e): Episode => {
    const avant = sem.episodes.find((x) => x.n === e.n);
    return { ...e, ...(e.n === EPISODE_DES_INVITES ? { repliques: phrasesDesFigurants(sem.invites, e.repliques) } : {}), etat: "ecrit", refaits: (avant?.refaits ?? -1) + 1, ...(avant?.spectacle ? { spectacle: avant.spectacle } : {}) };
  });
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

/** 🔊 Une réplique dite par une voix fixe (Gemini TTS, ≈ 0,0015 $), en WAV ; rien si la voix n'est pas sortie. */
export async function direUneReplique(texte: string, voix: string): Promise<Buffer | null> {
  const rep = await fetch(`${baseGoogle()}/v1beta/models/${modeleVoix()}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": cleGoogle() },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: texte }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voix } } } },
    }),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => null);
  const j = rep?.ok ? ((await rep.json().catch(() => ({}))) as { candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[] }) : null;
  const son = (j?.candidates?.[0]?.content?.parts ?? []).find((x) => x.inlineData?.data)?.inlineData;
  if (!son?.data) return null;
  const taux = Number(/rate=(\d+)/.exec(son.mimeType ?? "")?.[1]) || 24_000;
  return enWav(Buffer.from(son.data, "base64"), taux);
}

/** 🔊 Les voix d'un épisode : chaque réplique dite par la voix fixe de son personnage (≈ 0,0015 $ chacune), gardée. */
export async function direLEpisode(supabase: Supabase, siteId: string, serie: Serie, sem: Semaine, n: number): Promise<{ semaine: Semaine; serie: Serie } | { erreur: string; statut: number }> {
  if (!cleGoogle()) return { erreur: "Le moteur de voix n’est pas branché ici.", statut: 503 };
  const e = sem.episodes.find((x) => x.n === n);
  if (!e) return { erreur: "Quel épisode ?", statut: 400 };
  const d = depotDans(supabase, dossier(siteId, sem.id));
  let suiteSerie = serie;
  // (« Précédemment » d'abord, puis l'épisode : chaque réplique une fois)
  const prec = e.precedemment ?? [];
  const repliques = [...prec, ...e.repliques];
  for (let i = 0; i < repliques.length; i++) {
    const r = repliques[i];
    if (r.voix) continue;
    const p = serie.personnages.find((x) => x.id === r.qui) ?? persosInvites(sem.invites).find((x) => x.id === r.qui);
    suiteSerie = compter(suiteSerie, COUTS_SEMAINE.voix);
    const wav = await direUneReplique(texteDit(r.texte, serie.ton), p?.voix || "Puck");
    if (!wav) {
      await ecrireSerie(supabase, siteId, suiteSerie);
      return { erreur: "Une voix n’est pas sortie. Réessaie.", statut: 502 };
    }
    const nom = `${n}-${i}-${Date.now().toString(36)}.wav`;
    await d.ecrire(`voix/${nom}`, wav, "audio/wav");
    repliques[i] = { ...r, voix: nom };
  }
  const semaine: Semaine = {
    ...sem,
    episodes: sem.episodes.map((x) => (x.n === n ? { ...x, ...(prec.length ? { precedemment: repliques.slice(0, prec.length) } : {}), repliques: repliques.slice(prec.length), etat: x.etat === "valide" ? "valide" : "voix" } : x)),
  };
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
export async function validerEpisode(supabase: Supabase, siteId: string, serie: Serie, sem: Semaine, n: number, fichier: string): Promise<{ semaine: Semaine; serie: Serie } | { erreur: string }> {
  const e = sem.episodes.find((x) => x.n === n);
  if (!e || !new RegExp(`^ep${n}-[a-z0-9]+\\.(mp4|webm)$`).test(fichier)) return { erreur: "Quel épisode ?" };
  if (n === EPISODE_DES_INVITES && attendRelecture(sem)) return { erreur: attendRelecture(sem) };
  const d = depotDans(supabase, dossier(siteId, sem.id));
  if (!(await d.lister().catch(() => [] as string[])).includes(fichier)) return { erreur: "L’épisode n’est pas arrivé. Réessaie." };
  if (e.video && e.video !== fichier) await d.effacer(e.video).catch(() => undefined);
  const semaine: Semaine = { ...sem, episodes: sem.episodes.map((x) => (x.n === n ? { ...x, etat: "valide", video: fichier } : x)) };
  await ecrireLaSemaine(supabase, siteId, semaine);
  // 🧠 ce qui a été montré entre dans la mémoire (et rien d'autre)
  const nom = nomDans(serie, sem);
  const memoire = retenir(await lireMemoire(supabase, siteId), sem.id, { ...e, etat: "valide" }, nom);
  await depotDans(supabase, `serie-pro/${siteId}`).ecrire("memoire.json", Buffer.from(JSON.stringify(memoire)), "application/json");
  // 🪪 un nouveau personnage dont la fiche passe dans cet épisode : elle ne repassera plus ailleurs
  const parlentAvant = sem.episodes.filter((x) => x.n < n).flatMap((x) => x.repliques.map((r) => r.qui));
  const fiches = fichesDeLEpisode(serie, sem.id, n, e.repliques.map((r) => r.qui), parlentAvant);
  if (fiches.some((id) => !serie.personnages.find((p) => p.id === id)?.presente)) {
    const suiteSerie: Serie = { ...serie, personnages: serie.personnages.map((p) => (fiches.includes(p.id) ? { ...p, presente: `${sem.id}#${n}` } : p)) };
    await ecrireSerie(supabase, siteId, suiteSerie);
    return { semaine, serie: suiteSerie };
  }
  return { semaine, serie };
}

// ─── 📤 partager (P4) ────────────────────────────────────────────────────────────────────────────────────────────────────
/** `serie-pro/_episodes/<jeton>.json` : le lien public d'un épisode (→ son commerce, sa semaine, son numéro). */
const LIENS = "serie-pro/_episodes";

/** Un lien public (un épisode, ou une annonce) : un jeton → sa cible. */
export async function creerLienPublic(supabase: Supabase, cible: Record<string, unknown>): Promise<string> {
  const jeton = randomBytes(18).toString("base64url");
  await depotDans(supabase, LIENS).ecrire(`${jeton}.json`, Buffer.from(JSON.stringify({ ...cible, le: new Date().toISOString() })), "application/json");
  return jeton;
}

/** Le lien public d'un épisode validé (fait une fois, au premier partage). */
export async function lienEpisode(supabase: Supabase, siteId: string, sem: Semaine, n: number): Promise<{ semaine: Semaine; jeton: string } | { erreur: string }> {
  const e = sem.episodes.find((x) => x.n === n);
  if (!e || e.etat !== "valide" || !e.video) return { erreur: "Valide d’abord l’épisode." };
  if (e.lien) return { semaine: sem, jeton: e.lien };
  const jeton = await creerLienPublic(supabase, { site: siteId, semaine: sem.id, n });
  const semaine: Semaine = { ...sem, episodes: sem.episodes.map((x) => (x.n === n ? { ...x, lien: jeton } : x)) };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine, jeton };
}

/** Noter qu'il l'a partagé (ou enregistré) : la vignette passe à « ✓ Partagé ». */
export async function noterPartage(supabase: Supabase, siteId: string, sem: Semaine, n: number, ou: string): Promise<{ semaine: Semaine } | { erreur: string }> {
  const e = sem.episodes.find((x) => x.n === n);
  if (!e || e.etat !== "valide") return { erreur: "Valide d’abord l’épisode." };
  if (!PARTAGES.includes(ou as OuPartage)) return { erreur: "Partagé où ?" };
  const avant = e.partage?.ou ?? [];
  const partage = { le: e.partage?.le ?? new Date().toISOString(), ou: avant.includes(ou) ? avant : [...avant, ou] };
  const semaine: Semaine = { ...sem, episodes: sem.episodes.map((x) => (x.n === n ? { ...x, partage } : x)) };
  await ecrireLaSemaine(supabase, siteId, semaine);
  return { semaine };
}

/** Ce que montre la page publique d'un épisode (rien si le lien est faux, ou l'épisode remonté depuis). */
export async function episodePublic(
  supabase: Supabase,
  jeton: string,
): Promise<{ commerce: string; n: number; jour: string; titre: string; video: string; photo: string; demo?: { jeton: string; prenom: string } } | null> {
  if (!JETON_EPISODE.test(jeton)) return null;
  const o = json(await depotDans(supabase, LIENS).lire(`${jeton}.json`).catch(() => null));
  const siteId = s(o.site);
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return null;
  // 📣 (P5) une annonce
  if (/^[a-z0-9]{10}$/.test(s(o.annonce))) {
    const da = depotDans(supabase, `serie-pro/${siteId}/annonces/${s(o.annonce)}`);
    const [serie, a] = await Promise.all([lireSerie(supabase, siteId), da.lire("annonce.json").then((b) => json(b), () => ({}) as Record<string, unknown>)]);
    if (!serie || a.lien !== jeton || !s(a.video)) return null;
    const [video, photo] = await Promise.all([signer(supabase, `serie-pro/${siteId}/annonces/${s(o.annonce)}/${s(a.video)}`, 86_400).catch(() => ""), signer(supabase, `serie-pro/${siteId}/annonces/${s(o.annonce)}/photo.jpg`, 7 * 86_400).catch(() => "")]);
    const t = s(a.texte);
    return video ? { commerce: serie.commerce.nom, n: 0, jour: "", titre: t.length > 80 ? `${t.slice(0, 79)}…` : t || "L’annonce", video, photo } : null;
  }
  const id = s(o.semaine);
  const n = Number(o.n);
  if (!ID_SEMAINE.test(id) || !(n >= 1 && n <= 4)) return null;
  const [serie, sem] = await Promise.all([lireSerie(supabase, siteId), lireLaSemaine(supabase, siteId, id)]);
  const e = sem?.episodes.find((x) => x.n === n);
  if (!serie || !sem || !e || e.lien !== jeton || e.etat !== "valide" || !e.video) return null;
  const d = dossier(siteId, id);
  const [video, photo] = await Promise.all([signer(supabase, `${d}/${e.video}`, 86_400).catch(() => ""), sem.photo ? signer(supabase, `${d}/photo.jpg`, 7 * 86_400).catch(() => "") : Promise.resolve("")]);
  if (!video) return null;
  // 🎬 une démo tournée devant le pro, pas encore récupérée : « Je veux la suite » (son jeton de démo)
  let demo: { jeton: string; prenom: string } | undefined;
  if (serie.demo && !serie.demo.reclamee) {
    const { data } = await supabase.from("human_vitrine_sites").select("metadata").eq("id", siteId).maybeSingle();
    const jetonDemo = s(((data as { metadata?: Record<string, unknown> } | null)?.metadata ?? {}).serie_pro_demo);
    if (jetonDemo) demo = { jeton: jetonDemo, prenom: serie.personnages.find((p) => p.role === "patron")?.nom ?? "" };
  }
  return { commerce: serie.commerce.nom, n, jour: e.jour, titre: e.titre, video, photo, ...(demo ? { demo } : {}) };
}
