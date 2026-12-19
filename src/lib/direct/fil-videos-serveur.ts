/**
 * 🎞️ LE FIL DES VIDÉOS DU JOUR, CÔTÉ SERVEUR (lot FV1 ; `docs/univers/fil-videos.md`, `lib/direct/fil-videos.ts`).
 *
 * Il ne range presque rien de neuf ; il lit ce qui existe déjà :
 * - **la sélection de la nuit**, thème par thème : `decouvrir/selection/…`, celle d'hier si la nuit n'est pas passée. Elle
 *   est la même pour tous dans une maison (adultes, ou 15-17 ans) ;
 * - **ce que ses proches ont aimé aujourd'hui** : leurs fiches du jour (`fil-aimees-serveur.ts`) ;
 * - **ceux qui l'ont vue avant lui**, leurs réactions à leur seconde : la mémoire des salons ouverts
 *   (`decouvrir/salons-vus/<maison>/<vidéo>/`, « salon toujours rempli »), que le fil partage avec eux ;
 * - **les mots écrits sous la vidéo** (sa discussion, 🌍), ceux dits pendant la vidéo avec leur seconde.
 *
 * Réagir garde la réaction à sa seconde, dans la même mémoire, pour ceux qui viendront après. Rien n'est gardé si « Ma
 * figurine peut réapparaître dans les salons » est coupé. Dire un mot le publie dans la discussion de la vidéo, avec sa
 * seconde.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { lireSelection } from "./selection-serveur";
import { lirePassions } from "./passions-serveur";
import { THEMES_DECOUVRIR, type IdTheme } from "./decouvrir";
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { mesurer } from "./fil-mesure-serveur";
import { ecrireJson, lireJson, prenomDe, prochesDe, SEAU_FIGURINES } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { demanderProcheA, exclusion, listerLeSeau, maisonDeMoi, mesCaches, mesReactionsVues, nePlusVoir, noterVuAuSalon, reapparaitDansLesSalons, saFicheVue, signalerHorsSalon, sonProfilDeSalon, spectateursDeLaVideo } from "./salons-ouverts-serveur";
import { MOTIFS_SIGNALEMENT, PHRASES_SALONS, SPECTATEURS_AVANT, type MaisonSalons } from "./salons-ouverts";
import { bonjourDe } from "./bonjour-serveur";
import { cleProfil } from "./autour-serveur";
import { ecritsDeLaVideo, publierEcrit } from "./discussion-video-serveur";
import { dossierAimees, fichesAimees, fichesAimeesRecentes } from "./fil-aimees-serveur";
import { garde, souvenu } from "./memoire-courte";
import { salleDeFigurine } from "./videos-figurines-serveur";
import { THEME_CAMPS_FIGURINE } from "./camps";
import { friseDeLaVideo } from "./frise-serveur";
import { campsDeLaVideo, choisirCamp } from "./camps-serveur";
import { accepterDuel, adversaireDuDuel, bougerDansLaSalle, changerAccordDuel, debatsTermines, duelDuMoment, duelEnDirect, mesEpisodes, declinerDuel, duelsDeLaVideo, jouerTourDuel, lancerDuel, questionAuDuel, reponseAuDuel, salleDuDuel } from "./duel-eclair-serveur";
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { effacerPancarte, pancartesDeLaVideo, planterPancarte, signalerPancarte } from "./pancarte-serveur";
import { commentairesDeLaVideo, commenterLaVideo, effacerCommentaire, momentsCommentes, signalerCommentaire } from "./commentaires-serveur";
import { figurineVivante } from "./expressions-figurine-serveur";
import type { FigurineVivante } from "./expressions-figurine";
import { figurineDesSalles } from "./ma-maison-serveur";
import { angeDemonDeQuelquun, monAngeEtMonDemon } from "./ange-demon-fabrique-serveur";
import type { RushDUnCote } from "./reactions-video";
import { jeuDuLieu, lancerJeuIci, pasMaintenantIci, temoignerIci, voterIci, type LieuDeJeu } from "./jeux-salon-serveur";
import type { JeuVu } from "./jeux-salon";
import { laPlusPleineDabord } from "./premiers-pas";
import { FIL_PRESENCE, FIL_VIDEOS, GESTES_PAR_MINUTE, type GesteMesure, PHRASES_FIL_VIDEOS, gesteDuFil, glisserMesChaines, ordreDesVideos, videosDuJour, reactionDuFil, themesDuFiltre, type DetailsVideo, type EvenementFil, type FicheFil, type FilVideos, type PresentFil, type ReactionDuMoment, type SalleVue, type VideoDuFil, type CarteVideo, type ProcheQuiAAime, REACTIONS_DU_MOMENT, PHRASES_REACTIONS_DU_MOMENT, PROCHES_ONT_AIME, PHRASES_PROCHES_ONT_AIME } from "./fil-videos";
import { enSilence } from "@/lib/signaler";
import { ID_EVENEMENT, clesDedans, evenementsDepuis, maPresence, noterDedans, noterEvenementIci, noterRegarde, noterSorti, presences, saFicheDedans, type FicheDedans, type FicheEvenement, type Presences } from "./salle-direct-serveur";
import { canalDe, pinger } from "./canal-serveur";
import { noterGesteBande } from "./bande-serveur";
import { BAROMETRE } from "./bande";
import { videosDeMesChaines } from "./chaines-serveur";
import type { VideoTele } from "./tele-du-jour";
import { themeDeLaChaine } from "./mes-equipes";
import { noterPourLesChaines } from "./chaines-semaine-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const createClientPourMesure = () => createAdminClient();
type Resultat<T = object> = T & { error?: string; statut?: number; age?: true };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;
const SANS_AGE: Resultat = { error: "Dis-nous d’abord si tu as 18 ans.", statut: 403, age: true };

/** 📊 (lot FV3) compté après la réponse, sans nom ; une panne de la mesure ne gêne jamais le geste */
function compterApres(h: string, video: string, gestes: GesteMesure[]) {
  try {
    after(() => mesurer(createClientPourMesure(), h, video, gestes).catch(() => undefined));
  } catch {
    /* (hors d'une requête : pas de mesure) */
  }
}

// ─── la sélection du jour d'une maison (la même pour tous ; une lecture par thème, en même temps) ───
type Selection = { jour: string; parTheme: Partial<Record<IdTheme, VideoDuFil[]>> };

export async function selectionDeLaMaison(supabase: Supabase, m: MaisonSalons, maintenant = Date.now()): Promise<Selection> {
  const jour = jourParis(new Date(maintenant));
  const themes = THEMES_DECOUVRIR.filter((t) => !(m === "jeunes" && t.adultes));
  const parTheme: Selection["parTheme"] = {};
  await Promise.all(
    themes.map(async (t) => {
      const jeunes = m === "jeunes";
      const sel = (await lireSelection(supabase, jour, t.id, jeunes).catch(enSilence("fil · sélection du jour", null))) ?? (await lireSelection(supabase, jourAvant(jour, 1), t.id, jeunes).catch(enSilence("fil · sélection de la veille", null)));
      parTheme[t.id] = (sel?.videos ?? [])
        .filter((v) => ID_VIDEO.test(s(v.id)))
        .map((v) => {
          return {
            id: v.id,
            titre: s(v.titre),
            chaine: s(v.chaine),
            duree: Number(v.duree) || 0,
            ...(typeof v.vues === "number" ? { vues: v.vues } : {}),
            ...(v.publiee ? { publiee: v.publiee } : {}),
            ...(v.hauteur === true ? { hauteur: true as const } : {}),
          };
        });
    }),
  );
  return { jour, parTheme };
}

/** La vidéo, si elle est dans le fil de cette maison aujourd'hui (et son thème). */
async function videoDuFil(supabase: Supabase, m: MaisonSalons, id: unknown): Promise<(VideoDuFil & { theme: IdTheme }) | null> {
  const i = s(id);
  if (!ID_VIDEO.test(i)) return null;
  const { parTheme } = await selectionDeLaMaison(supabase, m);
  for (const t of THEMES_DECOUVRIR) {
    const v = parTheme[t.id]?.find((x) => x.id === i);
    if (v) return { ...v, theme: t.id };
  }
  // (🛋️ lot F2b : une conversation de figurines de sa maison — sa salle est la même ; son « thème » ne sert qu'à ranger, ses
  // camps sont les siens)
  const f = await salleDeFigurine(supabase, m, i);
  if (f) return { ...f, theme: "humour" };
  // (👯 « Mes groupes », 30 novembre 2026 : une vidéo d'un jour d'avant, que le fil d'un proche a montrée, reste au fil
  // le temps de la revoir — sa salle, ses réactions, les miennes)
  const c = await lireJson<VideoDuFil & { theme?: IdTheme; le?: number }>(supabase, cheminConnue(m, i)).catch(() => ({}) as Partial<VideoDuFil & { theme?: IdTheme; le?: number }>);
  if (c.id === i && c.theme && THEMES_DECOUVRIR.some((t) => t.id === c.theme) && Number(c.le) > Date.now() - CONNUE_MS) {
    const { le: _le, ...v } = c as VideoDuFil & { theme: IdTheme; le: number };
    void _le;
    return v;
  }
  return null;
}
/** (⚖️ le « thème » des camps : celui de la vidéo, ou celui des figurines) */
const themeDesCamps = (v: { theme: IdTheme; salleFigurine?: true }) => (v.salleFigurine ? THEME_CAMPS_FIGURINE : v.theme);
/** (👯 une vidéo d'un jour d'avant, montrée par le fil d'un proche : huit jours) */
const cheminConnue = (m: MaisonSalons, id: string) => `decouvrir/fil-connues/${m}/${id}.json`;
const CONNUE_MS = 8 * 86_400_000;

