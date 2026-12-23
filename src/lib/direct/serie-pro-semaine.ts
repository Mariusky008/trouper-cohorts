/**
 * 🎬 CLIKME PRO — LA SEMAINE (lot P2 : l'histoire de la semaine et ses épisodes montés dans le téléphone ;
 * `docs/univers/clikme-pro.md` § 10, 11.3 et 12). Ce fichier ne parle ni au serveur ni au navigateur : la forme d'une
 * semaine, la consigne envoyée au moteur de texte (à relire avant de la changer), la lecture de sa réponse.
 *
 * Une photo par semaine → quatre épisodes liés (lundi, mercredi, vendredi, dimanche). Chaque épisode : 3 à 6 répliques,
 * dites par les personnages de la troupe (une voix fixe par personnage), et un « À suivre » qui ne promet rien que la
 * semaine ne tienne. Les gros mots s'écrivent entre ^chapeaux^ : bipés à l'écran (#@%!) et à la voix, sauf « Sans filtre ».
 */
import { photoDuMetier, reglesDuMetier } from "./serie-pro-metiers";
/** (les règles du métier, une par ligne, ou rien) */
const reglesEnLigne = (metier: string) => (reglesDuMetier(metier) ? `${reglesDuMetier(metier)}\n` : "");
import { EPISODE_DES_INVITES, consigneInvites, type Invite } from "./serie-pro-invites";
import { MODELES, NOMS_JAUGES, TONS, plafondVulgarite, type Jauges, type Personnage, type Ton } from "./serie-pro";

export const JOURS = ["Lundi", "Mercredi", "Vendredi", "Dimanche"] as const;
export const REPLIQUES_MIN = 3;
export const REPLIQUES_MAX = 6;
export const REPLIQUE_MAX = 110;
/** Ce que coûtent le texte et les voix (≈, Gemini) : un plan de semaine, une réplique dite. */
export const COUTS_SEMAINE = { texte: 0.004, voix: 0.0015 } as const;

export type Replique = { qui: string; texte: string; voix?: string | null };
export type EtatEpisode = "ecrit" | "voix" | "valide";
/** ★ (P3) L'épisode spectacle (le premier de la semaine) : la photo où la troupe entre, animée 8 s en 720p. */
export type Spectacle = { etat: "commande" | "pret" | "rate"; erreur?: string | null; le: string };
export type Episode = {
  n: number;
  jour: string;
  titre: string;
  repliques: Replique[];
  /** (P3) « Précédemment… » : l'Ange puis le Démon rappellent ce qui s'est VRAIMENT passé (une réplique chacun). */
  precedemment?: Replique[];
  aSuivre: string;
  etat: EtatEpisode;
  video?: string | null;
  refaits: number;
  spectacle?: Spectacle | null;
  /** (P4) Le lien public de l'épisode (`/serie-pro/episode/<jeton>`), fait au premier partage. */
  lien?: string | null;
  /** (P4) Où le pro l'a partagé (il décide quand et où ; on ne fait que le noter pour « ✓ Partagé »). */
  partage?: { le: string; ou: string[] } | null;
};
export type Semaine = { id: string; creee: string; photo: boolean; titre: string; episodes: Episode[]; /** spectacles commandés cette semaine */ spectacles?: number; /** ⭐🏘️ les invités du spectacle (`serie-pro-invites.ts`) */ invites?: Invite[] };

/** ★ Un spectacle par semaine (son « Refaire » compris) : ≈ 0,13 $ l'image + ≈ 0,56 $ la vidéo de 8 s en 720p. */
export const SPECTACLES_PAR_SEMAINE = 1;

/** (P4) Où l'on partage : la feuille du téléphone (Instagram, TikTok… avec la vidéo), WhatsApp, Facebook, le lien copié. */
export const PARTAGES = ["telephone", "whatsapp", "facebook", "lien", "enregistre"] as const;
export type OuPartage = (typeof PARTAGES)[number];
export const JETON_EPISODE = /^[A-Za-z0-9_-]{16,64}$/;
export const COUT_SPECTACLE = { image: 0.134, video: 0.56 } as const;

