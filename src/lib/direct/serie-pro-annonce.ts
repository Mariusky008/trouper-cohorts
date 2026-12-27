/**
 * 📣 CLIKME PRO — LES ANNONCES (lot P5, `docs/univers/clikme-pro.md` § 11.4). Le pro veut dire quelque chose (nouveauté,
 * horaires, fermeture, événement) par ses Mini-moi : un à trois, au bord de la photo, dans la scène, ou dans la scène
 * animée. Ils disent SES mots (l'IA propose trois dialogues à partir de ses seuls mots, ou il écrit lui-même).
 *
 * Les annonces ne sont pas des épisodes : la mémoire garde seulement ce qui a été annoncé, pour ne pas le répéter.
 * Le serveur : `serie-pro-annonce-serveur.ts`.
 */
import { reglesDuMetier } from "./serie-pro-metiers";
import { MODELES, TONS, plafondVulgarite, type Personnage, type Ton } from "./serie-pro";
import { REPLIQUE_MAX, court, jaugesEnMots, type Replique, type Spectacle } from "./serie-pro-semaine";

/** Où ils le disent : au bord (immédiat, sans image), dans la scène (une image), dans la scène animée (une vidéo). */
export const OU_ANNONCE = [
  { cle: "bord", emoji: "🪑", nom: "Au bord de la photo", dit: "Assis, jambes dans le vide. Tout de suite." },
  { cle: "scene", emoji: "🖼️", nom: "Dans la scène", dit: "Posés dans ta photo, avec leur ombre. Une minute." },
  { cle: "animee", emoji: "🎬", nom: "Dans la scène, animée", dit: "Ils bougent dans ta photo. Quelques minutes." },
] as const;
export type OuAnnonce = (typeof OU_ANNONCE)[number]["cle"];
/** La voix : leurs voix (IA, § 10), la voix du pro (il enregistre), ou les bulles seules. */
export const VOIX_ANNONCE = ["ia", "moi", "bulles"] as const;
export type VoixAnnonce = (typeof VOIX_ANNONCE)[number];

/** Réglages commerciaux (validés le 20 décembre 2026) : au bord illimité ; dans la scène 10 par mois ; animée 1 par mois. */
export const ANNONCES_PAR_MOIS = { scene: 10, animee: 1 } as const;
export const COUT_ANNONCE = { texte: 0.004, scene: 0.067, animee: 0.56 } as const;
export const TEXTE_ANNONCE_MAX = 300;
export const MINI_MOI_PAR_ANNONCE = 3;
export const EPINGLE_JOURS = 7;
export const ID_ANNONCE = /^[a-z0-9]{10}$/;

export type Annonce = {
  id: string;
  creee: string;
  /** Ses mots à lui (la seule source des faits). */
  texte: string;
  qui: string[];
  ou: OuAnnonce;
  voix: VoixAnnonce;
  /** « ✨ L'IA écrit » : trois dialogues proposés. */
  propositions?: Replique[][];
  repliques: Replique[];
  /** 🖼️ l'image dans la scène (`scene.png`) ; 🎬 la scène animée (`animee/video.mp4`). */
  scene?: Spectacle | null;
  animee?: Spectacle | null;
  /** L'annonce montée par le téléphone, gardée. */
  video?: string | null;
  epingleeJusqua?: string | null;
  lien?: string | null;
  partage?: { le: string; ou: string[] } | null;
  /** ⚡ L'annonce express (27 décembre 2026) : une phrase toute prête, dite tout de suite, épinglée jusqu'à minuit. */
  express?: boolean;
  /** ⚡ La pastille du carton d'ouverture (« 1 place · 15 h »), à la place de « 📣 Annonce ». */
  etiquette?: string | null;
};

/** ⚡ L'annonce express : la pastille, courte. */
export const ETIQUETTE_MAX = 40;

/** ⚡ Minuit, heure de Paris, à la fin du jour où l'annonce est gardée (jusqu'où elle reste épinglée). */
export function minuitParis(maintenant = new Date()): string {
  const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);
  // le décalage de Paris ce jour-là (UTC+1 ou UTC+2)
  const midi = new Date(`${jour}T12:00:00Z`);
  const heureParis = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(midi));
  const decalage = heureParis - 12;
  return new Date(new Date(`${jour}T00:00:00Z`).getTime() + 86_400_000 - decalage * 3_600_000).toISOString();
}

/** Ses mots à lui : courts, sans balises. */
export const texteAnnonce = (v: unknown) => court(v, TEXTE_ANNONCE_MAX);

/**
 * ✍️ LA CONSIGNE : trois petits dialogues qui disent l'annonce du pro, avec SES seuls faits. Jamais un prix, une promotion,
 * une date, une heure ou un ingrédient qu'il n'a pas écrit.
 */
