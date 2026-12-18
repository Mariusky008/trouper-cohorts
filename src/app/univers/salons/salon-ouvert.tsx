"use client";

/**
 * 🛋️ UN SALON OUVERT, À L'ÉCRAN — les lots D3 et D4 de Découvrir (`docs/univers/decouvrir.md`, sections 5, 6, 13 et
 * 18 ; les règles : `lib/direct/salons-ouverts.ts`).
 *
 * On entre (le plus rempli qui a une place) : sa figurine s'assoit sur une place libre. En haut, **la télé du salon** en
 * grand écran : la sélection du jour du thème, à la même seconde pour tous (`positionTele`) — « ▶ Allumer » donne le son.
 * Dessous, **la pièce** (le décor du thème) et ses huit places : chacun dans son fauteuil, son prénom dessous ; les
 * bulles au-dessus des têtes, les réactions qui sautent, les gestes qui volent d'une figurine à l'autre.
 *
 * Toucher une figurine : son prénom, 👋 👏 😂, « 🙈 Ne plus voir », « 🚩 Signaler ». Écrire : relu avant de partir (ni
 * lien, ni numéro, ni réseau, ni question personnelle — le refus dit pourquoi). « 💬 » : la conversation des 48 heures.
 * Un pouls toutes les 4 secondes (qui est là, ce qui s'est dit) ; partir libère sa place.
 *
 * 🗄️ (lot D5, section 20) Toucher la bulle de quelqu'un : ❤️ ; aimée par trois personnes, elle monte sur **l'étagère du
 * salon** (🗄️ en haut) — « 📌 Garder » la met dans ma maison. Sa fiche montre ses passions, « 👯 Ajouter en proche » et,
 * si sa maison est ouverte à tous, « 🏠 Voir sa maison ».
 *
 * ✨ (25 novembre 2026, `docs/univers/fil.md`, section 10) Sa fiche s'ouvre sur sa figurine en grand, comme dans Ma
 * maison : sa tête du jour, ce qu'elle porte, sa pancarte, le halo (`FigurineEnGrand`).
 *
 * 🎬 (lot D2, section 19) **La séance chez moi** (`chez`) : le même écran, dans ma pièce, quatre places. L'hôte mène la
 * télé (sa télé du jour : ❚❚, ⏭, 📺 Choisir) ; chez ses proches, le lecteur suit la même seconde (recalé au-delà de
 * deux secondes d'écart). « 👥 Inviter » : jusqu'à trois proches. Entre proches : rien n'est relu.
 *
 * 🎞️👥 (21 novembre 2026, section 33) L'invité avec une vidéo la garde (à son rythme ; ensemble tant que l'hôte est
 * dessus ; sinon la figurine de l'hôte la rejoue en souvenir) ; ensemble, il met aussi en pause ; il invite un de ses
 * proches à une place libre ; la fiche est entière pour tous (un proche de proche peut être là).
 *
 * 🚪 (26 novembre 2026, section 39) L'entrée, discrète : sa figurine marche jusqu'à sa place par le bas de la pièce, sa
 * pancarte brille, les autres tournent la tête un instant ; son bonjour tout seul seulement entre deux vidéos (sinon sa
 * bouche muette et 🔊 à toucher) ; un de mes proches : un check ✋ d'un fauteuil à l'autre.
 *
 * 📷⏱💬🎙️ (section 34, « tout pour tous ») Dans la séance, pour chacun : « 📷 » en haut (la carte de la maquette, la
 * pastille), sa tête copiée en direct chez ceux qui regardent avec lui, la ligne du temps sous la télé, « 💬 Ce qui s'est
 * dit » (toucher une ligne revoit le moment), et sa vraie voix à la seconde (le micro de la barre d'écriture).
 */
import { jouerBonjour, useBoucheDuBonjour } from "@/app/collection/bonjour";
import { PHRASES_BONJOUR } from "@/lib/direct/bonjour";
import { RELIRE_BRANCHE_MS, useCanalDirect } from "@/app/collection/canal-direct";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { chargerYouTube } from "@/app/univers/tele-duo";
import { lecteurYouTube, vignetteYouTube } from "@/lib/direct/tele";
import { themeDe } from "@/lib/direct/decouvrir";
import { PHRASES_REGARDER } from "@/lib/direct/regarder-a-deux";
import { lienWhatsApp } from "@/lib/direct/carnet-proches";
import { PHRASES_REACTIONS as PR, ceQuiSestDit, seconde, sorteVideo, type ProcheDevantVideo, type ReactionVideo, type SorteVideo } from "@/lib/direct/reactions-video";
import { BoutonMicro, type FinMicro } from "@/app/salon/micro";
import type { FigurineVivante } from "@/lib/direct/expressions-figurine";
import { PHRASES_VISAGE as PV, emojiDe, type ExpressionVisage } from "@/lib/direct/visage-essai";
import { useMaTete } from "@/app/univers/visage/ma-tete";
import { FigurineVivanteVue, Teinte } from "@/app/univers/visage/figurine-vivante";
import { GrandMoment } from "@/app/univers/salons/grand-moment";
import { EnvoyerMoment, memeMoment, preparerMoment, type DemandeEnvoi, type Envoi } from "@/app/univers/salons/envoyer-moment";
import { MOMENT_PARTAGE, PHRASES_MOMENT, minuteDuMoment } from "@/lib/direct/moment-partage";
import { GRAND_MOMENT, momentDeReaction, momentDeSorte, motDuMoment, type Moment } from "@/lib/direct/grands-moments";
import { Pancarte } from "@/app/collection/pancarte";
import { Ornements } from "@/app/collection/ornements";
import { PLAN_GRADIN, PLAN_SEANCE, type PlaceGradin } from "@/lib/direct/salons-gradins";
import type { Zone } from "@/lib/direct/pieces-duo";
import { PHRASES_PLATINE as PM, REACTIONS_MUSIQUE, estSalonMusique, type PlatineVue } from "@/lib/direct/platine";
import { PHRASES_MOTS as PMOTS, type MotDeQuelquun } from "@/lib/direct/mots-video";
import { SuiteDeLaVideo } from "@/app/collection/suite-de-la-video";
import { FicheHabitue, FigurineHabitue, useFigurinesHabitues } from "@/app/collection/habitues";
import { HABITUES, HABITUES_REGLES, PHRASES_HABITUES, habituesAssis, nomComplet, quiRepond, repliqueDHabitue, teteDHabitue, type Habitue } from "@/lib/direct/habitues-salle";
import { InfosSousLaVideo, STYLES_INFOS_VIDEO } from "@/app/collection/infos-video";
import { accordDonne, donnerAccord } from "@/app/collection/discussion-video";
import { PHRASES_DISCUSSION as PDV, lienDiscussion } from "@/lib/direct/discussion-video";
import { CarteDuJeu, FeuilleAccord, FeuilleDefi, PancarteDeJeu, voteAffiche } from "./jeux";
import { etapeDuJeu, PHRASES_JEUX as PJ, type JeuVu } from "@/lib/direct/jeux-salon";
import {
  GESTES_SALON,
  INVITES_MAX,
  MOTIFS_SIGNALEMENT,
  PHRASES_SALONS as P,
  PLACES_DU_SALON,
  PLACES_SEANCE,
  REACTIONS_SALON,
  SPECTATEURS_AVANT,
  SIGNE_MS,
  TEXTE_SALON_MAX,
  positionSeance,
  positionTele,
  refusDuMessage,
  type CleReaction,
  type DemandeRejoindre,
  type MessageSalon,
  type MomentSalon,
  type PresentSalon,
  type DormeurSalon,
  type TeleSeance,
  type VideoSalon,
} from "@/lib/direct/salons-ouverts";
import type { OuvertureSalonOuvert, PoulsSalonOuvert } from "@/lib/direct/salons-ouverts-serveur";

const ROUTE = "/api/direct/salons-ouverts";
const POULS_MS = 4000;
const BULLE_MS = 6500;
type Lecteur = {
  destroy?: () => void;
  mute?: () => void;
  unMute?: () => void;
  setVolume?: (v: number) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  seekTo?: (t: number, loin: boolean) => void;
  getCurrentTime?: () => number;
  getPlayerState?: () => number;
  loadVideoById?: (o: { videoId: string; startSeconds?: number }) => void;
};
type Etat =
  | { etat: "chargement" }
  | { etat: "age" }
  | { etat: "sans-figurine" }
  | { etat: "exclu" }
  | { etat: "erreur"; message: string }
  | { etat: "pret"; o: OuvertureSalonOuvert };
/** ⚡ (25 novembre 2026) l'entrée faite par le serveur avant d'envoyer la page (`page.tsx`) : l'écran arrive prêt. */
export type EtatSalonOuvert = Exclude<Etat, { etat: "chargement" }>;
const rien = () => () => {};
/**
 * ⚡ (l'entrée faite par le serveur) son heure (`tele.maintenant`) date d'avant l'arrivée de la page : on l'avance du
 * temps passé depuis que la réponse est arrivée — sinon la télé partirait en retard du temps qu'a mis la page à venir
 * (comme avant, l'écart restant est celui du réseau, que le pouls corrige ensuite). Seulement si le navigateur a chargé
 * cette page-ci : arrivé sans recharger (une navigation de Next), son minutage est celui de la page d'avant — et le délai
 * est déjà court. (On compare à l'adresse attendue, pas à `location` : pendant une navigation de Next, l'écran du salon
 * s'affiche avant que l'adresse ne change.)
 */
function aCetteHeure(o: OuvertureSalonOuvert, cle: { theme?: string; chez?: string; groupe?: string }): OuvertureSalonOuvert {
  try {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const fin = nav ? nav.responseEnd || nav.responseStart : 0;
    const ici = nav ? new URL(nav.name, location.href) : null;
    const cettePage = ici?.pathname === "/univers/salons" && (cle.chez ? ici.searchParams.get("chez") === cle.chez : cle.groupe ? ici.searchParams.get("groupe") === cle.groupe : ici.searchParams.get("theme") === cle.theme);
    if (!fin || !cettePage) return o;
    const passe = Date.now() - (performance.timeOrigin + fin);
    return passe > 0 && passe < 60_000 ? { ...o, tele: { ...o.tele, maintenant: o.tele.maintenant + passe } } : o;
  } catch {
    return o;
  }
}

/** ⭐ (le lot B) ma télé du jour : une vidéo vue, une réaction gardée (`/api/direct/tele-du-jour`). */
const posterTele = (corps: Record<string, unknown>) =>
  fetch("/api/direct/tele-du-jour", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) })
    .then((r) => r.text())
    .catch(() => "");
/** 📷 (le lot V2) l'interrupteur « Ma figurine fait ma tête », et sa proposition faite une fois : rangés sur le téléphone */
const CLE_CAMERA = "clikme-visage-camera";
const CLE_PROPOSEE = "clikme-visage-propose";
/** (📷 « tout pour tous » : il a dit « Je l'allume » une fois — ensuite, « 📷 » l'allume d'un toucher) */
const CLE_ACCEPTEE = "clikme-visage-accepte";
const lireReglage = (k: string) => {
  try {
    return window.localStorage.getItem(k) === "1";
  } catch {
    return false;
  }
};
const poserReglage = (k: string, oui: boolean) => {
  try {
    window.localStorage.setItem(k, oui ? "1" : "0");
  } catch {
    /* (sans stockage : le réglage vaut pour cette visite) */
  }
};
/** (l'expression d'un ami à cette seconde : celle qu'il faisait, s'il y en a une) */
const expressionA = (reactions: readonly ReactionVideo[], t: number): ExpressionVisage | null => {
  for (let k = reactions.length - 1; k >= 0; k--) {
    const r = reactions[k];
    if (r.visage && r.t <= t && t < r.t + (r.d ?? 1.5)) return r.visage;
  }
  return null;
};
/** (les réactions du salon, en sortes de ma télé du jour : 😱 « Oh non ! », 👏 « J'adore ») */
/** (la ligne du temps : une couleur par proche, comme dans ma télé du jour) */
const COULEURS = ["#FF2E9A", "#F2C46B", "#45d483", "#7fb2ff", "#c38bff", "#ff8a5c"];
const SORTE_DE_REACTION: Record<CleReaction, SorteVideo> = { rire: "rire", coeur: "coeur", surprise: "peur", fache: "peur", triste: "peur", bravo: "coeur", reflexion: "oh" };
const poster = (corps: Record<string, unknown>) =>
  fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) })
    .then(async (r) => ({ ok: r.ok, statut: r.status, j: (await r.json().catch(() => ({}))) as Record<string, unknown> }))
    .catch(() => ({ ok: false, statut: 0, j: { error: "Pas de réseau : réessaie dans un instant." } as Record<string, unknown> }));

/** 😴 (26 novembre 2026) ce que la télé du salon montre en ce moment : où j'en suis si je pars avant la fin */
let teleEnCours: (() => { t: number; duree: number } | null) | null = null;
/**
 * 📺 (27 novembre 2026, le propriétaire : « il ne faut surtout pas que la vidéo soit dépendante des gens qui sont dans le
 * salon, la vidéo commence quand la personne arrive ») MA TÉLÉ, DANS UN SALON OUVERT : la sélection du jour depuis le
 * début, à mon rythme (⏸ pause, ⏭ suivante, cinq secondes d'entracte entre deux) ; où j'en suis : la vidéo et sa
 * seconde (`null` : rien ne passe, ou l'entracte).
 */
let maTeleEnCours: (() => { i: number; t: number } | null) | null = null;
/** Sortir : sa place se libère tout de suite (sinon, d'elle-même en 2 min 30) ; parti avant la fin, sa figurine dort. */
function sortir(salon: string) {
  try {
    const vu = teleEnCours?.() ?? null;
    navigator.sendBeacon?.(ROUTE, new Blob([JSON.stringify({ action: "sortir", salon, ...(vu ? { t: Math.round(vu.t), duree: vu.duree } : {}) })], { type: "application/json" }));
  } catch {
    /* (elle se libérera d'elle-même) */
  }
}

export function SalonOuvert({ theme, chez, place, video, groupe, initial }: { theme?: string; chez?: string; place?: string; video?: string; groupe?: string; initial?: EtatSalonOuvert }) {
  // ⚡ (25 novembre 2026, le propriétaire : « quand on clique sur M'asseoir, j'ai d'abord un écran complètement inutile
  // qui stipule le thème […] et qui fait perdre du temps pour rien ») le serveur est déjà entré (`initial`) : plus
  // d'écran du thème, plus d'aller-retour. Sans `initial` (une panne côté serveur), l'écran entre lui-même, comme avant.
  const [etat, setEtat] = useState<Etat>(initial ?? { etat: "chargement" });
  const dejaEntre = useRef(Boolean(initial));
  // (sa figurine s'est déjà assise dans ce salon : un « dehors » qui suit ne lui demandera jamais de la créer)
  const dejaAssis = useRef(initial?.etat === "pret");
  useEffect(() => {
    if (etat.etat === "pret") dejaAssis.current = true;
  }, [etat]);
  // (le salon lit l'heure, l'écran et le stockage du téléphone : il se monte une fois la page reprise par le téléphone —
  // d'ici là, la même pièce, vide : la télé noire, le titre du salon)
  const monte = useSyncExternalStore(rien, () => true, () => false);
  const entrer = useCallback(async () => {
    // (🎬 lot D2 : chez moi, ou chez un proche qui m'a invité ; ➕ le lot B : la place libre d'un lien WhatsApp)
    // (👥 lot G4 : le salon d'un de mes groupes)
    const r = await poster(chez ? { action: "entrer-chez", chez, ...(place ? { place } : {}), ...(video ? { video } : {}) } : groupe ? { action: "entrer-groupe", groupe } : { action: "entrer", theme });
    if (r.ok && r.j.ouverture) return setEtat({ etat: "pret", o: r.j.ouverture as OuvertureSalonOuvert });
    if (r.j.age) return setEtat({ etat: "age" });
    // (27 novembre 2026, le propriétaire : « Pour entrer, il te faut ta figurine » au retour d'« Envoyer… », alors qu'il en a
    // une) la base qui n'a pas répondu, ou une figurine déjà assise ici tout à l'heure : ce n'est pas une figurine qui
    // manque — on le dit, et on propose de réessayer
    if (r.j.panne || ((r.j.figurine || r.statut === 401) && dejaAssis.current)) return setEtat({ etat: "erreur", message: String(r.j.panne ? r.j.error : P.panne) });
    // (➕ sans compte ni figurine — quelqu'un qui arrive par le lien WhatsApp d'une place libre : sa figurine d'abord)
    if (r.j.figurine || r.statut === 401) return setEtat({ etat: "sans-figurine" });
    if (r.j.exclu) return setEtat({ etat: "exclu" });
    setEtat({ etat: "erreur", message: String(r.j.error || "Ça n’a pas marché. Réessaie.") });
  }, [theme, chez, place, video, groupe]);
  useEffect(() => {
    if (dejaEntre.current) return;
    dejaEntre.current = true;
    void Promise.resolve().then(entrer);
  }, [entrer]);

  // (l'entrée faite par le serveur, remise à l'heure une fois sur le téléphone ; celles du téléphone sont à l'heure)
  const o = useMemo(() => (etat.etat !== "pret" || !monte ? null : etat === initial ? aCetteHeure(etat.o, { theme, chez, groupe }) : etat.o), [etat, initial, monte, theme, chez, groupe]);
  const t = themeDe(theme);
  if (etat.etat === "pret" && o) return <Salon key={o.salon.id} o={o} onDehors={() => void entrer()} onExclu={() => setEtat({ etat: "exclu" })} />;
  if (etat.etat === "pret" || etat.etat === "chargement")
    return (
      <main className="so so-arrivee" data-etat={etat.etat === "pret" ? "arrivee" : "chargement"} aria-busy="true">
        <header className="so-haut">
          <a className="so-rond" href="/collection#decouvrir" aria-label="Revenir à Découvrir">
            ‹
          </a>
          <div className="so-titre">{etat.etat === "pret" && <b>{etat.o.salon.nom}</b>}</div>
        </header>
        <div className="so-scene">
          <div className="so-tele so-tele-attente" />
        </div>
        <style>{STYLES}</style>
      </main>
    );
  return (
    <main className="so so-centre" data-etat={etat.etat}>
      <a className="so-retour" href="/collection#decouvrir" aria-label="Revenir à Découvrir">
        ‹
      </a>
      <p className="so-grand">{chez ? "🎬" : t ? `${t.e} ${t.nom}` : "🛋️"}</p>
      {etat.etat === "age" && (
        <div className="so-age" data-age>
          <p>{P.age}</p>
          <button type="button" className="so-bouton" data-adulte onClick={() => void poster({ action: "age", adulte: true }).then(entrer)}>
            {P.adulte}
          </button>
          <button type="button" className="so-bouton clair" data-jeune onClick={() => void poster({ action: "age", adulte: false }).then(entrer)}>
            {P.jeune}
          </button>
        </div>
      )}
      {etat.etat === "sans-figurine" && (
        <p>
          {P.sansFigurine}{" "}
          <a className="so-lien" href={place && chez ? `/univers/figurine?suite=${encodeURIComponent(`/univers/salons?chez=${chez}&place=${place}`)}` : "/univers/figurine"} data-creer-figurine>
            Créer mon Mini-moi
          </a>
        </p>
      )}
      {etat.etat === "exclu" && <p data-exclu>{P.exclu}</p>}
      {etat.etat === "erreur" && (
        <>
          <p className="so-erreur">{etat.message}</p>
          <button type="button" className="so-bouton" data-reessayer onClick={() => void entrer()}>
            {P.reessayer}
          </button>
        </>
      )}
      <style>{STYLES}</style>
    </main>
  );
}

// ─── le salon ─────────────────────────────────────────────────────────────────────────────────────
type Anime = { id: string; q: string; sorte: "bulle" | "pop" | "vol"; texte: string; a?: string; fin: number };
/** 🎆 Le grand moment en scène : son émotion, son niveau (×2 ×3), ses vedettes (deux au même moment) et leurs bulles. */
type MomentScene = { id: string; m: Moment; debut: number; fin: number; niveau: number; vedettes: { cle: string; mot: string }[] };
type DemandeMoment = { id: string; cle: string; m: Moment; texte?: string | null; le: number; n?: number };