// ─── la mémoire (P3) ───────────────────────────────────────────────────────────────────────────────────────────────────

/** Ce que la série sait : seulement ce qui a été MONTRÉ dans un épisode validé (jamais un fait inventé). */
export type Souvenir = { semaine: string; n: number; titre: string; resume: string; aSuivre: string };
export type Memoire = { souvenirs: Souvenir[]; /** (P5) ce qui a été annoncé (pas une histoire : pour ne pas le répéter) */ annonces?: { le: string; texte: string }[] };
export const SOUVENIRS_GARDES = 16;

/** ✓ Un épisode validé entre dans la mémoire (le même épisode revalidé remplace l'ancien souvenir). */
export function retenir(m: Memoire | null, semaine: string, e: Episode, nom: (id: string) => string): Memoire {
  const resume = e.repliques
    .map((r) => `${nom(r.qui)} : ${r.texte}`)
    .join(" / ")
    .slice(0, 400);
  const autres = (m?.souvenirs ?? []).filter((x) => !(x.semaine === semaine && x.n === e.n));
  const souvenirs = [...autres, { semaine, n: e.n, titre: e.titre, resume, aSuivre: e.aSuivre }].sort((a, b) => (a.semaine === b.semaine ? a.n - b.n : a.semaine < b.semaine ? -1 : 1)).slice(-SOUVENIRS_GARDES);
  return { souvenirs, ...(m?.annonces?.length ? { annonces: m.annonces } : {}) };
}

/** Le lundi (heure de Paris) de la semaine d'une date : l'identifiant de la semaine (AAAA-MM-JJ). */
export function lundiDe(d = new Date()): string {
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const x = new Date(`${jour}T12:00:00Z`);
  const decalage = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - decalage);
  return x.toISOString().slice(0, 10);
}

/** Un gros mot (^…^) : bipé à l'écran, sauf « Sans filtre ». */
export const texteAffiche = (t: string, ton: Ton) => (ton === "sans-filtre" ? t.replace(/\^([^^]+)\^/g, "$1") : t.replace(/\^[^^]+\^/g, "#@%!"));
/** Ce que dit la voix : le gros mot devient « bip », sauf « Sans filtre ». */
export const texteDit = (t: string, ton: Ton) => (ton === "sans-filtre" ? t.replace(/\^([^^]+)\^/g, "$1") : t.replace(/\^[^^]+\^/g, "bip"));

export const jaugesEnMots = (j: Jauges) => `${(Object.keys(NOMS_JAUGES) as (keyof typeof NOMS_JAUGES)[]).map((k) => `${NOMS_JAUGES[k]} ${j[k]}/5`).join(", ")}, Ironie ${j.ironie}/5, Susceptibilité ${j.susceptibilite}/5, Spontanéité ${j.spontaneite}/5`;

/**
 * ✍️ LA CONSIGNE DE LA SEMAINE. La photo part avec elle. `seul` : n'écrire que cet épisode (« ↻ Refaire »), les autres
 * restant tels quels (ils sont donnés pour la suite).
 */