export function consigneAnnonce(o: { commerce: { nom: string; metier: string }; ton: Ton; qui: Personnage[]; texte: string }): string {
  const ton = TONS.find((t) => t.cle === o.ton)!;
  const vulgarite = plafondVulgarite(o.ton);
  const qui = o.qui
    .map((p) => `- [id:${p.id}] ${p.nom} — ${MODELES[p.role].libelle}${p.reel ? " (une VRAIE personne)" : ""}. Caractère : ${p.caracteres.join(", ") || "—"}. ${jaugesEnMots(p.jauges)}.`)
    .join("\n");
  const forme = o.qui.length === 1 ? "un message dit par ce seul personnage (1 à 3 répliques, toutes à lui)" : `une petite discussion entre ces ${o.qui.length} personnages (${o.qui.length} à 5 répliques, chacun parle au moins une fois)`;
  return `Tu écris une ANNONCE courte pour « ${o.commerce.nom} » (${o.commerce.metier}), jouée par les Mini-moi (figurines 3D à grosse tête) de son équipe : ${forme}.

CE QUE LE PRO VEUT ANNONCER (ses mots, la SEULE source des faits) :
« ${o.texte} »

LES PERSONNAGES (n'utilise QUE ceux-là, avec leur id) :
${qui}

LE TON : ${ton.nom} — ${ton.dit}. Vulgarité au plus ${vulgarite}/5. ${vulgarite === 0 ? "Aucun gros mot." : "Un gros mot (rare) s'écrit entre chapeaux, comme ^mince^ : il sera bipé."}

LES RÈGLES :
- Toute l'information de l'annonce doit être dite, clairement, avec les mots du pro si possible.${reglesDuMetier(o.commerce.metier) ? `\n${reglesDuMetier(o.commerce.metier)}` : ""}
- N'ajoute AUCUN fait : pas de prix, de promotion, de date, d'heure, de produit ou d'ingrédient qu'il n'a pas écrit. Tu peux seulement jouer autour (une réaction, une blague sur le caractère).
- Ce n'est pas un épisode de la série : pas d'histoire, pas de « à suivre ».
- Répliques courtes (${REPLIQUE_MAX} caractères au plus), en français, à l'oral, sans didascalies, sans emoji.
- Trois propositions DIFFÉRENTES (par l'angle ou par qui parle).

RÉPONDS EN JSON SEUL : {"propositions": [{"repliques": [{"qui": "id", "texte": "…"}]}, {…}, {…}]}`;
}

/** 📥 Les trois propositions relues : seuls les Mini-moi choisis parlent, rien de trop long. */
export function lirePropositions(v: unknown, ids: string[]): Replique[][] {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const liste = Array.isArray(o.propositions) ? o.propositions : [];
  return liste
    .map((p) => {
      const x = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
      return (Array.isArray(x.repliques) ? x.repliques : [])
        .map((r) => (r && typeof r === "object" ? (r as Record<string, unknown>) : {}))
        .filter((r) => ids.includes(court(r.qui, 20)) && court(r.texte, REPLIQUE_MAX))
        .slice(0, 5)
        .map((r) => ({ qui: court(r.qui, 20), texte: court(r.texte, REPLIQUE_MAX) }));
    })
    .filter((r) => r.length >= 1)
    .slice(0, 3);
}

/** 🖼️ L'image « dans la scène » : les Mini-moi posés dans la photo, avec leur ombre (immobiles : c'est une image). */
export function consigneImageAnnonce(o: { noms: string[] }): string {
  return `The first image is a real photo of a small business. The next images are collectible 3D bobblehead figurines (big heads, small bodies, glossy designer-toy render): ${o.noms.join(", ")}. Create ONE photorealistic vertical 9:16 frame of THIS SAME place (same objects, same light, same colours, seen a bit closer, at the height of the figurines), where these exact figurines (same faces, outfits, wings, halo, horns, tail) stand or sit on the counter or the objects, side by side, facing the camera as if they were making an announcement, each clearly visible (about a third of the frame height), casting real shadows. Leave the upper third of the frame calm (for speech bubbles). Keep the real objects recognisable. No text, no letters, no watermark, no extra people.`;
}

/** 🎬 L'annonce animée (8 s) : ils la disent avec de grands gestes, face caméra (les voix viennent après). */
export function consigneVideoAnnonce(o: { repliques: { nom: string; texte: string }[] }): string {
  return `The figurines in this scene come to life and make an announcement to the camera, lively and funny, like an animated feature film, without leaving the frame and without any new character appearing. They say these lines in turn (dubbed later, so mouths may move but no subtitles): ${o.repliques
    .slice(0, 5)
    .map((r) => `${r.nom}: "${r.texte.replace(/\^/g, "")}"`)
    .join(" — ")}. Big expressive gestures, they point at the place, the others react; the camera stays still. Keep the place and the figurines exactly as in the first frame. No text on screen.`;
}