/** (👯 la sélection d'un jour donné, sans repli — gardée le temps d'une demande) */
function selectionsDesJours(supabase: Supabase, m: MaisonSalons) {
  const memo = new Map<string, Promise<Selection["parTheme"]>>();
  const lire = (jour: string) => {
    if (!memo.has(jour))
      memo.set(
        jour,
        (async () => {
          const parTheme: Selection["parTheme"] = {};
          await Promise.all(
            THEMES_DECOUVRIR.filter((t) => !(m === "jeunes" && t.adultes)).map(async (t) => {
              const sel = await lireSelection(supabase, jour, t.id, m === "jeunes").catch(enSilence("fil · sélection du jour", null));
              parTheme[t.id] = (sel?.videos ?? []).filter((v) => ID_VIDEO.test(s(v.id))).map((v) => ({
                id: v.id,
                titre: s(v.titre),
                chaine: s(v.chaine),
                duree: Number(v.duree) || 0,
                ...(typeof v.vues === "number" ? { vues: v.vues } : {}),
                ...(v.publiee ? { publiee: v.publiee } : {}),
                ...(v.hauteur === true ? { hauteur: true as const } : {}),
              }));
            }),
          );
          return parTheme;
        })(),
      );
    return memo.get(jour)!;
  };
  /** la vidéo, dans la sélection de ce jour ou de la veille (le fil d'un jour sans sélection montrait celle de la veille) */
  return async (id: string, jour: string): Promise<(VideoDuFil & { theme: IdTheme }) | null> => {
    for (const j of [jour, jourAvant(jour, 1)]) {
      const parTheme = await lire(j);
      for (const t of THEMES_DECOUVRIR) {
        const v = parTheme[t.id]?.find((x) => x.id === id);
        if (v) return { ...v, theme: t.id };
      }
    }
    return null;
  };
}

/** Qui a une fiche ce jour-là (une liste du dossier : une requête au lieu d'une lecture par personne) ; null : on ne sait pas. */
type QuiAUneFiche = (jour: string) => Promise<Set<string> | null>;
function quiAUneFiche(supabase: Supabase, m: MaisonSalons): QuiAUneFiche {
  const deja = new Map<string, Promise<Set<string> | null>>();
  return (jour) => {
    if (!deja.has(jour))
      deja.set(
        jour,
        // (une liste refusée : null — on relit alors chaque fiche, comme avant, plutôt que de dire « rien cette semaine »)
        supabase.storage
          .from(SEAU_FIGURINES)
          .list(dossierAimees(jour, m), { limit: 1000 })
          .then(
            ({ data, error }) => (error || !Array.isArray(data) || data.length >= 1000 ? null : new Set(data.map((x) => String(x.name ?? "").replace(/\.json$/, "")))),
            () => null,
          ),
      );
    return deja.get(jour)!;
  };
}

/** 👯 Ce qu'il a aimé ces sept derniers jours (ses fiches du jour), la plus récente d'abord, avec le jour. */
async function aimeesDesJours(supabase: Supabase, m: MaisonSalons, q: string, maintenant: number, qui: QuiAUneFiche = quiAUneFiche(supabase, m)): Promise<{ h: string; prenom: string; videos: { id: string; le: number; jour: string }[] } | null> {
  const jour = jourParis(new Date(maintenant));
  const jours = Array.from({ length: PROCHES_ONT_AIME.jours }, (_, k) => (k ? jourAvant(jour, k) : jour));
  // (🐢 lot S7, 3 décembre 2026 : jusqu'à 40 proches × 7 jours, une lecture du Storage chacune — 2,5 s. Une liste par jour
  //  dit qui a une fiche : on ne lit que celles-là. La fiche d'un jour passé ne change plus (on n'écrit que celle
  //  d'aujourd'hui) : une fois trouvée, ce serveur la garde six heures.)
  const lire = (j: string) => fichesAimeesRecentes(supabase, m, [q], j);
  const l = await Promise.all(
    jours.map(async (j) => {
      const ici = await qui(j);
      if (ici && !ici.has(q)) return { j, f: undefined };
      return { j, f: (await (j === jour ? lire(j) : souvenu(`aime:${j}:${m}:${q}`, 6 * 3600_000, () => lire(j))).catch(() => []))[0] };
    }),
  );
  let h = "";
  let prenom = "";
  const vues = new Map<string, { id: string; le: number; jour: string }>();
  for (const { j, f } of l) {
    if (!f) continue;
    h ||= f.h;
    prenom ||= f.prenom;
    for (const v of f.videos) if (!vues.has(v.id) || vues.get(v.id)!.le < v.le) vues.set(v.id, { ...v, jour: j });
  }
  return h ? { h, prenom, videos: [...vues.values()].sort((a, b) => b.le - a.le) } : null;
}

/**
 * 👯 « Ce que mes proches ont aimé » (en haut de « Mes groupes », 30 novembre 2026) : ses proches qui ont réagi ces sept
 * derniers jours, le plus récent d'abord — combien de vidéos, la dernière. Pas ceux qu'il ne veut plus voir ; « Ma
 * figurine peut réapparaître » coupé : rien de ses vidéos. (Le soir même, le propriétaire : « la liste de mes amis
 * n'apparaît nulle part » — tous ses proches y sont, ceux qui n'ont pas réagi cette semaine ensuite : « Pas de réaction
 * cette semaine ».)
 */
export async function mesProchesQuiOntAime(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<Resultat<{ proches?: ProcheQuiAAime[] }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const [proches, caches] = await Promise.all([prochesDe(supabase, moi.id).catch(enSilence("fil · mes proches", new Set<string>())), mesCaches(supabase, moi.id).catch(() => [] as string[])]);
  const cachesQ = new Set(caches);
  const chercher = selectionsDesJours(supabase, m);
  const qui = quiAUneFiche(supabase, m);
  // (🐢 4 décembre 2026 : 5,9 s, et le Storage qui répond « trop de connexions » — jusqu'à 40 proches à la fois, quatre
  // ou cinq lectures chacun, en même temps. Maintenant : les listes des sept jours d'abord (sept appels en tout) ; on ne
  // lit ce qu'a aimé un proche, et s'il veut réapparaître, que s'il a une fiche cette semaine ; sa figurine et son prénom
  // sont gardés une demi-heure par ce serveur ; et pas plus de huit proches lus à la fois)
  const jour = jourParis(new Date(maintenant));
  const listes = await Promise.all(Array.from({ length: PROCHES_ONT_AIME.jours }, (_, k) => qui(k ? jourAvant(jour, k) : jour)));
  const aReagi = (q: string) => listes.some((x) => !x || x.has(q));
  const l = await parPaquetsDe(
    8,
    [...proches].filter((h) => h !== moi.id && !cachesQ.has(qui8(h))).slice(0, 40),
    async (h): Promise<ProcheQuiAAime> => {
      const a = aReagi(qui8(h)) && (await reapparaitDansLesSalons(supabase, h).catch(() => false)) ? await aimeesDesJours(supabase, m, qui8(h), maintenant, qui) : null;
      const d = a?.videos[0];
      const [figurine, video, prenom] = await Promise.all([
        souvenu(`fig-salles:${h}`, 30 * 60_000, () => figurineDesSalles(supabase, h)).catch(() => null),
        d ? chercher(d.id, d.jour) : Promise.resolve(null),
        a?.prenom ? Promise.resolve(a.prenom) : souvenu(`prenom-proche:${h}`, 30 * 60_000, () => prenomDuProche(supabase, h)),
      ]);
      return { cle: qui8(h), prenom, figurine: figurine?.src ?? null, n: a?.videos.length ?? 0, ...(d ? { derniere: { id: d.id, titre: video?.titre ?? "" } } : {}), le: d?.le ?? 0 };
    },
  );
  return {
    proches: l.sort((a, b) => b.le - a.le || a.prenom.localeCompare(b.prenom, "fr")).slice(0, PROCHES_ONT_AIME.prochesMax),
  };
}

/** (pas plus de `n` à la fois : le Storage refuse quand trop de lectures partent ensemble) */
async function parPaquetsDe<T, R>(n: number, l: T[], f: (x: T) => Promise<R>): Promise<R[]> {
  const r: R[] = new Array(l.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, l.length) }, async () => {
      while (i < l.length) {
        const k = i++;
        r[k] = await f(l[k]);
      }
    }),
  );
  return r;
}

/** (son prénom : son compte, sinon celui de sa figurine) */
async function prenomDuProche(supabase: Supabase, h: string): Promise<string> {
  const { data } = await supabase.from("human_habitants").select("prenom").eq("id", h).maybeSingle();
  const p = s((data as { prenom?: string } | null)?.prenom) || (await prenomDe(supabase, { id: h } as Habitant).catch(() => ""));
  return p || "Ton proche";
}

/**
 * 👯 Le fil d'un proche : seulement les vidéos auxquelles il a réagi ces sept derniers jours, la plus récente d'abord —
 * les cartes de Découvrir (« Sam a réagi »), sa réaction qui passe à sa seconde, la salle. Les vidéos d'un jour d'avant
 * restent au fil le temps de les revoir (`cheminConnue`).
 */
export async function filDUnProche(supabase: Supabase, moi: Habitant, cle: unknown, maintenant = Date.now()): Promise<Resultat<{ fil?: FilVideos }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const c = s(cle);
  const [proches, caches, figurine, { jour, parTheme }] = await Promise.all([
    prochesDe(supabase, moi.id).catch(enSilence("fil · mes proches", new Set<string>())),
    mesCaches(supabase, moi.id).catch(() => [] as string[]),
    figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null)),
    selectionDeLaMaison(supabase, m, maintenant),
  ]);
  const h = [...proches].find((x) => x !== moi.id && qui8(x) === c);
  if (!h || caches.includes(c)) return { error: PHRASES_PROCHES_ONT_AIME.pasUnProche, statut: 404 };
  const vide: FilVideos = { jour, themes: [], cartes: [], moi: { figurine: figurine?.src ?? null } };
  if (!(await reapparaitDansLesSalons(supabase, h).catch(() => false))) return { fil: vide };
  const a = await aimeesDesJours(supabase, m, c, maintenant);
  if (!a) return { fil: vide };
  const chercher = selectionsDesJours(supabase, m);
  const aujourdhui = new Set(Object.values(parTheme).flatMap((l) => (l ?? []).map((v) => v.id)));
  const trouvees = await Promise.all(a.videos.slice(0, PROCHES_ONT_AIME.videosMax).map((v) => chercher(v.id, v.jour)));
  const cartes: CarteVideo[] = trouvees.filter((v): v is VideoDuFil & { theme: IdTheme } => Boolean(v)).map((v) => ({ ...v, raison: { sorte: "proches", prenoms: [a.prenom] } }));
  await Promise.all(
    cartes
      .filter((x) => !aujourdhui.has(x.id))
      .map((x) => {
        const { raison: _r, ...v } = x;
        void _r;
        return ecrireJson(supabase, cheminConnue(m, x.id), { ...v, le: maintenant }).catch(enSilence("fil · vidéo connue", false));
      }),
  );
  return { fil: { ...vide, cartes } };
}

