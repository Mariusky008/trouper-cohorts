"use client";

/**
 * 🎞️ DÉCOUVRIR, LE FIL DES VIDÉOS DU JOUR (lot FV1 ; `docs/univers/fil-videos.md`). Maquette validée par le propriétaire
 * le 28 novembre 2026 : https://claude.ai/artifact/Pv2122zaPma4XMHEM6uprL.
 *
 * On fait défiler les vidéos du jour, tous thèmes mélangés, avec un filtre en haut (« Tout », ses passions, les autres).
 * La vidéo prend toute la largeur ; « ⤢ Plus grand » la recadre au centre en 4:5. Une vidéo en hauteur prend tout l'écran.
 * La vidéo à l'écran joue, sans le son au départ (`apercu-video.tsx` : un seul lecteur pour tout le fil, le son donné une
 * fois reste).
 *
 * Chaque vidéo est son propre salon :
 * - ceux qui l'ont vue avant toi réagissent à leur seconde : leur figurine et leur émoji passent à droite ;
 * - ce qu'ils ont dit pendant la vidéo passe en bas à gauche, à sa seconde ;
 * - toucher un émoji : ta figurine prend la scène (le grand moment), et ta réaction est gardée à sa seconde pour ceux qui
 *   viendront après ;
 * - « Dis un mot » : il va dans la discussion de la vidéo (💬), à sa seconde.
 *
 * Ce qui vit sur une vidéo (ceux d'avant, les mots) n'est chargé que quand elle approche de l'écran.
 *
 * 🛋️ La salle de la vidéo, en direct (lot FV2 ; la règle du propriétaire) :
 * - la vidéo qui joue sur l'écran : « je regarde » toutes les 12 s, ce qui se passe dans sa salle toutes les 4 s ;
 * - « 🔴 12 en direct » en haut : tous ceux qui la regardent en ce moment ;
 * - la rangée nomme ceux qui sont dans la salle et compte les autres (« 9 autres regardent, sans entrer ») ;
 * - on entre en dépliant la salle (« 🛋️ Entrer », à côté du titre — lot FV10), en réagissant ou en disant un mot ; replier ne fait pas sortir ;
 * - glisser à une autre vidéo fait sortir 4 s après, l'appli en arrière-plan tout de suite ;
 * - leurs réactions et leurs mots arrivent en direct (le liseré rose), et leurs mots en bulle au-dessus de leur fauteuil.
 *
 * 🧭 Ouvert à tous (lot FV4, 29 novembre 2026), avec ce que le fil « de pièce en pièce » portait déjà :
 * - en haut, la surprise d'une visite et « Quoi de neuf ? » (`quoi-de-neuf.tsx`), au-dessus du filtre ;
 * - entre les vidéos (« Tout » seulement), les séances de ses proches et un rendez-vous de Mes groupes (`filAvecAutour`).
 */
import { FigurineDansLeFil, FinDesFigurines, STYLES_FIL_FIGURINES, SurLaFigurine, carteDeFigurine, chargerVideosFigurines, morceauxDeLaCarte, salleDeLaVideoFigurine } from "./fil-figurines";
import { VIDEOS_FIGURINES } from "@/lib/direct/videos-figurines";
import type { VideoFigurine } from "@/lib/direct/videos-figurines";
import { useRetourFerme } from "./retour";
import { RELIRE_BRANCHE_MS, useCanalDirect } from "./canal-direct";
import Link from "next/link";
import { Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CriBD, dureeDuCri } from "./lettres-bd";
import { CoteDuMoment } from "./cote-du-moment";
import type { RushDUnCote } from "@/lib/direct/reactions-video";
import { createPortal } from "react-dom";
import { ApercuVideo, basculerPauseDeLApercu, secondeDeLApercu, allerALaSecondeDeLApercu, useApercuEnPause, pauserPourCommentaire, reprendreApresCommentaire } from "./apercu-video";
import { CommentaireSurLaVideo, STYLES_COMMENTAIRE } from "./commentaire-moment";
import { CarteMomentCommente, STYLES_MOMENT_COMMENTE, chargerMomentsCommentes, glisserLesMoments } from "./carte-moment-commente";
import { MOMENTS_COMMENTES, PHRASES_COMMENTAIRE, adresseCommenter, type CommentaireVu, type MomentCommente } from "@/lib/direct/commentaires";
import { CarteDuJeu, FeuilleAccord, FeuilleDefi, PancarteDeJeu, voteAffiche } from "@/app/univers/salons/jeux";
import { PHRASES_JEUX as PJ, etapeDuJeu, type JeuVu } from "@/lib/direct/jeux-salon";
import type { PresentSalon } from "@/lib/direct/salons-ouverts";
import { jourParis } from "@/lib/jour-paris";
import { MEMOIRE_AUTOUR_VIDEOS, MEMOIRE_FIL_VIDEOS, ecrireMemoire, lireMemoire } from "./memoire-locale";
import { EnvoyerMoment, memeMoment, preparerMoment, type DemandeEnvoi, type Envoi } from "@/app/univers/salons/envoyer-moment";
import { MOMENT_PARTAGE, PHRASES_MOMENT, minuteDuMoment } from "@/lib/direct/moment-partage";
import { OngletVisible } from "./guide";
import { CarteChainesSemaine, EcranChainesSemaine, LigneChaineCompte, PastilleChainesSemaine, useChainesSemaine } from "./chaines-semaine";
import { CHAINES_SEMAINE, EVENEMENT_AIME, PHRASES_CHAINES_SEMAINE, reactionQuiCompte, type AimeDansLeFil } from "@/lib/direct/chaines-semaine";
import { DiscussionVideoEcran, accordDonne, donnerAccord } from "./discussion-video";
import { ReactionsDuMoment } from "./reactions-du-moment";
import { PHRASES_PROCHES_ONT_AIME as PPA, type MonAngeDemon } from "@/lib/direct/fil-videos";
import { GrandMoment } from "@/app/univers/salons/grand-moment";
import {
  PHRASES_SALLE_VIVANTE as PSV,
  SALLE_VIVANTE,
  AMBIANCE,
  ajouterCoupe,
  ambianceDeLaSalle,
  coupeDeLaFin,
  divise as diviseAutour,
  gesteDuSiege,
  lienSalle,
  memeMoment as memeMomentQue,
  opposees,
  respiration,
  salleDuLien,
  type Ambiance,
  type ReactionVue,
} from "@/lib/direct/salle-vivante";
import { GRAND_MOMENT, MOMENTS, momentDeReaction, motDuMoment, type Moment } from "@/lib/direct/grands-moments";
import { FigurineVivanteVue, RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import type { FigurineVivante } from "@/lib/direct/expressions-figurine";
import { vignetteYouTube } from "@/lib/direct/tele";
import { PHRASES_DISCUSSION as PD, lienDiscussion } from "@/lib/direct/discussion-video";
import { themeDe, type IdTheme } from "@/lib/direct/decouvrir";
import { PHRASES_FIL, titreDeSeance, type SeanceFil } from "@/lib/direct/fil-decouvrir";
import { PHRASES_PROPOSITIONS as PP, quandLisible, type PropositionGroupe } from "@/lib/direct/groupes";
import {
  FIL_PRESENCE,
  GESTES_FIL,
  PHRASES_FIL_VIDEOS as P,
  REACTIONS_FIL,
  gesteDuFil,
  enDirect,
  DECOUVRIR_SIMPLE,
  duelALaUne,
  duelsSurLaFrise,
  enDuelAvecCote,
  pensentLeContraire,
  filAvecAutour,
  filSimple,
  phraseDeLaRangee,
  phraseDeLaSalle,
  reactionDuFil,
  etatDesReactions,
  pointsDesReactions,
  vuesLisibles,
  type AutourDesVideos,
  type CarteVideo,
  type DetailsVideo,
  type ElementDuFil,
  type EvenementFil,
  type FicheFil,
  type FilVideos as FilVideosVue,
  type SalleVue,
} from "@/lib/direct/fil-videos";
import { MOTIFS_SIGNALEMENT, PHRASES_SALONS as PS } from "@/lib/direct/salons-ouverts";
import { PHRASES_BONJOUR } from "@/lib/direct/bonjour";
import { FRISE, PHRASES_FRISE, friseDeLaSalle, minuteFrise, type BosseCourbe, type Frise } from "@/lib/direct/frise";
import { HABITUES_REGLES, PHRASES_HABITUES, habituesAssis, nomComplet, quiRepond, repliqueDHabitue, teteDHabitue, type Habitue } from "@/lib/direct/habitues-salle";
import { FicheHabitue, useFigurinesHabitues } from "./habitues";
import { HABITUES } from "@/lib/direct/habitues-salle";
const HABITUES_K = HABITUES.map((h) => h.k);
import type { ExpressionVisage } from "@/lib/direct/visage-essai";
import { useDebloque, AnnonceDuJour } from "./premiers-pas";
import { CAMP_EN_PARTANT, CAMPS_REGLES, PHRASES_CAMPS, finDeLaVideo, type CampsVus } from "@/lib/direct/camps";
import { PropositionDuel } from "./duel-eclair";
import { EcranCamps } from "./ecran-camps";
import { CarteDuelsSalle, SceneDistance, duelsDeLaSalle } from "./duel-distance";
import { CarteDebat } from "./episode-duel";
import { CLE_COTE_CANAPE, PHRASES_DUEL, duelDuLien, joueAvecDuCanape, nomDuJoueur, titreDesCotes, type DuelDuMoment, type DuelVu, type SalleDuel } from "@/lib/direct/duel-eclair";
import { DefiDirect, SceneDirect, etapeIci, type GesteSalle } from "./duel-direct";
import { DUEL_DIRECT, PHRASES_DUEL_DIRECT as PDD, seJoue } from "@/lib/direct/duel-direct";
import { PANCARTE, PHRASES_PANCARTE, quandPlantee, type PancarteVue } from "@/lib/direct/pancarte";
import { PHRASES_MOTS as PMOTS, type MotDeQuelquun } from "@/lib/direct/mots-video";

/**
 * Le fil des vidéos est celui de tout le monde depuis le lot FV4 (29 novembre 2026). Roue de secours : `?fil=pieces`
 * remet le fil « de pièce en pièce » sur ce téléphone, `?fil=videos` remet le nouveau. Rien n'est gardé ailleurs que sur
 * ce téléphone.
 */
export const CLE_FIL_VIDEOS = "clikme-fil-videos";
export function filVideosChoisi(): boolean {
  try {
    const f = new URL(window.location.href).searchParams.get("fil");
    if (f === "pieces") window.localStorage.setItem(CLE_FIL_VIDEOS, "pieces");
    if (f === "videos") window.localStorage.removeItem(CLE_FIL_VIDEOS);
    return window.localStorage.getItem(CLE_FIL_VIDEOS) !== "pieces";
  } catch {
    return true;
  }
}

const ROUTE = "/api/direct/fil-videos";
// 🎭 (lot F2 du fil des figurines, `docs/univers/fil-figurines.md`) le deuxième onglet : lu une fois, à l'ouverture du fil
const FIGURINES_RELIRE_MS = 120_000;
const SALONS = "/api/direct/salons-ouverts";
/** 🎭 Ouvrir l'onglet « Figurines » du fil (depuis le 5e onglet du menu, `scene-du-jour.tsx`). */
export const EVENEMENT_OUVRIR_FIGURINES = "clikme-ouvrir-figurines";

/**
 * ⚡ (lot FV5, 29 novembre 2026, le propriétaire : « un écran vide pendant 7 ou 8 secondes ») le fil part dès le premier
 * affichage de l'appli, avant que l'onglet ne se monte : sa réponse l'attend. (Une seule fois : la suivante repart.)
 */
type Lu = { ok: boolean; j: Record<string, unknown> };
/** (la réponse, lue tout de suite : même si l'onglet ne la prend jamais, rien ne reste en suspens) */
const lire = (url: string): Promise<Lu> =>
  fetch(url, { cache: "no-store" })
    .then(async (r) => ({ ok: r.ok, j: ((await r.json().catch(() => ({}))) ?? {}) as Record<string, unknown> }))
    .catch(() => ({ ok: false, j: { panne: true } }));
let premierFil: Promise<Lu> | null = null;
let premierAutour: Promise<Lu> | null = null;
let precharge = false;
export function prechargerFilVideos(): void {
  if (typeof window === "undefined" || precharge) return;
  precharge = true;
  premierFil = lire(ROUTE);
  premierAutour = lire(`${ROUTE}?autour=1`);
}
/** (📅 le fil est-il celui d'aujourd'hui, à Paris ? — sans jour, on ne le croit pas) */
const duJour = (f: { jour?: string }) => f.jour === jourParis();
const prendre = (deja: Promise<Lu> | null, url: string) => deja ?? lire(url);
const GROUPES = "/api/direct/mes-groupes";
/** (une réponse de route, quelle qu'elle soit : `ok` et le JSON) */
const appeler = <T,>(route: string, corps: Record<string, unknown>) =>
  fetch(route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) })
    .then(async (r) => ({ ok: r.ok, j: ((await r.json().catch(() => ({}))) ?? {}) as T & { error?: string } }))
    .catch(() => ({ ok: false, j: {} as T & { error?: string } }));

type Etat = { fil?: FilVideosVue; age?: true; panne?: true; sansFigurine?: true } | null;
type Ecouteur = (t: number) => void;
type EcouteurSalle = (e: EvenementFil[]) => void;
const poster = (corps: Record<string, unknown>) => fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });

/** (une seule fois par visite : « Ta figurine a réagi : ceux qui la regarderont après toi le verront. ») */
let premiereReactionDite = false;

/**
 * 👯 (« Mes groupes », 30 novembre 2026) `proche` : le fil d'un proche — seulement les vidéos auxquelles il a réagi, les
 * mêmes cartes ; ni mémoire, ni « Quoi de neuf ? », ni filtre ; en haut, « Ce que Sam a aimé » et le retour.
 */
export function FilVideos({ proche, onCreer }: { proche?: { cle: string; prenom: string; onFermer: () => void }; onCreer?: () => void } = {}) {
  const routeDuFil = proche ? `${ROUTE}?proche=${encodeURIComponent(proche.cle)}` : ROUTE;
  const visible = useContext(OngletVisible);
  // 👣 (les premiers pas, lot 3) « Quoi de neuf ? » au jour 3
  const voitQuoiDeNeuf = useDebloque("quoiDeNeuf");
  // (« ＋ Créer » et 🎭 Figurines au jour 3)
  const voitDuelFil = useDebloque("lancerDuel");
  // ＋ (lot R9) « ＋ Créer » : deux choix — 🎥 ma vidéo, 📺 commenter une vidéo du jour (8 décembre 2026 : dans une
  // feuille, et l'état dans le bouton lui-même, `choix-creer.tsx` — le fil ne se redessine plus au toucher)
  const voitFigurines = useDebloque("figurines");
  const [etat, setEtat] = useState<Etat>(null);
  const [version, setVersion] = useState(0);
  const etatRef = useRef<Etat>(null);
  useEffect(() => {
    etatRef.current = etat;
  }, [etat]);
  // 👀 (S4, 2 décembre 2026) un visiteur sans figurine regarde : ni réactions des autres, ni salle ; un geste → « Crée ta figurine »
  const visiteur = Boolean(etat?.fil?.visiteur);
  // ⭐ (les chaînes de la semaine) le classement de la maison ; la pastille, l'écran, la carte du jour, la ligne de 3 s
  const [chainesSemaine, chaineSuivie] = useChainesSemaine(visible && !proche && !visiteur && Boolean(etat?.fil));
  const [ecranChaines, setEcranChaines] = useState(false);
  const [carteChainesVue] = useState<string | null>(() => {
    try {
      return typeof window === "undefined" ? null : window.localStorage.getItem(CHAINES_SEMAINE.cleCarte);
    } catch {
      return null;
    }
  });
  const [ligneChaine, setLigneChaine] = useState<{ n: number; texte: string } | null>(null);
  const avecChaines = chainesSemaine.chaines.length >= CHAINES_SEMAINE.min;
  useEffect(() => {
    if (!avecChaines || proche) return;
    let minuteur = 0;
    const ecouter = (e: Event) => {
      const d = (e as CustomEvent<AimeDansLeFil>).detail;
      if (!d?.chaine) return;
      const n = Date.now();
      setLigneChaine({ n, texte: PHRASES_CHAINES_SEMAINE.compte(d.e, d.chaine) });
      window.clearTimeout(minuteur);
      minuteur = window.setTimeout(() => setLigneChaine((x) => (x?.n === n ? null : x)), CHAINES_SEMAINE.ligneMs);
    };
    window.addEventListener(EVENEMENT_AIME, ecouter);
    return () => {
      window.removeEventListener(EVENEMENT_AIME, ecouter);
      window.clearTimeout(minuteur);
    };
  }, [avecChaines, proche]);
  // 🧭 (lot FV4) « Quoi de neuf ? », la surprise d'une visite, les séances de ses proches, un rendez-vous
  const [autour, setAutour] = useState<AutourDesVideos | null>(null);
  const [filtre, setFiltre] = useState<IdTheme | "tout">("tout");
  // 🎭 (lot F2) « Vidéos du jour » | « Figurines » : les vidéos de figurines, lues à l'ouverture (et relues en revenant sur
  // l'onglet, deux minutes après au plus tôt) — jamais en boucle
  const [onglet, setOnglet] = useState<"videos" | "figurines">("videos");
  const [figurines, setFigurines] = useState<VideoFigurine[] | null>(null);
  const figurinesLues = useRef(0);
  const [versFigurine, setVersFigurine] = useState<string | null>(null);
  const lireFigurines = useCallback(async (ouvrir?: boolean) => {
    figurinesLues.current = Date.now();
    const l = await chargerVideosFigurines();
    setFigurines(l);
    if (ouvrir && l.length) setOnglet("figurines");
  }, []);
  useEffect(() => {
    if (proche) return;
    // (« Retour à Découvrir » après une publication : `?figurines=1` ouvre l'onglet ; une notification de réponse :
    // `?figurines=<conversation>`, l'onglet sur elle)
    const q = new URLSearchParams(window.location.search).get("figurines");
    const ouvrir = q !== null;
    const vers = q && /^[a-z0-9]{12}$/.test(q) ? q : null;
    if (ouvrir) window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    const t = window.setTimeout(() => {
      if (vers) setVersFigurine(vers);
      void lireFigurines(ouvrir);
    }, ouvrir ? 0 : 1200);
    // (🎭 le 5e onglet « Figurines », `scene-du-jour.tsx` : « Les vidéos des figurines » ouvre cet onglet-ci)
    const ouvrirFigurines = (e: Event) => {
      // (🎭 lot SC4 : une vidéo touchée dans l'onglet Figurines — l'onglet s'ouvre sur sa conversation)
      const id = (e as CustomEvent<unknown>).detail;
      if (typeof id === "string" && /^[a-z0-9]{12}$/.test(id)) setVersFigurine(id);
      void lireFigurines(true);
      boite.current?.scrollTo({ top: 0 });
    };
    window.addEventListener(EVENEMENT_OUVRIR_FIGURINES, ouvrirFigurines);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener(EVENEMENT_OUVRIR_FIGURINES, ouvrirFigurines);
    };
  }, [proche, lireFigurines]);
  // 🃏 (9 décembre 2026) les moments commentés de ma maison : une lecture à l'ouverture du fil, jamais en boucle
  const [moments, setMoments] = useState<MomentCommente[]>([]);
  useEffect(() => {
    if (proche || visiteur) return;
    let fini = false;
    const t = window.setTimeout(() => void chargerMomentsCommentes().then((l) => !fini && setMoments(l)), 1500);
    return () => {
      fini = true;
      window.clearTimeout(t);
    };
  }, [proche, visiteur]);
  const choisirOnglet = (o: "videos" | "figurines") => {
    setOnglet(o);
    boite.current?.scrollTo({ top: 0 });
    if (o === "figurines" && Date.now() - figurinesLues.current > FIGURINES_RELIRE_MS) void lireFigurines();
  };
  const ongletFigurines = !proche && onglet === "figurines" && voitFigurines && Boolean(figurines?.length);
  // 🛋️ (lot FV6, le propriétaire : « quand on clique sur Entrer, la vidéo et le salon prennent tout l'écran […] quand on
  // veut sortir, on glisse vers le bas et on retombe sur le fil ») la carte en plein écran ; où il en était dans le fil
  const [plein, setPlein] = useState<string | null>(null);
  const scrollAvant = useRef(0);
  const ouvrirPlein = useCallback((id: string) => {
    scrollAvant.current = boite.current?.scrollTop ?? 0;
    setPlein(id);
  }, []);
  // (⚖️ 10 décembre 2026 : replier sa salle, c'est aussi sortir de la vidéo — la carte du camp arrive tout de suite)
  const pleinOuvert = useRef<string | null>(null);
  useEffect(() => {
    pleinOuvert.current = plein;
  }, [plein]);
  const sortiDuPlein = useRef<((id: string) => void) | null>(null);
  const fermerPlein = useCallback(() => {
    const id = pleinOuvert.current;
    setPlein(null);
    if (id) sortiDuPlein.current?.(id);
  }, []);
  // (⬅️ S4, l'audit du 2 décembre 2026 : « dans un salon, Retour fait sortir de l'appli » — il replie la salle)
  useRetourFerme(Boolean(plein), fermerPlein);
  // (le fil se replie sur la carte, ou revient où il en était ; le lecteur partagé se replace sur la vidéo)
  const pleinAvant = useRef<string | null>(null);
  useLayoutEffect(() => {
    const b = boite.current;
    if (!b || pleinAvant.current === plein) return;
    b.scrollTo({ top: plein ? 0 : scrollAvant.current });
    pleinAvant.current = plein;
    window.dispatchEvent(new Event("resize"));
    const t = window.setTimeout(() => window.dispatchEvent(new Event("resize")), 300);
    return () => window.clearTimeout(t);
  }, [plein]);
  useEffect(() => {
    if (!plein) return;
    const touche = (e: KeyboardEvent) => e.key === "Escape" && setPlein(null);
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [plein]);
  // (👯 le fil d'un proche : Échap le referme, quand aucune salle n'est en plein écran)
  const fermerProche = proche?.onFermer;
  useEffect(() => {
    if (!fermerProche || plein) return;
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermerProche();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [fermerProche, plein]);
  const [details, setDetails] = useState<Record<string, DetailsVideo>>({});
  const demandes = useRef(new Set<string>());
  const ecouteurs = useRef(new Map<string, Ecouteur>());
  const boite = useRef<HTMLDivElement>(null);
  // 🛋️ (lot FV2) la salle de la vidéo qui joue sur l'écran — une seule à la fois
  const [salles, setSalles] = useState<Record<string, SalleVue>>({});
  const [actif, setActif] = useState<string | null>(null);
  const actifRef = useRef<string | null>(null);
  const ecouteursSalle = useRef(new Map<string, EcouteurSalle>());
  const sorties = useRef(new Map<string, number>());
  const sallesRef = useRef(salles);
  /**
   * 🚪 (lot FV5, le propriétaire : « la salle s'ouvre mais se referme parfois au bout de 1 ou 2 secondes ») les salles où il
   * est entré, sur ce téléphone : une réponse partie avant « Entrer » (le battement, le pouls) revenait après, sans lui
   * dedans, et la salle se repliait. Il y reste jusqu'à ce qu'il en sorte (une autre vidéo, l'appli en arrière-plan).
   */
  const dedansIci = useRef(new Set<string>());
  const avecMoi = useCallback((id: string, salle: SalleVue): SalleVue => (dedansIci.current.has(id) && !salle.moi ? { ...salle, moi: true } : salle), []);
  useEffect(() => {
    sallesRef.current = salles;
  }, [salles]);

  useEffect(() => {
    let fini = false;
    // (⚡ lot FV5 : ce que le fil montrait la dernière fois, tout de suite — le serveur répond pendant ce temps)
    // (📅 1er décembre 2026, le propriétaire : « j'ai les mêmes vidéos qu'hier » — une mémoire d'un autre jour ne se montre
    // jamais : le fil change chaque nuit)
    const lue = version === 0 && !proche ? lireMemoire<FilVideosVue>(MEMOIRE_FIL_VIDEOS) : null;
    const deja = lue && duJour(lue) ? lue : null;
    if (deja?.cartes?.length) void Promise.resolve().then(() => !fini && setEtat((e) => e ?? { fil: deja }));
    const demande = proche ? lire(routeDuFil) : version === 0 ? prendre(premierFil, ROUTE) : lire(ROUTE);
    if (!proche) premierFil = null;
    demande
      .then((r) => {
        const j = r.j as { fil?: FilVideosVue; age?: true; sansFigurine?: true };
        if (fini) return;
        if (j.age) return setEtat({ age: true });
        // (👀 S4 : pas de figurine — on le dit, au lieu de « Le fil ne répond pas »)
        if (j.sansFigurine) return setEtat({ sansFigurine: true });
        if (!r.ok || !j.fil) return setEtat((e) => (e?.fil ? e : { panne: true }));
        const neuf = j.fil;
        // (👀 le fil d'un visiteur ne se garde pas : sa figurine faite, c'est le sien qui se montre)
        if (!proche && !neuf.visiteur) ecrireMemoire(MEMOIRE_FIL_VIDEOS, neuf);
        // (le fil de la mémoire est déjà à l'écran : on ne change pas les vidéos sous ses doigts — le nouveau le remplace
        // s'il commence pareil, ou s'il n'a pas encore glissé ; sinon, il sera là à la prochaine visite)
        setEtat((e) => {
          const avant = e?.fil;
          // (📅 un fil d'un autre jour est toujours remplacé, même s'il a déjà glissé)
          if (!avant || avant.jour !== neuf.jour) return { fil: neuf };
          const memeDebut = neuf.cartes.slice(0, 3).map((c) => c.id).join() === avant.cartes.slice(0, 3).map((c) => c.id).join();
          // (🪑 30 novembre 2026 : les vidéos de la mémoire restent, mais ma figurine est toujours la nouvelle — une mémoire
          // écrite un jour où elle manquait ne laisse plus mon initiale à ma place)
          return memeDebut || (boite.current?.scrollTop ?? 0) < 40 ? { fil: neuf } : { fil: { ...avant, moi: neuf.moi } };
        });
      })
      .catch(() => !fini && setEtat((e) => (e?.fil ? e : { panne: true })));
    return () => {
      fini = true;
    };
  }, [version, routeDuFil]); // eslint-disable-line react-hooks/exhaustive-deps

  // 🧭 (lot FV4) ce qui vit autour des vidéos : à l'ouverture, et à chaque retour sur l'onglet (les séances bougent)
  const autourLu = useRef(false);
  useEffect(() => {
    if (!visible || proche) return;
    let fini = false;
    if (!autourLu.current) {
      const deja = lireMemoire<AutourDesVideos>(MEMOIRE_AUTOUR_VIDEOS);
      if (deja?.quoiDeNeuf) void Promise.resolve().then(() => !fini && setAutour((a) => a ?? { ...deja, seances: [] }));
    }
    const demande = !autourLu.current ? prendre(premierAutour, `${ROUTE}?autour=1`) : lire(`${ROUTE}?autour=1`);
    autourLu.current = true;
    premierAutour = null;
    void demande.then((r) => {
      const a = r.ok ? (r.j.autour as AutourDesVideos | undefined) : undefined;
      if (fini || !a) return;
      setAutour(a);
      // (les séances sont en direct : jamais gardées)
      ecrireMemoire(MEMOIRE_AUTOUR_VIDEOS, { ...a, seances: [], debats: [], duelDuMoment: undefined });
    });
    return () => {
      fini = true;
    };
  }, [visible, version, proche]);

  /** 🙋 Demander à rejoindre la séance d'un proche (l'hôte est prévenu) ; invité déjà, on y va. */
  const rejoindre = useCallback(async (s: SeanceFil): Promise<string | null> => {
    const r = await appeler<{ invite?: boolean }>(SALONS, { action: "rejoindre", chez: s.cle });
    if (!r.ok) return r.j.error || P.panne;
    if (r.j.invite) {
      window.location.assign(`/univers/salons?chez=${encodeURIComponent(s.cle)}`);
      return null;
    }
    setAutour((a) => (a ? { ...a, seances: a.seances.map((x) => (x.cle === s.cle ? { ...x, demande: true as const } : x)) } : a));
    return null;
  }, []);
  /** 📣 « Je confirme ma place » dans un rendez-vous de Mes groupes, sans quitter le fil. */
  const confirmerRdv = useCallback(async (id: string): Promise<string | null> => {
    const r = await appeler<{ proposition?: PropositionGroupe }>(GROUPES, { action: "confirmer", id });
    const n = r.j.proposition;
    if (!r.ok || !n) return r.j.error || P.panne;
    setAutour((a) => (a?.rdv?.id === id ? { ...a, rdv: n } : a));
    return null;
  }, []);

  /**
   * ⚖️ LE CAMP, EN PARTANT (4 décembre 2026, le propriétaire : « la plupart des gens ne vont pas attendre la toute dernière
   * seconde pour changer de vidéo ; lorsqu'on sort de la vidéo, on demande le camp par-dessus la vidéo quand on l'a vue
   * au moins à 50 % ? ») : en glissant à la suivante, une petite carte demande le camp de celle qu'on quitte — si on en a
   * vu au moins la moitié, qu'elle a des camps, qu'on n'en a pas choisi, et que sa fin ne l'a pas déjà demandé. Une fois
   * par vidéo ; elle se ferme d'un toucher, ou toute seule.
   */
  const vuJusqua = useRef(new Map<string, number>());
  /** (la dernière vidéo qui a joué : entre deux vidéos, un instant, aucune ne joue) */
  const dernierJoue = useRef<string | null>(null);
  const campDemande = useRef(new Set<string>());
  const [campEnPartant, setCampEnPartant] = useState<string | null>(null);
  // ⚖️ (lot QS1 de `question-de-sortie.md`, 15 décembre 2026) la question posée sur la carte qu'on vient de quitter, en
  // sortant du salon seulement ; faire défiler jusqu'à une autre vidéo la range
  const [questionSortie, setQuestionSortie] = useState<string | null>(null);
  const questionSortieRef = useRef<string | null>(null);
  useEffect(() => {
    questionSortieRef.current = questionSortie;
  }, [questionSortie]);
  const finirQuestionSortie = useCallback(() => setQuestionSortie(null), []);
  const fermerCampEnPartant = useCallback(() => setCampEnPartant(null), []);
  const detailsDuFil = useRef(details);
  useEffect(() => {
    detailsDuFil.current = details;
  }, [details]);
  const demanderCampEnPartant = useCallback((id: string, depuisLeSalon = false) => {
    // (⚖️ lot QS1 : plus jamais en faisant défiler — seulement en sortant du salon)
    if (DECOUVRIR_SIMPLE && !depuisLeSalon) return;
    const c = etatRef.current?.fil?.cartes.find((x) => x.id === id);
    const camps = detailsDuFil.current[id]?.camps;
    const vu = vuJusqua.current.get(id) ?? 0;
    if (!c || !(c.duree > 0) || !camps || camps.mien || campDemande.current.has(id)) return;
    // (10 décembre 2026 : trois secondes vues suffisent ; vue jusqu'au bout, sa fin l'a déjà demandé)
    if (vu < CAMP_EN_PARTANT.minS || vu >= c.duree - CAMPS_REGLES.finS) return;
    campDemande.current.add(id);
    if (DECOUVRIR_SIMPLE) setQuestionSortie(id);
    else setCampEnPartant(id);
  }, []);
  useEffect(() => {
    sortiDuPlein.current = (id) => demanderCampEnPartant(id, true);
  }, [demanderCampEnPartant]);

  // ⏱️ un seul métronome : la vidéo qui joue dit sa seconde à sa carte (les autres ne jouent pas)
  useEffect(() => {
    if (!visible) return;
    const id = window.setInterval(() => {
      let joue: string | null = null;
      for (const [v, f] of ecouteurs.current) {
        const t = secondeDeLApercu(v);
        if (t !== null) {
          f(t);
          joue = v;
          vuJusqua.current.set(v, Math.max(vuJusqua.current.get(v) ?? 0, t));
        }
      }
      // (la vidéo qui joue est celle dont on est dans la salle ; aucune ne joue : on n'est nulle part)
      // (⚖️ lot QS1 : une autre vidéo joue — la question de celle qu'on a quittée s'en va, sans rien demander)
      if (joue && questionSortieRef.current && joue !== questionSortieRef.current) setQuestionSortie(null);
      if (joue !== actifRef.current) {
        // (⚖️ on passe à une autre vidéo : celle qu'on quitte, vue à moitié, demande son camp — une fois)
        if (joue && dernierJoue.current && dernierJoue.current !== joue) demanderCampEnPartant(dernierJoue.current);
        if (joue) dernierJoue.current = joue;
        actifRef.current = joue;
        setActif(joue);
      }
    }, 250);
    return () => {
      window.clearInterval(id);
      actifRef.current = null;
      setActif(null);
    };
  }, [visible, demanderCampEnPartant]);

  // 👋 sortir d'une salle (une autre vidéo, 4 s après ; l'appli en arrière-plan, tout de suite)
  const sortir = useCallback((id: string, balise = false) => {
    dedansIci.current.delete(id);
    const corps = JSON.stringify({ action: "sortir", id });
    // (l'appli en arrière-plan : une balise, qui part même si la page s'endort — en texte simple, le seul type qu'un
    // navigateur accepte toujours pour elle ; la route lit le JSON quel que soit le type)
    const parti = balise && typeof navigator.sendBeacon === "function" && navigator.sendBeacon(ROUTE, corps);
    if (!parti) void fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: corps, keepalive: true }).catch(() => undefined);
    setSalles((x) => {
      if (!x[id]) return x;
      const reste = { ...x };
      delete reste[id];
      return reste;
    });
  }, []);

  // 📡 (lot S5) le canal de la salle qui joue : un ping, et l'on relit tout de suite ; branché, on relit toutes les 12 s
  const poulsRef = useRef<(() => void) | null>(null);
  const brancheRef = useRef(false);
  const branche = useCanalDirect(actif ? salles[actif]?.canal : undefined, () => poulsRef.current?.());
  useEffect(() => {
    brancheRef.current = branche;
  }, [branche]);

  // 👀 la vidéo qui joue : « je regarde » (toutes les 12 s), ce qui se passe dans sa salle (toutes les 4 s)
  useEffect(() => {
    const lesSorties = sorties.current;
    const sortirDans = (x: string) => {
      if (lesSorties.has(x)) return;
      lesSorties.set(
        x,
        window.setTimeout(() => {
          lesSorties.delete(x);
          sortir(x);
        }, FIL_PRESENCE.sortieMs),
      );
    };
    // (une seule salle à la fois : celles où l'on était entré, d'une autre vidéo, on en sort dans 4 s)
    for (const [x, salle] of Object.entries(sallesRef.current)) if (salle.moi && x !== actif) sortirDans(x);
    const id = actif;
    if (!id || visiteur) return;
    const attente = lesSorties.get(id);
    if (attente) {
      window.clearTimeout(attente);
      lesSorties.delete(id);
    }
    let fini = false;
    let depuis = 0;
    // (🔁 6 décembre 2026 : le battement « je regarde » renvoie aussi les deux dernières minutes de la salle — sans ce tri,
    // chaque réaction, chaque mot et chaque pancarte des autres repassait toutes les 12 s ; un événement ne passe qu'une fois)
    let vus = new Set<string>();
    const recevoir = (salle: SalleVue | undefined) => {
      if (!salle || fini) return;
      // (le premier coup d'œil ne rejoue pas les deux dernières minutes : seulement ce qui arrive ensuite)
      const nouveaux = depuis ? salle.evenements.filter((e) => !vus.has(e.id)) : [];
      for (const e of salle.evenements) vus.add(e.id);
      if (vus.size > 400) vus = new Set([...vus].slice(-200));
      depuis = Math.max(depuis, salle.maintenant);
      setSalles((x) => ({ ...x, [id]: avecMoi(id, salle) }));
      if (nouveaux.length) ecouteursSalle.current.get(id)?.(nouveaux);
    };
    const lire = (r: Response) => r.json().then((j: { salle?: SalleVue }) => recevoir(j.salle));
    // (🔁 30 novembre 2026, le soir : entré sur ce téléphone, il le redit à chaque battement — un battement perdu ne le
    // sort plus de la salle pour les autres)
    const regarder = () => poster({ action: "regarder", id, ...(dedansIci.current.has(id) ? { dedans: true } : {}) }).then(lire).catch(() => undefined);
    let dernierPouls = 0;
    const pouls = () => {
      if (document.visibilityState !== "visible" || !depuis) return;
      dernierPouls = Date.now();
      void fetch(`${ROUTE}?salle=${encodeURIComponent(id)}&depuis=${depuis}`, { cache: "no-store" }).then(lire).catch(() => undefined);
    };
    poulsRef.current = pouls;
    void regarder();
    const battement = window.setInterval(() => document.visibilityState === "visible" && void regarder(), FIL_PRESENCE.battementMs);
    // (📡 le canal branché : seulement toutes les 12 s, au cas où un ping se perde)
    const minuteur = window.setInterval(() => {
      if (brancheRef.current && Date.now() - dernierPouls < RELIRE_BRANCHE_MS) return;
      pouls();
    }, FIL_PRESENCE.poulsMs);
    const surVisibilite = () => {
      if (document.visibilityState === "hidden") depuis = 0;
      else void regarder();
    };
    document.addEventListener("visibilitychange", surVisibilite);
    return () => {
      fini = true;
      if (poulsRef.current === pouls) poulsRef.current = null;
      window.clearInterval(battement);
      window.clearInterval(minuteur);
      document.removeEventListener("visibilitychange", surVisibilite);
      // (quittée : on en sort dans 4 s, sauf si on y revient d'ici là)
      sortirDans(id);
    };
  }, [actif, sortir, avecMoi, visiteur]);

  // 🌙 l'appli en arrière-plan : on sort tout de suite de la salle qui joue, et de toute salle où l'on était entré
  useEffect(() => {
    const surVisibilite = () => {
      if (document.visibilityState !== "hidden") return;
      const ids = new Set(Object.entries(sallesRef.current).flatMap(([x, salle]) => (salle.moi ? [x] : [])));
      if (actifRef.current) ids.add(actifRef.current);
      for (const x of ids) sortir(x, true);
    };
    document.addEventListener("visibilitychange", surVisibilite);
    return () => document.removeEventListener("visibilitychange", surVisibilite);
  }, [sortir]);

  /** 🚪 Entrer dans la salle (la déplier) : tout de suite à l'écran, puis le serveur confirme (ou refuse). */
  const entrer = useCallback(
    async (id: string): Promise<string | null> => {
      dedansIci.current.add(id);
      setSalles((x) => ({ ...x, [id]: { ...(x[id] ?? { id, dedans: [], regardent: 0, evenements: [], maintenant: 0 }), moi: true } }));
      const r = await poster({ action: "entrer", id }).catch(() => null);
      const j = (await r?.json().catch(() => ({}))) as { salle?: SalleVue; error?: string } | undefined;
      if (r?.ok && j?.salle) {
        setSalles((x) => ({ ...x, [id]: avecMoi(id, j.salle as SalleVue) }));
        return null;
      }
      dedansIci.current.delete(id);
      setSalles((x) => (x[id] ? { ...x, [id]: { ...x[id], moi: false } } : x));
      return j?.error ?? P.panne;
    },
    [avecMoi],
  );
  // 🌗 (lot FV10, le propriétaire : « quand je change de page et que je reviens sur ClikMe, la page est toute noire ; il
  // faut rafraîchir ») en arrière-plan, on sort de la salle (personne ne voit une figurine qui n'est plus là) ; le plein
  // écran, lui, restait — et il cache tout sauf la carte ouverte, qui ne l'était plus. De retour : on y rentre.
  const pleinRef = useRef(plein);
  useEffect(() => {
    pleinRef.current = plein;
  }, [plein]);
  useEffect(() => {
    const surVisibilite = () => {
      const id = pleinRef.current;
      if (document.visibilityState !== "visible" || !id || sallesRef.current[id]?.moi) return;
      void entrer(id).then((refus) => {
        if (refus && pleinRef.current === id) setPlein(null);
      });
    };
    document.addEventListener("visibilitychange", surVisibilite);
    return () => document.removeEventListener("visibilitychange", surVisibilite);
  }, [entrer]);
  /** (réagir, dire un mot : le serveur l'a fait entrer) */
  const marquerDedans = useCallback((id: string) => {
    dedansIci.current.add(id);
    setSalles((x) => ({ ...x, [id]: { ...(x[id] ?? { id, dedans: [], regardent: 0, evenements: [], maintenant: 0 }), moi: true } }));
  }, []);
  const ecouterSalle = useCallback((id: string, f: EcouteurSalle | null) => {
    if (f) ecouteursSalle.current.set(id, f);
    else ecouteursSalle.current.delete(id);
  }, []);

  const chargerDetails = useCallback((id: string) => {
    if (demandes.current.has(id) || visiteur) return;
    demandes.current.add(id);
    fetch(`${ROUTE}?video=${encodeURIComponent(id)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { details?: DetailsVideo }) => {
        if (j.details) setDetails((d) => ({ ...d, [id]: j.details as DetailsVideo }));
        else demandes.current.delete(id);
      })
      .catch(() => demandes.current.delete(id));
  }, [visiteur]);

  const majDetails = useCallback((id: string, f: (d: DetailsVideo) => DetailsVideo) => {
    setDetails((tous) => ({ ...tous, [id]: f(tous[id] ?? { id, avant: [], mots: [], reagi: 0, coms: 0, miennes: [] }) }));
  }, []);

  const ecouter = useCallback((id: string, f: Ecouteur | null) => {
    if (f) ecouteurs.current.set(id, f);
    else ecouteurs.current.delete(id);
  }, []);

  // 📅 (1er décembre 2026) l'appli restée ouverte depuis la veille : au retour sur l'onglet ou dans l'appli, un fil d'un
  // autre jour se redemande — les nouvelles vidéos arrivent sans recharger la page
  useEffect(() => {
    if (proche) return;
    const verifier = () => {
      if (document.visibilityState !== "visible") return;
      const f = etatRef.current?.fil;
      if (f && !duJour(f)) setVersion((v) => v + 1);
    };
    if (visible) verifier();
    document.addEventListener("visibilitychange", verifier);
    return () => document.removeEventListener("visibilitychange", verifier);
  }, [visible, proche]);

  const repondreAge = async (adulte: boolean) => {
    await fetch(SALONS, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "age", adulte }) }).catch(() => undefined);
    setEtat(null);
    setVersion((v) => v + 1);
  };

  const fil = etat?.fil;
  const cartesFigurines = useMemo(() => (figurines ?? []).map(carteDeFigurine), [figurines]);
  // (🔔 une notification « t'a répondu en vidéo », ou « ▶ Voir les figurines » : l'onglet s'ouvre sur cette conversation)
  useEffect(() => {
    if (!ongletFigurines || !versFigurine || !figurines) return;
    const id = salleDeLaVideoFigurine(figurines, versFigurine);
    if (!id) return;
    const t = window.setTimeout(() => boite.current?.querySelector(`article[data-video="${id}"]`)?.scrollIntoView({ block: "start" }), 60);
    return () => window.clearTimeout(t);
  }, [ongletFigurines, versFigurine, figurines]);
  const cartes = useMemo(() => (fil?.cartes ?? []).filter((c) => filtre === "tout" || c.theme === filtre), [fil, filtre]);
  // (🧭 lot FV4 : les séances de ses proches et un rendez-vous, entre les vidéos — dans « Tout » seulement)
  // (🛋️ lot D1 de « Découvrir simplifié » : les vidéos, et les débats terminés seulement)
  const elementsDuJour = useMemo<ElementDuFil[]>(
    () =>
      filtre === "tout" && fil
        ? DECOUVRIR_SIMPLE
          ? filSimple(cartes, autour?.debats ?? [], autour?.duelDuMoment)
          : filAvecAutour(cartes, autour?.seances ?? [], autour?.rdv ?? null, autour?.debats ?? [])
        : cartes.map((c) => ({ sorte: "video", c })),
    [cartes, autour, filtre, fil],
  );
  // 🎭 (lot F4 du fil des figurines) au début, tant que l'onglet a peu de vidéos, une vidéo de figurine toutes les trois
  // vidéos du jour (sa vignette seulement : rien ne se télécharge avant d'ouvrir l'onglet)
  // ＋ (10 décembre 2026, le propriétaire : « j'ai toujours le bouton Créer sur cette page alors qu'il devrait être sur la
  // page Figurines ») ni « ＋ Créer », ni sa bulle, ni la carte « Crée ta vidéo » dans le fil : ils sont dans l'onglet
  // Figurines (`ma-collection.tsx`)
  // 🃏 (9 décembre 2026) les moments commentés dont la vidéo est au fil d'aujourd'hui (sinon, rien où les voir)
  const titres = useMemo(() => new Map((fil?.cartes ?? []).map((c) => [c.id, c.titre])), [fil]);
  const momentsVus = useMemo(() => moments.filter((m) => titres.has(m.video)), [moments, titres]);
  const elementsSansMoments = useMemo<(ElementDuFil | { sorte: "figurine"; v: VideoFigurine })[]>(() => {
    const l = !DECOUVRIR_SIMPLE && filtre === "tout" && !proche && figurines && figurines.length < VIDEOS_FIGURINES.glisseesJusqua ? figurines : [];
    if (!l.length) return elementsDuJour;
    const out: (ElementDuFil | { sorte: "figurine"; v: VideoFigurine })[] = [];
    let n = 0;
    let k = 0;
    for (const x of elementsDuJour) {
      out.push(x);
      if (x.sorte !== "video") continue;
      n++;
      if (l.length && n % VIDEOS_FIGURINES.glisseeToutesLes === 0 && k < l.length) out.push({ sorte: "figurine", v: l[k++] });
    }
    return out;
  }, [elementsDuJour, figurines, filtre, proche]);
  // 🃏 dans « Tout » : une carte de moment commenté après la 2e vidéo, puis toutes les quatre
  const elements = useMemo(
    () => (!DECOUVRIR_SIMPLE && filtre === "tout" && !proche ? glisserLesMoments(elementsSansMoments, momentsVus, (x) => x.sorte === "video", MOMENTS_COMMENTES) : elementsSansMoments),
    [elementsSansMoments, momentsVus, filtre, proche],
  );
  // ⭐ (les chaînes de la semaine) leur carte, une fois par jour, après la 8e vidéo de « Tout »
  const avecCarteChaines = !DECOUVRIR_SIMPLE && filtre === "tout" && !proche && !visiteur && chainesSemaine.chaines.length >= CHAINES_SEMAINE.min && Boolean(fil) && carteChainesVue !== fil?.jour;
  const elementsDuFil = useMemo(() => {
    if (!avecCarteChaines) return elements;
    const out: ((typeof elements)[number] | { sorte: "chaines" })[] = [];
    let n = 0;
    for (const x of elements) {
      out.push(x);
      if (x.sorte === "video" && ++n === CHAINES_SEMAINE.carteApres) out.push({ sorte: "chaines" });
    }
    return out;
  }, [elements, avecCarteChaines]);
  // 🃏 dans « 🎭 Figurines » : une carte toutes les deux conversations
  const elementsFigurines = useMemo(
    () => glisserLesMoments(cartesFigurines, momentsVus, () => true, { apres: MOMENTS_COMMENTES.toutesLesFigurines, toutesLes: MOMENTS_COMMENTES.toutesLesFigurines }),
    [cartesFigurines, momentsVus],
  );
  /** (le début des vidéos, juste au-dessus du filtre) */
  const debut = useRef<HTMLDivElement>(null);
  const choisir = (f: IdTheme | "tout") => {
    setFiltre(f);
    // (on remonte au début des vidéos, le filtre en haut ; « Quoi de neuf ? » reste au-dessus, on n'y remonte pas)
    const b = boite.current;
    const d = debut.current;
    if (!b) return;
    const haut = d ? Math.max(0, d.offsetTop - (parseFloat(getComputedStyle(b).paddingTop) || 0)) : 0;
    b.scrollTo({ top: Math.min(b.scrollTop, haut) });
  };
  const sansAge = Boolean(etat?.age);
  // ☀️ (« Quoi de neuf ? ») « Réagis toi aussi » : la vidéo, dans le fil (le filtre revient sur « Tout »)
  const allerALaVideo = useCallback((id: string) => {
    setFiltre("tout");
    window.setTimeout(() => {
      const b = boite.current;
      const el = b?.querySelector<HTMLElement>(`article[data-video="${id.replace(/[^A-Za-z0-9_-]/g, "")}"]`);
      if (!b || !el) return;
      b.scrollTo({ top: Math.max(0, el.offsetTop - (parseFloat(getComputedStyle(b).paddingTop) || 0)), behavior: "smooth" });
    }, 80);
  }, []);
  // 🃏 « ▶ Voir le moment » : la vidéo dans « Tout », qui repart trois secondes avant (sa figurine surgit à sa seconde) ;
  // « 😂 Réagir » : la vidéo, simplement. On attend que son aperçu joue (six secondes au plus) avant de sauter.
  const sautMoment = useRef(0);
  useEffect(() => () => window.clearInterval(sautMoment.current), []);
  const voirMoment = useCallback(
    (m: MomentCommente, sauter: boolean) => {
      setOnglet("videos");
      chargerDetails(m.video);
      allerALaVideo(m.video);
      window.clearInterval(sautMoment.current);
      if (!sauter) return;
      const depart = Date.now();
      sautMoment.current = window.setInterval(() => {
        if (Date.now() - depart > 6000) return window.clearInterval(sautMoment.current);
        if (secondeDeLApercu(m.video) === null) return;
        window.clearInterval(sautMoment.current);
        allerALaSecondeDeLApercu(m.video, Math.max(0, m.t - MOMENTS_COMMENTES.avantS));
      }, 200);
    },
    [allerALaVideo, chargerDetails],
  );
  // ⚔️ (phase 2) `?duel=<vidéo>.<id>` (une notification « Léa te défie ») : la vidéo, puis le duel ouvert sur sa carte
  const [duelLien, setDuelLien] = useState<{ video: string; id: string } | null>(null);
  // 🔗 (5 décembre 2026) `?salle=<vidéo>` (le lien de « ＋ Inviter ») : la vidéo, sa salle ouverte
  const [salleLien, setSalleLien] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const x = duelDuLien(q.get("duel"));
    const s = salleDuLien(q.get("salle"));
    if (!x && !s) return;
    // (l'adresse est nettoyée une fois le lien lu : en mode strict, l'effet passe deux fois)
    const t = window.setTimeout(() => {
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
      if (x) setDuelLien(x);
      else setSalleLien(s);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  const duelVu = useRef(false);
  useEffect(() => {
    const video = duelLien?.video ?? salleLien;
    if (!video || duelVu.current || !fil?.cartes.some((c) => c.id === video)) return;
    const t = window.setTimeout(() => {
      duelVu.current = true;
      allerALaVideo(video);
      chargerDetails(video);
    }, 0);
    return () => window.clearTimeout(t);
  }, [duelLien, salleLien, fil, allerALaVideo, chargerDetails]);
  // (🎭 lot FV10 : ma figurine vivante, demandée un peu après l'arrivée — prête avant ma première réaction)
  const aSaFigurine = Boolean(fil?.moi.figurine);
  useEffect(() => {
    if (!aSaFigurine) return;
    const t = window.setTimeout(() => void chargerMaVivante(), 2500);
    return () => window.clearTimeout(t);
  }, [aSaFigurine]);
  // 😇😈 (lot AD7) mon ange et mon démon se fabriquent tout seuls : tant qu'ils manquent, le téléphone fait avancer la
  // fabrique pendant que je suis là (une demande toutes les 25 s, onglet visible, 40 au plus par ouverture) ; « sans » ou
  // « attente » : plus rien jusqu'au lendemain. Faits : ils s'assoient tout de suite sur le rebord.
  const [angeDemonNeuf, setAngeDemonNeuf] = useState<MonAngeDemon | null>(null);
  const manqueAngeDemon = aSaFigurine && !visiteur && !fil?.moi.angeDemon && !angeDemonNeuf;
  useEffect(() => {
    if (!manqueAngeDemon || !visible) return;
    const CLE = "clikme-ange-demon-pause";
    const jour = new Date().toDateString();
    try {
      if (window.localStorage.getItem(CLE) === jour) return;
    } catch {}
    let fini = false;
    let n = 0;
    let enVol = false;
    const demander = async () => {
      if (fini || enVol || document.hidden) return;
      n += 1;
      if (n > 40) return void (fini = true);
      enVol = true;
      const j = (await fetch("/api/direct/mon-ange-demon", { method: "POST" })
        .then((r) => r.json())
        .catch(() => null)) as { etat?: string; angeDemon?: MonAngeDemon } | null;
      enVol = false;
      if (fini || !j) return;
      if (j.etat === "fait") {
        fini = true;
        if (j.angeDemon) setAngeDemonNeuf(j.angeDemon);
      } else if (j.etat === "sans" || j.etat === "attente") {
        fini = true;
        try {
          window.localStorage.setItem(CLE, jour);
        } catch {}
      }
    };
    const premier = window.setTimeout(() => void demander(), 6000);
    const i = window.setInterval(() => void demander(), 25_000);
    return () => {
      fini = true;
      window.clearTimeout(premier);
      window.clearInterval(i);
    };
  }, [manqueAngeDemon, visible]);
  const monAngeDemon = fil?.moi.angeDemon ?? angeDemonNeuf ?? undefined;
  // (🌗 lot FV10 : le plein écran, seulement si sa carte est vraiment ouverte — jamais un écran tout noir)
  const pleinVrai = plein && salles[plein]?.moi ? plein : null;
  const filtresDuFil = () =>
    fil && fil.themes.length > 0 ? (
        <nav className="fv-filtres" aria-label="Les thèmes" data-filtres>
          {/* 🎭 (lot F2 du fil des figurines) « Figurines » à côté de « Tout » (seulement s'il y a des vidéos : jamais
              d'onglet vide) */}
          {(["tout", ...fil.themes] as const).flatMap((k) => {
            const t = k === "tout" ? null : themeDe(k);
            const bouton = (
              <button key={k} type="button" aria-pressed={!ongletFigurines && filtre === k} data-filtre={k} onClick={() => (setOnglet("videos"), choisir(k))}>
                {t ? `${t.e} ${t.court}` : P.tout}
              </button>
            );
            // ⭐ (les chaînes de la semaine) la pastille dorée, juste après « Tout » (trois chaînes au moins)
            const pastille = k === "tout" && !proche && avecChaines ? [<PastilleChainesSemaine key="chaines-semaine" onOuvrir={() => setEcranChaines(true)} />] : [];
            return k === "tout" && !proche && figurines?.length && voitFigurines
              ? [
                  bouton,
                  ...pastille,
                  <button key="figurines" type="button" aria-pressed={ongletFigurines} data-onglet="figurines" onClick={() => choisirOnglet("figurines")}>
                    🎭 Mini-moi
                  </button>,
                ]
              : [bouton, ...pastille];
          })}
        </nav>
    ) : null;

  return (
    <div className={`fv${pleinVrai ? " fv-plein" : ""}${proche ? " fv-proche" : ""}${ongletFigurines ? " fv-figurines" : ""}`} data-fil-videos={proche ? undefined : ""} data-fil-proche={proche?.cle} data-plein={pleinVrai ?? undefined} ref={boite} data-apercu-scene>
      {/* (le haut de l'écran, sous la barre de l'appli : rien n'y passe en glissant) */}
      <div className="fv-masque" aria-hidden="true" />
      {/* ⭐ les chaînes de la semaine : l'écran du podium, et la ligne de 3 s après un ❤️ ou un 👏 */}
      {ecranChaines && avecChaines && (
        <EcranChainesSemaine
          vues={chainesSemaine}
          dansLeFil={(id) => Boolean(fil?.cartes.some((x) => x.id === id))}
          onVoir={(id) => {
            setEcranChaines(false);
            setOnglet("videos");
            chargerDetails(id);
            allerALaVideo(id);
          }}
          onSuivie={chaineSuivie}
          onFermer={() => setEcranChaines(false)}
        />
      )}
      {ligneChaine && !ecranChaines && <LigneChaineCompte key={ligneChaine.n} texte={ligneChaine.texte} />}
      {/* ⚖️ (4 décembre 2026) le camp de la vidéo qu'on vient de quitter, par-dessus la suivante */}
      {campEnPartant &&
        !DECOUVRIR_SIMPLE &&
        !visiteur &&
        details[campEnPartant]?.camps &&
        fil?.cartes.some((x) => x.id === campEnPartant) &&
        createPortal(
          <CampEnPartant
            key={campEnPartant}
            id={campEnPartant}
            titre={fil.cartes.find((x) => x.id === campEnPartant)?.titre ?? ""}
            camps={details[campEnPartant].camps!}
            onChoisi={(cv) => {
              marquerDedans(campEnPartant);
              majDetails(campEnPartant, (x) => ({ ...x, camps: cv }));
            }}
            onFermer={fermerCampEnPartant}
            onQuiARaison={
              voitDuelFil
                ? () => {
                    const id = campEnPartant;
                    fermerCampEnPartant();
                    allerALaVideo(id);
                    // (la carte de la vidéo ouvre sa proposition « Qui a raison ? » : elle a déjà mon camp)
                    window.setTimeout(() => window.dispatchEvent(new CustomEvent(EVENEMENT_QUI_A_RAISON, { detail: id })), 400);
                  }
                : undefined
            }
          />,
          document.body,
        )}
      {proche && (
        <header className="fv-proche-tete" data-tete-proche>
          <button type="button" className="fv-proche-retour" onClick={proche.onFermer} aria-label={PPA.retour} data-retour-proche>
            ←
          </button>
          <span>
            <b>👯 {PPA.titre(proche.prenom)}</b>
            <small>{PPA.sous}</small>
          </span>
        </header>
      )}
      {/* (30 novembre 2026, le propriétaire : « en haut de Découvrir, "Jean Philippe a frappé à ta porte", qui m'amène sur la
          messagerie : sûrement un bug » — la surprise d'une visite n'est plus en haut du fil ; elle attend dans Messages, sa
          pastille sur l'onglet) */}
      {!ongletFigurines && autour && !sansAge && voitQuoiDeNeuf && (
        // ☀️ (30 novembre 2026, le propriétaire : « en haut de Quoi de neuf, les réactions plutôt que les humeurs ») les
        // réactions du moment ; les humeurs du jour sont dans « Ma maison »
        <ReactionsDuMoment l={autour.reactions ?? []} onReagir={allerALaVideo} auFil={(id) => Boolean(fil?.cartes.some((c) => c.id === id))} />
      )}
      <div ref={debut} aria-hidden="true" />
      {/* 🎉 (premiers pas, lot 5) sa figurine annonce ce qui s'ouvre aujourd'hui (jour 2, 3, 7) */}
      {!ongletFigurines && fil && aSaFigurine && !proche && <AnnonceDuJour figurine={fil.moi.figurine} />}
      {filtresDuFil()}
      {/* 🛋️ (lot F2b) l'onglet Figurines : chaque conversation est une carte du fil, avec toute sa salle */}
      {ongletFigurines && figurines && fil && (
        <>
          {elementsFigurines.map((c) =>
            "sorte" in c ? (
              <CarteMomentCommente key={`m:${c.m.video}.${c.m.q}`} m={c.m} titre={titres.get(c.m.video) ?? ""} onVoir={() => voirMoment(c.m, true)} onReagir={() => voirMoment(c.m, false)} />
            ) : (
            <Carte
              key={c.id}
              c={c}
              d={details[c.id]}
              salle={salles[c.id]}
              moi={fil.moi.figurine}
              angeDemon={monAngeDemon}
              chargerDetails={chargerDetails}
              majDetails={majDetails}
              ecouter={ecouter}
              entrer={entrer}
              marquerDedans={marquerDedans}
              ecouterSalle={ecouterSalle}
              plein={plein === c.id}
              onPlein={(oui) => (oui ? ouvrirPlein(c.id) : fermerPlein())}
              invite={visiteur ? (onCreer ?? (() => undefined)) : undefined}
              onEffacee={(id) => (setFigurines((l) => (l ?? []).filter((v) => v.id !== id)), void lireFigurines())}
            />
            ),
          )}
          <FinDesFigurines />
        </>
      )}
      {!ongletFigurines && (
      <>

      {etat === null && <Attente />}

      {etat?.age && (
        <div className="fv-message" data-age-question>
          <h2>{PHRASES_FIL.age}</h2>
          <p>{PHRASES_FIL.ageChapo}</p>
          <button type="button" className="fv-bouton" data-age="adulte" onClick={() => void repondreAge(true)}>
            {PHRASES_FIL.adulte}
          </button>
          <button type="button" className="fv-bouton fv-second" data-age="jeune" onClick={() => void repondreAge(false)}>
            {PHRASES_FIL.jeune}
          </button>
        </div>
      )}

      {etat?.panne && (
        <div className="fv-message" data-panne>
          <p>{P.panne}</p>
          <button type="button" className="fv-bouton" onClick={() => (setEtat(null), setVersion((v) => v + 1))}>
            {P.reessayer}
          </button>
        </div>
      )}

      {etat?.sansFigurine && (
        <div className="fv-message" data-sans-figurine>
          <p>{P.sansFigurine}</p>
          {onCreer && (
            <button type="button" className="fv-bouton" onClick={onCreer}>
              {P.creerFigurine}
            </button>
          )}
        </div>
      )}

      {fil && !fil.cartes.length && (
        <div className="fv-message" data-fil-vide>
          <p>{proche ? PPA.rien(proche.prenom) : P.rien}</p>
        </div>
      )}

      {fil &&
        elementsDuFil.map((x) =>
          x.sorte === "chaines" ? (
            <CarteChainesSemaine key="chaines-semaine" chaines={chainesSemaine.chaines} jour={fil.jour} onOuvrir={() => setEcranChaines(true)} />
          ) : x.sorte === "moment" ? (
            <CarteMomentCommente key={`m:${x.m.video}.${x.m.q}`} m={x.m} titre={titres.get(x.m.video) ?? ""} onVoir={() => voirMoment(x.m, true)} onReagir={() => voirMoment(x.m, false)} />
          ) : x.sorte === "figurine" ? (
            <FigurineDansLeFil
              key={`f:${x.v.id}`}
              v={x.v}
              onVoir={() => {
                setVersFigurine(x.v.id);
                choisirOnglet("figurines");
              }}
            />
          ) : x.sorte === "seance" ? (
            <CarteSeance key={`s:${x.s.cle}`} s={x.s} rejoindre={rejoindre} />
          ) : x.sorte === "rdv" ? (
            <CarteRdv key={`r:${x.p.id}`} p={x.p} confirmer={confirmerRdv} />
          ) : x.sorte === "debat" ? (
            <CarteDebat key={`d:${x.d.duel.id}`} d={x.d} />
          ) : x.sorte === "duel" ? (
            <CarteDuelDuMoment
              key={`dm:${x.d.duel.id}`}
              d={x.d}
              onRegarder={() => {
                duelVu.current = false;
                setDuelLien({ video: x.d.video, id: x.d.duel.id });
              }}
            />
          ) : (
            <Carte
              key={x.c.id}
              c={x.c}
              d={details[x.c.id]}
              salle={salles[x.c.id]}
              moi={fil.moi.figurine}
              angeDemon={monAngeDemon}
              chargerDetails={chargerDetails}
              majDetails={majDetails}
              ecouter={ecouter}
              entrer={entrer}
              marquerDedans={marquerDedans}
              ecouterSalle={ecouterSalle}
              plein={plein === x.c.id}
              onPlein={(oui) => (oui ? ouvrirPlein(x.c.id) : fermerPlein())}
              invite={visiteur ? (onCreer ?? (() => undefined)) : undefined}
              question={!visiteur && questionSortie === x.c.id}
              onQuestionFinie={finirQuestionSortie}
              duelAOuvrir={duelLien?.video === x.c.id ? duelLien.id : undefined}
              salleAOuvrir={salleLien === x.c.id}
            />
          ),
        )}
      </>
      )}
    </div>
  );
}

/**
 * ⚔️ (lot D3c de « Découvrir simplifié », la maquette) « Le duel du moment » dans le fil : la question, les deux figurines
 * face à face, leur vraie phrase s'ils ont joué leur tour (jamais une phrase inventée), le camp de chacun. Un toucher : la
 * vidéo, et le duel ouvert sur sa carte.
 */
function CarteDuelDuMoment({ d, onRegarder }: { d: DuelDuMoment; onRegarder: () => void }) {
  const x = d.duel;
  const phrase = (de: "a" | "b") => [...x.tours].reverse().find((t) => t.de === de && t.texte)?.texte;
  const joueur = (j: NonNullable<DuelVu["b"]>, de: "a" | "b") => {
    const p = phrase(de);
    const k = x.camps[j.camp - 1];
    return (
      <div className={`fv-dm-joueur ${de}`} data-dm-joueur={de}>
        {p ? <span className="fv-dm-bulle">« {p} »</span> : <span className="fv-dm-bulle vide">{P.duelAttendSonTour}</span>}
        {j.cote && j.rush ? (
          // 😇😈 (lot AD5) son ange ou son démon, assis
          <span className="fv-dm-cote" data-dm-cote={j.cote}>
            <RushEnBoucle r={j.rush.calme} fond="transparent" style={{ width: "100%", height: "100%" }} />
          </span>
        ) : j.figurine ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={j.figurine} alt="" draggable={false} />
        ) : (
          <span className="fv-rond fv-initiale">{(j.prenom.trim().charAt(0) || "?").toUpperCase()}</span>
        )}
        <b>{j.cote ? nomDuJoueur(j, true) : j.moi ? P.toi : j.prenom}</b>
        {k && (
          <small>
            {k.e} {k.texte}
          </small>
        )}
      </div>
    );
  };
  return (
    <article className="fv-carte fv-duel-du-moment" data-duel-du-moment={x.id}>
      <p className="fv-dm-eti">
        {P.duelDuMoment}
        {x.direct && seJoue(x.direct) && <small className="fv-direct">{P.duelEnDirect}</small>}
      </p>
      <h3 className="fv-dm-question">{x.question}</h3>
      {d.titre && <p className="fv-dm-titre">{d.titre}</p>}
      {titreDesCotes(x.a, x.b) && (
        <p className="fv-dm-cotes" data-dm-cotes>
          {titreDesCotes(x.a, x.b)!.replace(" contre ", " VS ")}
        </p>
      )}
      <div className="fv-dm-ring">
        {joueur(x.a, "a")}
        <span className="fv-dm-vs" aria-hidden="true">
          VS
        </span>
        {x.b && joueur(x.b, "b")}
      </div>
      <button type="button" className="fv-dm-voir" data-duel-du-moment-voir onClick={onRegarder}>
        {P.duelDuMomentVoir}
      </button>
    </article>
  );
}

/** ⚔️ (4 décembre 2026) le duel depuis la fiche */
const PF_DUEL = {
  bouton: "⚔️ Le défier en duel",
  pasDeCamps: "Pas de duel sur cette vidéo.",
  sansCamp: (prenom: string) => `${prenom} n’a pas choisi de camp sur cette vidéo : un duel se joue entre les deux camps.`,
  memeCamp: (prenom: string) => `${prenom} est dans ton camp : un duel se joue contre l’autre camp.`,
} as const;

/** ⚔️ (10 décembre 2026) « Qui a raison ? » depuis la carte du camp en partant : la carte de la vidéo ouvre sa proposition. */
const EVENEMENT_QUI_A_RAISON = "clikme:qui-a-raison";

/**
 * ⚖️ (4 décembre 2026) « Avant de passer à la suite » : le camp de la vidéo qu'on vient de quitter, en petite carte au-dessus
 * du menu. ✕ ou rien : elle s'en va seule.
 * (10 décembre 2026, le propriétaire : « plus simple et plus direct ; le CTA pour nous pousser à réagir avec nos
 * émoticônes pour créer le duel ») : la question, deux grosses réactions ; une fois choisi, « ⚔️ Qui a raison ? » en avant.
 */
function CampEnPartant({ id, titre, camps, onChoisi, onFermer, onQuiARaison }: { id: string; titre: string; camps: CampsVus; onChoisi: (cv: CampsVus) => void; onFermer: () => void; onQuiARaison?: () => void }) {
  const [occupe, setOccupe] = useState<1 | 2 | null>(null);
  const [fait, setFait] = useState<1 | 2 | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    const t = window.setTimeout(onFermer, fait && !onQuiARaison ? 1600 : CAMP_EN_PARTANT.ms);
    return () => window.clearTimeout(t);
  }, [fait, onFermer, note, onQuiARaison]);
  const choisir = async (camp: 1 | 2) => {
    if (occupe || fait) return;
    setOccupe(camp);
    const r = await appeler<{ camps?: CampsVus }>(ROUTE, { action: "camp", id, camp });
    setOccupe(null);
    if (!r.ok || !r.j.camps) return setNote(r.j.error ?? P.panne);
    onChoisi(r.j.camps);
    setFait(camp);
  };
  const choisi = fait ? camps.cotes[fait - 1] : null;
  return (
    <div className="fv-camp-partant" role="dialog" aria-label={PHRASES_CAMPS.tonAvis} data-camp-en-partant={id}>
      <button type="button" className="fv-camp-partant-fermer" aria-label={P.fermer} onClick={onFermer} data-camp-en-partant-fermer>
        ✕
      </button>
      <div className="fv-camp-partant-tete">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={vignetteYouTube(id)} alt="" draggable={false} />
        <span>
          <small>{titre}</small>
          <b>{camps.question}</b>
        </span>
      </div>
      <div className="fv-camp-partant-cotes">
        {camps.cotes.map((cote, i) => {
          const n = (i + 1) as 1 | 2;
          return (
            <button key={n} type="button" data-camp-partant={n} className={fait === n ? "mien" : fait ? "autre" : undefined} aria-pressed={fait === n} aria-label={PHRASES_CAMPS.choisir(cote.texte)} disabled={occupe !== null || fait !== null} onClick={() => void choisir(n)}>
              <em aria-hidden="true">{cote.e}</em>
              {cote.texte}
            </button>
          );
        })}
      </div>
      {choisi && (
        <>
          <p className="fv-camp-partant-fait">{PHRASES_CAMPS.tonCamp(choisi.e, choisi.texte)}</p>
          {onQuiARaison && (
            <button type="button" className="fv-camp-partant-duel" data-camp-partant-duel onClick={onQuiARaison}>
              {PHRASES_CAMPS.quiARaison}
            </button>
          )}
        </>
      )}
      {note && <p className="fv-camp-partant-note">{note}</p>}
    </div>
  );
}

/**
 * 🎬 (lot FV4) Une séance en cours chez un proche : sa télé, ceux qui la regardent devant ; invité, il s'assoit ; sinon il
 * demande à les rejoindre, et seul l'hôte ouvre la porte.
 */
function CarteSeance({ s, rejoindre }: { s: SeanceFil; rejoindre: (s: SeanceFil) => Promise<string | null> }) {
  const [note, setNote] = useState("");
  const [occupe, setOccupe] = useState(false);
  const n = s.presents.length;
  const demander = async () => {
    if (occupe) return;
    setOccupe(true);
    setNote((await rejoindre(s)) ?? "");
    setOccupe(false);
  };
  return (
    <article className="fv-carte fv-autour" data-autour="seance" data-seance={s.cle} data-invite={s.invite ? "1" : undefined} data-demande={s.demande ? "1" : undefined}>
      <header className="fv-tete">
        <span className="fv-direct" data-seance-etiquette>
          {PHRASES_FIL.seanceEtiquette(s.hote)}
        </span>
      </header>
      <div className="fv-video">
        {s.video ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="fv-vignette" src={vignetteYouTube(s.video.id)} alt="" loading="lazy" draggable={false} />
            <ApercuVideo id={s.video.id} />
          </>
        ) : (
          <span className="fv-neige" aria-hidden="true" />
        )}
        <div className="fv-devant" aria-hidden="true">
          {s.presents.map((x) => (
            <span key={x.q} className="fv-devant-fig" data-q={x.q}>
              {x.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={x.src} alt="" draggable={false} />
              ) : (
                <span className="fv-rond fv-initiale">{(x.prenom.trim().charAt(0) || "?").toUpperCase()}</span>
              )}
              <small>{x.prenom}</small>
            </span>
          ))}
        </div>
      </div>
      <div className="fv-autour-bas">
        <b data-titre-seance>{titreDeSeance(s)}</b>
        <p>{s.invite ? PHRASES_FIL.seanceInvite : s.demande ? PHRASES_FIL.seanceDemande(s.hote) : PHRASES_FIL.seanceSous(s.hote)}</p>
        {s.invite ? (
          <a className="fv-bouton" href={`/univers/salons?chez=${encodeURIComponent(s.cle)}`} data-asseoir-seance>
            {PHRASES_FIL.asseoirAvecEux(n)}
          </a>
        ) : s.demande ? (
          <span className="fv-bouton fv-second" data-demande-envoyee>
            {PHRASES_FIL.demandeEnvoyee}
          </span>
        ) : (
          <button type="button" className="fv-bouton" data-rejoindre disabled={occupe} onClick={() => void demander()}>
            {PHRASES_FIL.rejoindre(n, s.presents[0]?.prenom ?? s.hote)}
          </button>
        )}
        {note && (
          <p className="fv-note" role="status" data-note>
            {note}
          </p>
        )}
      </div>
    </article>
  );
}

/** 📣 (lot FV4) « On se retrouve ? » : un rendez-vous de Mes groupes où il reste de la place ; prendre la sienne d'ici. */
function CarteRdv({ p, confirmer }: { p: PropositionGroupe; confirmer: (id: string) => Promise<string | null> }) {
  const [note, setNote] = useState("");
  const [occupe, setOccupe] = useState(false);
  const n = p.confirmes.length;
  const prendre = async () => {
    if (occupe) return;
    setOccupe(true);
    setNote((await confirmer(p.id)) ?? "");
    setOccupe(false);
  };
  return (
    <article className="fv-carte fv-autour" data-autour="rdv" data-proposition={p.id}>
      <header className="fv-tete">
        <span className="fv-raison proches">{PHRASES_FIL.rdvEtiquette}</span>
      </header>
      <div className="fv-video">
        {p.video ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="fv-vignette" src={vignetteYouTube(p.video.id)} alt="" loading="lazy" draggable={false} />
            <ApercuVideo id={p.video.id} />
          </>
        ) : (
          <span className="fv-rdv-e" aria-hidden="true">
            {p.e}
          </span>
        )}
      </div>
      <div className="fv-autour-bas">
        <b data-titre-rdv>
          {p.e} {p.nom} · {quandLisible(p.quand)}
        </b>
        <span className="fv-places" aria-label={PP.confirmes(n, p.places)}>
          {Array.from({ length: p.places }, (_, i) => {
            const c = p.confirmes[i];
            return c ? (
              <span key={i} className="fv-place" title={c.prenom}>
                <Tete src={c.src || null} prenom={c.prenom} />
              </span>
            ) : (
              <span key={i} className="fv-place libre" aria-hidden="true">
                ＋
              </span>
            );
          })}
        </span>
        {p.mot && <q className="fv-rdv-mot">{p.mot}</q>}
        <p>
          {PHRASES_FIL.rdvSous(p.de)} {PP.confirmes(n, p.places)}
        </p>
        <span className="fv-boutons">
          {p.jY ? (
            <span className="fv-bouton fv-second" data-ma-place>
              {PP.confirme}
            </span>
          ) : (
            <button type="button" className="fv-bouton" data-confirmer disabled={occupe} onClick={() => void prendre()}>
              {PP.confirmer}
            </button>
          )}
          <a className="fv-bouton fv-second" href="#groupes" data-voir-groupes>
            {PHRASES_FIL.rdvVoir}
          </a>
        </span>
        {note && (
          <p className="fv-note" role="status" data-note>
            {note}
          </p>
        )}
      </div>
    </article>
  );
}

type Pop = { k: number; prenom: string; figurine: string | null; e: string; direct?: boolean };
/** Mon grand moment ; 🛋️ (lot FV6) salle ouverte : il part de mon fauteuil et prend la scène de la salle (sa taille, ma place) */
type MomentToi = {
  id: string;
  cle: string;
  /** 😇😈 (lot AD4) faite par mon ange ou mon démon */
  cote?: CoteReaction;
  salle?: { L: number; H: number; /** (lot FV8) sa scène, posée à cette hauteur dans la salle */ haut: number; de: { x: number; y: number; h: number }; /** 🫶 (lot L1) l'autre, monté avec moi */ deAvec?: { x: number; y: number; h: number } };
  /** 🫶 (lot L1) au même moment que moi, la même réaction : nous montons ensemble */
  avec?: { q: string; prenom: string; figurine: string | null };
  ensemble?: string;
};
/** 🛋️ (lot L1) la scène de la salle ouverte (sa taille, sa hauteur), et d'où part chacun */
type Geometrie = { L: number; H: number; haut: number; de: Record<string, { x: number; y: number; h: number }> };
/** 🛋️ (lot L1) le grand moment d'un autre (ou de deux, « au même moment »), dans la salle ouverte */
type SceneAutre = { id: string; cle: string; qui: { q: string; prenom: string; figurine: string | null; /** 😇😈 (lot AD4) son ange ou son démon */ cote?: CoteReaction; rush?: RushDUnCote; /** ✍️ (lot AD4b) le mot écrit qu'il crie */ texte?: string }[]; geo: Geometrie; ensemble?: string; /** (lot AD4b) le moment d'un mot crié par un côté */ m?: Moment };
/** ✍️😇😈 (lot AD4b) un mot écrit crié par l'ange ou le démon : une lumière dorée qui monte, ou des flammes */
const MOMENT_DU_COTE: Record<CoteReaction, Moment> = {
  ange: { ...MOMENTS.coeur, e: "😇", nom: "Mon ange", couleur: "#F5C542", teinte: "rgba(255,215,80,.45)", parts: ["✨", "😇", "⭐", "✨"] },
  demon: { ...MOMENTS.feu, e: "😈", nom: "Mon démon", couleur: "#D9302A", teinte: "rgba(220,40,30,.5)", parts: ["🔥", "😈", "✨", "🔥"] },
};
/** 😇😈 (lot AD4) qui réagit, assis sur le canapé : mon ange, mon démon, ou moi */
type CoteReaction = "ange" | "demon";
const CLE_COTE = CLE_COTE_CANAPE;
const PAD = {
  bascule: "Qui réagit ?",
  ange: "😇 Mon ange",
  demon: "😈 Mon démon",
  moi: "🙂 Moi",
  reagisAvec: (x: CoteReaction) => (x === "ange" ? "Réagis avec ton ange" : "Réagis avec ton démon"),
  /** ✍️ (lot AD4b) le champ « Dis un mot » quand l'ange ou le démon le dira */
  ditLe: (x: CoteReaction) => (x === "ange" ? "Écris, ton ange le dit…" : "Écris, ton démon le dit…"),
} as const;
/** ⚡ (lot L1) un passage qui divise, là, maintenant : les deux côtés ; « contre » : ceux d'en face, si j'en suis */
type Coupe = { k: number; t: number; cote: ReactionVue[]; face: ReactionVue[]; contre: ReactionVue[] };
/** (🗂️ la partie 1 du 1er décembre : `t`, sa seconde dans la vidéo — « ⏪ » dans la salle ; `pancarte` : une pancarte plantée) */
type Dit = { k: number; prenom: string; figurine: string | null; texte: string; proche: boolean; moi: boolean; part?: boolean; direct?: boolean; t?: number; pancarte?: true; /** 😇😈 (lot AD4b) */ cote?: CoteReaction };
/** 🌬️ (la partie 1 du 1er décembre) la réaction qui passe dans son fauteuil, une seule à la fois : son geste, son badge */
type Anime = { q: string; geste: string; badge: string; k: number };
/** (une réaction qui attend son tour ; `limite` : passé ce moment, elle ne passe plus) */
type EnAttente = { q: string; cle: string; e: string; t: number; limite: number };
let numero = 0;

/**
 * 🎭 (lot FV10, 30 novembre 2026, le propriétaire : « quand je réagis, j'ai bien l'animation, mais ma tête est toujours la
 * même ») ma figurine vivante — son corps et ses têtes d'expression —, demandée une fois pour la page (et ses têtes
 * chargées d'avance) : pendant mon grand moment, elle fait la tête de l'émotion, avec sa couleur, comme dans les salons.
 * Sans elle (pas encore faite, ou la route muette) : l'image de ma figurine, comme avant.
 */
let maVivante: FigurineVivante | undefined;
let maVivanteEnCours: Promise<FigurineVivante | null> | null = null;
/** (🔁 30 novembre 2026, le soir, le propriétaire : « sur tous les comptes, ma tête reste la même ; dans le fil, ça marche
 * parfois » — une seule réponse vide du serveur (une lecture lente, une fonction qui se réveille) et la page s'en
 * souvenait jusqu'au bout : plus jamais de tête d'émotion. Une réponse vide ne se garde plus : elle se redemande, au plus
 * tôt `VIVANTE_REDEMANDER` après) */
let maVivanteRateeLe = 0;
/** mon grand moment, dans la salle : ma figurine au centre, puis elle revient à sa place */
const MON_MOMENT_MS = 2600;
/** 🛋️ (lot D2c) le canapé se déplie, puis ma réaction jaillit de ma place */
const ASSEOIR_PUIS_REAGIR_MS = 450;
const RETOUR_A_SA_PLACE_MS = 350;
export const VIVANTE_REDEMANDER = 15000;
export function chargerMaVivante(): Promise<FigurineVivante | null> {
  if (maVivante) return Promise.resolve(maVivante);
  if (!maVivanteEnCours && Date.now() - maVivanteRateeLe < VIVANTE_REDEMANDER) return Promise.resolve(null);
  maVivanteEnCours ??= fetch("/api/direct/tele-du-jour?vivante=1", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((j: { vivante?: FigurineVivante | null }) => {
      if (!j.vivante) throw new Error("vide");
      maVivante = j.vivante;
      // (son corps, sa tête et ses expressions, chargés d'avance : tout est prêt pour sa première réaction)
      for (const src of [maVivante.corps, maVivante.tete.src, ...Object.values(maVivante.expressions)]) if (src) new Image().src = src;
      return maVivante;
    })
    .catch(() => {
      maVivanteRateeLe = Date.now();
      return null;
    })
    .finally(() => {
      maVivanteEnCours = null;
    });
  return maVivanteEnCours;
}
function MaFigurineDuMoment({ src, h, m }: { src: string; h: number; m: Moment }) {
  const [v, setV] = useState<FigurineVivante | null>(maVivante ?? null);
  useEffect(() => {
    let fini = false;
    void chargerMaVivante().then((x) => !fini && x && setV(x));
    return () => {
      fini = true;
    };
  }, []);
  if (v) return <FigurineVivanteVue v={v} hauteur={h} e={m.tete} teinte={m.teinte} moment={m.cle} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" draggable={false} style={{ height: h, width: "auto" }} />;
}

/**
 * 🛋️ (lot D2e de « Découvrir simplifié », la maquette : « Réagis avec ta figurine ») la tête de ma figurine qui fait la
 * réaction (ses têtes d'expression, celles de son grand moment) ; pas encore prête : sa tête de tous les jours.
 */
function TeteDeReaction({ moi, cle }: { moi: string | null; cle: string }) {
  const [v, setV] = useState<FigurineVivante | null>(maVivante ?? null);
  useEffect(() => {
    if (v) return;
    let fini = false;
    void chargerMaVivante().then((x) => !fini && x && setV(x));
    return () => {
      fini = true;
    };
  }, [v]);
  const m = momentDeReaction(cle);
  const src = (m && v?.expressions[m.tete as keyof FigurineVivante["expressions"]]) || moi;
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" draggable={false} /> : null;
}

function Carte({
  c,
  d,
  salle,
  moi,
  angeDemon,
  chargerDetails,
  majDetails,
  ecouter,
  entrer,
  marquerDedans,
  ecouterSalle,
  plein,
  onPlein,
  invite,
  onEffacee,
  duelAOuvrir,
  salleAOuvrir,
  question = false,
  onQuestionFinie,
}: {
  c: CarteVideo;
  d: DetailsVideo | undefined;
  salle: SalleVue | undefined;
  moi: string | null;
  /** 😇😈 (lot QS4) mon vrai ange et mon vrai démon (leurs rushes assis), s'ils sont faits : ils prennent la place de ma figurine */
  angeDemon?: MonAngeDemon;
  chargerDetails: (id: string) => void;
  majDetails: (id: string, f: (d: DetailsVideo) => DetailsVideo) => void;
  ecouter: (id: string, f: Ecouteur | null) => void;
  entrer: (id: string) => Promise<string | null>;
  marquerDedans: (id: string) => void;
  ecouterSalle: (id: string, f: EcouteurSalle | null) => void;
  /** 🛋️ (lot FV6) la salle en plein écran */
  plein: boolean;
  onPlein: (oui: boolean) => void;
  /** 👀 (S4) un visiteur sans figurine : réagir, dire un mot, entrer → « Crée ta figurine » */
  invite?: () => void;
  /** 🎭 (lot F2b) une vidéo de figurine effacée (la sienne) */
  onEffacee?: (id: string) => void;
  /** ⚔️ (phase 2) un duel à ouvrir sur cette carte (le lien d'une notification) */
  duelAOuvrir?: string;
  /** 🔗 (5 décembre 2026) sa salle à ouvrir (le lien de « ＋ Inviter ») */
  salleAOuvrir?: boolean;
  /** ⚖️ (lot QS1) on vient de sortir de sa salle : la question de son thème, sur elle */
  question?: boolean;
  onQuestionFinie?: () => void;
}) {
  const art = useRef<HTMLElement>(null);
  // 🎭 (lot F2b) une conversation de figurines : ses morceaux à la suite, celui qui joue
  const fig = c.figurine;
  const [morceau, setMorceau] = useState(0);
  const morceaux = useMemo(() => (fig ? morceauxDeLaCarte(fig) : undefined), [fig]);
  const video = useRef<HTMLDivElement>(null);
  const [grand, setGrand] = useState(false);
  const [pops, setPops] = useState<Pop[]>([]);
  const [dits, setDits] = useState<Dit[]>([]);
  const [moment, setMoment] = useState<MomentToi | null>(null);
  // 😇😈 (lot AD4) qui réagit sur le canapé ; gardé pour la vidéo suivante (sur ce téléphone)
  const [coteCanape, setCoteCanape] = useState<CoteReaction | "moi">(() => {
    try {
      const x = typeof window === "undefined" ? null : window.localStorage.getItem(CLE_COTE);
      return x === "demon" || x === "moi" ? x : "ange";
    } catch {
      return "ange";
    }
  });
  const choisirCote = (x: CoteReaction | "moi") => {
    setCoteCanape(x);
    try {
      window.localStorage.setItem(CLE_COTE, x);
    } catch {
      /* (navigation privée : le choix tient le temps de la visite) */
    }
  };
  const [taille, setTaille] = useState<{ L: number; H: number } | null>(null);
  const [maReaction, setMaReaction] = useState<string | null>(null);
  // 🛋️ (lot D2a de « Découvrir simplifié ») mes réactions d'aujourd'hui à cette vidéo : cinq au plus, dix secondes entre deux
  const cleLimite = `clikme:reactions:${new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" })}:${c.id}`;
  const [mesInstants, setMesInstants] = useState<number[]>([]);
  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem(cleLimite) ?? "[]");
      if (Array.isArray(l)) setMesInstants(l.filter((x): x is number => typeof x === "number"));
    } catch {
      /* (rien de gardé : on repart de zéro) */
    }
  }, [cleLimite]);
  const [, setTic] = useState(0);
  const limite = etatDesReactions(mesInstants, Date.now());
  // (le temps d'attendre passé, les boutons se rallument)
  useEffect(() => {
    if (!limite.attendreMs) return;
    const t = window.setTimeout(() => setTic((x) => x + 1), limite.attendreMs + 50);
    return () => window.clearTimeout(t);
  }, [limite.attendreMs, mesInstants]);
  const [note, setNote] = useState("");
  const [texte, setTexte] = useState("");
  // (💬 « Un mot » de la colonne d'une vidéo de figurine : le champ de la salle, sous la vidéo)
  const champMot = useRef<HTMLInputElement>(null);
  // (🪧 phase 1, P3 : l'accord se demande aussi avant de planter sa pancarte)
  const [accord, setAccord] = useState<false | "dire" | "planter">(false);
  // 🪧 (phase 1, P3) la pancarte plantée à la seconde : celle que j'écris (sa seconde, prise au toucher), celle qui est levée
  const [planter, setPlanter] = useState<{ t: number } | null>(null);
  const [textePancarte, setTextePancarte] = useState("");
  const [levee, setLevee] = useState<(PancarteVue & { k: number }) | null>(null);
  // 📺 (lot R9) un moment commenté : à sa seconde, la vidéo s'arrête et sa figurine surgit dessus
  const [commente, setCommente] = useState<(CommentaireVu & { k: number }) | null>(null);
  const commenteRef = useRef(false);
  const voitCreerIci = useDebloque("creer");
  // ⚖️ (phase 1, P4) l'écran des camps : il arrive tout seul à la fin de la vidéo (une fois), ou d'un toucher sur le ⚡
  const [ecranCamps, setEcranCamps] = useState(false);
  const campsMontres = useRef(false);
  // ⚔️ (phase 2, D1-D2) le duel éclair : la proposition (un visage contre un visage), ou la scène d'un duel
  const [duelVue, setDuelVue] = useState<{ sorte: "proposition" } | { sorte: "scene"; id: string } | null>(null);
  const duelOuvert = useRef<string | null>(null);
  // (⚔️ 10 décembre 2026 : « Qui a raison ? » touché sur la carte du camp en partant — la proposition s'ouvre ici)
  useEffect(() => {
    const ouvrir = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== c.id || invite) return;
      setEcranCamps(false);
      setDuelVue({ sorte: "proposition" });
    };
    window.addEventListener(EVENEMENT_QUI_A_RAISON, ouvrir);
    return () => window.removeEventListener(EVENEMENT_QUI_A_RAISON, ouvrir);
  }, [c.id, invite]);
  useEffect(() => {
    if (!duelAOuvrir || duelOuvert.current === duelAOuvrir || !d) return;
    duelOuvert.current = duelAOuvrir;
    if (d.duels?.some((x) => x.id === duelAOuvrir)) setDuelVue({ sorte: "scene", id: duelAOuvrir });
    else setNote(PHRASES_DUEL.eteint);
  }, [duelAOuvrir, d]);
  const majDuel = (x: DuelVu) => majDetails(c.id, (y) => ({ ...y, duels: [x, ...(y.duels ?? []).filter((z) => z.id !== x.id)] }));
  // ⚔️ (lot L2, `duel-direct.ts`) le duel en direct de la salle : relu à chaque annonce (le canal de la salle), et toutes les
  // 3 s pendant qu'il se joue ; sa scène prend la place des fauteuils. Un seul à la fois.
  const ouverteRef = useRef(false);
  const [live, setLive] = useState<{ id: string; duel: DuelVu | null; salle: SalleDuel | null; decalage: number } | null>(null);
  const liveRef = useRef(live);
  const [sceneFermee, setSceneFermee] = useState<string | null>(null);
  const [horloge, setHorloge] = useState(0);
  const relireBientot = useRef(0);
  useEffect(() => () => window.clearTimeout(relireBientot.current), []);
  const poserLive = useCallback((x: typeof live) => {
    liveRef.current = x;
    setLive(x);
  }, []);
  const prendreDuel = useCallback(
    (duel: DuelVu) => {
      if (!duel.direct) return;
      const l = liveRef.current;
      poserLive({ id: duel.id, duel, salle: l?.id === duel.id ? l.salle : null, decalage: duel.direct.maintenant - Date.now() });
    },
    [poserLive],
  );
  const relireDuel = useCallback(
    async (id: string) => {
      // (la salle ouverte sous ses yeux, ou s'il y joue : il compte parmi ceux qui ont regardé le duel ; sinon, il le lit seulement)
      const l0 = liveRef.current;
      const regarde = ouverteRef.current || Boolean(l0?.duel && (l0.duel.a.moi || l0.duel.b?.moi));
      const r = await appeler<{ duel?: DuelVu; salle?: SalleDuel }>(ROUTE, { action: "duel-direct", id: c.id, duel: id, regarde });
      const avant = liveRef.current;
      if (avant?.id !== id) return;
      if (!r.ok || !r.j.duel) {
        if (r.j.error) poserLive(null);
        return;
      }
      const duel = r.j.duel;
      majDetails(c.id, (y) => ({ ...y, duels: [duel, ...(y.duels ?? []).filter((z) => z.id !== duel.id)] }));
      if (!duel.direct) {
        // (plus en direct : refusé, ou un temps passé sans réponse — il continue à distance, comme un duel éclair)
        const etait = avant.duel ? etapeIci(avant.duel, Date.now() + avant.decalage) : null;
        if (avant.duel && (etait?.etape !== "defi" || duel.a.moi)) setNote(duel.etat === "eteint" ? PDD.eteint : PDD.continueADistance);
        poserLive(null);
        return;
      }
      poserLive({ id, duel, salle: r.j.salle ?? avant.salle, decalage: duel.direct.maintenant - Date.now() });
    },
    [c.id, majDetails, poserLive],
  );
  const suivreDuel = useCallback(
    (id: string) => {
      const l = liveRef.current;
      if (l && l.id !== id && l.duel && seJoue(etapeIci(l.duel, Date.now() + l.decalage))) return;
      if (!l || l.id !== id) poserLive({ id, duel: null, salle: null, decalage: 0 });
      window.clearTimeout(relireBientot.current);
      relireBientot.current = window.setTimeout(() => void relireDuel(id), 400);
    },
    [poserLive, relireDuel],
  );
  // (l'horloge du duel, pour passer d'une étape à l'autre ; elle s'arrête quand les mentions ne se donnent plus)
  const avecDuel = Boolean(live?.duel);
  const idDuLive = live?.id;
  useEffect(() => {
    if (!avecDuel) return;
    let id = 0;
    const tic = () => {
      const t = Date.now();
      setHorloge(t);
      const l = liveRef.current;
      const ph = l?.duel ? etapeIci(l.duel, t + l.decalage) : null;
      if (ph?.etape === "verdict" && l && t + l.decalage > ph.fin + 5_000) window.clearInterval(id);
    };
    const t0 = window.setTimeout(tic, 0);
    id = window.setInterval(tic, 500);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(id);
    };
  }, [avecDuel, idDuLive]);
  // (rechargé en plein duel, ou le lien d'une notification : mon duel en direct reprend)
  const monDuelEnDirect = d?.duels?.find((x) => x.direct && x.direct.etape !== "verdict" && (x.a.moi || x.b?.moi))?.id;
  useEffect(() => {
    if (monDuelEnDirect) suivreDuel(monDuelEnDirect);
  }, [monDuelEnDirect, suivreDuel]);
  const duelDeLaSalle = salle?.duelDirect;
  useEffect(() => {
    if (duelDeLaSalle) suivreDuel(duelDeLaSalle);
  }, [duelDeLaSalle, suivreDuel]);
  // 🛋️ (les habitués du salon, 3 décembre 2026) celui qui me répond, sa fiche ; au plus une réplique toutes les 8 s
  const [habitueParle, setHabitueParle] = useState<{ k: Habitue["k"]; texte: string; e: ExpressionVisage; n: number } | null>(null);
  const [ficheHabitue, setFicheHabitue] = useState<Habitue | null>(null);
  const habitueDernier = useRef(0);
  const habitueTour = useRef(0);
  const lever = useCallback((x: PancarteVue) => {
    const k = ++numero;
    setLevee({ ...x, k });
    window.setTimeout(() => setLevee((y) => (y?.k === k ? null : y)), PANCARTE.montreeMs);
  }, []);
  const [occupe, setOccupe] = useState(false);
  // 🛋️ (lot FV2) la salle dépliée ; les bulles au-dessus des fauteuils ; la dernière réaction de chacun
  const [deplie, setDeplie] = useState(false);
  const [paroles, setParoles] = useState<Record<string, string>>({});
  const [emojis, setEmojis] = useState<Record<string, string>>({});
  // 📤 (lot FV5, le propriétaire : « il manque le bouton, quand j'ai réagi, pour envoyer sur WhatsApp, TikTok ou
  // Instagram ») après mon grand moment, la pastille « Envoyer ta réaction » ; son image se prépare pendant le moment
  const [pastille, setPastille] = useState<{ n: number; envoi: Envoi } | null>(null);
  const [envoi, setEnvoi] = useState<Envoi | null>(null);
  const preparation = useRef<Envoi | null>(null);
  const pastilleMinuteur = useRef(0);
  useEffect(() => () => window.clearTimeout(pastilleMinuteur.current), []);

  // (elle approche de l'écran : ce qui vit sur elle arrive)
  useEffect(() => {
    const el = art.current;
    if (!el || typeof IntersectionObserver === "undefined") return chargerDetails(c.id);
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && chargerDetails(c.id), { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [c.id, chargerDetails]);

  // (la taille de la vidéo, pour le grand moment)
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const lire = () => setTaille((t) => (t && t.L === el.clientWidth && t.H === el.clientHeight ? t : { L: el.clientWidth, H: el.clientHeight }));
    lire();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(lire) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const pop = useCallback((x: Omit<Pop, "k">) => {
    const k = ++numero;
    setPops((l) => [...l.slice(-3), { ...x, k }]);
    window.setTimeout(() => setPops((l) => l.filter((y) => y.k !== k)), 2700);
  }, []);
  // 🗂️ (7 décembre 2026) les cartouches de la salle : les deux derniers mots et pancartes, qui restent sous les fauteuils
  const [cartouches, setCartouches] = useState<Dit[]>([]);
  const dire = useCallback((x: Omit<Dit, "k">) => {
    const k = ++numero;
    setDits((l) => [...l, { ...x, k }].slice(-3));
    setCartouches((l) => [...l, { ...x, k }].slice(-SALLE_VIVANTE.motsMontres));
    window.setTimeout(() => setCartouches((l) => l.filter((y) => y.k !== k)), SALLE_VIVANTE.cartoucheMs);
    window.setTimeout(() => setDits((l) => l.map((y) => (y.k === k ? { ...y, part: true } : y))), 6500);
    window.setTimeout(() => setDits((l) => l.filter((y) => y.k !== k)), 7200);
  }, []);
  // 🪪 (lot FV7) un geste reçu ou envoyé : il passe au-dessus de son fauteuil, le temps d'un instant
  const montrerGeste = useCallback((cle: string, e: string) => {
    setEmojis((x) => ({ ...x, [cle]: e }));
    window.setTimeout(() => setEmojis((x) => (x[cle] === e ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== cle)) : x)), 3200);
  }, []);
  // 🎭 (30 novembre 2026, le soir, le propriétaire : « les têtes des autres figurines ne changent pas » ; « OK fais le »)
  // la figurine vivante de chacun de la salle, demandée une fois (comme dans les salons) ; quand il réagit, sa tête prend
  // l'émotion, le temps du moment
  const [vivantesDe, setVivantesDe] = useState<Record<string, FigurineVivante | null>>({});
  const vivantesDemandees = useRef(new Set<string>());
  const demanderVivante = useCallback(
    (q: string) => {
      if (vivantesDemandees.current.has(q)) return;
      vivantesDemandees.current.add(q);
      void fetch(`${ROUTE}?vivante=${encodeURIComponent(q)}&id=${encodeURIComponent(c.id)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : r.status >= 500 ? Promise.reject(new Error(String(r.status))) : {}))
        .then((j: { vivante?: FigurineVivante | null }) => {
          const v = j.vivante ?? null;
          setVivantesDe((x) => ({ ...x, [q]: v }));
          // (ses têtes, chargées d'avance : la bonne apparaît tout de suite)
          if (v) for (const src of Object.values(v.expressions)) if (src) new Image().src = src;
        })
        .catch(() => vivantesDemandees.current.delete(q));
    },
    [c.id],
  );
  const [tetesDe, setTetesDe] = useState<Record<string, { e: Moment["tete"]; teinte: string; k: number }>>({});
  // (3 décembre 2026, le propriétaire : « quand je réagis, ma figurine prend pas mal de place sur l'écran et peut cacher les
  // expressions des autres figurines » — les leurs arrivent une fois la mienne revenue à sa place)
  const finDeMonMoment = useRef(0);
  const apresMonMoment = () => Math.max(0, finDeMonMoment.current - Date.now());
  // (🌬️ la partie 1 du 1er décembre : le temps de son tour, 1,5 s — c'est la file de la salle qui attend la fin de mon
  // grand moment, plus la tête elle-même)
  const montrerTete = useCallback((cle: string, reaction: string | undefined) => {
    const m = momentDeReaction(reaction);
    if (!m) return;
    const k = ++numero;
    setTetesDe((x) => ({ ...x, [cle]: { e: m.tete, teinte: m.teinte, k } }));
    window.setTimeout(() => setTetesDe((x) => (x[cle]?.k === k ? Object.fromEntries(Object.entries(x).filter(([q]) => q !== cle)) : x)), SALLE_VIVANTE.siegeMs);
  }, []);
  // 🪪 (lot FV7) la fiche d'une figurine de la salle, et ceux qu'il ne veut plus voir (tout de suite, sans attendre le pouls)
  const [fiche, setFiche] = useState<Siege | null>(null);
  // 💬 (lot FV8) la discussion de la vidéo, dans une feuille
  const [discussion, setDiscussion] = useState(false);
  // ⏸ (29 novembre 2026, le propriétaire : « il manque le bouton pause […] en cliquant sur la vidéo ») un toucher sur la
  // vidéo la met en pause, un autre la relance ; le signe passe au milieu un instant
  const enPause = useApercuEnPause(c.id);
  const [eclair, setEclair] = useState<{ k: number; e: "pause" | "lecture" } | null>(null);
  const basculerPause = () => {
    const r = basculerPauseDeLApercu(c.id);
    if (r !== "pause" && r !== "lecture") return;
    const k = ++numero;
    setEclair({ k, e: r });
    window.setTimeout(() => setEclair((x) => (x?.k === k ? null : x)), 700);
  };
  const [caches, setCaches] = useState<string[]>([]);

  // 🛋️ (lot L1, la salle vivante — `lib/direct/salle-vivante.ts`) les réactions vues (la mienne comprise), le grand moment
  // d'un autre, la salle qui se tourne vers lui, le fil de lumière, les annonces, « ça divise », les arrivées
  const vues = useRef<ReactionVue[]>([]);
  const [sceneAutre, setSceneAutre] = useState<SceneAutre | null>(null);
  const finScene = useRef(0);
  const derniereScene = useRef(0);
  const [tournes, setTournes] = useState<{ vers: Record<string, "g" | "d">; non: string[]; k: number } | null>(null);
  const [lien, setLien] = useState<{ a: string; b: string; k: number } | null>(null);
  const [annonce, setAnnonce] = useState<{ texte: string; k: number } | null>(null);
  const [arrivees, setArrivees] = useState<string[]>([]);
  const [cartouche, setCartouche] = useState<Coupe | null>(null);
  // (🔥 la partie 1 du 1er décembre : les passages qui divisent où j'étais, gardés jusqu'à la fin de la vidéo — la carte s'y
  // ouvre, « regarder sans être dérangé »)
  const coupesVues = useRef<Coupe[]>([]);
  const [carteFin, setCarteFin] = useState<Coupe | null>(null);
  const dernierDivise = useRef(0);
  // 🗂️ (la partie 1 du 1er décembre) « ⏪ » : la vidéo repart deux secondes avant ce moment ; « ⏪ 0:26 » passe sur la vidéo
  const [retour, setRetour] = useState<{ t: number; k: number } | null>(null);
  // 🎚️ (la partie 1 du 1er décembre) les réactions qui arrivent en direct (la mienne, celles de la salle) : elles poussent sur
  // la courbe des émotions, à leur seconde (celles d'avant y sont déjà)
  const [bossesDirect, setBossesDirect] = useState<(BosseCourbe & { k: number })[]>([]);
  const pousser = useCallback((t: number, cle: string) => setBossesDirect((l) => [...l.slice(-39), { t, cle, p: 0, k: ++numero }]), []);
  // (🎚️ 7 décembre 2026, le propriétaire : « la courbe, je ne la vois pas sur les vidéos » — la frise de la maison attend
  // trois personnes ; sinon la salle la dessine avec ceux d'avant et moi)
  const friseSalle = useMemo(() => friseDeLaSalle(d?.frise, d?.avant ?? [], d?.miennes ?? []), [d?.frise, d?.avant, d?.miennes]);
  // 🌅 (la partie 1 du 1er décembre) l'ambiance autour des fauteuils : la réaction la plus fréquente des 15 dernières
  // secondes, vue dans la salle ouverte (la mienne comprise ; jamais les répliques des habitués) ; à égalité elle ne change
  // pas ; sans réaction pendant 15 s, le calme revient
  const [ambiance, setAmbiance] = useState<Ambiance | null>(null);
  const ambianceRef = useRef<Ambiance | null>(null);
  const ambianceVues = useRef<{ cle: string; t: number; recu: number }[]>([]);
  const recalculerAmbiance = useCallback(() => {
    const maintenant = Date.now();
    ambianceVues.current = ambianceVues.current.filter((y) => maintenant - y.recu < AMBIANCE.fenetreMs);
    const a = ambianceDeLaSalle(ambianceVues.current, maintenant, ambianceRef.current?.cle ?? null);
    if (a?.cle === ambianceRef.current?.cle && a?.t === ambianceRef.current?.t) return;
    ambianceRef.current = a;
    setAmbiance(a);
  }, []);
  const ambiancer = useCallback(
    (cle: string, t: number) => {
      ambianceVues.current = [...ambianceVues.current.slice(-59), { cle, t, recu: Date.now() }];
      recalculerAmbiance();
      window.setTimeout(recalculerAmbiance, AMBIANCE.fenetreMs + 50);
    },
    [recalculerAmbiance],
  );
  // 🌬️ (la partie 1 du 1er décembre) la salle respire : une réaction dans son fauteuil à la fois, 1,5 s (son geste, sa tête,
  // son badge) ; les suivantes attendent leur tour — après mon grand moment, celui d'un autre, un habitué qui parle —, 4 s au
  // plus, une par personne (sa dernière)
  const [anime, setAnime] = useState<Anime | null>(null);
  const fileSiege = useRef<EnAttente[]>([]);
  const finSiege = useRef(0);
  const finHabitue = useRef(0);
  const pompeSiege = useRef(0);
  useEffect(() => () => window.clearTimeout(pompeSiege.current), []);
  const pomper = useCallback(
    function pompe() {
      window.clearTimeout(pompeSiege.current);
      const maintenant = Date.now();
      const libre = Math.max(finSiege.current, finDeMonMoment.current, finScene.current, finHabitue.current);
      if (libre > maintenant) {
        pompeSiege.current = window.setTimeout(pompe, libre - maintenant + 30);
        return;
      }
      let x = fileSiege.current.shift();
      while (x && (x.limite < maintenant || !art.current?.querySelector(`.fv-gradin [data-siege="${CSS.escape(x.q)}"]`))) x = fileSiege.current.shift();
      if (!x) return;
      const k = ++numero;
      finSiege.current = maintenant + SALLE_VIVANTE.siegeMs;
      if (x.cle !== "pancarte") montrerTete(x.q, x.cle);
      setAnime({ q: x.q, geste: gesteDuSiege(x.cle) ?? "", badge: PSV.badge(x.e, x.t), k });
      pompeSiege.current = window.setTimeout(() => {
        setAnime((y) => (y?.k === k ? null : y));
        pompe();
      }, SALLE_VIVANTE.siegeMs);
    },
    [montrerTete],
  );
  const enfiler = useCallback(
    (x: Omit<EnAttente, "limite">) => {
      if (!x.e) return;
      const limite = Math.max(Date.now(), finDeMonMoment.current, finScene.current, finHabitue.current) + SALLE_VIVANTE.attenteMaxMs;
      fileSiege.current = [...fileSiege.current.filter((y) => y.q !== x.q), { ...x, limite }];
      pomper();
    },
    [pomper],
  );
  /** 🗂️ « ⏪ » : la vidéo repart deux secondes avant ce moment (l'écran des camps, s'il la cache, se range) */
  const rejouerA = (t: number) => {
    setEcranCamps(false);
    allerALaSecondeDeLApercu(c.id, Math.max(0, t - SALLE_VIVANTE.retourS));
    const k = ++numero;
    setRetour({ t, k });
    window.setTimeout(() => setRetour((x) => (x?.k === k ? null : x)), SALLE_VIVANTE.retourMs);
  };
  const [sauts, setSauts] = useState<Record<string, number>>({});
  const annoncer = useCallback((texte: string) => {
    const k = ++numero;
    setAnnonce({ texte, k });
    window.setTimeout(() => setAnnonce((x) => (x?.k === k ? null : x)), SALLE_VIVANTE.annonceMs);
  }, []);
  const relier = useCallback((a: string, b: string) => {
    const k = ++numero;
    setLien({ a, b, k });
    window.setTimeout(() => setLien((x) => (x?.k === k ? null : x)), SALLE_VIVANTE.lienMs);
  }, []);
  /** (la scène de la salle ouverte, et le fauteuil de chacun de ceux-là : sans l'un d'eux à l'écran, rien) */
  const geometrie = useCallback((qs: string[]): Geometrie | null => {
    const g = art.current?.querySelector<HTMLElement>(".fv-gradin");
    if (!g) return null;
    const rg = g.getBoundingClientRect();
    if (!(rg.width > 0 && rg.height > 0)) return null;
    const rps: DOMRect[] = [];
    for (const q of qs) {
      const el = g.querySelector<HTMLElement>(`[data-siege="${q}"] .fv-assise`);
      if (!el) return null;
      rps.push(el.getBoundingClientRect());
    }
    // (🛋️ lot FV8 : sur un ordinateur, la salle est haute et étroite — la scène reste à la mesure de sa largeur, posée
    // au-dessus des fauteuils)
    const H = Math.min(rg.height, Math.round(rg.width * 1.25));
    const bas = Math.max(...rps.map((r) => r.bottom));
    const haut = Math.max(0, Math.min(rg.height - H, Math.round(bas - rg.top + 16 - H)));
    return { L: rg.width, H, haut, de: Object.fromEntries(qs.map((q, i) => [q, { x: rps[i].left - rg.left + rps[i].width / 2, y: rps[i].bottom - rg.top - haut, h: rps[i].height }])) };
  }, []);
  /** (son grand moment fini : la salle se tourne vers lui ; ceux qui ont réagi à l'opposé, au même moment, font non de la tête) */
  const tourner = useCallback((vedettes: string[], cle: string, avant: ReactionVue[]) => {
    const g = art.current?.querySelector<HTMLElement>(".fv-gradin");
    if (!g) return;
    const centre = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2;
    };
    const sieges = [...g.querySelectorAll<HTMLElement>("[data-siege]")];
    const xs = sieges.filter((el) => vedettes.includes(el.dataset.siege ?? "")).map(centre);
    if (!xs.length) return;
    const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const vers: Record<string, "g" | "d"> = {};
    for (const el of sieges) {
      const q = el.dataset.siege ?? "";
      if (!q || vedettes.includes(q) || el.classList.contains("vide")) continue;
      vers[q] = centre(el) < cx ? "d" : "g";
    }
    const non = [...new Set(avant.filter((y) => opposees(y.cle, cle)).map((y) => y.q))];
    const k = ++numero;
    setTournes({ vers, non, k });
    window.setTimeout(() => setTournes((x) => (x?.k === k ? null : x)), SALLE_VIVANTE.salleReagitMs);
  }, []);
  /** ⚡ (un passage qui divise, autour de cette réaction : la cartouche sur la vidéo ; si j'en suis, la carte du duel) */
  const verifierDivise = useCallback((r: ReactionVue) => {
    const dv = diviseAutour(
      vues.current.filter((y) => y !== r),
      r,
    );
    if (!dv) return;
    const contre = dv.cote.some((y) => y.q === "toi") ? dv.face : dv.face.some((y) => y.q === "toi") ? dv.cote : [];
    const x: Coupe = { k: ++numero, t: dv.t, cote: dv.cote, face: dv.face, contre: contre.filter((y) => y.q !== "toi") };
    // (🔥 j'en suis : gardé pour la carte de la fin)
    if (x.contre.length) coupesVues.current = ajouterCoupe(coupesVues.current, x);
    const maintenant = Date.now();
    if (maintenant - dernierDivise.current < SALLE_VIVANTE.diviseEcartMs) return;
    dernierDivise.current = maintenant;
    setCartouche(x);
    window.setTimeout(() => setCartouche((y) => (y?.k === x.k ? null : y)), SALLE_VIVANTE.diviseMs);
  }, []);
  /**
   * 🛋️ (lot L1) une réaction d'un autre, vue dans la salle (en direct, ou d'avant, rejouée à sa seconde) : avec la mienne au
   * même moment, le fil de lumière et « … a ri avec toi » ; sinon son grand moment, si rien d'autre ne joue ; puis la salle
   * se tourne vers lui.
   */
  const voirReaction = useCallback(
    (x: Omit<ReactionVue, "recu"> & { cote?: CoteReaction; rush?: RushDUnCote }) => {
      const { cote: coteX, rush: rushX, ...reste } = x;
      const r: ReactionVue = { ...reste, recu: Date.now() };
      const avant = vues.current.filter((y) => r.recu - y.recu <= SALLE_VIVANTE.fraicheMs);
      vues.current = [...avant, r];
      if (!ouverteRef.current) return;
      verifierDivise(r);
      ambiancer(r.cle, r.t);
      // (🌬️ sans prendre la scène, sa réaction passe dans son fauteuil, à son tour)
      const siege = { q: r.q, cle: r.cle, e: reactionDuFil(r.cle)?.e ?? "", t: r.t };
      const mien = memeMomentQue(
        avant.filter((y) => y.q === "toi"),
        r,
      );
      if (mien) {
        relier("toi", r.q);
        annoncer(PSV.memeSeconde(reactionDuFil(r.cle)?.e ?? "", r.cle, r.prenom));
        enfiler(siege);
        return;
      }
      const maintenant = Date.now();
      if (maintenant < finDeMonMoment.current || maintenant < finScene.current || maintenant - derniereScene.current < SALLE_VIVANTE.ecartMomentsMs || !momentDeReaction(r.cle)) return enfiler(siege);
      const pareil = memeMomentQue(
        avant.filter((y) => y.q !== "toi"),
        r,
      );
      const duo = pareil ? geometrie([pareil.q, r.q]) : null;
      const geo = duo ?? geometrie([r.q]);
      if (!geo) return enfiler(siege);
      const qui = (duo && pareil ? [pareil, r] : [r]).map((y) => ({ q: y.q, prenom: y.prenom, figurine: y.figurine, ...(y === r && coteX && rushX ? { cote: coteX, rush: rushX } : {}) }));
      const id = `${c.id}-a${++numero}`;
      setSceneAutre({ id, cle: r.cle, qui, geo, ...(duo ? { ensemble: PSV.auMemeMoment(r.t) } : {}) });
      finScene.current = maintenant + SALLE_VIVANTE.momentAutreMs;
      derniereScene.current = maintenant;
      window.setTimeout(() => {
        setSceneAutre((y) => (y?.id === id ? null : y));
        tourner(
          qui.map((y) => y.q),
          r.cle,
          avant,
        );
        if (duo && pareil) relier(pareil.q, r.q);
        // (🌬️ revenu à sa place, il garde la tête de son émotion le temps d'un tour ; les autres attendent)
        for (const y of qui) montrerTete(y.q, r.cle);
        finSiege.current = Math.max(finSiege.current, Date.now() + SALLE_VIVANTE.siegeMs);
        pomper();
      }, SALLE_VIVANTE.momentAutreMs);
    },
    [c.id, annoncer, relier, geometrie, tourner, verifierDivise, enfiler, montrerTete, pomper, ambiancer],
  );
  /** ✍️😇😈 (lot AD4b) un mot écrit dit par un ange ou un démon : il jaillit de sa place, bouche ouverte, et le crie en
   * lettres BD (à la place de la petite bulle au-dessus du fauteuil). Faux si la salle n'est pas là pour le montrer. */
  const crierMot = useCallback(
    (x: { q: string; prenom: string; figurine: string | null; cote: CoteReaction; rush: RushDUnCote; texte: string }) => {
      if (!ouverteRef.current) return false;
      const geo = geometrie([x.q]);
      if (!geo) return false;
      const id = `${c.id}-m${++numero}`;
      setMoment(null);
      setSceneAutre({ id, cle: "mot", qui: [{ q: x.q, prenom: x.prenom, figurine: x.figurine, cote: x.cote, rush: x.rush, texte: x.texte }], geo, m: MOMENT_DU_COTE[x.cote] });
      const duree = Math.max(SALLE_VIVANTE.momentAutreMs, 1500 + dureeDuCri(x.texte));
      finScene.current = Date.now() + duree;
      derniereScene.current = Date.now();
      window.setTimeout(() => setSceneAutre((y) => (y?.id === id ? null : y)), duree);
      return true;
    },
    [c.id, geometrie],
  );

  // ⏱️ à chaque seconde de la vidéo qui joue : ce qui s'est passé à ce moment-là chez ceux d'avant
  const dernier = useRef<number | null>(null);
  /** (les mots que je viens de dire : déjà sur la vidéo, ils ne repassent qu'au prochain tour de la vidéo) */
  const ditsALInstant = useRef(new Set<string>());
  const detailsRef = useRef(d);
  useEffect(() => {
    detailsRef.current = d;
  }, [d]);
  useEffect(() => {
    ecouter(c.id, (t) => {
      const avant = dernier.current;
      dernier.current = t;
      // (⚖️ la vidéo se termine : la carte se retourne sur la question de son thème, une fois)
      if (!campsMontres.current && detailsRef.current?.camps && finDeLaVideo(avant, t, c.duree)) {
        campsMontres.current = true;
        setEcranCamps(true);
      }
      // (🔥 la partie 1 du 1er décembre : à la fin de la vidéo, le passage qui divise où j'étais — « Tu as réagi à un passage
      // qui divise », dans la salle ; pendant la vidéo, seulement la cartouche ⚡)
      if (coupesVues.current.length && finDeLaVideo(avant, t, c.duree)) {
        const x = coupeDeLaFin(coupesVues.current);
        coupesVues.current = [];
        // (👣 les premiers pas : le premier jour, une seule fin — l'écran des camps, où l'on voit déjà qui était en face)
        if (x && (voitDuelRef.current || !detailsRef.current?.camps)) setCarteFin(x);
      }
      // (la première seconde vue, un saut, ou la vidéo qui recommence : on repart d'ici, sans rafale)
      if (avant === null || t < avant - 0.5 || t - avant > 3) {
        ditsALInstant.current.clear();
        return;
      }
      const x = detailsRef.current;
      if (!x) return;
      for (const qui of x.avant)
        for (const r of qui.reactions)
          if (r.t > avant && r.t <= t) {
            const e = reactionDuFil(r.cle)?.e;
            if (e) pop({ prenom: qui.prenom, figurine: qui.figurine, e });
            voirReaction({ q: qui.cle, prenom: qui.prenom, figurine: qui.figurine, cle: r.cle, t: r.t, ...(r.cote && qui.angeDemon?.[r.cote] ? { cote: r.cote, rush: qui.angeDemon[r.cote] } : {}) });
          }
      for (const m of x.mots)
        if (m.t > avant && m.t <= t && !ditsALInstant.current.has(m.id)) {
          dire({ prenom: m.moi ? "Toi" : m.prenom, figurine: m.figurine, texte: m.texte, proche: m.proche, moi: m.moi, t: m.t, ...(m.cote ? { cote: m.cote } : {}) });
          // (😇😈 lot AD4b : dit par son ange ou son démon, il le crie depuis sa place)
          if (m.cote && m.rush && crierMot({ q: m.moi ? "toi" : m.q, prenom: m.prenom, figurine: m.figurine, cote: m.cote, rush: m.rush, texte: m.texte })) continue;
          // (🗂️ 7 décembre 2026 : son mot passe aussi en bulle au-dessus de son fauteuil, comme celui de quelqu'un qui est là)
          const qui = m.moi ? "toi" : m.q;
          setParoles((y) => ({ ...y, [qui]: m.texte }));
          window.setTimeout(() => setParoles((y) => (y[qui] === m.texte ? Object.fromEntries(Object.entries(y).filter(([k]) => k !== qui)) : y)), 3500);
        }
      // (📺 lot R9 : un moment commenté à cette seconde — la vidéo s'arrête, sa figurine surgit, puis la vidéo reprend)
      if (!commenteRef.current)
        for (const cm of x.commentaires ?? [])
          if (cm.t > avant && cm.t <= t && !ditsALInstant.current.has(`commentaire:${cm.q}`)) {
            ditsALInstant.current.add(`commentaire:${cm.q}`);
            if (!pauserPourCommentaire(c.id)) break;
            commenteRef.current = true;
            setCommente({ ...cm, k: Date.now() });
            break;
          }
      // (🪧 phase 1, P3 : une pancarte plantée à cette seconde se lève ; 🗂️ et sa cartouche passe dans la salle)
      for (const pc of x.pancartes ?? [])
        if (pc.t > avant && pc.t <= t && !ditsALInstant.current.has(`pancarte:${pc.q}`)) {
          lever(pc);
          dire({ prenom: pc.moi ? "Toi" : pc.prenom, figurine: pc.figurine, texte: pc.texte, proche: pc.proche, moi: pc.moi, t: pc.t, pancarte: true });
        }
    });
    return () => ecouter(c.id, null);
  }, [c.id, c.duree, ecouter, pop, dire, lever, voirReaction, crierMot]);

  // 🔴 (lot FV2) ce qui se passe dans la salle, en direct : leurs réactions et leurs mots, tout de suite
  useEffect(() => {
    ecouterSalle(c.id, (evenements) => {
      for (const e of evenements) {
        // (⚔️ lot L2 : un duel en direct dans la salle — on le relit tout de suite)
        if (e.sorte === "duel") {
          suivreDuel(e.duel);
          continue;
        }
        if (e.sorte === "reaction") {
          const em = reactionDuFil(e.reaction)?.e;
          if (!em) continue;
          pop({ prenom: e.prenom, figurine: e.figurine, e: em, direct: true });
          setEmojis((x) => ({ ...x, [e.cle]: em }));
          // (🛋️ lot L1 : dans la rangée du fil, sa tête saute avec son émoji)
          setSauts((x) => ({ ...x, [e.cle]: ++numero }));
          pousser(e.t ?? secondeDeLApercu(c.id) ?? dernier.current ?? 0, e.reaction);
          voirReaction({ q: e.cle, prenom: e.prenom, figurine: e.figurine, cle: e.reaction, t: e.t ?? secondeDeLApercu(c.id) ?? dernier.current ?? 0, ...(e.cote && e.rush ? { cote: e.cote, rush: e.rush } : {}) });
        } else if (e.sorte === "geste") {
          // (🪪 lot FV7 : un geste vers quelqu'un de la salle — moi peut-être)
          const g = gesteDuFil(e.geste);
          if (!g) continue;
          const vers = e.aMoi ? "toi" : e.a;
          pop({ prenom: P.gesteVers(e.prenom, "", e.aMoi ? P.toi : e.aPrenom).trim(), figurine: e.figurine, e: g.e, direct: true });
          montrerGeste(vers, g.e);
        } else if (e.sorte === "pancarte") {
          // (🗂️ la partie 1 du 1er décembre : quelqu'un de la salle plante sa pancarte — sa cartouche, avec sa seconde ; dans son
          // fauteuil, il hoche la tête, « 🪧 0:26 » ; elle se lèvera à sa seconde pour qui repassera)
          const pc: PancarteVue = { q: e.cle, prenom: e.prenom, figurine: e.figurine, texte: e.texte, t: e.t, le: e.le, moi: false, proche: e.proche };
          dire({ prenom: e.prenom, figurine: e.figurine, texte: e.texte, proche: e.proche, moi: false, direct: true, t: e.t, pancarte: true });
          ditsALInstant.current.add(`pancarte:${pc.q}`);
          majDetails(c.id, (x) => ({ ...x, pancartes: [...(x.pancartes ?? []).filter((y) => y.q !== pc.q), pc].sort((a, b) => a.t - b.t) }));
          if (ouverteRef.current) enfiler({ q: e.cle, cle: "pancarte", e: "🪧", t: e.t });
        } else {
          dire({ prenom: e.prenom, figurine: e.figurine, texte: e.texte, proche: e.proche, moi: false, direct: true, ...(typeof e.t === "number" ? { t: e.t } : {}), ...(e.cote ? { cote: e.cote } : {}) });
          // (son mot est aussi dans la discussion de la vidéo : 💬 le compte)
          majDetails(c.id, (x) => ({ ...x, coms: x.coms + 1 }));
          // (😇😈 lot AD4b : dit par son ange ou son démon, il le crie depuis sa place)
          if (e.cote && e.rush && crierMot({ q: e.cle, prenom: e.prenom, figurine: e.figurine, cote: e.cote, rush: e.rush, texte: e.texte })) continue;
          setParoles((x) => ({ ...x, [e.cle]: e.texte }));
          window.setTimeout(() => setParoles((x) => (x[e.cle] === e.texte ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== e.cle)) : x)), 3500);
        }
      }
    });
    return () => ecouterSalle(c.id, null);
  }, [c.id, ecouterSalle, pop, dire, majDetails, montrerGeste, voirReaction, crierMot, suivreDuel, enfiler, pousser]);

  const reagir = async (cle: string, sansAsseoir = false) => {
    if (invite) return invite();
    const r = reactionDuFil(cle);
    if (!r) return;
    // (🛋️ lot D2a : cinq par vidéo, dix secondes entre deux)
    const lim = etatDesReactions(mesInstants, Date.now());
    if (!lim.reste) return setNote(P.toutDit);
    if (lim.attendreMs) return setNote(P.attendsUnPeu(Math.ceil(lim.attendreMs / 1000)));
    // (🛋️ lot D2c de « Découvrir simplifié » : réagir depuis la carte du fil, c'est s'asseoir — le canapé s'ouvre, et ma
    // réaction jaillit de ma place, jamais sur la vidéo ; si la salle refuse, elle se joue comme avant)
    if (DECOUVRIR_SIMPLE && !ouverte && !sansAsseoir && moi && momentDeReaction(cle)) return asseoirPuisReagir(cle);
    const instants = [...mesInstants, Date.now()];
    setMesInstants(instants);
    try {
      localStorage.setItem(cleLimite, JSON.stringify(instants));
    } catch {
      /* (navigation privée : la limite tient le temps de la visite) */
    }
    // (🔁 30 novembre 2026, le soir, le propriétaire : son moment disait « à 0:00 » — le lecteur ne répondait pas à cet
    // instant : la dernière seconde vue de cette vidéo, plutôt que zéro)
    const t = secondeDeLApercu(c.id) ?? dernier.current ?? 0;
    setMaReaction(r.e);
    const gm = momentDeReaction(cle);
    // 😇😈 (lot AD4) assis, mon ange ou mon démon réagit à ma place, si je l'ai choisi
    const coteChoisi = ouverte && angeDemon && coteCanape !== "moi" ? coteCanape : undefined;
    if (moi && gm) {
      const id = `${c.id}-${++numero}`;
      // (🛋️ lot FV6, le propriétaire : « au lieu que ma figurine prenne la forme de l'animation, j'ai juste un émoticône et
      // l'animation va sur la vidéo » — la salle ouverte, c'est ma figurine, dans son fauteuil, qui prend la scène)
      // (🫶 lot L1 : quelqu'un de la salle a réagi pareil, au même moment — nous montons ensemble ; sa scène à lui s'efface)
      const pareil = ouverte
        ? memeMomentQue(
            vues.current.filter((y) => y.q !== "toi"),
            { q: "toi", cle, t, recu: Date.now() },
          )
        : null;
      const duo = pareil ? geometrie(["toi", pareil.q]) : null;
      const geo = ouverte ? (duo ?? geometrie(["toi"])) : null;
      const salleM: MomentToi["salle"] = geo ? { L: geo.L, H: geo.H, haut: geo.haut, de: geo.de.toi, ...(duo && pareil ? { deAvec: geo.de[pareil.q] } : {}) } : undefined;
      setSceneAutre(null);
      finScene.current = 0;
      // (🌬️ ma réaction passe avant : celle qui jouait dans un fauteuil s'arrête)
      setAnime(null);
      setMoment({ id, cle, ...(coteChoisi ? { cote: coteChoisi } : {}), ...(salleM ? { salle: salleM } : {}), ...(duo && pareil ? { avec: { q: pareil.q, prenom: pareil.prenom, figurine: pareil.figurine }, ensemble: PSV.auMemeMoment(t) } : {}) });
      if (duo && pareil)
        window.setTimeout(() => {
          relier("toi", pareil.q);
          annoncer(PSV.memeSeconde(r.e, cle, pareil.prenom));
        }, MON_MOMENT_MS);
      finDeMonMoment.current = Date.now() + MON_MOMENT_MS;
      window.setTimeout(() => setMoment((m) => (m?.id === id ? null : m)), MON_MOMENT_MS);
      // (📤 l'image se prépare tout de suite ; touchée encore, la même — la pastille arrive à la fin du moment, 6 s)
      const neuve: DemandeEnvoi = { video: { id: c.id, titre: c.titre }, t: Math.round(t * 10) / 10, e: gm.cle };
      const avant = preparation.current;
      const e = avant && memeMoment(avant.demande, neuve) ? avant : { demande: neuve, brouillon: preparerMoment(neuve) };
      preparation.current = e;
      const n = Date.now();
      setPastille(null);
      window.clearTimeout(pastilleMinuteur.current);
      pastilleMinuteur.current = window.setTimeout(() => {
        setPastille({ n, envoi: e });
        pastilleMinuteur.current = window.setTimeout(() => setPastille((x) => (x?.n === n ? null : x)), MOMENT_PARTAGE.pastille);
      }, Math.min(GRAND_MOMENT.ms, 2600));
    } else pop({ prenom: "Toi", figurine: moi, e: r.e });
    // (🎚️ elle pousse sur la courbe des émotions, à sa seconde — sans la frise de la maison, la courbe dessinée sur le
    // téléphone la compte déjà, avec les miennes)
    if (d?.frise) pousser(t, cle);
    // (🛋️ lot L1 : ma réaction compte dans la salle — « ça divise », et « au même moment » pour celles qui suivent)
    const mienne: ReactionVue = { q: "toi", prenom: P.toi, figurine: moi, cle, t, recu: Date.now() };
    vues.current = [...vues.current.filter((y) => mienne.recu - y.recu <= SALLE_VIVANTE.fraicheMs), mienne];
    if (ouverte) {
      verifierDivise(mienne);
      ambiancer(cle, t);
    }
    // (🛋️ un habitué de la salle me répond, chacun son tour — seulement la salle ouverte, jamais pendant que j'écris)
    if (ouverte && habitues.length && !texte.trim() && Date.now() - habitueDernier.current >= HABITUES_REGLES.ecartMs) {
      const h = quiRepond(habitues, habitueTour.current++);
      const dit = h ? repliqueDHabitue(h, cle, t, Boolean(d?.jeunes)) : null;
      if (h && dit) {
        habitueDernier.current = Date.now();
        const n = ++numero;
        // (il attend que ma figurine soit revenue à sa place : elle ne le cache plus)
        const attente = apresMonMoment() > 0 ? apresMonMoment() + RETOUR_A_SA_PLACE_MS : HABITUES_REGLES.delaiMs;
        // (🌬️ pendant qu'il parle, les réactions des autres attendent leur tour)
        finHabitue.current = Date.now() + attente + HABITUES_REGLES.animeMs;
        window.setTimeout(() => setHabitueParle({ k: h.k, texte: dit, e: teteDHabitue(h, cle), n }), attente);
        window.setTimeout(() => setHabitueParle((x) => (x?.n === n ? null : x)), attente + HABITUES_REGLES.animeMs);
      }
    }
    const rep = await poster({ action: "reagir", id: c.id, t: Math.round(t * 10) / 10, cle, ...(coteChoisi ? { cote: coteChoisi } : {}) }).catch(() => null);
    const j = (await rep?.json().catch(() => ({}))) as { garde?: boolean; error?: string } | undefined;
    if (!rep?.ok) return setNote(j?.error ?? P.panne);
    marquerDedans(c.id);
    // (⭐ les chaînes de la semaine : un ❤️ ou un 👏 gardé compte pour sa chaîne — la ligne de 3 s le dit)
    if (j?.garde && reactionQuiCompte(r.cle) && c.chaine && !c.figurine) window.dispatchEvent(new CustomEvent<AimeDansLeFil>(EVENEMENT_AIME, { detail: { chaine: c.chaine, e: r.e } }));
    majDetails(c.id, (x) => ({ ...x, reagi: x.miennes.length ? x.reagi : x.reagi + 1, miennes: [...x.miennes, { t, cle: r.cle }] }));
    if (!premiereReactionDite || j?.garde === false) {
      premiereReactionDite = true;
      setNote(j?.garde === false ? P.tuAsReagiCache : P.tuAsReagi);
    }
  };

  const envoyer = async (avecAccord: boolean) => {
    if (invite) return invite();
    const t0 = texte.replace(/\s+/g, " ").trim();
    if (!t0 || occupe) return;
    if (!avecAccord && !accordDonne()) return setAccord("dire");
    if (avecAccord) donnerAccord();
    setAccord(false);
    setOccupe(true);
    const t = secondeDeLApercu(c.id) ?? dernier.current ?? 0;
    // 😇😈 (lot AD4b) assis, mon ange ou mon démon dit mon mot, si je l'ai choisi
    const coteChoisi = ouverte && angeDemon && coteCanape !== "moi" ? coteCanape : undefined;
    const rep = await poster({ action: "dire", id: c.id, t: Math.round(t * 10) / 10, texte: t0, accord: true, ...(coteChoisi ? { cote: coteChoisi } : {}) }).catch(() => null);
    const j = (await rep?.json().catch(() => ({}))) as { ecrit?: { id: string; cote?: CoteReaction }; error?: string } | undefined;
    setOccupe(false);
    if (!rep?.ok || !j?.ecrit) return setNote(j?.error ?? P.panne);
    setTexte("");
    setNote("");
    ditsALInstant.current.add(j.ecrit.id);
    marquerDedans(c.id);
    const parCote = j.ecrit.cote && angeDemon?.[j.ecrit.cote] ? j.ecrit.cote : undefined;
    if (!(parCote && angeDemon && crierMot({ q: "toi", prenom: "Toi", figurine: moi, cote: parCote, rush: angeDemon[parCote], texte: t0 }))) {
      setParoles((x) => ({ ...x, toi: t0 }));
      window.setTimeout(() => setParoles((x) => (x.toi === t0 ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== "toi")) : x)), 3500);
    }
    dire({ prenom: "Toi", figurine: moi, texte: t0, proche: false, moi: true, t, ...(parCote ? { cote: parCote } : {}) });
    majDetails(c.id, (x) => ({ ...x, coms: x.coms + 1, mots: [...x.mots, { id: j.ecrit!.id, q: "", prenom: "Toi", texte: t0, t, le: Date.now(), moi: true, proche: false, figurine: moi, ...(parCote && angeDemon ? { cote: parCote, rush: angeDemon[parCote] } : {}) }] }));
  };

  // 🪧 (phase 1, P3) toucher sa figurine : la seconde est prise là, on écrit 3 ou 4 mots, « 🪧 Planter à 1:14 »
  const maPancarte = d?.pancartes?.find((x) => x.moi) ?? null;
  // 👣 (les premiers pas, lot 3 : `docs/univers/premiers-pas.md`) le premier jour, la carte ne garde que la vidéo, la
  // salle, les réactions et le camp ; le reste s'ouvre jour après jour (`DEBLOCAGE`)
  const voitPancarte = useDebloque("pancarte");
  const voitCourbe = useDebloque("courbe");
  const voitBandeau = useDebloque("bandeauEclair");
  const voitMot = useDebloque("direUnMot");
  const voitDiscussion = useDebloque("discussionVideo");
  const voitJeux = useDebloque("jeuxSalle");
  const voitDuel = useDebloque("lancerDuel");
  const voitDuelRef = useRef(voitDuel);
  voitDuelRef.current = voitDuel;
  const ouvrirPlanter = () => {
    if (invite) return invite();
    if (maPancarte) return setNote(PHRASES_PANCARTE.dejaPlantee);
    setPlanter({ t: Math.floor(secondeDeLApercu(c.id) ?? dernier.current ?? 0) });
  };
  const planterPancarte = async (avecAccord: boolean) => {
    const t0 = textePancarte.replace(/\s+/g, " ").trim();
    if (!planter || !t0 || occupe) return;
    if (!avecAccord && !accordDonne()) return setAccord("planter");
    if (avecAccord) donnerAccord();
    setAccord(false);
    setOccupe(true);
    const r = await appeler<{ pancarte?: PancarteVue }>(ROUTE, { action: "planter", id: c.id, t: planter.t, texte: t0, accord: true });
    setOccupe(false);
    const pc = r.j.pancarte;
    if (!r.ok || !pc) return setNote(r.j.error ?? P.panne);
    setPlanter(null);
    setTextePancarte("");
    setNote(PHRASES_PANCARTE.plantee(pc.t));
    marquerDedans(c.id);
    majDetails(c.id, (x) => ({ ...x, pancartes: [...(x.pancartes ?? []).filter((y) => !y.moi), pc].sort((a, b) => a.t - b.t) }));
    lever(pc);
    dire({ prenom: "Toi", figurine: moi, texte: pc.texte, proche: false, moi: true, t: pc.t, pancarte: true });
    ditsALInstant.current.add(`pancarte:${pc.q}`);
  };
  const choisirMonCamp = async (camp: 1 | 2) => {
    if (invite) return invite();
    if (occupe) return;
    setOccupe(true);
    const r = await appeler<{ camps?: CampsVus }>(ROUTE, { action: "camp", id: c.id, camp });
    setOccupe(false);
    const cv = r.j.camps;
    if (!r.ok || !cv) return setNote(r.j.error ?? P.panne);
    marquerDedans(c.id);
    majDetails(c.id, (x) => ({ ...x, camps: cv }));
  };
  /**
   * ⚖️ (lot QS1 de `question-de-sortie.md`) en sortant du salon sans y avoir réagi : la vidéo s'assombrit, la question de
   * son thème s'écrit en grand dessus, ses deux camps en gros boutons sous ma figurine (l'ange et le démon, quand leurs
   * images existeront). Réagi dans le salon, ou déjà mon camp : rien. Un camp touché : le duel est proposé (jour 2).
   */
  const entreDansLeSalon = useRef(0);
  useEffect(() => {
    if (plein) entreDansLeSalon.current = Date.now();
  }, [plein]);
  const reagiDansLeSalon = entreDansLeSalon.current > 0 && mesInstants.some((t) => t >= entreDansLeSalon.current);
  const [questionPrise, setQuestionPrise] = useState(false);
  // 💥 (lot QS3, maquette AD2 validée le 17 décembre 2026) le camp touché : ce côté jaillit en grand (onde, gerbe
  // d'émojis du camp) et crie ses mots en lettres BD qui sortent de sa bouche ; l'autre se rassoit. La question reste
  // le temps du cri, puis la suite (le duel proposé, ou « ton camp »).
  const [cri, setCri] = useState<1 | 2 | null>(null);
  const qsRef = useRef<HTMLDivElement>(null);
  const figAnge = useRef<HTMLElement>(null);
  const figDemon = useRef<HTMLElement>(null);
  const questionVue = (question && !invite && Boolean(d?.camps) && !d?.camps?.mien && !reagiDansLeSalon) || cri !== null;
  useEffect(() => {
    // (rien à demander : elle se range tout de suite)
    if (question && d && !questionVue && !questionPrise) onQuestionFinie?.();
  }, [question, d, questionVue, questionPrise, onQuestionFinie]);
  const repondreQuestion = async (camp: 1 | 2) => {
    if (questionPrise || cri !== null) return;
    setQuestionPrise(true);
    const texte = d?.camps?.cotes[camp - 1]?.texte ?? "";
    const finDuCri = Date.now() + dureeDuCri(`${texte} !`) + 500;
    setCri(camp);
    const r = await appeler<{ camps?: CampsVus }>(ROUTE, { action: "camp", id: c.id, camp });
    const cv = r.j.camps;
    if (!r.ok || !cv) {
      setCri(null);
      setQuestionPrise(false);
      return setNote(r.j.error ?? P.panne);
    }
    await new Promise((ok) => window.setTimeout(ok, Math.max(0, finDuCri - Date.now())));
    setCri(null);
    setQuestionPrise(false);
    marquerDedans(c.id);
    majDetails(c.id, (x) => ({ ...x, camps: cv }));
    onQuestionFinie?.();
    const k = cv.cotes[camp - 1];
    if (voitDuel) setDuelVue({ sorte: "proposition" });
    else setNote(PHRASES_CAMPS.tonCamp(k.e, k.texte));
  };
  /** 🎭 (lot D4) ma réaction, aussi dans mon fil Figurines : un moment commenté, ma figurine et ma réaction à sa seconde */
  const mettreDansMonFil = async (x: Envoi): Promise<string | null> => {
    const reaction = { surprise: "choc", fache: "colere" }[x.demande.e as string] ?? x.demande.e;
    const r = await appeler<{ commentaire?: CommentaireVu }>(ROUTE, { action: "commenter", id: c.id, t: Math.floor(x.demande.t), sorte: "reaction", reaction });
    if (r.ok && r.j.commentaire) {
      majDetails(c.id, (y) => ({ ...y, commentaires: [...(y.commentaires ?? []).filter((z) => !z.moi), r.j.commentaire as CommentaireVu].sort((a, b) => a.t - b.t) }));
      return null;
    }
    return r.j.error ?? P.panne;
  };
  const finCommentaire = useCallback(() => {
    commenteRef.current = false;
    setCommente(null);
    reprendreApresCommentaire(c.id);
  }, [c.id]);
  const enleverCommentaire = async (x: CommentaireVu) => {
    finCommentaire();
    majDetails(c.id, (y) => ({ ...y, commentaires: (y.commentaires ?? []).filter((z) => z.q !== x.q) }));
    const r = await appeler(ROUTE, x.moi ? { action: "commentaire-effacer", id: c.id } : { action: "commentaire-signaler", id: c.id, q: x.q });
    setNote(r.ok ? (x.moi ? PHRASES_COMMENTAIRE.efface : PHRASES_COMMENTAIRE.signale) : (r.j.error ?? P.panne));
  };
  const enleverPancarte = async (x: PancarteVue) => {
    setLevee(null);
    majDetails(c.id, (y) => ({ ...y, pancartes: (y.pancartes ?? []).filter((z) => z.q !== x.q) }));
    const r = await appeler(ROUTE, x.moi ? { action: "pancarte-effacer", id: c.id } : { action: "pancarte-signaler", id: c.id, q: x.q });
    setNote(r.ok ? (x.moi ? PHRASES_PANCARTE.effacee : PHRASES_PANCARTE.signalee) : (r.j.error ?? P.panne));
  };

  // 🛋️ (lot FV2) la salle, là maintenant ; dépliée seulement quand on y est (déplier, c'est entrer) — 🛋️ (lot FV6)
  // dépliée, elle prend tout l'écran avec la vidéo ; replier (glisser vers le bas, « Replier ») ramène au fil
  const dedans = Boolean(salle?.moi);
  const ouverte = deplie && dedans && plein;
  // ⚔️ (lot L2) le duel en direct : relu toutes les 3 s pendant qu'il se joue (la salle ouverte, ou si j'y joue), puis le
  // temps des mentions ; sa scène prend la place des fauteuils
  const liveId = live?.id;
  const joueurLive = Boolean(live?.duel && (live.duel.a.moi || live.duel.b?.moi));
  useEffect(() => {
    if (!liveId || !(ouverte || joueurLive)) return;
    let fini = false;
    let minuteur = 0;
    const suite = () => {
      const l = liveRef.current;
      if (fini || !l || l.id !== liveId) return;
      const ph = l.duel ? etapeIci(l.duel, Date.now() + l.decalage) : null;
      if (ph?.etape === "verdict" && Date.now() + l.decalage > ph.fin + 5_000) return;
      void relireDuel(liveId).finally(() => {
        if (!fini) minuteur = window.setTimeout(suite, ph?.etape === "verdict" ? DUEL_DIRECT.relireVerdictMs : DUEL_DIRECT.relireMs);
      });
    };
    // (la salle vient de s'ouvrir : on relit tout de suite)
    minuteur = window.setTimeout(suite, 300);
    return () => {
      fini = true;
      window.clearTimeout(minuteur);
    };
  }, [liveId, ouverte, joueurLive, relireDuel]);
  const phLive = live?.duel && horloge ? etapeIci(live.duel, horloge + live.decalage) : null;
  const sceneDirecte = Boolean(ouverte && salle && live?.duel && phLive && phLive.etape !== "defi" && sceneFermee !== live.id);
  // ⚔️ (lot L2, suite — `duel-distance.ts`) le duel à distance : sa scène aussi prend la place des fauteuils ; en haut de la
  // salle, le défi qui m'attend ou les duels sur ce moment
  const duelEnScene = duelVue?.sorte === "scene" ? d?.duels?.find((x) => x.id === duelVue.id) : undefined;
  const sceneDistance = Boolean(ouverte && salle && duelEnScene && !sceneDirecte);
  const duelsSalle = duelsDeLaSalle(d?.duels);
  // ⚔️ (lot D3a de « Découvrir simplifié ») le duel qu'on voit dans le fil, sur la vidéo ; ceux du canapé qui se défient
  const aLaUne = DECOUVRIR_SIMPLE ? duelALaUne(d?.duels) : null;
  const sePlacentEnDuel = DECOUVRIR_SIMPLE ? enDuelAvecCote(d?.duels) : undefined;
  // ⚔️ (lot D3b) qui pense le contraire, sur le canapé ; les duels sur la frise (un toucher : on le regarde)
  const contraires = DECOUVRIR_SIMPLE ? pensentLeContraire(d?.camps) : undefined;
  const duelsFrise = DECOUVRIR_SIMPLE ? duelsSurLaFrise(d?.duels) : [];
  const regarderLeDuel = (id: string) => (invite ? invite() : setDuelVue({ sorte: "scene", id }));
  const [carteDuelsFermee, setCarteDuelsFermee] = useState(false);
  const duelSuivant = (id: string) => {
    const l = duelsDeLaSalle(d?.duels);
    const i = l.findIndex((x) => x.id === id);
    const prochain = l.length > 1 ? l[(i + 1) % l.length] : undefined;
    return prochain && prochain.id !== id ? () => setDuelVue({ sorte: "scene", id: prochain.id }) : undefined;
  };
  useEffect(() => {
    ouverteRef.current = ouverte;
    if (ouverte) return;
    setSceneAutre(null);
    setCartouche(null);
    setCarteFin(null);
    fileSiege.current = [];
    setAnime(null);
    ambianceVues.current = [];
    ambianceRef.current = null;
    setAmbiance(null);
  }, [ouverte]);
  // 👋 (lot L1) une arrivée se voit : « Aurelia vient d'entrer dans la salle », sa figurine se pose dans son fauteuil
  const dejaDedans = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!ouverte || !salle) {
      dejaDedans.current = null;
      return;
    }
    const ici = salle.dedans.filter((x) => !caches.includes(x.cle));
    const avant = dejaDedans.current;
    dejaDedans.current = new Set(ici.map((x) => x.cle));
    if (!avant) return;
    const neufs = ici.filter((x) => !avant.has(x.cle));
    if (!neufs.length) return;
    annoncer(PSV.arrive(neufs[0].prenom));
    setArrivees(neufs.map((x) => x.cle));
    const t = window.setTimeout(() => setArrivees([]), SALLE_VIVANTE.arriveeMs);
    return () => window.clearTimeout(t);
  }, [ouverte, salle, caches, annoncer]);
  /** ＋ (lot L1) inviter quelqu'un dans la salle : le lien de la vidéo (le partage du téléphone, sinon copié) */
  const inviter = async () => {
    // (🔗 5 décembre 2026 : la vidéo et sa salle — plus sa discussion)
    const url = `${window.location.origin}${lienSalle(c.id)}`;
    const texte = PSV.invitation(c.titre);
    try {
      if (navigator.share) return void (await navigator.share({ title: "ClikMe", text: texte, url }));
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(`${texte} ${url}`);
      setNote(PSV.lienCopie);
    } catch {
      setNote(url);
    }
  };
  // 🛋️ les habitués assis : selon les vraies personnes là maintenant, dans les fauteuils restés libres
  // (leurs figurines : celles des amis de l'essai du visage — sans figurine prête, pas d'habitué)
  const figsHabitues = useFigurinesHabitues(ouverte);
  const habitues = useMemo(() => {
    if (!salle) return [];
    const cq = new Set(caches);
    const la = salle.dedans.filter((x) => !cq.has(x.cle));
    const ici = new Set(la.map((x) => x.cle));
    const avantN = (d?.avant ?? []).filter((a) => !ici.has(a.cle) && !cq.has(a.cle)).length;
    const pris = Math.min(FIL_PRESENCE.fauteuils - 1, la.length + avantN);
    return habituesAssis(la.length, FIL_PRESENCE.fauteuils - 1 - pris, figsHabitues.length);
  }, [salle, d, caches, figsHabitues.length]);
  useEffect(() => {
    if (!ouverte) setFicheHabitue(null);
  }, [ouverte]);
  // (🎭 la salle ouverte : la figurine vivante de ceux qu'on y voit, demandée une fois chacun)
  useEffect(() => {
    if (!ouverte || !salle) return;
    const ici = salle.dedans.map((x) => x.cle);
    const avant = (d?.avant ?? []).map((a) => a.cle).filter((q) => !ici.includes(q));
    for (const q of [...ici, ...avant].filter((q) => !caches.includes(q)).slice(0, FIL_PRESENCE.fauteuils - 1)) demanderVivante(q);
  }, [ouverte, salle, d, caches, demanderVivante]);
  // (🪪 lot FV7 : la salle repliée, sa fiche se ferme — 🎮 lot FV9 : et les jeux à lancer)
  useEffect(() => {
    if (ouverte) return;
    setFiche(null);
    setLancer(null);
    setMenuJeux(false);
  }, [ouverte]);

  // 🎮 (lot FV9, le propriétaire : « il manque aussi les 2 jeux ») LES JEUX DES SALONS, DANS LA SALLE : le jeu en cours
  // arrive avec le pouls (mes gestes s'y voient tout de suite) ; ses étapes suivent l'heure du serveur
  const [jeu, setJeu] = useState<JeuVu | null>(null);
  const [heureJeu, setHeureJeu] = useState(0);
  const [menuJeux, setMenuJeux] = useState(false);
  const [lancer, setLancer] = useState<{ sorte: "accord" | "defi"; a?: string } | null>(null);
  const decalageJeu = useRef(0);
  useEffect(() => {
    if (!salle) return;
    decalageJeu.current = salle.maintenant - Date.now();
    const j = salle.jeu;
    if (j === undefined) return;
    setJeu((avant) => (j && avant?.id === j.id ? { ...j, votes: { ...avant.votes, ...j.votes }, ...(avant.temoins || j.temoins ? { temoins: { ...(avant.temoins ?? {}), ...(j.temoins ?? {}) } } : {}) } : (j ?? null)));
  }, [salle]);
  useEffect(() => {
    if (!jeu) return;
    const tic = () => {
      const ms = Date.now() + decalageJeu.current;
      setHeureJeu(ms);
      if (etapeDuJeu(jeu, ms) === "fini") setJeu(null);
    };
    tic();
    const t = window.setInterval(tic, 500);
    return () => window.clearInterval(t);
  }, [jeu]);
  const presentsJeu = useMemo((): PresentSalon[] => {
    if (!salle) return [];
    const image = (src: string | null) => (src ? { src, srcset: "", largeur: 0, hauteur: 0, flou: "" } : null);
    return [
      ...(salle.cle ? [{ q: salle.cle, prenom: P.toi, figurine: image(moi), place: 0, arrive: 0 }] : []),
      ...salle.dedans.filter((x) => !caches.includes(x.cle)).map((x) => ({ q: x.cle, prenom: x.prenom, figurine: image(x.figurine), place: 0, arrive: 0 })),
    ];
  }, [salle, moi, caches]);
  const noteJeu = (texte: string) => {
    setNote(texte);
    window.setTimeout(() => setNote((n) => (n === texte ? "" : n)), 3600);
  };
  const jouerPoster = async (corps: Record<string, unknown>) => {
    const une = async () => {
      const r = await poster({ id: c.id, ...corps }).catch(() => null);
      return { ok: Boolean(r?.ok), j: ((await r?.json().catch(() => ({}))) ?? {}) as { jeu?: JeuVu; error?: string } };
    };
    const r = await une();
    // (🔁 30 novembre 2026, le soir, le propriétaire : « Entre dans la salle pour jouer » alors qu'il y était — le serveur
    // l'avait perdu : il y rentre, et son geste repart, une fois)
    if (!r.ok && r.j.error === P.entrerPourJouer && dedans && !(await entrer(c.id))) return une();
    return r;
  };
  /** (les secondes qui restent à la vidéo, pour « à la fin de la vidéo » ; 0 : on ne sait pas) */
  const resteVideo = () => {
    const t = secondeDeLApercu(c.id);
    return c.duree > 0 && t !== null ? Math.max(0, Math.floor(c.duree - t)) : 0;
  };
  const lancerAccord = async (texte: string): Promise<string | null> => {
    const r = await jouerPoster({ action: "jeu", sorte: "accord", texte });
    if (!r.ok) return r.j.error || P.panne;
    setJeu(r.j.jeu ?? null);
    setLancer(null);
    return null;
  };
  const lancerDefi = async (a: string, texte: string, quand: number | "fin"): Promise<string | null> => {
    const r = await jouerPoster({ action: "jeu", sorte: "defi", a, texte, quand, reste: resteVideo() });
    if (!r.ok) return r.j.error || P.panne;
    setJeu(r.j.jeu ?? null);
    setLancer(null);
    return null;
  };
  const voter = async (v: "oui" | "non") => {
    const moiQ = salle?.cle;
    if (!jeu || !moiQ) return;
    const id = jeu.id;
    setJeu((j) => (j && j.id === id ? { ...j, votes: { ...j.votes, [moiQ]: v }, ...(j.repondu ? { repondu: [...new Set([...j.repondu, moiQ])] } : {}) } : j));
    const r = await jouerPoster({ action: "jeu-voter", jeu: id, v });
    if (!r.ok) noteJeu(r.j.error || P.panne);
  };
  const pasMaintenant = async () => {
    if (!jeu) return;
    const r = await jouerPoster({ action: "jeu-pas-maintenant", jeu: jeu.id });
    if (!r.ok) return noteJeu(r.j.error || P.panne);
    const ms = Date.now() + decalageJeu.current;
    setJeu((j) => (j ? { ...j, pasMaintenant: true, fin: ms, finVerite: ms } : j));
  };
  const temoigner = async (v: "oui" | "non") => {
    const moiQ = salle?.cle;
    if (!jeu || !moiQ) return;
    const id = jeu.id;
    setJeu((j) => (j && j.id === id ? { ...j, temoins: { ...(j.temoins ?? {}), [moiQ]: v } } : j));
    const r = await jouerPoster({ action: "jeu-temoigner", jeu: id, v });
    if (!r.ok) noteJeu(r.j.error || P.panne);
  };
  // 🪪 (lot FV7) un geste depuis sa fiche : il passe tout de suite chez moi, puis chez ceux de la salle
  const faireGeste = async (x: Siege, cle: string) => {
    const g = gesteDuFil(cle);
    if (!g) return;
    setFiche(null);
    // (👋 4 décembre 2026 : plus dans la salle, il le recevra en notification — rien ne se joue ici)
    if (x.la) {
      montrerGeste(x.cle, g.e);
      pop({ prenom: P.gesteVers(P.toi, "", x.prenom).trim(), figurine: moi, e: g.e });
    }
    const r = await appeler<{ plusTard?: boolean }>(ROUTE, { action: "geste", id: c.id, a: x.cle, cle });
    if (!r.ok) setNote(r.j.error ?? P.panne);
    else if (r.j.plusTard) setNote(P.gesteEnvoyePlusTard(x.prenom));
  };
  /**
   * ⚔️ (4 décembre 2026, le propriétaire : « quand j'appuie sur une figurine dans un salon, je n'ai pas la possibilité de
   * le défier en duel ») le duel éclair depuis sa fiche (« ⚔️ Débattre depuis la fiche », le cahier 2.4) : sans camp à moi,
   * l'écran des camps s'ouvre d'abord ; dans l'autre camp que moi, le défi part tout de suite ; sinon, pourquoi pas.
   */
  const duelDepuisFiche = async (x: Siege): Promise<string | null> => {
    if (invite) return invite(), null;
    const cv = d?.camps;
    if (!cv) return PF_DUEL.pasDeCamps;
    if (!cv.mien) {
      setFiche(null);
      setEcranCamps(true);
      return null;
    }
    const sien = cv.cotes.findIndex((k) => k.qui.some((z) => z.q === x.cle)) + 1;
    if (!sien) return PF_DUEL.sansCamp(x.prenom);
    if (sien === cv.mien) return PF_DUEL.memeCamp(x.prenom);
    const r = await appeler<{ duel?: DuelVu }>(ROUTE, { action: "duel-lancer", id: c.id, contre: x.cle, ...(d?.frise?.fort ? { t: d.frise.fort.t } : {}), ...joueAvecDuCanape() });
    if (!r.ok || !r.j.duel) return r.j.error ?? P.panne;
    majDuel(r.j.duel);
    setFiche(null);
    // (⚔️ lot L2 : les deux sont dans la salle — le défi y arrive, 20 s pour accepter)
    if (r.j.duel.direct) {
      setSceneFermee(null);
      prendreDuel(r.j.duel);
      return null;
    }
    setNote(PHRASES_DUEL.envoye(x.prenom));
    setDuelVue({ sorte: "scene", id: r.j.duel.id });
    return null;
  };
  const direct = enDirect(salle);
  const phraseLive = salle ? phraseDeLaSalle(salle.dedans.map((x) => x.prenom), salle.regardent, dedans) : null;
  const replier = useCallback(() => {
    setDeplie(false);
    onPlein(false);
  }, [onPlein]);
  const basculer = async () => {
    if (invite) return invite();
    if (ouverte) return replier();
    setDeplie(true);
    onPlein(true);
    const refus = await entrer(c.id);
    if (refus) {
      replier();
      setNote(refus);
    }
  };
  // 🛋️ (lot D2c) la réaction touchée sur la carte repliée attend que le canapé soit ouvert, et ma place dessinée
  const aJouer = useRef<string | null>(null);
  const reagirRef = useRef(reagir);
  reagirRef.current = reagir;
  const asseoirPuisReagir = async (cle: string) => {
    aJouer.current = cle;
    setDeplie(true);
    onPlein(true);
    const refus = await entrer(c.id);
    if (!refus) return;
    aJouer.current = null;
    replier();
    void reagirRef.current(cle, true);
  };
  useEffect(() => {
    if (!ouverte || !aJouer.current) return;
    // (le temps que le canapé se déplie : la scène se mesure sur les places)
    const k = window.setTimeout(() => {
      const cle = aJouer.current;
      aJouer.current = null;
      if (cle) void reagirRef.current(cle);
    }, ASSEOIR_PUIS_REAGIR_MS);
    return () => window.clearTimeout(k);
  }, [ouverte]);
  // (le fil l'a sortie du plein écran — Échap, une autre carte : elle se replie aussi)
  useEffect(() => {
    if (!plein) setDeplie(false);
  }, [plein]);
  // 👇 (lot FV6) glisser vers le bas, depuis le haut (la vidéo, la rangée) : la salle se replie, on retombe sur le fil
  // ⚔️ (lot L2, suite) un duel à regarder (le lien d'une notification, « ▶ Regarder », le défi lancé) : il se joue dans la
  // salle — elle s'ouvre ; un duel qui se joue en ce moment en direct a sa propre scène
  const idVue = duelVue?.sorte === "scene" ? duelVue.id : null;
  useEffect(() => {
    if (!idVue || invite) return;
    const x = d?.duels?.find((y) => y.id === idVue);
    const t = window.setTimeout(() => {
      if (x?.direct && x.direct.etape !== "verdict") {
        setDuelVue(null);
        setSceneFermee(null);
        suivreDuel(idVue);
      }
      if (!ouverteRef.current) void basculer();
    }, 50);
    return () => window.clearTimeout(t);
  }, [idVue]); // eslint-disable-line react-hooks/exhaustive-deps
  // 🔗 (5 décembre 2026) arrivé par le lien de « ＋ Inviter » : il entre dans la salle, une fois (un visiteur, non : il
  // n'a pas encore sa figurine)
  const salleOuverteParLien = useRef(false);
  useEffect(() => {
    if (!salleAOuvrir || invite || salleOuverteParLien.current) return;
    const t = window.setTimeout(() => {
      salleOuverteParLien.current = true;
      if (!ouverteRef.current) void basculer();
    }, 400);
    return () => window.clearTimeout(t);
  }, [salleAOuvrir]); // eslint-disable-line react-hooks/exhaustive-deps
  const glisse = useRef<{ y: number; dy: number } | null>(null);
  const surDebut = (e: React.TouchEvent) => {
    if (!ouverte || (e.target as HTMLElement).closest(".fv-gradin,.fv-actions,.fv-dire,input,textarea")) return;
    glisse.current = { y: e.touches[0].clientY, dy: 0 };
  };
  // (c'est tout le fil qui descend — la carte, et le lecteur posé sur sa vidéo)
  const scene = () => art.current?.closest<HTMLElement>("[data-fil-videos]") ?? null;
  const surGlisse = (e: React.TouchEvent) => {
    const g = glisse.current;
    if (!g) return;
    g.dy = Math.max(0, e.touches[0].clientY - g.y);
    scene()?.style.setProperty("transform", g.dy ? `translateY(${Math.round(g.dy * 0.55)}px)` : "");
  };
  const surFin = () => {
    const g = glisse.current;
    glisse.current = null;
    scene()?.style.removeProperty("transform");
    if (g && g.dy > 90) replier();
  };
  // ⚔️ (lot L2) les gestes du duel en direct
  const accepterDirect = async (cote?: "ange" | "demon" | "moi"): Promise<string | null> => {
    const l = liveRef.current;
    if (!l?.duel) return null;
    // (😇😈 lot AD5 : « Qui joue pour toi ? »)
    const r = await appeler<{ duel?: DuelVu }>(ROUTE, { action: "duel-accepter", id: c.id, duel: l.id, ...(cote && cote !== "moi" ? { joueAvec: cote } : {}) });
    if (!r.ok || !r.j.duel) return r.j.error ?? P.panne;
    majDuel(r.j.duel);
    setSceneFermee(null);
    prendreDuel(r.j.duel);
    if (!ouverte) void basculer();
    return null;
  };
  const declinerDirect = () => {
    const l = liveRef.current;
    if (!l) return;
    poserLive(null);
    setNote(PHRASES_DUEL.decline);
    void appeler(ROUTE, { action: "duel-decliner", id: c.id, duel: l.id });
  };
  const jouerDirect = async (corps: Record<string, unknown>): Promise<string | null> => {
    const l = liveRef.current;
    if (!l) return null;
    const r = await appeler<{ duel?: DuelVu }>(ROUTE, { action: "duel-jouer", id: c.id, duel: l.id, ...corps });
    if (!r.ok || !r.j.duel) return r.j.error ?? P.panne;
    majDuel(r.j.duel);
    prendreDuel(r.j.duel);
    return null;
  };
  const bougerDirect = async (corps: GesteSalle): Promise<string | null> => {
    const l = liveRef.current;
    if (!l) return null;
    const r = await appeler<{ salle?: SalleDuel }>(ROUTE, { action: "duel-bouger", id: c.id, duel: l.id, ...corps });
    const nouvelle = r.j.salle;
    if (!r.ok || !nouvelle) return r.j.error ?? P.panne;
    const x = liveRef.current;
    if (x?.id === l.id) poserLive({ ...x, salle: nouvelle });
    return null;
  };
  const accordDirect = async (oui: boolean): Promise<string | null> => {
    const l = liveRef.current;
    if (!l) return null;
    const r = await appeler<{ duel?: DuelVu }>(ROUTE, { action: "duel-accord", id: c.id, duel: l.id, oui });
    if (!r.ok || !r.j.duel) return r.j.error ?? P.panne;
    majDuel(r.j.duel);
    prendreDuel(r.j.duel);
    return null;
  };

  const boutonEntrer = (
    <button
      type="button"
      className={`fv-entrer${ouverte ? " ouverte" : dedans ? " dedans" : ""}`}
      data-entrer
      aria-expanded={ouverte}
      onClick={() => void basculer()}
    >
      <span>{ouverte ? P.replier : dedans ? P.laSalle : P.entrer}</span>
      {/* (⚔️ lot L2 : un duel se joue en direct dans la salle) */}
      {!ouverte && seJoue(phLive) ? (
        <small className="fv-direct" data-duel-en-direct aria-label={PDD.enDirectAria}>
          {PDD.enDirect}
        </small>
      ) : (
        !ouverte &&
        direct > 0 && (
          <small className="fv-direct" data-en-direct>
            {P.dedans(direct)}
          </small>
        )
      )}
    </button>
  );
  // (la rangée : ceux qui ont réagi, toi d'abord si tu as réagi)
  const avecToi = Boolean(maReaction || d?.miennes.length);
  const monEmoji = maReaction ?? (d?.miennes.length ? reactionDuFil(d.miennes[d.miennes.length - 1].cle)?.e : undefined);
  const m = moment ? momentDeReaction(moment.cle) : null;
  const hMoment = taille ? Math.min(taille.H, Math.round(taille.L * 1.1)) : 0;
  const sous = [c.chaine, vuesLisibles(c.vues)].filter(Boolean).join(" · ");
  // (🛋️ lot D2d : la carte repliée n'a plus que la ligne du canapé ; réagir, dire un mot : une fois assis)
  // 😇😈 (lot QS2) sur chaque vidéo du fil, mon ange et mon démon assis sur le rebord, petits, immobiles : on les voit avant
  // qu'ils se lèvent pour la question de sortie (en attendant leurs images, lot QS4 : ma figurine des deux côtés)
  const rebord = DECOUVRIR_SIMPLE && !fig && !invite && Boolean(moi) && Boolean(onQuestionFinie) && !ouverte && !questionVue;
  const ligneCanape = DECOUVRIR_SIMPLE && !ouverte && !fig;
  // (🛋️ lot D2e : assis, on réagit avec sa figurine — ses têtes, pas des émojis)
  const reagirAvecMaFigurine = DECOUVRIR_SIMPLE && ouverte && !fig && Boolean(moi);
  // ✍️ (lot AD4b) le champ dit qui va le dire : mon ange, mon démon, ou ma figurine
  const champDit = reagirAvecMaFigurine && angeDemon && coteCanape !== "moi" ? PAD.ditLe(coteCanape) : reagirAvecMaFigurine ? P.disAssis : P.dis;
  const phraseRangee = phraseLive ?? (d ? phraseDeLaRangee((d.avant ?? []).map((a) => a.prenom), d.reagi, avecToi) : "");
  const placesLibres = (() => {
    const ici = new Set((salle?.dedans ?? []).map((x) => x.cle));
    const avantN = (d?.avant ?? []).filter((a) => !ici.has(a.cle)).length;
    // (ma place compte : prise si j'y suis ; un habitué la laisse toujours au premier qui arrive, il ne compte pas)
    return Math.max(0, FIL_PRESENCE.fauteuils - (dedans ? 1 : 0) - Math.min(FIL_PRESENCE.fauteuils - 1, ici.size + avantN));
  })();

  return (
    <article
      ref={art}
      className={`fv-carte${c.hauteur ? " haute" : ""}${ouverte ? " pleine" : ""}${sceneDirecte || sceneDistance ? " duel-direct" : ""}`}
      data-video={c.id}
      data-theme={c.theme}
      data-raison={c.raison.sorte}
      data-pleine={ouverte ? "1" : undefined}
      onTouchStart={surDebut}
      onTouchMove={surGlisse}
      onTouchEnd={surFin}
      onTouchCancel={surFin}
    >
      {/* (lot FV10, le propriétaire : « Pour toi : 🎵 Musique, en haut de chaque vidéo, ne sert à rien » — plus d'en-tête :
          la carte commence par la vidéo ; « 🔴 en direct » passe sur le bouton « Entrer ») */}
      <div
        ref={video}
        className={`fv-video${c.hauteur ? " haute" : ""}${grand ? " recadree" : ""}${enPause ? " en-pause" : ""}`}
        data-fv-video
        data-apercu-pause
        onClick={(e) => {
          // (un bouton posé sur la vidéo garde son toucher : la pastille, le son, la reprise)
          if ((e.target as Element).closest("button, a, input, textarea")) return;
          basculerPause();
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="fv-vignette" src={fig ? fig.vignette : vignetteYouTube(c.id)} alt="" loading="lazy" draggable={false} />
        <ApercuVideo id={c.id} morceaux={morceaux} onMorceau={fig ? setMorceau : undefined} />
        {fig && (
          <SurLaFigurine
            c={c.id}
            v={fig}
            morceau={morceau}
            onEffacee={(id) => onEffacee?.(id)}
            actions={{
              reagir: () => void reagir(REACTIONS_FIL[0].cle),
              ...(voitPancarte && !maPancarte ? { pancarte: ouvrirPlanter } : {}),
              ...(voitMot ? { mot: () => champMot.current?.focus() } : {}),
              ...(d?.camps ? { camp: () => setEcranCamps(true) } : {}),
            }}
          />
        )}
        {/* (🏅 lot T4 de `choisir-ses-themes.md` : une vidéo d'une chaîne qu'il suit — son équipe, une idole) */}
        {c.raison.sorte === "chaine" && (
          <span className="fv-suivie" data-de-ma-chaine>
            {P.deTaChaine(c.raison.nom)}
          </span>
        )}
        {/* (⚡ phase 1, P2 : la frise des moments sur la barre de lecture, et le bandeau des premières secondes) */}
        {(d?.frise || d?.pancartes?.length) && c.duree > 0 && (
          <FriseDuFil id={c.id} duree={c.duree} frise={d.frise ?? null} pancartes={d.pancartes ?? []} avant={d.avant} onEclair={d.camps ? () => setEcranCamps(true) : undefined} sansBarre={ouverte && voitCourbe} sansBandeau={!voitBandeau} duels={duelsFrise} onDuel={regarderLeDuel} />
        )}
        {/* ✨ (lot R2) « Ça t'a fait rire ? » : les deux avis en grand, les tribunes, le duel mis en avant (`ecran-camps.tsx`) */}
        {/* (pas par-dessus la scène d’un duel : elle passe devant ; ni par-dessus la carte de la fin, « Hugo n’était pas
            d’accord avec toi » : une chose à la fois — elle d’abord, puis les camps, sauf si « ⏪ Revoir » les a rangés) */}
        {ecranCamps && d?.camps && !duelVue && !live?.duel && !carteFin && (
          <EcranCamps
            camps={d.camps}
            fort={d.frise?.fort?.t ?? null}
            pancartes={d.pancartes ?? []}
            dansLaSalle={salle?.moi ? salle.dedans : []}
            maCle={salle?.moi ? (salle.cle ?? null) : null}
            moi={moi}
            occupe={occupe}
            invite={Boolean(invite)}
            duels={d.duels ?? []}
            onChoisir={(n) => void choisirMonCamp(n)}
            onRegarder={(id) => {
              setEcranCamps(false);
              // (⚔️ lot L2 : un duel qui se joue en direct se regarde dans la salle)
              const x = d.duels?.find((y) => y.id === id);
              if (x?.direct && x.direct.etape !== "verdict") {
                setSceneFermee(null);
                suivreDuel(id);
                if (!ouverte) void basculer();
                return;
              }
              setDuelVue({ sorte: "scene", id });
            }}
            onLancer={
              voitDuel
                ? () => {
                    setEcranCamps(false);
                    setDuelVue({ sorte: "proposition" });
                  }
                : undefined
            }
            onFermer={() => setEcranCamps(false)}
          />
        )}
        {commente && (
          <CommentaireSurLaVideo
            key={commente.k}
            c={commente}
            onFin={finCommentaire}
            onEffacer={!invite && commente.moi ? () => void enleverCommentaire(commente) : undefined}
            onSignaler={!invite && !commente.moi ? () => void enleverCommentaire(commente) : undefined}
          />
        )}
        {levee && (
          <div key={levee.k} className={`fv-pancarte${levee.proche ? " proche" : ""}`} data-pancarte={levee.t}>
            <p className="fv-pancarte-panneau" data-pancarte-texte>
              {levee.texte}
            </p>
            <span className="fv-pancarte-qui">
              <Tete src={levee.figurine} prenom={levee.prenom} />
              <small>{PHRASES_PANCARTE.qui(levee.prenom, quandPlantee(levee.le, Date.now()))}</small>
              {!invite && (
                <button type="button" data-pancarte-enlever={levee.moi ? "effacer" : "signaler"} onClick={() => void enleverPancarte(levee)}>
                  {levee.moi ? PHRASES_PANCARTE.effacer : PHRASES_PANCARTE.signaler}
                </button>
              )}
            </span>
          </div>
        )}
        {/* ⚡ (lot L1) un passage qui divise, là, maintenant : la cartouche du moment, les têtes de chaque côté */}
        {ouverte && cartouche && (
          <div key={cartouche.k} className="fv-coupe" data-coupe={cartouche.t} role="status">
            <span className="fv-coupe-cote">
              {cartouche.cote.slice(0, SALLE_VIVANTE.tetesParCote).map((x) => (
                <Tete key={x.q} src={x.figurine} prenom={x.prenom} />
              ))}
              <b>{reactionDuFil(cartouche.cote[0]?.cle)?.e}</b>
            </span>
            <span className="fv-coupe-texte">{PSV.divise(cartouche.t)}</span>
            <span className="fv-coupe-cote">
              <b>{reactionDuFil(cartouche.face[0]?.cle)?.e}</b>
              {cartouche.face.slice(0, SALLE_VIVANTE.tetesParCote).map((x) => (
                <Tete key={x.q} src={x.figurine} prenom={x.prenom} />
              ))}
            </span>
          </div>
        )}
        {/* (🛋️ lot D2b de « Découvrir simplifié », le propriétaire : « si la figurine apparaît sur la vidéo ça risque de
            distraire le visionnage » — assis sur le canapé, rien ne passe sur la vidéo : les réactions et les mots des autres
            vont au-dessus de leur place) */}
        <div className="fv-pops" aria-hidden="true">
          {!ouverte && pops.map((x, i) => (
            <span key={x.k} className={`fv-pop${x.direct ? " direct" : ""}`} style={{ bottom: `${20 + (i % 3) * 16}%` }} data-pop>
              <Tete src={x.figurine} prenom={x.prenom} />
              <small>{x.prenom}</small>
              <b>{x.e}</b>
            </span>
          ))}
        </div>
        <div className="fv-dits" aria-live="polite">
          {!ouverte && dits
            .filter((x) => !x.pancarte)
            .map((x) => (
              <p key={x.k} className={`fv-dit${x.part ? " part" : ""}${x.proche ? " proche" : ""}${x.direct ? " direct" : ""}`} data-dit>
                <Tete src={x.figurine} prenom={x.prenom} />
                <span>
                  <b>{x.prenom}</b> {x.texte}
                </span>
              </p>
            ))}
        </div>
        {moment && m && moi && !moment.salle && taille && taille.L > 0 && taille.H > 0 && (
          <div className="fv-moment" data-moment-toi={moment.cle}>
            <GrandMoment
              id={moment.id}
              m={m}
              L={taille.L}
              // (lot FV5, le propriétaire : « la réaction est déformée et s'allonge » — sur une vidéo en hauteur, sa figurine
              // prenait les deux tiers de l'écran ; elle reste à la mesure de la largeur)
              H={hMoment}
              vedettes={[
                {
                  cle: "toi",
                  mot: motDuMoment(m, moment.id),
                  de: { x: taille.L / 2, y: hMoment - 4, h: hMoment * 0.4 },
                  figure: (h: number) => <MaFigurineDuMoment src={moi} h={h} m={m} />,
                },
              ]}
            />
          </div>
        )}
        {enPause && (
          <button type="button" className="fv-reprendre" onClick={basculerPause} aria-label={P.reprendre} data-reprendre>
            <span aria-hidden="true">▶</span>
          </button>
        )}
        {eclair && (
          <span key={eclair.k} className="fv-eclair" aria-hidden="true" data-eclair={eclair.e}>
            {eclair.e === "pause" ? "❚❚" : "▶"}
          </span>
        )}
        {retour && (
          <span key={retour.k} className="fv-retour" aria-hidden="true" data-retour={Math.floor(retour.t)}>
            {PSV.rejouer(retour.t)}
          </span>
        )}
        {/* ⚖️ (lot QS1) la question de sortie : le voile, la question en grand, ma figurine debout de chaque côté */}
        {questionVue && d?.camps && (
          <div ref={qsRef} className="fv-qs" data-question-sortie={c.id} data-cri={cri ?? undefined}>
            <div className="fv-qs-tete">
              <b className="fv-qs-question">
                {d.camps.question.split(" ").map((mot, i, l) => (
                  <Fragment key={i}>
                    {i > 0 && " "}
                    <span className="fv-qs-mot" style={{ ["--i" as string]: l.slice(0, i).join(" ").length } as React.CSSProperties}>
                      {mot}
                    </span>
                  </Fragment>
                ))}
              </b>
              <small>{PHRASES_CAMPS.sortieAdversaire}</small>
            </div>
            {angeDemon ? (
              // 😇😈 (lot QS4) mon vrai ange et mon vrai démon, bouche grande ouverte (calmes s'ils n'ont pas encore la bouche)
              <>
                <span ref={figAnge} className={`fv-qs-fig vrai g${cri === 1 ? " jaillit" : cri === 2 ? " rassis" : ""}`} data-qs-vrai="ange">
                  <RushEnBoucle r={cri === 2 ? angeDemon.ange.calme : angeDemon.ange.bouche ?? angeDemon.ange.calme} fond="transparent" style={{ width: "100%", height: "100%" }} />
                </span>
                <span ref={figDemon} className={`fv-qs-fig vrai d${cri === 2 ? " jaillit" : cri === 1 ? " rassis" : ""}`} data-qs-vrai="demon">
                  <RushEnBoucle r={cri === 1 ? angeDemon.demon.calme : angeDemon.demon.bouche ?? angeDemon.demon.calme} fond="transparent" style={{ width: "100%", height: "100%" }} />
                </span>
              </>
            ) : (
              moi && (
                <>
                  <span ref={figAnge} className={`fv-qs-fig g${cri === 1 ? " jaillit" : cri === 2 ? " rassis" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={moi} alt="" draggable={false} />
                  </span>
                  <span ref={figDemon} className={`fv-qs-fig d${cri === 2 ? " jaillit" : cri === 1 ? " rassis" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={moi} alt="" draggable={false} />
                  </span>
                </>
              )
            )}
            {cri !== null && (
              <>
                <span className={`fv-qs-onde ${cri === 1 ? "g" : "d"}`} aria-hidden="true" />
                <span className={`fv-qs-gerbe ${cri === 1 ? "g" : "d"}`} aria-hidden="true">
                  {Array.from({ length: 8 }, (_, i) => (
                    <i key={i} style={{ ["--a" as string]: `${i * 45 - 90}deg` } as React.CSSProperties}>
                      {d.camps?.cotes[cri - 1]?.e}
                    </i>
                  ))}
                </span>
                <CriBD parent={qsRef} fig={cri === 1 ? figAnge : figDemon} texte={`${d.camps?.cotes[cri - 1]?.texte ?? ""} !`} cote={cri === 1 ? "ange" : "demon"} />
              </>
            )}
          </div>
        )}
        {/* ⚔️ (lot D3a) le bandeau du duel, sur la vidéo du fil seulement (assis, la vidéo reste propre) : il bat ; un
            toucher et on s'assoit pour le regarder — dès le premier jour */}
        {aLaUne && !ouverte && !moment && !pastille && !questionVue && (
          <button
            type="button"
            className={`fv-duel-bandeau${aLaUne.aMoi ? " a-moi" : ""}`}
            data-duel-bandeau={aLaUne.id}
            onClick={() => (invite ? invite() : setDuelVue({ sorte: "scene", id: aLaUne.id }))}
          >
            <i aria-hidden="true">⚔️</i>
            <span className="fv-duel-texte">
              {aLaUne.direct && aLaUne.direct.etape !== "verdict" && <small className="fv-duel-direct">{P.duelEnDirect}</small>}
              <b>
                {/* (😇😈 lot AD5 : « Le démon de Kilian te défie », « 😇 L'ange d'Élodie contre 😈 le démon de Kilian ») */}
                {aLaUne.aMoi === "b" && !aLaUne.b?.moi
                  ? P.duelTeDefie(aLaUne.a.cote ? nomDuJoueur(aLaUne.a, true) : aLaUne.a.prenom)
                  : aLaUne.aMoi
                    ? P.duelATonTour
                    : aLaUne.b
                      ? (titreDesCotes(aLaUne.a, aLaUne.b) ?? P.duelContre(aLaUne.a.moi ? P.toi : aLaUne.a.prenom, aLaUne.b.moi ? P.toi : aLaUne.b.prenom))
                      : aLaUne.a.moi
                        ? P.duelTonDefi
                        : P.duelLance(aLaUne.a.cote ? nomDuJoueur(aLaUne.a, true) : aLaUne.a.prenom)}
              </b>
            </span>
            <span className="fv-duel-voir">{aLaUne.aMoi ? P.duelJouer : P.duelRegarder}</span>
          </button>
        )}
        {pastille && (
          <button
            key={pastille.n}
            type="button"
            className="fv-envoi"
            data-envoyer-ce-moment
            style={{ ["--duree" as string]: `${MOMENT_PARTAGE.pastille}ms` } as React.CSSProperties}
            aria-label={`${PHRASES_MOMENT.envoyerTa} ${PHRASES_MOMENT.aLaMinute(minuteDuMoment(pastille.envoi.demande.t))}`}
            onClick={() => {
              setEnvoi(pastille.envoi);
              setPastille(null);
            }}
          >
            <i aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2 11 13" />
                <path d="M22 2 15 22l-4-9-9-4z" />
              </svg>
            </i>
            {PHRASES_MOMENT.envoyerTa} <small>{PHRASES_MOMENT.aLaMinute(minuteDuMoment(pastille.envoi.demande.t))}</small>
            <span className="fv-envoi-temps" aria-hidden="true" />
          </button>
        )}
        {!c.hauteur && !questionVue && (
          <button type="button" className="fv-grand" data-grand aria-pressed={grand} onClick={() => setGrand((g) => !g)}>
            {grand ? P.touteLaLargeur : P.plusGrand}
          </button>
        )}
      </div>
      {rebord && moi && (
        <div className="fv-rebord" aria-hidden="true" data-rebord>
          {(["g", "d"] as const).map((cote) =>
            angeDemon ? (
              // 😇😈 (lot QS4) mon vrai ange, mon vrai démon : assis, calmes, seules les ailes bougent
              <span key={cote} className={`fv-rebord-fig vrai ${cote}`} data-rebord-fig={cote === "g" ? "ange" : "demon"} data-rebord-vrai>
                <RushEnBoucle r={angeDemon[cote === "g" ? "ange" : "demon"].calme} fond="transparent" style={{ width: "100%", height: "100%" }} />
              </span>
            ) : (
              <span key={cote} className={`fv-rebord-fig ${cote}`} data-rebord-fig={cote === "g" ? "ange" : "demon"}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={moi} alt="" draggable={false} />
                <i>{cote === "g" ? "😇" : "😈"}</i>
              </span>
            ),
          )}
        </div>
      )}
      {/* ⚖️ (lot QS1) ses deux camps, en gros boutons sous ma figurine : le camp 1 sous l'ange (à gauche), le 2 sous le démon */}
      {questionVue && d?.camps && (
        <div className="fv-qs-reponses" role="group" aria-label={d.camps.question}>
          {d.camps.cotes.map((k, i) => {
            const n = (i + 1) as 1 | 2;
            return (
              <button key={n} type="button" className={`${n === 1 ? "ange" : "demon"}${cri === n ? " pris" : ""}`} data-question-sortie-camp={n} disabled={questionPrise} aria-label={PHRASES_CAMPS.choisir(k.texte)} onClick={() => void repondreQuestion(n)}>
                <em aria-hidden="true">{k.e}</em> {k.texte}
              </button>
            );
          })}
        </div>
      )}

      {/* 🎚️ (la partie 1 du 1er décembre) la salle ouverte : la courbe des émotions, sous la vidéo, à la place de la barre */}
      {ouverte && c.duree > 0 && voitCourbe && <CourbeDuFil id={c.id} duree={c.duree} frise={friseSalle} pancartes={d?.pancartes ?? []} direct={bossesDirect} onRejouer={rejouerA} onEclair={d?.camps ? () => setEcranCamps(true) : undefined} duels={duelsFrise} onDuel={regarderLeDuel} />}
      {/* (lot FV10, le propriétaire : « le titre est en dessous de la zone de message au lieu d'être en dessous de la vidéo »)
          le titre et la chaîne juste sous la vidéo ; à côté, « 🛋️ Entrer » — avec combien sont dedans */}
      <div className="fv-infos" data-infos>
        <span className="fv-infos-texte">
          <b data-titre-video>{c.titre}</b>
          {sous && <small>{sous}</small>}
        </span>
        {(ouverte || !DECOUVRIR_SIMPLE) && boutonEntrer}
      </div>

      {/* 🛋️ (lot D2d de « Découvrir simplifié », la maquette : « Elodie, Fabiano, Aurélia et Gus 🤖. Il reste 1 place. ·
          🛋️ M'asseoir ») la carte repliée : une seule ligne pour le canapé, ses têtes, ses places, et s'y asseoir */}
      {(ligneCanape || phraseLive !== null || avecToi || (d?.avant ?? []).length > 0 || (d?.reagi ?? 0) > 0) && (
      <div className={ligneCanape ? "fv-ligne-canape" : "fv-rangee-seule"} data-ligne-canape={ligneCanape ? "1" : undefined}>
      <button type="button" className="fv-rangee" data-rangee aria-expanded={ouverte} onClick={() => void basculer()}>
        <span className="fv-tetes">
          {phraseLive !== null ? (
            <>
              {dedans && (
                <span className="toi direct" title="Toi">
                  <Tete src={moi} prenom="Toi" />
                  {monEmoji && <i>{monEmoji}</i>}
                </span>
              )}
              {(salle?.dedans ?? []).slice(0, dedans ? 4 : 5).map((x) => (
                // (🛋️ lot L1 : quand il réagit, sa tête saute avec son émoji — la clé change, l'animation repart)
                <span key={`${x.cle}-${sauts[x.cle] ?? 0}`} className={`direct${x.proche ? " proche" : ""}${sauts[x.cle] ? " saute" : ""}`} title={x.prenom} data-tete-rangee={x.cle}>
                  <Tete src={x.figurine} prenom={x.prenom} />
                  {emojis[x.cle] && <i>{emojis[x.cle]}</i>}
                </span>
              ))}
            </>
          ) : (
            <>
          {avecToi && (
            <span className="toi" title="Toi">
              <Tete src={moi} prenom="Toi" />
              {monEmoji && <i>{monEmoji}</i>}
            </span>
          )}
          {(d?.avant ?? []).slice(0, avecToi ? 4 : 5).map((a) => (
            <span key={a.cle} className={a.proche ? "proche" : undefined} title={a.prenom}>
              <Tete src={a.figurine} prenom={a.prenom} />
              {a.reactions.length > 0 && <i>{reactionDuFil(a.reactions[a.reactions.length - 1].cle)?.e}</i>}
            </span>
          ))}
            </>
          )}
        </span>
        <span className="fv-rangee-texte" data-rangee-texte>
          {ligneCanape ? P.ligneDuCanape(phraseRangee, placesLibres) : phraseRangee}
        </span>
      </button>
      {ligneCanape && boutonEntrer}
      </div>
      )}

      {/* ⚔️ (lot L2) le duel en direct : le face-à-face prend la place des fauteuils */}
      {sceneDirecte && live?.duel && (
        <SceneDirect
          duel={live.duel}
          salle={live.salle}
          decalage={live.decalage}
          duree={c.duree}
          seconde={() => secondeDeLApercu(c.id) ?? dernier.current ?? 0}
          onJouer={jouerDirect}
          onBouger={bougerDirect}
          onReagir={(cle) => void reagir(cle)}
          onRejouer={(t) => void allerALaSecondeDeLApercu(c.id, t)}
          onFiche={(q, prenom, figurine) => setFiche({ cle: q, prenom, figurine, la: true, quand: "", proche: false })}
          onAccord={accordDirect}
          onFermer={() => setSceneFermee(live.id)}
        />
      )}
      {live?.duel && phLive?.etape === "defi" && (ouverte || live.duel.a.moi || live.duel.b?.moi) && <DefiDirect duel={live.duel} decalage={live.decalage} onAccepter={accepterDirect} onDecliner={declinerDirect} aMesCotes={Boolean(angeDemon)} />}
      {/* ⚔️ (lot L2, suite) le duel à distance, dans la salle */}
      {sceneDistance && duelEnScene && (
        <SceneDistance
          key={duelEnScene.id}
          duel={duelEnScene}
          duree={c.duree}
          seconde={() => secondeDeLApercu(c.id) ?? dernier.current ?? 0}
          onRejouer={(t) => void allerALaSecondeDeLApercu(c.id, t)}
          onMaj={majDuel}
          onFiche={(q, prenom, figurine) => setFiche({ cle: q, prenom, figurine, la: true, quand: "", proche: false })}
          onSuivant={duelSuivant(duelEnScene.id)}
          onFermer={() => setDuelVue(null)}
        />
      )}
      {ouverte && salle && !sceneDirecte && !sceneDistance && !carteDuelsFermee && duelsSalle.length > 0 && (
        <CarteDuelsSalle duels={duelsSalle} onOuvrir={(id) => setDuelVue({ sorte: "scene", id })} onFermer={() => setCarteDuelsFermee(true)} />
      )}
      {ouverte && salle && !sceneDirecte && !sceneDistance && (
        <Gradin
          salle={salle}
          d={d}
          moi={moi}
          monEmoji={monEmoji}
          paroles={paroles}
          emojis={emojis}
          onReplier={replier}
          moment={moment}
          angeDemon={angeDemon}
          caches={caches}
          onFiche={setFiche}
          vivantes={vivantesDe}
          tetes={tetesDe}
          habitues={habitues}
          habitueParle={habitueParle}
          figsHabitues={figsHabitues}
          onHabitue={setFicheHabitue}
          pancarte={jeu && heureJeu ? (cle) => voteAffiche(jeu, cle === "toi" ? (salle.cle ?? "") : cle, heureJeu) : undefined}
          scene={sceneAutre}
          tournes={tournes}
          lien={lien}
          annonce={annonce}
          arrivees={arrivees}
          mots={cartouches}
          coupe={carteFin}
          onDuelCoupe={
            d?.camps && !invite && voitDuel
              ? (x) => {
                  setCarteFin(null);
                  void duelDepuisFiche({ cle: x.q, prenom: x.prenom, figurine: x.figurine, la: true, quand: "", proche: false }).then((n) => n && setNote(n));
                }
              : undefined
          }
          onFermerCoupe={() => setCarteFin(null)}
          anime={anime}
          onRejouer={rejouerA}
          ambiance={ambiance}
          onInviter={invite ? undefined : () => void inviter()}
          placesEnDuel={sePlacentEnDuel}
          contraires={contraires}
          onDefier={
            d?.camps && !invite && voitDuel
              ? (x) => void duelDepuisFiche(x).then((n) => n && setNote(n))
              : undefined
          }
        />
      )}
      {/* 🎮 (lot FV9) le jeu en cours dans la salle : on vote, le moment de vérité, le résultat */}
      {ouverte && dedans && jeu && heureJeu > 0 && etapeDuJeu(jeu, heureJeu) !== "fini" && salle?.cle && (
        <div className="fv-jeu" data-jeu-salle>
          <CarteDuJeu salle jeu={jeu} moi={salle.cle} ms={heureJeu} presents={presentsJeu} onVoter={(v) => void voter(v)} onPasMaintenant={() => void pasMaintenant()} onTemoigner={(v) => void temoigner(v)} />
        </div>
      )}

      {!ligneCanape && (
      <div className={`fv-actions${reagirAvecMaFigurine ? " avec-ma-figurine" : ""}`}>
        {/* 🛋️ (lot D2e) assis : « Réagis avec ta figurine », ses têtes en rangée qui glisse, ●●○○○ « encore 3 sur 5 » */}
        {/* 😇😈 (lot AD4) la bascule : mon ange, mon démon, ou moi — seulement si mon Ange et mon Démon sont faits */}
        {reagirAvecMaFigurine && angeDemon && (
          <div className="fv-bascule" role="radiogroup" aria-label={PAD.bascule} data-bascule-cote={coteCanape}>
            {(["ange", "demon", "moi"] as const).map((x) => (
              <button key={x} type="button" role="radio" aria-checked={coteCanape === x} className={`${x}${coteCanape === x ? " on" : ""}`} data-cote-canape={x} onClick={() => choisirCote(x)}>
                {PAD[x]}
              </button>
            ))}
          </div>
        )}
        {reagirAvecMaFigurine && (
          <p className="fv-reac-titre" data-reagis-avec-ta-figurine>
            {angeDemon && coteCanape !== "moi" ? PAD.reagisAvec(coteCanape) : P.reagisAvecTaFigurine}
            <small>
              {limite.faites > 0 && <b aria-hidden="true">{pointsDesReactions(limite.faites)}</b>} {P.encoreSurCinq(limite.reste)}
            </small>
          </p>
        )}
        {reagirAvecMaFigurine ? (
          <div className="fv-reac-rang">
            {REACTIONS_FIL.map((r) => (
              <button
                key={r.cle}
                type="button"
                data-reagir={r.cle}
                className={`fv-reac-fig${!limite.reste || limite.attendreMs ? " fv-reagir-attend" : ""}`}
                aria-disabled={!limite.reste || limite.attendreMs > 0 || undefined}
                aria-label={P.reagir(r.nom)}
                onClick={() => void reagir(r.cle)}
              >
                <span className="fv-reac-tete">
                  {angeDemon && coteCanape !== "moi" ? <b className="fv-reac-cote" aria-hidden="true">{coteCanape === "ange" ? "😇" : "😈"}</b> : <TeteDeReaction moi={moi} cle={r.cle} />}
                  <i aria-hidden="true">{r.e}</i>
                </span>
                <small>{P.nomCourt(r.cle, r.nom)}</small>
              </button>
            ))}
          </div>
        ) : (
          REACTIONS_FIL.map((r) => (
            <button
              key={r.cle}
              type="button"
              data-reagir={r.cle}
              className={!limite.reste || limite.attendreMs ? "fv-reagir-attend" : undefined}
              aria-disabled={!limite.reste || limite.attendreMs > 0 || undefined}
              aria-label={P.reagir(r.nom)}
              onClick={() => void reagir(r.cle)}
            >
              {r.e}
            </button>
          ))
        )}
        {limite.faites > 0 && !reagirAvecMaFigurine && (
          <span className="fv-reste" data-reactions-reste={limite.reste} title={P.resteReactions(limite.reste)} aria-label={P.resteReactions(limite.reste)}>
            {pointsDesReactions(limite.faites)}
          </span>
        )}
        {!maPancarte && voitPancarte && (
          <button type="button" className={`fv-planter${maReaction && !planter ? " clignote" : ""}`} data-planter aria-label={PHRASES_PANCARTE.ouvrir} aria-expanded={Boolean(planter)} onClick={ouvrirPlanter}>
            <Tete src={moi} prenom="Toi" />
            <i aria-hidden="true">🪧</i>
          </button>
        )}
        {/* 📺 (lot R9) commenter un moment de cette vidéo avec sa figurine */}
        {!fig && !invite && moi && voitCreerIci && (
          <Link className="fv-com fv-commenter" href={adresseCommenter(c.id)} prefetch={false} data-commenter-carte={c.id} aria-label={PHRASES_COMMENTAIRE.surLaCarteAria}>
            ⏱
          </Link>
        )}
        {voitDiscussion && (
        <a
          className="fv-com"
          href={lienDiscussion(c.id)}
          data-discussion-video={c.id}
          aria-label={P.discussion}
          onClick={(e) => {
            // (💬 lot FV8 : la discussion s'ouvre dans une feuille, sans quitter la vidéo ; un clic du milieu ou avec ⌘ : la page)
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            setDiscussion(true);
          }}
        >
          💬 {d?.coms ? d.coms : ""}
        </a>
        )}
        {ouverte && dedans && voitJeux && (
          <button type="button" className="fv-jouer" data-jouer aria-label={P.jouer} aria-expanded={menuJeux} disabled={Boolean(jeu)} onClick={() => setMenuJeux((x) => !x)}>
            🎮
          </button>
        )}
      </div>
      )}
      {menuJeux && !jeu && (
        <div className="fv-menu-jeux" data-menu-jeux>
          <button type="button" data-lancer-accord onClick={() => (setMenuJeux(false), setLancer({ sorte: "accord" }))}>
            {PJ.accord}
          </button>
          <button type="button" data-lancer-defi-barre onClick={() => (setMenuJeux(false), setLancer({ sorte: "defi" }))}>
            {PJ.defi}
          </button>
        </div>
      )}

      {planter && (
        <form
          className="fv-planter-feuille"
          data-planter-feuille
          onSubmit={(e) => {
            e.preventDefault();
            void planterPancarte(false);
          }}
        >
          <small>{PHRASES_PANCARTE.explication}</small>
          <input type="text" value={textePancarte} maxLength={PANCARTE.signes} placeholder={PHRASES_PANCARTE.place} aria-label={PHRASES_PANCARTE.place} onChange={(e) => setTextePancarte(e.target.value)} data-pancarte-texte-saisi autoFocus />
          <span className="fv-accord-boutons">
            <button type="button" onClick={() => (setPlanter(null), setTextePancarte(""))}>
              {PHRASES_PANCARTE.annuler}
            </button>
            <button type="submit" className="oui" data-planter-ici disabled={occupe || !textePancarte.trim()}>
              {PHRASES_PANCARTE.planter(planter.t)}
            </button>
          </span>
        </form>
      )}
      {voitMot && !ligneCanape && (
      <form
        className="fv-dire"
        onSubmit={(e) => {
          e.preventDefault();
          void envoyer(false);
        }}
      >
        <input ref={champMot} type="text" value={texte} maxLength={90} placeholder={champDit} aria-label={champDit} onChange={(e) => setTexte(e.target.value)} data-dire />
        <button type="submit" aria-label={P.envoyer} disabled={occupe || !texte.trim()}>
          ➤
        </button>
      </form>
      )}
      {accord && (
        <div className="fv-accord" data-accord>
          <span>{PD.luParTous}</span>
          <span>{PD.accord}</span>
          <span className="fv-accord-boutons">
            <button type="button" onClick={() => setAccord(false)}>
              {PD.annuler}
            </button>
            <button type="button" className="oui" data-accord-publier onClick={() => void (accord === "planter" ? planterPancarte(true) : envoyer(true))}>
              {PD.publier}
            </button>
          </span>
        </div>
      )}
      {note && (
        <p className="fv-note" role="status" data-note>
          {note}
        </p>
      )}

      {envoi && <FeuilleEnvoi envoi={envoi} onFermer={() => setEnvoi(null)} dansMonFil={DECOUVRIR_SIMPLE && !fig && !invite ? () => mettreDansMonFil(envoi) : undefined} />}
      {discussion && <FeuilleDiscussion video={c.id} onFermer={() => setDiscussion(false)} />}
      {/* (⚔️ par-dessus l'appli, comme les autres feuilles : sinon la barre du bas en cache le bas) */}
      {duelVue?.sorte === "proposition" &&
        d?.camps &&
        createPortal(
        <PropositionDuel
          video={c.id}
          t={d.frise?.fort?.t ?? null}
          camps={d.camps}
          moi={{ prenom: "Toi", figurine: moi }}
          onFermer={() => setDuelVue(null)}
          onLance={(x, n) => {
            majDuel(x);
            setEcranCamps(false);
            // (⚔️ lot L2 : l'adversaire est dans la salle — le défi y arrive, 20 s pour accepter)
            if (x.direct) {
              setDuelVue(null);
              setSceneFermee(null);
              prendreDuel(x);
              return;
            }
            setNote(n);
            setDuelVue({ sorte: "scene", id: x.id });
          }}
        />,
          document.body,
        )}
      {ficheHabitue && <FicheHabitue h={ficheHabitue} v={figsHabitues[HABITUES_K.indexOf(ficheHabitue.k)]} onFermer={() => setFicheHabitue(null)} />}
      {fiche && (
        <FeuilleFiche
          x={fiche}
          video={c.id}
          mots={d?.mots ?? []}
          onFermer={() => setFiche(null)}
          onGeste={(x, cle) => void faireGeste(x, cle)}
          onCacher={(x) => setCaches((l) => [...l, x.cle])}
          onDuel={d?.camps && !invite ? duelDepuisFiche : undefined}
          onDefier={
            fiche.la && !jeu
              ? (x) => {
                  setFiche(null);
                  setLancer({ sorte: "defi", a: x.cle });
                }
              : undefined
          }
        />
      )}
      {/* 🎮 (lot FV9) lancer un jeu : sa phrase (🙋), ou qui défier et sa question (🎯) */}
      {lancer && salle?.cle && (
        <FeuilleJeu onFermer={() => setLancer(null)}>
          {lancer.sorte === "accord" ? (
            <FeuilleAccord salle relue onLancer={lancerAccord} onAnnuler={() => setLancer(null)} />
          ) : (
            <FeuilleDefi salle presents={presentsJeu.filter((p) => p.q !== salle.cle)} choisi={lancer.a} relue reste={resteVideo()} onLancer={lancerDefi} onAnnuler={() => setLancer(null)} />
          )}
        </FeuilleJeu>
      )}
    </article>
  );
}

/** 🎮 (lot FV9) La feuille où l'on lance un jeu (les feuilles des salons), par-dessus tout ; Échap ou le voile la ferment. */
function FeuilleJeu({ onFermer, children }: { onFermer: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onFermer();
    };
    window.addEventListener("keydown", touche, true);
    return () => window.removeEventListener("keydown", touche, true);
  }, [onFermer]);
  return createPortal(
    <div className="fv-voile" data-feuille-jeu onClick={(e) => e.target === e.currentTarget && onFermer()}>
      <div className="fv-feuille fv-feuille-jeu" role="dialog" aria-modal="true" aria-label={P.jouer}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** 📤 (lot FV5) « Envoie ta réaction » : la feuille des salons (`EnvoyerMoment`), par-dessus tout, menu compris. */
function FeuilleEnvoi({ envoi, onFermer, dansMonFil }: { envoi: Envoi; onFermer: () => void; dansMonFil?: () => Promise<string | null> }) {
  // 🎭 (lot D4 de « Découvrir simplifié », le propriétaire : « est-ce qu'on peut cliquer sur les deux en même temps ? ça part
  // dans le fil et ça ouvre WhatsApp ») « ✓ Aussi dans mon fil », coché : l'envoi la met aussi dans mon fil Figurines
  const [aussi, setAussi] = useState(true);
  const [fait, setFait] = useState<"" | "ok" | string>("");
  const publier = () => {
    if (!dansMonFil || !aussi || fait) return;
    setFait("ok");
    void dansMonFil().then((refus) => refus && setFait(refus));
  };
  useEffect(() => {
    // (Échap ferme la feuille seulement, pas la salle en plein écran dessous : écouté avant elle, et arrêté là)
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onFermer();
    };
    window.addEventListener("keydown", touche, true);
    return () => window.removeEventListener("keydown", touche, true);
  }, [onFermer]);
  return createPortal(
    <div className="fv-voile" data-feuille-envoi onClick={(e) => e.target === e.currentTarget && onFermer()}>
      <div className="fv-feuille" role="dialog" aria-modal="true" aria-label={PHRASES_MOMENT.titre}>
        <button type="button" className="fv-feuille-fermer" aria-label={P.fermer} onClick={onFermer} data-fermer-envoi>
          ✕
        </button>
        <EnvoyerMoment
          demande={envoi.demande}
          brouillon={envoi.brouillon}
          onEnvoye={publier}
          avant={
            dansMonFil && (
              <label className="fv-aussi-fil" data-aussi-dans-mon-fil>
                <input type="checkbox" checked={aussi} disabled={Boolean(fait)} onChange={(e) => setAussi(e.target.checked)} />
                <span>{fait === "ok" ? P.dansTonFil : fait || P.aussiDansMonFil}</span>
              </label>
            )
          }
        />
      </div>
    </div>,
    document.body,
  );
}

/**
 * 💬 (lot FV8, le propriétaire : « au lieu d'une nouvelle page qui me fait sortir de l'endroit où je suis, les messages
 * s'ouvrent dans une pop-up, comme sur Instagram, en mode téléphone et ordinateur ») LA DISCUSSION DE LA VIDÉO, DANS UNE
 * FEUILLE : sur un téléphone, elle monte du bas (les trois quarts de l'écran, la vidéo continue au-dessus) ; sur un
 * ordinateur, une fenêtre au milieu. Son titre, ✕ pour fermer (et Échap), l'écriture en bas.
 */
function FeuilleDiscussion({ video, onFermer }: { video: string; onFermer: () => void }) {
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onFermer();
    };
    window.addEventListener("keydown", touche, true);
    return () => window.removeEventListener("keydown", touche, true);
  }, [onFermer]);
  return createPortal(
    <div className="fv-voile fv-voile-discussion" data-feuille-discussion={video} onClick={(e) => e.target === e.currentTarget && onFermer()}>
      <div className="fv-feuille fv-discussion" role="dialog" aria-modal="true" aria-label={P.discussion}>
        <header className="fv-discussion-tete">
          <button type="button" className="fv-discussion-fermer" aria-label={P.fermer} onClick={onFermer} data-fermer-discussion>
            ✕
          </button>
          <b>{P.discussion}</b>
        </header>
        <div className="fv-discussion-corps">
          <DiscussionVideoEcran video={video} enFeuille onFermer={onFermer} />
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * 🪪 (lot FV7, le propriétaire : « quand je clique sur une figurine, je ne vois pas toutes les options ») LA FICHE D'UNE
 * FIGURINE DE LA SALLE, comme dans les salons ouverts : sa figurine en grand, son bonjour, ses passions, les gestes (vers
 * ceux qui sont là maintenant), « 👯 Ajouter en proche » ou « 💬 Lui écrire », « 🏠 Voir sa maison », ses mots,
 * « 🙈 Ne plus voir », « 🚩 Signaler ».
 */
function FeuilleFiche({
  x,
  video,
  mots,
  onFermer,
  onGeste,
  onCacher,
  onDefier,
  onDuel,
}: {
  x: Siege;
  video: string;
  mots: DetailsVideo["mots"];
  onFermer: () => void;
  onGeste: (x: Siege, cle: string) => void;
  onCacher: (x: Siege) => void;
  /** 🎯 (lot FV9) le défier, s'il est là maintenant et qu'aucun jeu ne tourne */
  onDefier?: (x: Siege) => void;
  /** ⚔️ (4 décembre 2026) le défier en duel éclair ; une phrase revient quand ce n'est pas possible */
  onDuel?: (x: Siege) => Promise<string | null>;
}) {
  const [f, setF] = useState<FicheFil | null>(null);
  const [erreur, setErreur] = useState("");
  const [note, setNote] = useState("");
  const [signaler, setSignaler] = useState(false);
  const [duelEnCours, setDuelEnCours] = useState(false);
  const [vocaux, setVocaux] = useState<MotDeQuelquun[]>([]);
  const son = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    // (Échap ferme la feuille seulement, pas la salle en plein écran dessous : écouté avant elle, et arrêté là)
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onFermer();
    };
    window.addEventListener("keydown", touche, true);
    return () => window.removeEventListener("keydown", touche, true);
  }, [onFermer]);
  useEffect(() => {
    let fini = false;
    void fetch(`${ROUTE}?fiche=${encodeURIComponent(x.cle)}&id=${encodeURIComponent(video)}`, { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, j: ((await r.json().catch(() => ({}))) ?? {}) as { fiche?: FicheFil; error?: string } }))
      .then(({ ok, j }) => {
        if (fini) return;
        if (ok && j.fiche) setF(j.fiche);
        else setErreur(j.error || P.panne);
      })
      .catch(() => !fini && setErreur(P.panne));
    void fetch(`/api/direct/mots-video?de=${encodeURIComponent(x.cle)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { mots?: MotDeQuelquun[] }) => !fini && setVocaux(Array.isArray(j.mots) ? j.mots : []))
      .catch(() => undefined);
    const lecteur = son;
    return () => {
      fini = true;
      lecteur.current?.pause();
    };
  }, [x.cle, video]);
  const jouer = (src: string) => {
    son.current?.pause();
    const a = new Audio(src);
    son.current = a;
    void a.play().catch(() => undefined);
  };
  const la = f ? f.la : x.la;
  const figurine = f?.figurine ?? x.figurine;
  const ecrits = mots.filter((m) => m.q === x.cle).slice(-3);
  const proche = async () => {
    const r = await appeler<{ proches?: boolean; envoyee?: boolean; deja?: boolean }>(ROUTE, { action: "proche", id: video, q: x.cle });
    setNote(!r.ok ? String(r.j.error || P.panne) : r.j.deja ? PS.dejaProches : r.j.proches ? PS.procheFait(x.prenom) : PS.procheEnvoye(x.prenom));
  };
  const cacher = async () => {
    const r = await appeler<{ caches?: string[] }>(ROUTE, { action: "ne-plus-voir", q: x.cle });
    if (!r.ok) return setNote(String(r.j.error || P.panne));
    onCacher(x);
    onFermer();
  };
  const signalerPour = async (motif: string) => {
    const r = await appeler<{ exclu?: boolean }>(ROUTE, { action: "signaler", id: video, q: x.cle, motif });
    setSignaler(false);
    setNote(r.ok ? PS.signale : String(r.j.error || P.panne));
  };
  return createPortal(
    <div className="fv-voile" data-fiche-fil={x.cle} onClick={(e) => e.target === e.currentTarget && onFermer()}>
      <div className="fv-feuille fv-fiche" role="dialog" aria-modal="true" aria-label={x.prenom}>
        <button type="button" className="fv-feuille-fermer" aria-label={P.fermer} onClick={onFermer} data-fermer-fiche>
          ✕
        </button>
        <div className="fv-fiche-tete">
          {figurine ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={figurine} alt="" draggable={false} data-fiche-figurine />
          ) : (
            <span className="fv-assise fv-initiale">{(x.prenom.trim().charAt(0) || "?").toUpperCase()}</span>
          )}
          <div>
            <h2>{x.prenom}</h2>
            <small>{la ? P.ficheLa : P.ficheVue(x.quand)}</small>
            {f?.bonjour && (
              <button type="button" className="fv-fiche-bonjour" data-bonjour onClick={() => jouer(f.bonjour!)}>
                {PHRASES_BONJOUR.entendre(x.prenom)}
              </button>
            )}
          </div>
        </div>
        {erreur && (
          <p className="fv-fiche-note" data-fiche-erreur>
            {erreur}
          </p>
        )}
        {f?.passions?.length ? (
          <p className="fv-fiche-passions" data-passions>
            <b>{PS.sesPassions}</b>
            {f.passions.map((p) => {
              const t = themeDe(p);
              return t ? <span key={p}>{`${t.e} ${t.court}`}</span> : null;
            })}
          </p>
        ) : null}
        {/* (⚡ 30 novembre 2026, « les autres infos n'arrivent que 10 ou 20 secondes plus tard ; je n'ai pas toutes les
            options » : les gestes sont là tout de suite — ils ne dépendent pas de sa fiche ; pour quelqu'un qui n'est plus
            dans la salle, ils restent visibles, éteints, avec pourquoi) */}
        {/* (👋 4 décembre 2026, le propriétaire : « je ne peux pas faire coucou, bravo ou rire » — pour quelqu'un qui n'est
            plus dans la salle, ils marchent aussi : il les reçoit en notification) */}
        <div className="fv-fiche-gestes" data-gestes-fiche={la ? "" : "plus-tard"}>
          {GESTES_FIL.map((g) => (
            <button key={g.cle} type="button" data-geste={g.cle} onClick={() => onGeste(x, g.cle)}>
              {g.e} {g.nom}
            </button>
          ))}
          {la && onDefier && (
            <button type="button" className="defi" data-defier-fiche={x.cle} onClick={() => onDefier(x)}>
              {PJ.defi}
            </button>
          )}
        </div>
        {!la && <p className="fv-fiche-note">{P.gestesPlusTard}</p>}
        {onDuel && (
          <button
            type="button"
            className="fv-fiche-duel"
            data-duel-fiche={x.cle}
            disabled={duelEnCours}
            onClick={async () => {
              setDuelEnCours(true);
              const n = await onDuel(x);
              setDuelEnCours(false);
              if (n) setNote(n);
            }}
          >
            {PF_DUEL.bouton}
          </button>
        )}
        {!f && !erreur && (
          <div className="fv-fiche-liens fv-fiche-attente" aria-hidden="true" data-fiche-attente>
            <span />
            <span />
          </div>
        )}
        {f && (
          <div className="fv-fiche-liens">
            {f.proche && f.ecrire ? (
              <a href={`/collection?parler=${encodeURIComponent(f.ecrire)}#proches`} data-lui-ecrire>
                {PS.luiEcrire}
              </a>
            ) : (
              <button type="button" data-ajouter-proche onClick={() => void proche()}>
                {PS.proche}
              </button>
            )}
            {f.maison ? (
              <a className="clair" href={`/univers/chez/${encodeURIComponent(f.maison)}`} data-voir-maison>
                {PS.voirMaison}
              </a>
            ) : (
              <span className="ferme" data-maison-fermee>
                {PS.maisonFermee}
              </span>
            )}
          </div>
        )}
        {note && (
          <p className="fv-fiche-note" data-fiche-note>
            {note}
          </p>
        )}
        {(ecrits.length > 0 || vocaux.length > 0) && (
          <div className="fv-fiche-mots" data-ses-mots>
            <b>{P.sesMots}</b>
            {ecrits.map((m) => (
              <p key={m.id}>
                « {m.texte} » <small>{minuteDuMoment(m.t)}</small>
              </p>
            ))}
            {vocaux.length > 0 && (
              <div className="fv-fiche-vocaux">
                {vocaux.map((m) => (
                  <button key={m.video} type="button" data-son-mot={m.video} onClick={() => jouer(m.src)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={vignetteYouTube(m.video)} alt="" loading="lazy" />
                    <span>▶ {PMOTS.duree(m.duree)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {signaler ? (
          <div className="fv-fiche-signaler" data-motifs>
            <b>{PS.signalerTitre(x.prenom)}</b>
            <small>{PS.signalerChapo}</small>
            {MOTIFS_SIGNALEMENT.map((m) => (
              <button key={m} type="button" data-motif={m} onClick={() => void signalerPour(m)}>
                {m}
              </button>
            ))}
          </div>
        ) : (
          <div className="fv-fiche-discret">
            <button type="button" data-ne-plus-voir onClick={() => void cacher()}>
              {PS.nePlusVoir}
            </button>
            <button type="button" data-signaler onClick={() => setSignaler(true)}>
              {PS.signaler}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}


/**
 * 🎭 (30 novembre 2026, le soir) une figurine de la salle, vivante : son corps et sa tête habituelle ; quand elle réagit, la
 * tête de son émotion, avec sa couleur (comme dans les salons). À la taille de son fauteuil (mesurée : elle change avec
 * l'écran).
 */
function AssiseVivante({ v, tete }: { v: FigurineVivante; tete?: { e: Moment["tete"]; teinte: string } }) {
  const boite = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const lire = () => setH(Math.round(el.clientHeight));
    lire();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(lire) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return (
    <div ref={boite} className="fv-assise fv-vivante" style={{ aspectRatio: String(v.ratio) }} data-assise-vivante data-tete-salle={tete?.e ?? "neutre"}>
      {h > 0 && <FigurineVivanteVue v={v} hauteur={h} e={tete?.e ?? null} teinte={tete?.teinte} />}
    </div>
  );
}

/**
 * 🛋️ (lot FV2) La salle dépliée, sous la vidéo qui continue au-dessus : chacun dans son fauteuil, en gradin.
 * - toi au premier rang ;
 * - ceux qui sont là maintenant brillent ;
 * - ceux qui l'ont vue plus tôt disent quand (seulement ce qu'ils y ont fait : jamais assis comme s'ils étaient là) ;
 * - les autres fauteuils restent vides ;
 * - leurs mots en bulle au-dessus d'eux.
 */
type Siege = { cle: string; prenom: string; figurine: string | null; la: boolean; quand: string; proche: boolean; emoji?: string };
function Gradin({
  salle,
  d,
  moi,
  monEmoji,
  paroles,
  emojis,
  onReplier,
  moment,
  angeDemon,
  caches,
  onFiche,
  pancarte,
  vivantes = {},
  tetes = {},
  habitues = [],
  habitueParle = null,
  figsHabitues = [],
  onHabitue,
  scene = null,
  tournes = null,
  lien = null,
  annonce = null,
  arrivees = [],
  mots = [],
  coupe = null,
  onDuelCoupe,
  onFermerCoupe,
  onInviter,
  anime = null,
  onRejouer,
  ambiance = null,
  placesEnDuel,
  contraires,
  onDefier,
}: {
  salle: SalleVue;
  d: DetailsVideo | undefined;
  moi: string | null;
  monEmoji: string | undefined;
  paroles: Record<string, string>;
  emojis: Record<string, string>;
  onReplier: () => void;
  /** 🛋️ (lot FV6) mon grand moment, depuis mon fauteuil */
  moment: MomentToi | null;
  /** 😇😈 (lot AD4) mon ange et mon démon : ma réaction de côté prend leur rush */
  angeDemon?: MonAngeDemon;
  /** 🪪 (lot FV7) ceux qu'il vient de ne plus vouloir voir */
  caches: string[];
  /** 🪪 (lot FV7) toucher une figurine ouvre sa fiche */
  onFiche: (x: Siege) => void;
  /** 🎮 (lot FV9) ce qui flotte au-dessus d'une figurine pendant un jeu (👍, 👎, 🎯, 🔒, +10) */
  pancarte?: (cle: string) => string | null;
  /** 🎭 (30 novembre 2026, le soir) la figurine vivante de chacun, et la tête de son émotion quand il réagit */
  vivantes?: Record<string, FigurineVivante | null>;
  tetes?: Record<string, { e: Moment["tete"]; teinte: string }>;
  /** 🛋️ (3 décembre 2026) les habitués du salon, dans les fauteuils libres ; celui qui me répond */
  habitues?: Habitue[];
  habitueParle?: { k: Habitue["k"]; texte: string; e: ExpressionVisage; n: number } | null;
  figsHabitues?: FigurineVivante[];
  onHabitue?: (h: Habitue) => void;
  /** 🛋️ (lot L1) le grand moment d'un autre ; la salle tournée vers lui ; le fil de lumière ; une annonce ; ceux qui arrivent */
  scene?: SceneAutre | null;
  tournes?: { vers: Record<string, "g" | "d">; non: string[]; k: number } | null;
  lien?: { a: string; b: string; k: number } | null;
  annonce?: { texte: string; k: number } | null;
  arrivees?: string[];
  /** 🛋️ (lot L1) les mots de la salle, en liste ; ⚡ la carte « Tu as réagi à un passage qui divise » (🔥 à la fin de la
   * vidéo, depuis la partie 1 du 1er décembre) ; ＋ inviter */
  mots?: Dit[];
  coupe?: Coupe | null;
  onDuelCoupe?: (x: ReactionVue) => void;
  onFermerCoupe?: () => void;
  onInviter?: () => void;
  /** 🌬️ (la partie 1 du 1er décembre) la réaction qui passe dans son fauteuil ; 🗂️ « ⏪ », la vidéo à ce moment-là */
  anime?: Anime | null;
  onRejouer?: (t: number) => void;
  /** 🌅 (la partie 1 du 1er décembre) l'ambiance autour des fauteuils */
  ambiance?: Ambiance | null;
  /** ⚔️ (lot D3a) ceux du canapé qui se défient : leur place le dit */
  /** (😇😈 lot AD5 : avec le côté qui joue pour chacun) */
  placesEnDuel?: Map<string, "ange" | "demon" | null>;
  /** ⚔️ (lot D3b) ceux qui ont choisi l'autre camp que le mien ; les défier (jour 2) */
  contraires?: Set<string>;
  onDefier?: (x: Siege) => void;
}) {
  // 👣 (les premiers pas, lot 3) la fiche d'une figurine et les mots de la salle : au jour 2
  const voitFiche = useDebloque("ficheFigurine");
  const voitMots = useDebloque("cartouche");
  const mS = moment?.salle ? momentDeReaction(moment.cle) : null;
  const mScene = scene ? (scene.m ?? momentDeReaction(scene.cle)) : null;
  // (🛋️ lot L1 : ceux qui sont en scène quittent leur fauteuil, le temps du moment)
  const enScene = new Set([...(scene?.qui.map((x) => x.q) ?? []), ...(moment?.salle?.deAvec && moment.avec ? [moment.avec.q] : [])]);
  const tourne = (q: string) => `${tournes?.vers[q] ? ` tourne-${tournes.vers[q]}` : ""}${tournes?.non.includes(q) ? " non" : ""}`;
  // (✨ la figurine d'un autre qui prend la scène : sa figurine vivante, avec la tête et la couleur de l'émotion)
  const figureDe = (x: { q: string; figurine: string | null }, h: number, m: Moment) => {
    const v = vivantes[x.q];
    if (v) return <FigurineVivanteVue v={v} hauteur={h} e={m.tete} teinte={m.teinte} moment={m.cle} />;
    // eslint-disable-next-line @next/next/no-img-element
    return x.figurine ? <img src={x.figurine} alt="" draggable={false} style={{ height: h, width: "auto" }} /> : <span />;
  };
  // (🫶 le fil de lumière entre deux fauteuils : mesuré une fois posé)
  const boite = useRef<HTMLDivElement>(null);
  const [arc, setArc] = useState<{ d: string; k: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const g = boite.current;
    const a = lien && g?.querySelector(`[data-siege="${lien.a}"] .fv-assise`);
    const b = lien && g?.querySelector(`[data-siege="${lien.b}"] .fv-assise`);
    if (!lien || !g || !a || !b) return setArc(null);
    const rg = g.getBoundingClientRect();
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    const ax = ra.left - rg.left + ra.width / 2;
    const bx = rb.left - rg.left + rb.width / 2;
    const ay = ra.top - rg.top + ra.height * 0.3;
    const by = rb.top - rg.top + rb.height * 0.3;
    const my = Math.max(4, Math.min(ay, by) - Math.max(26, Math.abs(bx - ax) * 0.35));
    setArc({ d: `M${Math.round(ax)} ${Math.round(ay)} Q${Math.round((ax + bx) / 2)} ${Math.round(my)} ${Math.round(bx)} ${Math.round(by)}`, k: lien.k, w: Math.round(rg.width), h: Math.round(rg.height) });
  }, [lien]);
  const ici = new Set(salle.dedans.map((x) => x.cle));
  const cachesQ = new Set(caches);
  const autres: (Siege | null)[] = [
    ...salle.dedans.filter((x) => !cachesQ.has(x.cle)).map((x) => ({ cle: x.cle, prenom: x.prenom, figurine: x.figurine, la: true, quand: P.laMaintenant, proche: x.proche, emoji: emojis[x.cle] })),
    ...(d?.avant ?? [])
      .filter((a) => !ici.has(a.cle) && !cachesQ.has(a.cle))
      .map((a) => ({
        cle: a.cle,
        prenom: a.prenom,
        figurine: a.figurine,
        la: false,
        quand: salle.maintenant ? P.ilYa(Math.max(0, salle.maintenant - a.vu)) : "",
        proche: a.proche,
        emoji: reactionDuFil(a.reactions[a.reactions.length - 1]?.cle)?.e,
      })),
  ].slice(0, FIL_PRESENCE.fauteuils - 1);
  while (autres.length < FIL_PRESENCE.fauteuils - 1) autres.push(null);
  // (🛋️ les habitués prennent les fauteuils libres, dans l'ordre)
  const assis: (Habitue | null)[] = autres.map(() => null);
  {
    let i = 0;
    autres.forEach((x, k) => {
      if (!x && i < habitues.length) assis[k] = habitues[i++];
    });
  }
  // (🌬️ la partie 1 du 1er décembre : chacun respire à son rythme, jamais toute la salle d'un bloc)
  const souffle = (q: string) => {
    const r = respiration(q);
    return { "--rd": `${r.duree}s`, "--rdl": `${r.decalage}s` } as React.CSSProperties;
  };
  // (il se penche vers moi : ceux à ma gauche penchent à droite, et l'inverse — 0, 1, 3 à gauche ; 2, 5 à droite)
  // (🛋️ lot D2b : le canapé de cinq, une seule rangée — 0, 1 à ma gauche ; 2, 3 à ma droite)
  const vers = (k: number) => (k >= 2 ? "g" : "d");
  const habitue = (h: Habitue, k: number) => {
    const parle = habitueParle?.k === h.k ? habitueParle : null;
    return (
      <div
        key={`habitue-${h.k}`}
        className={`fv-siege habitue touchable${parle ? ` parle penche-${vers(k)}` : tourne(`habitue-${h.k}`)}`}
        style={souffle(`habitue-${h.k}`)}
        data-siege={`habitue-${h.k}`}
        data-habitue={h.k}
        role="button"
        tabIndex={0}
        aria-label={PHRASES_HABITUES.voir(nomComplet(h))}
        onClick={() => onHabitue?.(h)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onHabitue?.(h))}
      >
        <span className="fv-fauteuil" />
        {parle && (
          <span key={parle.n} className="fv-parole" data-habitue-parle>
            {parle.texte}
          </span>
        )}
        {figsHabitues[HABITUES_K.indexOf(h.k)] && <AssiseVivante v={figsHabitues[HABITUES_K.indexOf(h.k)]} tete={parle ? { e: parle.e, teinte: "" } : undefined} />}
        <b className="fv-habitue-h" aria-hidden="true">
          H
        </b>
        <small>{h.prenom}</small>
        <span className="fv-quand fv-habitue-role">{h.nom.charAt(0).toLowerCase() + h.nom.slice(1)}</span>
        <span className="fv-quand fv-habitue-badge">{PHRASES_HABITUES.badge}</span>
      </div>
    );
  };
  const place = (k: number) => (assis[k] ? habitue(assis[k] as Habitue, k) : fauteuil(autres[k], k));
  // (＋ lot L1 : la première place libre invite — dans l'ordre où on les voit, devant d'abord)
  const libresK = autres.map((_, k) => k).filter((k) => !autres[k] && !assis[k]);
  const inviterK = onInviter ? libresK[0] : undefined;
  const nIci = 1 + salle.dedans.filter((x) => !cachesQ.has(x.cle)).length;
  const toi: Siege = { cle: "toi", prenom: P.toi, figurine: moi, la: true, quand: P.laMaintenant, proche: false, emoji: emojis.toi ?? monEmoji };
  const fauteuil = (x: Siege | null, k: number) =>
    x ? (
      <div
        key={x.cle}
        className={`fv-siege${x.la ? " la" : ""}${x.proche ? " proche" : ""}${(x.cle === "toi" && mS) || enScene.has(x.cle) ? " en-scene" : ""}${x.cle !== "toi" ? " touchable" : ""}${tourne(x.cle)}${arrivees.includes(x.cle) ? " arrive" : ""}${anime?.q === x.cle && anime.geste ? ` geste-${anime.geste}` : ""}`}
        style={souffle(x.cle)}
        data-siege={x.cle}
        {...(x.cle !== "toi" && voitFiche
          ? {
              role: "button",
              tabIndex: 0,
              "aria-label": P.voirFiche(x.prenom),
              "data-voir-fiche": x.cle,
              onClick: () => onFiche(x),
              onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onFiche(x)),
            }
          : {})}
      >
        <span className="fv-fauteuil" />
        {paroles[x.cle] && (
          <span className="fv-parole" data-parole>
            {paroles[x.cle]}
          </span>
        )}
        {x.cle !== "toi" && vivantes[x.cle] ? (
          <AssiseVivante v={vivantes[x.cle] as FigurineVivante} tete={tetes[x.cle]} />
        ) : x.figurine ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="fv-assise" src={x.figurine} alt="" draggable={false} />
        ) : (
          <span className="fv-assise fv-initiale">{(x.prenom.trim().charAt(0) || "?").toUpperCase()}</span>
        )}
        {anime?.q === x.cle ? (
          <span key={anime.k} className="fv-badge" data-badge-siege={x.cle} data-geste={anime.geste}>
            {anime.badge}
          </span>
        ) : (
          x.emoji && <span className="fv-bulle">{x.emoji}</span>
        )}
        {x.la && pancarte?.(x.cle) && <PancarteDeJeu e={pancarte(x.cle) ?? ""} q={x.cle} style={{ left: "50%", top: -4, zIndex: 6 }} />}
        <small>{x.prenom}</small>
        {placesEnDuel?.has(x.cle) ? (
          <span className="fv-quand fv-en-duel" data-en-duel={x.cle} {...(placesEnDuel.get(x.cle) ? { "data-en-duel-cote": placesEnDuel.get(x.cle) ?? "" } : {})}>
            {placesEnDuel.get(x.cle) ? P.enDuelAvec(placesEnDuel.get(x.cle) as "ange" | "demon", x.cle === "toi") : P.enDuelPlace}
          </span>
        ) : x.cle !== "toi" && contraires?.has(x.cle) ? (
          <>
            <span className="fv-quand fv-contraire" data-contraire={x.cle}>
              {P.penseLeContraire}
            </span>
            {onDefier && (
              <button
                type="button"
                className="fv-defier"
                data-defier={x.cle}
                aria-label={P.defierAria(x.prenom)}
                onClick={(e) => {
                  e.stopPropagation();
                  onDefier(x);
                }}
                onKeyDown={(e) => e.stopPropagation()}
              >
                {P.defier}
              </button>
            )}
          </>
        ) : (
          <span className="fv-quand">{x.quand}</span>
        )}
      </div>
    ) : (
      <div key={`vide-${k}`} className="fv-siege vide" data-siege-vide>
        <span className="fv-fauteuil" />
        {k === inviterK && (
          <button type="button" className="fv-inviter" data-inviter aria-label={PSV.inviterAria} onClick={onInviter}>
            {PSV.inviter}
          </button>
        )}
      </div>
    );
  return (
    <div ref={boite} className={`fv-gradin${ambiance ? ` amb-${ambiance.cle}` : ""}${moment?.salle && mS && moi ? " projecteur" : ""}`} data-gradin {...(ambiance ? { "data-ambiance": ambiance.cle } : {})}>
      {/* 🌅 (la partie 1 du 1er décembre) l'ambiance autour des fauteuils, derrière eux, jamais sur la vidéo : une lumière par
          réaction ; seule celle de la salle se voit (et s'anime) */}
      <span className="fv-ambiances" aria-hidden="true">
        <span className="fv-amb fv-amb-rire">
          {[8, 22, 37, 53, 68, 84].map((x, i) => (
            <i key={x} style={{ left: `${x}%`, animationDuration: `${5 + (i % 3)}s`, animationDelay: `${-i * 0.9}s` }} />
          ))}
        </span>
        <span className="fv-amb fv-amb-coeur">
          {[14, 36, 61, 82].map((x, i) => (
            <i key={x} style={{ left: `${x}%`, animationDuration: `${6 + (i % 2)}s`, animationDelay: `${-i * 1.4}s` }}>
              ❤
            </i>
          ))}
        </span>
        <span className="fv-amb fv-amb-triste">
          <span className="fv-amb-fenetre" />
        </span>
        <span className="fv-amb fv-amb-surprise" />
        <span className="fv-amb fv-amb-fache">
          <i />
        </span>
        <span className="fv-amb fv-amb-bravo">
          <i />
          <i />
        </span>
        <span className="fv-amb fv-amb-reflexion">{ambiance?.cle === "reflexion" && <span className="fv-amb-tableau">{PSV.tableau(ambiance.t)}</span>}</span>
      </span>
      <span className="fv-places" data-places>
        {PSV.ici(nIci, libresK.length)}
      </span>
      {annonce && (
        <span key={annonce.k} className="fv-annonce" data-annonce role="status">
          {annonce.texte}
        </span>
      )}
      {/* (🛋️ lot D2b de « Découvrir simplifié » : le canapé de cinq, sur une seule rangée, moi au milieu) */}
      <div className="fv-rang cinq">
        {place(0)}
        {place(1)}
        {fauteuil(toi, -1)}
        {place(2)}
        {place(3)}
      </div>
      {salle.regardent > 0 && (
        <p className="fv-silence" data-sans-entrer>
          {P.sansEntrer(salle.regardent)}
        </p>
      )}
      <button type="button" className="fv-replier" data-replier onClick={onReplier}>
        {P.replierLaSalle}
      </button>
      {moment?.salle && mS && moi && (
        <div className="fv-moment" data-moment-toi={moment.cle} data-moment-salle style={{ top: moment.salle.haut, height: moment.salle.H }}>
          <GrandMoment
            id={moment.id}
            m={mS}
            L={moment.salle.L}
            H={moment.salle.H}
            ensemble={moment.avec && moment.salle.deAvec ? moment.ensemble : undefined}
            vedettes={[
              moment.cote && angeDemon
                ? {
                    // 😇😈 (lot AD4) mon ange ou mon démon jaillit, bouche ouverte, son cri en lettres BD
                    cle: "toi",
                    mot: "",
                    de: moment.salle.de,
                    figure: (h: number) => <CoteDuMoment rush={angeDemon[moment.cote!]} h={h} texte={`${motDuMoment(mS, moment.id)} !`} cote={moment.cote!} />,
                  }
                : {
                    cle: "toi",
                    mot: motDuMoment(mS, moment.id),
                    de: moment.salle.de,
                    figure: (h: number) => <MaFigurineDuMoment src={moi} h={h} m={mS} />,
                  },
              ...(moment.avec && moment.salle.deAvec
                ? [{ cle: moment.avec.q, mot: motDuMoment(mS, `${moment.id}-avec`), de: moment.salle.deAvec, figure: (h: number) => figureDe(moment.avec as { q: string; figurine: string | null }, h, mS) }]
                : []),
            ]}
          />
        </div>
      )}
      {/* ✨ (lot L1) la réaction d'un autre prend la scène, comme la mienne — ou de deux, « au même moment » */}
      {scene && mScene && !moment?.salle && (
        <div className="fv-moment" data-scene-autre={scene.cle} data-scene-qui={scene.qui.map((x) => x.q).join(" ")} style={{ top: scene.geo.haut, height: scene.geo.H }}>
          <GrandMoment
            id={scene.id}
            m={mScene}
            L={scene.geo.L}
            H={scene.geo.H}
            ensemble={scene.ensemble}
            vedettes={scene.qui.map((x) =>
              x.cote && x.rush
                ? { cle: x.q, mot: "", de: scene.geo.de[x.q], figure: (h: number) => <CoteDuMoment rush={x.rush!} h={h} texte={x.texte ?? `${motDuMoment(mScene, `${scene.id}-${x.q}`)} !`} cote={x.cote!} /> }
                : { cle: x.q, mot: motDuMoment(mScene, `${scene.id}-${x.q}`), de: scene.geo.de[x.q], figure: (h: number) => figureDe(x, h, mScene) },
            )}
          />
        </div>
      )}
      {arc && lien && (
        <svg key={arc.k} className="fv-lien" data-lien={`${lien.a} ${lien.b}`} viewBox={`0 0 ${arc.w} ${arc.h}`} aria-hidden="true">
          <path d={arc.d} />
        </svg>
      )}
      {/* 🔥 (la partie 1 du 1er décembre) à la fin de la vidéo, « Tu as réagi à un passage qui divise » — sinon, 🗂️ les
          derniers mots et pancartes de la salle, chacun avec sa seconde et « ⏪ » */}
      {coupe && coupe.contre.length > 0 ? (
        <div className="fv-coupe-carte" data-coupe-carte={Math.floor(coupe.t)}>
          <Tete src={coupe.contre[0].figurine} prenom={coupe.contre[0].prenom} />
          <span className="fv-coupe-carte-texte">
            <b>{PSV.tuAsReagiDivise}</b>
            <small>
              {PSV.pasDAccordA(
                coupe.t,
                coupe.contre.slice(0, 2).map((x) => x.prenom),
              )}
            </small>
          </span>
          <button type="button" className="fv-coupe-fermer" aria-label={PSV.fermer} onClick={onFermerCoupe}>
            ✕
          </button>
          <span className="fv-coupe-boutons">
            {onRejouer && (
              <button type="button" className="fv-coupe-revoir" data-coupe-revoir onClick={() => onRejouer(coupe.t)}>
                {PSV.revoir(coupe.t)}
              </button>
            )}
            {onDuelCoupe && (
              <button type="button" className="fv-coupe-duel" data-coupe-duel onClick={() => onDuelCoupe(coupe.contre[0])}>
                {PSV.lancerDuel}
              </button>
            )}
          </span>
        </div>
      ) : (
        mots.length > 0 && voitMots && (
          <div className="fv-mots-salle" data-mots-salle aria-live="polite">
            {mots.map((x) => (
              <p key={x.k} className={x.proche ? "proche" : undefined} data-mot-salle {...(x.pancarte ? { "data-pancarte-salle": "" } : {})}>
                <Tete src={x.figurine} prenom={x.prenom} />
                <span>
                  {x.pancarte && "🪧 "}
                  <b>{x.prenom}</b> {x.texte}
                </span>
                {typeof x.t === "number" && onRejouer && (
                  <button type="button" className="fv-mot-rejouer" data-rejouer={Math.floor(x.t)} aria-label={PSV.rejouerAria(x.t)} onClick={() => onRejouer(x.t as number)}>
                    {PSV.rejouer(x.t)}
                  </button>
                )}
              </p>
            ))}
          </div>
        )
      )}
    </div>
  );
}

/**
 * 🍿 (lot FV5, le propriétaire : « pendant l'attente, une petite animation marrante qui nous fait patienter ») la toute
 * première fois (après, le fil de la dernière fois se montre tout de suite) : la télé s'allume, le pop-corn saute, trois
 * spectateurs réagissent tour à tour, et une phrase change toutes les 1,6 s.
 */
function Attente() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setN((x) => x + 1), 1600);
    return () => window.clearInterval(t);
  }, []);
  const phrase = P.attente[n % P.attente.length];
  return (
    <div className="fv-attente" aria-busy="true" role="status" data-chargement>
      <div className="fv-attente-tele" aria-hidden="true">
        <b>🍿</b>
      </div>
      <div className="fv-attente-rang" aria-hidden="true">
        {["😂", "😱", "👏"].map((e, k) => (
          <span key={e} className="fv-attente-siege" style={{ animationDelay: `${k * 0.53}s` }}>
            <i style={{ animationDelay: `${k * 0.53}s` }}>{e}</i>
          </span>
        ))}
      </div>
      <p key={n} data-attente-phrase>
        {phrase}
      </p>
    </div>
  );
}

/** Une tête dans un rond : sa figurine, sinon son initiale. */
/**
 * 🎚️ (la partie 1 du 1er décembre — `frise.ts` ; maquette validée le 6 décembre 2026) La courbe des émotions, dans la salle
 * ouverte, sous la vidéo, à la place de la barre de lecture : une bosse par réaction de chaque passage (la couleur de son
 * émotion, sa part rapportée au passage le plus fourni), les repères de la frise et les 🪧 au-dessus ; ce qui est lu, plus
 * clair ; ma réaction et celles de la salle, en direct, y poussent à leur seconde ; un toucher rejoue ce moment. Jamais un
 * chiffre ni un axe.
 */
function CourbeDuFil({
  id,
  duree,
  frise,
  pancartes,
  direct,
  onRejouer,
  onEclair,
  duels = [],
  onDuel,
}: {
  id: string;
  duree: number;
  frise: Frise | null;
  pancartes: PancarteVue[];
  direct: (BosseCourbe & { k: number })[];
  onRejouer: (t: number) => void;
  onEclair?: () => void;
  /** ⚔️ (lot D3b) les duels, à leur seconde : un toucher, on le regarde */
  duels?: { id: string; t: number }[];
  onDuel?: (id: string) => void;
}) {
  const boite = useRef<HTMLDivElement>(null);
  const [L, setL] = useState(0);
  const [t, setT] = useState<number | null>(null);
  const [vuJusqua, setVuJusqua] = useState(0);
  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const lire = () => setL(Math.round(el.clientWidth));
    lire();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(lire) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  useEffect(() => {
    const h = window.setInterval(() => {
      const s = secondeDeLApercu(id);
      if (s === null) return;
      setT(Math.round(s * 4) / 4);
      setVuJusqua((v) => Math.max(v, s));
    }, 250);
    return () => window.clearInterval(h);
  }, [id]);
  const BAS = 32;
  const HAUT = 20;
  const x = (s: number) => 4 + Math.max(0, Math.min(1, s / duree)) * Math.max(0, L - 8);
  // (une bosse un peu plus large qu'un passage de trois secondes, jamais un simple trait)
  const demi = Math.max(7, Math.min(20, ((L - 8) / duree) * FRISE.passage * 1.6));
  const bosse = (cx: number, p: number) => {
    const h = Math.max(2, HAUT * Math.min(1, p));
    return `M${cx - demi} ${BAS} C${cx - demi * 0.4} ${BAS} ${cx - demi * 0.35} ${BAS - h} ${cx} ${BAS - h} C${cx + demi * 0.35} ${BAS - h} ${cx + demi * 0.4} ${BAS} ${cx + demi} ${BAS} Z`;
  };
  // (le centre d'un passage : une seconde après son début ; une réaction en direct : sa seconde)
  const passages = (frise?.courbe ?? []).map((b) => ({ ...b, cx: x(b.t + 1) }));
  const unite = Math.max(0.15, frise?.unite ?? 0.2);
  const vivantes = direct.map((b) => ({ ...b, cx: x(b.t), p: unite }));
  const couleur = (cle: string) => momentDeReaction(cle)?.couleur ?? "#FBF3EA";
  const dessin = (avecRepere: boolean) => (
    <svg width={L} height={34} viewBox={`0 0 ${L} 34`} aria-hidden="true">
      <line className="fv-courbe-ligne" x1={4} y1={BAS} x2={Math.max(4, L - 4)} y2={BAS} />
      {passages.map((b) => (
        <path key={`${b.t}-${b.cle}`} d={bosse(b.cx, b.p)} fill={couleur(b.cle)} {...(avecRepere ? { "data-bosse": b.cle } : {})} />
      ))}
      {vivantes.map((b) => (
        <path key={b.k} className="fv-bosse-neuve" d={bosse(b.cx, b.p)} fill={couleur(b.cle)} {...(avecRepere ? { "data-bosse-direct": b.cle } : {})} />
      ))}
    </svg>
  );
  const reperes = [...(frise?.reperes ?? []), ...[...new Set(pancartes.map((y) => y.t))].filter((s) => !(frise?.reperes ?? []).some((r) => r.t === s)).map((s) => ({ t: s, e: "🪧", pancarte: true as const }))].sort((a, b) => a.t - b.t);
  const xt = t === null ? 4 : x(t);
  return (
    <div ref={boite} className="fv-courbe" data-courbe={passages.length}>
      {L > 0 && (
        <>
          <span className="fv-courbe-reste">{dessin(true)}</span>
          <span className="fv-courbe-lu" style={{ width: xt }}>
            {dessin(false)}
          </span>
        </>
      )}
      <button
        type="button"
        className="fv-courbe-zone"
        data-courbe-zone
        aria-label={PHRASES_FRISE.courbe}
        onClick={(e) => {
          // (au clavier, le moment qui joue ; au doigt, celui qu'on touche)
          const r = e.currentTarget.getBoundingClientRect();
          const s = e.detail === 0 || !(L > 8) ? (t ?? 0) : ((e.clientX - r.left - 4) / (L - 8)) * duree;
          onRejouer(Math.max(0, Math.min(duree, s)));
        }}
      />
      {reperes.map((r) =>
        onEclair && "divise" in r && r.divise && vuJusqua >= r.t ? (
          <button key={r.t} type="button" className="fv-courbe-repere touchable" style={{ left: x(r.t + 1) }} data-repere={r.e} data-eclair-camps aria-label={PHRASES_CAMPS.ouvrir} onClick={onEclair}>
            {r.e}
          </button>
        ) : (
          <span key={r.t} className="fv-courbe-repere" style={{ left: x(r.t + 1) }} data-repere={r.e} title={PHRASES_FRISE.repere(r.e, r.t)}>
            {r.e}
          </span>
        ),
      )}
      {onDuel &&
        duels.map((y) => (
          <button key={`duel-${y.id}`} type="button" className="fv-courbe-repere duel touchable" style={{ left: x(y.t + 1) }} data-repere-duel={y.id} aria-label={P.duelSurLaFrise} onClick={() => onDuel(y.id)}>
            ⚔️
          </button>
        ))}
      <span className="fv-courbe-tete" style={{ left: xt }} data-courbe-tete={t === null ? "" : minuteFrise(t)} aria-hidden="true" />
    </div>
  );
}

/**
 * ⚡ (phase 1, P2 — `docs/univers/suite.md`, 2.1) La frise des moments : la barre de lecture de la carte, avec de petits
 * repères aux secondes où les gens ont réagi (on voit où, jamais ce qui s'y passe). Pendant les premières secondes, le
 * moment qui divise le plus est annoncé, avec les têtes des deux côtés (seulement celles qu'on connaît), puis s'efface.
 */
function FriseDuFil({
  id,
  duree,
  frise,
  pancartes,
  avant,
  onEclair,
  sansBarre = false,
  sansBandeau = false,
  duels = [],
  onDuel,
}: {
  id: string;
  duree: number;
  frise: Frise | null;
  pancartes: PancarteVue[];
  avant: DetailsVideo["avant"];
  onEclair?: () => void;
  /** 🎚️ (la partie 1 du 1er décembre) la salle ouverte : la courbe des émotions prend la place de la barre (le bandeau reste) */
  sansBarre?: boolean;
  /** 👣 (les premiers pas) le bandeau ⚡ des premières secondes, pas le premier jour */
  sansBandeau?: boolean;
  /** ⚔️ (lot D3b) les duels, à leur seconde : un toucher, on le regarde */
  duels?: { id: string; t: number }[];
  onDuel?: (id: string) => void;
}) {
  // (⚖️ phase 1, P4 : le ⚡ se touche, une fois le passage vu — il ouvre les camps)
  const [vuJusqua, setVuJusqua] = useState(0);
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    const h = window.setInterval(() => {
      const s = secondeDeLApercu(id);
      setT((x) => (s === null ? x : Math.floor(s * 2) / 2));
      if (s !== null) setVuJusqua((v) => Math.max(v, s));
    }, 500);
    return () => window.clearInterval(h);
  }, [id]);
  const pct = (s: number) => `${Math.max(0, Math.min(100, (s / duree) * 100))}%`;
  const fort = frise?.fort;
  // (🪧 phase 1, P3 : un 🪧 marque chaque pancarte ; à la même seconde qu'un repère, le repère reste)
  const reperes = [
    ...(frise?.reperes ?? []),
    ...[...new Set(pancartes.map((x) => x.t))].filter((t) => !(frise?.reperes ?? []).some((r) => r.t === t)).map((t) => ({ t, e: "🪧", pancarte: true as const })),
  ].sort((a, b) => a.t - b.t);
  const bandeau = !sansBandeau && fort && t !== null && t < FRISE.bandeauJusqua && fort.t > t;
  const tetes = (qs: string[]) =>
    qs
      .map((q) => avant.find((a) => a.cle === q))
      .filter((a): a is DetailsVideo["avant"][number] => Boolean(a))
      .slice(0, FRISE.tetesParCote);
  return (
    <>
      {bandeau && fort && (
        <p className="fv-frise-bandeau" data-frise-bandeau={fort.t}>
          {fort.cotes.map((cote, i) => (
            <span key={i} className="fv-frise-cote">
              {tetes(cote.qs).map((a) => (
                <Tete key={a.cle} src={a.figurine} prenom={a.prenom} />
              ))}
              <b>{cote.e}</b>
            </span>
          ))}
          <span>{PHRASES_FRISE.bandeau(fort.t)}</span>
        </p>
      )}
      {!sansBarre && (
        <div className="fv-frise" data-frise={reperes.length} aria-label={PHRASES_FRISE.barre}>
          <span className="fv-frise-lu" style={{ width: t === null ? 0 : pct(t) }} />
          {reperes.map((r) =>
            onEclair && "divise" in r && r.divise && vuJusqua >= r.t ? (
              <button key={r.t} type="button" className="fv-frise-repere divise touchable" style={{ left: pct(r.t) }} data-repere={r.e} data-eclair-camps aria-label={PHRASES_CAMPS.ouvrir} onClick={onEclair}>
                {r.e}
              </button>
            ) : (
              <span key={r.t} className={`fv-frise-repere${"divise" in r && r.divise ? " divise" : ""}`} style={{ left: pct(r.t) }} data-repere={r.e} title={PHRASES_FRISE.repere(r.e, r.t)}>
                {r.e}
              </span>
            ),
          )}
          {onDuel &&
            duels.map((y) => (
              <button key={`duel-${y.id}`} type="button" className="fv-frise-repere duel touchable" style={{ left: pct(y.t) }} data-repere-duel={y.id} aria-label={P.duelSurLaFrise} onClick={() => onDuel(y.id)}>
                ⚔️
              </button>
            ))}
        </div>
      )}
    </>
  );
}

function Tete({ src, prenom }: { src: string | null; prenom: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="fv-rond" src={src} alt="" loading="lazy" draggable={false} />
  ) : (
    <span className="fv-rond fv-initiale">{(prenom.trim().charAt(0) || "?").toUpperCase()}</span>
  );
}

export const STYLES_FIL_VIDEOS = STYLES_FIL_FIGURINES + STYLES_COMMENTAIRE + STYLES_MOMENT_COMMENTE + `
.fv-fiche-duel{display:block;width:100%;min-height:46px;margin:8px 0 2px;border:0;border-radius:14px;background:linear-gradient(135deg,#FF2E9A,#FF7A59);color:#fff;font:inherit;font-size:15px;font-weight:900;cursor:pointer}
.fv-fiche-duel:disabled{opacity:.6}
/* ⚖️ (4 décembre 2026) le camp demandé en partant : une petite carte au-dessus du menu */
.fv-camp-partant{position:fixed;left:10px;right:10px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:40;max-width:460px;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:12px 12px 14px;border-radius:22px;background:rgba(24,10,20,.97);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 44px -14px rgba(0,0,0,.85);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif;animation:fv-camp-partant .18s ease-out both}
@keyframes fv-camp-partant{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.fv-camp-partant-fermer{position:absolute;right:8px;top:8px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-size:14px;cursor:pointer}
.fv-camp-partant-tete{display:flex;align-items:center;gap:10px;padding-right:38px}
.fv-camp-partant-tete img{flex:none;width:54px;height:34px;border-radius:8px;object-fit:cover}
.fv-camp-partant-tete span{display:flex;flex-direction:column;min-width:0}
.fv-camp-partant-tete small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;color:#D9C3CB}
.fv-camp-partant-tete b{font-size:18px;line-height:1.15;font-weight:900}
.fv-camp-partant-cotes{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fv-camp-partant-cotes button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:84px;padding:8px 6px;border:2px solid rgba(255,255,255,.14);border-radius:18px;background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:15px;font-weight:900;cursor:pointer;transition:transform .12s,opacity .2s;touch-action:manipulation}
.fv-camp-partant-cotes button:active{transform:scale(.95)}
.fv-camp-partant-cotes button em{font-style:normal;font-size:34px;line-height:1.1}
.fv-camp-partant-cotes button.mien{border-color:#FF2E9A;background:rgba(255,46,154,.2)}
.fv-camp-partant-cotes button.autre{opacity:.5}
.fv-camp-partant-fait{margin:0;font-size:13.5px;font-weight:800;color:#8FE3B0}
.fv-camp-partant-duel{min-height:50px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:16px;cursor:pointer;box-shadow:0 8px 22px rgba(255,46,154,.45);animation:fv-camp-partant .2s ease-out both}
.fv-camp-partant-note{margin:0;font-size:13px;color:#FFB4A0}
.fv{position:fixed;inset:0;z-index:1;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;background:#0B0409;color:#FBF3EA;
  padding:calc(60px + env(safe-area-inset-top)) 0 calc(112px + env(safe-area-inset-bottom));box-sizing:border-box}
.fv::-webkit-scrollbar{display:none}
/* 👯 (« Mes groupes », 30 novembre 2026) le fil d'un proche : par-dessus tout, son en-tête et le retour */
.fv.fv-proche{z-index:45;padding-top:calc(66px + env(safe-area-inset-top));padding-bottom:calc(24px + env(safe-area-inset-bottom))}
.fv.fv-proche .fv-masque{display:none}
.fv-proche-tete{position:fixed;left:0;right:0;top:0;z-index:7;display:flex;align-items:center;gap:10px;box-sizing:border-box;height:calc(58px + env(safe-area-inset-top));padding:env(safe-area-inset-top) 12px 0;background:#0B0409;border-bottom:1px solid rgba(255,255,255,.08)}
.fv-proche-tete>span{display:flex;flex-direction:column;min-width:0}
.fv-proche-tete b{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fv-proche-tete small{font-size:12px;color:#C9AFC0}
.fv-proche-retour{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FBF3EA;font:inherit;font-size:20px;cursor:pointer}
/* (le haut de l'écran, sous la barre de l'appli, reste sombre : rien n'y passe en glissant ; la barre des thèmes colle
   juste dessous, « Quoi de neuf ? » au-dessus d'elle s'en va en glissant) */
.fv-masque{position:sticky;top:calc(-60px - env(safe-area-inset-top));z-index:6;height:calc(60px + env(safe-area-inset-top));margin-top:calc(-60px - env(safe-area-inset-top));background:#0B0409;pointer-events:none}
.fv-filtres{position:sticky;top:0;z-index:5;display:flex;gap:8px;padding:8px 16px 10px;overflow-x:auto;scrollbar-width:none;background:linear-gradient(#0B0409 85%,rgba(11,4,9,0))}
.fv .qn{padding:6px 0 14px;scroll-snap-align:none}
.fv-filtres::-webkit-scrollbar{display:none}
.fv-filtres button{flex:none;min-height:36px;padding:0 14px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.06);color:#FBF3EA;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;white-space:nowrap}
.fv-filtres button[aria-pressed="true"]{background:#FF2E9A;border-color:#FF2E9A;color:#fff}
.fv-attente{display:flex;flex-direction:column;align-items:center;gap:20px;padding:56px 16px 24px;text-align:center}
.fv-attente-tele{position:relative;width:min(240px,64vw);aspect-ratio:16/10;border:6px solid #3a1530;border-radius:20px;background:#120610;overflow:hidden;box-shadow:0 0 44px rgba(255,46,154,.28)}
.fv-attente-tele::before{content:"";position:absolute;inset:-10px;background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 2px,transparent 2px 5px);animation:fv-neige .45s steps(3) infinite}
.fv-attente-tele::after{content:"";position:absolute;left:50%;bottom:-6px;width:70px;height:6px;margin-left:-35px;border-radius:3px;background:#3a1530}
.fv-attente-tele b{position:absolute;inset:0;display:grid;place-items:center;font-size:52px;animation:fv-popcorn .9s cubic-bezier(.3,1.6,.5,1) infinite alternate}
.fv-attente-rang{display:flex;gap:16px}
.fv-attente-siege{position:relative;display:grid;place-items:center;width:52px;height:40px;border-radius:14px 14px 8px 8px;background:linear-gradient(#6b2f55,#4a1d3c);box-shadow:inset 0 -6px 0 rgba(0,0,0,.25)}
.fv-attente-siege i{font-style:normal;font-size:28px;transform:translateY(-14px);animation:fv-spectateur 1.6s ease-in-out infinite}
.fv-attente p{margin:0;min-height:1.4em;font-size:15px;font-weight:800;color:#FFB3D9;animation:fv-entre .35s ease-out}
@keyframes fv-neige{to{transform:translateY(5px)}}
@keyframes fv-popcorn{from{transform:translateY(8px) rotate(-8deg) scale(.9)}to{transform:translateY(-10px) rotate(8deg) scale(1.08)}}
@keyframes fv-spectateur{0%,60%,100%{transform:translateY(-14px) scale(1)}20%{transform:translateY(-30px) scale(1.25)}}
.fv-message{margin:24px 16px;padding:18px;border-radius:18px;background:rgba(255,255,255,.06);display:flex;flex-direction:column;gap:10px;text-align:center}
.fv-message h2{margin:0;font-size:18px}
.fv-message p{margin:0;color:#E6CFDC;line-height:1.4}
.fv-bouton{min-height:46px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;cursor:pointer}
.fv-second{background:rgba(255,255,255,.1)}
/* (lot FV10, le propriétaire, avec une capture d'Instagram : « que chaque zone vidéo, avec les émoticônes et la zone de
   texte, soit bien identifiable ») chaque carte, un bloc à elle : un fond un peu plus clair, un filet en haut et en bas,
   un vrai espace avant la suivante */
.fv-carte{position:relative;margin:0 0 14px;padding:0 0 16px;background:#150A12;border-top:1px solid rgba(255,255,255,.07);border-bottom:1px solid rgba(255,255,255,.07)}
.fv-carte.fv-autour{padding-top:12px}
.fv-tete{display:flex;align-items:center;gap:8px;padding:0 16px 8px;font-size:12.5px;color:#C9AFC0;min-width:0}
.fv-theme{flex:none;color:#FBF3EA;font-weight:800}
.fv-theme::after{content:"·";margin-left:8px;color:#8a7383;font-weight:400}
.fv-suivie{position:absolute;top:10px;left:10px;z-index:3;max-width:calc(100% - 90px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:5px 10px;border-radius:999px;background:rgba(58,24,48,.88);border:1px solid #FF2E9A;color:#FFF4E6;font-size:12px;font-weight:800;pointer-events:none}
.fv-raison{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-raison.proches{color:#F2C46B;font-weight:800}
.fv-video{position:relative;width:100%;aspect-ratio:16/9;background:#000;overflow:hidden}
.fv-video.recadree{aspect-ratio:4/5}
.fv-video[data-apercu-joue]{cursor:pointer}
.fv-reprendre{position:absolute;inset:0;z-index:4;display:grid;place-items:center;width:100%;border:0;padding:0;background:rgba(11,4,9,.38);cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-reprendre span{display:grid;place-items:center;width:68px;height:68px;padding-left:5px;border-radius:50%;background:rgba(11,4,9,.66);color:#fff;font-size:28px;box-shadow:0 6px 18px rgba(0,0,0,.4);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.fv-reprendre:focus-visible span{outline:3px solid #FF8FCB;outline-offset:3px}
.fv-eclair{position:absolute;left:50%;top:50%;z-index:5;display:grid;place-items:center;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:rgba(11,4,9,.6);color:#fff;font-size:24px;font-weight:900;pointer-events:none;animation:fv-eclair .7s ease-out forwards}
.fv-video.en-pause .fv-eclair{display:none}
@keyframes fv-eclair{0%{opacity:0;transform:scale(.6)}25%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.25)}}
.fv-video.haute{aspect-ratio:9/16;max-height:calc(100dvh - 230px - env(safe-area-inset-top) - env(safe-area-inset-bottom));width:auto;margin:0 auto}
.fv-vignette{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none}
.fv-pops{position:absolute;inset:0;z-index:3;pointer-events:none}
.fv-pop{position:absolute;right:8px;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:rgba(11,4,9,.72);font-size:12px;font-weight:800;animation:fv-pop 2.7s ease-out forwards}
.fv-pop b{font-size:18px}
@keyframes fv-pop{0%{opacity:0;transform:translateX(30px) scale(.8)}12%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
.fv-dits{position:absolute;left:8px;bottom:8px;z-index:3;display:flex;flex-direction:column;gap:5px;max-width:72%;pointer-events:none}
.fv-dit{display:flex;align-items:flex-start;gap:6px;margin:0;padding:4px 10px 4px 4px;border-radius:14px;background:rgba(11,4,9,.74);font-size:12.5px;line-height:1.3;animation:fv-entre .3s ease-out;transition:opacity .6s}
.fv-dit.part{opacity:0}
.fv-dit.proche b{color:#F2C46B}
.fv-dit span{min-width:0;overflow-wrap:anywhere}
@keyframes fv-entre{from{opacity:0;transform:translateY(8px)}}
.fv-moment{position:absolute;inset:0;z-index:4;pointer-events:none}
.fv-reagir-attend{opacity:.4}
.fv-actions.avec-ma-figurine{flex-wrap:wrap;align-items:center;row-gap:2px}
.fv-reac-titre{flex:1 0 100%;display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0;padding:2px 8px 0;font-size:14px;font-weight:900;color:#FBF3EA}
.fv-reac-titre small{font-size:11px;font-weight:700;color:#C9AFC0;white-space:nowrap}
.fv-reac-titre small b{color:#ff2e8f;letter-spacing:1px;font-weight:900}
.fv-reac-rang{flex:1 1 0;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 4px;scroll-snap-type:x proximity}
.fv-reac-rang::-webkit-scrollbar{display:none}
.fv-actions .fv-reac-fig{flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;width:50px;min-width:50px;min-height:0;padding:3px 0;border-radius:14px;background:rgba(255,255,255,.06);font-size:10.5px;font-weight:800;scroll-snap-align:start}
.fv-reac-tete{position:relative;width:40px;height:40px;border-radius:50%;overflow:hidden;background:#3a1a2c}
.fv-reac-tete img{width:100%;height:100%;object-fit:cover;object-position:center 12%}
.fv-reac-tete i{position:absolute;right:-1px;bottom:-1px;font-style:normal;font-size:14px;line-height:1}
.fv-reac-fig small{font-size:10.5px;color:#EBD7E2;white-space:nowrap}
.fv-actions{position:relative}
.fv-reste{position:absolute;right:12px;top:-10px;color:#ff2e8f;font-size:11px;letter-spacing:1px;white-space:nowrap;pointer-events:none}
.fv-grand{position:absolute;left:8px;top:8px;z-index:3;min-height:32px;padding:0 10px;border:0;border-radius:999px;background:rgba(11,4,9,.66);color:#fff;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.fv-rond{width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:50% 15%;background:#3a1530;flex:none}
.fv-initiale{display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#FBF3EA}
.fv-ligne-canape{display:flex;align-items:center;gap:8px;margin:10px 12px 2px;padding:8px 8px 8px 10px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08)}
.fv-ligne-canape .fv-rangee{flex:1;min-width:0;padding:0;min-height:0}
.fv-ligne-canape .fv-rangee-texte{font-size:13px}
.fv-ligne-canape .fv-entrer{min-width:0;min-height:40px;padding:5px 13px;font-size:13.5px;border-radius:99px}
.fv-rangee-seule{display:contents}
.fv-rangee{display:flex;align-items:center;gap:8px;width:100%;margin:0;padding:8px 16px 0;min-height:40px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-direct{display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:999px;background:rgba(255,46,154,.16);color:#FFB3D9;font-weight:800}
.fv-direct::before{content:"";width:7px;height:7px;border-radius:50%;background:#FF2E9A;animation:fv-bat 1.2s infinite}
@keyframes fv-bat{50%{opacity:.35}}
.fv-tetes>span.direct{box-shadow:0 0 0 2px #FF2E9A}
.fv-pop.direct,.fv-dit.direct{box-shadow:0 0 0 1.5px rgba(255,46,154,.75)}
.fv-gradin{margin:8px 0 2px;padding:30px 8px 10px;background:radial-gradient(120% 90% at 50% 0%,rgba(255,46,154,.18),transparent 70%),linear-gradient(180deg,#22091B,#170812);border-block:1px solid rgba(255,255,255,.08);animation:fv-deplie .35s cubic-bezier(.3,.9,.3,1)}
@keyframes fv-deplie{from{opacity:0;transform:translateY(-8px)}}
.fv-rang{display:flex;justify-content:center;gap:2px}
.fv-rang.arriere{transform:scale(.84);transform-origin:50% 100%;margin-bottom:-8px;opacity:.85}
.fv-siege{position:relative;width:64px;min-height:96px;display:flex;flex-direction:column;align-items:center}
.fv-jeu{padding:6px 12px 0}
.fv-jeu .sj-carte{margin:0}
.fv-jouer:disabled{opacity:.35}
.fv-menu-jeux{display:flex;flex-wrap:wrap;gap:6px;padding:4px 12px 2px}
.fv-menu-jeux button{border:0;border-radius:999px;padding:9px 14px;background:rgba(255,255,255,.1);color:#FBF3EA;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.fv-feuille-jeu{color:#FBF3EA}
.fv-feuille-jeu .so-bouton{border:0;border-radius:999px;padding:10px 16px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.fv-feuille-jeu .so-bouton.doux{background:rgba(255,255,255,.1);color:#FBF3EA}
.fv-feuille-jeu .so-bouton:disabled{opacity:.45;cursor:default}
.fv-feuille-jeu .so-refus{margin:0;color:#FFB3C1;font-size:13px;font-weight:700}
.fv-fiche-gestes button.defi{background:#FF9F43;color:#2b1600}
.fv-fauteuil{position:absolute;left:5px;right:5px;top:34px;height:30px;border-radius:12px 12px 7px 7px;background:linear-gradient(#6b2f55,#4a1d3c);box-shadow:inset 0 -6px 0 rgba(0,0,0,.25)}
/* 🛋️ (lot L1) une place libre : un vrai fauteuil vide, plus une case en pointillés */
.fv-siege.vide .fv-fauteuil{opacity:.42}
.fv-assise{position:relative;height:62px;width:auto;max-width:60px;object-fit:contain;-webkit-user-drag:none}
span.fv-assise{width:40px;height:40px;margin:14px 0 8px;border-radius:50%;background:#3a1530}
.fv-siege.la .fv-assise{filter:drop-shadow(0 0 6px rgba(255,46,154,.85))}
/* 🎭 (30 novembre 2026, le soir) un Mini-moi vivant de la salle : la même place, sa tête qui change */
div.fv-assise.fv-vivante{display:block;width:auto;max-width:none}
div.fv-assise.fv-vivante .fvv{display:block}
.fv-siege small{position:relative;font-size:10.5px;font-weight:800;line-height:1.2;max-width:62px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-siege.proche small{color:#F2C46B}
.fv-quand{font-size:9px;color:#C9AFC0;line-height:1.2;white-space:nowrap}
.fv-siege.la .fv-quand{color:#FFB3D9;font-weight:800}
.fv-bulle{position:absolute;top:-12px;right:4px;z-index:2;font-size:17px}
.fv-parole{position:absolute;bottom:calc(100% - 4px);left:50%;z-index:3;transform:translateX(-50%);max-width:150px;padding:4px 9px;border-radius:12px 12px 12px 3px;background:#FBF3EA;color:#22091B;font-size:10.5px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:fv-entre .3s ease-out}
.fv-silence{margin:8px 0 0;text-align:center;font-size:11.5px;color:#C9AFC0}
.fv-replier{display:block;margin:8px auto 0;min-height:34px;padding:0 14px;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#FBF3EA;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.fv-tetes{display:flex;flex:none}
.fv-tetes>span{position:relative;margin-left:-8px;border-radius:50%;border:2px solid #0B0409}
.fv-tetes>span:first-child{margin-left:0}
.fv-tetes>span.proche{border-color:#F2C46B}
.fv-tetes>span.toi{border-color:#FF2E9A}
.fv-tetes i{position:absolute;right:-4px;bottom:-4px;font-style:normal;font-size:12px}
.fv-rangee-texte{min-width:0;font-size:12.5px;color:#E6CFDC;line-height:1.3}
.fv-actions{display:flex;align-items:center;gap:2px;padding:6px 10px 0}
.fv-actions button,.fv-com{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border:0;border-radius:999px;background:none;color:#FBF3EA;font:inherit;font-size:22px;cursor:pointer;text-decoration:none;-webkit-tap-highlight-color:transparent}
.fv-actions button:active{transform:scale(1.25)}
.fv-actions{gap:0;padding-left:4px;padding-right:4px}
.fv-actions button[data-reagir]{flex:1 1 0;min-width:36px}
.fv-com{margin-left:auto;gap:4px;padding:0 10px;font-size:15px;font-weight:800;background:rgba(255,255,255,.07)}
.fv-dire{display:flex;gap:8px;padding:6px 16px 0}
.fv-dire input{flex:1;min-width:0;min-height:42px;padding:0 14px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.06);color:#FBF3EA;font:inherit;font-size:16px}
.fv-dire input::placeholder{color:#a88f9f}
.fv-dire button{flex:none;width:42px;height:42px;border:0;border-radius:50%;background:#FF2E9A;color:#fff;font:inherit;font-size:16px;cursor:pointer}
.fv-dire button:disabled{opacity:.45;cursor:default}
.fv-accord{display:flex;flex-direction:column;gap:8px;margin:8px 16px 0;padding:10px 12px;border-radius:14px;background:rgba(79,143,240,.16);font-size:13.5px;line-height:1.4}
.fv-accord-boutons{display:flex;justify-content:flex-end;gap:8px}
.fv-accord-boutons button{border:0;border-radius:999px;padding:8px 14px;background:rgba(255,255,255,.12);color:#FBF3EA;font:inherit;font-weight:800;cursor:pointer}
.fv-accord-boutons .oui{background:#4f8ff0;color:#fff}
.fv-note{margin:8px 16px 0;font-size:13px;color:#F2C46B;line-height:1.35}
.fv-infos{display:flex;align-items:center;gap:12px;padding:12px 16px 0;min-width:0}
.fv-infos-texte{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.fv-infos b{font-size:15px;line-height:1.3;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fv-infos small{font-size:12.5px;color:#C9AFC0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 🛋️ (lot FV10) « Entrer » : un vrai bouton, à côté du titre ; combien sont dedans, quand il y a du monde */
.fv-entrer{flex:none;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:92px;min-height:44px;padding:5px 14px;border:0;border-radius:14px;background:linear-gradient(135deg,#FF2E9A,#B8247F);color:#fff;font:inherit;font-size:14px;font-weight:900;line-height:1.15;white-space:nowrap;cursor:pointer;box-shadow:0 8px 18px -10px rgba(255,46,154,.9);-webkit-tap-highlight-color:transparent}
.fv-entrer:active{transform:scale(.96)}
.fv-entrer.dedans{background:rgba(255,46,154,.16);color:#FFB3D9;box-shadow:inset 0 0 0 1.5px #FF2E9A}
.fv-entrer.ouverte{background:rgba(255,255,255,.1);color:#FBF3EA;box-shadow:none}
.fv-entrer small.fv-direct{gap:4px;padding:0;background:none;color:inherit;font-size:10.5px;font-weight:800}
.fv-entrer small.fv-direct::before{width:6px;height:6px;background:#fff}
.fv-entrer.dedans small.fv-direct::before{background:#FF2E9A}
/* 📤 (lot FV5) « Envoyer ta réaction » : la pastille sur la vidéo, après mon grand moment ; la feuille */
.fv-envoi{position:absolute;left:50%;bottom:12px;z-index:5;display:flex;align-items:center;gap:7px;min-height:38px;padding:4px 14px 4px 4px;transform:translateX(-50%);overflow:hidden;border:1px solid #ff6fbd;border-radius:999px;background:rgba(43,20,36,.94);color:#FFF4E6;font:inherit;font-size:13.5px;font-weight:800;white-space:nowrap;cursor:pointer;box-shadow:0 8px 20px -8px #000;animation:fv-envoi-monte .35s ease-out both}
.fv-envoi i{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#FF2E9A;color:#fff}
.fv-envoi small{font-size:12px;font-weight:600;color:#d9c3cf}
/* (⚡ phase 1, P2 : la frise des moments, posée au bas de la vidéo ; elle ne prend aucun toucher) */
.fv-frise{position:absolute;left:10px;right:10px;bottom:8px;height:3px;border-radius:2px;background:rgba(255,255,255,.28);pointer-events:none;z-index:3}
.fv-frise-lu{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:#FF2E9A;transition:width .5s linear}
.fv-frise-repere{position:absolute;bottom:4px;transform:translateX(-50%);font-size:13px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}
.fv-frise-repere.divise{font-size:16px}
.fv-frise-bandeau{position:absolute;left:10px;right:10px;top:10px;margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:14px;background:rgba(10,10,20,.72);color:#fff;font-size:13px;font-weight:700;pointer-events:none;z-index:3;animation:fv-frise-entre .35s ease-out}
.fv-frise-cote{display:inline-flex;align-items:center;gap:2px}
/* 🛋️ (3 décembre 2026) les habitués du salon : leur badge ambre, celui qui me répond se penche vers moi, 1,5 s */
.fv-siege.habitue .fv-assise{transition:transform .5s cubic-bezier(.3,1.4,.5,1),rotate .4s ease,translate .4s ease}
.fv-siege.habitue.parle.penche-d .fv-assise{transform:rotate(7deg) translateX(3px)}
.fv-siege.habitue.parle.penche-g .fv-assise{transform:rotate(-7deg) translateX(-3px)}
.fv-habitue-h{position:absolute;right:2px;top:0;z-index:3;width:17px;height:17px;border-radius:50%;display:grid;place-items:center;background:#F5B53D;color:#1b1020;font-size:10.5px;font-weight:900;line-height:1}
.fv-habitue-badge{color:#F5B53D;font-weight:800}
.fv-habitue-role{color:#FBF3EA;opacity:.8}
.fv-siege.habitue .fv-assise{filter:drop-shadow(0 0 5px rgba(245,181,61,.55))}
.fv-frise-repere.touchable{pointer-events:auto;border:0;background:transparent;padding:6px;margin-bottom:-6px;cursor:pointer;color:inherit}
/* ⚖️ (lot R2) l'écran des camps : ecran-camps.tsx */
/* 🪧 (phase 1, P3) la pancarte plantée à la seconde : son Mini-moi la lève, en bas à gauche de la vidéo */
.fv-pancarte{position:absolute;left:12px;bottom:22px;z-index:6;display:flex;flex-direction:column;align-items:flex-start;gap:4px;max-width:70%;animation:fv-pancarte-leve .45s cubic-bezier(.2,1.4,.4,1)}
.fv-pancarte-panneau{margin:0;padding:8px 12px;border-radius:6px;background:#FFF6DC;color:#1B1020;font-size:18px;font-weight:900;line-height:1.15;letter-spacing:-.01em;box-shadow:0 3px 0 #C9A96B,0 6px 14px rgba(0,0,0,.45);transform:rotate(-2deg);word-break:break-word}
.fv-pancarte.proche .fv-pancarte-panneau{box-shadow:0 3px 0 #FF2E9A,0 6px 14px rgba(0,0,0,.45)}
.fv-pancarte-qui{display:flex;align-items:center;gap:6px;padding:3px 8px 3px 3px;border-radius:999px;background:rgba(10,10,20,.7);color:#fff;font-size:12px}
.fv-pancarte-qui .fv-rond{width:26px;height:26px}
.fv-pancarte-qui button{border:0;background:transparent;color:rgba(255,255,255,.7);font:inherit;font-size:11px;text-decoration:underline;padding:2px 4px;cursor:pointer}
@keyframes fv-pancarte-leve{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.fv-planter{position:relative;display:inline-flex;align-items:center;justify-content:center;padding:0;background:transparent;border:0}
.fv-planter .fv-rond{width:30px;height:30px}
.fv-planter i{position:absolute;right:-4px;bottom:-4px;font-size:13px;font-style:normal}
.fv-planter.clignote .fv-rond{animation:fv-planter-clignote 1.6s ease-in-out infinite}
@keyframes fv-planter-clignote{0%,100%{box-shadow:0 0 0 0 rgba(255,246,220,0)}50%{box-shadow:0 0 0 4px rgba(255,246,220,.55)}}
.fv-planter-feuille{display:flex;flex-direction:column;gap:8px;margin:8px 16px 0;padding:10px 12px;border-radius:14px;background:rgba(255,246,220,.12);font-size:13px}
.fv-planter-feuille input{font:inherit;font-size:16px;font-weight:800;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#FFF6DC;color:#1B1020}
.fv-frise-cote .fv-rond{width:22px;height:22px}
@keyframes fv-frise-entre{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.fv-envoi-temps{position:absolute;left:0;bottom:0;height:2px;width:100%;background:#FF2E9A;transform-origin:0 50%;animation:fv-envoi-temps var(--duree) linear forwards}
@keyframes fv-envoi-monte{from{opacity:0;transform:translate(-50%,10px)}}
.fv-video:has(.fv-envoi) .fv-dits{bottom:58px;transition:bottom .25s}
@keyframes fv-envoi-temps{to{transform:scaleX(0)}}
.fv-voile{position:fixed;inset:0;z-index:80;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6)}
.fv-feuille{position:relative;box-sizing:border-box;width:100%;max-width:520px;max-height:88dvh;overflow:auto;padding:22px 18px calc(22px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:#21101a;color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif}
.fv-feuille-fermer{position:absolute;right:10px;top:10px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-size:16px;cursor:pointer}
@media (min-width:760px){.fv-voile{align-items:center}.fv-feuille{border-radius:22px}}
.fv-voile-discussion{align-items:flex-end}
.fv-discussion{display:flex;flex-direction:column;height:78dvh;max-height:78dvh;padding:0;overflow:hidden}
.fv-discussion::before{content:"";flex:none;display:block;width:40px;height:5px;margin:8px auto 0;border-radius:3px;background:rgba(255,255,255,.25)}
.fv-discussion-tete{position:relative;flex:none;display:flex;align-items:center;justify-content:center;min-height:46px;padding:0 52px;border-bottom:1px solid rgba(255,255,255,.08)}
.fv-discussion-tete b{font-size:16px}
.fv-discussion-fermer{position:absolute;left:8px;top:50%;width:40px;height:40px;margin-top:-20px;border:0;border-radius:50%;background:none;color:#FFF4E6;font:inherit;font-size:18px;cursor:pointer}
.fv-discussion-fermer:hover{background:rgba(255,255,255,.08)}
.fv-discussion-corps{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 14px 0}
@media (min-width:760px){.fv-voile-discussion{align-items:center}.fv-discussion{width:min(640px,calc(100% - 48px));max-width:640px;height:min(820px,86dvh);max-height:86dvh;border-radius:18px}.fv-discussion::before{display:none}.fv-discussion-tete{min-height:54px}}
.fv-siege.touchable{cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-siege.touchable:focus-visible{outline:2px solid #FF8FCB;outline-offset:2px;border-radius:12px}
.fv-fiche-tete{display:flex;align-items:flex-end;gap:14px;margin:0 36px 12px 0}
.fv-fiche-tete img,.fv-fiche-tete .fv-initiale{flex:none;height:150px;width:auto;max-width:42%;object-fit:contain;filter:drop-shadow(0 10px 14px rgba(0,0,0,.45))}
.fv-fiche-tete h2{margin:0;font-size:22px;line-height:1.15}
.fv-fiche-tete small{display:block;margin-top:2px;font-size:12.5px;color:#d9c3cf}
.fv-fiche-bonjour{margin-top:8px;min-height:36px;padding:0 12px;border:1px solid rgba(255,143,203,.4);border-radius:999px;background:rgba(255,46,154,.12);color:#FFF4E6;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.fv-fiche-passions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 12px;font-size:13px}
.fv-fiche-passions b{margin-right:2px}
.fv-fiche-passions span{padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.08)}
.fv-fiche-gestes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
.fv-fiche-gestes button,.fv-fiche-liens a,.fv-fiche-liens button,.fv-fiche-signaler button{display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 12px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:14px;font-weight:800;text-decoration:none;cursor:pointer}
.fv-fiche-liens{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.fv-fiche-liens button,.fv-fiche-liens a:not(.clair){background:#FF2E9A;color:#fff}
.fv-fiche-liens .ferme{display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 10px;border-radius:14px;border:1px dashed rgba(255,255,255,.2);font-size:12.5px;color:#d9c3cf;text-align:center}
.fv-fiche-note{margin:0 0 10px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.06);font-size:13px;color:#ead6e2}
.fv-fiche-gestes.eteints button{opacity:.42;cursor:default}
.fv-fiche-attente span{min-height:44px;border-radius:14px;background:rgba(255,255,255,.08);animation:fv-attente-fiche 1s ease-in-out infinite alternate}
@keyframes fv-attente-fiche{from{opacity:.45}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.fv-fiche-attente span{animation:none}}
.fv-fiche-mots{display:grid;gap:6px;margin-bottom:10px;font-size:13.5px}
.fv-fiche-mots p{margin:0;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.06)}
.fv-fiche-mots small{color:#d9c3cf}
.fv-fiche-vocaux{display:flex;gap:8px;overflow-x:auto}
.fv-fiche-vocaux button{flex:none;position:relative;width:110px;padding:0;border:0;border-radius:10px;overflow:hidden;background:#000;color:#fff;font:inherit;cursor:pointer}
.fv-fiche-vocaux img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;opacity:.8}
.fv-fiche-vocaux span{position:absolute;left:6px;bottom:4px;font-size:12px;font-weight:800}
.fv-fiche-signaler{display:grid;gap:8px}
.fv-fiche-signaler small{color:#d9c3cf}
.fv-fiche-discret{display:flex;justify-content:center;gap:18px;margin-top:4px}
.fv-fiche-discret button{min-height:40px;border:0;background:none;color:#d9c3cf;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer}

/* 🧭 (lot FV4) les séances de ses proches, un rendez-vous de Mes groupes */
.fv-neige{position:absolute;inset:0;background:repeating-linear-gradient(0deg,#1c0d18 0 2px,#2a1424 2px 4px)}
.fv-rdv-e{position:absolute;inset:0;display:grid;place-items:center;font-size:72px;background:radial-gradient(circle,#3a1530,#170812)}
.fv-devant{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;justify-content:center;gap:4px;padding:28px 8px 4px;background:linear-gradient(rgba(11,4,9,0),rgba(11,4,9,.78));pointer-events:none}
.fv-devant-fig{display:flex;flex-direction:column;align-items:center;min-width:0;animation:fv-entre .4s ease-out backwards}
.fv-devant-fig img{height:74px;width:auto;max-width:72px;object-fit:contain;-webkit-user-drag:none;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}
.fv-devant-fig small{max-width:72px;font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.fv-autour-bas{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px 16px 0;min-width:0}
.fv-autour-bas>b{font-size:16px;line-height:1.3;overflow-wrap:anywhere}
.fv-autour-bas>p{margin:0;font-size:13.5px;line-height:1.4;color:#E6CFDC}
.fv-autour-bas .fv-note{margin:0}
.fv-autour-bas .fv-bouton{display:inline-flex;align-items:center;justify-content:center;padding:0 18px;font-size:15px;text-decoration:none;box-sizing:border-box}
.fv-autour-bas .fv-bouton:disabled{opacity:.6;cursor:default}
.fv-boutons{display:flex;flex-wrap:wrap;gap:8px}
.fv-places{display:flex;flex-wrap:wrap;gap:4px}
.fv-place{display:inline-flex;border-radius:50%;border:2px solid #F2C46B}
.fv-place.libre{width:28px;height:28px;align-items:center;justify-content:center;border:2px dashed rgba(255,255,255,.3);color:#C9AFC0;font-size:13px}
.fv-rdv-mot{font-size:13.5px;font-style:italic;color:#FBF3EA;quotes:"« " " »"}
/* 🛋️ (lot FV6) LA SALLE EN PLEIN ÉCRAN : le fil se replie sur la carte (le même lecteur continue de jouer), la vidéo en
   haut, la salle qui prend la place qui reste, les réactions et « Dis un mot » en bas, sans défiler */
.fv.fv-plein{z-index:45;overflow:hidden;padding:env(safe-area-inset-top) 0 0;overscroll-behavior:none}
.fv.fv-plein>:not(.pleine):not([data-apercu-hote]){display:none!important}
.fv-carte.pleine{display:flex;flex-direction:column;box-sizing:border-box;height:calc(100dvh - env(safe-area-inset-top));margin:0;padding:4px 0 calc(8px + env(safe-area-inset-bottom));border:0;background:none;animation:fv-plein .25s ease-out}
.fv.fv-plein{transition:transform .2s ease-out}
.fv-carte.pleine::before{content:"";flex:none;display:block;width:44px;height:5px;margin:4px auto 8px;border-radius:3px;background:rgba(255,255,255,.28)}
@keyframes fv-plein{from{opacity:.4}}
.fv-carte.pleine .fv-tete,.fv-carte.pleine .fv-video,.fv-carte.pleine .fv-infos,.fv-carte.pleine .fv-rangee,.fv-carte.pleine .fv-actions,.fv-carte.pleine .fv-dire{flex:none}
/* (🛋️ lot FV8, le propriétaire : « quand je clique sur Entrer, il n'y a que les Mini-moi, on ne voit plus du tout la vidéo » —
   une vidéo en hauteur, centrée dans la colonne, n'avait plus de largeur : elle s'écrasait à rien. Sa hauteur est donnée, sa
   largeur en découle) */
.fv-carte.pleine .fv-video.haute{align-self:center;width:auto;height:min(46dvh,calc(100dvh - 420px));max-height:none}
.fv-carte.pleine .fv-video.recadree{aspect-ratio:16/9}
.fv-carte.pleine .fv-grand{display:none}
/* (en plein écran : le titre sur une ligne, sans la chaîne ; « Replier ▴ » à côté) */
.fv-carte.pleine .fv-infos{padding:8px 12px 0}
.fv-carte.pleine .fv-infos small{display:none}
.fv-carte.pleine .fv-infos b{-webkit-line-clamp:1;font-size:14px}
.fv-carte.pleine .fv-entrer{min-height:36px;padding:3px 12px}
/* (lot FV10 : en plein écran sur un téléphone, la rangée redit ce que montre la salle juste dessous — elle laisse sa place) */
.fv-carte.pleine .fv-rangee{display:none}
.fv-carte.pleine .fv-gradin{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;margin:4px 0;padding:18px 8px 8px;overflow:hidden;animation:none}
.fv-carte.pleine .fv-rang{gap:6px}
.fv-carte.pleine .fv-siege{width:84px;min-height:132px}
.fv-carte.pleine .fv-rang.cinq .fv-siege{width:min(84px,calc((100vw - 48px) / 5))}
.fv-carte.pleine .fv-fauteuil{left:6px;right:6px;top:56px;height:42px;border-radius:16px 16px 9px 9px}
.fv-carte.pleine .fv-assise{height:96px;max-width:84px}
.fv-carte.pleine span.fv-assise{width:56px;height:56px;margin:22px 0 14px;font-size:18px}
.fv-carte.pleine .fv-siege small{font-size:12px;max-width:82px}
.fv-carte.pleine .fv-quand{font-size:10.5px}
.fv-carte.pleine .fv-bulle{font-size:22px;top:-14px}
.fv-carte.pleine .fv-rang.arriere{transform:scale(.8);margin-bottom:-14px}
/* 🛋️ (lot L1) la salle vivante : les places, les annonces, la salle tournée vers celui qui réagit, le fil de lumière, les mots, « ça divise » */
.fv-siege .fv-assise{transition:rotate .4s ease,translate .4s ease}
.fv-siege.tourne-d .fv-assise{rotate:7deg;translate:3px 0}
.fv-siege.tourne-g .fv-assise{rotate:-7deg;translate:-3px 0}
.fv-siege.non .fv-assise{animation:fv-non .45s ease-in-out 3}
@keyframes fv-non{25%{rotate:-6deg}75%{rotate:6deg}}
.fv-siege.arrive .fv-assise{animation:fv-arrive .6s cubic-bezier(.3,1.6,.5,1)}
@keyframes fv-arrive{from{opacity:0;translate:0 -24px;scale:.7}}
.fv-inviter{position:absolute;left:50%;top:6px;z-index:2;transform:translateX(-50%);min-height:30px;padding:0 10px;border:1.5px dashed rgba(255,196,140,.55);border-radius:999px;background:rgba(23,8,18,.72);color:#FBF3EA;font:inherit;font-size:11px;font-weight:800;white-space:nowrap;cursor:pointer}
.fv-inviter:focus-visible{outline:2px solid #FF8FCB;outline-offset:2px}
.fv-places{position:absolute;right:8px;top:6px;z-index:3;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1);color:#FBF3EA;font-size:11px;font-weight:800;white-space:nowrap}
.fv-annonce{position:absolute;left:50%;top:30px;z-index:7;transform:translateX(-50%);max-width:calc(100% - 24px);padding:5px 12px;border-radius:999px;background:rgba(31,23,20,.94);border:1.5px solid #FFC23D;color:#FBF3EA;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:fv-annonce .35s cubic-bezier(.3,1.5,.5,1)}
@keyframes fv-annonce{from{opacity:0;transform:translate(-50%,-8px)}}
.fv-gradin .fv-moment[data-scene-autre]{bottom:auto}
.fv-lien{position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;overflow:visible}
.fv-lien path{fill:none;stroke:#FFC23D;stroke-width:3.5;stroke-linecap:round;stroke-dasharray:900;stroke-dashoffset:900;animation:fv-trace .7s ease-out forwards}
@keyframes fv-trace{to{stroke-dashoffset:0}}
.fv-carte.pleine .fv-video .fv-dits{display:none}
.fv-carte.pleine .fv-gradin{padding-bottom:62px}
.fv-mots-salle{position:absolute;left:8px;right:8px;bottom:6px;z-index:4;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}
.fv-mots-salle p{display:flex;align-items:center;gap:6px;max-width:100%;margin:0;padding:3px 10px 3px 3px;border-radius:14px;background:rgba(31,23,20,.9);border:1px solid rgba(255,196,140,.16);font-size:11.5px;line-height:1.25;animation:fv-monte .3s ease-out}
.fv-mots-salle p span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-mots-salle b{color:#FFC23D}
.fv-mots-salle p.proche b{color:#F2C46B}
.fv-mots-salle .fv-rond{width:20px;height:20px;flex:none}
@keyframes fv-monte{from{opacity:0;transform:translateY(6px)}}
.fv-coupe-carte{position:absolute;left:8px;right:8px;bottom:6px;z-index:6;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:16px;background:linear-gradient(90deg,rgba(255,194,61,.2),rgba(255,46,154,.18)),#1d0b17;border:1.5px solid rgba(255,194,61,.6);animation:fv-monte .35s ease-out}
.fv-coupe-carte .fv-rond{width:32px;height:32px;flex:none}
.fv-coupe-carte-texte{display:flex;flex:1;flex-direction:column;min-width:0}
.fv-coupe-carte-texte b{font-size:12.5px;line-height:1.2}
.fv-coupe-carte-texte small{font-size:11px;line-height:1.2;color:#C9AFC0}
.fv-coupe-duel{flex:none;min-height:34px;padding:0 12px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer}
.fv-coupe-fermer{flex:none;width:28px;height:28px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FBF3EA;font:inherit;font-size:12px;cursor:pointer}
.fv-coupe-duel:focus-visible,.fv-coupe-fermer:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.fv-coupe{position:absolute;left:50%;bottom:44px;z-index:5;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:calc(100% - 16px);padding:5px 10px;border-radius:16px;background:rgba(18,12,9,.86);border:1.5px solid #FFC23D;color:#FBF3EA;font-size:12px;font-weight:800;white-space:nowrap;animation:fv-coupe .4s cubic-bezier(.3,1.5,.5,1)}
@keyframes fv-coupe{from{opacity:0;transform:translate(-50%,12px)}}
.fv-coupe-cote{display:flex;flex:none;align-items:center;gap:2px}
.fv-coupe-cote .fv-rond{width:20px;height:20px;margin-left:-5px;border:1.5px solid #120c09}
.fv-coupe-cote .fv-rond:first-child{margin-left:0}
.fv-coupe-texte{overflow:hidden;text-overflow:ellipsis}
.fv-tetes>span.saute{animation:fv-saute .5s cubic-bezier(.3,1.8,.5,1)}
.fv-tetes>span.saute i{animation:fv-badge .4s cubic-bezier(.3,1.8,.5,1)}
@keyframes fv-saute{40%{transform:translateY(-6px) scale(1.15)}}
@keyframes fv-badge{from{transform:scale(0)}}
@media (prefers-reduced-motion:reduce){.fv-tetes>span.saute,.fv-tetes>span.saute i,.fv-siege .fv-assise,.fv-annonce,.fv-coupe,.fv-coupe-carte,.fv-mots-salle p{animation:none!important;transition:none!important}.fv-lien path{animation:none;stroke-dashoffset:0}}
/* 🌬️ (la partie 1 du 1er décembre) la salle respire, chacun à son rythme ; une réaction dans son fauteuil : son geste, 1,5 s */
.fv-gradin .fv-assise{transform-origin:50% 100%;animation:fv-respire var(--rd,4.2s) ease-in-out var(--rdl,0s) infinite}
@keyframes fv-respire{0%,100%{scale:1 1}50%{scale:1.012 1.026}}
.fv-siege.geste-rire .fv-assise{animation:fv-g-saute .5s ease-in-out 3}
.fv-siege.geste-coeur .fv-assise{animation:fv-g-balance .75s ease-in-out 2}
.fv-siege.geste-surprise .fv-assise{animation:fv-g-recule 1.5s ease-out}
.fv-siege.geste-fache .fv-assise{animation:fv-g-tremble .09s linear 16 alternate}
.fv-siege.geste-triste .fv-assise{animation:fv-g-baisse 1.5s ease-in-out}
.fv-siege.geste-bravo .fv-assise,.fv-siege.geste-pancarte .fv-assise{animation:fv-g-hoche .5s ease-in-out 3}
.fv-siege.geste-reflexion .fv-assise{animation:fv-g-penche 1.5s ease-in-out}
@keyframes fv-g-saute{50%{translate:0 -6px}}
@keyframes fv-g-balance{25%{rotate:-5deg}75%{rotate:5deg}}
@keyframes fv-g-recule{25%,75%{translate:0 6px;scale:.95}}
@keyframes fv-g-tremble{from{translate:-2px 0}to{translate:2px 0}}
@keyframes fv-g-baisse{25%,75%{rotate:-4deg;translate:0 4px}}
@keyframes fv-g-hoche{50%{rotate:5deg}}
@keyframes fv-g-penche{25%,75%{rotate:-8deg}}
.fv-badge{position:absolute;top:-12px;left:50%;z-index:3;transform:translateX(-50%);padding:2px 8px;border-radius:999px;background:rgba(18,12,9,.9);border:1.5px solid var(--c,#FFC23D);color:#FBF3EA;font-size:11px;font-weight:800;line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums;pointer-events:none;animation:fv-badge-siege .25s cubic-bezier(.3,1.6,.5,1)}
.fv-badge[data-geste=coeur]{--c:#FF2E9A}
.fv-badge[data-geste=surprise]{--c:#7AA2FF}
.fv-badge[data-geste=fache]{--c:#FF3B2F}
.fv-badge[data-geste=triste]{--c:#5AC8FA}
.fv-badge[data-geste=bravo]{--c:#38D39F}
.fv-badge[data-geste=reflexion]{--c:#B48CFF}
@keyframes fv-badge-siege{from{opacity:0;transform:translate(-50%,6px) scale(.6)}}
/* 🗂️ (la partie 1 du 1er décembre) la cartouche du moment : sa seconde et « ⏪ » ; « ⏪ 0:26 » sur la vidéo */
.fv-mots-salle p{align-self:stretch}
.fv-mots-salle p span{flex:1;min-width:0}
.fv-mot-rejouer{position:relative;flex:none;min-height:24px;padding:0 9px;border:1px solid rgba(255,196,140,.3);border-radius:999px;background:rgba(255,255,255,.08);color:#FBF3EA;font:inherit;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:auto;cursor:pointer}
.fv-mot-rejouer::after{content:"";position:absolute;inset:-8px -4px}
.fv-mot-rejouer:focus-visible,.fv-coupe-revoir:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.fv-retour{position:absolute;left:50%;top:50%;z-index:5;transform:translate(-50%,-50%);padding:7px 14px;border-radius:999px;background:rgba(11,4,9,.7);color:#fff;font-size:15px;font-weight:900;font-variant-numeric:tabular-nums;pointer-events:none;animation:fv-retour .9s ease-out forwards}
@keyframes fv-retour{0%{opacity:0;transform:translate(-50%,-50%) scale(.7)}20%,70%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.05)}}
/* 🔥 (la partie 1 du 1er décembre) la carte de la fin : « ⏪ Revoir 0:40 » et « ⚔️ Lancer un duel » sous le texte */
.fv-coupe-carte{flex-wrap:wrap}
.fv-coupe-boutons{display:flex;gap:8px;width:100%}
.fv-coupe-boutons:empty{display:none}
.fv-coupe-boutons>button{flex:1}
.fv-coupe-revoir{min-height:34px;padding:0 12px;border:1px solid rgba(255,196,140,.3);border-radius:999px;background:rgba(255,255,255,.08);color:#FBF3EA;font:inherit;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer}
.fv-carte.pleine .fv-gradin:has(.fv-coupe-carte){padding-bottom:104px}
@media (prefers-reduced-motion:reduce){.fv-badge,.fv-retour{animation:none}}
/* 🎚️ (la partie 1 du 1er décembre) la courbe des émotions, sous la vidéo, la salle ouverte : ce qui est lu, plus clair */
.fv-courbe{position:relative;flex:none;height:34px;margin:6px 12px 0}
.fv-courbe-reste,.fv-courbe-lu{position:absolute;left:0;top:0;height:34px;pointer-events:none}
.fv-courbe-reste{opacity:.38}
.fv-courbe-lu{overflow:hidden;transition:width .25s linear}
.fv-courbe svg{display:block;overflow:visible}
.fv-courbe svg path{mix-blend-mode:screen}
.fv-courbe-ligne{stroke:rgba(255,255,255,.35);stroke-width:2;stroke-linecap:round}
.fv-courbe-lu .fv-courbe-ligne{stroke:#fff}
.fv-bosse-neuve{transform-box:fill-box;transform-origin:50% 100%;animation:fv-bosse .7s cubic-bezier(.3,1.5,.5,1)}
@keyframes fv-bosse{from{transform:scaleY(0)}}
.fv-courbe-zone{position:absolute;inset:-6px 0;width:100%;border:0;border-radius:8px;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-courbe-zone:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.fv-courbe-repere{position:absolute;top:-4px;transform:translateX(-50%);font-size:11px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6));pointer-events:none}
.fv-courbe-repere.touchable{pointer-events:auto;border:0;background:transparent;padding:6px;margin-top:-6px;color:inherit;cursor:pointer}
.fv-courbe-tete{position:absolute;bottom:-3px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.9);transition:left .25s linear;pointer-events:none}
@media (prefers-reduced-motion:reduce){.fv-bosse-neuve{animation:none}.fv-courbe-lu,.fv-courbe-tete{transition:none}}
/* 🌅 (la partie 1 du 1er décembre) l'ambiance autour des fauteuils, derrière eux : une lumière par réaction, la seule qui
   se voit est aussi la seule qui s'anime (rien de flou ni de mêlé qui bouge : les téléphones restent fluides) */
.fv-gradin{position:relative;isolation:isolate}
.fv-rang{position:relative;z-index:1}
.fv-ambiances{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.fv-amb{position:absolute;inset:0;opacity:0;transition:opacity 1.2s ease}
.fv-amb i,.fv-amb-fenetre::before{animation-play-state:paused}
.fv-gradin.amb-rire .fv-amb-rire,.fv-gradin.amb-coeur .fv-amb-coeur,.fv-gradin.amb-triste .fv-amb-triste,.fv-gradin.amb-surprise .fv-amb-surprise,.fv-gradin.amb-fache .fv-amb-fache,.fv-gradin.amb-bravo .fv-amb-bravo,.fv-gradin.amb-reflexion .fv-amb-reflexion{opacity:1}
.fv-gradin.amb-rire .fv-amb-rire i,.fv-gradin.amb-coeur .fv-amb-coeur i,.fv-gradin.amb-triste .fv-amb-fenetre::before,.fv-gradin.amb-fache .fv-amb-fache i,.fv-gradin.amb-bravo .fv-amb-bravo i{animation-play-state:running}
.fv-amb-rire{background:radial-gradient(70% 55% at 50% 0%,rgba(255,194,61,.42),transparent 72%),radial-gradient(80% 45% at 50% 100%,rgba(255,150,40,.32),transparent 75%)}
.fv-amb-rire i{position:absolute;bottom:-10px;width:9px;height:9px;border-radius:50%;background:radial-gradient(circle,#FFE6A8 0 28%,rgba(255,194,61,.55) 46%,transparent 70%);animation:fv-amb-monte 6s linear infinite}
.fv-amb-coeur{background:radial-gradient(70% 60% at 50% 30%,rgba(255,46,154,.36),transparent 72%),radial-gradient(80% 40% at 50% 100%,rgba(255,90,140,.26),transparent 75%)}
.fv-amb-coeur i{position:absolute;bottom:-14px;font-style:normal;font-size:12px;line-height:1;color:#FF7AB8;opacity:.6;animation:fv-amb-monte 7s linear infinite}
@keyframes fv-amb-monte{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translateY(-340px);opacity:0}}
.fv-amb-triste{background:linear-gradient(180deg,rgba(40,70,140,.5),rgba(20,30,70,.4))}
.fv-amb-fenetre{position:absolute;left:50%;top:12px;width:112px;height:58px;margin-left:-56px;border-radius:8px;border:4px solid #3b2a4a;background:linear-gradient(180deg,#1a2a4a,#2a3d66);overflow:hidden}
.fv-amb-fenetre::before{content:"";position:absolute;left:0;right:0;top:-60px;height:130px;background:repeating-linear-gradient(105deg,transparent 0 9px,rgba(170,200,255,.55) 9px 10px,transparent 10px 19px);animation:fv-amb-pluie .6s linear infinite}
.fv-amb-fenetre::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:#3b2a4a;box-shadow:0 25px 0 0 #3b2a4a}
@keyframes fv-amb-pluie{to{transform:translateY(40px)}}
.fv-amb-surprise{background:radial-gradient(80% 60% at 50% 20%,rgba(160,200,255,.36),transparent 75%)}
.fv-amb-surprise::after{content:"";position:absolute;inset:0;background:#fff;opacity:0}
.fv-gradin.amb-surprise .fv-amb-surprise::after{animation:fv-amb-eclair 1.2s ease-out}
@keyframes fv-amb-eclair{0%{opacity:.45}20%{opacity:0}30%{opacity:.28}50%,100%{opacity:0}}
.fv-amb-fache{background:radial-gradient(90% 55% at 50% 100%,rgba(255,40,20,.4),transparent 75%)}
.fv-amb-fache i{position:absolute;inset:0;background:radial-gradient(70% 40% at 50% 100%,rgba(255,60,30,.35),transparent 75%);animation:fv-amb-pouls 2.4s ease-in-out infinite}
@keyframes fv-amb-pouls{50%{opacity:.2}}
.fv-amb-bravo i{position:absolute;top:-20px;width:110px;height:320px;background:linear-gradient(180deg,rgba(255,255,220,.4),transparent 85%);clip-path:polygon(45% 0,55% 0,100% 100%,0 100%);transform-origin:50% 0;animation:fv-amb-balaye 3s ease-in-out infinite alternate}
.fv-amb-bravo i:first-child{left:8px}
.fv-amb-bravo i:last-child{right:8px;animation-delay:-1.5s}
@keyframes fv-amb-balaye{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}
.fv-amb-reflexion{background:linear-gradient(180deg,rgba(90,60,160,.42),rgba(40,20,70,.32))}
.fv-amb-tableau{position:absolute;left:50%;top:12px;min-width:118px;height:54px;padding:0 12px;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;border-radius:6px;border:5px solid #6b4a2e;background:#1f3a2c;color:rgba(255,255,255,.88);font-size:21px;font-weight:900;letter-spacing:.04em;white-space:nowrap;font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.fv-amb{transition:none}.fv-amb i,.fv-amb-fenetre::before,.fv-amb-surprise::after{animation:none!important}}
.fv-siege.en-scene .fv-assise{opacity:0}
/* 🛋️ (lot D2c de « Découvrir simplifié ») ma réaction jaillit de ma place : les autres places s'assombrissent le temps du moment */
.fv-gradin .fv-siege{transition:opacity .3s,filter .3s}
/* ⚔️ (lot D3a) le bandeau du duel, sur la vidéo du fil : il bat ; la place de ceux qui se défient */
.fv-qs{position:absolute;inset:0;z-index:8;pointer-events:none;background:radial-gradient(120% 90% at 50% 35%,rgba(0,0,0,.68),rgba(0,0,0,.88));animation:fv-qs-voile .5s ease-out both}
@keyframes fv-qs-voile{from{opacity:0}to{opacity:1}}
.fv-qs-tete{position:absolute;left:0;right:0;top:9%;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 22%;text-align:center}
.fv-qs-question{font-family:var(--font-clikme),Poppins,system-ui,sans-serif;font-size:clamp(21px,6.4vw,30px);font-weight:900;line-height:1.08;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.5),0 0 18px rgba(255,46,154,.4)}
.fv-qs-mot{display:inline-block;animation:fv-qs-mot .5s cubic-bezier(.3,1.4,.5,1) both;animation-delay:calc(.25s + var(--i) * 30ms)}
@keyframes fv-qs-mot{from{opacity:0;transform:translateY(-14px) scale(1.4)}to{opacity:1;transform:none}}
.fv-qs-tete small{font-size:12px;font-weight:700;color:rgba(255,255,255,.75);animation:fv-qs-voile .4s 1.1s both}
.fv-qs-fig{position:absolute;bottom:0;height:46%;max-width:24%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 0 10px rgba(255,255,255,.35)) drop-shadow(0 6px 6px rgba(0,0,0,.8));animation:fv-qs-leve .6s .15s cubic-bezier(.3,1.6,.5,1) both}
.fv-qs-fig.g{left:4%}.fv-qs-fig.d{right:4%;animation-delay:.3s}
@keyframes fv-qs-leve{from{opacity:0;transform:translateY(30%) scale(.8)}to{opacity:1;transform:none}}
/* 😇😈 (lot QS2) assis sur le rebord : la ligne des cuisses sur le bord bas de la vidéo, les jambes qui pendent dessous */
.fv-rebord{position:relative;height:0;z-index:4;pointer-events:none}
.fv-rebord-fig{position:absolute;top:-40px;height:54px;display:block;animation:fv-qs-voile .4s ease-out both}
.fv-rebord-fig.g{left:10px}.fv-rebord-fig.d{right:10px}
.fv-rebord-fig img{display:block;height:100%;width:auto;max-width:56px;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(0,0,0,.75))}
.fv-rebord-fig i{position:absolute;top:-6px;font-style:normal;font-size:13px;line-height:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.fv-rebord-fig.g i{left:-4px}.fv-rebord-fig.d i{right:-4px}
.fv-rebord + .fv-infos{padding-top:18px}
/* 😇😈 (lot QS4) les vrais : le rush entier (9:16), l'assise (le haut du cube vert, à ~72 % de sa hauteur) posée sur le bord */
.fv-rebord-fig.vrai{top:-72px;height:100px;width:56px}
.fv-rebord-fig.vrai.g{left:2px}.fv-rebord-fig.vrai.d{right:2px}
.fv-qs-fig.vrai{display:block;height:64%;width:auto;aspect-ratio:9/16;max-width:none;bottom:-14%}
span.fv-qs-fig:not(.vrai){display:block;width:24%;max-width:none}span.fv-qs-fig:not(.vrai) img{display:block;width:100%;height:100%;object-fit:contain;object-position:bottom}
.fv-qs-fig.jaillit{animation:none;z-index:2;transform:scale(1.28) translateY(-6%);transform-origin:50% 100%;transition:transform .45s cubic-bezier(.2,1.4,.4,1)}
.fv-qs-fig.rassis{animation:none;transform:scale(.62);transform-origin:50% 100%;opacity:.8;transition:transform .4s ease,opacity .3s}
.fv-qs-onde{position:absolute;bottom:14%;width:46%;aspect-ratio:1;border-radius:50%;border:4px solid rgba(255,255,255,.85);animation:fv-qs-onde .7s ease-out both}
.fv-qs-onde.g{left:-4%}.fv-qs-onde.d{right:-4%}
@keyframes fv-qs-onde{from{opacity:.9;transform:scale(.2)}to{opacity:0;transform:scale(1.6)}}
.fv-qs-gerbe{position:absolute;bottom:30%;width:0;height:0}
.fv-qs-gerbe.g{left:18%}.fv-qs-gerbe.d{right:18%}
.fv-qs-gerbe i{position:absolute;left:-12px;top:-12px;font-size:24px;font-style:normal;animation:fv-qs-gerbe .9s ease-out both}
@keyframes fv-qs-gerbe{from{opacity:1;transform:rotate(var(--a)) translateX(0) rotate(calc(-1 * var(--a)))}to{opacity:0;transform:rotate(var(--a)) translateX(120px) rotate(calc(-1 * var(--a)))}}
.fv-qs-reponses button.pris{outline:4px solid #fff;outline-offset:2px}
.fv-bascule{flex:1 0 100%;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%;margin:0 0 6px;padding:0 6px}
.fv-bascule button{min-width:0;min-height:40px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer}
.fv-bascule button.on.ange{background:linear-gradient(#ffe9a3,#f5c542);color:#1c1118;border-color:#f5c542}
.fv-bascule button.on.demon{background:linear-gradient(#ff7a6e,#d9302a);border-color:#d9302a}
.fv-bascule button.on.moi{background:#ff2e9a;border-color:#ff2e9a}
.fv-reac-cote{display:grid;place-items:center;width:100%;height:100%;font-size:30px;font-style:normal}
.fv-qs[data-cri] .fv-qs-tete{opacity:0;transform:translateY(-12px);transition:opacity .25s,transform .25s}
.fv-qs-reponses{display:flex;gap:12px;padding:12px 10px 4px}
.fv-qs-reponses button{position:relative;flex:1;min-height:50px;border:0;border-radius:16px;font-family:var(--font-clikme),Poppins,system-ui,sans-serif;font-size:17px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.4),0 8px 18px rgba(0,0,0,.45);animation:fv-qs-bouton .45s cubic-bezier(.3,1.6,.5,1) both}
.fv-qs-reponses button em{font-style:normal}
.fv-qs-reponses button::before{content:"";position:absolute;top:-7px;width:14px;height:14px;transform:rotate(45deg);border-radius:3px}
.fv-qs-reponses .ange{background:linear-gradient(#ffe9a3,#f5c542);color:#1c1118;animation-delay:.8s}
.fv-qs-reponses .ange::before{left:28px;background:#ffe9a3}
.fv-qs-reponses .demon{background:linear-gradient(#ff7a6e,#d9302a);color:#fff;animation-delay:.95s}
.fv-qs-reponses .demon::before{right:28px;background:#ff7a6e}
.fv-qs-reponses button:disabled{opacity:.6}
@keyframes fv-qs-bouton{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.fv-qs,.fv-qs-mot,.fv-qs-fig,.fv-qs-reponses button,.fv-qs-tete small,.fv-qs-onde,.fv-qs-gerbe i{animation:none}.fv-qs-onde,.fv-qs-gerbe{display:none}}
.fv-duel-du-moment{margin:12px 10px;padding:12px 12px 14px;border-radius:20px;border:1.5px solid #FF7A45;background:linear-gradient(180deg,rgba(255,122,69,.14),rgba(24,10,20,.9) 60%)}
.fv-dm-eti{display:flex;align-items:center;gap:8px;margin:0;font-size:12px;font-weight:900;letter-spacing:.4px;text-transform:uppercase;color:#FF8A57}
.fv-dm-question{margin:6px 0 0;font-size:19px;font-weight:900;line-height:1.15;color:#fff}
.fv-dm-titre{margin:3px 0 0;font-size:12px;color:#C9AFC0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-dm-ring{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:6px;margin-top:10px}
.fv-dm-joueur{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;text-align:center}
.fv-dm-joueur img,.fv-dm-joueur .fv-rond{height:110px;width:auto;max-width:100%;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.6))}
.fv-dm-cote{display:block;height:130px;width:74px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.6))}
.fv-dm-cotes{margin:4px 0 0;text-align:center;font:900 14px/1.25 Bangers,Impact,"Arial Black",system-ui,sans-serif;letter-spacing:.4px;color:#FFD66B}
.fv-dm-joueur .fv-rond{width:72px;height:72px;font-size:28px}
.fv-dm-joueur b{font-size:14px;font-weight:900;color:#fff}
.fv-dm-joueur small{font-size:11.5px;font-weight:800;color:#EBD7E2}
.fv-dm-bulle{align-self:stretch;padding:6px 9px;border-radius:12px;background:#fff;color:#1c1118;font-size:12px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}
.fv-dm-bulle.vide{background:rgba(255,255,255,.1);color:#C9AFC0;font-weight:700}
.fv-dm-vs{align-self:center;font-size:30px;font-weight:900;color:#FF7A45;text-shadow:0 2px 0 rgba(0,0,0,.5)}
.fv-dm-voir{display:block;width:100%;min-height:46px;margin-top:12px;border:0;border-radius:14px;background:linear-gradient(135deg,#FF2E9A,#FF7A59);color:#fff;font:inherit;font-size:15px;font-weight:900;cursor:pointer}
.fv-aussi-fil{display:flex;align-items:center;gap:10px;margin:4px 0 10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.07);font-size:14px;font-weight:800;cursor:pointer}
.fv-aussi-fil input{width:20px;height:20px;accent-color:#FF2E9A}
.fv-duel-bandeau{position:absolute;left:8px;right:64px;top:48px;z-index:7;display:flex;align-items:center;gap:8px;padding:7px 8px 7px 10px;border:0;border-radius:14px;background:linear-gradient(90deg,rgba(255,46,154,.92),rgba(124,58,237,.92));color:#fff;font:inherit;text-align:left;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer;animation:fv-duel-lueur 1.6s ease-in-out infinite}
.fv-duel-bandeau i{font-style:normal;font-size:20px;line-height:1;animation:fv-duel-bat 1.6s ease-in-out infinite}
.fv-duel-texte{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}
.fv-duel-texte b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fv-duel-direct{font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#FFE1F0}
.fv-duel-voir{flex:none;padding:6px 11px;border-radius:999px;background:#fff;color:#7C1D5A;font-weight:800;font-size:13px}
.fv-duel-bandeau.a-moi{background:linear-gradient(90deg,#F59E0B,#FF2E9A)}
@keyframes fv-duel-bat{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.25) rotate(-8deg)}}
@keyframes fv-duel-lueur{0%,100%{box-shadow:0 6px 18px rgba(0,0,0,.35),0 0 0 0 rgba(255,46,154,.55)}50%{box-shadow:0 6px 18px rgba(0,0,0,.35),0 0 0 6px rgba(255,46,154,0)}}
@media (prefers-reduced-motion:reduce){.fv-duel-bandeau,.fv-duel-bandeau i{animation:none}}
.fv-quand.fv-en-duel{color:#FFB3D9;font-weight:800}
/* ⚔️ (lot D3b) qui pense le contraire, sur le canapé ; le bouton pour le défier ; le ⚔️ de la frise, au-dessus des repères */
.fv-quand.fv-contraire{color:#FFD27A;font-weight:700}
/* (sur le canapé de cinq, les places sont étroites : la ligne sous le prénom passe à la ligne au lieu de chevaucher la voisine) */
.fv-rang.cinq .fv-quand{white-space:normal;text-align:center;max-width:100%;overflow-wrap:anywhere}
.fv-defier{margin-top:3px;min-height:26px;padding:0 9px;border:0;border-radius:999px;background:linear-gradient(90deg,#FF2E9A,#7C3AED);color:#fff;font:inherit;font-size:11px;font-weight:800;white-space:nowrap;cursor:pointer;box-shadow:0 2px 8px rgba(255,46,154,.35)}
.fv-frise-repere.duel{bottom:16px;font-size:15px}
.fv-courbe-repere.duel{top:-20px;font-size:14px}
.fv-gradin.projecteur .fv-siege:not(.en-scene){opacity:.38;filter:saturate(.35)}
.fv-gradin .fv-moment{position:absolute;inset:0;z-index:6;pointer-events:none}
.fv-gradin .fv-moment[data-moment-salle]{bottom:auto}
/* (lot FV8 : en plein écran, « Replier ▴ » est déjà en haut de la salle, et on glisse vers le bas : le bouton du bas, coupé, part) */
.fv-carte.pleine .fv-replier{display:none}

/* 🖥️ (lot FV6, le propriétaire : « en mode ordinateur, l'UX est très très mauvaise ») sur un ordinateur : le fil en une
   colonne au milieu, une carte à la fois ; la salle, en plein écran, comme au cinéma — la vidéo en grand à gauche, la salle
   à droite avec les réactions et « Dis un mot » */
@media (min-width:1000px){
.fv{padding-top:calc(76px + env(safe-area-inset-top));padding-left:max(16px,calc((100% - 660px) / 2));padding-right:max(16px,calc((100% - 660px) / 2));padding-bottom:calc(130px + env(safe-area-inset-bottom));scroll-snap-type:y proximity}
.fv-masque{top:calc(-76px - env(safe-area-inset-top));height:calc(76px + env(safe-area-inset-top));margin-top:calc(-76px - env(safe-area-inset-top))}
.fv-filtres{margin:0 -16px;padding-left:16px;padding-right:16px}
.fv .qn{border-radius:18px}
.fv-carte{margin:0 0 22px;padding:12px 0 18px;border:1px solid rgba(255,255,255,.07);border-radius:20px;background:#140910;overflow:hidden;scroll-snap-align:start;scroll-margin-top:calc(70px + env(safe-area-inset-top))}
.fv-video.haute{max-height:calc(100dvh - 420px)}
.fv-carte.pleine{display:grid;grid-template-columns:minmax(0,1fr) 460px;grid-template-rows:auto auto minmax(0,1fr) auto auto auto;grid-template-areas:"tete tete" "video rangee" "video gradin" "video actions" "video dire" "infos note";column-gap:28px;width:100%;max-width:1400px;height:100dvh;margin:0 auto;padding:22px 28px 22px;border:0;border-radius:0;background:radial-gradient(90% 70% at 30% 40%,rgba(255,46,154,.1),transparent 70%),#0B0409;overflow:hidden}
.fv-carte.pleine::before{display:none}
.fv.fv-plein{padding:0}
.fv-carte.pleine .fv-tete{grid-area:tete;padding:0 0 12px;font-size:14px}
.fv-carte.pleine .fv-video{grid-area:video;align-self:center;width:100%;border-radius:18px;max-height:calc(100dvh - 150px)}
.fv-carte.pleine .fv-video.haute{width:auto;height:calc(100dvh - 150px);max-height:none;justify-self:center}
.fv-carte.pleine .fv-infos{display:flex;grid-area:infos;padding:10px 0 0}
.fv-carte.pleine .fv-infos small{display:block}
.fv-carte.pleine .fv-infos b{-webkit-line-clamp:2;font-size:15px}
.fv-carte.pleine .fv-rangee{display:flex;grid-area:rangee;padding:4px 0}
.fv-carte.pleine .fv-gradin{grid-area:gradin;margin:8px 0;border-radius:18px;border:1px solid rgba(255,255,255,.08)}
.fv-carte.pleine .fv-actions{grid-area:actions;padding:8px 0 0;flex-wrap:wrap}
.fv-carte.pleine .fv-dire{grid-area:dire;padding:8px 0 0}
.fv-carte.pleine .fv-note,.fv-carte.pleine .fv-accord{grid-area:note;margin:8px 0 0}
/* (🛋️ lot FV8, le propriétaire : « les Mini-moi sont toutes petites par rapport à l'espace qu'il y a ») */
.fv-carte.pleine .fv-rang{gap:10px}
.fv-carte.pleine .fv-siege{width:100px;min-height:176px}
.fv-carte.pleine .fv-rang.cinq .fv-siege{width:100px}
.fv-carte.pleine .fv-fauteuil{left:8px;right:8px;top:80px;height:56px}
.fv-carte.pleine .fv-assise{height:128px;max-width:100px}
.fv-carte.pleine span.fv-assise{width:68px;height:68px;margin:30px 0 18px;font-size:22px}
.fv-carte.pleine .fv-siege small{font-size:13px;max-width:98px}
.fv-carte.pleine .fv-bulle{font-size:26px;top:-16px}
.fv-carte.pleine .fv-rang.arriere{transform:scale(.86);margin-bottom:-10px}
}
/* 🖥️ (lot FV8, le propriétaire : « les thèmes prennent trop d'espace et ce n'est pas beau ») sur un grand écran : les thèmes
   passent à gauche du fil, en colonne, au lieu de trois lignes de boutons au-dessus des vidéos */
@media (min-width:1180px){
.fv-filtres{position:fixed;top:calc(96px + env(safe-area-inset-top));left:max(16px,calc((100% - 660px) / 2 - 204px));z-index:6;flex-direction:column;align-items:stretch;gap:2px;width:184px;max-height:calc(100dvh - 230px);margin:0;padding:8px;overflow-x:hidden;overflow-y:auto;border:1px solid rgba(255,255,255,.07);border-radius:18px;background:rgba(20,9,16,.86)}
.fv-filtres button{min-height:38px;padding:0 12px;border:0;border-radius:12px;background:none;text-align:left;color:#E9D6E1}
.fv-filtres button:hover{background:rgba(255,255,255,.06)}
.fv-filtres button[aria-pressed="true"]{background:#FF2E9A;color:#fff}
}
@media (prefers-reduced-motion:reduce){.fv-carte.pleine{animation:none}.fv.fv-plein{transition:none}}
@media (prefers-reduced-motion:reduce){.fv-envoi,.fv-envoi-temps,.fv-pancarte,.fv-siege.habitue .fv-assise,.fv-planter.clignote .fv-rond,.fv-pop,.fv-dit,.fv-attente-tele::before,.fv-attente-tele b,.fv-attente-siege i,.fv-direct::before,.fv-gradin,.fv-parole,.fv-devant-fig{animation:none}}
`;
