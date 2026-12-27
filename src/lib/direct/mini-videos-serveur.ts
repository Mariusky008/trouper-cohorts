/**
 * 📺 LES VIDÉOS DU JOUR DANS « MESSAGES », CÔTÉ SERVEUR (`docs/univers/album.md` § 30). La forme : `mini-videos.ts`.
 *
 * La sélection de la nuit (`selection-serveur.ts`) sert telle quelle : aucune recherche YouTube en plus. Toujours celle des moins de
 * 18 ans : un ami sans compte peut l'être. Ses trois passions sont dans `mini/<id>/passions.json` (« Tout effacer » les emporte).
 */
import { createHash } from "node:crypto";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import type { createAdminClient } from "@/lib/supabase/admin";
import { mesNouvelles } from "./mini-youtubeurs-serveur";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { estRoleMini, type Carnet } from "./mini-clikme";
import { dossier } from "./mini-clikme-serveur";
import { PASSIONS_MINI, passionMini, passionsRecues, reactionVideo, type Moment, type PassionMini, type VideoMini, type VideosPubliques } from "./mini-videos";
import { details, lireSelection, videoRefusee, youtubeBranche } from "./selection-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
const PAR_PASSION = 9;
const cheminPassions = (id: string) => `${dossier(id)}/passions.json`;

/** Celles d'un jour (les vidéos en hauteur n'ont pas leur place dans ce lecteur). */
const deCeJour = async (supabase: Supabase, jour: string, p: PassionMini): Promise<VideoMini[]> => ((await lireSelection(supabase, jour, p, true))?.videos ?? []).filter((v) => !v.hauteur).map(({ id, titre, chaine, duree }) => ({ id, titre, chaine, duree }));
/** Celles d'aujourd'hui ; la nuit n'est pas encore passée, ou elle a échoué : celles d'hier. */
async function duJour(supabase: Supabase, jour: string, p: PassionMini): Promise<VideoMini[]> {
  const l = await deCeJour(supabase, jour, p);
  return l.length ? l : deCeJour(supabase, jourAvant(jour, 1), p);
}

export async function videosPubliques(supabase: Supabase, c: Carnet): Promise<VideosPubliques> {
  const jour = jourParis();
  const [garde, eux, ...listes] = await Promise.all([lireJson<{ passions: unknown }>(supabase, cheminPassions(c.id)), mesNouvelles(supabase, c.id, jour), ...PASSIONS_MINI.map((p) => duJour(supabase, jour, p.cle))]);
  return { jour, passions: passionsRecues(garde.passions) ?? [], ...eux, videos: Object.fromEntries(PASSIONS_MINI.flatMap((p, k) => (listes[k].length ? [[p.cle, listes[k].slice(0, PAR_PASSION)]] : []))) };
}
export async function choisirPassions(supabase: Supabase, c: Carnet, v: unknown): Promise<{ videos: VideosPubliques } | Refus> {
  const passions = passionsRecues(v);
  if (!passions) return { erreur: "Choisis-en trois.", statut: 400 };
  if (!(await ecrireJson(supabase, cheminPassions(c.id), { passions, le: new Date().toISOString() }))) throw new Error("passions refusées par le stockage");
  return { videos: await videosPubliques(supabase, c) };
}

/** « Là ! » : le titre et la chaîne viennent de la sélection, jamais du téléphone ; une autre vidéo ne part pas. */
export async function momentRecu(supabase: Supabase, c: Carnet, v: unknown): Promise<{ moment: Moment } | Refus> {
  const x = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const p = passionMini(x.passion)?.cle;
  const jour = jourParis();
  const connues = p ? (await Promise.all([deCeJour(supabase, jour, p), deCeJour(supabase, jourAvant(jour, 1), p)])).flat() : [];
  if (x.passion === "youtubeur") connues.push(...(await mesNouvelles(supabase, c.id, jour, true)).nouvelles);
  const video = connues.find((y) => y.id === x.video);
  if (!video) return { erreur: "Cette vidéo n’est plus là. Prends-en une d’aujourd’hui.", statut: 410 };
  const role = estRoleMini(x.role) ? x.role : c.role;
  if (!c.roles[role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  const la = Math.floor(Number(x.la));
  return { moment: { video: video.id, titre: video.titre, chaine: video.chaine, la: Number.isFinite(la) ? Math.min(Math.max(0, la), Math.max(0, video.duree - 1)) : 0, role, reaction: reactionVideo(x.reaction).cle } };
}

const REFUS_PAR_PERSONNE = 12;
const REFUS_PAR_JOUR = 30;
const cheminRefus = (jour: string) => `decouvrir/refus/${jour}.json`;
/**
 * 🚫 Le lecteur de quelqu'un n'a pas pu lire cette vidéo. Elle quitte la sélection de tout le monde si YouTube le confirme, ou si
 * une deuxième personne le dit : un téléphone mal réglé ne vide pas les vidéos des autres. On ne garde pas qui l'a dit.
 */
export async function signalerVideo(supabase: Supabase, c: Carnet, v: unknown): Promise<void> {
  const jour = jourParis();
  const jours = [jour, jourAvant(jour, 1)];
  const connues = (await Promise.all(jours.flatMap((j) => PASSIONS_MINI.map((p) => deCeJour(supabase, j, p.cle))))).flat();
  const id = connues.find((x) => x.id === v)?.id;
  if (!id) return;
  const { refus = {}, retirees = 0 } = await lireJson<{ refus: Record<string, string[]>; retirees: number }>(supabase, cheminRefus(jour));
  const qui = createHash("sha256").update(`${jour} ${c.id}`).digest("hex").slice(0, 16);
  const deja = refus[id] ?? [];
  if (retirees >= REFUS_PAR_JOUR || deja.includes(qui) || Object.values(refus).filter((l) => l.includes(qui)).length >= REFUS_PAR_PERSONNE) return;
  const confirme = deja.length > 0 || (youtubeBranche() && (await details([id]).then((l) => !l.length, () => false)));
  await ecrireJson(supabase, cheminRefus(jour), { refus: { ...refus, [id]: [...deja, qui] }, retirees: retirees + (confirme ? 1 : 0) });
  if (confirme) await Promise.all(jours.map((j) => videoRefusee(supabase, j, id)));
}