/** Ce que ses proches ont aimé aujourd'hui : vidéo → leurs prénoms (ceux qu'il ne veut plus voir, non ; « réapparaître » coupé, non). */
async function aimeesParMesProches(supabase: Supabase, moi: Habitant, m: MaisonSalons): Promise<Record<string, string[]>> {
  const [proches, caches] = await Promise.all([prochesDe(supabase, moi.id).catch(enSilence("fil · mes proches", new Set<string>())), mesCaches(supabase, moi.id).catch(() => [] as string[])]);
  const cachesQ = new Set(caches);
  const qs = [...proches]
    .filter((h) => h !== moi.id)
    .map((h) => qui8(h))
    .filter((q) => !cachesQ.has(q))
    .slice(0, FIL_VIDEOS.prochesLus);
  const fiches = await fichesAimees(supabase, m, qs);
  const aimees: Record<string, string[]> = {};
  for (const f of fiches) {
    if (!proches.has(f.h) || !(await reapparaitDansLesSalons(supabase, f.h))) continue;
    for (const id of f.videos) (aimees[id] ??= []).push(f.prenom);
  }
  return aimees;
}

/**
 * ☀️ « Quoi de neuf ? » : les réactions du moment (30 novembre 2026 ; `ReactionDuMoment`). Ceux qui ont réagi aujourd'hui
 * à une vidéo du fil — ses proches d'abord, puis les autres de sa maison, les plus récents ; la réaction la plus récente
 * de chacun, à sa seconde, avec sa figurine vivante (la tête de l'émotion). Pas lui, pas ceux qu'il ne veut plus voir,
 * pas ceux qui ont coupé « Ma figurine peut réapparaître dans les salons ».
 */
export async function reactionsDuMoment(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<ReactionDuMoment[]> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return [];
  const jour = jourParis(new Date(maintenant));
  const q = qui8(moi.id);
  const [proches, caches, noms, { parTheme }] = await Promise.all([
    prochesDe(supabase, moi.id).catch(enSilence("fil · mes proches", new Set<string>())),
    mesCaches(supabase, moi.id).catch(() => [] as string[]),
    listerLeSeau(supabase, dossierAimees(jour, m), { limite: 200 }).catch(() => [] as { nom: string; ms: number }[]),
    selectionDeLaMaison(supabase, m, maintenant),
  ]);
  const auFil = new Map(Object.values(parTheme).flatMap((l) => (l ?? []).map((v) => [v.id, v] as const)));
  const exclus = new Set([q, ...caches]);
  const qsProches = [...proches].filter((h) => h !== moi.id).map((h) => qui8(h));
  const autres = noms
    .map((e) => ({ q: e.nom.replace(/\.json$/, ""), ms: e.ms }))
    .filter((x) => /^[0-9a-f]{8}$/.test(x.q) && !qsProches.includes(x.q))
    .sort((a, b) => b.ms - a.ms)
    .map((x) => x.q);
  const qs = [...new Set([...qsProches, ...autres])].filter((x) => !exclus.has(x)).slice(0, REACTIONS_DU_MOMENT.lues);
  const fiches = await fichesAimeesRecentes(supabase, m, qs, jour);
  const trouvees = await Promise.all(
    fiches.map(async (f): Promise<ReactionDuMoment | null> => {
      if (f.h === moi.id || !(await reapparaitDansLesSalons(supabase, f.h).catch(() => false))) return null;
      for (const v of f.videos.filter((x) => auFil.has(x.id)).slice(0, REACTIONS_DU_MOMENT.parPersonne)) {
        const vue = await saFicheVue(supabase, m, v.id, f.q).catch(() => null);
        const r = (vue?.reactions ?? []).filter((x) => reactionDuFil(x.sorte)).sort((a, b) => b.le - a.le)[0];
        if (!r) continue;
        const [figurine, vivante] = await Promise.all([figurineDesSalles(supabase, f.h).catch(() => null), figurineVivante(supabase, f.h).catch(() => null)]);
        if (!figurine && !vivante) return null;
        const video = auFil.get(v.id)!;
        return { id: `${f.q}-${v.id}`, prenom: f.prenom, proche: proches.has(f.h), video: { id: video.id, titre: s(video.titre) }, t: r.t, cle: reactionDuFil(r.sorte)!.cle, le: r.le || v.le, figurine: figurine?.src ?? null, vivante };
      }
      return null;
    }),
  );
  const l = trouvees
    .filter((x): x is ReactionDuMoment => Boolean(x))
    .sort((a, b) => Number(b.proche) - Number(a.proche) || b.le - a.le)
    .slice(0, REACTIONS_DU_MOMENT.max);
  if (l.length) return l;
  // (30 novembre 2026, le propriétaire : « quand il n'y a aucune réaction de quiconque, laisse ma carte avec ma dernière
  // réaction personnelle, pour qu'il y ait quand même quelque chose ») — la mienne, des sept derniers jours
  const mienne = await maDerniereReaction(supabase, moi, m, q, maintenant).catch(() => null);
  return mienne ? [mienne] : [];
}

/** ☀️ Ma dernière réaction (sept jours) : ma carte, quand personne d'autre n'a réagi aujourd'hui. */
async function maDerniereReaction(supabase: Supabase, moi: Habitant, m: MaisonSalons, q: string, maintenant: number): Promise<ReactionDuMoment | null> {
  const a = await aimeesDesJours(supabase, m, q, maintenant);
  const chercher = selectionsDesJours(supabase, m);
  for (const v of (a?.videos ?? []).slice(0, REACTIONS_DU_MOMENT.parPersonne)) {
    const [vue, video] = await Promise.all([saFicheVue(supabase, m, v.id, q).catch(() => null), chercher(v.id, v.jour)]);
    const r = (vue?.reactions ?? []).filter((x) => reactionDuFil(x.sorte)).sort((x, y) => y.le - x.le)[0];
    if (!r || !video) continue;
    const [figurine, vivante] = await Promise.all([figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null)), figurineVivante(supabase, moi.id).catch(() => null)]);
    return { id: `${q}-${v.id}`, prenom: PHRASES_REACTIONS_DU_MOMENT.toi, proche: false, moi: true, video: { id: video.id, titre: s(video.titre) }, t: r.t, cle: reactionDuFil(r.sorte)!.cle, le: r.le || v.le, figurine: figurine?.src ?? null, vivante };
  }
  return null;
}

/** 🎞️ Le fil : les vidéos du jour de sa maison, dans l'ordre (`ordreDesVideos`), et les thèmes du filtre. */
/**
 * 👣 (les premiers pas, lot 3) Combien de personnes ont réagi à chaque vidéo aujourd'hui, dans sa maison (les fiches du
 * jour des 40 dernières : assez pour trouver la salle la plus pleine, sans tout relire).
 */
async function mondeParVideo(supabase: Supabase, m: MaisonSalons, jour: string): Promise<Map<string, number>> {
  const noms = await listerLeSeau(supabase, dossierAimees(jour, m), { limite: 200 }).catch(() => [] as { nom: string; ms: number }[]);
  const qs = noms
    .filter((e) => /^[0-9a-f]{8}\.json$/.test(e.nom))
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 40)
    .map((e) => e.nom.replace(/\.json$/, ""));
  const fiches = qs.length ? await fichesAimeesRecentes(supabase, m, qs, jour).catch(() => []) : [];
  const n = new Map<string, number>();
  for (const f of fiches) for (const v of new Set(f.videos.map((x) => x.id))) n.set(v, (n.get(v) ?? 0) + 1);
  return n;
}

export async function filDesVideos(supabase: Supabase, moi: Habitant, { premierJour = false }: { premierJour?: boolean } = {}): Promise<Resultat<{ fil?: FilVideos }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const [{ jour, parTheme }, passions, aimees, figurine, deMesChaines, angeDemon] = await Promise.all([
    selectionDeLaMaison(supabase, m),
    lirePassions(supabase, moi.id).catch(() => null),
    aimeesParMesProches(supabase, moi, m).catch(enSilence("fil · aimées par mes proches", {} as Record<string, string[]>)),
    figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null)),
    videosDeMesChaines(supabase, moi.id).catch(enSilence("fil · mes chaînes", [] as VideoTele[])),
    // 😇😈 (lot QS4) mon ange et mon démon assis, s'ils sont faits
    souvenu(`ange-demon:${moi.id}`, garde(10 * 60_000), () => monAngeEtMonDemon(supabase, moi.id)).catch(() => null),
  ]);
  // (🎯 phase 1 : les mêmes 40 vidéos pour toute la maison, dans un ordre à soi)
  const duJour = videosDuJour(parTheme);
  const mesPassions = (passions?.passions ?? []).filter((p) => (duJour[p]?.length ?? 0) > 0);
  // (🏅 lot T4 de `choisir-ses-themes.md` : les vidéos de ses chaînes — son équipe, ses idoles — de temps en temps, en plus ;
  // gardées comme « connues » huit jours, le temps d'y réagir, d'y choisir son camp)
  const themeParDefaut: IdTheme = passions?.passions?.[0] ?? "influ";
  const miennes: CarteVideo[] = deMesChaines.slice(0, FIL_VIDEOS.chaines.max * 2).map((v) => ({
    id: v.id,
    titre: s(v.titre),
    chaine: s(v.chaine),
    duree: Number(v.duree) || 0,
    ...(typeof v.vues === "number" ? { vues: v.vues } : {}),
    ...(v.publiee ? { publiee: v.publiee } : {}),
    ...(v.hauteur === true ? { hauteur: true as const } : {}),
    theme: (v.suivie && themeDeLaChaine(v.suivie.id)) || themeParDefaut,
    raison: { sorte: "chaine" as const, nom: v.suivie?.nom ?? s(v.chaine) },
  }));
  const ordre = glisserMesChaines(ordreDesVideos({ parTheme: duJour, passions: mesPassions, aimees }), miennes);
  // (👣 les premiers pas : le premier jour, sa première vidéo est celle où il y a le plus de monde)
  const cartes = premierJour ? laPlusPleineDabord(ordre, await mondeParVideo(supabase, m, jour).catch(() => new Map<string, number>())) : ordre;
  const glissees = cartes.filter((c) => c.raison.sorte === "chaine");
  if (glissees.length) {
    const maintenant = Date.now();
    await Promise.all(
      glissees.map(async (c) => {
        const deja = await lireJson<{ le?: number }>(supabase, cheminConnue(m, c.id)).catch(() => ({}) as { le?: number });
        if (Number(deja?.le) > maintenant - CONNUE_MS / 2) return;
        const { raison: _r, ...v } = c;
        void _r;
        await ecrireJson(supabase, cheminConnue(m, c.id), { ...v, le: maintenant }).catch(enSilence("fil · vidéo de ma chaîne", false));
      }),
    );
  }
  return { fil: { jour, themes: themesDuFiltre(cartes, mesPassions), cartes, moi: { figurine: figurine?.src ?? null, ...(angeDemon ? { angeDemon } : {}) } } };
}

