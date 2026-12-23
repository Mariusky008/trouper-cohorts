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
import { FigurineDansLeFil, FinDesFigurines, SurLaFigurine, carteDeFigurine, chargerVideosFigurines, morceauxDeLaCarte, salleDeLaVideoFigurine } from "./fil-figurines";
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
import { CommentaireSurLaVideo } from "./commentaire-moment";
import { CarteMomentCommente, chargerMomentsCommentes, glisserLesMoments } from "./carte-moment-commente";
import { MOMENTS_COMMENTES, PHRASES_COMMENTAIRE, adresseCommenter, type CommentaireVu, type MomentCommente } from "@/lib/direct/commentaires";
import { CarteDuJeu, FeuilleAccord, FeuilleDefi, PancarteDeJeu, voteAffiche } from "@/app/univers/salons/jeux";
import { PHRASES_JEUX as PJ, etapeDuJeu, type JeuVu } from "@/lib/direct/jeux-salon";
import type { PresentSalon } from "@/lib/direct/salons-ouverts";
import { jourParis } from "@/lib/jour-paris";
import { ROUTE_FIL_VIDEOS, lire, prendrePremierAutour, prendrePremierFil } from "./fil-videos-depart";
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

export { CLE_FIL_VIDEOS, filVideosChoisi } from "./fil-videos-depart";

const ROUTE = ROUTE_FIL_VIDEOS;
// 🎭 (lot F2 du fil des figurines, `docs/univers/fil-figurines.md`) le deuxième onglet : lu une fois, à l'ouverture du fil
const FIGURINES_RELIRE_MS = 120_000;
const SALONS = "/api/direct/salons-ouverts";
/** 🎭 Ouvrir l'onglet « Figurines » du fil (depuis le 5e onglet du menu, `scene-du-jour.tsx`). */
export const EVENEMENT_OUVRIR_FIGURINES = "clikme-ouvrir-figurines";

// ⚡ (lot FV5) la première réponse du fil part dès le premier affichage de l'appli : `fil-videos-depart.ts`.
/** (📅 le fil est-il celui d'aujourd'hui, à Paris ? — sans jour, on ne le croit pas) */
const duJour = (f: { jour?: string }) => f.jour === jourParis();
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
export function FilVideos({ proche, onCreer, sansCompte = false }: { proche?: { cle: string; prenom: string; onFermer: () => void }; onCreer?: () => void; /** (🐞 audit du 18 déc. 2026, B8) sans compte : ni « autour », ni vidéos des figurines (refusées d'office) */ sansCompte?: boolean } = {}) {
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
    if (proche || sansCompte) return;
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
  }, [proche, sansCompte, lireFigurines]);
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
    const demande = proche ? lire(routeDuFil) : version === 0 ? (prendrePremierFil() ?? lire(ROUTE)) : lire(ROUTE);
    if (!proche) prendrePremierFil();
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
    if (!visible || proche || sansCompte) return;
    let fini = false;
    if (!autourLu.current) {
      const deja = lireMemoire<AutourDesVideos>(MEMOIRE_AUTOUR_VIDEOS);
      if (deja?.quoiDeNeuf) void Promise.resolve().then(() => !fini && setAutour((a) => a ?? { ...deja, seances: [] }));
    }
    const demande = !autourLu.current ? (prendrePremierAutour() ?? lire(`${ROUTE}?autour=1`)) : lire(`${ROUTE}?autour=1`);
    autourLu.current = true;
    prendrePremierAutour();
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
  }, [visible, version, proche, sansCompte]);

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
      // (un peu avant la dernière lecture : ce qui s'écrivait pendant qu'on lisait ; `vus` écarte ce qui est déjà passé)
      void fetch(`${ROUTE}?salle=${encodeURIComponent(id)}&depuis=${depuis - FIL_PRESENCE.repriseMs}`, { cache: "no-store" }).then(lire).catch(() => undefined);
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

export { STYLES_FIL_VIDEOS } from "./fil-videos-styles";
