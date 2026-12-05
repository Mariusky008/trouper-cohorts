/**
 * 👋 LA BIENVENUE EN DÉMO, LE SERVEUR (l'audit UX, lot 2 ; `bienvenue-demo.ts`, `docs/audit-ux.md`, section 15).
 *
 * Ce que la démo montre, lu à chaque fois (elle ne se joue qu'une fois par téléphone) :
 * - **les figurines** : celles de l'essai du visage (`essais-visage/`, `figurinesDeLaDemo`), la sienne d'abord ; leurs
 *   fichiers passent par la route publique de la démo (`/api/direct/bienvenue-demo/image/<id>/<nom>`) : le nouveau venu
 *   n'a pas encore de compte ;
 * - **la vidéo** : celle que l'administrateur a choisie (`bienvenue/demo.json` = { video, debut, gag }), sinon la première
 *   vidéo animaux du jour (puis humour), le moment drôle quelques secondes après l'entrée ;
 * - **le fil** : deux autres vidéos du jour, puis celle de la démo.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis, jourAvant } from "@/lib/jour-paris";
import sharp from "sharp";
import { depotDans, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { lireSelection } from "./selection-serveur";
import { THEMES_DECOUVRIR, type IdTheme } from "./decouvrir";
import { figurinesDeLaDemo } from "./visage-essai-serveur";
import { DEMO_BIENVENUE, HISTOIRE_DEMO, type CarteDemo, type DemoBienvenue, type FigurineDemo, type HistoireDemo, type VideoDemo } from "./bienvenue-demo";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;
const CHEMIN_REGLAGE = "bienvenue/demo.json";
/** (🎬 4 décembre 2026, v6) la photo du matin de l'héroïne : déposée par l'administrateur, avec son accord */
const DOSSIER = "bienvenue";
const MATIN = "matin.jpg";
export const ADRESSE_MATIN = "/api/direct/bienvenue-demo/matin";
/** « Élodie », « elodie » et « Elodie » se valent */
const memePrenom = (a: string, b: string) => a.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() === b.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const majuscule = (x: string) => (x ? x[0].toLocaleUpperCase("fr") + x.slice(1) : x);
type Reglage = { video?: string; titre?: string; debut?: number; gag?: number; le?: string; matinLe?: string };

/** L'adresse publique d'un fichier d'une figurine de la démo. */
export const adresseDemo = (id: string, nom: string) => `/api/direct/bienvenue-demo/image/${id}/${nom}`;

/**
 * Les vidéos du jour (celles d'hier si la nuit n'est pas passée), thème par thème : la sélection des 15-17 ans, la plus
 * prudente (on ne sait pas encore l'âge du nouveau venu).
 */
async function videosDuJour(supabase: Supabase): Promise<{ theme: IdTheme; id: string; titre: string }[]> {
  const jour = jourParis();
  const l = await Promise.all(
    THEMES_DECOUVRIR.filter((t) => !t.adultes).map(async (t) => {
      const sel = (await lireSelection(supabase, jour, t.id, true).catch(() => null)) ?? (await lireSelection(supabase, jourAvant(jour, 1), t.id, true).catch(() => null));
      return (sel?.videos ?? []).filter((v) => ID_VIDEO.test(s(v.id))).map((v) => ({ theme: t.id, id: s(v.id), titre: s(v.titre) }));
    }),
  );
  return l.flat();
}

/** 👋 La démo : les figurines, le fil, la vidéo. */
export async function demoBienvenue(supabase: Supabase): Promise<DemoBienvenue> {
  const [figs, reglage, videos, dossier] = await Promise.all([
    figurinesDeLaDemo(supabase).catch(() => []),
    lireJson<Reglage>(supabase, CHEMIN_REGLAGE).catch(() => ({}) as Reglage),
    videosDuJour(supabase).catch(() => [] as { theme: IdTheme; id: string; titre: string }[]),
    depotDans(supabase, DOSSIER)
      .lister()
      .catch(() => [] as string[]),
  ]);
  const figurines: FigurineDemo[] = figs.slice(0, DEMO_BIENVENUE.fauteuils).map((f) => ({
    id: f.id,
    // (la sienne : Pablito, comme le dit la démo — son prénom de l'essai ne sort pas)
    prenom: f.moi ? "Pablito" : majuscule(f.prenom),
    moi: f.moi,
    ratio: f.ratio,
    corps: adresseDemo(f.id, f.corps),
    tete: adresseDemo(f.id, f.tete),
    corpsEntier: adresseDemo(f.id, "corps.png"),
    boite: f.boite,
    pivot: f.pivot,
    expressions: Object.fromEntries(Object.entries(f.expressions).map(([e, nom]) => [e, adresseDemo(f.id, nom as string)])),
  }));
  // (la vidéo : celle de l'administrateur, sinon la première vidéo animaux du jour, puis humour)
  const choisie = ID_VIDEO.test(s(reglage.video)) ? s(reglage.video) : "";
  const duJour = videos.find((v) => v.theme === "animaux") ?? videos.find((v) => v.theme === "humour") ?? videos[0];
  const borne = (x: unknown, d: number) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(DEMO_BIENVENUE.secondesMax, Math.round(Number(x)))) : d);
  const video: VideoDemo | null = choisie
    ? { id: choisie, titre: s(reglage.titre) || videos.find((v) => v.id === choisie)?.titre || "", debut: borne(reglage.debut, 0), gag: borne(reglage.gag, DEMO_BIENVENUE.gagParDefaut) }
    : duJour
      ? { id: duJour.id, titre: duJour.titre, debut: 0, gag: DEMO_BIENVENUE.gagParDefaut }
      : null;
  // (le fil : trois autres vidéos du jour, de thèmes différents tant qu'il y en a, puis celle de la démo — 5 décembre 2026,
  // l'intro de 40 s : « au bout de 4 vidéos on s'arrête » ; la version longue n'en montre que les trois dernières)
  const autres: CarteDemo[] = [];
  for (const meme of [false, true])
    for (const v of videos) {
      if (autres.length >= 3) break;
      if (v.id === video?.id || autres.some((x) => x.id === v.id) || (!meme && autres.some((x) => x.theme === v.theme))) continue;
      autres.push({ id: v.id, titre: v.titre, theme: v.theme });
    }
  const themeVideo = (video && videos.find((v) => v.id === video.id)?.theme) || "animaux";
  const cartes: CarteDemo[] = video ? [...autres, { id: video.id, titre: video.titre, theme: themeVideo }] : autres;
  // (l'histoire : Elodie et Fabiano, par leur prénom de l'essai ; jamais la figurine du propriétaire, dont le prénom ne sort pas)
  const parPrenom = (x: string) => figs.find((f) => !f.moi && memePrenom(f.prenom, x))?.id ?? "";
  const histoire: HistoireDemo | null = parPrenom(HISTOIRE_DEMO.heroine) && parPrenom(HISTOIRE_DEMO.pote) ? { heroine: parPrenom(HISTOIRE_DEMO.heroine), pote: parPrenom(HISTOIRE_DEMO.pote) } : null;
  const matin = dossier.includes(MATIN) ? `${ADRESSE_MATIN}?v=${encodeURIComponent(s(reglage.matinLe) || "1")}` : null;
  return { figurines, cartes, video, histoire, matin };
}