/**
 * 👀 (S4, l'audit du 2 décembre 2026 : « après Passer, Découvrir dit "Le fil ne répond pas" ») le fil d'un visiteur
 * sans figurine : les vidéos du jour à regarder, sans rien de personne (ni réactions, ni salle, ni proches). La
 * sélection des moins de 18 ans : on ne sait pas encore son âge.
 */
export async function filDuVisiteur(supabase: Supabase): Promise<{ fil: FilVideos }> {
  const { jour, parTheme } = await selectionDeLaMaison(supabase, "jeunes");
  const cartes = ordreDesVideos({ parTheme: videosDuJour(parTheme), passions: [], aimees: {} });
  return { fil: { jour, themes: themesDuFiltre(cartes, []), cartes, moi: { figurine: null }, visiteur: true } };
}

/** Ce qui vit sur une vidéo : ceux qui l'ont vue avant lui, les mots dits à leur seconde, combien ont réagi, ses réactions. */
export async function detailsDeLaVideo(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ details?: DetailsVideo }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  const caches = await mesCaches(supabase, moi.id).catch(() => [] as string[]);
  const [{ avant, total }, ecrits, miennes, frise, pancartes, camps, duels, commentaires] = await Promise.all([
    spectateursDeLaVideo(supabase, moi, m, v.id, { exclus: new Set([q, ...caches]), places: FIL_VIDEOS.places }),
    ecritsDeLaVideo(supabase, moi, m, v.id).catch(() => []),
    mesReactionsVues(supabase, m, v.id, q).catch(() => []),
    // (⚡ phase 1, P2 : la frise des moments — les vraies réactions de la maison, sans ceux que je ne veux plus voir)
    friseDeLaVideo(supabase, m, v.id, new Set(caches)).catch(() => null),
    // (🪧 phase 1, P3 : les pancartes plantées à leur seconde)
    pancartesDeLaVideo(supabase, moi, m, v.id, { q, caches: new Set(caches) }).catch(enSilence("fil · pancartes", [])),
    // (⚖️ phase 1, P4 : les camps de son thème, en têtes)
    campsDeLaVideo(supabase, moi.id, m, { id: v.id, theme: themeDesCamps(v) }, { q, caches: new Set(caches) }).catch(enSilence("fil · camps", null)),
    // (⚔️ phase 2, D1-D2 : les duels éclair de la vidéo)
    duelsDeLaVideo(supabase, m, v.id, { q, caches: new Set(caches) }).catch(enSilence("fil · duels", [])),
    // (📺 lot R9 : les moments commentés — la vidéo s'arrête à leur seconde, leur figurine surgit)
    commentairesDeLaVideo(supabase, moi, m, v.id, { q, caches: new Set(caches) }).catch(enSilence("fil · commentaires", [])),
  ]);
  const cles = (l: { t: number; sorte: string; cote?: "ange" | "demon" }[]) => l.flatMap((r) => (reactionDuFil(r.sorte) ? [{ t: r.t, cle: reactionDuFil(r.sorte)!.cle, ...(r.cote ? { cote: r.cote } : {}) }] : []));
  const details: DetailsVideo = {
    id: v.id,
    avant: avant.map((a) => ({ cle: a.cle, prenom: a.prenom, figurine: a.figurine?.src ?? null, proche: a.proche, vu: a.vu, reactions: cles(a.reactions), ...(a.angeDemon ? { angeDemon: a.angeDemon } : {}) })),
    mots: ecrits
      .filter((e) => typeof e.t === "number")
      .slice(-FIL_VIDEOS.motsMontres)
      .map((e) => ({ id: e.id, q: e.q, prenom: e.prenom, texte: e.texte, t: e.t as number, le: e.le, moi: e.moi, proche: e.proche, figurine: e.figurine?.src ?? null, ...(e.cote && e.rush ? { cote: e.cote, rush: e.rush } : {}) })),
    reagi: total + (miennes.length ? 1 : 0),
    coms: ecrits.length,
    miennes: cles(miennes),
    ...(frise ? { frise } : {}),
    ...(pancartes.length ? { pancartes } : {}),
    ...(commentaires.length ? { commentaires } : {}),
    ...(camps ? { camps } : {}),
    ...(camps && duels.length ? { duels } : {}),
    ...(m === "jeunes" ? { jeunes: true as const } : {}),
  };
  return { details };
}

/** 😂 Réagir à cette seconde : gardé pour ceux qui viendront après (si « réapparaître » est allumé). */
export async function reagirAuFil(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ ok?: true; garde?: boolean }>> {
  const r = reactionDuFil(p.cle);
  if (!r) return { error: "Quelle réaction ?", statut: 400 };
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const t = Number(p.t);
  if (typeof p.t !== "number" || !Number.isFinite(t) || t < 0 || t > Math.max(v.duree, 0) + 5) return { error: "À quel moment de la vidéo ?", statut: 400 };
  const q = qui8(moi.id);
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_SALONS.exclu, statut: 403 };
  // (douze par minute au plus, une toutes les 0,7 s : sa fiche les garde)
  const miennes = await mesReactionsVues(supabase, m, v.id, q, maintenant).catch(() => []);
  const recentes = miennes.map((x) => x.le).filter((le) => maintenant - le < 60_000);
  if (recentes.length >= FIL_VIDEOS.reactionsParMinute || (recentes.length && maintenant - Math.max(...recentes) < FIL_VIDEOS.ecartReactionMs)) return { error: "Doucement 🙂 Une réaction à la fois.", statut: 429 };
  const prenom = s(await prenomDe(supabase, moi).catch(() => "")) || "Quelqu’un";
  // 😇😈 (lot AD4) faite par son ange ou son démon : seulement s'ils sont faits ; le même quota que les autres
  const voulu = p.cote === "ange" || p.cote === "demon" ? p.cote : null;
  const sesCotes = voulu ? await angeDemonDeQuelquun(supabase, moi.id).catch(() => null) : null;
  const cote = voulu && sesCotes ? voulu : undefined;
  const garde = await noterVuAuSalon(supabase, m, { video: v.id, t: Math.round(t * 10) / 10 }, { q, h: moi.id, prenom }, r.cle, undefined, maintenant, cote);
  // (⭐ les chaînes de la semaine : un ❤️ ou un 👏 compte pour la chaîne de la vidéo — seulement s'il est gardé)
  if (garde && !v.salleFigurine) await noterPourLesChaines(supabase, m, { q, h: moi.id, prenom }, v, r.cle, maintenant).catch(enSilence("fil · chaînes de la semaine", undefined));
  // (🛋️ lot FV2 : réagir, c'est entrer dans la salle ; ceux qui y sont la voient tout de suite)
  const ici = await assurerDedans(supabase, m, v.id, moi, q, maintenant).catch(enSilence("fil · entrer dans la salle", null));
  if (ici) await noterEvenement(supabase, m, v.id, { q, h: moi.id, ...ici }, { sorte: "reaction", reaction: r.cle, t: Math.round(t * 10) / 10, ...(cote && sesCotes ? { cote, rush: sesCotes[cote] } : {}) }, maintenant).catch(enSilence("fil · noter la réaction", undefined));
  // (🌡️ lot L4 : réagir à la même seconde qu'un autre de la salle, ça chauffe entre eux — le baromètre de Mes groupes)
  if (ici) await chaufferALaMemeSeconde(supabase, m, { id: v.id, theme: themeDesCamps(v) }, { q, h: moi.id, ...ici }, t, maintenant).catch(enSilence("fil · baromètre", undefined));
  compterApres(moi.id, v.id, ["reaction"]);
  return { ok: true, garde };
}

/**
 * 🪧 (phase 1, P3) La pancarte plantée à la seconde : `planter` (texte, t, accord), `effacer` (la mienne), `signaler` (de
 * qui). Planter, c'est aussi entrer dans la salle, comme réagir.
 */
export async function pancarteAuFil(supabase: Supabase, moi: Habitant, quoi: "planter" | "effacer" | "signaler", p: Record<string, unknown>, maintenant = Date.now()) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  if (quoi === "effacer") return effacerPancarte(supabase, m, v.id, q);
  if (quoi === "signaler") return signalerPancarte(supabase, m, v.id, { q, h: moi.id }, p.q, maintenant);
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_SALONS.exclu, statut: 403 };
  const [prenom, figurine] = await Promise.all([prenomDe(supabase, moi).catch(() => ""), figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null))]);
  const r = await planterPancarte(supabase, m, v, { q, h: moi.id, prenom: s(prenom) || "Quelqu’un", figurine: figurine?.src ?? null }, { texte: p.texte, t: p.t, accord: p.accord }, maintenant);
  if (r.pancarte) {
    const ici = await assurerDedans(supabase, m, v.id, moi, q, maintenant).catch(enSilence("fil · entrer dans la salle", null));
    // (🗂️ la partie 1 du 1er décembre, la cartouche du moment : ceux qui sont dans la salle la voient, avec sa seconde)
    if (ici) await noterEvenement(supabase, m, v.id, { q, h: moi.id, ...ici }, { sorte: "pancarte", texte: r.pancarte.texte, t: r.pancarte.t }, maintenant).catch(enSilence("fil · noter la pancarte", undefined));
  }
  return r;
}