function Salon({ o, onDehors, onExclu }: { o: OuvertureSalonOuvert; onDehors: () => void; onExclu: () => void }) {
  const salon = o.salon;
  // (🎬 lot D2 : une séance chez quelqu'un — entre proches)
  const seance = salon.seance;
  const prive = Boolean(seance);
  // 🎵 (le lot M1, `decouvrir.md` section 36) LE SALON DE LA MUSIQUE : sa platine — le morceau proposé qui passe, la file ;
  // sans rien de proposé, la radio du salon (la sélection du jour) ; on réagit en musique (💃 sa figurine danse)
  const musique = !prive && estSalonMusique(salon.theme);
  // 📺 (27 novembre 2026) un salon ouvert d'un thème : chacun sa vidéo, qui commence quand il arrive (pas la musique, qui
  // passe la platine du salon ; pas le salon d'un groupe, où l'on se retrouve à une heure)
  const aMonRythme = !prive && !musique && !salon.id.startsWith("groupe-");
  /** Ce qui passe à ma télé (la vidéo de la sélection, sa seconde) : la mienne, ou celle du salon, à la même seconde. */
  const ouEnEst = (ms: number): { i: number; t: number } | null => (aMonRythme ? (maTeleEnCours?.() ?? null) : positionTele(o.tele.videos, ms));
  const [platine, setPlatine] = useState<PlatineVue | null>(o.tele.platine ?? null);
  const [proposerMorceau, setProposerMorceau] = useState(false);
  const [cetait, setCetait] = useState<{ q: string; prenom: string } | null>(null);
  const [dansent, setDansent] = useState<Record<string, "danse" | "chante">>({});
  const [radioTitre, setRadioTitre] = useState("");
  const finVue = useRef(o.tele.platine?.dernier?.fin ?? 0);
  const cetaitMinuteur = useRef(0);
  const moiRef = useRef(o.moi);
  const nPlaces = prive ? PLACES_SEANCE : PLACES_DU_SALON.length;
  const [tele, setTele] = useState<TeleSeance | null>(o.tele.seance ?? null);
  // 🎞️ (21 novembre 2026, le propriétaire : « il garde sa vidéo ») L'INVITÉ AVEC UNE VIDÉO la regarde depuis le début, à son
  // rythme (`aPart` : sa télé à lui, sa pause à lui) ; tant que l'hôte est sur la même vidéo, ils sont ensemble en direct ;
  // l'hôte passe à une autre : il garde la sienne, là où il en est — et la figurine de l'hôte, à côté de lui, rejoue ses
  // réactions à elle ; finie (ou « 👀 Rejoindre »), il retrouve la télé de l'hôte
  const gardee = seance && !seance.hote ? o.tele.gardee : undefined;
  const [aPart, setAPart] = useState<TeleSeance | null>(() => (gardee && o.tele.seance?.video.id !== gardee.id ? { video: gardee, depart: o.tele.maintenant, n: 1000 } : null));
  const [gardeeFinie, setGardeeFinie] = useState(false);
  /** ce que je regarde : ma vidéo gardée, ou la télé de l'hôte */
  const regarde = aPart ?? tele;
  const [inviter, setInviter] = useState(false);
  // (🙋 lot F3 : chez moi, mes proches qui demandent depuis le fil à nous rejoindre ; 👋 ceux à qui j'ai fait signe)
  const [demandesRejoindre, setDemandesRejoindre] = useState<DemandeRejoindre[]>([]);
  const [signes, setSignes] = useState<string[]>([]);
  // (🗄️ lot D5 : l'étagère ouverte ; les messages que j'ai aimés)
  const [etagere, setEtagere] = useState<MomentSalon[] | null>(null);
  const [aimes, setAimes] = useState<string[]>([]);
  const [presents, setPresents] = useState<PresentSalon[]>(o.presents);
  // (😴 ceux qui sont partis avant la fin de la vidéo : leur figurine dort à leur place)
  const [dorment, setDorment] = useState<DormeurSalon[]>(o.dorment ?? []);
  const [messages, setMessages] = useState<MessageSalon[]>(o.messages);
  const [caches, setCaches] = useState<string[]>(o.caches);
  const [anims, setAnims] = useState<Anime[]>([]);
  // 🎆 (27 novembre 2026, `docs/univers/grands-moments.md`) LE GRAND MOMENT : la figurine qui réagit prend la scène, une à la
  // fois (3 s) ; ce qu'on a écrit juste avant devient sa bulle
  // (lot R2 : la file d'attente quand la scène est prise — sur place en attendant ; ×2 ×3 ; 🫶 deux au même moment). Une
  // vedette : la clé d'un présent, ou « f:<clé> » d'un proche assis en souvenir.
  const [moment, setMoment] = useState<MomentScene | null>(null);
  const momentRef = useRef<MomentScene | null>(null);
  const fileMoments = useRef<DemandeMoment[]>([]);
  const minuteurMoment = useRef(0);
  const [surPlace, setSurPlace] = useState<Record<string, string>>({});
  const ecritsAvant = useRef(new Map<string, { t: string; le: number }>());
  // (mes réactions jouées tout de suite chez moi ; ×2 ×3 : les touchers regroupés, un message toutes les 1,6 s au plus)
  const mesLocales = useRef(new Map<string, number>());
  const dernierEnvoi = useRef(0);
  const envoiReaction = useRef<Promise<unknown>>(Promise.resolve());
  const encore = useRef<{ cle: string; n: number; minuteur: number } | null>(null);
  const lancerMoment = useRef((x: DemandeMoment): boolean => {
    const poser = (s: MomentScene | null) => {
      momentRef.current = s;
      setMoment(s);
      window.clearTimeout(minuteurMoment.current);
      if (s) minuteurMoment.current = window.setTimeout(suivant, Math.max(50, s.fin - Date.now()));
    };
    const commencer = (d: DemandeMoment) => {
      const maintenant = Date.now();
      const mot = motDuMoment(d.m, d.id, d.texte);
      poser({ id: d.id, m: d.m, debut: maintenant, fin: maintenant + GRAND_MOMENT.ms, niveau: 1, vedettes: [{ cle: d.cle, mot }] });
      if (!d.cle.startsWith("f:")) demanderVivante.current(d.cle);
      if (d.cle === moiRef.current) quandMonMoment.current(d.m, d.texte ?? "");
    };
    function suivant() {
      let n: DemandeMoment | undefined;
      while ((n = fileMoments.current.shift())) if (Date.now() - n.le < GRAND_MOMENT.fraicheur) break;
      if (n) commencer(n);
      else poser(null);
    }
    const c = momentRef.current;
    const maintenant = Date.now();
    if (!c || c.fin <= maintenant) {
      commencer(x);
      return true;
    }
    const sienne = c.vedettes.some((v) => v.cle === x.cle);
    // (×2 ×3 : la même émotion, encore, pendant son moment)
    if (sienne && c.m.cle === x.m.cle) {
      // (le niveau que dit le message — son propre écho ne change rien)
      const niveau = Math.min(GRAND_MOMENT.niveauMax, Math.max(c.niveau, x.n ?? 1));
      if (niveau === c.niveau) return true;
      poser({ ...c, niveau, fin: Math.min(maintenant + GRAND_MOMENT.ms, Math.max(c.fin, maintenant) + GRAND_MOMENT.encore), vedettes: c.vedettes.map((v) => (v.cle === x.cle && !x.texte && niveau > c.niveau ? { ...v, mot: motDuMoment(x.m, x.id) } : v)) });
      return true;
    }
    // (une autre émotion pendant son propre moment : elle la remplace)
    if (sienne && c.vedettes.length === 1) {
      commencer(x);
      return true;
    }
    // (🫶 la même émotion, au même moment : côte à côte)
    if (!sienne && c.m.cle === x.m.cle && c.vedettes.length === 1 && maintenant - c.debut < GRAND_MOMENT.ensemble) {
      poser({ ...c, fin: Math.max(c.fin, maintenant + GRAND_MOMENT.ms * 0.8), vedettes: [...c.vedettes, { cle: x.cle, mot: motDuMoment(x.m, x.id, x.texte) }] });
      if (!x.cle.startsWith("f:")) demanderVivante.current(x.cle);
      return true;
    }
    // (la scène est prise : son tour juste après — en attendant, sur place, sa couleur autour de lui)
    if (!sienne && fileMoments.current.length < GRAND_MOMENT.file && !fileMoments.current.some((f) => f.cle === x.cle)) fileMoments.current.push({ ...x, le: maintenant });
    setSurPlace((s) => ({ ...s, [x.cle]: x.m.couleur }));
    window.setTimeout(() => setSurPlace((s) => (s[x.cle] === x.m.couleur ? Object.fromEntries(Object.entries(s).filter(([k]) => k !== x.cle)) : s)), GRAND_MOMENT.surPlace);
    return false;
  });
  const demanderVivante = useRef((q: string) => void q);
  const cleDuSouvenir = useRef((c: string): string | null => (c ? null : null));
  // 📸 (lot R3) mon grand moment : la carte « Envoyer à un ami » sous ma figurine — la vidéo et sa seconde, prises à cet instant
  const quandMonMoment = useRef((m: Moment, mot: string) => void [m, mot]);
  const [pastille, setPastille] = useState<{ n: number; envoi: Envoi; m: Moment } | null>(null);
  // 📸 (audit UX, lot 4) l'image de mon dernier grand moment, qui se prépare pendant qu'il se joue
  const preparation = useRef<Envoi | null>(null);
  const pastilleMinuteur = useRef(0);
  const [envoi, setEnvoi] = useState<Envoi | null>(null);
  const [texte, setTexte] = useState("");
  // 🌍 (discussions des vidéos, lot A2) ce que je viens d'écrire au salon : le laisser sous la vidéo (dix secondes)
  const [sousVideo, setSousVideo] = useState<{ texte: string; video: string; accord?: boolean; fait?: boolean } | null>(null);
  const [refus, setRefus] = useState("");
  const [note, setNote] = useState(
    seance ? (seance.hote && o.presents.length < 2 ? P.seuls : P.bienvenue) : salon.plein ? P.plein(salon.nom.replace(/^\S+\s/, "").replace(/ · \d+$/, "").replace(/^Le /, "").toLowerCase()) : P.bienvenue,
  );
  const [fiche, setFiche] = useState<PresentSalon | null>(null);
  // (🛋️ les habitués du salon : celui qui me répond, sa fiche ; une réplique toutes les 8 s au plus, chacun son tour)
  const [habitueParle, setHabitueParle] = useState<{ k: Habitue["k"]; texte: string; e: ExpressionVisage; n: number } | null>(null);
  const [ficheHabitue, setFicheHabitue] = useState<Habitue | null>(null);
  const habitueDernier = useRef(0);
  const habitueTour = useRef(0);
  // (leurs figurines : celles des amis de l'essai du visage — sans figurine prête, pas d'habitué)
  const figsHabitues = useFigurinesHabitues(!prive);
  const figDe = (h: Habitue) => figsHabitues[HABITUES.findIndex((x) => x.k === h.k)];
  const [signaler, setSignaler] = useState<PresentSalon | null>(null);
  const [conversation, setConversation] = useState<MessageSalon[] | null>(null);
  const [indice, setIndice] = useState(true);
  // 🎬 (« Regarder à deux », `ma-maison.md` section 24) la vidéo vue ensemble vient de devenir un souvenir commun
  const [souvenir, setSouvenir] = useState("");
  const [occupe, setOccupe] = useState(false);
  // (🙋 les jeux du salon, 26 novembre 2026 : le jeu en cours, l'heure pour savoir où il en est, la feuille pour le lancer)
  const [jeu, setJeu] = useState<JeuVu | null>(null);
  const [lancerJeu, setLancerJeu] = useState(false);
  // (🎯 le défi : la feuille, et qui est déjà choisi — depuis sa fiche)
  const [lancerDefi, setLancerDefi] = useState<{ a?: string } | null>(null);
  const [heureJeu, setHeureJeu] = useState(0);
  const boite = useRef<HTMLDivElement>(null);
  const [L, setL] = useState(0);
  // (🖥️ un ordinateur : la mise en page « au cinéma » — 1000 points de large, comme la règle des styles)
  const [ordinateur, setOrdinateur] = useState(false);
  const [hEcran, setHEcran] = useState(0);
  const dernier = useRef(Math.max(0, ...o.messages.map((m) => m.le)));
  const vus = useRef(new Set(o.messages.map((m) => m.id)));
  // (l'heure du serveur : la télé est à la même seconde pour tous, même si l'horloge du téléphone avance)
  const decalage = useRef(0);
  useEffect(() => {
    decalage.current = o.tele.maintenant - Date.now();
  }, [o.tele.maintenant]);
  // ⭐ (le lot B, 21 novembre 2026 : « Ma télé du jour » est ma séance) CHEZ MOI, MES AMIS QUI ONT DÉJÀ VU CETTE VIDÉO :
  // assis aux places libres (sans prendre la dernière : on peut toujours inviter), ils rejouent leurs réactions à leur
  // seconde ; et ma télé du jour apprend — les vidéos vues, mes réactions gardées pour mes amis
  // (🎞️ 21 novembre 2026 : chez un proche aussi — sur la vidéo que je regarde, l'hôte compris s'il l'a vue)
  // (🛋️ « salon toujours rempli », 27/11 : dans un salon ouvert, ma vidéo à moi — ceux qui l'ont vue avant moi s'assoient)
  const [maVideo, setMaVideo] = useState<string | undefined>(undefined);
  const idVideo = prive ? regarde?.video.id : aMonRythme ? maVideo : undefined;
  const [fantomes, setFantomes] = useState<ProcheDevantVideo[]>([]);
  // 🎙️ (lot 2 de « Laisser un mot avec ma figurine », `decouvrir.md` section 38) LA VIDÉO D'AVANT : la télé continue pour
  // tout le monde ; une carte « La suite de la vidéo » reste là, un toucher l'ouvre (ses mots, laisser le mien)
  const [suiteDe, setSuiteDe] = useState<{ id: string; titre: string } | null>(null);
  const [suiteOuverte, setSuiteOuverte] = useState(false);
  const vueSuite = useRef<{ id: string; titre: string; depuis: number } | null>(null);
  const finieAuSalon = useCallback((v: { id: string; titre: string }) => {
    setSuiteOuverte(false);
    setSuiteDe(v);
  }, []);
  // (📷 « tout pour tous » : la ligne du temps et « 💬 Ce qui s'est dit » — tous mes proches qui l'ont vue, et les miennes)
  const [devant, setDevant] = useState<ProcheDevantVideo[]>([]);
  const [miennes, setMiennes] = useState<ReactionVideo[]>([]);
  const [dejaVue, setDejaVue] = useState(false);
  const [dit, setDit] = useState<{ jusqua: number | null } | null>(null);
  const loin = useRef(0);
  const [popsF, setPopsF] = useState<{ id: number; cle: string; e: string; texte?: string }[]>([]);
  // 📷 (le lot V2, `decouvrir.md` section 28.7) MA FIGURINE FAIT MA TÊTE : chez moi, si mes cinq expressions sont prêtes ;
  // la caméra, lue sur le téléphone (rien ne part) ; mes expressions notées à la seconde de la vidéo (source « visage ») —
  // mes amis les verront, rejouées par ma figurine ; et la leur, ici, fait leurs vraies têtes
  const [vivante, setVivante] = useState<FigurineVivante | null>(null);
  const [cameraVoulue, setCameraVoulue] = useState(false);
  const [proposer, setProposer] = useState(false);
  const [exprF, setExprF] = useState<Record<string, ExpressionVisage | null>>({});
  // (📷 21 novembre 2026, « tout pour tous » : chez un proche aussi — l'invité a sa caméra, comme l'hôte)
  useEffect(() => {
    if (!prive) return;
    let fini = false;
    void fetch("/api/direct/tele-du-jour?vivante=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { vivante?: FigurineVivante | null }) => {
        if (fini || !j.vivante) return;
        setVivante(j.vivante);
        const voulue = lireReglage(CLE_CAMERA);
        setCameraVoulue(voulue);
        setProposer(!voulue && !lireReglage(CLE_PROPOSEE));
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [prive]);
  const enCours = useRef<{ e: ExpressionVisage; t: number; debut: number; video: string } | null>(null);
  const noterMaTete = useCallback((e: ExpressionVisage | null) => {
    // (l'expression d'avant finit : notée à sa seconde, avec sa durée ; la nouvelle commence — si la vidéo passe)
    const fin = enCours.current;
    enCours.current = null;
    if (fin) {
      const d = (Date.now() - fin.debut) / 1000;
      if (d >= 0.5) void posterTele({ action: "reagir", seance: salon.id, id: fin.video, t: fin.t, source: "visage", visage: fin.e, d: Math.round(Math.min(6, d) * 10) / 10 });
    }
    const s = teleRef.current;
    if (e && s && !s.pause) enCours.current = { e, t: Math.round(positionSeance(s, Date.now() + (decalage.current ?? 0)) * 10) / 10, debut: Date.now(), video: s.video.id };
  }, [salon.id]);
  const maTete = useMaTete(Boolean(prive && vivante && cameraVoulue), noterMaTete);
  const choisirCamera = (oui: boolean) => {
    poserReglage(CLE_CAMERA, oui);
    poserReglage(CLE_PROPOSEE, true);
    if (oui) poserReglage(CLE_ACCEPTEE, true);
    setCameraVoulue(oui);
    setProposer(false);
  };
  // (📷 la maquette : « 📷 » en haut — la première fois, la carte ; ensuite, un toucher l'allume ou l'éteint)
  const toucherCamera = () => {
    if (cameraVoulue) {
      choisirCamera(false);
      return dire(P.cameraEteinte);
    }
    if (!lireReglage(CLE_ACCEPTEE)) return setProposer(true);
    choisirCamera(true);
    dire(P.cameraAllumee);
  };
  // 👀 (la maquette : « si tes proches regardent en même temps, ta figurine copie ta tête en direct ») LA TÊTE EN DIRECT :
  // la mienne part quand elle change (un mot, au plus une fois par seconde ; redite toutes les 15 s tant qu'elle marche) ;
  // celle des autres arrive avec le pouls, et leur figurine vivante la refait
  const teteVoulue = useRef<string>("off");
  const teteDite = useRef<{ e: string; le: number }>({ e: "off", le: 0 });
  useEffect(() => {
    teteVoulue.current = maTete.etat === "on" ? (maTete.tete.e ?? "neutre") : "off";
  });
  useEffect(() => {
    if (!prive) return;
    const id = window.setInterval(() => {
      const e = teteVoulue.current;
      const dite = teteDite.current;
      if (e === dite.e && (e === "off" || Date.now() - dite.le < 15_000)) return;
      teteDite.current = { e, le: Date.now() };
      void poster({ action: "tete", salon: salon.id, e: e === "neutre" ? null : e });
    }, 1000);
    return () => window.clearInterval(id);
  }, [prive, salon.id]);
  const [tetes, setTetes] = useState<Record<string, ExpressionVisage | null>>({});
  const [vivantesDe, setVivantesDe] = useState<Record<string, FigurineVivante | null>>({});
  const vivantesDemandees = useRef(new Set<string>());
  // (🎆 les grands moments : la figurine vivante de chacun ici, demandée une fois — sa tête de l'émotion, prête d'avance)
  useEffect(() => {
    for (const x of presents) demanderVivante.current(x.q);
  }, [presents]);
  demanderVivante.current = (q: string) => {
    if (vivantesDemandees.current.has(q)) return;
    vivantesDemandees.current.add(q);
    void fetch(`${ROUTE}?salon=${encodeURIComponent(salon.id)}&vivante=${encodeURIComponent(q)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { vivante?: FigurineVivante | null }) => {
        const v = j.vivante ?? null;
        setVivantesDe((x) => ({ ...x, [q]: v }));
        // (ses têtes, chargées d'avance : la bonne apparaît tout de suite)
        if (v) for (const src of Object.values(v.expressions)) if (src) new Image().src = src;
      })
      .catch(() => vivantesDemandees.current.delete(q));
  };
  const vuJusqua = useRef<{ id: string; duree: number; t: number } | null>(null);
  useEffect(() => {
    let fini = false;
    // (🎙️ la précédente, regardée un moment : sa suite, en carte)
    const precedente = vueSuite.current;
    if (precedente && precedente.id !== idVideo && Date.now() - precedente.depuis >= SUITE_APRES_MS) finieAuSalon({ id: precedente.id, titre: precedente.titre });
    vueSuite.current = idVideo && regarde ? { id: idVideo, titre: regarde.video.titre, depuis: Date.now() } : null;
    // (la précédente, vue jusqu'où ? ma télé du jour la note — elle ne reviendra plus)
    const avant = vuJusqua.current;
    if (avant && avant.id !== idVideo && avant.t > 0) void posterTele({ action: "vue", id: avant.id, secondes: Math.round(avant.t), fin: avant.t >= (avant.duree || 1e6) - 3 });
    // (ma télé du jour n'apprend que chez moi : chez un proche, la vidéo n'est pas forcément à ma télé)
    vuJusqua.current = seance?.hote && idVideo && regarde ? { id: idVideo, duree: regarde.video.duree, t: 0 } : null;
    void Promise.resolve()
      .then(() =>
        !idVideo
          ? { proches: [] }
          : prive
            ? fetch(`/api/direct/tele-du-jour?reactions=${encodeURIComponent(idVideo)}&seance=${encodeURIComponent(salon.id)}`, { cache: "no-store" }).then((r) => r.json())
            : // (🛋️ un salon ouvert : ceux qui l'ont vue avant moi, et leurs vraies réactions — rien d'inventé)
              fetch(`${ROUTE}?avant=${encodeURIComponent(idVideo)}&salon=${encodeURIComponent(salon.id)}`, { cache: "no-store" })
                .then((r) => r.json())
                .then((j: { avant?: ProcheDevantVideo[] }) => ({ proches: [], avant: j.avant ?? [] })),
      )
      .then((j: { proches?: ProcheDevantVideo[]; miennes?: ReactionVideo[]; vue?: boolean; avant?: ProcheDevantVideo[] }) => {
        if (fini) return;
        setDevant(j.proches ?? []);
        setFantomes((j.avant ?? j.proches ?? []).filter((p) => p.figurine));
        setMiennes(j.miennes ?? []);
        setDejaVue(Boolean(j.vue));
        loin.current = 0;
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
    // (une autre vidéo : ses amis à elle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idVideo]);
  // (toutes les 400 ms : où en est la vidéo — leurs réactions qui arrivent à leur seconde, et jusqu'où je l'ai vue)
  useEffect(() => {
    if (!idVideo || !fantomes.length) return;
    let avant = -1;
    let n = 0;
    const id = window.setInterval(() => {
      let t: number;
      if (prive) {
        const s = teleRef.current;
        if (!s || s.video.id !== idVideo) return;
        t = positionSeance(s, Date.now() + (decalage.current ?? 0));
      } else {
        // (🛋️ un salon ouvert : où en est MA vidéo)
        const x = maTeleEnCours?.() ?? null;
        if (!x || o.tele.videos[x.i]?.id !== idVideo) return;
        t = x.t;
      }
      // (📷 le lot V2 : leurs vraies têtes, à la seconde — une figurine vivante fait l'expression au lieu d'un émoji)
      const vivantes = fantomes.filter((f) => f.vivante);
      if (vivantes.length) {
        const ex = Object.fromEntries(vivantes.map((f) => [f.cle, expressionA(f.reactions, t)]));
        setExprF((x) => (Object.keys(ex).some((k) => ex[k] !== x[k]) ? ex : x));
      }
      if (avant >= 0 && t > avant && t - avant < 3)
        for (const f of fantomes)
          for (const r of f.reactions)
            if (r.t > avant && r.t <= t && !(r.visage && f.vivante)) {
              // (🎆 lot R2 : son grand moment, à sa seconde — s'il prend la scène, pas de petit émoji en plus)
              const gm = r.visage ? null : momentDeSorte(r.sorte);
              const qui = gm ? cleDuSouvenir.current(f.cle) : null;
              if (gm && qui && lancerMoment.current({ id: `${f.cle}-${r.t}-${r.le}`, cle: qui, m: gm, texte: r.texte ?? null, le: Date.now() })) continue;
              const k = ++n;
              setPopsF((l) => [...l, { id: k, cle: f.cle, e: sorteVideo(r.sorte)?.e ?? REACTIONS_SALON.find((x) => x.cle === r.sorte)?.e ?? "🙂", ...(r.texte ? { texte: r.texte } : {}) }]);
              window.setTimeout(() => setPopsF((l) => l.filter((x) => x.id !== k)), r.texte ? 3200 : 1700);
            }
      avant = t;
    }, 400);
    return () => window.clearInterval(id);
    // (le salon ne change pas de sorte, ni de sélection, une fois entré)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idVideo, fantomes]);
  const teleRef = useRef(regarde);
  useEffect(() => {
    teleRef.current = regarde;
    const v = vuJusqua.current;
    if (v && regarde && regarde.video.id === v.id) v.t = Math.max(v.t, positionSeance(regarde, Date.now() + (decalage.current ?? 0)));
  });
  // 🎞️ (la télé de l'hôte vient de changer : je garde ma vidéo s'il la quitte ; ensemble s'il la rejoint au même moment)
  const suivreHote = useRef((avant: TeleSeance | null, neuf: TeleSeance | null) => void [avant, neuf]);
  useEffect(() => {
    suivreHote.current = (avant, neuf) => {
      if (!gardee || gardeeFinie || !seance) return;
      const ms = Date.now() + (decalage.current ?? 0);
      if (!aPart && avant?.video.id === gardee.id && neuf && neuf.video.id !== gardee.id) {
        const t = positionSeance(avant, ms);
        setAPart({ video: gardee, depart: ms - t * 1000, ...(avant.pause !== undefined ? { pause: avant.pause } : {}), n: avant.n + 1000 });
        dire(P.tuGardes(seance.prenom), 5200);
      } else if (aPart && neuf?.video.id === aPart.video.id && Math.abs(positionSeance(neuf, ms) - positionSeance(aPart, ms)) < 4) {
        setAPart(null);
        dire(P.ensemble(seance.prenom), 4200);
      }
    };
  });
  const rejoindre = () => {
    setAPart(null);
    if (seance) dire(P.ensemble(seance.prenom), 4200);
  };
  const finDeMaVideo = () => {
    setGardeeFinie(true);
    setAPart(null);
    if (seance) dire(P.tuRejoins(seance.prenom), 5200);
  };
  // (je pars : la vidéo du moment, vue jusqu'où)
  useEffect(() => {
    const partir = () => {
      const v = vuJusqua.current;
      if (v && v.t > 0) navigator.sendBeacon?.("/api/direct/tele-du-jour", new Blob([JSON.stringify({ action: "vue", id: v.id, secondes: Math.round(v.t), fin: v.t >= (v.duree || 1e6) - 3 })], { type: "application/json" }));
    };
    window.addEventListener("pagehide", partir);
    return () => window.removeEventListener("pagehide", partir);
  }, []);
  const hoteRef = useRef(tele);
  useEffect(() => {
    hoteRef.current = tele;
  });
  const moiArrive = o.presents.find((p) => p.q === o.moi)?.arrive ?? 0;
  const etatRef = useRef({ presents, caches, onDehors, onExclu });
  useEffect(() => {
    etatRef.current = { presents, caches, onDehors, onExclu };
  });

  useLayoutEffect(() => {
    const el = boite.current;
    if (!el) return;
    const mesurer = () => {
      setL(el.clientWidth);
      setOrdinateur(window.innerWidth >= 1000);
      setHEcran(window.innerHeight);
    };
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    window.addEventListener("resize", mesurer);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", mesurer);
    };
  }, []);

  const dire = useCallback((t: string, ms = 3600) => {
    setNote(t);
    window.setTimeout(() => setNote((x) => (x === t ? "" : x)), ms);
  }, []);
  // ✨ (22 novembre 2026, le propriétaire : « quand je clique, j'ai l'impression que rien ne se produit… pas d'effet wow »)
  const sansMouvement = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  /** Ma réaction part du bouton (il bondit, une onde), vole jusqu'à ma figurine et y éclate en petites copies. */
  function jaillir(e: string, bouton: HTMLElement) {
    try {
      navigator.vibrate?.(18);
    } catch {
      /* (pas de vibreur) */
    }
    bouton.classList.remove("tape");
    void bouton.offsetWidth;
    bouton.classList.add("tape");
    const fig = boite.current?.querySelector<HTMLElement>(".so-fig.moi");
    if (sansMouvement() || !fig || typeof document.body.animate !== "function") return;
    const a = bouton.getBoundingClientRect();
    const b = fig.getBoundingClientRect();
    const [x0, y0] = [a.left + a.width / 2, a.top + a.height / 2];
    const [x1, y1] = [b.left + b.width / 2, b.top + b.height * 0.22];
    const [dx, dy] = [x1 - x0, y1 - y0];
    const vol = document.createElement("span");
    vol.className = "so-jaillit";
    vol.dataset.jaillit = e;
    vol.textContent = e;
    Object.assign(vol.style, { left: `${x0}px`, top: `${y0}px` });
    document.body.append(vol);
    const fin = () => vol.remove();
    vol
      .animate(
        [
          { transform: "translate(-50%,-50%) scale(.8)" },
          { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 70}px)) scale(1.9)`, offset: 0.55 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(2.3)` },
        ],
        { duration: 620, easing: "cubic-bezier(.3,.7,.4,1)" },
      )
      .finished.then(() => {
        fin();
        for (let k = 0; k < 9; k++) {
          const p = document.createElement("span");
          p.className = "so-jaillit petit";
          p.textContent = e;
          Object.assign(p.style, { left: `${x1}px`, top: `${y1}px` });
          document.body.append(p);
          const ang = (k / 9) * Math.PI * 2 + Math.random() * 0.5;
          const r = 46 + Math.random() * 44;
          p.animate(
            [
              { transform: "translate(-50%,-50%) scale(.5)", opacity: 1 },
              { transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r - 18}px)) scale(1.05)`, opacity: 0 },
            ],
            { duration: 780, easing: "cubic-bezier(.2,.8,.3,1)" },
          ).finished.then(
            () => p.remove(),
            () => p.remove(),
          );
        }
        fig.animate([{ transform: "translateX(-50%) scale(1)" }, { transform: "translateX(-50%) scale(1.09)" }, { transform: "translateX(-50%) scale(1)" }], { duration: 400, easing: "ease-out" });
      }, fin);
  }
  /** 📷 Ma figurine s'illumine (la caméra s'allume : elle va faire ma tête). */
  function briller() {
    const fig = boite.current?.querySelector<HTMLElement>(".so-fig.moi");
    if (!fig) return;
    fig.classList.remove("brille");
    void fig.offsetWidth;
    fig.classList.add("brille");
    window.setTimeout(() => fig.classList.remove("brille"), 1300);
  }
  useEffect(() => {
    const id = window.setTimeout(() => setNote((x) => (x === P.bienvenue || x === P.seuls || x.startsWith("Le premier") ? "" : x)), 4200);
    const id2 = window.setTimeout(() => setIndice(false), 9000);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(id2);
    };
  }, []);

  // ─── ce qui se passe dans la pièce : une bulle, une réaction qui saute, un geste qui vole ───
  const jouer = useCallback((m: MessageSalon) => {
    if (etatRef.current.caches.includes(m.de)) return;
    if (m.sorte === "texte" && m.texte) ecritsAvant.current.set(m.de, { t: m.texte, le: Date.now() });
    // (🎆 une réaction : son grand moment, si la scène est libre — sinon, comme avant, elle saute au-dessus de sa tête)
    let gm = m.sorte === "reaction" ? momentDeReaction(m.cle) : null;
    // 📺 (27 novembre 2026 : chacun sa vidéo) la réaction d'un autre, à la seconde où il en était : je la vois quand j'en
    // suis là (en grand) ; déjà passée, ou une autre vidéo que la mienne : sur place, en petit
    if (aMonRythme && m.sorte === "reaction" && m.ou && m.de !== moiRef.current) {
      const ici = maTeleEnCours?.() ?? null;
      const v = ici ? o.tele.videos[ici.i] : undefined;
      const dans = ici && v && v.id === m.ou.video ? m.ou.t - ici.t : null;
      if (dans !== null && dans > 0.8 && dans < 1800) {
        window.setTimeout(() => jouerRef.current(m), Math.min(dans, 30) * 1000);
        return;
      }
      if (dans === null || dans < -3) gm = null;
    }
    if (gm) {
      const avant = ecritsAvant.current.get(m.de);
      const ecrit = avant && Date.now() - avant.le < GRAND_MOMENT.texteAvant ? avant.t : null;
      // (ma propre réaction, déjà jouée tout de suite sur mon téléphone : son écho ne la rejoue pas)
      const locale = m.de === moiRef.current ? mesLocales.current.get(m.cle ?? "") : undefined;
      if (locale && Date.now() - locale < 6000) return;
      if (lancerMoment.current({ id: m.id, cle: m.de, m: gm, texte: ecrit, le: Date.now(), n: m.n })) return;
    }
    const fin = Date.now() + (m.sorte === "texte" ? BULLE_MS : 2200);
    const e = m.sorte === "reaction" ? (REACTIONS_SALON.find((r) => r.cle === m.cle)?.e ?? REACTIONS_MUSIQUE.find((r) => r.cle === m.cle)?.e) : m.sorte === "geste" ? GESTES_SALON.find((g) => g.cle === m.cle)?.e : "";
    // (🎵 💃 sa figurine danse, 🎶 elle chante — quelques secondes, chez tout le monde)
    if (m.sorte === "reaction" && (m.cle === "danse" || m.cle === "chante")) {
      const cle = m.cle;
      setDansent((d) => ({ ...d, [m.de]: cle }));
      window.setTimeout(() => setDansent((d) => (d[m.de] === cle ? Object.fromEntries(Object.entries(d).filter(([q]) => q !== m.de)) : d)), 3600);
    }
    const a: Anime =
      m.sorte === "texte"
        ? { id: m.id, q: m.de, sorte: "bulle", texte: m.texte ?? "", fin }
        : m.sorte === "geste" && m.a
          ? { id: m.id, q: m.de, sorte: "vol", texte: e ?? "👋", a: m.a, fin }
          : { id: m.id, q: m.de, sorte: "pop", texte: e ?? "😂", fin };
    setAnims((l) => [...l.filter((x) => !(x.sorte === "bulle" && a.sorte === "bulle" && x.q === a.q)), a].slice(-24));
    window.setTimeout(() => setAnims((l) => l.filter((x) => x.id !== a.id)), fin - Date.now() + 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const jouerRef = useRef(jouer);
  jouerRef.current = jouer;
  const recevoir = useCallback(
    (l: MessageSalon[], animer: boolean) => {
      const neufs = l.filter((m) => !vus.current.has(m.id));
      if (!neufs.length) return;
      for (const m of neufs) {
        vus.current.add(m.id);
        dernier.current = Math.max(dernier.current, m.le);
        if (animer) jouer(m);
      }
      setMessages((x) => [...x, ...neufs].slice(-120));
    },
    [jouer],
  );

  // ─── 📡 (lot S5) le canal du salon : un ping, et l'on relit tout de suite ; branché, toutes les 12 s seulement ───
  const [canal, setCanal] = useState<string | undefined>(undefined);
  const battreRef = useRef<(() => void) | null>(null);
  const brancheRef = useRef(false);
  const branche = useCanalDirect(canal, () => battreRef.current?.());
  useEffect(() => {
    brancheRef.current = branche;
  }, [branche]);

  // ─── 💓 le pouls ───
  useEffect(() => {
    let fini = false;
    let attente = false;
    let dernierPouls = 0;
    const battre = async () => {
      if (fini || attente || document.visibilityState === "hidden") return;
      attente = true;
      dernierPouls = Date.now();
      const connus = etatRef.current.presents.map((p) => p.q).join(",");
      const r = await fetch(`${ROUTE}?salon=${encodeURIComponent(salon.id)}&depuis=${dernier.current}&connus=${encodeURIComponent(connus)}`, { cache: "no-store" }).catch(() => null);
      attente = false;
      const j = (await r?.json().catch(() => null)) as { pouls?: PoulsSalonOuvert } | null;
      const p = j?.pouls;
      if (fini || !p) return;
      decalage.current = p.maintenant - Date.now();
      if (p.canal) setCanal(p.canal);
      if (p.exclu) return etatRef.current.onExclu();
      if (p.dehors) return etatRef.current.onDehors();
      // (🚪 l'entrée au salon : ceux qui viennent d'arriver font leur entrée — pas ceux déjà là quand je suis entré)
      const connusAvant = new Set(etatRef.current.presents.map((x) => x.q));
      for (const x of p.nouveaux) if (!connusAvant.has(x.q) && x.q !== moiRef.current && p.maintenant - x.arrive < ENTREE_FRAICHE_MS) accueillirRef.current(x.q);
      setPresents((l) => {
        const ici = new Set(p.ici);
        const garde = l.filter((x) => ici.has(x.q));
        const neufs = p.nouveaux.filter((x) => !garde.some((y) => y.q === x.q));
        return [...garde, ...neufs];
      });
      recevoir(p.messages, true);
      if (p.dorment) setDorment(p.dorment);
      // (🙋 le jeu du salon : mon vote, s'il n'est pas encore revenu du serveur, reste affiché)
      if (p.jeu !== undefined) setJeu((avant) => (p.jeu && avant?.id === p.jeu.id ? { ...p.jeu, votes: { ...avant.votes, ...p.jeu.votes } } : (p.jeu ?? null)));
      setDemandesRejoindre(p.rejoindre ?? []);
      // (🎬 la télé de la séance : ce que l'hôte vient de faire)
      if (p.seance !== undefined) {
        const avant = hoteRef.current;
        const neuf = p.seance && (p.seance.n !== avant?.n || p.seance.video.id !== avant?.video.id) ? p.seance : (avant ?? p.seance ?? null);
        setTele(neuf);
        if (neuf !== avant) suivreHote.current(avant, neuf);
      }
      setSouvenir(p.souvenir ?? "");
      // (🎵 la platine à l'heure ; un morceau proposé vient de finir : « C'était le choix de Léa », quelques secondes)
      if (p.platine) {
        setPlatine(p.platine);
        const d = p.platine.dernier;
        if (d && d.fin > finVue.current) {
          finVue.current = d.fin;
          if (d.q !== moiRef.current && p.maintenant - d.fin < 20_000) {
            setCetait({ q: d.q, prenom: d.prenom });
            window.clearTimeout(cetaitMinuteur.current);
            cetaitMinuteur.current = window.setTimeout(() => setCetait(null), 9000);
          }
        }
      }
      // (👀 la tête de chacun, en ce moment ; sa figurine vivante, demandée une fois)
      setTetes(p.tetes ?? {});
      for (const q of Object.keys(p.tetes ?? {})) demanderVivante.current(q);
    };
    battreRef.current = () => void battre();
    const id = window.setInterval(() => {
      if (brancheRef.current && Date.now() - dernierPouls < RELIRE_BRANCHE_MS) return;
      void battre();
    }, POULS_MS);
    // (quitter la page : sa place se libère tout de suite — pas au simple remontage de l'écran)
    const partir = () => sortir(salon.id);
    window.addEventListener("pagehide", partir);
    return () => {
      fini = true;
      battreRef.current = null;
      window.clearInterval(id);
      window.removeEventListener("pagehide", partir);
    };
  }, [salon.id, recevoir]);

  // ─── 🎵 (le lot M1) la platine : ❤️ un morceau de la file, retirer le sien ───
  async function actionMorceau(corps: Record<string, unknown>) {
    const r = await poster({ salon: salon.id, ...corps });
    if (r.ok && r.j.platine) setPlatine(r.j.platine as PlatineVue);
    else if (!r.ok) dire(String(r.j.error || "Ça n’a pas marché. Réessaie."));
  }

  // ─── 🙋 (lot F3) lui faire une place (l'invitation habituelle), ou laisser sa demande ───
  async function repondreRejoindre(d: DemandeRejoindre, oui: boolean) {
    setDemandesRejoindre((l) => l.filter((x) => x.cle !== d.cle));
    const r = await poster(oui ? { action: "inviter", cles: [d.cle] } : { action: "laisser-demande", cle: d.cle });
    if (!r.ok) return dire(String(r.j.error || "Ça n’a pas marché. Réessaie."));
    if (oui) dire(P.entre(d.prenom), 5200);
  }
  // ─── 🚪 (26 novembre 2026, `decouvrir.md` section 39) L'ENTRÉE AU SALON, DISCRÈTE ───
  // Le propriétaire : « l'expérience lorsque la figurine entre dans un salon doit être plus forte », puis « les gens
  // regardent la vidéo, donc fais pas non plus trop déranger ». Sa figurine arrive par le bord, le long du bas de la pièce,
  // et s'assoit (1,5 s ; rien devant la télé, le son de la vidéo jamais coupé) ; sa pancarte brille un instant ; les autres
  // tournent la tête vers elle, moins d'une seconde. Son bonjour (sa voix) ne se joue tout seul qu'entre deux vidéos (ou
  // la télé en pause) ; sinon sa bouche le dit en silence et une bulle 🔊 attend, à toucher. Un de mes proches : un check
  // ✋ d'un fauteuil à l'autre — chez nous deux seulement.
  const [entrees, setEntrees] = useState<string[]>([]);
  const [eclats, setEclats] = useState<string[]>([]);
  const [regards, setRegards] = useState<Record<string, "g" | "d">>({});
  const [muettes, setMuettes] = useState<string[]>([]);
  const [sons, setSons] = useState<string[]>([]);
  const posRef = useRef<(q: string) => { x: number; y: number; h: number } | null>(() => null);
  const pendant = (set: React.Dispatch<React.SetStateAction<string[]>>, q: string, ms: number) => {
    set((l) => (l.includes(q) ? l : [...l, q]));
    window.setTimeout(() => set((l) => l.filter((x) => x !== q)), ms);
  };
  /** Son bonjour peut-il se jouer tout seul ? Seulement si la télé ne dit rien : entre deux vidéos, ou en pause. */
  const bonjourPermis = () => {
    const ms = Date.now() + (decalage.current ?? 0);
    if (prive) {
      const t = teleRef.current;
      return !t || t.pause !== undefined;
    }
    if (musique && platine?.enCours) return false;
    const pos = ouEnEst(ms);
    if (!pos) return true;
    const duree = o.tele.videos[pos.i]?.duree ?? 0;
    return pos.t < ENTRE_DEUX_APRES_S || duree - pos.t < ENTRE_DEUX_AVANT_S;
  };
  const assis = (q: string) => {
    const l = etatRef.current.presents;
    const p = l.find((x) => x.q === q);
    if (!p) return;
    const moi = q === moiRef.current;
    const cachees = etatRef.current.caches;
    if (p.pancarte) pendant(setEclats, q, ECLAT_MS);
    // (👯 mes proches : celui qui arrive, s'il l'est ; si c'est moi qui arrive, ceux qui sont là — trois au plus)
    const proches = moi ? l.filter((x) => x.proche && x.q !== q && !cachees.includes(x.q)).slice(0, 3).map((x) => x.q) : p.proche ? [moiRef.current] : [];
    const ici = posRef.current(q);
    if (ici && !sansMouvement()) {
      const r: Record<string, "g" | "d"> = {};
      for (const x of l) {
        if (x.q === q || cachees.includes(x.q)) continue;
        const la = posRef.current(x.q);
        if (la) r[x.q] = ici.x < la.x ? "g" : "d";
      }
      const vers = proches[0] ? posRef.current(proches[0]) : null;
      if (vers) r[q] = vers.x < ici.x ? "g" : "d";
      setRegards(r);
      window.setTimeout(() => setRegards({}), proches.length ? REGARD_PROCHE_MS : REGARD_MS);
    }
    proches.forEach((a, i) =>
      window.setTimeout(() => {
        const fin = Date.now() + 1400;
        const anim: Anime = { id: `check-${q}-${a}-${fin}`, q, sorte: "vol", texte: "✋", a, fin };
        setAnims((x) => [...x, anim].slice(-24));
        window.setTimeout(() => setAnims((x) => x.filter((y) => y.id !== anim.id)), 1450);
      }, 150 + i * 350),
    );
    // (🎙️ jamais le mien chez moi ; chez les autres : tout seul entre deux vidéos, sinon en silence et 🔊 à toucher)
    if (moi || !p.bonjour) return;
    if (bonjourPermis()) jouerBonjour(p.bonjour);
    else {
      if (p.tete?.parle) pendant(setMuettes, q, MUETTE_MS);
      pendant(setSons, q, SON_MS);
    }
  };
  const accueillirRef = useRef((q: string) => void q);
  useEffect(() => {
    accueillirRef.current = (q: string) => {
      if (etatRef.current.caches.includes(q)) return;
      const calme = sansMouvement();
      if (!calme) pendant(setEntrees, q, ENTREE_MS);
      window.setTimeout(() => assis(q), calme ? 60 : ENTREE_MS);
    };
  });
  // (moi, qui viens d'entrer : mon entrée — pas quand je recharge la page, ma place gardée)
  useEffect(() => {
    if (Date.now() + (decalage.current ?? 0) - moiArrive < ENTREE_FRAICHE_MOI_MS) accueillirRef.current(o.moi);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── 👋 (lot F3) faire signe, d'un toucher, à celui qui vient d'arriver ───
  async function faireSigne(q: string) {
    setSignes((l) => [...l, q]);
    if (!(await envoyer({ sorte: "geste", cle: "coucou", a: q }))) setSignes((l) => l.filter((x) => x !== q));
  }

  // ─── ✍️ écrire, réagir, un geste ───
  async function envoyer(corps: Record<string, unknown>, sansAttendre = false) {
    // (🎆 une réaction : les boutons restent touchables pendant l'envoi — ×2 ×3 se touchent vite)
    if (!sansAttendre) setOccupe(true);
    // (⏪ le rattrapage, lot T1 : où en est la vidéo — une séance garde chaque réaction à sa seconde)
    const ou = corps.sorte === "reaction" || corps.sorte === "texte" ? ouEnEstLaTele() : null;
    const r = await poster({ action: "ecrire", salon: salon.id, ...corps, ...(ou ? { ou } : {}) });
    if (!sansAttendre) setOccupe(false);
    if (!r.ok) {
      if (r.j.refus) setRefus(String(r.j.error));
      else dire(String(r.j.error || "Ça n’a pas marché. Réessaie."));
      return false;
    }
    const m = r.j.message as MessageSalon | undefined;
    if (m) recevoir([m], true);
    return true;
  }
  async function ecrire(ev: React.FormEvent) {
    ev.preventDefault();
    const t = texte.trim();
    if (!t) return;
    // (le téléphone prévient avant d'envoyer ; le serveur refuse quoi qu'il arrive — entre proches, rien n'est relu)
    const r = prive ? null : refusDuMessage(t);
    if (r) {
      setRefus(P.refus(r));
      window.setTimeout(() => setRefus(""), 4500);
      return;
    }
    setRefus("");
    // (👥 discussions des vidéos, lot A6 : au salon d'un groupe, la vidéo qui passe — le mot va aussi dans le cercle du
    // groupe ; jamais dans 🌍, pas de bouton « sous la vidéo » ici)
    const auGroupe = salon.id.startsWith("groupe-");
    const videoDuGroupe = auGroupe && !prive ? videoQuiPasse() : null;
    if (await envoyer({ sorte: "texte", texte: t, ...(videoDuGroupe ? { video: videoDuGroupe } : {}) })) {
      setTexte("");
      // (🌍 dans un salon ouvert, pendant une vidéo : « Le laisser sous la vidéo », dix secondes)
      const vid = prive || auGroupe ? null : videoQuiPasse();
      if (vid) {
        const x = { texte: t, video: vid };
        setSousVideo(x);
        window.setTimeout(() => setSousVideo((y) => (y && y.texte === x.texte && !y.accord && !y.fait ? null : y)), 10_000);
      }
    }
  }
  async function laisserSousLaVideo(avecAccord: boolean) {
    const x = sousVideo;
    if (!x) return;
    if (!avecAccord && !accordDonne()) return setSousVideo({ ...x, accord: true });
    const r = await fetch("/api/direct/discussion-video", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "publier", id: x.video, texte: x.texte, accord: true, salon: salon.id }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { error?: string };
    if (!r?.ok) {
      setSousVideo(null);
      return dire(String(j.error || "Ça n’a pas marché. Réessaie."));
    }
    donnerAccord();
    setSousVideo({ ...x, accord: false, fait: true });
    window.setTimeout(() => setSousVideo((y) => (y?.fait ? null : y)), 6000);
  }

  async function ouvrirConversation() {
    setConversation([]);
    const r = await fetch(`${ROUTE}?conversation=${encodeURIComponent(salon.id)}`, { cache: "no-store" }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { messages?: MessageSalon[] } | null;
    setConversation(j?.messages ?? messages);
  }
  async function cacher(p: PresentSalon) {
    const r = await poster({ action: "ne-plus-voir", q: p.q });
    setFiche(null);
    if (r.ok) {
      setCaches((r.j.caches as string[]) ?? [...caches, p.q]);
      dire(P.nePlusVu(p.prenom));
    }
  }
  // ─── 💬 CE QUI S'EST DIT, ⏱ LA LIGNE DU TEMPS, 🎙️ LA VOIX À LA SECONDE (« tout pour tous », section 34) ───
  const ouJenSuis = () => (regarde ? positionSeance(regarde, Date.now() + (decalage.current ?? 0)) : 0);
  async function ouvrirDit() {
    const id = regarde?.video.id;
    if (!id) return;
    // (relu en l'ouvrant : un vocal laissé à l'instant y est ; ce qui vient plus loin reste caché — sauf déjà vue)
    const j = (await fetch(`/api/direct/tele-du-jour?reactions=${encodeURIComponent(id)}&seance=${encodeURIComponent(salon.id)}`, { cache: "no-store" })
      .then((r) => r.json())
      .catch(() => null)) as { proches?: ProcheDevantVideo[]; miennes?: ReactionVideo[]; vue?: boolean } | null;
    if (j?.proches) setDevant(j.proches);
    if (j?.miennes) setMiennes(j.miennes);
    const vue = Boolean(j?.vue ?? dejaVue);
    setDit({ jusqua: vue ? null : Math.max(loin.current, ouJenSuis()) });
  }
  /** (toucher une ligne : on revoit le moment, deux secondes avant — seul sur sa vidéo, chez soi ; sinon pour tous) */
  async function revoirMoment(t: number) {
    setDit(null);
    const a = Math.max(0, t - 2);
    const ms = Date.now() + (decalage.current ?? 0);
    if (aPart) return setAPart((s) => (s ? { ...s, depart: ms - a * 1000, ...(s.pause !== undefined ? { pause: a } : {}), n: s.n + 1 } : s));
    const r = await poster({ action: "tele", salon: salon.id, quoi: "aller", t: a });
    if (r.ok && r.j.seance) setTele(r.j.seance as TeleSeance);
    else if (!r.ok) dire(String(r.j.error || "Ça n’a pas marché. Réessaie."));
  }
  const tTexte = useRef<HTMLSpanElement>(null);
  const rempli = useRef<HTMLDivElement>(null);
  const bas = useRef<HTMLElement>(null);
  const [hauteurLibre, setHauteurLibre] = useState<number | null>(null);
  useEffect(() => {
    if (!prive) return;
    const mesurer = () => {
      const piece = boite.current?.querySelector<HTMLElement>(".so-piece");
      const b = bas.current;
      if (!piece || !b || window.innerWidth >= 1000) return setHauteurLibre(null);
      const haut = piece.getBoundingClientRect().top + window.scrollY;
      setHauteurLibre(Math.round(window.innerHeight - haut - b.offsetHeight - 20));
    };
    mesurer();
    const ro = new ResizeObserver(mesurer);
    if (bas.current) ro.observe(bas.current);
    if (boite.current) ro.observe(boite.current);
    window.addEventListener("resize", mesurer);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", mesurer);
    };
  }, [prive, L]);
  const [ditJusqua, setDitJusqua] = useState(0);
  // (💬 22 novembre 2026, le propriétaire : « la barre "Ce qui s'est dit" est trop discrète, mal positionnée » — une bande
  // sous la télé, avec le dernier mot dit jusqu'où on en est ; la suite reste cachée)
  const dernierDit = (() => {
    const l = ceQuiSestDit(devant, miennes, { moi: PR.toi, jusqua: dejaVue ? null : ditJusqua }).lignes;
    return l.length ? l[l.length - 1] : null;
  })();
  const nDit = devant.reduce((n, p) => n + p.reactions.filter((r) => r.source !== "implicite").length, 0) + miennes.filter((r) => r.source !== "implicite").length;
  // (toutes les demi-secondes : où en est la vidéo, sur la ligne ; jusqu'où je l'ai vue — « Ce qui s'est dit » cache la suite)
  useEffect(() => {
    if (!prive) return;
    const id = window.setInterval(() => {
      const s = teleRef.current;
      if (!s) return;
      const t = positionSeance(s, Date.now() + (decalage.current ?? 0));
      loin.current = Math.max(loin.current, t);
      // (💬 le dernier mot dit, sous la télé : il suit la vidéo, toutes les deux secondes)
      setDitJusqua((v) => (Math.abs(Math.max(loin.current, t) - v) >= 2 ? Math.max(loin.current, t) : v));
      if (tTexte.current) tTexte.current.textContent = seconde(t);
      if (rempli.current) rempli.current.style.width = `${s.video.duree > 0 ? Math.min(100, (t / s.video.duree) * 100) : 0}%`;
    }, 500);
    return () => window.clearInterval(id);
  }, [prive]);
  const audio = useRef<HTMLAudioElement | null>(null);
  function ecouter(url?: string) {
    if (!url) return;
    audio.current?.pause();
    const a = new Audio(url);
    audio.current = a;
    void a.play().catch(() => undefined);
  }
  const micro = useRef<{ t: number; id: string } | null>(null);
  function debutMicro() {
    micro.current = regarde ? { t: Math.round(ouJenSuis() * 10) / 10, id: regarde.video.id } : null;
    setNote(PR.tuParles);
  }
  async function finMicro(f: FinMicro) {
    const m = micro.current;
    micro.current = null;
    setNote((x) => (x === PR.tuParles ? "" : x));
    if (!("vocal" in f)) {
      if ("court" in f) dire(PR.court);
      else if ("erreur" in f) dire(f.erreur);
      return;
    }
    if (!m) return dire(PR.pasIci);
    jouer({ id: `local-voix-${Date.now()}`, de: o.moi, prenom: "", le: Date.now(), sorte: "texte", texte: PR.unVocal });
    const son = await new Promise<string>((ok) => {
      const lf = new FileReader();
      lf.onload = () => ok(String(lf.result));
      lf.onerror = () => ok("");
      lf.readAsDataURL(f.vocal.blob);
    });
    const r = await fetch("/api/direct/tele-du-jour", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "vocal", seance: salon.id, id: m.id, t: m.t, son, duree: f.vocal.duree }) })
      .then(async (x) => ({ ok: x.ok, j: (await x.json().catch(() => ({}))) as { error?: string; reaction?: ReactionVideo } }))
      .catch(() => ({ ok: false, j: { error: "Pas de réseau : réessaie dans un instant." } as { error?: string; reaction?: ReactionVideo } }));
    if (!r.ok) return dire(r.j.error || "Ton vocal n’est pas parti. Réessaie dans un instant.");
    const rv = r.j.reaction;
    if (rv) setMiennes((l) => [...l, rv].sort((a, b) => a.t - b.t));
    dire(PR.vocalNote(m.t, devant.map((x) => x.prenom)), 5200);
    // (ensemble : ceux qui sont là le voient — il est dans « Ce qui s'est dit »)
    if (!aPart && presents.length > 1) void envoyer({ sorte: "texte", texte: P.vocalSalon(seconde(m.t)) });
  }

  // ─── 🗄️ ❤️ l'étagère du salon ; 👯 ajouter en proche (lot D5) ───
  async function aimer(id: string) {
    if (prive || aimes.includes(id)) return;
    setAimes((l) => [...l, id]);
    const r = await poster({ action: "aimer", salon: salon.id, message: id });
    if (!r.ok) {
      setAimes((l) => l.filter((x) => x !== id));
      return dire(String(r.j.error || "Ça n’a pas marché. Réessaie."));
    }
    dire(r.j.etagere ? P.surEtagere : P.aime, r.j.etagere ? 4200 : 2000);
  }
  async function ouvrirEtagere() {
    setEtagere([]);
    const r = await fetch(`${ROUTE}?etagere=${encodeURIComponent(salon.id)}`, { cache: "no-store" }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { moments?: MomentSalon[] } | null;
    setEtagere(j?.moments ?? []);
  }
  async function garder(m: MomentSalon) {
    const r = await poster({ action: "garder", salon: salon.id, moment: m.id });
    dire(r.ok ? P.garde : String(r.j.error || "Ça n’a pas marché. Réessaie."));
  }
  // ─── 🙋 les jeux du salon ───
  /** La vidéo qui passe à ma télé (le jeu porte sur elle). */
  const videoQuiPasse = (): string | null => {
    if (prive) return (aPart ?? tele)?.video.id ?? null;
    const pos = ouEnEst(Date.now() + (decalage.current ?? 0));
    return pos ? (o.tele.videos[pos.i]?.id ?? null) : null;
  };
  // (l'heure du serveur, deux fois par seconde tant qu'un jeu est là : vote, résultat, puis la carte s'en va)
  useEffect(() => {
    if (!jeu) return;
    const tic = () => {
      const ms = Date.now() + (decalage.current ?? 0);
      setHeureJeu(ms);
      if (etapeDuJeu(jeu, ms) === "fini") setJeu(null);
    };
    tic();
    const t = window.setInterval(tic, 500);
    return () => window.clearInterval(t);
  }, [jeu, decalage]);
  /** 📸 La vidéo qui passe et sa seconde, à cet instant (la platine du salon de la musique d'abord). */
  const videoEtSeconde = (): { video: { id: string; titre: string }; t: number } | null => {
    const ms = Date.now() + (decalage.current ?? 0);
    if (prive) {
      const s = aPart ?? tele;
      return s ? { video: { id: s.video.id, titre: s.video.titre }, t: positionSeance(s, ms) } : null;
    }
    if (musique && platine?.enCours) return { video: { id: platine.enCours.video.id, titre: platine.enCours.video.titre }, t: Math.max(0, (ms - platine.enCours.depart) / 1000) };
    const pos = ouEnEst(ms);
    const v = pos ? o.tele.videos[pos.i] : undefined;
    return v && pos ? { video: { id: v.id, titre: v.titre }, t: pos.t } : null;
  };
  quandMonMoment.current = (m: Moment, mot: string) => {
    const x = videoEtSeconde();
    if (!x) return;
    const n = Date.now();
    const neuve: DemandeEnvoi = { ...x, t: Math.round(x.t * 10) / 10, e: m.cle, ...(mot ? { mot } : {}) };
    // (⚡ audit UX, lot 4 : l'image se prépare dès maintenant, pendant mon grand moment — touchée encore (×2 ×3), la même)
    const avant = preparation.current;
    const envoi: Envoi = avant && memeMoment(avant.demande, neuve) ? avant : { demande: neuve, brouillon: preparerMoment(neuve) };
    preparation.current = envoi;
    // (maquette « Salon et réactions », validée le 27/11 : « je ne vois même pas ma réaction ») rien par-dessus pendant
    // mon grand moment ; la pastille arrive à la fin — tapé vite (×2 ×3) : une seule, à la fin du dernier
    setPastille(null);
    window.clearTimeout(pastilleMinuteur.current);
    pastilleMinuteur.current = window.setTimeout(() => {
      setPastille({ n, m, envoi });
      pastilleMinuteur.current = window.setTimeout(() => setPastille((p) => (p?.n === n ? null : p)), MOMENT_PARTAGE.pastille);
    }, GRAND_MOMENT.ms);
  };
  useEffect(() => () => window.clearTimeout(pastilleMinuteur.current), []);
  /** ⏪ (le rattrapage) La vidéo qui passe à ma télé, et sa seconde. */
  const ouEnEstLaTele = (): { video: string; t: number } | null => {
    const x = videoEtSeconde();
    return x ? { video: x.video.id, t: Math.round(x.t * 10) / 10 } : null;
  };
  /** 🎯 Les secondes qui restent à la vidéo qui passe (0 : on ne sait pas). */
  const resteVideo = (): number => {
    const ms = Date.now() + (decalage.current ?? 0);
    if (prive) {
      const s = aPart ?? tele;
      return s && s.video.duree ? Math.max(0, Math.floor(s.video.duree - positionSeance(s, ms))) : 0;
    }
    const pos = ouEnEst(ms);
    return pos ? Math.max(0, Math.floor((o.tele.videos[pos.i]?.duree ?? 0) - pos.t)) : 0;
  };
  async function lancerLeDefi(a: string, texte: string, quand: number | "fin"): Promise<string | null> {
    const video = videoQuiPasse();
    if (!video) return PJ.pasDeVideo;
    const r = await poster({ action: "jeu", salon: salon.id, sorte: "defi", a, texte, video, quand, reste: resteVideo() });
    if (!r.ok) return String(r.j.error || "Ça n’a pas marché. Réessaie.");
    setJeu((r.j.jeu as JeuVu) ?? null);
    setLancerDefi(null);
    return null;
  }
  async function pasMaintenant() {
    if (!jeu) return;
    const r = await poster({ action: "pas-maintenant-defi", salon: salon.id, jeu: jeu.id });
    if (!r.ok) dire(String(r.j.error || "Ça n’a pas marché. Réessaie."), 3600);
    else {
      const ms = Date.now() + (decalage.current ?? 0);
      setJeu((j) => (j ? { ...j, pasMaintenant: true, fin: ms, finVerite: ms } : j));
    }
  }
  async function temoigner(v: "oui" | "non") {
    if (!jeu) return;
    const id = jeu.id;
    setJeu((j) => (j && j.id === id ? { ...j, temoins: { ...(j.temoins ?? {}), [o.moi]: v } } : j));
    const r = await poster({ action: "temoigner", salon: salon.id, jeu: id, v });
    if (!r.ok) dire(String(r.j.error || "Ça n’a pas marché. Réessaie."), 3600);
  }
  async function lancerAccord(texte: string): Promise<string | null> {
    const video = videoQuiPasse();
    if (!video) return PJ.pasDeVideo;
    const r = await poster({ action: "jeu", salon: salon.id, sorte: "accord", texte, video });
    if (!r.ok) return String(r.j.error || "Ça n’a pas marché. Réessaie.");
    setJeu((r.j.jeu as JeuVu) ?? null);
    setLancerJeu(false);
    return null;
  }
  async function voter(v: "oui" | "non") {
    if (!jeu) return;
    const id = jeu.id;
    setJeu((j) => (j && j.id === id ? { ...j, votes: { ...j.votes, [o.moi]: v }, ...(j.repondu ? { repondu: [...new Set([...j.repondu, o.moi])] } : {}) } : j));
    const r = await poster({ action: "voter", salon: salon.id, jeu: id, v });
    if (!r.ok) dire(String(r.j.error || "Ça n’a pas marché. Réessaie."), 3600);
  }

  async function demanderProche(p: PresentSalon) {
    setFiche(null);
    const r = await poster({ action: "proche", salon: salon.id, q: p.q });
    dire(!r.ok ? String(r.j.error || "Ça n’a pas marché. Réessaie.") : r.j.deja ? P.dejaProches : r.j.proches ? P.procheFait(p.prenom) : P.procheEnvoye(p.prenom), 5200);
  }
  async function signalerPour(p: PresentSalon, motif: string) {
    const dernierMot = [...messages].reverse().find((m) => m.de === p.q && m.sorte === "texte");
    const r = await poster({ action: "signaler", salon: salon.id, q: p.q, motif, ...(dernierMot ? { message: dernierMot.id } : {}) });
    setSignaler(null);
    dire(r.ok ? P.signale : String(r.j.error || "Ça n’a pas marché. Réessaie."), 4200);
  }

  // ─── la mise en page : la télé en 16/9, la pièce dessous ───
  // (sur un téléphone ou une tablette, la télé ne dépasse pas 680 points : la pièce et ses figurines tiennent dans l'écran)
  // (🖥️ maquette « Salon sur ordinateur », validée le 27/11 : sur un ordinateur, la vidéo au centre, grande — jusqu'à
  // 800 points, autant que la hauteur de l'écran le permet avec la salle dessous et la barre des réactions)
  // (la salle dessous : 300 points ; le haut et les infos : 110 ; la barre : 100)
  const lTele = Math.min(L, ordinateur ? Math.max(640, Math.min(800, Math.round(((hEcran - 510) * 16) / 9))) : 680);
  // (📱 22 novembre 2026, le propriétaire : « je ne vois pas les boutons du bas, il faut que je scrolle — beaucoup d'espace
  // perdu au-dessus des figurines » : sur un téléphone, la pièce de la séance prend ce qui reste de l'écran, sous la télé,
  // au-dessus des boutons — entre 130 points et sa hauteur d'avant)
  const H0 = ordinateur ? 300 : Math.round(Math.min(Math.max(L * 0.82, 260), 400));
  const H = prive && hauteurLibre !== null ? Math.round(Math.min(H0, Math.max(130, hauteurLibre))) : H0;
  // 🎭 (21 novembre 2026, le propriétaire : « comme la photo 2 ») TOUJOURS LE GRADIN — plus jamais la pièce : le décor
  // validé de sa passion (l'image carrée posée sur son sol, assez petite pour que toutes les têtes se voient ; sur un
  // ordinateur, les côtés : sa vignette floue), sinon le fond sombre et les places du plan ; la séance : ses quatre places
  const gradin = prive ? null : o.gradin;
  const plan: readonly PlaceGradin[] = gradin?.places ?? (prive ? PLAN_SEANCE : PLAN_GRADIN);
  const rG = gradin ? gradin.image.largeur / Math.max(1, gradin.image.hauteur) : 1;
  const hautG = Math.max(0, Math.min(...plan.map((p) => p.y - p.hauteur)) - 0.05);
  const hG = Math.min(Math.max(L / rG, H), H / Math.max(0.3, 1 - hautG));
  const lG = hG * rG;
  const gx = (L - lG) / 2;
  const gy = H - hG;
  const ici = [...presents].sort((a, b) => a.arrive - b.arrive);
  // (deux arrivés en même temps sur la même place : le second prend la suivante libre)
  const places = new Map<string, number>();
  const prises = new Set<number>();
  for (const p of ici) {
    let k = p.place;
    if (prises.has(k) || k >= nPlaces) k = [...Array(nPlaces).keys()].find((x) => !prises.has(x)) ?? k;
    prises.add(k);
    places.set(p.q, k);
  }
  // (😴 ceux qui dorment, à leur place si personne ne l'a prise ; plus là à la fin de la vidéo)
  const dodo = new Map<string, { d: DormeurSalon; k: number }>();
  const ilEst = Date.now() + (decalage.current ?? 0);
  for (const d of dorment) {
    if (prive || d.fin <= ilEst || places.has(d.q) || prises.has(d.place) || d.place >= nPlaces) continue;
    prises.add(d.place);
    dodo.set(d.q, { d, k: d.place });
  }
  // (🎭 dans un gradin, chacun se voit toujours devant, au milieu : sa place et la première s'échangent, pour lui seul)
  const kMoi = places.get(o.moi);
  const vue = (k: number) => (kMoi !== undefined ? (k === kMoi ? 0 : k === 0 ? kMoi : k) : k);
  const ou = (q: string) => {
    const k = places.get(q);
    if (k === undefined) return null;
    const g = plan[vue(k)];
    return g ? { x: gx + g.x * lG, y: gy + g.y * hG, h: g.hauteur * hG } : null;
  };
  posRef.current = ou;
  /** 🎆 Sa figurine en grand, pour son grand moment : la tête de l'émotion, son visage coloré (vivante) ; sinon sa tête du jour. */
  const figureDuMoment = (q: string, h: number, m: Moment) => {
    if (q.startsWith("f:")) {
      const f = fantomes.find((x) => `f:${x.cle}` === q);
      if (f?.vivante) return <FigurineVivanteVue v={f.vivante} hauteur={h} e={m.tete} teinte={m.teinte} moment={m.cle} />;
      // eslint-disable-next-line @next/next/no-img-element
      if (f?.figurine) return <img src={f.figurine.src} srcSet={f.figurine.srcset} sizes={`${Math.round(h)}px`} alt="" draggable={false} style={{ height: h }} />;
      return <span style={{ fontSize: Math.round(h * 0.45) }}>{m.e}</span>;
    }
    const p = presents.find((x) => x.q === q);
    const v = (q === o.moi ? vivante : null) ?? vivantesDe[q] ?? null;
    if (v) return <FigurineVivanteVue v={v} hauteur={h} e={m.tete} teinte={m.teinte} moment={m.cle} />;
    if (p?.tete) return <SaTeteDuJour p={p} tete={p.tete} hauteur={h} teinte={m.teinte} />;
    // eslint-disable-next-line @next/next/no-img-element
    if (p?.figurine) return <img src={p.figurine.src} srcSet={p.figurine.srcset} sizes={`${Math.round(h)}px`} alt="" draggable={false} style={{ height: h }} />;
    return <span style={{ fontSize: Math.round(h * 0.45) }}>{m.e}</span>;
  };
  // (🎭 les places libres : elles brillent doucement ; ⭐ chez moi, mes amis qui l'ont vue s'y assoient d'abord — la
  // dernière reste libre, pour inviter)
  const vues = new Set([...places.values(), ...[...dodo.values()].map((x) => x.k)].map(vue));
  const toutesLibres = plan.map((g, k) => ({ g, k })).filter((x) => !vues.has(x.k));
  // (un ami qui est là en vrai n'est pas aussi assis en souvenir ; 🎞️ seul sur ma vidéo gardée, celui qui est là mais
  // regarde autre chose — l'hôte — rejoue sur sa propre figurine ses réactions à MA vidéo : « Léa · l'a vue »)
  const nomDe = (x: string) => x.trim().toLowerCase();
  const enVrai = new Set(ici.filter((p) => p.q !== o.moi).map((p) => nomDe(p.prenom)));
  const souvenirDe = new Map(aPart ? fantomes.filter((f) => enVrai.has(nomDe(f.prenom))).map((f) => [nomDe(f.prenom), f] as const) : []);
  const ilsSontLa = new Set(ici.map((p) => p.q));
  const assisF = fantomes
    .filter((f) => !enVrai.has(nomDe(f.prenom)) && !ilsSontLa.has(f.cle))
    // (🛋️ un salon ouvert : cinq au plus, et toujours un fauteuil libre pour inviter)
    .slice(0, Math.max(0, Math.min(prive ? Infinity : SPECTATEURS_AVANT.places, toutesLibres.length - 1)))
    .map((f, i) => ({ f, g: toutesLibres[i].g }));
  // (🛋️ les habitués du salon, dans un salon ouvert : seul, les quatre ; un de moins par vraie personne ; un au plus au-delà
  // de trois — dans les places restées libres, toujours une gardée pour inviter. Jamais comptés : `ici` reste les vrais.)
  const apresF = toutesLibres.slice(assisF.length);
  const assisH = prive || musique ? [] : habituesAssis(ici.filter((p) => p.q !== o.moi && !caches.includes(p.q)).length, apresF.length - 1, figsHabitues.length).map((h, i) => ({ h, g: apresF[i].g }));
  const libres = apresF.slice(assisH.length);
  /** 🛋️ Un habitué répond à MON geste (jamais à la vidéo), un instant après, le temps d'une réplique. */
  const repondreHabitue = (cle: string) => {
    if (!assisH.length || Date.now() - habitueDernier.current < HABITUES_REGLES.ecartMs) return;
    const h = quiRepond(assisH.map((x) => x.h), habitueTour.current++);
    const texte = h ? repliqueDHabitue(h, cle, videoEtSeconde()?.t ?? 0, salon.maison === "jeunes") : null;
    if (!h || !texte) return;
    habitueDernier.current = Date.now();
    const n = Date.now();
    // (3 décembre 2026, le propriétaire : ma figurine, en grand pendant mon moment, cachait les autres — il attend qu'elle
    // soit revenue à sa place)
    const parler = () => {
      const c = momentRef.current;
      const reste = c && c.vedettes.some((v) => v.cle === o.moi) ? c.fin - Date.now() : 0;
      if (reste > 0) return void window.setTimeout(parler, reste + 350);
      setHabitueParle({ k: h.k, texte, e: teteDHabitue(h, cle), n });
      window.setTimeout(() => setHabitueParle((x) => (x?.n === n ? null : x)), HABITUES_REGLES.animeMs);
    };
    window.setTimeout(parler, HABITUES_REGLES.delaiMs);
  };
  // (🎆 un proche en souvenir : sa vedette — assis en souvenir, ou sur sa propre figurine s'il est là)
  cleDuSouvenir.current = (c: string) => (assisF.some((x) => x.f.cle === c) ? `f:${c}` : (ici.find((p) => souvenirDe.get(nomDe(p.prenom))?.cle === c)?.q ?? null));
  /** 🎆 Où est la vedette, dans la pièce. */
  const placeDe = (cle: string) => {
    if (!cle.startsWith("f:")) return ou(cle);
    const a = assisF.find((x) => `f:${x.f.cle}` === cle);
    return a ? { x: gx + a.g.x * lG, y: gy + a.g.y * hG, h: a.g.hauteur * hG } : null;
  };
  const enVedette = (cle: string) => Boolean(moment?.vedettes.some((v) => v.cle === cle));

  return (
    <main className={`so${prive ? " so-seance" : ""}`} data-salon={salon.id} data-maison={salon.maison} data-presents={ici.length} data-hote={seance?.hote ? "1" : undefined}>
      <header className="so-haut">
        <a className="so-rond" href={salon.id.startsWith("groupe-") ? "/collection#groupes" : "/collection#decouvrir"} aria-label={salon.id.startsWith("groupe-") ? "Revenir à Mes groupes" : "Revenir à Découvrir"} data-sortir onClick={() => sortir(salon.id)}>
          ‹
        </a>
        <div className="so-titre">
          <b data-nom>{salon.nom}</b>
          <small data-places>{!prive && assisF.length ? P.icEtAvant(ici.length, assisF.length) : P.places(ici.length, nPlaces)}</small>
        </div>
        {seance?.hote && (
          <button type="button" className="so-rond so-inviter" aria-label={P.inviterTitre} data-inviter onClick={() => setInviter(true)}>
            👥
          </button>
        )}
        {prive && vivante && (
          <button type="button" className={`so-rond${cameraVoulue ? " allume" : ""}`} aria-label={P.cameraTitre} aria-pressed={cameraVoulue} data-camera-haut onClick={toucherCamera}>
            📷
          </button>
        )}
        {!prive && (
          <button type="button" className="so-rond" aria-label={P.etagere} data-etagere onClick={() => void ouvrirEtagere()}>
            🗄️
          </button>
        )}
        <button type="button" className="so-rond" aria-label="La conversation du salon" data-conversation onClick={() => void ouvrirConversation()}>
          💬
        </button>
      </header>
      {seance?.hote && demandesRejoindre[0] && (
        <div className="so-rejoindre" data-rejoindre-demande={demandesRejoindre[0].cle} role="status">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {demandesRejoindre[0].figurine && <img src={demandesRejoindre[0].figurine} alt="" draggable={false} />}
          <b>{P.rejoindreDemande(demandesRejoindre[0].prenom)}</b>
          <span>
            <button type="button" data-faire-entrer onClick={() => void repondreRejoindre(demandesRejoindre[0], true)}>
              {P.faireEntrer}
            </button>
            <button type="button" className="second" data-laisser-demande onClick={() => void repondreRejoindre(demandesRejoindre[0], false)}>
              {P.pasMaintenant}
            </button>
          </span>
        </div>
      )}

      <div className="so-scene" ref={boite}>
        {seance ? (
          <TeleDeLaSeance
            salon={salon.id}
            seance={regarde}
            mode={seance.hote ? "hote" : aPart ? "seul" : "ensemble"}
            prenomHote={seance.prenom}
            videos={o.tele.videos}
            decalage={decalage}
            largeur={lTele}
            onSeance={aPart ? setAPart : setTele}
            onFin={finDeMaVideo}
            onRejoindre={rejoindre}
            dire={dire}
          />
        ) : (
          <TeleDuSalon
            videos={o.tele.videos}
            decalage={decalage}
            largeur={lTele}
            morceau={musique && platine?.enCours ? { id: platine.enCours.video.id, titre: platine.enCours.video.titre, duree: platine.enCours.video.duree, depart: platine.enCours.depart, n: platine.n } : null}
            onCourant={musique ? setRadioTitre : undefined}
            onFinie={musique ? undefined : finieAuSalon}
            {...(aMonRythme ? { aMonRythme: `so-ma-tele:${salon.theme ?? salon.id}`, onVideo: setMaVideo } : {})}
          />
        )}
        {musique && (
          <BandePlatine
            platine={platine}
            radioTitre={radioTitre}
            cetait={cetait}
            onProposer={() => setProposerMorceau(true)}
            onCoeur={(q) => void actionMorceau({ action: "coeur-morceau", q })}
            onRetirer={() => void actionMorceau({ action: "retirer-morceau" })}
            onVoirFiche={(q) => {
              const x = presents.find((y) => y.q === q);
              if (x) setFiche(x);
              else dire(PM.cetait(cetait?.prenom ?? ""));
              setCetait(null);
            }}
          />
        )}
        {/* (⏱ « tout pour tous » : la ligne du temps — où on en est, les réactions de chacun en points — et « 💬 Ce qui
            s'est dit ») */}
        {seance && regarde ? (
          <div className="so-temps" data-ligne-temps style={{ width: lTele || "100%" }}>
            <span ref={tTexte}>0:00</span>
            <div className="so-ligne">
              <div className="so-rempli" ref={rempli} />
              {regarde.video.duree > 0 &&
                devant.flatMap((p, kp) =>
                  p.reactions
                    .filter((r) => r.source !== "implicite")
                    .map((r, k) => <i key={`${p.cle}-${k}`} className="so-tic" data-tic={p.cle} style={{ left: `${Math.min(100, (r.t / regarde.video.duree) * 100)}%`, ["--c" as string]: COULEURS[kp % COULEURS.length] }} />),
                )}
              {regarde.video.duree > 0 &&
                miennes
                  .filter((r) => r.source !== "implicite")
                  .map((r, k) => <i key={`moi-${k}`} className="so-tic moi" data-tic="moi" style={{ left: `${Math.min(100, (r.t / regarde.video.duree) * 100)}%` }} />)}
            </div>
            <span>{seconde(regarde.video.duree)}</span>
          </div>
        ) : null}
        {seance && regarde ? (
          <button type="button" className={`so-dit${dernierDit ? "" : " vide"}`} data-dit onClick={() => void ouvrirDit()} style={{ width: lTele ? lTele - 24 : undefined }}>
            <b className="so-dit-titre">{PR.ditN(nDit)}</b>
            <span className="so-dit-dernier" data-dernier-dit={dernierDit ? dernierDit.t : undefined}>
              {dernierDit ? (
                <>
                  <span className="so-dit-t">{seconde(dernierDit.t)}</span> <b>{dernierDit.prenom}</b> {dernierDit.voix ? PR.unVocal : dernierDit.texte ? `« ${dernierDit.texte} »` : dernierDit.e}
                </>
              ) : (
                PR.ditVide
              )}
            </span>
            <i aria-label={PR.toutVoir}>›</i>
          </button>
        ) : null}
        <div className={`so-piece${moment ? " so-en-moment" : ""}`} style={{ height: H, ...(gradin ? { backgroundImage: `url(${gradin.image.flou})` } : {}) }} data-gradin={gradin?.id ?? "plan"}>
          {gradin && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="so-pano so-gradin" src={gradin.image.src} srcSet={gradin.image.srcset} sizes={`${Math.round(lG)}px`} alt="" style={{ width: lG, height: hG, transform: `translate(${gx}px, ${gy}px)`, backgroundImage: `url(${gradin.image.flou})` }} />
              <span className="so-gradin-voile" aria-hidden="true" />
            </>
          )}
          {L > 0 &&
            libres.map(({ g, k }) =>
              prive ? (
                // (➕ le lot B : chez moi, une place libre s'ouvre — mon carnet, ou un lien WhatsApp qui la réserve ; 👥 21
                // novembre 2026 : chez un proche aussi — j'y invite un de MES proches)
                <button
                  key={k}
                  type="button"
                  className="so-place-libre"
                  data-libre={k}
                  aria-label={P.placeLibre}
                  style={{ left: gx + g.x * lG, top: gy + g.y * hG, width: g.hauteur * hG * 0.62, height: g.hauteur * hG * 0.62 }}
                  onClick={() => setInviter(true)}
                >
                  <span className="so-libre" aria-hidden="true" />
                  <b aria-hidden="true">＋</b>
                </button>
              ) : (
                <span key={k} className="so-libre" data-libre={k} aria-hidden="true" style={{ left: gx + g.x * lG, top: gy + g.y * hG, width: g.hauteur * hG * 0.78, height: g.hauteur * hG * 0.22 }} />
              ),
            )}
          {L > 0 &&
            ici.map((p) => {
              const x = ou(p.q);
              if (!x) return null;
              const cache = caches.includes(p.q);
              const moi = p.q === o.moi;
              const souvenir = moi ? undefined : souvenirDe.get(nomDe(p.prenom));
              // (👀 ensemble sur la même vidéo : sa caméra marche, sa figurine copie sa tête en direct)
              const enDirect = !moi && !souvenir && !aPart && p.q in tetes ? vivantesDe[p.q] : undefined;
              const popsS = souvenir ? popsF.filter((x) => x.cle === souvenir.cle) : [];
              // (👋 lot F3 : il vient d'arriver, après moi — un toucher pour lui faire signe, une fois)
              const entree = entrees.includes(p.q);
              const signe = !moi && !cache && !souvenir && p.arrive > moiArrive && Date.now() + decalage.current - p.arrive < SIGNE_MS && !signes.includes(p.q);
              // (🎆 le grand moment de quelqu'un : sa place se vide, les autres se tournent vers le centre)
              const vedette = enVedette(p.q);
              const tourne = moment && !vedette ? (x.x < L / 2 ? "d" : "g") : regards[p.q];
              return (
                <span key={p.q} className="so-fig-et">
                  {sons.includes(p.q) && p.bonjour && (
                    <button
                      type="button"
                      className="so-son-bonjour"
                      data-son-bonjour={p.q}
                      aria-label={P.ecouterBonjour(p.prenom)}
                      style={{ left: x.x + x.h * 0.34, bottom: H - x.y + x.h * 0.62, zIndex: Math.round(x.y) + 2 }}
                      onClick={() => {
                        jouerBonjour(p.bonjour);
                        setSons((l) => l.filter((y) => y !== p.q));
                      }}
                    >
                      🔊
                    </button>
                  )}
                  {jeu && voteAffiche(jeu, p.q, heureJeu) && (
                    <PancarteDeJeu e={voteAffiche(jeu, p.q, heureJeu) ?? ""} q={p.q} style={{ left: x.x, bottom: H - x.y + x.h + 2, zIndex: Math.round(x.y) + 3 }} />
                  )}
                  {signe && (
                    <button type="button" className="so-signe" data-faire-signe={p.q} aria-label={P.faireSigne(p.prenom)} style={{ left: x.x, bottom: H - x.y + x.h + 4, zIndex: Math.round(x.y) + 1 }} onClick={() => void faireSigne(p.q)}>
                      👋
                    </button>
                  )}
                <button
                  type="button"
                  className={`so-fig${moi ? " moi" : ""}${cache ? " cache" : ""}${souvenir ? " souvenir" : ""}${dansent[p.q] ? ` ${dansent[p.q]}` : ""}${musique && platine?.enCours?.q === p.q ? " choix" : ""}${entree ? " entre" : ""}${eclats.includes(p.q) ? " eclat" : ""}${tourne ? ` regarde-${tourne}` : ""}${vedette ? " vedette" : ""}${surPlace[p.q] ? " sur-place" : ""}`}
                  data-q={p.q}
                  data-entre={entree ? "1" : undefined}
                  data-eclat={eclats.includes(p.q) ? "1" : undefined}
                  data-regarde={regards[p.q]}
                  data-danse={dansent[p.q]}
                  data-choix={musique && platine?.enCours?.q === p.q ? "1" : undefined}
                  data-moi={moi ? "1" : undefined}
                  data-souvenir={souvenir ? souvenir.cle : undefined}
                  data-en-direct={enDirect ? (tetes[p.q] ?? "neutre") : undefined}
                  style={{ left: x.x, bottom: H - x.y, height: x.h, zIndex: Math.round(x.y), ...(surPlace[p.q] ? { ["--c" as string]: surPlace[p.q] } : {}), ...(entree ? { ["--ex" as string]: `${-Math.round(x.x + x.h)}px`, ["--ey" as string]: `${Math.max(0, Math.round(H - x.y - 2))}px` } : {}) } as React.CSSProperties}
                  aria-label={moi ? "Ton Mini-moi" : p.prenom}
                  onClick={() => {
                    setIndice(false);
                    if (moi) return;
                    setFiche(p);
                    // (🎙️ « Ma figurine », lot 4 : on touche sa figurine, on entend son bonjour, avec sa voix)
                    jouerBonjour(p.bonjour);
                  }}
                >
                  {musique && platine?.enCours?.q === p.q && (
                    <i className="so-note-choix" aria-hidden="true">
                      🎵
                    </i>
                  )}
                  {moi && vivante && maTete.etat === "on" ? (
                    <FigurineVivanteVue v={vivante} hauteur={x.h} e={maTete.tete.e} roulis={maTete.tete.roulis} lacet={maTete.tete.lacet} />
                  ) : souvenir?.vivante ? (
                    <FigurineVivanteVue v={souvenir.vivante} hauteur={x.h} e={exprF[souvenir.cle] ?? null} />
                  ) : enDirect ? (
                    <VivanteQuiParle v={enDirect} hauteur={x.h} e={tetes[p.q] ?? null} bonjour={p.bonjour} />
                  ) : p.tete ? (
                    // (✨ « Ma figurine » : sa tête du jour, posée sur son corps sans sa tête — la même que partout)
                    <SaTeteDuJour p={p} tete={p.tete} hauteur={x.h} muette={muettes.includes(p.q)} />
                  ) : p.figurine ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.figurine.src} srcSet={p.figurine.srcset} sizes={`${Math.round(x.h)}px`} alt="" draggable={false} />
                  ) : (
                    <span className="so-sans">🪑</span>
                  )}
                  {/* (🪧 « Ma figurine » : sa pancarte, au-dessus de sa tête) */}
                  {p.pancarte && !souvenir && <Pancarte texte={p.pancarte} taille={Math.max(9, Math.min(13, x.h / 12))} bas={`${Math.round(x.h * 0.9)}px`} />}
                  <small>{moi ? "Toi" : souvenir ? `${p.prenom} · ${P.aRegarde}` : p.prenom}</small>
                  {popsS.map((x) =>
                    x.texte ? (
                      <i key={x.id} className="so-bulle so-bulle-fantome" data-pop-fantome={souvenir?.cle}>
                        {x.texte}
                      </i>
                    ) : (
                      <i key={x.id} className="so-pop so-pop-fantome" data-pop-fantome={souvenir?.cle}>
                        {x.e}
                      </i>
                    ),
                  )}
                </button>
                </span>
              );
            })}
          {L > 0 &&
            [...dodo.values()].map(({ d, k }) => {
              const g = plan[vue(k)];
              if (!g) return null;
              const x = gx + g.x * lG;
              const y = gy + g.y * hG;
              const h = g.hauteur * hG;
              return (
                <span key={`dort-${d.q}`} className="so-fig dort" data-dort={d.q} style={{ left: x, bottom: H - y, height: h, zIndex: Math.round(y) }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {d.figurine && <img src={d.figurine.src} srcSet={d.figurine.srcset} sizes={`${Math.round(h)}px`} alt="" draggable={false} />}
                  <i className="so-zzz" aria-hidden="true">
                    💤
                  </i>
                  <small>
                    {d.prenom}
                    <b>{P.partiA(d.t)}</b>
                  </small>
                </span>
              );
            })}
          {L > 0 &&
            assisF.map(({ f, g }) => {
              const x = gx + g.x * lG;
              const y = gy + g.y * hG;
              const h = g.hauteur * hG;
              const pops = popsF.filter((p) => p.cle === f.cle);
              return (
                <span
                  key={f.cle}
                  className={`so-fig fantome${enVedette(`f:${f.cle}`) ? " vedette" : ""}${surPlace[`f:${f.cle}`] ? " sur-place" : ""}`}
                  data-fantome={f.cle}
                  style={{ left: x, bottom: H - y, height: h, zIndex: Math.round(y), ...(surPlace[`f:${f.cle}`] ? { ["--c" as string]: surPlace[`f:${f.cle}`] } : {}) } as React.CSSProperties}
                >
                  {f.vivante ? (
                    <FigurineVivanteVue v={f.vivante} hauteur={h} e={exprF[f.cle] ?? null} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    f.figurine && <img src={f.figurine.src} srcSet={f.figurine.srcset} sizes={`${Math.round(h)}px`} alt="" draggable={false} />
                  )}
                  <small>
                    {f.prenom} · {prive ? P.aRegarde : <span className="so-quand">{P.ilYaVu(Date.now() - f.vu)}</span>}
                  </small>
                  {pops.map((p) =>
                    p.texte ? (
                      <i key={p.id} className="so-bulle so-bulle-fantome" data-pop-fantome={f.cle}>
                        {p.texte}
                      </i>
                    ) : (
                      <i key={p.id} className="so-pop so-pop-fantome" data-pop-fantome={f.cle}>
                        {p.e}
                      </i>
                    ),
                  )}
                </span>
              );
            })}
          {L > 0 &&
            assisH.map(({ h, g }) => {
              const v = figDe(h);
              if (!v) return null;
              const x = gx + g.x * lG;
              const y = gy + g.y * hG;
              const parle = habitueParle?.k === h.k ? habitueParle : null;
              const versMoi = (ou(o.moi)?.x ?? L / 2) >= x ? "vers-d" : "vers-g";
              return (
                <button
                  key={`habitue-${h.k}`}
                  type="button"
                  className={`so-hab${parle ? ` parle ${versMoi}` : ""}`}
                  data-habitue={h.k}
                  aria-label={PHRASES_HABITUES.voir(nomComplet(h))}
                  style={{ left: x, bottom: H - y, height: g.hauteur * hG, zIndex: Math.round(y) }}
                  onClick={() => setFicheHabitue(h)}
                >
                  <FigurineHabitue h={h} v={v} hauteur={Math.round(g.hauteur * hG)} e={parle?.e ?? null} />
                  <small>{nomComplet(h)}</small>
                  <em className="so-habitue-badge">{PHRASES_HABITUES.badge}</em>
                  {parle && (
                    <i key={parle.n} className="so-bulle so-bulle-fantome so-bulle-habitue" data-habitue-parle>
                      {parle.texte}
                    </i>
                  )}
                </button>
              );
            })}
          {L > 0 &&
            anims.map((a) => {
              const de = ou(a.q);
              if (!de) return null;
              if (a.sorte === "bulle") {
                const style = { left: Math.min(L - 70, Math.max(70, de.x)), bottom: H - de.y + de.h + 6 };
                // (❤️ lot D5 : la bulle de quelqu'un d'autre, dans un salon ouvert, s'aime d'un toucher)
                return prive || a.q === o.moi ? (
                  <p key={a.id} className="so-bulle" data-bulle={a.q} style={style}>
                    {a.texte}
                  </p>
                ) : (
                  <button key={a.id} type="button" className={`so-bulle${aimes.includes(a.id) ? " aimee" : ""}`} data-bulle={a.q} data-aimer={a.id} style={style} onClick={() => void aimer(a.id)}>
                    {a.texte}
                    <i aria-hidden="true">{aimes.includes(a.id) ? "❤️" : "🤍"}</i>
                  </button>
                );
              }
              if (a.sorte === "pop")
                return (
                  <span key={a.id} className="so-pop" data-pop={a.q} style={{ left: de.x, bottom: H - de.y + de.h }}>
                    {a.texte}
                  </span>
                );
              const vers = a.a ? ou(a.a) : null;
              return (
                <span
                  key={a.id}
                  className="so-vol"
                  data-vol={`${a.q}>${a.a}`}
                  style={{ left: de.x, bottom: H - de.y + de.h * 0.7, ["--dx" as string]: `${(vers?.x ?? de.x) - de.x}px`, ["--dy" as string]: `${(de.y - de.h * 0.7) - ((vers?.y ?? de.y) - (vers?.h ?? de.h) * 0.7)}px` } as React.CSSProperties}
                >
                  {a.texte}
                </span>
              );
            })}
          {L > 0 &&
            moment &&
            (() => {
              const vedettes = moment.vedettes.flatMap((v) => {
                const de = placeDe(v.cle);
                return de ? [{ cle: v.cle, mot: v.mot, de, figure: (h: number) => figureDuMoment(v.cle, h, moment.m) }] : [];
              });
              return vedettes.length ? <GrandMoment key={moment.id} id={moment.id} m={moment.m} vedettes={vedettes} niveau={moment.niveau} ensemble={vedettes.length > 1 ? PR.ensembleMoment : undefined} L={L} H={H} /> : null;
            })()}
          {/* 📸 (maquette « Salon et réactions », validée le 27/11) après mon grand moment, une petite pastille d'une ligne
              sous ma figurine : ma réaction, prête à partir ; elle s'efface au bout de six secondes */}
          {pastille && (
            <div key={pastille.n} className="so-carte-envoi" data-carte-envoi style={{ ["--duree" as string]: `${MOMENT_PARTAGE.pastille}ms`, ["--c" as string]: pastille.m.couleur } as React.CSSProperties}>
              <button
                type="button"
                data-envoyer-ce-moment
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
                <span className="so-carte-temps" aria-hidden="true" />
              </button>
            </div>
          )}
          {/* (🔴 la pastille de la maquette — visible tant qu'elle marche, un toucher l'arrête — est désormais le bouton de la
              caméra, en bas : le 22 novembre 2026, le propriétaire, « on peut la supprimer, elle est en doublon ») */}
          {souvenir ? (
            <p className="so-indice so-souvenir" role="status" data-souvenir>
              {PHRASES_REGARDER.souvenir(souvenir)}
            </p>
          ) : (
            indice && ici.length > 1 && <p className="so-indice">{P.indice}</p>
          )}
          {/* (27/11, le propriétaire : « tu ouvres le salon… » ne sert à rien et prend de la place — retirée) */}
        </div>
      </div>

      <section className="so-bas" ref={bas}>
        {jeu && heureJeu > 0 && etapeDuJeu(jeu, heureJeu) !== "fini" && <CarteDuJeu jeu={jeu} moi={o.moi} ms={heureJeu} presents={ici} onVoter={(v) => void voter(v)} onPasMaintenant={() => void pasMaintenant()} onTemoigner={(v) => void temoigner(v)} />}
        {/* (22 novembre 2026, le propriétaire : « supprime cette phrase : Tu mènes la télé… » — l'hôte n'a plus de phrase) */}
        {/* (27/11, le propriétaire : « la sélection du jour… » ne sert à rien dans un salon de thème — retirée) */}
        {!seance?.hote && (seance || musique) && (
          <p className="so-info" data-info>
            {seance ? (aPart ? P.taVideo(seance.prenom) : gardee && !gardeeFinie ? P.ensemble(seance.prenom) : P.invite(seance.prenom)) : PM.info}
          </p>
        )}
        {aPart && tele?.video.id === aPart.video.id && (
          <button type="button" className="so-bouton petit doux so-aussi" data-aussi onClick={rejoindre}>
            {P.aussi(seance?.prenom ?? "")}
          </button>
        )}
        {prive && vivante && (
          <div className="so-camera" data-camera-zone>
            <video ref={maTete.video} className={`so-miroir${maTete.etat === "on" ? " vue" : ""}`} playsInline muted aria-hidden="true" />
            <button
              type="button"
              className={`so-bouton petit${cameraVoulue ? " actif" : " doux"}`}
              aria-pressed={cameraVoulue}
              data-camera={cameraVoulue ? "on" : "off"}
              data-pastille-camera={cameraVoulue && maTete.etat === "on" ? "1" : undefined}
              onClick={() => {
                const oui = !cameraVoulue;
                choisirCamera(oui);
                if (oui) {
                  briller();
                  dire(P.cameraAllumee);
                } else dire(P.cameraEteinte);
              }}
            >
              {cameraVoulue && maTete.etat === "on" && <i className="so-rec" aria-hidden="true" />}
              {PV.camera}
            </button>
            {/* (éteinte : rien de plus — « 📷 » en haut a la carte qui explique ; 21 novembre 2026) */}
            {(cameraVoulue || maTete.etat !== "off") && (
              <small data-etat-camera>
                {maTete.etat === "charge" ? PV.lecture : maTete.etat === "refus" ? PV.cameraRefus : maTete.etat === "rate" ? PV.lectureRatee : maTete.etat === "on" ? PV.jeVois(emojiDe(maTete.tete.e)) : PV.cameraNote}
              </small>
            )}
          </div>
        )}
        <div className="so-reagir" data-reagir>
          <span>{P.reagis}</span>
          {(musique ? REACTIONS_MUSIQUE : REACTIONS_SALON).map((r) => (
            <button
              key={r.cle}
              type="button"
              data-r={r.cle}
              aria-label={r.nom}
              disabled={occupe}
              onClick={(ev) => {
                // (✨ 22 novembre 2026, le propriétaire : « quand je clique, j'ai l'impression que rien ne se produit » — elle
                // part du bouton, vole jusqu'à ma figurine et y éclate, tout de suite)
                jaillir(r.e, ev.currentTarget);
                repondreHabitue(r.cle);
                const local: MessageSalon = { id: `local-${Date.now()}`, de: o.moi, prenom: "", le: Date.now(), sorte: "reaction", cle: r.cle };
                const gm = momentDeReaction(r.cle);
                if (gm) {
                  // (🎆 mon grand moment, tout de suite chez moi ; touchée encore pendant mon moment : ×2, ×3)
                  const c = momentRef.current;
                  const n = c && c.fin > Date.now() && c.m.cle === gm.cle && c.vedettes.some((v) => v.cle === o.moi) ? Math.min(GRAND_MOMENT.niveauMax, c.niveau + 1) : 1;
                  const avant = ecritsAvant.current.get(o.moi);
                  const ecrit = n === 1 && avant && Date.now() - avant.le < GRAND_MOMENT.texteAvant ? avant.t : null;
                  const joue = lancerMoment.current({ id: local.id, cle: o.moi, m: gm, texte: ecrit, le: Date.now(), n });
                  if (joue) mesLocales.current.set(r.cle, Date.now());
                  else if (aPart) jouer(local);
                  if (!aPart) {
                    // (le serveur compte une seconde et demie entre deux messages : on attend la réponse du précédent)
                    const partir = (corps: Record<string, unknown>) => {
                      envoiReaction.current = envoyer(corps, true).finally(() => (dernierEnvoi.current = Date.now()));
                    };
                    if (n === 1) partir({ sorte: "reaction", cle: r.cle });
                    else {
                      // (regroupés : seul le dernier niveau part, dès que le serveur l'accepte)
                      window.clearTimeout(encore.current?.minuteur);
                      const x = { cle: r.cle, n, minuteur: 0 };
                      encore.current = x;
                      void envoiReaction.current.then(() => {
                        if (encore.current !== x) return;
                        x.minuteur = window.setTimeout(() => {
                          if (encore.current !== x) return;
                          encore.current = null;
                          partir({ sorte: "reaction", cle: r.cle, n });
                        }, Math.max(0, 1600 - (Date.now() - dernierEnvoi.current)));
                      });
                    }
                  }
                }
                // (🎞️ seul sur ma vidéo gardée : la réaction saute sur ma figurine, sans partir au salon — les autres
                // regardent autre chose ; elle reste sur la vidéo, et ils la verront en la regardant)
                else if (aPart) jouer(local);
                else void envoyer({ sorte: "reaction", cle: r.cle });
                // (⭐ le lot B : ma réaction reste sur la vidéo, à sa seconde — mes amis la verront ; 🎞️ chez un proche aussi)
                const s = regarde;
                if (prive && s) {
                  const tR = Math.round(positionSeance(s, Date.now() + (decalage.current ?? 0)) * 10) / 10;
                  const sorte = SORTE_DE_REACTION[r.cle as CleReaction] ?? "coeur";
                  void posterTele({ action: "reagir", seance: salon.id, id: s.video.id, t: tR, sorte, source: "rangee" });
                  setMiennes((l) => [...l, { t: tR, sorte, source: "rangee" } as ReactionVideo].sort((a, b) => a.t - b.t));
                }
              }}
            >
              {r.e}
            </button>
          ))}
          {!prive && <small>{P.ouTouche}</small>}
          {/* (🙋 dans la séance, la place est comptée — tout tient dans l'écran sans défiler : le jeu en rond, dans la rangée) */}
          {prive && (
            <button type="button" className="so-jeu-rond" data-lancer-accord aria-label={PJ.accord} title={PJ.accord} disabled={Boolean(jeu)} onClick={() => setLancerJeu(true)}>
              🙋
            </button>
          )}
          {prive && (
            <button type="button" className="so-jeu-rond" data-lancer-defi-barre aria-label={PJ.defi} title={PJ.defi} disabled={Boolean(jeu)} onClick={() => setLancerDefi({})}>
              🎯
            </button>
          )}
        </div>
        {refus && (
          <p className="so-refus" data-refus role="alert">
            {refus}
          </p>
        )}
        {!prive && (
          <div className="so-jeux" data-jeux>
            <button type="button" className="so-bouton petit doux" data-lancer-accord disabled={Boolean(jeu)} onClick={() => setLancerJeu(true)}>
              {PJ.accord}
            </button>
            <button type="button" className="so-bouton petit doux" data-lancer-defi-barre disabled={Boolean(jeu)} onClick={() => setLancerDefi({})}>
              {PJ.defi}
            </button>
          </div>
        )}
        {sousVideo && (
          <div className="so-sous-video" data-sous-video>
            {sousVideo.fait ? (
              <>
                <span>{PDV.publie}</span>
                <a href={lienDiscussion(sousVideo.video, "tous")} data-voir-discussion>
                  {PDV.voirDiscussion}
                </a>
              </>
            ) : sousVideo.accord ? (
              <>
                <span>{PDV.accord}</span>
                <span className="so-sous-boutons">
                  <button type="button" className="so-bouton petit doux" onClick={() => setSousVideo(null)}>
                    {PDV.annuler}
                  </button>
                  <button type="button" className="so-bouton petit" data-sous-video-publier onClick={() => void laisserSousLaVideo(true)}>
                    {PDV.publier}
                  </button>
                </span>
              </>
            ) : (
              <button type="button" className="so-bouton petit doux" data-laisser-sous-video onClick={() => void laisserSousLaVideo(false)}>
                {PDV.sousLaVideo} <small>{PDV.sousLaVideoSous}</small>
              </button>
            )}
          </div>
        )}
        <form className="so-ecrire" onSubmit={(e) => void ecrire(e)}>
          <input value={texte} maxLength={TEXTE_SALON_MAX} autoComplete="off" placeholder={P.ecrire} aria-label={P.ecrire} name="texte" onChange={(e) => setTexte(e.target.value)} />
          {/* (🎙️ « tout pour tous » : ma vraie voix, à la seconde de la vidéo — mes proches l'écouteront à ce moment) */}
          {seance && regarde && <BoutonMicro prenom="tes proches" onDebut={debutMicro} onNiveau={() => undefined} onFin={(f) => void finMicro(f)} />}
          <button type="submit" className="so-bouton petit" disabled={occupe || !texte.trim()}>
            Envoyer
          </button>
        </form>
        {!prive && <p className="so-regles">{P.regles}</p>}
      </section>

      {note && (
        <p className="so-note" data-note role="status">
          {note}
        </p>
      )}

      {lancerJeu && (
        <Feuille onFermer={() => setLancerJeu(false)}>
          <FeuilleAccord relue={!prive} onLancer={lancerAccord} onAnnuler={() => setLancerJeu(false)} />
        </Feuille>
      )}

      {lancerDefi && (
        <Feuille onFermer={() => setLancerDefi(null)}>
          <FeuilleDefi
            presents={ici.filter((p) => p.q !== o.moi && !caches.includes(p.q))}
            choisi={lancerDefi.a}
            relue={!prive}
            reste={resteVideo()}
            onLancer={lancerLeDefi}
            onAnnuler={() => setLancerDefi(null)}
          />
        </Feuille>
      )}

      {envoi && (
        <Feuille onFermer={() => setEnvoi(null)}>
          <EnvoyerMoment demande={envoi.demande} brouillon={envoi.brouillon} />
        </Feuille>
      )}
      {ficheHabitue && <FicheHabitue h={ficheHabitue} v={figDe(ficheHabitue)} onFermer={() => setFicheHabitue(null)} />}
      {fiche && (
        <Feuille onFermer={() => setFiche(null)}>
          <div className={`so-fiche${fiche.pancarte ? " a-pancarte" : ""}${fiche.ornements?.coeur ? " a-coeur" : ""}`} data-fiche={fiche.q}>
            <FigurineEnGrand p={fiche} hauteur={170} />
            <div>
              <h2>{fiche.prenom}</h2>
              <small>{prive ? P.ficheSeance : P.fiche}</small>
              {fiche.bonjour && (
                <button type="button" className="so-bonjour" onClick={() => jouerBonjour(fiche.bonjour)} data-bonjour-de={fiche.q}>
                  {PHRASES_BONJOUR.entendre(fiche.prenom)}
                </button>
              )}
            </div>
          </div>
          {!prive && fiche.passions?.length ? (
            <p className="so-passions" data-passions>
              <b>{P.sesPassions}</b>
              {fiche.passions.map((x) => {
                const t = themeDe(x);
                return t ? <span key={x}>{`${t.e} ${t.court}`}</span> : null;
              })}
            </p>
          ) : null}
          <div className="so-gestes">
            {GESTES_SALON.map((g) => (
              <button
                key={g.cle}
                type="button"
                data-geste={g.cle}
                onClick={() => {
                  const a = fiche.q;
                  setFiche(null);
                  void envoyer({ sorte: "geste", cle: g.cle, a });
                }}
              >
                {g.e} {g.nom}
              </button>
            ))}
          </div>
          {/* (🎯 les jeux du salon : le défi se lance d'ici — pas pendant un autre jeu) */}
          {!jeu && (
            <button
              type="button"
              className="so-bouton petit so-defier"
              data-defier-fiche={fiche.q}
              onClick={() => {
                setLancerDefi({ a: fiche.q });
                setFiche(null);
              }}
            >
              {PJ.defi}
            </button>
          )}
          {/* (👥 21 novembre 2026, « tout pour tous » : devant une télé aussi — le proche d'un invité s'y assoit) */}
          <div className="so-liens">
              {/* (💬 les jeux du salon, 26 novembre 2026 : déjà proches — « Lui écrire » à la place de « Ajouter en proche ») */}
              {fiche.proche && fiche.cle ? (
                <a className="so-bouton petit" data-lui-ecrire href={`/collection?parler=${encodeURIComponent(fiche.cle)}#proches`} onClick={() => sortir(salon.id)}>
                  {P.luiEcrire}
                </a>
              ) : !fiche.proche ? (
                <button type="button" className="so-bouton petit" data-ajouter-proche onClick={() => void demanderProche(fiche)}>
                  {P.proche}
                </button>
              ) : null}
              {fiche.maison ? (
                <a className="so-bouton petit clair" data-voir-maison href={`/univers/chez/${encodeURIComponent(fiche.maison)}`} onClick={() => sortir(salon.id)}>
                  {P.voirMaison}
                </a>
              ) : (
                <span className="so-ferme" data-maison-fermee>
                  {P.maisonFermee}
                </span>
              )}
            </div>
          <SesMots q={fiche.q} />
          <div className="so-discret">
            <button type="button" data-ne-plus-voir onClick={() => void cacher(fiche)}>
              {P.nePlusVoir}
            </button>
            <button
              type="button"
              data-signaler
              onClick={() => {
                setSignaler(fiche);
                setFiche(null);
              }}
            >
              {P.signaler}
            </button>
          </div>
        </Feuille>
      )}

      {signaler && (
        <Feuille onFermer={() => setSignaler(null)}>
          <h2>{P.signalerTitre(signaler.prenom)}</h2>
          <p className="so-chapo">{P.signalerChapo}</p>
          <div className="so-motifs">
            {MOTIFS_SIGNALEMENT.map((m) => (
              <button key={m} type="button" data-motif={m} onClick={() => void signalerPour(signaler, m)}>
                {m}
              </button>
            ))}
          </div>
        </Feuille>
      )}

      {conversation && (
        <Feuille onFermer={() => setConversation(null)}>
          <h2>{P.conversation}</h2>
          <p className="so-chapo">{P.conversationChapo}</p>
          <Conversation messages={conversation} depuis={moiArrive} moi={o.moi} caches={caches} aimes={aimes} onAimer={prive ? undefined : (id) => void aimer(id)} />
        </Feuille>
      )}

      {etagere && (
        <Feuille onFermer={() => setEtagere(null)}>
          <h2>{P.etagere}</h2>
          <p className="so-chapo">{P.etagereChapo}</p>
          <div className="so-moments" data-moments={etagere.length}>
            {etagere.length === 0 ? (
              <p className="vide">{P.etagereVide}</p>
            ) : (
              etagere.map((m) => (
                <div key={m.id} className="so-moment" data-moment={m.id}>
                  <p>« {m.texte} »</p>
                  <small>
                    {m.prenom} · ❤️ {m.n}
                  </small>
                  <button type="button" className="so-bouton petit clair" data-garder={m.id} onClick={() => void garder(m)}>
                    {P.garder}
                  </button>
                </div>
              ))
            )}
          </div>
        </Feuille>
      )}

      {dit && (
        <Feuille onFermer={() => setDit(null)}>
          <h2>{PR.dit}</h2>
          {(() => {
            const l = ceQuiSestDit(devant, miennes, { moi: PR.toi, jusqua: dit.jusqua });
            if (!l.lignes.length && !l.cachees) return <p className="vide">{PR.rienDit}</p>;
            return (
              <div className="so-dit-liste" data-feuille-dit>
                <ul>
                  {l.lignes.map((x, k) => (
                    <li key={`${x.cle}-${x.t}-${k}`}>
                      <button type="button" data-ligne={x.t} className={x.pourMoi ? "pour-moi" : undefined} onClick={() => void revoirMoment(x.t)}>
                        <span className="so-dit-t">{seconde(x.t)}</span>
                        <b>{x.prenom}</b>
                        <span>
                          {x.aQui !== undefined ? `↩ ${x.pourMoi ? PR.aToi : x.aQui} : ` : ""}
                          {x.voix ? PR.unVocal : x.texte ? `« ${x.texte} »` : x.e}
                        </span>
                      </button>
                      {x.voix?.url && (
                        <button type="button" className="so-ecoute" data-ecouter={x.t} onClick={() => ecouter(x.voix?.url)}>
                          {PR.ecouter}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {l.cachees > 0 && (
                  <p className="vide" data-plus-loin>
                    {PR.plusLoin(l.cachees)}
                  </p>
                )}
                {l.lignes.length > 0 && <p className="so-chapo">{PR.revoir}</p>}
              </div>
            );
          })()}
        </Feuille>
      )}
      {proposer && (
        <Feuille onFermer={() => choisirCamera(false)}>
          <div className="so-carte-camera" data-proposer-camera>
            <h2>{P.cameraTitre}</h2>
            <p className="so-chapo">{P.cameraChapo}</p>
            <ul>
              {P.cameraPoints.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="so-citation">{P.cameraCitation}</p>
            <div className="so-actions">
              <button
                type="button"
                className="so-bouton"
                data-allumer-camera
                onClick={() => {
                  choisirCamera(true);
                  dire(P.cameraAllumee);
                }}
              >
                {P.cameraOui}
              </button>
              <button type="button" className="so-bouton clair" data-plus-tard onClick={() => choisirCamera(false)}>
                {P.cameraNon}
              </button>
            </div>
          </div>
        </Feuille>
      )}
      {proposerMorceau && (
        <FeuilleMorceau
          salon={salon.id}
          radio={o.tele.videos}
          onFermer={() => setProposerMorceau(false)}
          onFait={(pl, msg) => {
            setPlatine(pl);
            setProposerMorceau(false);
            dire(msg, 4200);
          }}
        />
      )}
      {inviter && <Inviter onFermer={() => setInviter(false)} dire={dire} chez={seance && !seance.hote ? { salon: salon.id, cle: seance.cle, prenom: seance.prenom, libres: libres.length } : undefined} />}
      {/* (27 novembre 2026 : « les messages se superposent ») la carte d'envoi de ma réaction passe d'abord ; « La suite de la
          vidéo » revient juste après */}
      {suiteDe && !suiteOuverte && !pastille && !envoi && (
        <div className="so-suite" data-carte-suite={suiteDe.id}>
          <button type="button" className="so-suite-ouvrir" onClick={() => setSuiteOuverte(true)} data-ouvrir-suite>
            <b>{PMOTS.carte}</b>
            <span>{PMOTS.carteSous(suiteDe.titre)}</span>
          </button>
          <button type="button" className="so-suite-fermer" aria-label={PMOTS.fermer} onClick={() => setSuiteDe(null)} data-fermer-carte-suite>
            ✕
          </button>
        </div>
      )}
      {suiteDe && suiteOuverte && (
        <SuiteDeLaVideo
          key={suiteDe.id}
          video={suiteDe}
          mode="carte"
          {...(prive ? { seance: salon.id } : {})}
          onSuivante={() => {
            setSuiteOuverte(false);
            setSuiteDe(null);
          }}
        />
      )}
      <style>{STYLES}</style>
    </main>
  );
}

function Conversation({ messages, depuis, moi, caches, aimes = [], onAimer }: { messages: MessageSalon[]; depuis: number; moi: string; caches: string[]; aimes?: string[]; onAimer?: (id: string) => void }) {
  const l = messages.filter((m) => !caches.includes(m.de));
  const ligne = (m: MessageSalon) => {
    const e = m.sorte === "reaction" ? (REACTIONS_SALON.find((r) => r.cle === m.cle)?.e ?? REACTIONS_MUSIQUE.find((r) => r.cle === m.cle)?.e) : m.sorte === "geste" ? GESTES_SALON.find((g) => g.cle === m.cle)?.e : "";
    return (
      <p key={m.id} className={m.de === moi ? "moi" : ""} data-ligne={m.id}>
        <b>{m.de === moi ? "Toi" : m.prenom}</b> : {m.sorte === "texte" ? m.texte : e}
        <span>{new Date(m.le).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
        {onAimer && m.sorte === "texte" && m.de !== moi && (
          <button type="button" className="so-coeur" data-aimer={m.id} aria-label="Aimer" disabled={aimes.includes(m.id)} onClick={() => onAimer(m.id)}>
            {aimes.includes(m.id) ? "❤️" : "🤍"}
          </button>
        )}
      </p>
    );
  };
  const avant = l.filter((m) => m.le < depuis);
  const apres = l.filter((m) => m.le >= depuis);
  return (
    <div className="so-conv" data-conv>
      <p className="so-groupe">{P.avant}</p>
      {avant.length ? avant.map(ligne) : <p className="vide">{P.rien}</p>}
      <p className="so-groupe">{P.depuis}</p>
      {apres.length ? apres.map(ligne) : <p className="vide">{P.rien}</p>}
    </div>
  );
}

/**
 * ✨ (25 novembre 2026, le propriétaire : « quand on clique sur une figurine dans le salon et que les options s'ouvrent, je
 * veux qu'on voie la figurine telle qu'elle a été faite dans Ma maison, avec pancarte s'il y en a une ») sa figurine en
 * grand, en haut de sa fiche, comme au centre de sa maison (`docs/univers/ma-figurine.md`) : sa tête du jour sur son
 * corps, ce qu'elle porte toute seule (avec ses étiquettes, « 🔥 8 », « 🎁 offert par Sam »), sa pancarte au-dessus, le
 * halo qui brille et le souffle. Une figurine de l'ancien style (une seule image) : l'image, sa pancarte, ses étiquettes.
 */
function FigurineEnGrand({ p, hauteur }: { p: PresentSalon; hauteur: number }) {
  const t = p.tete;
  const orn = (boite: Zone | undefined) => (p.ornements ? <Ornements o={{ ...p.ornements, boite }} taille={Math.max(10, Math.min(13, hauteur / 14))} /> : null);
  return (
    <span className="so-grande" data-figurine-fiche={t ? "calques" : p.figurine ? "image" : "vide"} style={{ height: hauteur }}>
      <span className="so-halo" aria-hidden="true" />
      {t ? (
        <span className="so-jour so-souffle" style={{ height: hauteur, width: Math.round(hauteur * t.ratio) }} data-tete-du-jour>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.corps} alt="" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="so-jour-tete" src={t.src} alt="" draggable={false} style={{ left: `${t.boite[0] * 100}%`, top: `${t.boite[1] * 100}%`, width: `${t.boite[2] * 100}%`, height: `${t.boite[3] * 100}%` }} />
          {orn(t.boite)}
        </span>
      ) : p.figurine ? (
        <span className="so-jour so-souffle so-une-image" style={{ height: hauteur }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.figurine.src} srcSet={p.figurine.srcset} sizes={`${hauteur}px`} alt="" draggable={false} />
          {orn(undefined)}
        </span>
      ) : (
        <span className="so-sans">🪑</span>
      )}
      {p.pancarte && <Pancarte texte={p.pancarte} taille={Math.max(11, Math.min(16, hauteur / 11))} bas={t ? `${(1 - t.boite[1]) * 100 + 2}%` : "92%"} />}
    </span>
  );
}

function Feuille({ children, onFermer }: { children: React.ReactNode; onFermer: () => void }) {
  return (
    <div className="so-voile" role="dialog" aria-modal="true" onClick={onFermer}>
      <div className="so-feuille" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="so-fermer" aria-label="Fermer" onClick={onFermer}>
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

// ─── 👥 inviter mes proches (lot D2) ───
type Proche = { cle: string; prenom: string; image?: string; lien?: string };
// (👥 21 novembre 2026, « l'invité invite » : `chez` — assis chez un proche, j'invite un de MES proches à une place libre ;
// le lien WhatsApp réserve une place chez lui, et nous deux devenons proches)
function Inviter({ onFermer, dire, chez }: { onFermer: () => void; dire: (t: string, ms?: number) => void; chez?: { salon: string; cle: string; prenom: string; libres: number } }) {
  const max = chez ? Math.max(1, Math.min(INVITES_MAX, chez.libres)) : INVITES_MAX;
  const ou = chez ? { salon: chez.salon, chez: chez.cle } : {};
  const [proches, setProches] = useState<Proche[] | null>(null);
  const [choisis, setChoisis] = useState<string[]>([]);
  const [occupe, setOccupe] = useState(false);
  // (➕ le lot B : le lien WhatsApp d'une place libre, préparé dès l'ouverture — il s'ouvre d'un toucher)
  const [whatsapp, setWhatsapp] = useState("");
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/proches", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { proches?: Proche[] }) => !fini && setProches((j.proches ?? []).filter((p) => p.lien === "proches" && p.cle !== chez?.cle)))
      .catch(() => !fini && setProches([]));
    void poster({ action: "place", ...ou }).then((r) => {
      if (fini || !r.ok || !r.j.lien) return;
      const url = `${window.location.origin}${String(r.j.lien)}`;
      // (les émojis arrivaient en « � » par `wa.me` : l'adresse de WhatsApp les garde — `lienWhatsApp`)
      setWhatsapp(lienWhatsApp(chez ? P.textePlaceChez(String(r.j.prenom ?? ""), chez.prenom) : P.textePlace(String(r.j.prenom ?? "")), url));
    });
    return () => {
      fini = true;
    };
    // (une fois, à l'ouverture de la feuille)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function envoyer() {
    setOccupe(true);
    const r = await poster({ action: "inviter", cles: choisis, ...ou });
    setOccupe(false);
    if (!r.ok) return dire(String(r.j.error || "Ça n’a pas marché. Réessaie."));
    onFermer();
    dire(P.invites(((r.j.invites as string[]) ?? choisis).length), 5200);
  }
  return (
    <Feuille onFermer={onFermer}>
      <h2>{P.inviterTitre}</h2>
      <p className="so-chapo">{chez ? P.inviterChapoChez(chez.prenom) : P.inviterChapo}</p>
      {proches === null ? (
        <p>…</p>
      ) : proches.length === 0 ? (
        <p className="vide">{P.sansProches}</p>
      ) : (
        <ul className="so-proches" data-proches>
          {proches.map((p) => {
            const pris = choisis.includes(p.cle);
            return (
              <li key={p.cle}>
                <button
                  type="button"
                  className={pris ? "pris" : ""}
                  data-invite={p.cle}
                  aria-pressed={pris}
                  disabled={!pris && choisis.length >= max}
                  onClick={() => setChoisis((l) => (pris ? l.filter((x) => x !== p.cle) : [...l, p.cle]))}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image ? <img src={p.image} alt="" /> : <span className="so-rond-vide" aria-hidden="true" />}
                  <span>{p.prenom}</span>
                  <i aria-hidden="true">{pris ? "✓" : ""}</i>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className="so-bouton" data-envoyer-invitations disabled={occupe || !choisis.length} onClick={() => void envoyer()}>
        {P.inviterEnvoyer}
        {choisis.length ? ` (${choisis.length})` : ""}
      </button>
      <div className="so-whatsapp">
        <small>{chez ? P.whatsappPlaceDitChez(chez.prenom) : P.whatsappPlaceDit}</small>
        {whatsapp ? (
          <a className="so-bouton clair" href={whatsapp} target="_blank" rel="noopener noreferrer" data-whatsapp-place>
            {P.whatsappPlace}
          </a>
        ) : (
          <span className="so-bouton clair" aria-busy="true">
            …
          </span>
        )}
      </div>
    </Feuille>
  );
}

// ─── 🎬 la télé de la séance : l'hôte la mène, ses proches suivent la même seconde (lot D2) ───
// (🎞️ 21 novembre 2026 : trois façons de la regarder — « hote » : il la mène ; « ensemble » : un invité sur la télé de
// l'hôte, qui met aussi en pause et reprend, pour tout le monde ; « seul » : un invité sur sa vidéo gardée, à son rythme —
// sa pause à lui, rien ne part au serveur ; finie : `onFin`)
function TeleDeLaSeance({
  salon,
  seance,
  mode,
  videos,
  decalage,
  largeur,
  onSeance,
  onFin,
  onRejoindre,
  dire,
  prenomHote,
}: {
  salon: string;
  seance: TeleSeance | null;
  mode: "hote" | "ensemble" | "seul";
  prenomHote?: string;
  videos: VideoSalon[];
  decalage: React.RefObject<number>;
  largeur: number;
  onSeance: (s: TeleSeance) => void;
  onFin?: () => void;
  onRejoindre?: () => void;
  dire: (t: string, ms?: number) => void;
}) {
  const hote = mode === "hote";
  const seul = mode === "seul";
  // (🔊 21 novembre 2026 : plus de « ▶ Allumer » — la vidéo part toute seule à l'arrivée, en silence ; un toucher met le son)
  const [son, setSon] = useState(false);
  const [simple, setSimple] = useState(false);
  const [choix, setChoix] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const boite = useRef<HTMLDivElement>(null);
  const lecteur = useRef<Lecteur | null>(null);
  const pret = useRef(false);
  const joue = useRef<{ id: string; n: number } | null>(null);
  const ref = useRef(seance);
  const ici = useCallback(() => (ref.current ? positionSeance(ref.current, Date.now() + (decalage.current ?? 0)) : 0), [decalage]);

  const commander = useCallback(
    async (quoi: "video" | "suivante" | "pause" | "jouer", id?: string) => {
      // (chez l'hôte, tout de suite : sa télé n'attend pas le serveur ; la réponse confirme, ou remet comme avant)
      const avant = ref.current;
      const ms = Date.now() + (decalage.current ?? 0);
      if (avant) {
        const k = videos.findIndex((x) => x.id === avant.video.id);
        const v = !hote ? undefined : quoi === "video" ? videos.find((x) => x.id === id) : quoi === "suivante" ? (videos[k + 1] ?? videos[0]) : undefined;
        const tout: TeleSeance | null =
          quoi === "pause"
            ? { ...avant, pause: positionSeance(avant, ms), n: avant.n + 1 }
            : quoi === "jouer"
              ? { video: avant.video, depart: ms - (avant.pause ?? 0) * 1000, n: avant.n + 1 }
              : v
                ? { video: v, depart: ms, n: avant.n + 1 }
                : null;
        if (tout) onSeance(tout);
      }
      // (🎞️ seul sur sa vidéo : sa pause à lui, rien ne part)
      if (seul) return;
      if (!hote && quoi !== "pause" && quoi !== "jouer") return;
      setOccupe(true);
      const r = await poster({ action: "tele", salon, quoi, ...(id ? { id } : {}) });
      setOccupe(false);
      if (!r.ok) {
        if (avant) onSeance(avant);
        return dire(String(r.j.error || "Ça n’a pas marché. Réessaie."));
      }
      if (r.j.seance) onSeance(r.j.seance as TeleSeance);
    },
    [salon, onSeance, dire, videos, decalage, hote, seul],
  );
  const commanderRef = useRef(commander);
  const finRef = useRef(onFin);
  const modeRef = useRef(mode);

  // (le lecteur suit ce que l'hôte a fait : une autre vidéo, la pause, la reprise)
  const suivre = useCallback(() => {
    const l = lecteur.current;
    const s = ref.current;
    if (!l || !pret.current || !s) return;
    const avant = joue.current;
    if (avant && avant.n === s.n && avant.id === s.video.id) return;
    joue.current = { id: s.video.id, n: s.n };
    const t = positionSeance(s, Date.now() + (decalage.current ?? 0));
    if (avant?.id !== s.video.id) {
      l.loadVideoById?.({ videoId: s.video.id, startSeconds: t });
      if (s.pause !== undefined) window.setTimeout(() => lecteur.current?.pauseVideo?.(), 700);
      return;
    }
    l.seekTo?.(t, true);
    if (s.pause !== undefined) l.pauseVideo?.();
    else l.playVideo?.();
  }, [decalage]);
  useEffect(() => {
    ref.current = seance;
    commanderRef.current = commander;
    finRef.current = onFin;
    modeRef.current = mode;
    suivre();
  });

  // (le lecteur de YouTube : créé à l'arrivée, en silence, sans ses commandes — c'est l'hôte qui mène)
  const sansVideo = !seance;
  useEffect(() => {
    const s0 = ref.current;
    if (simple || !s0) return;
    let fini = false;
    chargerYouTube()
      .then((YT) => {
        if (fini || !boite.current) return;
        const cible = document.createElement("div");
        boite.current.replaceChildren(cible);
        lecteur.current = new YT.Player(cible, {
          videoId: s0.video.id,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, mute: 1, start: Math.floor(ici()), playsinline: 1, rel: 0, modestbranding: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, origin: window.location.origin },
          events: {
            onReady: (e: { target?: Lecteur }) => {
              pret.current = true;
              joue.current = { id: s0.video.id, n: s0.n };
              e.target?.mute?.();
              if (s0.pause !== undefined) e.target?.pauseVideo?.();
              else e.target?.playVideo?.();
              suivre();
            },
            // (finie : chez l'hôte, la suivante de sa télé du jour ; 🎞️ sa vidéo gardée : il rejoint l'hôte)
            onStateChange: (e: { data?: number }) => {
              if (fini || e.data !== 0) return;
              if (modeRef.current === "hote") void commanderRef.current("suivante");
              else if (modeRef.current === "seul") finRef.current?.();
            },
          },
        }) as Lecteur;
      })
      .catch(() => {
        if (!fini) setSimple(true);
      });
    return () => {
      fini = true;
      pret.current = false;
      try {
        lecteur.current?.destroy?.();
      } catch {
        /* (déjà parti) */
      }
      lecteur.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simple, sansVideo]);

  // (toutes les 5 secondes : plus de deux secondes d'écart, on se recale ; arrêté sans que l'hôte l'ait voulu, on repart)
  useEffect(() => {
    if (simple) return;
    const id = window.setInterval(() => {
      const l = lecteur.current;
      const s = ref.current;
      if (!l || !pret.current || !s || s.pause !== undefined) return;
      const attendu = ici();
      const t = l.getCurrentTime?.();
      if (typeof t === "number" && Math.abs(t - attendu) > 2 && attendu < (s.video.duree || 1e6) - 2) l.seekTo?.(attendu, true);
      if (l.getPlayerState?.() === 2) l.playVideo?.();
    }, 5000);
    return () => window.clearInterval(id);
  }, [simple, ici]);

  // (le lecteur tout simple : chez l'hôte, la suivante à la fin de celle-ci ; 🎞️ sa vidéo gardée : il rejoint l'hôte)
  useEffect(() => {
    if (!simple || (!hote && !seul) || !seance || seance.pause !== undefined) return;
    const reste = Math.max(2, (seance.video.duree || 600) - positionSeance(seance, Date.now() + (decalage.current ?? 0)));
    const id = window.setTimeout(() => (hote ? void commanderRef.current("suivante") : finRef.current?.()), reste * 1000 + 800);
    return () => window.clearTimeout(id);
  }, [simple, hote, seul, seance, decalage]);

  const v = seance?.video;
  const enPause = seance?.pause !== undefined;
  const mettreLeSon = () => {
    const l = lecteur.current;
    l?.unMute?.();
    l?.setVolume?.(100);
    if (!enPause) l?.playVideo?.();
    setSon(true);
  };
  return (
    <>
      <div className="so-tele" style={{ width: largeur || "100%", height: Math.round(((largeur || 0) * 9) / 16) }} data-tele={v?.id ?? ""} data-n={seance?.n ?? 0} data-pause={enPause ? "1" : undefined} data-son={son ? "1" : "0"}>
        {!v ? (
          <p className="so-tele-vide">{hote ? P.sansVideos : P.pasDeTele}</p>
        ) : simple ? (
          !enPause && <iframe key={`${v.id}-${seance.n}-${son ? "son" : "muet"}`} className="so-lecteur" data-simple title={v.titre} src={lecteurYouTube(v.id, { debut: Math.floor(ici()), muet: !son, epure: true })} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <div ref={boite} className="so-lecteur" />
        )}
        {/* (🎞️ 21 novembre 2026 : en pause, chacun la lance — ensemble, pour tout le monde) */}
        {v && (enPause ? <Affiche v={v} action={{ nom: P.lancer, faire: () => void commander("jouer") }} /> : <Son actif={son} titre={v.titre} onSon={mettreLeSon} />)}
      </div>
      <div className="so-commandes" data-commandes={mode} style={{ width: largeur || "100%" }}>
        {v && (
          <button type="button" data-pause={enPause ? "reprendre" : "pause"} disabled={occupe} onClick={() => void commander(enPause ? "jouer" : "pause")}>
            {enPause ? P.reprendre : P.pause}
          </button>
        )}
        {hote && videos.length > 1 && (
          <button type="button" data-suivante disabled={occupe} onClick={() => void commander("suivante")}>
            {P.suivante}
          </button>
        )}
        {hote && videos.length > 0 && (
          <button type="button" data-choisir disabled={occupe} onClick={() => setChoix(true)}>
            {P.choisir}
          </button>
        )}
        {seul && onRejoindre && (
          <button type="button" data-rejoindre onClick={onRejoindre}>
            {P.rejoindre(prenomHote || "l’hôte")}
          </button>
        )}
      </div>
      {choix && (
        <Feuille onFermer={() => setChoix(false)}>
          <h2>{P.choisirTitre}</h2>
          <ul className="so-videos" data-videos>
            {videos.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  data-video={x.id}
                  className={x.id === v?.id ? "en-cours" : ""}
                  onClick={() => {
                    setChoix(false);
                    void commander("video", x.id);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={vignetteYouTube(x.id)} alt="" referrerPolicy="no-referrer" />
                  <span>{x.titre}</span>
                </button>
              </li>
            ))}
          </ul>
        </Feuille>
      )}
    </>
  );
}

// ─── 📺 la télé du salon : la sélection du jour, à la même seconde pour tous ───
/** (🎵 le lot M1) le morceau proposé qui passe, à l'heure du serveur ; `n` change à chaque morceau */
type MorceauTele = { id: string; titre: string; duree: number; depart: number; n: number };
type Courant = { id: string; t: number; titre: string; duree: number };

function TeleDuSalon({
  videos,
  decalage,
  largeur,
  morceau,
  onCourant,
  onFinie,
  aMonRythme,
  onVideo,
}: {
  videos: VideoSalon[];
  decalage: React.RefObject<number>;
  largeur: number;
  morceau?: MorceauTele | null;
  onCourant?: (titre: string) => void;
  onFinie?: (v: { id: string; titre: string }) => void;
  /** 📺 (27 novembre 2026) ma télé à moi : la sélection depuis le début, à mon rythme — la clé où je la retrouve */
  aMonRythme?: string;
  /** (🛋️ à mon rythme) la vidéo qui passe à ma télé vient de changer */
  onVideo?: (id: string) => void;
}) {
  // (🔊 21 novembre 2026 : la télé du salon part toute seule à l'arrivée, en silence ; un toucher met le son)
  const [son, setSon] = useState(false);
  const [simple, setSimple] = useState(false);
  const hote = useRef<HTMLDivElement>(null);
  const lecteur = useRef<Lecteur | null>(null);
  const morceauRef = useRef<MorceauTele | null>(morceau ?? null);
  // 📺 (à mon rythme) où j'en suis : la vidéo, l'heure où elle a commencé pour moi, ma pause ; retrouvée en revenant
  const ma = useRef<MaTele | null>(null);
  if (aMonRythme && !ma.current) ma.current = maTeleRetrouvee(aMonRythme, videos);
  const [enPause, setEnPause] = useState(false);
  const [entracte, setEntracte] = useState<{ k: number; fin: number; arret?: boolean } | null>(null);
  const [reste, setReste] = useState(0);
  // (🎵 ce qui passe : le morceau proposé tant qu'il n'est pas fini, sinon la radio — la sélection du jour, à sa seconde)
  const maintenant = useCallback((): Courant | null => {
    const ms = Date.now() + (decalage.current ?? 0);
    const x = ma.current;
    if (x) {
      const v = videos[x.i];
      if (!v) return null;
      // (le lecteur sait mieux que l'horloge où il en est : un chargement, une coupure)
      const l = lecteur.current?.getCurrentTime?.();
      const t = typeof l === "number" && Number.isFinite(l) && l > 0 ? l : ((x.pause ?? Date.now()) - x.depart) / 1000;
      return { id: v.id, t: Math.max(0, Math.min(t, v.duree || t)), titre: v.titre, duree: v.duree };
    }
    const m = morceauRef.current;
    if (m) {
      const d = m.duree >= 30 ? m.duree : 210;
      const t = (ms - m.depart) / 1000;
      if (t < d) return { id: m.id, t: Math.max(0, t), titre: m.titre, duree: d };
    }
    const p = positionTele(videos, ms);
    return p ? { id: videos[p.i].id, t: p.t, titre: videos[p.i].titre, duree: videos[p.i].duree } : null;
  }, [videos, decalage]);
  const [pos, setPos] = useState<Courant | null>(() => maintenant());
  // (😴 si je pars avant la fin : où j'en suis)
  useEffect(() => {
    teleEnCours = () => {
      const c = maintenant();
      return c ? { t: c.t, duree: c.duree } : null;
    };
    return () => {
      teleEnCours = null;
    };
  }, [maintenant]);
  // 📺 (à mon rythme) le salon sait où j'en suis (mes réactions, à leur seconde) ; rien pendant l'entracte
  const entracteRef = useRef(entracte);
  entracteRef.current = entracte;
  useEffect(() => {
    if (!aMonRythme) return;
    maTeleEnCours = () => {
      const x = ma.current;
      const c = maintenant();
      return x && c && !entracteRef.current ? { i: x.i, t: c.t } : null;
    };
    // (je reviens plus tard dans la journée : je reprends où j'en étais)
    const garder = () => {
      const x = ma.current;
      const c = maintenant();
      const k = entracteRef.current ? entracteRef.current.k : x?.i;
      const v = k === undefined ? undefined : videos[k];
      if (x && c && v) garderMaTele(aMonRythme, { id: v.id, t: entracteRef.current ? 0 : c.t, i: k!, le: Date.now() });
    };
    const minuteur = window.setInterval(garder, 5000);
    window.addEventListener("pagehide", garder);
    return () => {
      garder();
      window.clearInterval(minuteur);
      window.removeEventListener("pagehide", garder);
      maTeleEnCours = null;
    };
  }, [aMonRythme, maintenant, videos]);
  // (🎵 un autre morceau, ou la radio qui reprend : la télé change, à la bonne seconde, sans se refaire)
  const cleMorceau = morceau ? `${morceau.n}-${morceau.id}` : "radio";
  useEffect(() => {
    if (ma.current) return;
    morceauRef.current = morceau ?? null;
    const c = maintenant();
    setPos(c);
    if (c) lecteur.current?.loadVideoById?.({ videoId: c.id, startSeconds: c.t });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleMorceau]);
  useEffect(() => {
    onCourant?.(pos?.titre ?? "");
  }, [pos?.titre, onCourant]);
  useEffect(() => {
    if (pos?.id) onVideo?.(pos.id);
  }, [pos?.id, onVideo]);
  // (🎙️ lot 2 : une vidéo regardée un moment vient de finir — sa suite, en carte)
  const avantSuite = useRef<{ id: string; titre: string; depuis: number } | null>(null);
  useEffect(() => {
    const a = avantSuite.current;
    if (pos && a && a.id !== pos.id && Date.now() - a.depuis >= SUITE_APRES_MS) onFinie?.({ id: a.id, titre: a.titre });
    avantSuite.current = pos ? { id: pos.id, titre: pos.titre, depuis: Date.now() } : null;
    // (seulement quand la vidéo change)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos?.id]);

  // ─── 📺 à mon rythme : la fin, l'entracte, la suivante, la pause ───
  const lancer = useCallback(
    (k: number) => {
      const v = videos[k];
      if (!v) return;
      ma.current = { i: k, depart: Date.now(), pause: null };
      setEntracte(null);
      setEnPause(false);
      setPos({ id: v.id, t: 0, titre: v.titre, duree: v.duree });
      lecteur.current?.loadVideoById?.({ videoId: v.id, startSeconds: 0 });
    },
    [videos],
  );
  const finie = useCallback(() => {
    const x = ma.current;
    if (!x || !videos.length) return;
    try {
      lecteur.current?.pauseVideo?.();
    } catch {
      /* (rien) */
    }
    setEntracte({ k: (x.i + 1) % videos.length, fin: Date.now() + ENTRACTE_MS });
  }, [videos]);
  // (le compte à rebours de l'entracte ; arrêté : il attend mon toucher)
  useEffect(() => {
    if (!entracte || entracte.arret) return;
    const tic = () => {
      const r = Math.max(0, Math.ceil((entracte.fin - Date.now()) / 1000));
      setReste(r);
      if (r <= 0) lancer(entracte.k);
    };
    tic();
    const t = window.setInterval(tic, 250);
    return () => window.clearInterval(t);
  }, [entracte, lancer]);
  const pause = () => {
    const x = ma.current;
    if (!x) return;
    if (entracte) return setEntracte({ ...entracte, arret: true });
    if (x.pause === null) {
      x.pause = Date.now();
      lecteur.current?.pauseVideo?.();
      setEnPause(true);
    } else {
      x.depart += Date.now() - x.pause;
      x.pause = null;
      lecteur.current?.playVideo?.();
      setEnPause(false);
    }
  };
  const suivante = () => {
    const x = ma.current;
    if (!x || !videos.length) return;
    lancer(entracte ? entracte.k : (x.i + 1) % videos.length);
  };

  // (le lecteur tout simple : la suivante à la fin de celle-ci)
  useEffect(() => {
    if (!simple || !pos || enPause || entracte) return;
    const reste = Math.max(2, (pos.duree || 30) - pos.t);
    const id = window.setTimeout(() => (ma.current ? finie() : setPos(maintenant())), reste * 1000 + 800);
    return () => window.clearTimeout(id);
  }, [simple, pos, maintenant, enPause, entracte, finie]);
  // (le lecteur de YouTube : créé à l'arrivée, en silence et sans ses commandes ; il change de vidéo sans se refaire)
  useEffect(() => {
    if (simple) return;
    let fini = false;
    const p0 = maintenant();
    if (!p0) return;
    chargerYouTube()
      .then((YT) => {
        if (fini || !hote.current) return;
        const cible = document.createElement("div");
        hote.current.replaceChildren(cible);
        lecteur.current = new YT.Player(cible, {
          videoId: p0.id,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, mute: 1, start: Math.floor(p0.t), playsinline: 1, rel: 0, modestbranding: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, cc_load_policy: 0, origin: window.location.origin },
          events: {
            onReady: (e: { target?: Lecteur }) => {
              e.target?.mute?.();
              e.target?.playVideo?.();
            },
            // (finie : à mon rythme, l'entracte ; sinon la suivante, à sa seconde du moment — la radio, ou la file)
            onStateChange: (e: { data?: number }) => {
              if (fini || e.data !== 0) return;
              if (ma.current) return finie();
              const p = maintenant();
              if (p) {
                setPos(p);
                lecteur.current?.loadVideoById?.({ videoId: p.id, startSeconds: p.t });
              }
            },
          },
        }) as Lecteur;
      })
      .catch(() => {
        if (!fini) {
          setPos(maintenant());
          setSimple(true);
        }
      });
    return () => {
      fini = true;
      try {
        lecteur.current?.destroy?.();
      } catch {
        /* (déjà parti) */
      }
      lecteur.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simple]);

  const mettreLeSon = () => {
    const l = lecteur.current;
    l?.unMute?.();
    l?.setVolume?.(100);
    l?.playVideo?.();
    setSon(true);
  };
  const prochaine = entracte ? videos[entracte.k] : undefined;
  const enCours = aMonRythme && pos && !entracte ? videos.find((x) => x.id === pos.id) : undefined;
  return (
    <>
      <div className="so-tele-et" style={{ width: largeur || "100%" }}>
      <div className="so-tele" style={{ width: largeur || "100%", height: Math.round(((largeur || 0) * 9) / 16) }} data-tele={pos?.id ?? ""} data-son={son ? "1" : "0"} data-morceau={morceau ? morceau.id : undefined} data-pause={enPause ? "1" : undefined}>
        {!pos ? (
          <p className="so-tele-vide">{P.pasDeTele}</p>
        ) : simple ? (
          !enPause && !entracte && <iframe key={`${pos.id}-${son ? "son" : "muet"}`} className="so-lecteur" data-simple title={pos.titre} src={lecteurYouTube(pos.id, { debut: pos.t, muet: !son, epure: true })} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <div ref={hote} className="so-lecteur" />
        )}
        {pos && !entracte && <Son actif={son} titre={pos.titre} onSon={mettreLeSon} />}
        {enPause && !entracte && (
          <p className="so-en-pause" data-en-pause>
            {P.enPause}
          </p>
        )}
        {/* (📺 entre deux vidéos : on voit que c'en est une autre) */}
        {prochaine && entracte && (
          <div className="so-entracte" data-entracte={prochaine.id}>
            <small>{P.cestFini}</small>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={vignetteYouTube(prochaine.id)} alt="" referrerPolicy="no-referrer" />
            <b>{P.aSuivre(prochaine.titre)}</b>
            <small data-entracte-reste>{entracte.arret ? P.enAttente : P.dansN(reste)}</small>
          </div>
        )}
      </div>
      {aMonRythme && pos && (
        <div className="so-commandes" data-commandes style={{ width: largeur || "100%" }}>
          <button type="button" data-ma-pause={entracte ? (entracte.arret ? "attend" : "entracte") : enPause ? "reprendre" : "pause"} onClick={pause} disabled={Boolean(entracte?.arret)}>
            {enPause && !entracte ? P.reprendre : P.pause}
          </button>
          <button type="button" className={entracte ? "fort" : undefined} data-ma-suivante onClick={suivante}>
            {entracte ? P.lancerMaintenant : P.videoSuivante}
          </button>
        </div>
      )}
      </div>
      {/* (🎞️ comme YouTube : le titre, la chaîne, les vraies vues, l'ancienneté — sous la vidéo, jamais dessus) */}
      {enCours && (
        <div className="so-infos-tele" style={{ width: largeur || "100%" }}>
          <InfosSousLaVideo v={enCours} />
        </div>
      )}
    </>
  );
}

/** 📺 Ma télé à mon rythme : la vidéo (son rang dans la sélection), l'heure où elle a commencé pour moi, ma pause. */
type MaTele = { i: number; depart: number; pause: number | null };
const ENTRACTE_MS = 5000;
/** Où j'en étais aujourd'hui dans ce salon (la même vidéo, pas trop près de sa fin) ; sinon, la sélection depuis le début. */
function maTeleRetrouvee(cle: string, videos: VideoSalon[]): MaTele {
  try {
    if (typeof window === "undefined") throw new Error("serveur");
    const x = JSON.parse(window.localStorage.getItem(cle) ?? "null") as { id?: string; t?: number; i?: number; le?: number } | null;
    if (x && Number(x.le) > Date.now() - 6 * 3600_000) {
      const i = videos.findIndex((v) => v.id === x.id);
      if (i >= 0) {
        const t = Math.max(0, Number(x.t) || 0);
        return { i, depart: Date.now() - (t < (videos[i].duree || 0) - 8 ? t : 0) * 1000, pause: null };
      }
    }
  } catch {
    /* (rien de gardé) */
  }
  return { i: 0, depart: Date.now(), pause: null };
}
function garderMaTele(cle: string, x: { id: string; t: number; i: number; le: number }) {
  try {
    window.localStorage.setItem(cle, JSON.stringify(x));
  } catch {
    /* (tant pis : je reprendrai au début) */
  }
}

/**
 * 🎵 (le lot M1) LA BANDE DE LA PLATINE, sous la télé du salon de la musique : ce qui passe (« 🎵 Le choix de Léa », ou
 * « 📻 La radio du salon ») ; « Proposer un morceau » ; à suivre (le plus aimé d'abord) — un ❤️ fait monter celui d'un
 * autre, « Retirer » le sien ; un morceau proposé vient de finir : « C'était le choix de Léa » et « Voir sa fiche ».
 */
function BandePlatine({
  platine,
  radioTitre,
  cetait,
  onProposer,
  onCoeur,
  onRetirer,
  onVoirFiche,
}: {
  platine: PlatineVue | null;
  radioTitre: string;
  cetait: { q: string; prenom: string } | null;
  onProposer: () => void;
  onCoeur: (q: string) => void;
  onRetirer: () => void;
  onVoirFiche: (q: string) => void;
}) {
  const e = platine?.enCours;
  const file = platine?.file ?? [];
  return (
    <section className="so-platine" data-platine={e ? "morceau" : "radio"} aria-label="La platine du salon">
      <div className="so-pl-haut">
        <p className="so-pl-qui" data-passe={e ? e.q : "radio"}>
          <b>{e ? (e.mien ? PM.monChoix : PM.choix(e.prenom)) : PM.radio}</b>
          <span>{e ? e.video.titre : radioTitre}</span>
        </p>
        <button type="button" className="so-pl-proposer" data-proposer onClick={onProposer}>
          {e || file.length ? PM.proposer : PM.proposerSuivant}
        </button>
      </div>
      {cetait && (
        <p className="so-pl-cetait" role="status" data-cetait={cetait.q}>
          {PM.cetait(cetait.prenom)}
          <button type="button" onClick={() => onVoirFiche(cetait.q)}>
            {PM.voirFiche}
          </button>
        </p>
      )}
      {file.length > 0 && (
        <div className="so-pl-file" data-file={file.length}>
          <small>{PM.aSuivre}</small>
          <ol>
            {file.slice(0, 3).map((m) => (
              <li key={m.q} data-dans-file={m.q}>
                <span>
                  <b>{m.mien ? "Toi" : m.prenom}</b> · {m.video.titre}
                </span>
                {m.mien ? (
                  <button type="button" className="so-pl-retirer" data-retirer onClick={onRetirer}>
                    {PM.retirer}
                  </button>
                ) : (
                  <button type="button" className={`so-pl-coeur${m.aime ? " aime" : ""}`} data-coeur={m.q} aria-pressed={m.aime} aria-label={PM.aimer} onClick={() => onCoeur(m.q)}>
                    {m.aime ? "❤️" : "🤍"} {m.coeurs > 0 ? m.coeurs : ""}
                  </button>
                )}
              </li>
            ))}
          </ol>
          {platine?.maPlace ? <small data-ma-place={platine.maPlace}>{PM.maPlace(platine.maPlace)}</small> : null}
        </div>
      )}
    </section>
  );
}

/** 🎵 (le lot M1) « Proposer un morceau » : un lien YouTube, ou un clip de la radio du jour. */
function FeuilleMorceau({ salon, radio, onFermer, onFait }: { salon: string; radio: VideoSalon[]; onFermer: () => void; onFait: (p: PlatineVue, message: string) => void }) {
  const [lien, setLien] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  async function proposer(corps: { lien?: string; id?: string }) {
    setEnvoi(true);
    setErreur("");
    const r = await poster({ action: "proposer-morceau", salon, ...corps });
    setEnvoi(false);
    if (!r.ok || !r.j.platine) return setErreur(String(r.j.error || "Ça n’a pas marché. Réessaie."));
    const titre = String(r.j.titre ?? "");
    onFait(r.j.platine as PlatineVue, r.j.part ? PM.partTout(titre) : PM.propose(titre));
  }
  return (
    <Feuille onFermer={onFermer}>
      <div data-feuille-morceau>
        <h2>{PM.titreFeuille}</h2>
        <p className="so-sous">{PM.chapo}</p>
        <form
          className="so-pl-lien"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (lien.trim()) void proposer({ lien: lien.trim() });
          }}
        >
          <label htmlFor="so-lien-morceau">{PM.lien}</label>
          <input id="so-lien-morceau" name="lien" value={lien} onChange={(ev) => setLien(ev.target.value)} placeholder={PM.lienAide} inputMode="url" autoComplete="off" maxLength={300} data-champ="lien-morceau" />
          <button type="submit" disabled={envoi || !lien.trim()} data-envoyer-morceau>
            {PM.envoyer}
          </button>
        </form>
        {erreur && (
          <p className="so-refus" role="alert" data-erreur-morceau>
            {erreur}
          </p>
        )}
        {radio.length > 0 && (
          <>
            <h3 className="so-pl-ou">{PM.ouRadio}</h3>
            <ul className="so-pl-radio">
              {radio.slice(0, 8).map((v) => (
                <li key={v.id}>
                  <button type="button" disabled={envoi} data-clip-radio={v.id} onClick={() => void proposer({ id: v.id })}>
                    <b>{v.titre}</b>
                    <small>{v.chaine}</small>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Feuille>
  );
}

/**
 * 🔊 (21 novembre 2026) Par-dessus la vidéo : un toucher met le son (« 🔊 Touche pour le son », tant qu'elle est muette) ;
 * il couvre l'image — ni la barre de YouTube, ni sa pause, ni « Plus de vidéos » ne viennent la distraire.
 */
function Son({ actif, titre, onSon }: { actif: boolean; titre: string; onSon: () => void }) {
  return (
    <button type="button" className={`so-son${actif ? " a-son" : ""}`} data-son-bouton aria-label={actif ? titre : P.son} onClick={onSon}>
      {!actif && <span>{P.son}</span>}
    </button>
  );
}

/** ⏸ (la séance en pause) Son affiche, épurée : l'image, le titre, la chaîne ; l'hôte la lance d'un toucher. */
function Affiche({ v, action, attente }: { v: VideoSalon; action?: { nom: string; faire: () => void }; attente?: string }) {
  return (
    <div className="so-affiche" data-affiche>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={vignetteYouTube(v.id)} alt="" referrerPolicy="no-referrer" />
      <span className="so-affiche-bas">
        <b>{v.titre}</b>
        {v.chaine && <small>{v.chaine}</small>}
      </span>
      {action ? (
        <button type="button" className="so-lancer" data-jouer onClick={action.faire}>
          {action.nom}
        </button>
      ) : (
        attente && <span className="so-attente">{attente}</span>
      )}
    </div>
  );
}

/** 🗣️ Sa figurine vivante (en direct) : pendant son bonjour, sa bouche suit sa voix. */
function VivanteQuiParle({ v, hauteur, e, bonjour }: { v: FigurineVivante; hauteur: number; e: ExpressionVisage | null; bonjour?: string }) {
  const bouche = useBoucheDuBonjour(v.parle ? bonjour : null);
  return <FigurineVivanteVue v={v} hauteur={hauteur} e={e} bouche={bouche} />;
}

/**
 * ✨ (« Ma figurine ») Sa tête du jour, posée sur son corps sans sa tête — la même que partout. 🗣️ Pendant son bonjour, sa
 * tête « bouche ouverte » (chargée d'avance) passe devant quand sa voix est forte.
 */
function SaTeteDuJour({ p, tete, hauteur, muette, teinte }: { p: PresentSalon; tete: NonNullable<PresentSalon["tete"]>; hauteur: number; muette?: boolean; teinte?: string }) {
  const bouche = useBoucheDuBonjour(tete.parle ? p.bonjour : null);
  const pose = { left: `${tete.boite[0] * 100}%`, top: `${tete.boite[1] * 100}%`, width: `${tete.boite[2] * 100}%`, height: `${tete.boite[3] * 100}%` };
  return (
    <span className={`so-jour${muette && !bouche ? " muette" : ""}`} style={{ height: hauteur, width: Math.round(hauteur * tete.ratio) }} data-tete-du-jour data-bouche={bouche ? "1" : undefined} data-muette={muette && !bouche ? "1" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={tete.corps} alt="" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="so-jour-tete" src={tete.src} alt="" draggable={false} style={{ ...pose, ...(bouche ? { visibility: "hidden" } : {}) }} />
      {tete.parle && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="so-jour-parle" src={tete.parle} alt="" draggable={false} data-tete-parle style={{ ...pose, ...(bouche ? {} : { visibility: "hidden" }) }} />
      )}
      {/* (🎆 son grand moment : la couleur de l'émotion sur sa tête du jour) */}
      {teinte && (
        <span className="so-jour-teinte" style={pose}>
          <Teinte src={tete.src} couleur={teinte} />
        </span>
      )}
      {/* (🔥🎧❤️ « Elle change toute seule » : ce qu'elle porte, par-dessus — sans étiquettes, c'est petit ici) */}
      <Ornements o={p.ornements ? { ...p.ornements, boite: tete.boite } : null} etiquettes={false} />
    </span>
  );
}

/** 🚪 (l'entrée au salon) sa marche jusqu'à sa place ; sa pancarte qui brille ; les têtes tournées ; sa bouche muette ; sa bulle 🔊. */
const ENTREE_MS = 1500;
const ECLAT_MS = 1600;
const REGARD_MS = 800;
const REGARD_PROCHE_MS = 1200;
const MUETTE_MS = 1400;
const SON_MS = 6000;
/** (arrivé depuis moins que ça : il fait son entrée — le pouls bat toutes les 4 s ; moi, à l'ouverture) */
const ENTREE_FRAICHE_MS = 20_000;
const ENTREE_FRAICHE_MOI_MS = 10_000;
/** (« entre deux vidéos » : les dernières secondes d'une vidéo, ou les premières de la suivante) */
const ENTRE_DEUX_AVANT_S = 3;
const ENTRE_DEUX_APRES_S = 2;

/** 🎙️ (lot 2) une vidéo regardée au moins ce temps-là : sa suite, en carte, quand elle finit. */
const SUITE_APRES_MS = 20_000;

const STYLES = `
${STYLES_INFOS_VIDEO}
.so-suite{position:fixed;left:16px;right:16px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:30;margin:0 auto;max-width:488px;display:flex;align-items:stretch;gap:6px;border-radius:18px;padding:6px;background:#2b1424;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.so-suite-ouvrir{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;border:0;border-radius:14px;padding:8px 12px;background:linear-gradient(135deg,#ff6fbd,#FF2E9A 55%,#ff5a7a);color:#2a0f1f;font:inherit;text-align:left;cursor:pointer}
.so-suite-ouvrir b{font-size:15px;font-weight:900}
.so-suite-ouvrir span{max-width:100%;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.so-suite-fermer{flex:none;width:44px;border:0;border-radius:14px;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-size:16px;font-weight:900;cursor:pointer}
.so{min-height:100dvh;max-width:820px;margin:0 auto;padding:calc(10px + env(safe-area-inset-top)) 0 calc(32px + env(safe-area-inset-bottom));background:radial-gradient(130% 55% at 50% 0%,#3a1430 0%,#160711 62%);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,-apple-system,sans-serif;overflow-x:hidden;position:relative}
.so-centre{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px 20px;text-align:center}
.so-tele-attente{width:100%;aspect-ratio:16/9}
.so-grand{font-size:22px;font-weight:900;margin:0}
.so-retour{position:absolute;left:14px;top:calc(12px + env(safe-area-inset-top));color:#FFF4E6;text-decoration:none;font-size:28px;font-weight:900}
.so-age{display:flex;flex-direction:column;gap:10px;max-width:340px}
.so-age p{margin:0 0 4px;line-height:1.4}
.so-bouton{border:0;border-radius:999px;padding:12px 18px;font:inherit;font-weight:900;font-size:15px;color:#2a0f1f;background:linear-gradient(135deg,#ff6fbd,#FF2E9A 55%,#ff5a7a);cursor:pointer}
.so-bouton.clair{background:rgba(255,255,255,.12);color:#FFF4E6}
.so-bouton.petit{padding:9px 14px;font-size:14px}
.so-bouton.doux{background:rgba(255,255,255,.12);color:#FFF4E6}
.so-camera{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0}
.so-camera small{opacity:.75;font-size:12.5px;line-height:1.4;flex:1;min-width:90px}
.so-seance .so-bas{gap:8px;padding-top:8px}
.so-seance .so-temps{margin-top:6px}
.so-seance .so-commandes{margin-top:6px}
.so-seance .so-piece{overflow:visible}
.so-miroir{width:0;height:0;border-radius:50%;object-fit:cover;transform:scaleX(-1);background:#000}
.so-miroir.vue{width:40px;height:40px;box-shadow:0 0 0 2px #FF2E9A}
.so-bouton:disabled{opacity:.5}
.so-lien{color:#ff8fc8;font-weight:800}
.so-erreur{color:#ffb4c8}
.so-haut{display:flex;align-items:center;gap:10px;padding:0 12px 10px}
.so-rond{flex:none;width:40px;height:40px;border-radius:50%;border:0;display:grid;place-items:center;background:rgba(255,255,255,.1);color:#FFF4E6;font-size:20px;font-weight:900;text-decoration:none;cursor:pointer}
.so-rond.allume{background:rgba(255,46,154,.35);box-shadow:0 0 0 2px rgba(255,46,154,.6)}
/* 📷 (« tout pour tous ») la caméra : sa pastille rouge est dans son bouton, en bas ; la carte de la maquette */
.so-rec{display:inline-block;width:8px;height:8px;margin-right:7px;vertical-align:1px;border-radius:50%;background:#ff3b5c;box-shadow:0 0 0 3px rgba(255,59,92,.3);animation:so-clignote 1.2s steps(2) infinite}
@keyframes so-clignote{50%{opacity:.35}}
.so-fig.brille::after{content:"";position:absolute;left:50%;top:38%;width:115%;aspect-ratio:1;border-radius:50%;pointer-events:none;box-shadow:0 0 0 3px rgba(255,46,154,.85),0 0 28px 8px rgba(255,46,154,.45);animation:so-anneau 1.2s ease-out forwards}
@keyframes so-anneau{from{opacity:1;transform:translate(-50%,-50%) scale(.45)}to{opacity:0;transform:translate(-50%,-50%) scale(1.35)}}
/* ✨ une réaction : le bouton bondit, une onde ; elle vole jusqu'à mon Mini-moi et y éclate */
.so-reagir button{position:relative}
.so-reagir button.tape{animation:so-tape .5s ease-out}
.so-reagir button.tape::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none;animation:so-onde .6s ease-out}
@keyframes so-tape{0%{transform:scale(1)}30%{transform:scale(1.38)}60%{transform:scale(.92)}100%{transform:scale(1)}}
@keyframes so-onde{from{box-shadow:0 0 0 0 rgba(255,46,154,.75)}to{box-shadow:0 0 0 20px rgba(255,46,154,0)}}
.so-jaillit{position:fixed;z-index:60;font-size:30px;line-height:1;pointer-events:none;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))}
.so-jaillit.petit{font-size:19px}
.so-carte-camera ul{margin:4px 0 12px;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:1.35}
.so-citation{margin:0 0 14px;font-style:italic;font-weight:700;opacity:.85}
.so-actions{display:flex;gap:10px;flex-wrap:wrap}
/* ⏱ la ligne du temps, 💬 ce qui s'est dit */
.so-temps{display:flex;align-items:center;gap:8px;margin:8px auto 0;font-size:11.5px;font-weight:700;color:#ead3df;font-variant-numeric:tabular-nums;box-sizing:border-box;padding:0 12px}
.so-ligne{position:relative;flex:1;min-width:40px;height:6px;border-radius:3px;background:rgba(255,255,255,.14)}
.so-rempli{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:3px;background:linear-gradient(90deg,#ff6fbd,#FF2E9A)}
.so-tic{position:absolute;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--c,#F2C46B);box-shadow:0 0 0 2px #1c0d15}
.so-tic.moi{background:#fff}
/* 💬 (22 novembre 2026, « trop discrète, mal positionnée ») une bande sous la télé : le titre et le nombre, « Tout voir »,
   le dernier mot dit jusqu'où on en est */
.so-dit{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:calc(100% - 24px);min-height:36px;margin:6px auto 4px;border:0;border-radius:999px;padding:6px 8px 6px 12px;background:linear-gradient(135deg,rgba(255,46,154,.3),rgba(255,111,189,.14));box-shadow:inset 0 0 0 1.5px rgba(255,111,189,.55);color:#FFF4E6;font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.so-dit:active{transform:scale(.985)}
.so-dit-titre{flex:none;font-size:13px;font-weight:900}
.so-dit-dernier{flex:1;min-width:0;font-size:13px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.so-dit-dernier b{font-weight:800}
.so-dit.vide .so-dit-dernier{opacity:.7;font-size:12.5px}
.so-dit i{flex:none;width:24px;height:24px;display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.16);font-style:normal;font-weight:900;font-size:16px;line-height:1}
.so-dit-liste ul{margin:0 0 10px;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.so-dit-liste li{display:flex;gap:6px;align-items:center}
.so-dit-liste li>button:first-child{flex:1;min-width:0;display:flex;gap:8px;align-items:baseline;text-align:left;border:0;border-radius:12px;padding:9px 10px;background:rgba(255,255,255,.07);color:#FFF4E6;font:inherit;font-size:14px;cursor:pointer}
.so-dit-liste li>button.pour-moi{box-shadow:inset 0 0 0 1.5px rgba(242,196,107,.7)}
.so-dit-t{flex:none;font-variant-numeric:tabular-nums;opacity:.6;font-size:12px}
.so-ecoute{flex:none;border:0;border-radius:999px;padding:8px 11px;background:rgba(255,46,154,.25);color:#FFF4E6;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
/* 🎙️ le micro de la barre d'écriture (comme ma télé du jour) */
.so-ecrire{position:relative}
.so-ecrire .sd-micro{flex:none;width:42px;height:42px;padding:0;display:grid;place-items:center;border:1px solid rgba(255,255,255,.1);border-radius:50%;background:rgba(20,8,16,.55);color:#FFF4E6;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;transition:transform .15s ease,background .15s ease,box-shadow .15s ease;cursor:pointer}
.so-ecrire .sd-micro svg{width:20px;height:20px}
.so-ecrire .sd-micro.actif{transform:scale(1.28);background:#ff3b5c;box-shadow:0 0 0 9px rgba(255,59,92,.2),0 6px 18px rgba(255,59,92,.45)}
.so-ecrire .sd-enreg{position:absolute;left:0;right:150px;top:50%;margin-top:-22px;height:44px;box-sizing:border-box;border-radius:22px;background:#170816;display:flex;align-items:center;gap:9px;padding:0 14px;box-shadow:inset 0 0 0 1.5px rgba(255,90,110,.7);transform:translateX(var(--dx,0px));z-index:2}
.so-ecrire .sd-pt-rouge{width:10px;height:10px;border-radius:50%;background:#ff3b5c;flex:none;animation:so-clignote 1s steps(2) infinite}
.so-ecrire .sd-enreg b{font-weight:700;font-size:14px;font-variant-numeric:tabular-nums;flex:none}
.so-ecrire .sd-enreg canvas{flex:1;min-width:0;height:26px}
.so-ecrire .sd-glisse{font-weight:600;font-size:11px;color:#c08fb0;flex:none;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.so-rec,.so-ecrire .sd-pt-rouge,.so-reagir button.tape,.so-reagir button.tape::after,.so-fig.brille::after{animation:none}}
.so-titre{flex:1;min-width:0;display:flex;flex-direction:column}
.so-titre b{font-size:17px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.so-titre small{font-size:12.5px;opacity:.75}
.so-scene{position:relative;width:100%}
.so-tele{position:relative;margin:0 auto;background:#000;overflow:hidden}
.so-commandes{display:flex;gap:8px;margin:8px auto 0;box-sizing:border-box;padding:0 12px}
.so-commandes button{flex:1;min-height:40px;border:1px solid rgba(255,255,255,.16);border-radius:999px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer}
.so-commandes button.fort{background:#FF2E9A;border-color:#FF2E9A;color:#fff}
.so-commandes button:disabled{opacity:.45;cursor:default}
.so-commandes button:focus-visible{outline:3px solid #F5A23A;outline-offset:2px}
.so-en-pause{position:absolute;inset:0;z-index:3;margin:0;display:grid;place-items:center;background:rgba(0,0,0,.55);color:#fff;font-weight:800;font-size:15px;pointer-events:none}
.so-entracte{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:10px 16px;background:#0e070c;color:#FFF4E6;text-align:center}
.so-entracte img{width:min(42%,200px);aspect-ratio:16/9;object-fit:cover;border-radius:10px}
.so-entracte b{font-size:14px;line-height:1.3;max-width:100%;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.so-entracte small{font-size:12.5px;color:#c9b3bf;font-weight:700}
.so-lecteur,.so-lecteur iframe{width:100%;height:100%;border:0;display:block}
.so-son{position:absolute;inset:0;z-index:2;display:flex;align-items:flex-end;justify-content:center;padding:0 0 12px;border:0;background:transparent;color:#fff;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.so-son span{padding:8px 14px;border-radius:999px;background:rgba(0,0,0,.62);font-weight:800;font-size:13.5px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:so-son 2.4s ease-in-out infinite}
.so-son.a-son{cursor:default}
@keyframes so-son{0%,100%{opacity:.85}50%{opacity:1}}
.so-affiche{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;justify-content:flex-end;background:#000}
.so-affiche img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.so-affiche::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.78))}
.so-affiche-bas{position:relative;z-index:1;display:flex;flex-direction:column;gap:2px;padding:0 12px 10px}
.so-affiche-bas b{font-size:14.5px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.so-affiche-bas small{font-size:12px;opacity:.8}
.so-lancer{position:absolute;z-index:2;left:50%;top:42%;transform:translate(-50%,-50%);border:0;border-radius:999px;padding:12px 20px;font:inherit;font-weight:900;font-size:15px;color:#fff;background:rgba(0,0,0,.55);box-shadow:inset 0 0 0 2px rgba(255,255,255,.85);cursor:pointer;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
.so-attente{position:absolute;z-index:2;left:50%;top:42%;transform:translate(-50%,-50%);padding:8px 14px;border-radius:999px;background:rgba(0,0,0,.6);font-weight:800;font-size:13.5px;white-space:nowrap}
.so-tele-vide{margin:0;height:100%;display:grid;place-items:center;padding:0 20px;text-align:center;font-size:14px;opacity:.75}
.so-piece{position:relative;width:100%;overflow:hidden;background:linear-gradient(180deg,#3a1d2c,#1c0d15);isolation:isolate}
.so-pano{position:absolute;left:0;top:0;max-width:none;background-size:cover;object-fit:cover;pointer-events:none}
.so-fig{position:absolute;transform:translateX(-50%);padding:0;border:0;background:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;-webkit-tap-highlight-color:transparent;transition:opacity .4s,rotate .3s ease}
.so-fig img{height:100%;width:auto;max-width:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5));user-select:none}
.so-jour{position:relative;display:block;flex:none}
.so-jour img{position:absolute;left:0;top:0;width:100%;height:100%}
.so-jour img.so-jour-tete,.so-jour img.so-jour-parle{filter:none}
.so-quand{color:#f6b54b}
.so-fig small{position:absolute;bottom:3px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(0,0,0,.6);white-space:nowrap;max-width:110%;overflow:hidden;text-overflow:ellipsis}
.so-fig.moi small{background:#FF2E9A;color:#2a0f1f}
.so-fig.fantome{cursor:default;pointer-events:none}
.so-hab{position:absolute;transform:translateX(-50%);padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;-webkit-tap-highlight-color:transparent}
.so-hab .hab-fig{filter:drop-shadow(0 6px 8px rgba(0,0,0,.5)) drop-shadow(0 0 5px rgba(245,181,61,.45));transition:transform .5s cubic-bezier(.3,1.4,.5,1)}
.so-hab.parle.vers-d .hab-fig{transform:rotate(8deg) translateX(3px)}
.so-hab.parle.vers-g .hab-fig{transform:rotate(-8deg) translateX(-3px)}
.so-hab small{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;white-space:nowrap}
.so-habitue-badge{position:absolute;bottom:-3px;left:50%;transform:translateX(-50%);font-size:9.5px;font-weight:800;font-style:normal;color:#F5B53D;white-space:nowrap;padding:0 6px;border-radius:999px;background:rgba(0,0,0,.6)}
.so-bulle-habitue{bottom:calc(100% + 6px);max-width:170px;white-space:normal}
@media (prefers-reduced-motion:reduce){.so-hab .hab-fig{transition:none}}
.so-fig.dort{cursor:default;pointer-events:none}
.so-fig.dort img{filter:grayscale(.55) brightness(.72);transform:rotate(-7deg);transform-origin:50% 100%}
.so-fig.dort small{display:flex;flex-direction:column;align-items:center;max-width:none;padding:2px 8px;border-radius:10px;background:rgba(0,0,0,.6);font-weight:800;line-height:1.15}
.so-fig.dort small b{font-size:10.5px;font-weight:700;color:#e8d8ff}
.so-zzz{position:absolute;top:2%;right:6%;font-size:20px;font-style:normal;animation:so-zzz 2.6s ease-in-out infinite}
@keyframes so-zzz{0%{opacity:0;transform:translate(0,6px) scale(.8)}35%{opacity:1}100%{opacity:0;transform:translate(10px,-18px) scale(1.1)}}
@media (prefers-reduced-motion:reduce){.so-zzz{animation:none}}
.so-fig.fantome img{opacity:.92}
.so-fig.fantome small{background:rgba(0,0,0,.45);font-weight:700}
.so-fig.souvenir small{background:rgba(0,0,0,.45);font-weight:700}
.so-aussi{display:block;margin:6px auto 0}
.so-commandes button[data-rejoindre]{background:rgba(255,46,154,.25)}
.so-pop-fantome{left:50%;bottom:100%;font-style:normal}
.so-bulle-fantome{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);font-style:normal;white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis}
.so-fig.cache{opacity:.3}
.so-sans{font-size:34px}
.so-bulle{position:absolute;transform:translateX(-50%);margin:0;max-width:136px;padding:6px 10px;border-radius:14px;background:#fff;color:#2a0f1f;font-size:12.5px;font-weight:700;line-height:1.25;box-shadow:0 6px 16px -6px rgba(0,0,0,.6);z-index:900;animation:so-entre .25s ease-out}
button.so-bulle{border:0;font-family:inherit;text-align:left;cursor:pointer;display:flex;align-items:flex-end;gap:5px}
button.so-bulle i{font-style:normal;font-size:11px;opacity:.8}
button.so-bulle.aimee{box-shadow:0 0 0 2px #FF2E9A,0 6px 16px -6px rgba(0,0,0,.6)}
.so-bulle::after{content:"";position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);border:6px solid transparent;border-top-color:#fff;border-bottom:0}
.so-pop{position:absolute;transform:translateX(-50%);font-size:30px;z-index:901;animation:so-pop 2.1s ease-out forwards;pointer-events:none}
.so-vol{position:absolute;transform:translateX(-50%);font-size:28px;z-index:902;animation:so-vol 1.4s ease-in-out forwards;pointer-events:none}
.so-piece[data-gradin]{background-size:cover;background-position:center bottom}
.so-gradin-voile{position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(120% 90% at 50% 100%,rgba(20,8,14,0) 45%,rgba(20,8,14,.42) 100%)}
.so-place-libre{position:absolute;z-index:2;transform:translate(-50%,-78%);display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 2px rgba(255,226,160,.45);color:#ffe2a0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.so-place-libre b{position:relative;z-index:1;font-size:26px;font-weight:900;line-height:1}
.so-place-libre .so-libre{left:50%;top:100%;width:126%;height:36%}
.so-whatsapp{display:flex;flex-direction:column;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.08)}
.so-whatsapp small{font-size:13px;line-height:1.4;opacity:.8}
.so-whatsapp .so-bouton{text-align:center;text-decoration:none}
.so-libre{position:absolute;z-index:1;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgba(255,226,160,.75),rgba(255,190,110,.32) 55%,rgba(255,170,90,0));box-shadow:0 0 18px 4px rgba(255,200,120,.28);animation:so-libre 2.8s ease-in-out infinite}
@keyframes so-libre{0%,100%{opacity:.55}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.so-libre,.so-son span{animation:none;opacity:.8}}
.so-souvenir{white-space:normal;width:max-content;max-width:calc(100% - 40px);text-align:center;line-height:1.35;border-radius:14px;background:rgba(255,154,60,.92);color:#2b1b12;font-weight:800}
.so-indice{position:absolute;left:50%;top:10px;transform:translateX(-50%);margin:0;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.55);font-size:12.5px;white-space:nowrap;z-index:950}
@keyframes so-entre{from{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes so-pop{0%{opacity:0;transform:translate(-50%,8px) scale(.5)}20%{opacity:1;transform:translate(-50%,-6px) scale(1.15)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-34px) scale(1)}}
@keyframes so-vol{0%{opacity:0;transform:translate(-50%,0) scale(.6)}15%{opacity:1}100%{opacity:1;transform:translate(calc(-50% + var(--dx)),var(--dy)) scale(1.1)}}
.so-bas{padding:8px 14px 0;display:flex;flex-direction:column;gap:10px;max-width:560px;margin:0 auto}
/* (📱 27/11, le propriétaire : les émojis remontent, juste sous la salle, loin de la bande du bas) */
.so:not(.so-seance) .so-bas>.so-reagir{order:-1}
.so-info{margin:0;font-size:12.5px;opacity:.75;text-align:center}
.so-reagir button.so-jeu-rond{background:rgba(255,159,67,.22);width:36px;height:36px;font-size:18px}
.so-seance .so-reagir{gap:4px}
.so-seance .so-reagir button{width:36px;height:36px;font-size:18px}
.so-reagir button.so-jeu-rond:disabled{opacity:.4}
.so-defier{display:block;width:100%;margin:0 0 10px;background:linear-gradient(135deg,#ffb36b,#FF9F43);color:#2b1600}
.so-jeux{display:flex;justify-content:center;gap:8px;margin:2px 0 8px}
.so-reagir{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center}
.so-reagir span{font-size:13px;font-weight:800}
.so-reagir button{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.1);font-size:21px;cursor:pointer}
@media (max-width:440px){.so:not(.so-seance) .so-reagir{gap:4px}.so:not(.so-seance) .so-reagir button:not(.so-jeu-rond){width:38px;height:38px;font-size:19px}}
@media (max-width:440px){.so-seance .so-reagir{gap:2px}.so-seance .so-reagir button{width:32px;height:32px;font-size:16px}.so-seance .so-reagir>span{font-size:13px}}
.so-reagir small{font-size:12px;opacity:.65;width:100%;text-align:center}
.so-refus{margin:0;padding:8px 12px;border-radius:12px;background:rgba(255,80,110,.18);color:#ffc4d2;font-size:13.5px}
.so-ecrire{display:flex;gap:8px}
.so-sous-video{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:8px 10px;border-radius:14px;background:rgba(79,143,240,.16);font-size:13px;line-height:1.4}
.so-sous-video button small{display:block;font-weight:600;opacity:.75;font-size:11.5px}
.so-sous-video a{color:#8db8ff;font-weight:800}
.so-sous-boutons{display:flex;gap:8px;align-self:flex-end}
.so-ecrire input{flex:1;min-width:0;border:0;border-radius:999px;padding:11px 14px;font:inherit;font-size:15px;background:rgba(255,255,255,.1);color:#FFF4E6}
.so-ecrire input::placeholder{color:rgba(255,244,230,.55)}
.so-regles{margin:0;font-size:11.5px;opacity:.6;text-align:center}
.so-note{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(92vw,420px);margin:0;padding:10px 14px;border-radius:14px;background:rgba(20,6,14,.94);box-shadow:0 10px 30px -10px #000;font-size:14px;text-align:center;z-index:30}
.so-voile{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;z-index:40}
.so-feuille{position:relative;width:100%;max-width:520px;max-height:82dvh;overflow:auto;padding:22px 18px calc(22px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:#21101a;color:#FFF4E6}
.so-feuille h2{margin:0 0 6px;font-size:19px;font-weight:900}
.so-fermer{position:absolute;right:12px;top:12px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#FFF4E6;font-size:16px;cursor:pointer}
.so-chapo{margin:0 0 12px;opacity:.75;font-size:14px}
.so-fiche{display:flex;flex-direction:column;align-items:center;gap:10px;margin:0 0 14px;padding-top:6px;text-align:center}
.so-fiche.a-pancarte{padding-top:58px}
.so-fiche.a-coeur .so-grande{margin-bottom:24px}
.so-fiche h2{margin:0 0 2px}
.so-fiche small{opacity:.7;font-size:12.5px}
.so-bonjour{display:block;margin:8px auto 0;min-height:40px;padding:0 14px;border:0;border-radius:999px;background:rgba(245,162,58,.16);box-shadow:inset 0 0 0 1px rgba(245,162,58,.5);color:inherit;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer}
.so-grande{position:relative;isolation:isolate;display:flex;justify-content:center;align-items:flex-end;flex:none}
.so-halo{position:absolute;left:50%;bottom:-10%;width:min(170%,300px);aspect-ratio:1;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle,rgba(246,181,75,.5) 0%,rgba(255,46,154,.2) 38%,rgba(255,46,154,0) 68%);animation:so-brille 3.2s ease-in-out infinite;pointer-events:none;z-index:-1}
@keyframes so-brille{0%,100%{opacity:.5;transform:translateX(-50%) scale(.94)}50%{opacity:1;transform:translateX(-50%) scale(1.04)}}
.so-grande .so-jour img{filter:drop-shadow(0 8px 12px rgba(0,0,0,.5))}
.so-grande .so-jour img.so-jour-tete,.so-grande .so-jour img.so-jour-parle{filter:none}
.so-grande .so-une-image img{position:static;width:auto;height:100%}
.so-souffle{transform-origin:50% 100%;animation:so-souffle 4.5s ease-in-out infinite}
@keyframes so-souffle{0%,100%{transform:scale(1,1)}50%{transform:scale(1.006,1.012)}}
@media (prefers-reduced-motion: reduce){.so-halo,.so-souffle{animation:none}}
.so-fig-et{display:contents}
.so-fig{transform-origin:50% 100%}
.so-fig.entre{z-index:5000!important;pointer-events:none;animation:so-entree 1.5s ease-in-out both,so-pas .3s ease-in-out 5 alternate}
@keyframes so-entree{0%{translate:var(--ex) var(--ey)}62%{translate:0 var(--ey)}88%{translate:0 -6px}100%{translate:0 0}}
@keyframes so-pas{from{rotate:-4deg}to{rotate:4deg}}
.so-fig.regarde-g{rotate:-7deg}
.so-piece.so-en-moment .so-fig:not(.vedette){filter:brightness(.45) saturate(.7);transition:filter .3s,opacity .4s,rotate .3s ease}
.so-fig.vedette{opacity:0}
.so-carte-envoi{position:absolute;left:50%;bottom:10px;z-index:960;transform:translateX(-50%);animation:so-carte-monte .35s ease-out both}
.so-carte-envoi button{position:relative;display:flex;align-items:center;gap:7px;min-height:36px;padding:4px 12px 4px 4px;border:1px solid #ff6fbd;border-radius:999px;background:rgba(43,20,36,.93);color:#FFF4E6;font:inherit;font-weight:800;font-size:13px;white-space:nowrap;cursor:pointer;overflow:hidden;box-shadow:0 8px 20px -8px #000}
.so-carte-envoi i{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#FF2E9A;color:#fff}
.so-carte-envoi small{font-size:12px;font-weight:600;color:#d9c3cf}
.so-carte-temps{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--c,#FF2E9A);transform-origin:left;animation:so-carte-temps var(--duree,6s) linear both}
@keyframes so-carte-monte{from{transform:translate(-50%,14px);opacity:0}to{transform:translate(-50%,0);opacity:1}}
@keyframes so-carte-temps{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.so-carte-envoi{animation:none}.so-carte-temps{animation:none}}
.so-piece.so-en-moment .so-fig.sur-place:not(.vedette),.so-fig.sur-place{filter:drop-shadow(0 0 8px var(--c)) drop-shadow(0 0 18px var(--c));scale:1.08;transition:filter .2s,scale .2s}
.so-jour-teinte{position:absolute;pointer-events:none}
.so-fig.regarde-d{rotate:7deg}
.so-fig.eclat .pcte{animation:so-eclat 1.6s ease both}
@keyframes so-eclat{0%{scale:1;filter:none}20%{scale:1.22;filter:drop-shadow(0 0 10px rgba(255,210,122,.95))}70%{scale:1.05;filter:drop-shadow(0 0 6px rgba(255,210,122,.6))}100%{scale:1;filter:none}}
.so-jour.muette .so-jour-parle{visibility:visible!important;animation:so-muette .36s steps(1) infinite}
@keyframes so-muette{0%{opacity:1}50%{opacity:0}}
.so-son-bonjour{position:absolute;transform:translateX(-50%);min-width:44px;height:32px;border:0;border-radius:999px;padding:0 10px;background:#fff;color:#2a0f1f;font-size:16px;cursor:pointer;box-shadow:0 6px 14px rgba(0,0,0,.45);animation:so-son-entre .25s ease-out}
@keyframes so-son-entre{from{opacity:0;scale:.6}to{opacity:1;scale:1}}
@media (prefers-reduced-motion:reduce){.so-fig.entre,.so-fig.eclat .pcte,.so-jour.muette .so-jour-parle,.so-son-bonjour{animation:none}.so-fig.regarde-g,.so-fig.regarde-d{rotate:none}}
.so-signe{position:absolute;transform:translateX(-50%);width:44px;height:44px;border:0;border-radius:50%;background:#fff;font-size:22px;line-height:44px;padding:0;cursor:pointer;box-shadow:0 8px 18px rgba(0,0,0,.45);animation:so-signe 1.2s ease-in-out infinite}
@keyframes so-signe{0%,100%{rotate:-12deg}50%{rotate:14deg}}
.so-rejoindre{position:fixed;left:12px;right:12px;top:calc(64px + env(safe-area-inset-top));z-index:60;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;max-width:520px;margin:0 auto;padding:10px 12px;border-radius:18px;background:#1E0F18;color:#FFF4E6;box-shadow:0 14px 34px -10px #000,inset 0 0 0 1px rgba(255,255,255,.14)}
.so-rejoindre img{height:46px;width:auto}
.so-rejoindre b{flex:1 1 160px;font-size:14.5px}
.so-rejoindre span{display:flex;gap:8px}
.so-rejoindre button{min-height:40px;padding:0 14px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.so-rejoindre button.second{background:rgba(255,255,255,.12)}
.so-gestes,.so-motifs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.so-gestes button,.so-motifs button{border:0;border-radius:999px;padding:10px 14px;font:inherit;font-weight:800;font-size:14px;background:rgba(255,255,255,.1);color:#FFF4E6;cursor:pointer}
.so-motifs{flex-direction:column}
.so-motifs button{border-radius:14px;text-align:left}
.so-discret{display:flex;gap:14px;justify-content:center}
.so-discret button{border:0;background:none;color:#FFF4E6;opacity:.75;font:inherit;font-size:13.5px;text-decoration:underline;cursor:pointer}
.so-conv p{margin:0 0 6px;font-size:14px;line-height:1.35}
.so-conv p span{margin-left:6px;font-size:11px;opacity:.55}
.so-coeur{margin-left:6px;border:0;background:none;font-size:14px;cursor:pointer;padding:0 2px}
.so-coeur:disabled{cursor:default}
.so-ses-mots{display:flex;flex-direction:column;gap:6px;margin:0 0 12px}.so-ses-mots small{opacity:.7;font-size:12px}.so-ses-mots-liste{display:flex;gap:8px;overflow-x:auto}.so-ses-mots-liste button{flex:none;width:112px;display:flex;flex-direction:column;gap:3px;background:none;border:0;color:inherit;padding:0;font-weight:700;font-size:12px;cursor:pointer}.so-ses-mots-liste img{width:112px;aspect-ratio:16/9;object-fit:cover;border-radius:10px}
.so-passions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 12px;font-size:13px}
.so-passions b{font-size:12px;opacity:.7;margin-right:2px}
.so-passions span{border-radius:999px;padding:4px 10px;background:rgba(255,255,255,.1);font-weight:700}
.so-liens{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}
.so-liens a{text-decoration:none}
.so-ferme{font-size:12.5px;opacity:.6}
.so-moments{display:flex;flex-direction:column;gap:10px}
.so-moments .vide,.so-feuille .vide{opacity:.6;font-size:14px}
.so-moment{border-radius:14px;padding:12px;background:rgba(255,255,255,.07);display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center}
.so-moment p{margin:0;font-weight:800;line-height:1.3;grid-column:1}
.so-moment small{opacity:.65;font-size:12px;grid-column:1}
.so-moment button{grid-column:2;grid-row:1 / span 2}
.so-proches,.so-videos{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}
.so-proches button,.so-videos button{width:100%;display:flex;align-items:center;gap:12px;border:0;border-radius:14px;padding:8px 12px;background:rgba(255,255,255,.07);color:#FFF4E6;font:inherit;font-weight:800;font-size:15px;text-align:left;cursor:pointer}
.so-proches button.pris{background:rgba(255,46,154,.25);box-shadow:inset 0 0 0 2px #FF2E9A}
.so-proches button:disabled{opacity:.45}
.so-proches img,.so-rond-vide{width:42px;height:42px;border-radius:50%;object-fit:cover;background:rgba(255,255,255,.12);flex:none}
.so-proches span{flex:1}
.so-proches i{font-style:normal;color:#FF2E9A;font-size:18px}
.so-videos img{width:96px;aspect-ratio:16/9;object-fit:cover;border-radius:8px;flex:none}
.so-videos span{font-size:13.5px;line-height:1.25}
.so-videos button.en-cours{box-shadow:inset 0 0 0 2px #FF2E9A}
.so-commandes{display:flex;gap:8px;justify-content:center;margin:8px auto 0;flex-wrap:wrap}
.so-commandes button{border:0;border-radius:999px;padding:8px 14px;font:inherit;font-weight:800;font-size:13.5px;background:rgba(255,255,255,.12);color:#FFF4E6;cursor:pointer}
.so-commandes button:disabled{opacity:.5}
.so-seance .so-scene{padding-bottom:4px}
.so-conv p.moi b{color:#ff8fc8}
.so-conv .vide{opacity:.55}
.so-groupe{margin:12px 0 6px!important;font-size:12px!important;font-weight:900;text-transform:uppercase;letter-spacing:.04em;opacity:.6}
.so-tele-et{position:relative;margin:0 auto}
.so-infos-tele{margin:10px auto 0;box-sizing:border-box;padding:0 12px}
/* 🖥️ (maquette « Salon sur ordinateur », validée le 27/11) plus de colonne à droite : la vidéo au centre, la salle dessous
   comme des rangs de cinéma, et une seule barre flottante en bas — les réactions, les jeux, « Écris au salon » */
@media (min-width:1000px){
.so:not(.so-centre){max-width:960px;padding-left:16px;padding-right:16px;padding-bottom:calc(110px + env(safe-area-inset-bottom))}
.so:not(.so-centre) .so-haut{padding-left:12px;padding-right:12px}
.so:not(.so-centre) .so-scene{border-radius:18px;overflow:hidden}
.so-tele{border-radius:16px;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 20px 60px rgba(255,46,154,.18)}
.so-tele-et .so-commandes{position:absolute;right:14px;bottom:14px;width:auto!important;margin:0;padding:0;z-index:4}
.so-tele-et .so-commandes button{background:rgba(0,0,0,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
/* (audit UX, lot 4 : « 🔊 Touche pour le son » passait sous ❚❚ Pause et ⏭ — il va à gauche, les commandes restent à droite) */
.so-tele-et .so-son{justify-content:flex-start;padding:0 0 18px 14px}
/* (la note — « Tu t'assois… » — au-dessus de la barre, plus dessus) */
.so:not(.so-centre) .so-note{bottom:calc(96px + env(safe-area-inset-bottom))}
.so-infos-tele{padding:0 2px}
.so:not(.so-centre) .so-bas{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;margin:0;padding:8px;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;border-radius:30px;background:rgba(30,14,22,.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 0 0 1px rgba(255,255,255,.1),0 14px 40px rgba(0,0,0,.5)}
.so:not(.so-centre) .so-bas>*:not(.so-reagir):not(.so-jeux):not(.so-ecrire){order:-1;flex-basis:100%}
.so:not(.so-centre) .so-bas>.so-info,.so:not(.so-centre) .so-bas>.so-regles,.so:not(.so-centre) .so-reagir>span,.so:not(.so-centre) .so-reagir>small{display:none}
.so:not(.so-centre) .so-reagir{flex-wrap:nowrap}
.so:not(.so-centre) .so-bas>.so-reagir{order:0}
.so:not(.so-centre) .so-jeux{margin:0;padding:0 6px;border-left:1px solid rgba(255,255,255,.15);border-right:1px solid rgba(255,255,255,.15)}
.so:not(.so-centre) .so-jeux .so-bouton{white-space:nowrap}
.so:not(.so-centre) .so-ecrire{width:300px}
}
/* 📱 (audit UX, lot 4, 29 novembre 2026 : « Réagis » était sous le bas de l'écran d'un iPhone 14, le décor du gradin
   validé étant plus haut) dans un salon ouvert, les réactions flottent en bas de l'écran dès l'arrivée, comme sur un
   ordinateur ; le reste (jeux, « Écris au salon ») reste dessous. La séance, elle, tient déjà dans l'écran. */
@media (max-width:999px){
.so:not(.so-centre):not(.so-seance){padding-bottom:calc(92px + env(safe-area-inset-bottom))}
.so:not(.so-centre):not(.so-seance) .so-bas>.so-reagir{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;flex-wrap:nowrap;width:max-content;max-width:calc(100vw - 16px);box-sizing:border-box;margin:0;padding:6px 10px;border-radius:999px;background:rgba(30,14,22,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 0 0 1px rgba(255,255,255,.1),0 14px 40px rgba(0,0,0,.5);overflow-x:auto;scrollbar-width:none}
.so:not(.so-centre):not(.so-seance) .so-reagir::-webkit-scrollbar{display:none}
.so:not(.so-centre):not(.so-seance) .so-reagir button{flex:none}
.so:not(.so-centre):not(.so-seance) .so-reagir>small{display:none}
.so:not(.so-centre):not(.so-seance) .so-note{bottom:calc(76px + env(safe-area-inset-bottom))}
}
@media (prefers-reduced-motion: reduce){.so-pop,.so-vol,.so-bulle{animation:none!important}}
.so-platine{box-sizing:border-box;width:calc(100% - 24px);margin:6px auto 4px;padding:8px 10px;border-radius:16px;background:linear-gradient(135deg,rgba(242,196,107,.18),rgba(255,46,154,.12));box-shadow:inset 0 0 0 1.5px rgba(242,196,107,.45);display:flex;flex-direction:column;gap:6px}
.so-pl-haut{display:flex;align-items:center;gap:8px}
.so-pl-qui{flex:1;min-width:0;margin:0;display:flex;flex-direction:column;line-height:1.2}
.so-pl-qui b{font-size:13px;font-weight:900;color:#F2C46B}
.so-pl-qui span{font-size:12.5px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.so-pl-proposer{flex:none;min-height:40px;border:0;border-radius:999px;padding:8px 14px;background:#FF2E9A;color:#fff;font:inherit;font-size:13px;font-weight:900;cursor:pointer}
.so-pl-cetait{margin:0;display:flex;align-items:center;gap:8px;justify-content:space-between;font-size:13px;font-weight:800;padding:6px 10px;border-radius:12px;background:rgba(0,0,0,.25);animation:so-cetait .4s ease-out}
.so-pl-cetait button{border:0;border-radius:999px;padding:6px 12px;background:rgba(255,255,255,.14);color:#FFF4E6;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
@keyframes so-cetait{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.so-pl-file small{font-size:11.5px;font-weight:800;opacity:.75}
.so-pl-file ol{list-style:none;margin:2px 0;padding:0;display:flex;flex-direction:column;gap:4px}
.so-pl-file li{display:flex;align-items:center;gap:8px;font-size:12.5px}
.so-pl-file li span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.so-pl-coeur,.so-pl-retirer{flex:none;min-width:44px;min-height:32px;border:0;border-radius:999px;padding:4px 10px;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.so-pl-coeur.aime{background:rgba(255,46,154,.28)}
.so-sous{margin:0 0 12px;font-size:13.5px;opacity:.8;line-height:1.4}
.so-pl-lien{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.so-pl-lien label{width:100%;font-size:13px;font-weight:800}
.so-pl-lien input{flex:1;min-width:0;min-height:44px;box-sizing:border-box;border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:8px 12px;background:rgba(255,255,255,.06);color:#FFF4E6;font:inherit;font-size:15px}
.so-pl-lien button{min-height:44px;border:0;border-radius:999px;padding:8px 16px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;cursor:pointer}
.so-pl-lien button:disabled{opacity:.5;cursor:default}
.so-pl-ou{margin:16px 0 8px;font-size:14px;font-weight:900}
.so-pl-radio{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.so-pl-radio button{width:100%;text-align:left;border:0;border-radius:12px;padding:10px 12px;background:rgba(255,255,255,.07);color:#FFF4E6;font:inherit;display:flex;flex-direction:column;gap:2px;cursor:pointer}
.so-pl-radio b{font-size:14px;font-weight:800}
.so-pl-radio small{font-size:12px;opacity:.7}
.so-note-choix{position:absolute;top:-6px;left:50%;font-size:22px;line-height:1;font-style:normal;transform:translateX(-50%);animation:so-note-choix 1.4s ease-in-out infinite;pointer-events:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6));z-index:2}
@keyframes so-note-choix{0%,100%{transform:translate(-50%,0) rotate(-8deg)}50%{transform:translate(-50%,-8px) rotate(8deg)}}
.so-fig.danse > *:not(.so-note-choix):not(small){animation:so-danse .6s ease-in-out infinite;transform-origin:50% 100%}
.so-fig.chante > *:not(.so-note-choix):not(small){animation:so-chante 1s ease-in-out infinite;transform-origin:50% 100%}
@keyframes so-danse{0%,100%{transform:rotate(-7deg) translateY(0)}50%{transform:rotate(7deg) translateY(-6%)}}
@keyframes so-chante{0%,100%{transform:scale(1)}50%{transform:scale(1.04) rotate(2deg)}}
.so-fig.choix{filter:drop-shadow(0 0 10px rgba(242,196,107,.65))}
@media (prefers-reduced-motion: reduce){.so-note-choix,.so-fig.danse > *,.so-fig.chante > *,.so-pl-cetait{animation:none!important}}
`;

/**
 * 🎙️ (les jeux du salon, 26 novembre 2026) SES MOTS À LA SUITE DES VIDÉOS, sur sa fiche : seulement s'il en a publié
 * (jamais une ligne vide). Toucher la ligne les montre ; toucher une vidéo fait entendre son mot, sa vraie voix.
 */
function SesMots({ q }: { q: string }) {
  const [mots, setMots] = useState<MotDeQuelquun[]>([]);
  const [ouvert, setOuvert] = useState(false);
  const son = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    let fini = false;
    void fetch(`/api/direct/mots-video?de=${encodeURIComponent(q)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { mots?: MotDeQuelquun[] }) => !fini && setMots(Array.isArray(j.mots) ? j.mots : []))
      .catch(() => undefined);
    return () => {
      fini = true;
      son.current?.pause();
    };
  }, [q]);
  if (!mots.length) return null;
  return (
    <div className="so-ses-mots" data-ses-mots={mots.length}>
      <button type="button" className="so-bouton petit clair" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}>
        {PMOTS.sesMots}
      </button>
      {ouvert && (
        <>
          <small>{PMOTS.sesMotsSous}</small>
          <div className="so-ses-mots-liste">
            {mots.map((m) => (
              <button
                key={m.video}
                type="button"
                data-son-mot={m.video}
                onClick={() => {
                  son.current?.pause();
                  const a = new Audio(m.src);
                  son.current = a;
                  void a.play().catch(() => undefined);
                }}
              >
                <img src={vignetteYouTube(m.video)} alt="" loading="lazy" />
                <span>▶ {PMOTS.duree(m.duree)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