/** 🌅 (l'administrateur) la photo du matin de l'héroïne : une adresse `data:` (JPEG, PNG, WebP), avec son accord ; vide, elle s'efface. */
export async function reglerMatinDemo(supabase: Supabase, p: Record<string, unknown>): Promise<{ ok?: true; error?: string }> {
  const d = depotDans(supabase, DOSSIER);
  const reglage = await lireJson<Reglage>(supabase, CHEMIN_REGLAGE).catch(() => ({}) as Reglage);
  if (!s(p.photo)) {
    await d.effacer(MATIN).catch(() => undefined);
    await ecrireJson(supabase, CHEMIN_REGLAGE, { ...reglage, matinLe: undefined });
    return { ok: true };
  }
  if (p.accord !== true) return { error: "Il faut son accord." };
  const m = /^data:image\/(?:jpeg|jpg|png|webp|heic|heif);base64,(.+)$/i.exec(s(p.photo));
  const brut = m ? Buffer.from(m[1], "base64") : null;
  if (!brut?.length || brut.length > 10 * 1024 * 1024) return { error: "Une photo (10 Mo au plus)." };
  const jpeg = await sharp(brut).rotate().resize({ width: 900, height: 1200, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 86 }).toBuffer().catch(() => null);
  if (!jpeg) return { error: "Cette photo ne se lit pas : essaie une autre (JPEG ou PNG)." };
  if (!(await d.ecrire(MATIN, jpeg, "image/jpeg"))) return { error: "Ça n’a pas marché. Réessaie." };
  await ecrireJson(supabase, CHEMIN_REGLAGE, { ...reglage, matinLe: new Date().toISOString() });
  return { ok: true };
}
/** 🌅 La photo du matin, telle que la démo la montre (WebP, 600 points de large au plus), sinon rien. */
export async function photoMatinDemo(supabase: Supabase): Promise<Buffer | null> {
  const brut = await depotDans(supabase, DOSSIER)
    .lire(MATIN)
    .catch(() => null);
  return brut ? sharp(brut).resize({ width: 600, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer().catch(() => null) : null;
}

/** ⚙️ (l'administrateur) la vidéo de la démo : un lien YouTube (ou son identifiant), où elle commence, le moment drôle. */
export async function reglerVideoDemo(supabase: Supabase, p: Record<string, unknown>): Promise<{ ok?: true; error?: string; reglage?: Reglage }> {
  const brut = s(p.video);
  if (!brut) {
    const avant = await lireJson<Reglage>(supabase, CHEMIN_REGLAGE).catch(() => ({}) as Reglage);
    await ecrireJson(supabase, CHEMIN_REGLAGE, { le: new Date().toISOString(), ...(avant.matinLe ? { matinLe: avant.matinLe } : {}) });
    return { ok: true, reglage: {} };
  }
  const id = /(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/.exec(brut)?.[1] ?? (ID_VIDEO.test(brut) ? brut : "");
  if (!id) return { error: "Ce lien YouTube n’est pas lisible." };
  const n = (x: unknown) => Math.max(0, Math.min(DEMO_BIENVENUE.secondesMax, Math.round(Number(x) || 0)));
  const avant = await lireJson<Reglage>(supabase, CHEMIN_REGLAGE).catch(() => ({}) as Reglage);
  const reglage: Reglage = { ...(avant.matinLe ? { matinLe: avant.matinLe } : {}), video: id, ...(s(p.titre) ? { titre: s(p.titre).slice(0, 120) } : {}), debut: n(p.debut), gag: n(p.gag) || DEMO_BIENVENUE.gagParDefaut, le: new Date().toISOString() };
  if (!(await ecrireJson(supabase, CHEMIN_REGLAGE, reglage))) return { error: "Ça n’a pas marché. Réessaie." };
  return { ok: true, reglage };
}
/** (l'administrateur) le réglage actuel. */
export const reglageVideoDemo = (supabase: Supabase) => lireJson<Reglage>(supabase, CHEMIN_REGLAGE).catch(() => ({}) as Reglage);