/**
 * 📺 (lot R9) Commenter un moment de la vidéo : `commenter` (sorte, texte ou voix, gags, t), `effacer` (le mien),
 * `signaler` (de qui). Seulement une vidéo du fil de sa maison.
 */
export async function commentaireAuFil(supabase: Supabase, moi: Habitant, quoi: "commenter" | "effacer" | "signaler", p: Record<string, unknown>, maintenant = Date.now()) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  if (quoi === "effacer") return effacerCommentaire(supabase, m, v.id, q);
  if (quoi === "signaler") return signalerCommentaire(supabase, m, v.id, { q, h: moi.id }, p.q, maintenant);
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_SALONS.exclu, statut: 403 };
  const [prenom, figurine] = await Promise.all([prenomDe(supabase, moi).catch(() => ""), figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null))]);
  return commenterLaVideo(supabase, m, v, { q, h: moi.id, prenom: s(prenom) || "Quelqu’un", figurine: figurine?.src ?? null }, p, maintenant);
}

/** 🃏 (9 décembre 2026) Les moments commentés de ma maison, pour les cartes du fil (« Tout » et « 🎭 Figurines »). */
export async function momentsCommentesDuFil(supabase: Supabase, moi: Habitant, maintenant = Date.now()) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return { moments: [] };
  const caches = await mesCaches(supabase, moi.id).catch(() => [] as string[]);
  return { moments: await momentsCommentes(supabase, moi, m, { q: qui8(moi.id), caches: new Set(caches) }, maintenant).catch(enSilence("fil · moments commentés", [])) };
}

/** ⚖️ (phase 1, P4) Choisir son camp à la fin de la vidéo (ou le changer). */
export async function campAuFil(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  const [prenom, figurine] = await Promise.all([prenomDe(supabase, moi).catch(() => ""), figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null))]);
  const r = await choisirCamp(supabase, m, { id: v.id, theme: themeDesCamps(v), titre: v.titre }, { q, h: moi.id, prenom: s(prenom) || "Quelqu’un", figurine: figurine?.src ?? null }, p.camp, maintenant);
  if (!r.ok) return r;
  const caches = await mesCaches(supabase, moi.id).catch(() => [] as string[]);
  return { camps: await campsDeLaVideo(supabase, moi.id, m, { id: v.id, theme: themeDesCamps(v) }, { q, caches: new Set(caches) }) };
}

/**
 * ⚔️ (phase 2, D1-D2) Le duel éclair : `adversaire` (qui ClikMe propose ; `sauf` : ceux qu'on a passés), `lancer` (contre
 * lui, ou ouvert), `jouer` (son seul tour : 🪧 une pancarte ou ⏪ une preuve), `decliner` (« Pas aujourd'hui »).
 * ⚔️ (lot L2, `duel-direct.ts`) Quand les deux sont dans la salle de la vidéo, `lancer` le lance en direct ; `accepter`
 * (ses 20 s), `direct` (le duel et sa salle, là maintenant). Ce qui s'y passe (le défi, l'acceptation, un tour, une
 * traversée, un ❤️) est noté dans la salle : ceux qui y sont relisent le duel tout de suite.
 */
export async function duelAuFil(supabase: Supabase, moi: Habitant, quoi: "adversaire" | "lancer" | "jouer" | "decliner" | "salle" | "bouger" | "accord" | "accepter" | "direct" | "question" | "reponse", p: Record<string, unknown>, maintenant = Date.now()) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  const [prenom, figurine, caches] = await Promise.all([
    prenomDe(supabase, moi).catch(() => ""),
    figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null)),
    mesCaches(supabase, moi.id).catch(() => [] as string[]),
  ]);
  const qui = { q, h: moi.id, prenom: s(prenom) || "Quelqu’un", figurine: figurine?.src ?? null };
  const video = { id: v.id, titre: v.titre, theme: themeDesCamps(v), duree: v.duree };
  const prevenir = (h: string, notif: { titre: string; corps: string; url: string; tag: string }) => prevenirUnHabitantAppli(supabase, h, notif, "repondu");
  // (⚔️ lot L2 : en direct, la salle le sait tout de suite)
  const annoncer = (duel: unknown, quoiDuel: "defi" | "accepte" | "refuse" | "tour" | "bouge") =>
    typeof duel === "string" ? noterEvenement(supabase, m, v.id, qui, { sorte: "duel", duel, quoi: quoiDuel }, maintenant).catch(enSilence("fil · noter le duel", undefined)) : Promise.resolve();
  if (quoi === "adversaire") return adversaireDuDuel(supabase, m, v.id, qui, { sauf: Array.isArray(p.sauf) ? p.sauf.map(s).slice(0, 30) : [], caches: new Set(caches) }, maintenant);
  if (quoi === "decliner") {
    const r = await declinerDuel(supabase, m, v.id, qui, p.duel, maintenant);
    if (r.enDirect) await annoncer(p.duel, "refuse");
    return r;
  }
  if (quoi === "accord") return changerAccordDuel(supabase, m, v.id, qui, p.duel, p.oui, maintenant);
  // (🚶 lot D4 : la salle qui traverse, les ❤️)
  if (quoi === "salle") return salleDuDuel(supabase, m, v.id, p.duel, qui, new Set(caches), maintenant, { vivantes: p.vivantes === true });
  // (⚔️ `regarde` : la salle ouverte sous ses yeux — sinon, il lit le duel sans compter parmi ceux qui l'ont regardé)
  if (quoi === "direct") return duelEnDirect(supabase, m, v.id, qui, p.duel, new Set(caches), p.regarde !== false, maintenant);
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_SALONS.exclu, statut: 403 };
  if (quoi === "bouger") {
    const r = await bougerDansLaSalle(supabase, m, v.id, qui, { id: p.duel, cote: p.cote, coeur: p.coeur, mention: p.mention, pour: p.pour, moment: p.moment, reaction: p.reaction }, new Set(caches), maintenant);
    if (r.enDirect) await annoncer(p.duel, "bouge");
    return r;
  }
  // ❓ (R3b) une question de la salle à un joueur ; la réponse du joueur (une seule)
  if (quoi === "question") return questionAuDuel(supabase, m, video, qui, { id: p.duel, a: p.a, texte: p.texte }, new Set(caches), prevenir, maintenant);
  if (quoi === "reponse") return reponseAuDuel(supabase, m, video, qui, { id: p.duel, question: p.question, arme: p.arme, texte: p.texte, son: p.son, duree: p.duree }, new Set(caches), maintenant);
  if (quoi === "accepter") {
    const r = await accepterDuel(supabase, m, v.id, qui, { id: p.duel, accord: p.accord, cote: p.joueAvec }, maintenant);
    if (r.duel?.direct) await annoncer(r.duel.id, "accepte");
    // (🌡️ lot L4 : un duel, le geste qui chauffe le plus — celui qui l'accepte le note ici, celui qui l'a lancé quand il
    // joue son tour : il compte ainsi des deux côtés)
    const lui = r.duel ? (r.duel.a.moi ? r.duel.b : r.duel.a) : null;
    if (lui) await noterGesteBande(supabase, qui, lui, "duel", { th: video.theme, maintenant });
    return r;
  }
  if (quoi === "lancer") {
    // (⚔️ les deux sont dans la salle : le duel se joue tout de suite, devant elle)
    const contre = s(p.contre);
    const dedans = contre && p.ouvert !== true ? await clesDedans(supabase, dossierSalle(m, v.id), maintenant - FIL_PRESENCE.fraisMs).catch(() => [] as string[]) : [];
    const direct = dedans.includes(q) && dedans.includes(contre);
    const r = await lancerDuel(supabase, m, video, qui, { contre: p.contre, ouvert: p.ouvert, t: typeof p.t === "number" ? p.t : null, accord: p.accord, direct, cote: p.joueAvec }, prevenir, maintenant);
    if (r.duel?.direct) await annoncer(r.duel.id, "defi");
    return r;
  }
  const r = await jouerTourDuel(supabase, m, video, qui, { id: p.duel, arme: p.arme, texte: p.texte, t: p.t, son: p.son, duree: p.duree, accord: p.accord, cote: p.joueAvec }, prevenir, maintenant);
  if (r.duel?.direct) await annoncer(r.duel.id, "tour");
  const contreQui = r.duel ? (r.duel.a.moi ? r.duel.b : r.duel.a) : null;
  if (contreQui) await noterGesteBande(supabase, qui, contreQui, "duel", { th: video.theme, maintenant });
  return r;
}

/** ⚔️ (phase 3, lot E2) Les débats terminés hier, sur une vidéo que j'ai vue : la carte « ⚔️ Débat terminé » du fil. */
export async function debatsDuFil(supabase: Supabase, moi: Habitant, maintenant = Date.now()) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return [];
  const [prenom, figurine, caches] = await Promise.all([
    prenomDe(supabase, moi).catch(() => ""),
    figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null)),
    mesCaches(supabase, moi.id).catch(() => [] as string[]),
  ]);
  return debatsTermines(supabase, m, { q: qui8(moi.id), h: moi.id, prenom: s(prenom) || "Quelqu’un", figurine: figurine?.src ?? null }, new Set(caches), maintenant);
}

/** ⚔️ (lot D3c de « Découvrir simplifié ») le duel du moment : la carte « ⚔️ Le duel du moment » du fil. */
export async function duelDuMomentDuFil(supabase: Supabase, moi: Habitant, maintenant = Date.now()) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return null;
  const caches = await mesCaches(supabase, moi.id).catch(() => [] as string[]);
  return duelDuMoment(supabase, m, { q: qui8(moi.id), h: moi.id, prenom: "", figurine: null }, new Set(caches), maintenant);
}

/** ⭐ (phase 3, lot E3) « Mes moments forts » dans Ma maison : mes épisodes, rangés par paire. À moi seul. */
export async function mesEpisodesDuFil(supabase: Supabase, moi: Habitant, maintenant = Date.now()) {
  const [prenom, figurine, caches] = await Promise.all([
    prenomDe(supabase, moi).catch(() => ""),
    figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null)),
    mesCaches(supabase, moi.id).catch(() => [] as string[]),
  ]);
  return mesEpisodes(supabase, { q: qui8(moi.id), h: moi.id, prenom: s(prenom) || "Quelqu’un", figurine: figurine?.src ?? null }, new Set(caches), maintenant);
}

