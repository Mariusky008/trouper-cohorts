/**
 * 📺 LES VIDÉOS DU JOUR DANS « MESSAGES » (`docs/univers/album.md` § 30, maquette https://claude.ai/artifact/QNs4Aw8yRjqncy4ZLMkpep) : ce que le
 * téléphone et le serveur partagent. Trois passions, trois vidéos YouTube par jour, « Là ! » à la seconde qui l'a marqué, et ce moment
 * part chez un ami. Le serveur : `mini-videos-serveur.ts` ; à l'écran : `src/app/m/videos.tsx`.
 */
import type { ChaineSuivie } from "./chaines";
import type { RoleMini } from "./mini-clikme";

/** Les neuf bulles (des thèmes de `decouvrir.ts`, choisis pour être tout publics) ; `dit` : ce que dit son Mini-moi quand il la touche. */
export const PASSIONS_MINI = [
  { cle: "foot", nom: "Sport", dit: "C’est qui, ton équipe ?" },
  { cle: "humour", nom: "Humour", dit: "J’espère que c’est drôle" },
  { cle: "cuisine", nom: "Cuisine", dit: "J’ai faim maintenant" },
  { cle: "musique", nom: "Musique", dit: "Mets le son, je juge" },
  { cle: "animaux", nom: "Animaux", dit: "Un chat ? J’ai déjà ri" },
  { cle: "jeux", nom: "Jeux", dit: "Manette en main !" },
  { cle: "series", nom: "Séries", dit: "Pop-corn prêt !" },
  { cle: "mode", nom: "Mode", dit: "Je juge les tenues" },
  { cle: "sciences", nom: "Sciences", dit: "Enfin un truc utile" },
] as const;
export type PassionMini = (typeof PASSIONS_MINI)[number]["cle"];
export const PASSIONS_A_CHOISIR = 3;
export const passionMini = (v: unknown) => PASSIONS_MINI.find((p) => p.cle === v);
/** Trois passions différentes, ou rien. */
export function passionsRecues(v: unknown): PassionMini[] | null {
  const l = [...new Set((Array.isArray(v) ? v : []).flatMap((x) => passionMini(x)?.cle ?? []))];
  return l.length === PASSIONS_A_CHOISIR ? l : null;
}

export type VideoMini = { id: string; titre: string; chaine: string; /** en secondes */ duree: number };
/** Ce qu'il voit aujourd'hui. Une passion sans vidéo n'y est pas. */
export type VideosPubliques = { jour: string; passions: PassionMini[]; videos: Partial<Record<PassionMini, VideoMini[]>>; /** ses youtubeurs préférés */ youtubeurs: ChaineSuivie[]; /** la nouvelle vidéo de chacun, s'il en a sorti une */ nouvelles: VideoMini[] };
/** D'où vient une vidéo : une de ses passions, ou un de ses youtubeurs. */
export type SourceVideo = PassionMini | "youtubeur";
/** Les trois du jour : ses youtubeurs d'abord, ses passions complètent (une par passion) ; `tour` : « En voir d'autres ». */
export type VideoDeLui = VideoMini & { passion: SourceVideo };
export function troisDuJour(d: VideosPubliques, tour: number): VideoDeLui[] {
  if (!d.nouvelles.length) return desPassions(d, tour);
  const eux = d.nouvelles.map((v) => ({ ...v, passion: "youtubeur" as const }));
  return tour ? desPassions(d, tour - 1) : [...eux, ...desPassions(d, 0)].slice(0, PASSIONS_A_CHOISIR);
}
function desPassions({ passions, videos }: VideosPubliques, tour: number): VideoDeLui[] {
  return passions.flatMap((passion) => {
    const l = videos[passion];
    return l?.length ? [{ ...l[tour % l.length], passion }] : [];
  });
}
/** Au bout de combien de tours il a tout vu. */
export const toursDuJour = ({ passions, videos, nouvelles }: VideosPubliques) => Math.max(1, ...passions.map((p) => videos[p]?.length ?? 0)) + (nouvelles.length ? 1 : 0);

/** 🚫 Ce que répond YouTube : 100, elle est partie ; 101 et 150, elle ne se lit que chez lui. Les autres codes ne parlent pas de la vidéo. */
export const estRefusDeYouTube = (code: number) => [100, 101, 150].includes(code);
/** Les mêmes, sans celles qui ne se lisent pas. */
export const sansCelles = (d: VideosPubliques, ids: string[]): VideosPubliques => ({ ...d, nouvelles: d.nouvelles.filter((v) => !ids.includes(v.id)), videos: Object.fromEntries(Object.entries(d.videos).map(([p, l]) => [p, l.filter((v) => !ids.includes(v.id))])) });
/** Celle qu'on propose à la place : de la même passion (ou de ses youtubeurs) d'abord. */
export function videoSuivante({ passions, videos, nouvelles }: VideosPubliques, v: VideoDeLui, passees: string[]): VideoDeLui | undefined {
  const de = (s: SourceVideo) => (s === "youtubeur" ? nouvelles : (videos[s] ?? []));
  return [v.passion, ...(["youtubeur", ...passions] as const).filter((p) => p !== v.passion)].flatMap((passion) => de(passion).map((x) => ({ ...x, passion }))).find((x) => x.id !== v.id && !passees.includes(x.id));
}

/** Comment son Mini-moi réagit, à la seconde. */
export const REACTIONS_VIDEO = [
  { cle: "rire", dit: "MDR !" },
  { cle: "quoi", dit: "Quoi ?!" },
  { cle: "honte", dit: "La honte…" },
  { cle: "adore", dit: "J’adore !" },
] as const;
export type ReactionVideo = (typeof REACTIONS_VIDEO)[number]["cle"];
export const reactionVideo = (v: unknown) => REACTIONS_VIDEO.find((r) => r.cle === v) ?? REACTIONS_VIDEO[0];

/** « Là ! » : cette vidéo, à cette seconde. */
export type Moment = { video: string; titre: string; chaine: string; /** la seconde */ la: number; role: RoleMini; reaction: ReactionVideo };
/** Ce qu'en voit un téléphone ; `clip` : sa réaction filmée, si elle l'est déjà. */
export type MomentPublic = Moment & { clip?: string };
/** Un moment choisi, pas encore parti ; `passion` : où le serveur retrouve la vidéo. */
export type MomentAEnvoyer = Moment & { passion: SourceVideo };
export const MOT_MOMENT_MAX = 120;
/** La vidéo part un peu avant : on voit ce qui amène le moment. */
export const AVANT_LE_MOMENT = 3;

export const minutesVideo = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
/** (`mq` : sans bandes noires ; 1 à 3 : trois images prises dans la vidéo, 0 : sa vignette) */
export const imageVideo = (id: string, n: 0 | 1 | 2 | 3 = 0) => `https://i.ytimg.com/vi/${id}/mq${n || "default"}.jpg`;
export const lienVideo = (id: string, la: number) => `https://youtu.be/${id}${la > 0 ? `?t=${Math.floor(la)}` : ""}`;