export function consigneSemaine(o: { commerce: { nom: string; metier: string }; ton: Ton; troupe: Personnage[]; avant?: Semaine | null; seul?: number; memoire?: Memoire | null; lancee?: string | null; maintenant?: Date; invites?: Invite[] }): string {
  // (P6) arrivé dans la série après son lancement, il y a moins de 8 jours : son entrée s'écrit cette semaine
  const nouveau = (p: Personnage) => Boolean(o.lancee && p.cree > o.lancee && (o.maintenant ?? new Date()).getTime() - new Date(p.cree).getTime() < 8 * 86_400_000);
  const ton = TONS.find((t) => t.cle === o.ton)!;
  const vulgarite = plafondVulgarite(o.ton);
  const troupe = o.troupe
    .map((p) => `- [id:${p.id}] ${p.nom} — ${MODELES[p.role].libelle}${p.reel ? " (une VRAIE personne)" : p.role === "ange" || p.role === "demon" ? ` (le petit ${p.role === "ange" ? "Ange" : "Démon"} du patron, assis au bord de l'image, il commente)` : " (personnage inventé)"}${p.metier && p.metier !== MODELES[p.role].libelle ? `, ${p.metier}` : ""}${nouveau(p) ? ". NOUVEAU DANS LA SÉRIE : écris son arrivée cette semaine (son entrée, comment les autres l'accueillent)" : ""}. Caractère : ${p.caracteres.join(", ") || "—"}. ${jaugesEnMots(p.jauges)}.`)
    .join("\n");
  const deja = o.avant?.episodes.length
    ? `\nLA SEMAINE DÉJÀ ÉCRITE (garde-la, n'écris que l'épisode ${o.seul}, différent de sa version actuelle, et qui reste lié aux autres) :\n${o.avant.episodes.map((e) => `Épisode ${e.n} (${e.jour}) « ${e.titre} » : ${e.repliques.map((r) => `${o.troupe.find((p) => p.id === r.qui)?.nom ?? "?"} : ${r.texte}`).join(" / ")} — À suivre : ${e.aSuivre || "—"}`).join("\n")}\n`
    : "";
  const ange = o.troupe.find((p) => p.role === "ange");
  const demon = o.troupe.find((p) => p.role === "demon");
  const souvenirs = o.memoire?.souvenirs ?? [];
  const memoire = souvenirs.length
    ? `\nLA MÉMOIRE DE LA SÉRIE (les épisodes déjà diffusés, du plus ancien au plus récent ; ce sont les SEULS faits connus) :\n${souvenirs.map((x) => `- Semaine du ${x.semaine}, épisode ${x.n} « ${x.titre} » : ${x.resume}${x.aSuivre ? ` (annoncé : ${x.aSuivre})` : ""}`).join("\n")}\nFais vivre les relations et les fils ouverts, ne répète pas les mêmes ressorts.\n`
    : "";
  const annonces = o.memoire?.annonces?.length
    ? `\nDÉJÀ ANNONCÉ par le commerce ces dernières semaines (ce ne sont PAS des épisodes ; n'en fais pas une histoire, ne le répète pas) :\n${o.memoire.annonces.map((a) => `- ${a.le.slice(0, 10)} : ${a.texte}`).join("\n")}\n`
    : "";
  const precedemment =
    ange && demon
      ? `- « precedemment » : « Précédemment chez ${o.commerce.nom}… » : DEUX répliques, l'Ange [id:${ange.id}] puis le Démon [id:${demon.id}], qui rappellent en une phrase chacun (chacun à sa façon) ce qui s'est passé dans l'épisode d'AVANT (l'épisode précédent de la semaine, ou le dernier de la mémoire pour l'épisode 1) ; uniquement des faits montrés, rien d'inventé ; vide [] pour l'épisode 1 s'il n'y a pas de mémoire.\n`
      : "";
  return `Tu es la salle d'écriture d'une sitcom courte et irrévérencieuse (esprit Simpson, South Park, Les Guignols, mais avec sa propre signature) dont la star est une entreprise : « ${o.commerce.nom} » (son métier : ${o.commerce.metier}). Les personnages sont les Mini-moi (figurines 3D à grosse tête) de l'équipe, assis sur le bord bas de la photo de la semaine (jointe).

LA TROUPE (n'utilise QUE ces personnages, avec leur id) :
${troupe}

LE TON : ${ton.nom} — ${ton.dit}. Vulgarité au plus ${vulgarite}/5. ${vulgarite === 0 ? "Aucun gros mot." : "Un gros mot (rare, jamais une insulte contre une personne réelle) s'écrit entre chapeaux, comme ^mince^ : il sera bipé."}

LES RÈGLES :
- La photo est le point de départ de TOUTE la semaine : ce qu'on y voit (${photoDuMetier(o.commerce.metier)}) devient l'enjeu d'une petite histoire en 4 épisodes liés (${JOURS.join(", ")}), avec un fil rouge, une montée et une chute le dimanche.
- Chaque épisode : ${REPLIQUES_MIN} à ${REPLIQUES_MAX} répliques courtes (${REPLIQUE_MAX} caractères au plus chacune), drôles, qui s'enchaînent ; chaque personnage parle selon son caractère et ses jauges. L'Ange et le Démon commentent (l'Ange raisonne, le Démon pousse à la bêtise). Le patron a souvent le dernier mot, ou le croit.
- N'invente AUCUN fait réel sur l'entreprise : pas de prix, pas de promotion, pas d'horaire, pas d'événement, pas de client réel. Les catastrophes sont petites, jouées, absurdes et visiblement fictives.
- Une VRAIE personne ne dit jamais rien d'humiliant sur elle-même, sur son corps ou sa vie privée ; on se moque du caractère joué, jamais de la personne.
- « aSuivre » : une phrase courte qui donne envie de voir l'épisode suivant, sans promettre ce qu'il ne montrera pas ; vide pour le dimanche.
${precedemment}${reglesEnLigne(o.commerce.metier)}- En français, à l'oral, sans didascalies, sans emoji.
${consigneInvites(o.invites ?? [])}${memoire}${annonces}${deja}
RÉPONDS EN JSON SEUL : {"titre": "titre de la semaine", "episodes": [{"n": 1, "titre": "titre court", "repliques": [{"qui": "id", "texte": "…"}], "precedemment": [{"qui": "id", "texte": "…"}], "aSuivre": "…"}${o.seul ? "" : ", … (4 épisodes, n = 1 à 4)"}]}${o.seul ? ` — un seul épisode, n = ${o.seul}.` : ""}`;
}

const s = (v: unknown) => (v == null ? "" : String(v)).replace(/[\u0000-\u001f<>]/g, " ").trim();
export const court = (v: unknown, max: number) => {
  const t = s(v);
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

/** 📥 La réponse du moteur, relue : seuls les personnages de la troupe parlent ; rien de trop long ; 4 épisodes (ou celui demandé). */
/** `invites` : les personnages invités, permis dans l'épisode spectacle seulement. */
export function lireSemaine(v: unknown, ids: string[], seul?: number, cotes: string[] = [], invites: string[] = []): { titre: string; episodes: Omit<Episode, "etat" | "refaits">[] } | null {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const liste = Array.isArray(o.episodes) ? o.episodes : [];
  const episodes: Omit<Episode, "etat" | "refaits">[] = [];
  for (const brut of liste) {
    const e = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
    const n = seul ?? Number(e.n);
    if (!(n >= 1 && n <= 4) || episodes.some((x) => x.n === n)) continue;
    const repliques = (Array.isArray(e.repliques) ? e.repliques : [])
      .map((r) => (r && typeof r === "object" ? (r as Record<string, unknown>) : {}))
      .filter((r) => (ids.includes(s(r.qui)) || (n === EPISODE_DES_INVITES && invites.includes(s(r.qui)))) && s(r.texte))
      .slice(0, REPLIQUES_MAX)
      .map((r) => ({ qui: s(r.qui), texte: court(r.texte, REPLIQUE_MAX) }));
    if (repliques.length < 2) continue;
    // (« Précédemment » : l'Ange et le Démon seulement, une réplique chacun au plus)
    const precedemment = (Array.isArray(e.precedemment) ? e.precedemment : [])
      .map((r) => (r && typeof r === "object" ? (r as Record<string, unknown>) : {}))
      .filter((r) => cotes.includes(s(r.qui)) && s(r.texte))
      .filter((r, i, l) => l.findIndex((x) => s(x.qui) === s(r.qui)) === i)
      .slice(0, 2)
      .map((r) => ({ qui: s(r.qui), texte: court(r.texte, REPLIQUE_MAX) }));
    episodes.push({ n, jour: JOURS[n - 1], titre: court(e.titre, 60) || `Épisode ${n}`, repliques, ...(precedemment.length ? { precedemment } : {}), aSuivre: n === 4 ? "" : court(e.aSuivre, 90) });
    if (seul) break;
  }
  if (seul ? episodes.length !== 1 : episodes.length !== 4) return null;
  return { titre: court(o.titre, 60), episodes: episodes.sort((a, b) => a.n - b.n) };
}

/** Le JSON d'une réponse de moteur, même entouré de ```json … ```. */
export function jsonSouple(texte: string): unknown {
  const t = texte.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    try {
      return a >= 0 && b > a ? JSON.parse(t.slice(a, b + 1)) : null;
    } catch {
      return null;
    }
  }
}

// ─── ★ l'épisode spectacle (P3) : les consignes (à relire) ──────────────────────────────────────────────────────────────

/** 🖼️ L'image de départ : la troupe ENTRE dans la photo de la semaine (première image : la photo ; les suivantes : les Mini-moi). */
export function consigneImageSpectacle(o: { noms: string[]; titre: string }): string {
  return `The first image is a real photo of a small business. The next images are collectible 3D bobblehead figurines (big heads, small bodies, glossy designer-toy render) of the cast: ${o.noms.join(", ")}. Create ONE photorealistic vertical 9:16 frame of THIS SAME place (same objects, same light, same colours, seen a bit closer, at the height of the figurines), where these exact figurines (same faces, outfits, wings, halo, horns, tail) are placed IN the scene, standing or sitting on the counter or the objects, at a size that makes them clearly visible (each about a quarter to a third of the frame height), close together, facing each other or the camera, ready to act a funny scene titled « ${o.titre} ». They cast real shadows and touch the surfaces. Keep the real objects of the photo recognisable. No text, no letters, no watermark, no extra people.`;
}

/** 🎥 La vidéo de 8 s : la scène jouée, d'après les répliques de l'épisode (sans paroles : les voix viennent après). */
export function consigneVideoSpectacle(o: { repliques: { nom: string; texte: string }[] }): string {
  // 🛡️ (21 décembre 2026, leçons de la série investisseur) : la vidéo est MUETTE au montage (les voix fixes de chacun sont
  // posées par-dessus) ; une bouche qui bouge sans sa voix, ou celle d'un autre, se voit. Donc : bouches fermées, tout
  // passe par les gestes et les visages ; les regards vont aux autres ou à l'objet, jamais dans le vide.
  return `The figurines in this scene come to life and act a short, lively silent comedy moment, like an animated feature film, without leaving the frame and without any new character appearing. The story of the scene (for the acting only, NOBODY speaks: the voices are added later): ${o.repliques
    .slice(0, 5)
    .map((r) => `${r.nom}: "${r.texte.replace(/\^/g, "")}"`)
    .join(" — ")}. Their lips stay CLOSED the whole time, no talking, no lip movement: they act only with big expressive gestures, head movements and facial expressions (eyebrows, eyes, smiles, surprise). They always look at each other or at the object of the gag, never into the void. One surprising visual gag in the middle, reactions from the others, the camera stays still. Keep the place and the figurines exactly as in the first frame (same number of figurines, same faces and outfits). No text on screen, no subtitles.`;
}

/**
 * 🛡️ LE CONTRÔLE DU SPECTACLE avant que le pro le voie (≈ 0,001 $) : un moteur regarde la vidéo et dit si elle est
 * montrable. Raté : le tournage se refait sans rien prendre au pro.
 */
export function consigneControleSpectacle(o: { noms: string[] }): string {
  return `You check a short silent animated video before it is shown to a shop owner. It should show ${o.noms.length} collectible 3D bobblehead figurines (${o.noms.join(", ")}) acting a comedy scene in a real shop, without speaking. Reply ONLY in JSON: {"ok": true|false, "raison": "…"}. Set ok to false ONLY for a clear, visible defect: a new character or person appears; a figurine disappears, melts, duplicates or changes face; the image becomes broken, glitchy or frozen; text, letters or subtitles appear; a figurine clearly talks (lips moving like speech) for several seconds; a figurine stares into the void the whole time. Otherwise ok is true. "raison": a short sentence in French for the shop owner (empty if ok).`;
}
/** La réponse du contrôle : raté seulement s'il le dit clairement (un contrôle illisible ne bloque pas). */
export function lireControle(v: unknown): { ok: boolean; raison: string } {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return o.ok === false ? { ok: false, raison: court(o.raison, 140) || "La scène est ratée." } : { ok: true, raison: "" };
}