/** ✍️ Dire un mot pendant la vidéo : dans sa discussion (🌍), à sa seconde. */
export async function direAuFil(supabase: Supabase, moi: Habitant, p: Record<string, unknown>) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const r = await publierEcrit(supabase, moi, { id: v.id, texte: p.texte, accord: p.accord, ...(typeof p.t === "number" ? { t: p.t } : {}), ...(p.cote === "ange" || p.cote === "demon" ? { cote: p.cote } : {}) });
  // (🛋️ lot FV2 : dire un mot, c'est entrer dans la salle ; ceux qui y sont le lisent tout de suite)
  if (r.ecrit) {
    const q = qui8(moi.id);
    const ici = await assurerDedans(supabase, m, v.id, moi, q).catch(enSilence("fil · entrer dans la salle", null));
    // (🗂️ la partie 1 du 1er décembre, la cartouche du moment : le mot porte sa seconde, pour « ⏪ » dans la salle)
    const t = typeof r.ecrit.t === "number" && Number.isFinite(r.ecrit.t) && r.ecrit.t >= 0 ? r.ecrit.t : null;
    // (😇😈 lot AD4b : dit par son ange ou son démon, avec son rush)
    const cote = r.ecrit.cote && r.ecrit.rush ? { cote: r.ecrit.cote, rush: r.ecrit.rush } : {};
    if (ici) await noterEvenement(supabase, m, v.id, { q, h: moi.id, ...ici }, { sorte: "mot", texte: r.ecrit.texte, ...(t !== null ? { t } : {}), ...cote }).catch(enSilence("fil · noter le mot", undefined));
    compterApres(moi.id, v.id, ["ecrit"]);
  }
  return r;
}

// ═══ 🛋️ LA SALLE DE LA VIDÉO, EN DIRECT (lot FV2) ═══
// `decouvrir/fil-salles/<maison>/<vidéo>/` :
//   · `regardent/<q>.json` = { h, le } : il la regarde (redit toutes les 12 s tant qu'elle joue sur son écran) ;
//   · `dedans/<q>.json` = { h, prenom, figurine, depuis, le } : il est entré dans la salle ;
//   · `direct/<ms>-<q>-<hasard>.json` : ce qui vient de s'y passer (une réaction, un mot), gardé deux minutes.
// Présent : sa fiche a moins de 35 s (la date que le seau garde ; comme les salons ouverts).
const dossierSalle = (m: MaisonSalons, video: string) => `decouvrir/fil-salles/${m}/${video}`;
// (🛋️ 2 décembre 2026, lot S5 : dans les tables `clik_salle_presence` et `clik_salle_evenements` dès que la migration est
// appliquée — `salle-direct-serveur.ts` ; les fichiers ci-dessus en attendant)

/** Il est dans la salle (sa fiche, écrite une fois : son prénom et sa figurine, gardés pour ce qu'il y fait). */
async function assurerDedans(supabase: Supabase, m: MaisonSalons, video: string, moi: Habitant, q: string, maintenant = Date.now()): Promise<{ prenom: string; figurine: string | null }> {
  const lieu = dossierSalle(m, video);
  const f = await saFicheDedans(supabase, lieu, q).catch(() => ({}) as FicheDedans);
  const deja = s(f.h) === moi.id && Number(f.le) > maintenant - FIL_PRESENCE.fraisMs;
  const prenom = deja && s(f.prenom) ? s(f.prenom) : s(await prenomDe(supabase, moi).catch(() => "")) || "Quelqu’un";
  const figurine = deja && f.figurine !== undefined ? (f.figurine ?? null) : ((await figurineDesSalles(supabase, moi.id).catch(enSilence("fil · mon Mini-moi", null)))?.src ?? null);
  await noterDedans(supabase, lieu, q, { h: moi.id, prenom, figurine, depuis: deja ? Number(f.depuis) || maintenant : maintenant, le: maintenant });
  // (📡 il vient d'entrer : ceux de la salle le voient tout de suite)
  if (!deja) pinger(lieu);
  return { prenom, figurine };
}

/**
 * 🌡️ (lot L4, `bande-serveur.ts`) Ceux de la salle qui ont réagi à la même seconde de la vidéo que moi (à 1,5 s près, ces
 * deux dernières minutes) : un rire partagé avec chacun (trois au plus).
 */
async function chaufferALaMemeSeconde(supabase: Supabase, m: MaisonSalons, v: { id: string; theme: string }, moi: { q: string; h: string; prenom: string; figurine: string | null }, t: number, maintenant = Date.now()): Promise<void> {
  const evts = await evenementsDepuis(supabase, dossierSalle(m, v.id), maintenant - FIL_PRESENCE.evenementsMs, maintenant - FIL_PRESENCE.evenementsMs, 80);
  const avec = new Map<string, { q: string; prenom?: string; figurine?: string | null }>();
  for (const e of evts) {
    const q = s(e.f.q);
    if (!q || q === moi.q || e.f.sorte !== "reaction" || typeof e.f.t !== "number" || Math.abs(e.f.t - t) > BAROMETRE.memeSecondeS) continue;
    avec.set(q, { q, prenom: s(e.f.prenom), figurine: e.f.figurine ?? null });
  }
  await Promise.all([...avec.values()].slice(0, 3).map((a) => noterGesteBande(supabase, moi, a, "rire", { th: v.theme, maintenant })));
}

/** 😇😈 (lot AD4) le rush d'un côté, relu d'un évènement de la salle : seulement des adresses https */
function rushDUnCote(x: unknown): RushDUnCote | null {
  const o = x && typeof x === "object" ? (x as Record<string, { video?: unknown } | undefined>) : null;
  const lien = (y: { video?: unknown } | undefined) => (y && typeof y.video === "string" && /^https?:\/\//.test(y.video) ? { video: y.video, vert: true as const } : null);
  const calme = lien(o?.calme);
  if (!calme) return null;
  const bouche = lien(o?.bouche);
  return { calme, ...(bouche ? { bouche } : {}) };
}

async function noterEvenement(
  supabase: Supabase,
  m: MaisonSalons,
  video: string,
  qui: { q: string; h: string; prenom: string; figurine: string | null },
  corps:
    | { sorte: "reaction"; reaction: string; t?: number; cote?: "ange" | "demon"; rush?: RushDUnCote }
    | { sorte: "mot"; texte: string; t?: number; cote?: "ange" | "demon"; rush?: RushDUnCote }
    | { sorte: "pancarte"; texte: string; t: number }
    | { sorte: "geste"; geste: string; a: string; aPrenom: string }
    | { sorte: "duel"; duel: string; quoi: string },
  maintenant = Date.now(),
): Promise<void> {
  const id = `${maintenant}-${qui.q}-${randomBytes(3).toString("hex")}`;
  await noterEvenementIci(supabase, dossierSalle(m, video), id, { q: qui.q, h: qui.h, prenom: qui.prenom, figurine: qui.figurine, ...corps, le: maintenant });
  pinger(dossierSalle(m, video));
}

/** 👀 Il la regarde (la vidéo joue sur son écran) ; s'il était dans la salle, il y reste. */
export async function regarderLaVideo(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ salle?: SalleVue }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  const { dedans, regarde: avant } = await maPresence(supabase, dossierSalle(m, v.id), q).catch(() => ({ dedans: {} as FicheDedans, regarde: {} as { h?: string; le?: number } }));
  // (🔁 30 novembre 2026, le soir, le propriétaire : « deux comptes sur la même chanson : je suis seul, l'autre n'apparaît
  // pas » et « Entre dans la salle pour jouer » alors qu'il y est — un battement perdu (le réseau, une fonction qui se
  // réveille) et sa fiche passait les 35 s : le serveur le sortait pour de bon, son écran le montrait encore dedans.
  // Son téléphone dit maintenant qu'il y est (`dedans`) : il y est remis, au battement suivant)
  const ilYEst = s(dedans.h) === moi.id && Number(dedans.le) > maintenant - FIL_PRESENCE.fraisMs;
  if (ilYEst || (p.dedans === true && !(await exclusion(supabase, q, maintenant)))) await assurerDedans(supabase, m, v.id, moi, q, maintenant);
  else await noterRegarde(supabase, dossierSalle(m, v.id), q, moi.id, maintenant);
  // (📊 une vue : le deuxième « je regarde » d'affilée, soit au moins 12 s sur la vidéo)
  if (s(avant.h) === moi.id && Number(avant.le) > maintenant - FIL_PRESENCE.fraisMs) compterApres(moi.id, v.id, ["vue"]);
  return laSalle(supabase, moi, m, v.id, 0, maintenant);
}

/** 🚪 Il entre dans la salle (il l'a dépliée) : sa figurine s'assoit, ceux qui y sont la voient. */
export async function entrerDansLaSalle(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ salle?: SalleVue }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_FIL_VIDEOS.exclu, statut: 403 };
  await assurerDedans(supabase, m, v.id, moi, q, maintenant);
  compterApres(moi.id, v.id, ["deplie"]);
  return laSalle(supabase, moi, m, v.id, 0, maintenant);
}

/** 👋 Il s'en va (une autre vidéo, l'appli en arrière-plan) : il n'est plus ni dans la salle, ni compté. */
export async function sortirDeLaSalle(supabase: Supabase, moi: Habitant, p: Record<string, unknown>): Promise<Resultat<{ ok?: true }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const id = s(p.id);
  if (!ID_VIDEO.test(id)) return { error: "Quelle vidéo ?", statut: 400 };
  const q = qui8(moi.id);
  await noterSorti(supabase, dossierSalle(m, id), q);
  pinger(dossierSalle(m, id));
  return { ok: true };
}

/** 🛋️ La salle, là maintenant : qui y est, combien la regardent sans entrer, ce qui s'y est passé depuis `depuis`. */
export async function salleDeLaVideo(supabase: Supabase, moi: Habitant, id: unknown, depuis: unknown, maintenant = Date.now()): Promise<Resultat<{ salle?: SalleVue }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  return laSalle(supabase, moi, m, v.id, Number(depuis) || 0, maintenant);
}

async function laSalle(supabase: Supabase, moi: Habitant, m: MaisonSalons, video: string, depuis: number, maintenant: number): Promise<{ salle: SalleVue }> {
  const q = qui8(moi.id);
  const d = dossierSalle(m, video);
  const apres = maintenant - FIL_PRESENCE.fraisMs;
  // (🛋️ lot S5 : deux requêtes à la base, au lieu de trois listes et des dizaines de fichiers)
  const [ici, direct, caches, proches] = await Promise.all([
    presences(supabase, d, apres).catch(enSilence("fil · la salle", { regardent: [], dedans: [] } as Presences)),
    evenementsDepuis(supabase, d, Math.max(depuis, maintenant - FIL_PRESENCE.evenementsMs), maintenant - FIL_PRESENCE.evenementsMs).catch(enSilence("fil · ce qui s'est passé", [] as { id: string; f: FicheEvenement }[])),
    mesCaches(supabase, moi.id).catch(() => [] as string[]),
    // (🚦 3 décembre 2026 : deux fichiers du Storage à chaque pouls de 4 s — ses proches ne changent presque jamais : une minute)
    souvenu(`proches-salle:${moi.id}`, garde(60_000), () => prochesDe(supabase, moi.id)).catch(enSilence("fil · mes proches", new Set<string>())),
  ]);
  const cachesQ = new Set(caches);
  const dedansFrais = ici.dedans.map((e) => e.q);
  const moiDedans = dedansFrais.includes(q);
  const presents: PresentFil[] = ici.dedans
    .filter((e) => e.q !== q && !cachesQ.has(e.q) && s(e.fiche.h))
    .slice(0, 24)
    .sort((a, b) => Number(proches.has(s(b.fiche.h))) - Number(proches.has(s(a.fiche.h))) || Number(a.fiche.depuis) - Number(b.fiche.depuis))
    .map(({ q: x, fiche: f }) => ({ cle: x, prenom: s(f.prenom) || "Quelqu’un", figurine: typeof f.figurine === "string" ? f.figurine : null, proche: proches.has(s(f.h)) }));
  // (ceux qui la regardent sans être entrés : comptés, jamais nommés ; ceux qu'il ne veut plus voir aussi, sans nom)
  const tousDedans = new Set(dedansFrais);
  const nRegardent = ici.regardent.filter((e) => e.q !== q && !tousDedans.has(e.q)).length;
  // (ce qui s'est passé : depuis `depuis`, pas le mien, pas ceux qu'il ne veut plus voir)
  const lus = direct.filter(({ id }) => {
    const x = ID_EVENEMENT.exec(id);
    return x && x[2] !== q && !cachesQ.has(x[2]);
  }).slice(-20);
  // (⚔️ lot L2 : le duel en direct de la salle — sa dernière annonce, la mienne comprise ; celui qui arrive le voit aussi)
  const annonceDuel = [...direct].reverse().find(({ id, f }) => f.sorte === "duel" && /^[a-z0-9]{12}$/.test(s(f.duel)) && !cachesQ.has(ID_EVENEMENT.exec(id)?.[2] ?? ""));
  const duelDirect = annonceDuel && s(annonceDuel.f.quoi) !== "refuse" ? s(annonceDuel.f.duel) : undefined;
  const evenements: EvenementFil[] = lus.flatMap(({ id, f }): EvenementFil[] => {
    const base = { id, cle: s(f.q), prenom: s(f.prenom) || "Quelqu’un", figurine: typeof f.figurine === "string" ? f.figurine : null, proche: proches.has(s(f.h)), le: Number(f.le) || 0 };
    const r = reactionDuFil(f.reaction);
    // (🛋️ lot L1 : la seconde de la vidéo où il a réagi — « au même moment », « ça divise »)
    const t = typeof f.t === "number" && Number.isFinite(f.t) && f.t >= 0 ? f.t : null;
    if (f.sorte === "reaction" && r) {
      // 😇😈 (lot AD4) son ange ou son démon, avec son rush (adresses signées un jour)
      const cote = f.cote === "ange" || f.cote === "demon" ? f.cote : null;
      const rush = cote ? rushDUnCote(f.rush) : null;
      return [{ ...base, sorte: "reaction", reaction: r.cle, ...(t !== null ? { t } : {}), ...(cote && rush ? { cote, rush } : {}) }];
    }
    if (f.sorte === "mot" && s(f.texte)) {
      // 😇😈 (lot AD4b) dit par son ange ou son démon
      const cote = f.cote === "ange" || f.cote === "demon" ? f.cote : null;
      const rush = cote ? rushDUnCote(f.rush) : null;
      return [{ ...base, sorte: "mot", texte: s(f.texte), ...(t !== null ? { t } : {}), ...(cote && rush ? { cote, rush } : {}) }];
    }
    // (🗂️ la partie 1 du 1er décembre : une pancarte plantée par quelqu'un de la salle, à sa seconde)
    if (f.sorte === "pancarte" && s(f.texte) && t !== null) return [{ ...base, sorte: "pancarte", texte: s(f.texte), t }];
    // (🪪 lot FV7 : un geste vers quelqu'un de la salle — pas vers ceux qu'il ne veut plus voir)
    const g = gesteDuFil(f.geste);
    if (f.sorte === "geste" && g && s(f.a) && !cachesQ.has(s(f.a))) return [{ ...base, sorte: "geste", geste: g.cle, a: s(f.a), aPrenom: s(f.aPrenom) || "Quelqu’un", ...(s(f.a) === q ? { aMoi: true as const } : {}) }];
    if (f.sorte === "duel" && /^[a-z0-9]{12}$/.test(s(f.duel))) return [{ ...base, sorte: "duel", duel: s(f.duel), quoi: s(f.quoi) }];
    return [];
  });
  // (🎮 lot FV9 : le jeu en cours dans la salle — pas celui de quelqu'un qu'il ne veut plus voir)
  const jeu = await jeuDuLieu(supabase, d, presentDansLaSalle(supabase, m, video), caches, maintenant, q).catch(() => null);
  return { salle: { id: video, dedans: presents, regardent: nRegardent, moi: moiDedans, cle: q, evenements, maintenant, jeu, canal: canalDe(d), ...(duelDirect ? { duelDirect } : {}) } };
}

// ═══ 🎮 LES JEUX DANS LA SALLE (lot FV9, 29 novembre 2026) ═══
// Les jeux des salons (`jeux-salon-serveur.ts`) dans la salle d'une vidéo du fil : la salle est un lieu de jeu, rangé avec
// elle (`decouvrir/fil-salles/<maison>/<vidéo>/jeu.json`, `jeux/`, `jeux-lances/`). Jouent ceux qui sont dans la salle
// (leur fiche « dedans », fraîche). Les mêmes règles : un seul jeu à la fois, pas deux défis à la même personne dans
// l'heure, ce qui s'écrit est relu, comme ce qu'on dit au fil — sauf qu'ici la vidéo ne change jamais : un jeu de chaque
// sorte par personne (un 🙋, un 🎯), au lieu d'un seul.
const presentDansLaSalle =
  (supabase: Supabase, m: MaisonSalons, video: string) =>
  async (q: string): Promise<{ h?: string; prenom?: string }> => {
    const f = await saFicheDedans(supabase, dossierSalle(m, video), q).catch(() => ({}) as FicheDedans);
    return { h: s(f.h), prenom: s(f.prenom) };
  };

/** La salle de cette vidéo comme lieu de jeu : il faut y être (entré, pas exclu). */
async function lieuDeJeuDuFil(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant: number): Promise<Resultat<{ lieu?: LieuDeJeu; video?: string }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_FIL_VIDEOS.exclu, statut: 403 };
  const d = dossierSalle(m, v.id);
  const presents = await clesDedans(supabase, d, maintenant - FIL_PRESENCE.fraisMs);
  if (!presents.includes(q)) return { error: PHRASES_FIL_VIDEOS.entrerPourJouer, statut: 409 };
  return { lieu: { dossier: d, q, presents, relu: true, presentDe: presentDansLaSalle(supabase, m, v.id), parSorte: true }, video: v.id };
}

/**
 * 🎮 Un geste de jeu dans la salle : `quoi` = « lancer » (`sorte` accord | defi, `texte`, et pour un défi `a`, `quand`,
 * `reste`), « voter » (`jeu`, `v`), « pas-maintenant » (`jeu`), « temoigner » (`jeu`, `v`).
 */
export async function jouerDansLaSalle(supabase: Supabase, moi: Habitant, quoi: "lancer" | "voter" | "pas-maintenant" | "temoigner", p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ jeu?: JeuVu }>> {
  const r = await lieuDeJeuDuFil(supabase, moi, p, maintenant);
  if (r.error || !r.lieu || !r.video) return { error: r.error, statut: r.statut };
  if (quoi === "lancer") return lancerJeuIci(supabase, moi, r.lieu, { ...p, video: r.video }, maintenant);
  if (quoi === "voter") return voterIci(supabase, r.lieu, p, maintenant);
  if (quoi === "pas-maintenant") return pasMaintenantIci(supabase, r.lieu, p, maintenant);
  return temoignerIci(supabase, r.lieu, p, maintenant);
}

// ═══ 🪪 LA FICHE D'UNE FIGURINE DE LA SALLE (lot FV7) ═══
// Toucher une figurine de la salle ouvre sa fiche, comme dans les salons ouverts. Elle ne vaut que pour quelqu'un qu'on
// voit dans cette salle : là maintenant (sa fiche « dedans », fraîche), ou qui a vu la vidéo plus tôt (sept jours, ses
// réactions, « réapparaître » allumé). Jamais pour ceux qu'il ne veut plus voir.
type Quelquun = { h: string; prenom: string; figurine: string | null; la: boolean; vu?: number };
const CLE_Q = /^[A-Za-z0-9_-]{4,16}$/;
const PLUS_LA: Resultat = { error: "Cette personne n’est plus dans la salle.", statut: 404 };

/** (`sansFigurine` : la fiche — l'écran a déjà sa figurine ; on ne la recalcule pas, elle arrive plus vite) */
async function quelquunDeLaSalle(supabase: Supabase, m: MaisonSalons, video: string, q: string, maintenant: number, o: { sansFigurine?: boolean } = {}): Promise<Quelquun | null> {
  if (!CLE_Q.test(q)) return null;
  type Vue = { h?: string; prenom?: string; vu?: number; reactions?: unknown[] };
  // (⚡ 30 novembre 2026, « les autres infos n'arrivent que 10 ou 20 secondes plus tard » : les deux lectures ensemble)
  const [f, v] = await Promise.all([
    saFicheDedans(supabase, dossierSalle(m, video), q).catch(() => ({}) as FicheDedans),
    lireJson<Vue>(supabase, `decouvrir/salons-vus/${m}/${video}/${q}.json`).catch(() => ({}) as Vue),
  ]);
  if (s(f.h) && Number(f.le) > maintenant - FIL_PRESENCE.fraisMs) return { h: s(f.h), prenom: s(f.prenom) || "Quelqu’un", figurine: typeof f.figurine === "string" ? f.figurine : null, la: true };
  const h = s(v.h);
  if (!h || !(Number(v.vu) > maintenant - SPECTATEURS_AVANT.jours * 86_400_000) || !Array.isArray(v.reactions) || !v.reactions.length) return null;
  if (!(await reapparaitDansLesSalons(supabase, h))) return null;
  if (o.sansFigurine) return { h, prenom: s(v.prenom) || "Quelqu’un", figurine: null, la: false, vu: Number(v.vu) };
  const figurine = await figurineDesSalles(supabase, h).catch(() => null);
  if (!figurine) return null;
  return { h, prenom: s(v.prenom) || "Quelqu’un", figurine: figurine.src, la: false, vu: Number(v.vu) };
}

/**
 * 🎭 (30 novembre 2026, le soir, le propriétaire : « les têtes des autres figurines ne changent pas » ; « OK fais le ») La
 * figurine vivante de quelqu'un de la salle — là maintenant, ou qui l'a vue avant (comme sa fiche) — pour que sa tête
 * prenne l'émotion quand il réagit, comme dans les salons ; sinon `null` (son image, telle quelle).
 */
export async function vivanteDansLaSalle(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ vivante?: FigurineVivante | null }>> {
  const r = await dansLaSalle(supabase, moi, p, maintenant, { sansFigurine: true });
  if (r.error || !r.x) return { error: r.error, statut: r.statut };
  return { vivante: await figurineVivante(supabase, r.x.h).catch(() => null) };
}

/** La salle de cette vidéo, et quelqu'un qu'il y voit (ni lui-même, ni quelqu'un qu'il ne veut plus voir). */
async function dansLaSalle(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant: number, o: { sansFigurine?: boolean } = {}): Promise<Resultat<{ m?: MaisonSalons; video?: string; q?: string; x?: Quelquun }>> {
  const q = s(p.q ?? p.a);
  if (!CLE_Q.test(q) || q === qui8(moi.id)) return { error: "Qui ?", statut: 400 };
  // (⚡ ce qui ne dépend de rien part ensemble)
  const [m, caches] = await Promise.all([maisonDeMoi(supabase, moi.id), mesCaches(supabase, moi.id).catch(() => [] as string[])]);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  if (caches.includes(q)) return PLUS_LA;
  const x = await quelquunDeLaSalle(supabase, m, v.id, q, maintenant, o);
  return x ? { m, video: v.id, q, x } : PLUS_LA;
}

/** 🪪 Sa fiche : prénom et figurine, ses passions, sa maison si elle est ouverte à tous, son bonjour, « c'est ton proche ». */
export async function ficheDansLaSalle(supabase: Supabase, moi: Habitant, id: unknown, q: unknown, maintenant = Date.now()): Promise<Resultat<{ fiche?: FicheFil }>> {
  // (⚡ ses proches, lus pendant qu'on cherche qui c'est ; sa figurine, l'écran l'a déjà)
  const prochesP = prochesDe(supabase, moi.id).catch(enSilence("fil · mes proches", new Set<string>()));
  const r = await dansLaSalle(supabase, moi, { id, q }, maintenant, { sansFigurine: true });
  if (r.error || !r.x || !r.q) return { error: r.error, statut: r.statut, ...(r.age ? { age: true as const } : {}) };
  const { x } = r;
  const [profil, bonjour, proches] = await Promise.all([
    sonProfilDeSalon(supabase, x.h).catch(() => ({}) as { passions?: string[]; maison?: string }),
    bonjourDe(supabase, x.h).catch(() => null),
    prochesP,
  ]);
  const proche = proches.has(x.h);
  return {
    fiche: {
      cle: r.q,
      prenom: x.prenom,
      figurine: x.figurine,
      la: x.la,
      ...(x.vu ? { vu: x.vu } : {}),
      ...(profil.passions?.length ? { passions: profil.passions } : {}),
      ...(profil.maison ? { maison: profil.maison } : {}),
      ...(bonjour ? { bonjour: bonjour.src } : {}),
      ...(proche ? { proche: true as const, ecrire: cleProfil(x.h) } : {}),
    },
  };
}

/** 👋 Un geste vers quelqu'un qui est là maintenant (faire un geste, c'est entrer) : ceux de la salle le voient. */
export async function gesteDansLaSalle(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ ok?: true }>> {
  const g = gesteDuFil(p.cle);
  if (!g) return { error: "Quel geste ?", statut: 400 };
  const qMoi = qui8(moi.id);
  if (await exclusion(supabase, qMoi, maintenant)) return { error: PHRASES_FIL_VIDEOS.exclu, statut: 403 };
  const r = await dansLaSalle(supabase, moi, p, maintenant);
  if (r.error || !r.x || !r.q || !r.m || !r.video) return { error: r.error, statut: r.statut, ...(r.age ? { age: true as const } : {}) };
  if (!r.x.la) return gesteEnDiffere(supabase, moi, qMoi, { q: r.q, h: r.x.h }, r.video, g, maintenant);
  // (douze par minute au plus, un toutes les 0,7 s : ce qu'il a fait dans la salle, la dernière minute)
  const miens = (await evenementsDepuis(supabase, dossierSalle(r.m, r.video), maintenant - 60_000, maintenant - FIL_PRESENCE.evenementsMs, 200))
    .map((e) => ID_EVENEMENT.exec(e.id))
    .filter((x) => x && x[2] === qMoi)
    .map((x) => Number(x![1]));
  if (miens.length >= GESTES_PAR_MINUTE || (miens.length && maintenant - Math.max(...miens) < FIL_VIDEOS.ecartReactionMs)) return { error: "Doucement 🙂 Un geste à la fois.", statut: 429 };
  const ici = await assurerDedans(supabase, r.m, r.video, moi, qMoi, maintenant);
  await noterEvenement(supabase, r.m, r.video, { q: qMoi, h: moi.id, ...ici }, { sorte: "geste", geste: g.cle, a: r.q, aPrenom: r.x.prenom }, maintenant);
  // (🌡️ lot L4 : un geste à quelqu'un de la salle chauffe un peu)
  await noterGesteBande(supabase, { q: qMoi, h: moi.id, ...ici }, { q: r.q, prenom: r.x.prenom, figurine: r.x.figurine ?? null }, "geste", { maintenant });
  return { ok: true };
}

/**
 * 👋 (4 décembre 2026, le propriétaire : « quand j'appuie sur une figurine dans un salon, je ne peux pas faire coucou,
 * bravo ou rire ») un geste vers quelqu'un qui a vu la vidéo mais n'est plus dans la salle : il le reçoit en notification
 * (« 👋 Léa t'a fait coucou »), qui ouvre Découvrir. Un geste par personne et par vidéo, toutes les six heures au plus
 * (retenu par ce serveur seulement : rien n'est écrit) ; ses réglages de notifications décident s'il le reçoit.
 */
const GESTES_DIFFERES = new Map<string, number>();
const GESTE_DIFFERE_MS = 6 * 3_600_000;
async function gesteEnDiffere(supabase: Supabase, moi: Habitant, qMoi: string, a: { q: string; h: string }, video: string, g: { cle: string; e: string; nom: string }, maintenant: number): Promise<Resultat<{ ok?: true; plusTard?: true }>> {
  const cle = `${qMoi}>${a.q}>${video}`;
  const avant = GESTES_DIFFERES.get(cle);
  if (avant && maintenant - avant < GESTE_DIFFERE_MS) return { error: PHRASES_FIL_VIDEOS.gesteDejaEnvoye, statut: 429 };
  if (GESTES_DIFFERES.size > 5000) GESTES_DIFFERES.clear();
  GESTES_DIFFERES.set(cle, maintenant);
  const prenom = s(await prenomDe(supabase, moi).catch(() => "")) || "Quelqu’un";
  await prevenirUnHabitantAppli(supabase, a.h, { titre: PHRASES_FIL_VIDEOS.gesteDiffereTitre(prenom, g.e, g.cle), corps: PHRASES_FIL_VIDEOS.gesteDiffereCorps, url: "/collection#decouvrir", tag: `geste-${qMoi}-${video}` }, "repondu").catch(() => "rien");
  return { ok: true, plusTard: true };
}

/** 👯 « Ajouter en proche » depuis sa fiche : comme dans les salons (« Léa (le fil des vidéos) veut t'ajouter en proche »). */
export async function procheDepuisLaSalle(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()) {
  const r = await dansLaSalle(supabase, moi, p, maintenant);
  if (r.error || !r.x || !r.q) return { error: r.error, statut: r.statut, ...(r.age ? { age: true as const } : {}) };
  return demanderProcheA(supabase, moi, { h: r.x.h, q: r.q, ou: PHRASES_FIL_VIDEOS.ouOnSestVus });
}

/** 🚩 Le signaler : comme dans les salons (trois personnes en une heure, et il quitte les salles et les salons 24 h). */
export async function signalerDansLaSalle(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ exclu?: boolean }>> {
  const r = await dansLaSalle(supabase, moi, p, maintenant);
  if (r.error || !r.x || !r.q || !r.m || !r.video) return { error: r.error, statut: r.statut, ...(r.age ? { age: true as const } : {}) };
  const motif = MOTIFS_SIGNALEMENT.find((x) => x === p.motif) ?? MOTIFS_SIGNALEMENT[3];
  const { exclu } = await signalerHorsSalon(supabase, moi, { cible: { q: r.q, h: r.x.h, prenom: r.x.prenom }, salon: `fil:${r.video}`, lieu: r.m, motif });
  return { exclu };
}

/** 🙈 Ne plus le voir : ni dans les salles, ni dans les salons (la même liste). */
export const nePlusVoirDansLaSalle = (supabase: Supabase, moi: Habitant, p: Record<string, unknown>) => nePlusVoir(supabase, moi, p.q);
