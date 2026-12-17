"use client";

/**
 * 🎭 L'ONGLET « FIGURINES » : LA SCÈNE DU JOUR (lot SC1, `docs/univers/scene-du-jour.md` ; le serveur :
 * `lib/direct/scene-du-jour-serveur.ts`, la route `/api/direct/scene`).
 *
 * En haut, sa scène, puis celles de ses amis : « ✨ Entrer dans sa scène », un geste, et l'on est dedans. Depuis le lot
 * SM1 (10 décembre 2026), faire sa scène est une vraie mise en scène en quatre temps (`FaireMaScene`) : l'humeur, la scène
 * qui prend vie (son univers, ses surprises), sa touche, le partage. La scène est une recette (son humeur, son univers, sa
 * surprise, sa phrase, son effet, les amis entrés et leur geste) que la page joue en SVG et en CSS (`scene-plateau.ts`) :
 * rien à calculer sur le serveur. La liste est lue à l'ouverture de l'onglet, puis en y revenant (trente secondes après au
 * plus tôt) : jamais en boucle.
 */
import { EVENEMENT_ALLER_SCENE, luiParler, prendreSceneAttendue } from "./scene-conversation";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { QuestionsDuFil } from "@/app/ange-ou-demon/carte-fil";
import { Chaines } from "./chaine";
import { Rencontres } from "./rencontre";
import { FilPhotos, usePhotosCommentees } from "./photo-commentee/fil-photos";
import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  EFFETS_SCENE,
  ENVIES_SCENE,
  GESTES_SCENE,
  PHRASES_PROPOSEES,
  PHRASES_SCENE,
  FIL_EPURE,
  PHRASE_SCENE_MAX,
  SCENE,
  UNIVERS_DE_L_HUMEUR,
  adresseStudioScene,
  decorDe,
  decorPhotoDe,
  DECORS_PHOTO,
  STYLES_DECOR,
  imageDecorVide,
  placeDuDecor,
  type PlaceDecor,
  envieDe,
  gesteDe,
  REACTIONS_RUSH,
  reactionRushDe,
  type CleReactionRush,
  ENTREES_RUSH,
  rushesDeLHumeur,
  ACTIONS_PASSAGE,
  ACTIONS_PASSAGE_VIDEO,
  PASSAGES_A_L_OUVERTURE,
  passageDe,
  type ClePassage,
  type RushScene,
  entreeRushDe,
  type CleEntreeRush,
  listePrenoms,
  MOT_SCENE_MAX,
  poseDeScene,
  type CleGesteScene,
  type PosesVues,
  type EntreeVue,
  type QuiScene,
  type SceneVue,
  type ScenesDuJour,
  type VideoScene,
  SCENE_ICI,
  type VoixScene,
} from "@/lib/direct/scene-du-jour";
import { humeurDe, visageDeLHumeur } from "@/lib/direct/rituel";
import type { Humeur } from "@/lib/direct/ma-figurine";
import type { FigurineVue } from "@/lib/direct/talkie";
import { OngletVisible } from "./guide";
import { Feuille } from "./ma-figurine";
import { BoutonCreer } from "./choix-creer";
import { adresseRepondre } from "@/lib/direct/creer";
import { EVENEMENT_SCENE_HUMEUR, chargerMaFigurine, choisir, messageErreur, prendreHumeurPourLaScene } from "./rituel";
import { STYLES_PLATEAU, cameraDe, lumiereDe, plateauCalques } from "./scene-plateau";
import { QuiAFaitCa, STYLES_QUI_A_FAIT_CA } from "./qui-a-fait-ca";
import { EnvoyerMaFigurine, STYLES_ENVOYER_FIGURINE } from "./envoyer-ma-figurine";
import { arreterMusique, humeurDeLaMusique, jouerMusique, musiqueJoue, surMusique } from "./musique-scene";
import { dureeDuClip, fabriquerClip } from "./clip-du-soir";
import { chargerVideosFigurines } from "./fil-figurines";
import { ouvrirLaBoutique } from "./boutique/popup";
import { useVenteOuverte } from "./boutique/vente-ouverte";
import { PASSAGE_VIDEO_S, type PassagesVideo, type VideoFigurine } from "@/lib/direct/videos-figurines";

const ROUTE = "/api/direct/scene";
const RELIRE_MS = 30_000;
/** Envoyé par le rituel quand l'humeur du jour est posée (la scène vient de naître). */
export const EVENEMENT_SCENE_POSEE = "clikme-scene-posee";
// (sa scène part souvent avant que l'onglet ne soit monté — la feuille du matin y mène ensuite : on retient l'instant)
let posteeA = 0;
if (typeof window !== "undefined") window.addEventListener(EVENEMENT_SCENE_POSEE, () => (posteeA = Date.now()));
const vientDePartir = () => Date.now() - posteeA < 60_000;

async function lireScenes(): Promise<ScenesDuJour | null> {
  try {
    const r = await fetch(ROUTE, { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as ScenesDuJour;
  } catch {
    return null;
  }
}
async function poster<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as T & { error?: string };
    return r.ok ? j : { ...j, error: j.error || "Ce n’est pas parti. Réessaie." };
  } catch {
    return { error: "Pas de réseau. Réessaie." } as T & { error?: string };
  }
}

const emojiHumeur = (h: string) => humeurDe(h as Humeur)?.emoji ?? "";
const nomHumeur = (h: string) => humeurDe(h as Humeur)?.court ?? "";
const heure = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
};

/** Une figurine, avec son image de secours (sa tête de l'humeur n'est pas toujours faite). */
export function Fig({ src, secours, className, style }: { src: string; secours: string; className: string; style?: React.CSSProperties }) {
  // (l'image qui n'a pas voulu se charger : on prend celle de secours)
  const [ratee, setRatee] = useState("");
  const s = src && ratee !== src ? src : secours;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} style={style} src={s} alt="" draggable={false} onError={() => s !== secours && setRatee(src)} />;
}


/** L'image qui se charge vraiment : `src`, sinon `secours` (sa tête de l'humeur n'est pas toujours faite). */
function useImageSure(src: string, secours: string): string {
  const [ratee, setRatee] = useState("");
  useEffect(() => {
    if (!src || src === secours) return;
    let fini = false;
    const i = new Image();
    i.onerror = () => !fini && setRatee(src);
    i.src = src;
    return () => {
      fini = true;
    };
  }, [src, secours]);
  return src && ratee !== src ? src : secours;
}

/** 🎵 Le bouton de la musique (facultative) : 🔈 / 🔊. */
function BoutonMusique({ humeur }: { humeur: string }) {
  const [on, setOn] = useState(musiqueJoue);
  useEffect(() => surMusique(setOn), []);
  useEffect(() => humeurDeLaMusique(humeur), [humeur]);
  return (
    <button
      type="button"
      className="scp-son"
      aria-label={on ? "Couper la musique" : "Mettre la musique"}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation();
        if (on) arreterMusique();
        else jouerMusique(humeur);
      }}
      data-musique
    >
      {on ? "🔊" : "🔈"}
    </button>
  );
}

/** (📷 lot SM3 : `ici` et `voix` absents = inchangés ; `null` = retirés ; sinon le nom du fichier déjà déposé) */
type Habits = { decor: string; surprise: number; phrase: string; effet: string; envie: string; ici?: string | null; voix?: { nom: string; duree: number } | null };
const nomDecor = (d: string) => decorDe(d).nom;
const nomSurprise = (d: string, n: number) => decorDe(d).surprises[n] ?? "";

/** 🎙 (lot SM3) Sa vraie voix (5 s), sous la scène : un toucher la joue (jamais toute seule). */
function BoutonVoix({ voix }: { voix: VoixScene }) {
  const [joue, setJoue] = useState(false);
  const lecteur = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => lecteur.current?.pause(), []);
  return (
    <button
      type="button"
      className={`scp-voix${joue ? " joue" : ""}`}
      aria-label="Écouter sa voix"
      onClick={(e) => {
        e.stopPropagation();
        if (joue) {
          lecteur.current?.pause();
          setJoue(false);
          return;
        }
        const a = (lecteur.current ??= new Audio());
        a.src = voix.url;
        a.onended = () => setJoue(false);
        void a.play().then(() => setJoue(true)).catch(() => setJoue(false));
      }}
      data-voix
    >
      {joue ? "■" : "🔊"} {Math.round(voix.duree)} s
    </button>
  );
}

/**
 * 🎬 LE PLATEAU : la scène dessinée (`scene-plateau.ts`), sa bulle, et les amis entrés qui arrivent un à un, d'un geste.
 * `onToucher` : un toucher sur la scène (autre surprise, ou la rejouer).
 */
/**
 * 🟩 (lot P2) Sa figurine vivante posée dans le décor : son rush (9:16, la figurine y fait ≈ 85 % de la hauteur, les pieds
 * à ≈ 93 %) placé pour que ses pieds tombent sur `bas` et qu'elle fasse `h` de haut, en unités du cadre 360 × 440.
 */
const FIG_DANS_LE_RUSH = { haut: 0.85, pieds: 0.93 };
type BoiteFig = { x: number; bas: number; h: number; vol: boolean };
const placeDe = (boite: BoiteFig): React.CSSProperties => {
  const H = boite.h / FIG_DANS_LE_RUSH.haut;
  const W = (H * 9) / 16;
  const top = boite.bas - H * FIG_DANS_LE_RUSH.pieds;
  return { left: `${((boite.x - W / 2) / 360) * 100}%`, top: `${(top / 440) * 100}%`, width: `${(W / 360) * 100}%`, height: `${(H / 440) * 100}%` };
};
/**
 * 📸 (12 décembre 2026, cahier § 10) Où se tient une figurine dans un DÉCOR PHOTO : sa place (fraction de l'image 9:16,
 * qui a exactement le cadre de la scène). Un rush vert garde sa marge autour de la figurine (`FIG_DANS_LE_RUSH`) ; une
 * image (pose, tête d'un ami) se pose en 3:4, les pieds sur la place.
 */
/**
 * 📏 (12 décembre 2026, retour iPhone : « les figurines sont toutes petites ») Les places des décors sont calées à la taille
 * d'une personne ; une figurine à grosse tête s'y perd. Elle est agrandie d'autant, les pieds restent sur la place.
 */
const ECHELLE_PHOTO = 1.45;
const placePhoto = (place: PlaceDecor, rush: boolean): React.CSSProperties => {
  const p = { ...place, h: Math.min(0.62, place.h * ECHELLE_PHOTO) };
  if (!rush) return { left: `${p.x * 100}%`, top: `${(p.bas - p.h) * 100}%`, height: `${p.h * 100}%`, bottom: "auto" };
  const H = p.h / FIG_DANS_LE_RUSH.haut;
  // (une vidéo 9:16 dans un cadre 9:16 : même fraction en largeur qu'en hauteur)
  return { left: `${(p.x - H / 2) * 100}%`, top: `${(p.bas - H * FIG_DANS_LE_RUSH.pieds) * 100}%`, width: `${H * 100}%`, height: `${H * 100}%` };
};
function FigurineDansLeDecor({ r, boite, miroir = false, className = "", style }: { r: RushScene; boite: BoiteFig; miroir?: boolean; className?: string; /** 📸 sa place dans un décor photo */ style?: React.CSSProperties }) {
  return (
    <div className={`scp-vivante${boite.vol ? " scp-m-flotte" : ""}${className ? ` ${className}` : ""}`} style={style ?? placeDe(boite)} data-figurine-vivante={r.cle}>
      {/* (la clé : un autre rush se relance du début) */}
      <RushEnBoucle key={r.video} r={r} fond="transparent" style={{ width: "100%", height: "100%", ...(miroir ? { transform: "scaleX(-1)" } : {}) }} />
    </div>
  );
}

/**
 * 🎬 (lot P3, la maquette https://claude.ai/artifact/3iVBYpcZAJj7ubr9WPaecY) LES PASSAGES, joués dans la scène : à
 * l'ouverture, les derniers (`PASSAGES_A_L_OUVERTURE`) à la suite ; une tête touchée dans le public, le sien (avec sa voix).
 * L'ami arrive de l'autre côté, joue son action et dit sa phrase ; la figurine de la scène répond (son rush de réponse),
 * puis dit sa réponse, s'il en a écrit une. Sans rush vert : sa figurine en image.
 */
const TEMPS_PASSAGE = { dit: 450, repond: 3200, reponse: 3800, sort: 6400, suivant: 7000 };
function usePassages(passages: EntreeVue[], demande?: { cle: string; n: number } | null) {
  const [en, setEn] = useState<{ e: EntreeVue; phase: "entre" | "dit" | "repond" | "reponse" | "sort"; son: boolean } | null>(null);
  const cles = passages.map((e) => `${e.de.cle}:${e.le}:${e.reponse ?? ""}`).join("|");
  const liste = useRef(passages);
  useEffect(() => {
    liste.current = passages;
  }, [passages]);
  const jouer = useCallback((file: EntreeVue[], son: boolean) => {
    const minuteurs: number[] = [];
    let t = 0;
    file.forEach((e) => {
      const a = (ms: number, phase: "entre" | "dit" | "repond" | "reponse" | "sort") => minuteurs.push(window.setTimeout(() => setEn({ e, phase, son }), t + ms));
      a(0, "entre");
      a(TEMPS_PASSAGE.dit, "dit");
      a(TEMPS_PASSAGE.repond, "repond");
      if (e.reponse) a(TEMPS_PASSAGE.reponse, "reponse");
      a(TEMPS_PASSAGE.sort, "sort");
      t += TEMPS_PASSAGE.suivant;
    });
    minuteurs.push(window.setTimeout(() => setEn(null), t));
    return () => minuteurs.forEach((m) => window.clearTimeout(m));
  }, []);
  // (à l'ouverture : les derniers, à la suite, muets)
  useEffect(() => {
    if (!liste.current.length) return;
    return jouer(liste.current.slice(-PASSAGES_A_L_OUVERTURE), false);
  }, [cles, jouer]);
  // (une tête touchée : son passage, avec sa voix — un geste de sa part)
  useEffect(() => {
    if (!demande) return;
    const e = liste.current.find((x) => x.de.cle === demande.cle);
    if (!e) return;
    return jouer([e], true);
  }, [demande, jouer]);
  // (sa vraie voix, au moment où il parle)
  const voix = en?.phase === "dit" && en.son ? en.e.voix?.url : undefined;
  useEffect(() => {
    if (!voix) return;
    const a = new Audio(voix);
    void a.play().catch(() => undefined);
    return () => a.pause();
  }, [voix]);
  return en;
}

function PassagesDansLaScene({ en, boite, avecLui, photo }: { en: NonNullable<ReturnType<typeof usePassages>>; boite: BoiteFig; avecLui: boolean; /** 📸 décor photo : la place de la figurine de la scène et celle de l'ami */ photo?: { lui: PlaceDecor; ami: PlaceDecor } }) {
  const a = passageDe(en.e.passage);
  if (!a) return null;
  // (l'ami arrive du côté libre ; il se tourne vers la figurine de la scène)
  const cote = photo ? (photo.ami.x >= photo.lui.x ? "droite" : "gauche") : avecLui || boite.x <= 200 ? "droite" : "gauche";
  const ami: BoiteFig = { x: cote === "droite" ? 280 : 80, bas: Math.min(438, boite.bas + (boite.vol ? 24 : 10)), h: boite.h * 0.92, vol: false };
  const regard = a.cle === "accuse" ? "droite" : a.cle === "parle" ? "gauche" : null;
  const miroir = regard !== null && regard === cote;
  const dehors = en.phase === "sort";
  return (
    <>
      <div className={`scp-passage${dehors ? " sort" : ""} ${cote}`} data-passage={en.e.de.cle} data-action={a.cle}>
        {en.e.passageRush ? (
          <FigurineDansLeDecor r={en.e.passageRush} boite={ami} miroir={miroir} style={photo ? placePhoto(photo.ami, true) : undefined} />
        ) : (
          <div className={`scp-vivante${photo ? " scp-photo-fig" : ""}`} style={photo ? placePhoto(photo.ami, false) : placeDe(ami)}>
            <Fig className="scp-passage-fig" src={en.e.de.image} secours={en.e.de.image} />
          </div>
        )}
      </div>
      {en.e.dit && en.phase !== "reponse" && !dehors && (
        <p className={`scp-bulle-passage ${cote}${en.e.pancarte ? " pancarte" : ""}${en.phase === "entre" ? "" : " vue"}`} data-passage-dit>
          {en.e.dit}
          {en.e.voix && <small>{en.son ? "🔊 sa voix" : "🎙️ touche sa tête pour l’entendre"}</small>}
        </p>
      )}
      {(en.phase === "repond" || en.phase === "reponse") && (
        <span className={`scp-pop ${cote === "droite" ? "gauche" : "droite"}`} aria-hidden="true">
          {a.cle === "accuse" ? "😱" : a.cle === "malin" ? "😂" : a.cle === "hurle" ? "🙈" : "💬"}
        </span>
      )}
      {en.phase === "reponse" && en.e.reponse && (
        <p className={`scp-bulle-passage moi ${cote === "droite" ? "gauche" : "droite"} vue`} data-passage-reponse>
          {en.e.reponse}
        </p>
      )}
    </>
  );
}

export function ScenePlateau({
  humeur,
  decor,
  surprise = 0,
  effet,
  phrase,
  image,
  secours,
  graine,
  entrees = [],
  tour,
  clap = false,
  titre,
  bandeau,
  son = false,
  petite = false,
  poses,
  ici,
  photoFaite,
  voix,
  vivant,
  reponses,
  demande,
  onToucher,
}: {
  humeur: string;
  decor?: string | null;
  surprise?: number;
  effet?: string | null;
  phrase?: string | null;
  image: string;
  secours: string;
  graine: string;
  entrees?: EntreeVue[];
  tour: number;
  clap?: boolean;
  titre?: React.ReactNode;
  bandeau?: string;
  son?: boolean;
  petite?: boolean;
  /** 🧍 (lot SM2) ses poses faites : la scène prend celle qui va (`poseDeScene`), sinon le fauteuil */
  poses?: PosesVues;
  /** 📷 (lot SM3) sa photo « Là où je suis » (le décor), et sa voix */
  ici?: string;
  /** 📸 (DP2) sa scène en photo dans ce décor (sa figurine y est déjà, en action) */
  photoFaite?: string;
  voix?: VoixScene | null;
  /** 🟩 (P2) sa figurine vivante : son rush vert, détouré entre le décor et le premier plan (à la place de l'image) */
  vivant?: RushScene | null;
  /** 🎬 (P3) ses rushes de réponse aux passages ; `demande` : rejouer le passage de cet ami (une tête touchée) */
  reponses?: Record<string, RushScene>;
  demande?: { cle: string; n: number } | null;
  onToucher?: () => void;
}) {
  const base = useImageSure(image, secours);
  // (sur sa photo, debout si la pose est faite ; sinon le fauteuil)
  const pose = ici ? "debout" : poseDeScene(decor, surprise, humeur);
  const src = useImageSure((pose && poses?.[pose]) || base, base);
  const uid = useId();
  const calques = useMemo(() => plateauCalques({ humeur, decor, surprise, effet, image: src, graine, uid, ici }), [humeur, decor, surprise, effet, src, graine, uid, ici]);
  const vivante = vivant && !ici ? vivant : null;
  // (📸 12 décembre 2026 : toute scène se joue dans un décor photo, sauf « Là où je suis » ; les anciens univers dessinés ont le leur)
  const photo = ici ? null : decorPhotoDe(decor);
  // (🎬 P3 : les passages ; les entrées d'un simple geste arrivent comme avant)
  const passages = useMemo(() => (ici ? [] : entrees.filter((e) => e.passage)), [entrees, ici]);
  const en = usePassages(passages, demande);
  // (📸 DP2 : sa photo, au repos ; pendant un passage, la version vide et les figurines vivantes)
  const saPhoto = photo && photoFaite && !en ? photoFaite : "";
  const reponseDeLui = en && (en.phase === "repond" || en.phase === "reponse") ? reponses?.[passageDe(en.e.passage)?.repond ?? ""] : undefined;
  // (pendant un passage, sa figurine laisse la place : elle se décale vers la gauche)
  const saBoite = en && vivante ? { ...calques.boite, x: Math.min(calques.boite.x, 118) } : calques.boite;
  const sonRush = reponseDeLui ?? vivante;
  const vues = entrees.filter((e) => !e.passage || ici).slice(-4);
  const fin = 0.9 + vues.length * 1.1;
  return (
    <div
      className={`scd-scene scp${petite ? " petite" : ""}${clap ? " scp-entree" : ""}`}
      data-humeur={humeur}
      data-decor={decor || undefined}
      data-surprise={surprise || undefined}
      data-ici={ici ? "" : undefined}
      data-photo={photo ? "" : undefined}
      key={tour}
      style={{ ["--fin" as string]: `${fin}s` }}
      onClick={onToucher}
      role={onToucher ? "button" : undefined}
      tabIndex={onToucher ? 0 : undefined}
      onKeyDown={onToucher ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onToucher()) : undefined}
      aria-label={`Scène : ${nomHumeur(humeur)}, ${ici ? "là où je suis" : nomDecor(decor || "piece")}`}
    >
      {photo ? (
        // (📸 le décor photo, vide ; sa figurine à sa place (son rush vivant, sinon sa pose) ; les amis aux places libres)
        <div className={`scp-cam ${cameraDe(humeur)}`} data-decor-photo={photo.cle}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="scp-decor-photo" src={saPhoto || imageDecorVide(photo.cle)} alt="" draggable={false} />
          {/* (🎨 12 décembre 2026, « c'est tout rose » : la couleur de l'humeur, légère, sur le décor seulement, jamais sur la figurine) */}
          <span className="scp-photo-lumiere" style={{ background: lumiereDe(humeur).grade, opacity: Math.min(0.12, lumiereDe(humeur).go * 0.35) }} aria-hidden="true" />
          {saPhoto ? null : sonRush ? (
            <FigurineDansLeDecor r={sonRush} boite={saBoite} className="scp-lui" style={placePhoto(placeDuDecor(photo.cle, 0), true)} />
          ) : (
            <div className="scp-vivante scp-photo-fig" style={placePhoto(placeDuDecor(photo.cle, 0), false)}>
              <Fig className="scp-passage-fig" src={src} secours={base} />
            </div>
          )}
        </div>
      ) : vivante ? (
        // (🟩 P2 : le décor, sa figurine vivante détourée à sa place, puis le premier plan qui passe devant elle)
        <div className={`scp-cam ${cameraDe(humeur)}`} data-vivante>
          <div className="scp-calque" dangerouslySetInnerHTML={{ __html: calques.fond }} />
          {sonRush && <FigurineDansLeDecor r={sonRush} boite={saBoite} miroir={Boolean(reponseDeLui && reponseDeLui.cle === "debout" && saBoite.x > 200)} className="scp-lui" />}
          <div className="scp-calque" dangerouslySetInnerHTML={{ __html: calques.devant }} />
        </div>
      ) : (
        <div className={`scp-cam ${cameraDe(humeur)}`} dangerouslySetInnerHTML={{ __html: calques.svg }} />
      )}
      {phrase && <p className="scp-bulle">{phrase}</p>}
      {vues.map((e, i) => {
        const g = gesteDe(e.geste);
        const d = 0.9 + i * 1.1;
        // (📸 dans un décor photo, chaque ami prend une place libre du décor)
        const place = photo ? placePhoto(placeDuDecor(photo.cle, i + 1), false) : {};
        return (
          <div className={`scd-ami${photo ? " photo" : ""}`} key={e.de.cle} style={{ ["--d" as string]: `${d}s`, ["--x" as string]: `${66 + (i % 2) * 16 - Math.floor(i / 2) * 6}%`, ["--z" as string]: String(10 - i), ...place }}>
            <Fig className="scd-ami-fig" src={e.de.image} secours={e.de.image} />
            <span className={`scd-geste g-${e.geste}`} aria-hidden="true">
              {e.video ? "🎬" : e.rush ? entreeRushDe(e.rush.cle)?.e : g?.e}
            </span>
          </div>
        );
      })}
      {en && <PassagesDansLaScene en={en} boite={calques.boite} avecLui={Boolean(vivante)} photo={photo ? { lui: placeDuDecor(photo.cle, 0), ami: placeDuDecor(photo.cle, 1) } : undefined} />}
      {vues.length > 0 && <span className="scd-joie" aria-hidden="true" />}
      {titre && <div className="scp-titre">{titre}</div>}
      {son && <BoutonMusique humeur={humeur} />}
      {voix && <BoutonVoix voix={voix} />}
      {bandeau && (
        <p className="scp-surprise" key={`${tour}-${bandeau}`}>
          ✨ {bandeau}
        </p>
      )}
      {clap && (
        <div className="scp-clap" aria-hidden="true">
          <span>
            <b />
            Ta scène se prépare…
          </span>
        </div>
      )}
    </div>
  );
}

/** 🎬 La scène d'une carte (chez soi, chez ses amis, et sur la page du lien sans compte). */
export function Scene({ v, tour, petite, onToucher, demande }: { v: Pick<SceneVue, "humeur" | "tete" | "entrees" | "decor" | "surprise" | "effet" | "phrase" | "poses" | "ici" | "voix" | "vivant" | "reponses" | "photo"> & { de: { image: string; cle?: string; prenom?: string } }; tour: number; petite?: boolean; onToucher?: () => void; /** 🎬 (P3) rejouer le passage de cet ami */ demande?: { cle: string; n: number } | null }) {
  return (
    <ScenePlateau
      humeur={v.humeur}
      decor={v.decor}
      surprise={v.surprise}
      effet={v.effet}
      phrase={v.phrase}
      image={v.tete || v.de.image}
      secours={v.de.image}
      poses={v.poses}
      ici={v.ici}
      photoFaite={v.photo}
      voix={v.voix}
      vivant={v.vivant}
      reponses={v.reponses}
      demande={demande}
      graine={`${v.de.cle ?? v.de.prenom ?? ""}|${v.humeur}|${v.decor ?? ""}|${v.surprise ?? 0}`}
      entrees={v.entrees}
      tour={tour}
      petite={petite}
      son
      onToucher={onToucher}
    />
  );
}

/** Une carte : qui, son humeur, la scène, et ce qu'on peut y faire. */
/**
 * 💬 (lot FA2, le fil des figurines validé le 10 décembre 2026) Sous une scène : les deux derniers mots, « Voir les N
 * mots », une ligne pour écrire, et « 🎥 Répondre en vidéo » (le studio ＋ Créer, pour sa scène).
 */
function MotsDeLaScene({ v, onChange, epure = false, ecrire = false }: { v: SceneVue; onChange: (v: SceneVue) => void; /** 🧹 (FR2) le dernier mot seulement, la barre de la carte au-dessus */ epure?: boolean; /** 🧹 (FR2) la ligne pour écrire, ouverte par 💬 */ ecrire?: boolean }) {
  const [tous, setTous] = useState(false);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const champ = useRef<HTMLInputElement>(null);
  const mots = v.mots ?? [];
  const vus = tous ? mots : mots.slice(epure ? -1 : -2);
  // (🧹 FR2 : 💬 dans la barre ouvre la ligne et y met le curseur)
  useEffect(() => {
    if (epure && ecrire) champ.current?.focus();
  }, [epure, ecrire]);
  if (epure && !mots.length && !ecrire) return null;
  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    const t = texte.trim();
    if (!t || envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ scene?: SceneVue }>({ action: "mot", ...(v.moi ? {} : { cle: v.de.cle }), texte: t });
    setEnvoi(false);
    if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    setTexte("");
    onChange(j.scene);
  }
  return (
    <div className="scd-mots" data-mots>
      {!epure && (
      <div className="scd-actions">
        <button type="button" onClick={() => champ.current?.focus()} data-un-mot>
          💬 {mots.length ? `${mots.length} mot${mots.length > 1 ? "s" : ""}` : "Un mot"}
        </button>
        {!v.moi && !v.inconnu && (
          <a href={adresseStudioScene(v.de.cle)} data-repondre-scene>
            🎥 Répondre en vidéo
          </a>
        )}
      </div>
      )}
      {vus.map((m, i) => (
        <p key={`${m.le}-${i}`} className="scd-mot">
          <b>{m.moi ? "Toi" : m.de.prenom}</b> {m.texte}
        </p>
      ))}
      {mots.length > (epure ? 1 : 2) && !tous && (
        <button type="button" className="scd-lien scd-tous-mots" onClick={() => setTous(true)}>
          {PHRASES_SCENE.voirMots(mots.length)}
        </button>
      )}
      {(!epure || ecrire) && (
      <form className="scd-ecrire" onSubmit={(e) => void envoyer(e)}>
        <input ref={champ} value={texte} maxLength={MOT_SCENE_MAX} placeholder="Écris un mot…" aria-label="Écris un mot" onChange={(e) => setTexte(e.target.value)} data-ecrire-mot />
        <button type="submit" disabled={envoi || !texte.trim()}>
          Envoyer
        </button>
      </form>
      )}
      {erreur && <p className="scd-erreur">{erreur}</p>}
    </div>
  );
}

/**
 * 🎬 (FJ1, la maquette validée le 10 décembre 2026) Sous une scène : « Ils ont réagi avec leur figurine », leurs rushes
 * en boucle dans des ronds ; « 😂 Réagir avec ma figurine » ouvre ses rushes tournés (un toucher : elle part).
 */
function ReactionsVivantes({ v, rushes, onChange, seul }: { v: SceneVue; rushes: CleReactionRush[]; onChange: (v: SceneVue) => void; /** 🧹 (FR2) les ronds seuls, sans phrase (sous la scène) ; ou le bouton seul (dans la feuille 🎭) */ seul?: "ronds" | "bouton" }) {
  const [choisir, setChoisir] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const toutes = v.reactions ?? [];
  const mienne = toutes.find((r) => r.moi);
  if (!toutes.length && !rushes.length) return null;
  async function reagir(rush: CleReactionRush | "") {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ scene?: SceneVue }>({ action: "reagir", ...(v.moi ? {} : { cle: v.de.cle }), rush });
    setEnvoi(false);
    if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    setChoisir(false);
    onChange(j.scene);
  }
  return (
    <div className="scd-rv" data-reactions-vivantes>
      {toutes.length > 0 && seul !== "bouton" && (
        <div className="scd-rv-ronds">
          {!seul && <small>{toutes.length === 1 && mienne ? "Ta figurine a réagi :" : "Ils ont réagi avec leur figurine :"}</small>}
          {toutes.map((r) => (
            <span key={r.de.cle} className="scd-rv-rond" title={`${r.moi ? "Toi" : r.de.prenom} · ${reactionRushDe(r.rush)?.nom ?? ""}`} data-reaction-rush={r.rush}>
              <RushEnBoucle r={r} />
              <i aria-hidden="true">{reactionRushDe(r.rush)?.e}</i>
            </span>
          ))}
        </div>
      )}
      {rushes.length > 0 &&
        seul !== "ronds" &&
        (choisir ? (
          <div className="scd-rv-choix" role="group" aria-label="Réagir avec ma figurine">
            {REACTIONS_RUSH.filter((x) => rushes.includes(x.cle)).map((x) => (
              <button key={x.cle} type="button" className={mienne?.rush === x.cle ? "on" : ""} disabled={envoi} onClick={() => void reagir(x.cle)} data-reagir-rush={x.cle}>
                <b aria-hidden="true">{x.e}</b>
                {x.nom}
              </button>
            ))}
            {mienne && (
              <button type="button" disabled={envoi} onClick={() => void reagir("")} data-reagir-retirer>
                Retirer
              </button>
            )}
          </div>
        ) : (
          <button type="button" className="scd-rv-bouton" onClick={() => setChoisir(true)} data-reagir-figurine>
            {mienne ? `✓ ${reactionRushDe(mienne.rush)?.dit ?? ""} · Changer` : "😂 Réagir avec ma figurine"}
          </button>
        ))}
      {erreur && <p className="scd-erreur">{erreur}</p>}
    </div>
  );
}

/** 👥 Qui est déjà dans la scène : leurs têtes, leurs prénoms, leurs gestes. */
function Entres({ v }: { v: SceneVue }) {
  if (!v.entrees.length) return null;
  const autres = v.entrees.filter((e) => !e.moi).map((e) => e.de.prenom);
  const dedans = v.entrees.some((e) => e.moi);
  const qui = dedans ? (autres.length ? `${listePrenoms([...autres, "toi"])} êtes` : "Ta figurine est") : `${listePrenoms(autres)} ${autres.length > 1 ? "sont" : "est"}`;
  return (
    <p className="scd-entres" data-entres>
      <span className="scd-pile" aria-hidden="true">
        {v.entrees.slice(-3).map((e) => (
          <Fig key={e.de.cle} className="scd-pile-tete" src={e.de.image} secours={e.de.image} />
        ))}
      </span>
      <span>
        <b>{qui}</b> dans {v.moi ? "ta" : "sa"} scène · {v.entrees.map((e) => (e.video ? "🎬" : e.rush ? entreeRushDe(e.rush.cle)?.e : gesteDe(e.geste)?.e)).join(" ")}
      </span>
    </p>
  );
}

/** ⭕ En haut du fil : sa scène, celles de ses amis (un rond rose : il n'y est pas encore), et « ＋ Créer ». */
function Ronds({ etat, creer, onMaScene }: { etat: ScenesDuJour; creer: boolean; onMaScene: () => void }) {
  const aller = (cle: string) => document.querySelector(`#o-figurines [data-scene="${CSS.escape(cle)}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const m = etat.mienne;
  const vente = useVenteOuverte();
  return (
    <div className="scd-ronds" data-ronds>
      <button type="button" className="scd-rond" onClick={() => (m && !etat.soir ? aller(m.de.cle) : onMaScene())} data-rond="moi">
        <span>{m ? <Fig className="scd-rond-tete" src={m.tete || m.de.image} secours={m.de.image} /> : "＋"}</span>
        {m && <i>{emojiHumeur(m.humeur)}</i>}
        <small>Ta scène</small>
      </button>
      {etat.amis.map((v) => (
        <button key={v.de.cle} type="button" className={`scd-rond${v.entrees.some((e) => e.moi) ? "" : " neuf"}`} onClick={() => aller(v.de.cle)} data-rond={v.de.cle}>
          <span>
            <Fig className="scd-rond-tete" src={v.de.image} secours={v.de.image} />
          </span>
          <i>{emojiHumeur(v.humeur)}</i>
          <small>{v.de.prenom}</small>
        </button>
      ))}
      {creer && (
        <div className="scd-rond creer" data-creer-figurines>
          <BoutonCreer libelle="＋" />
          <small>Créer</small>
        </div>
      )}
      {/* 🛍️ (12/12) la boutique en un toucher, en pop-up — seulement quand la vente est ouverte */}
      {vente && (
        <button type="button" className="scd-rond boutique" onClick={() => ouvrirLaBoutique()} data-boutique-raccourci="figurines">
          <span aria-hidden="true">🛍️</span>
          <small>Boutique</small>
        </button>
      )}
    </div>
  );
}

const ilYA = (le: number) => {
  const m = Math.max(0, Math.round((Date.now() - le) / 60_000));
  if (m < 1) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : "hier";
};
const enMinutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/**
 * 🎬 (lot P5) LA VIDÉO ＋ Créer AVEC SES PASSAGES : jouée sur place ; à la seconde choisie par un ami, sa figurine vivante
 * apparaît 3 s par-dessus (son rush vert détouré, sa bulle, sa vraie voix : la vidéo se tait pendant ce temps) ; à la fin,
 * la figurine de l'auteur répond à chacun. Dessous : le public de têtes (toucher = la vidéo saute à son passage),
 * « 🎬 Passer dans sa vidéo » (amis des deux côtés), et pour l'auteur « ↩ Répondre ».
 */
const ROUTE_PASSAGES = "/api/direct/passages-video";
function VideoAvecPassages({ v, onVoir, epure = false }: { v: VideoFigurine; onVoir: (id?: string) => void; /** 🧹 (14 déc.) comme une scène : la vidéo se joue sur place, la barre 🎭 Entrer · 🎥 · ✉️ dessous */ epure?: boolean }) {
  const boite = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const son = useRef<HTMLAudioElement | null>(null);
  const dernier = useRef<string>("");
  const [p, setP] = useState<PassagesVideo | null>(null);
  const [lecture, setLecture] = useState(false);
  const [t, setT] = useState(0);
  const [fin, setFin] = useState<number | null>(null);
  const [passer, setPasser] = useState(false);
  const [seconde, setSeconde] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [choisi, setChoisi] = useState<string | null>(null);
  const [texte, setTexte] = useState("");
  // (les passages : lus quand la carte approche de l'écran, une fois)
  useEffect(() => {
    const el = boite.current;
    if (!el || p) return;
    let fini = false;
    const o = new IntersectionObserver(
      (x) => {
        if (!x.some((e) => e.isIntersecting)) return;
        o.disconnect();
        void fetch(`${ROUTE_PASSAGES}?id=${encodeURIComponent(v.id)}`)
          .then((r) => r.json())
          .then((j: { passages?: PassagesVideo }) => !fini && j.passages && setP(j.passages))
          .catch(() => undefined);
      },
      { rootMargin: "300px" },
    );
    o.observe(el);
    return () => {
      fini = true;
      o.disconnect();
    };
  }, [v.id, p]);
  const passages = useMemo(() => p?.passages ?? [], [p]);
  const actif = lecture && fin === null ? passages.find((x) => t >= x.seconde && t < x.seconde + PASSAGE_VIDEO_S) : undefined;
  // (sa vraie voix : la vidéo se tait pendant qu'elle parle)
  useEffect(() => {
    const cle = actif ? `${actif.de.cle}:${actif.seconde}` : "";
    if (cle === dernier.current) return;
    dernier.current = cle;
    son.current?.pause();
    son.current = null;
    const el = video.current;
    if (!actif?.voix || !el) {
      if (el) el.muted = false;
      return;
    }
    el.muted = true;
    const a = new Audio(actif.voix.url);
    son.current = a;
    a.onended = () => {
      if (video.current) video.current.muted = false;
    };
    void a.play().catch(() => {
      if (video.current) video.current.muted = false;
    });
  }, [actif]);
  // (à la fin : l'auteur répond, un par un, 3 s chacun)
  const reponses = passages.filter((x) => x.reponse);
  useEffect(() => {
    if (fin === null) return;
    if (fin >= reponses.length) {
      setFin(null);
      setLecture(false);
      return;
    }
    const k = window.setTimeout(() => setFin((n) => (n === null ? null : n + 1)), 3200);
    return () => window.clearTimeout(k);
  }, [fin, reponses.length]);
  useEffect(() => () => son.current?.pause(), []);
  function jouer(depuis = 0) {
    setFin(null);
    setPasser(false);
    setLecture(true);
    window.requestAnimationFrame(() => {
      const el = video.current;
      if (!el) return;
      el.currentTime = Math.max(0, depuis);
      el.muted = false;
      void el.play().catch(() => undefined);
    });
  }
  function ouvrirPasser() {
    setLecture(false);
    setFin(null);
    setPasser(true);
    setErreur("");
  }
  async function envoyer(x: { passage: ClePassage; dit: string; voix: { nom: string; duree: number } | null }) {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch(ROUTE_PASSAGES, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "passer", id: v.id, seconde, passage: x.passage, dit: x.dit, voix: x.voix }) });
      const j = (await r.json().catch(() => ({}))) as { passages?: PassagesVideo; error?: string };
      if (!r.ok || !j.passages) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
      setP(j.passages);
      jouer(seconde - 0.4);
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }
  async function repondre() {
    const e = passages.find((x) => x.de.cle === choisi);
    if (!e || envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch(ROUTE_PASSAGES, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "repondre", id: v.id, ami: e.de.cle, texte: texte.trim() }) });
      const j = (await r.json().catch(() => ({}))) as { passages?: PassagesVideo; error?: string };
      if (!r.ok || !j.passages) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
      setP(j.passages);
      setChoisi(null);
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }
  const surPlace = lecture || passer;
  const rep = fin !== null ? reponses[fin] : undefined;
  const rushRep = rep ? p?.reponses?.[passageDe(rep.passage)?.repond ?? ""] : undefined;
  const choisiE = passages.find((x) => x.de.cle === choisi);
  return (
    <div ref={boite} data-video-passages={v.id}>
      {surPlace ? (
        <div className="scd-vid scd-vid-sur-place">
          <video
            ref={video}
            src={v.url}
            poster={v.vignette}
            playsInline
            preload="metadata"
            controls={lecture && !actif && fin === null}
            onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
            onEnded={() => (reponses.length ? setFin(0) : setLecture(false))}
            data-video-sur-place
          />
          {actif && (
            <div className={`scd-vid-passage${passageDe(actif.passage)?.miroir ? " miroir" : ""}`} key={`${actif.de.cle}:${actif.seconde}`} data-passage-en-cours={actif.de.cle}>
              {actif.dit && <span className="scd-vid-bulle">{actif.dit}</span>}
              {actif.rush ? <RushEnBoucle key={actif.rush.video} r={actif.rush} className="scd-vid-rush" fond="transparent" /> : <Fig className="scd-vid-rush" src={actif.de.image} secours={actif.de.image} />}
              <small>
                {passageDe(actif.passage)?.e} {actif.moi ? "Toi" : actif.de.prenom}
              </small>
            </div>
          )}
          {rep && (
            <div className="scd-vid-passage auteur" key={`r:${rep.de.cle}`} data-reponse-en-cours={rep.de.cle}>
              <span className="scd-vid-bulle">
                @{rep.de.prenom} {rep.reponse}
              </span>
              {rushRep ? <RushEnBoucle key={rushRep.video} r={rushRep} className="scd-vid-rush" fond="transparent" /> : <Fig className="scd-vid-rush" src={v.tete || v.vignette} secours={v.vignette} />}
              <small>{v.moi ? "Toi" : v.prenom}</small>
            </div>
          )}
        </div>
      ) : (
        <button type="button" className="scd-vid" onClick={() => (passages.length || epure ? jouer(0) : onVoir(v.id))} data-video-figurine={v.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={v.vignette} alt="" loading="lazy" />
          {v.question && <span className="scd-vid-q">« {v.question} »</span>}
          <span className="scd-vid-d">{passages.length ? PHRASES_SCENE.passageVideoVoir : `▶ ${enMinutes(v.duree)}`}</span>
        </button>
      )}
      {passer && (
        <EntrerEnVrai prenom={v.prenom} envoi={envoi} onEntrer={(x) => void envoyer(x)} titre={PHRASES_SCENE.passageVideoTitre(v.prenom)} bouton={PHRASES_SCENE.passageVideoEntrer}>
          <label className="scd-dit" data-passage-seconde>
            <small>
              {PHRASES_SCENE.passageVideoSeconde} · {enMinutes(seconde)}
            </small>
            <input
              type="range"
              min={0}
              max={Math.max(0, Math.floor((v.duree - 0.5) * 10) / 10)}
              step={0.1}
              value={seconde}
              onChange={(e) => {
                const x = Number(e.target.value);
                setSeconde(x);
                if (video.current) video.current.currentTime = x;
              }}
            />
          </label>
        </EntrerEnVrai>
      )}
      {passages.length > 0 && (
        <div className="scd-public" data-public-video>
          <small>{v.moi ? PHRASES_SCENE.passageVideoPublic : PHRASES_SCENE.passageVideoPublicAmi}</small>
          <div className="scd-tetes">
            {passages.map((x) => (
              <button
                key={x.de.cle}
                type="button"
                className={choisi === x.de.cle ? "pris" : ""}
                aria-label={`${x.moi ? "Ton passage" : `Le passage de ${x.de.prenom}`} : ${passageDe(x.passage)?.nom ?? ""}`}
                onClick={() => {
                  jouer(x.seconde - 0.4);
                  if (v.moi) {
                    setChoisi(x.de.cle);
                    setTexte(x.reponse ?? "");
                  }
                }}
                data-tete-passage-video={x.de.cle}
              >
                <Fig className="scd-tete-img" src={x.de.image} secours={x.de.image} />
                <i aria-hidden="true">{passageDe(x.passage)?.e}</i>
              </button>
            ))}
          </div>
          {v.moi && choisiE && (
            <div className="scd-repondre" data-repondre-passage-video>
              <b>{PHRASES_SCENE.passageRepondre(choisiE.de.prenom)}</b>
              <small>{PHRASES_SCENE.passageVideoReponseAide}</small>
              <div>
                <input value={texte} maxLength={MOT_SCENE_MAX} onChange={(x) => setTexte(x.target.value)} aria-label={PHRASES_SCENE.passageRepondre(choisiE.de.prenom)} />
                <button type="button" disabled={envoi || (!texte.trim() && !choisiE.reponse)} onClick={() => void repondre()}>
                  {PHRASES_SCENE.passageReponseEnvoyer}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {erreur && <p className="scd-erreur">{erreur}</p>}
      {epure ? (
        // (🧹 la barre des scènes : 🎭 Entrer dans sa vidéo, sur place — jamais vers l'ancien fil de Découvrir)
        <div className="scd-barre" data-barre-video>
          {p?.peutPasser && (
            <button type="button" className="scd-barre-entrer" aria-pressed={passer} onClick={() => (passer ? setPasser(false) : ouvrirPasser())} data-passer-video>
              {passages.some((x) => x.moi) ? PHRASES_SCENE.barreRejouer : PHRASES_SCENE.barreEntrer}
            </button>
          )}
          {!v.moi && (
            <a className="scd-barre-rond" href={adresseRepondre(v.id, "parler")} aria-label={PHRASES_SCENE.barreVideo} data-repondre-video>
              🎥
            </a>
          )}
          {!v.moi && v.cle && (
            <button type="button" className="scd-barre-rond scd-barre-parler" onClick={() => luiParler(v.cle)} aria-label={PHRASES_SCENE.barreParler} data-lui-parler-video={v.cle}>
              ✉️
            </button>
          )}
        </div>
      ) : (
        p?.peutPasser &&
        !passer && (
          <button type="button" className="scd-puce scd-passer-video" onClick={ouvrirPasser} data-passer-video>
            {PHRASES_SCENE.passageVideoBouton}
          </button>
        )
      )}
    </div>
  );
}

/**
 * 🎥 Une vidéo ＋ Créer, publication du fil. 🧹 (14 décembre 2026, retour iPhone du propriétaire : « elle n'est pas comme
 * les autres, et Réagir renvoie vers l'ancien fil de Découvrir ») : la même carte qu'une scène — l'en-tête, la vidéo qui se
 * joue sur place, les têtes de ceux qui y sont passés, la barre 🎭 Entrer · 🎥 · ✉️ — et rien ne part vers Découvrir.
 */
function PostVideo({ v, onVoir }: { v: VideoFigurine; onVoir: (id?: string) => void }) {
  const n = v.reponses?.length ?? 0;
  const [menu, setMenu] = useState(false);
  const [efface, setEfface] = useState(false);
  async function effacer() {
    setMenu(false);
    const r = await fetch("/api/direct/videos-figurines", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "effacer", id: v.id }) }).catch(() => null);
    if (r?.ok) setEfface(true);
  }
  if (efface) return null;
  return (
    <article className={`scd-carte scd-post scd-epure scd-post-video${v.moi ? " moi" : ""}`} data-post-video={v.id}>
      <header>
        <Fig className="scd-avatar" src={v.tete || v.vignette} secours={v.vignette} />
        <b>{v.moi ? "Toi" : v.prenom}</b>
        <small>🎥 · {ilYA(v.le)}</small>
        {v.moi && (
          <span className="scd-menu">
            <button type="button" className="scd-menu-bouton" aria-label="Ta vidéo" aria-expanded={menu} onClick={() => setMenu((m) => !m)} data-menu-video>
              ⋯
            </button>
            {menu && (
              <span className="scd-menu-liste" role="menu">
                <button type="button" role="menuitem" onClick={() => void effacer()} data-effacer-video>
                  🗑️ Effacer ma vidéo
                </button>
              </span>
            )}
          </span>
        )}
      </header>
      <div className="scd-scene-boite">
        <VideoAvecPassages v={v} onVoir={onVoir} epure />
      </div>
      {n > 0 && (
        <p className="scd-aide">
          ↓ {n} réponse{n > 1 ? "s" : ""} en vidéo, à la suite
        </p>
      )}
    </article>
  );
}

/**
 * 🎬 (lot FJ3) LE FACE À FACE : lui à gauche (son rush « parle debout », sinon sa tête du jour), à droite l'ami entré avec
 * son rush, en écran partagé ; plusieurs amis : chacun son tour (4 s).
 */
function FaceAFace({ v }: { v: SceneVue }) {
  const avec = v.entrees.filter((e): e is EntreeVue & { rush: NonNullable<EntreeVue["rush"]> } => Boolean(e.rush));
  const [i, setI] = useState(0);
  useEffect(() => {
    if (avec.length < 2) return;
    const t = window.setInterval(() => setI((x) => x + 1), 4000);
    return () => window.clearInterval(t);
  }, [avec.length]);
  if (!avec.length) return null;
  const e = avec[i % avec.length];
  const r = entreeRushDe(e.rush.cle);
  return (
    <div className="scd-face" data-face-a-face>
      <figure>
        {v.face ? <RushEnBoucle r={v.face} /> : <Fig className="scd-face-tete" src={v.tete || v.de.image} secours={v.de.image} />}
        <figcaption>{v.moi ? "Toi" : v.de.prenom}</figcaption>
      </figure>
      <span className="scd-face-vs" aria-hidden="true">
        {r?.e}
      </span>
      <figure key={e.de.cle} data-face-ami={e.moi ? "moi" : e.de.prenom}>
        <RushEnBoucle r={e.rush} />
        <figcaption>
          {e.moi ? "Toi" : e.de.prenom} · {r?.nom}
        </figcaption>
      </figure>
    </div>
  );
}

/**
 * 🎭 (FR3, maquette validée le 12 décembre 2026) ENTRER AVEC SES RUSHES : la grille de ses vrais rushes verts, en boucle
 * (ceux qu'il n'a pas encore sous cadenas : un toucher ouvre la boutique) ; puis, s'il veut, 💬 une bulle, 🎙 sa voix ou
 * 🪧 une pancarte. La figurine de la scène répond toute seule avec le rush qui va (`ACTIONS_PASSAGE[].repond`).
 */
function EntrerAvecMesRushes({ prenom, envoi, ouverte, rushes, onEntrer }: { prenom: string; envoi: boolean; /** la grille ne joue que feuille ouverte */ ouverte: boolean; rushes: Record<string, RushScene>; onEntrer: (x: { passage: ClePassage; dit: string; voix: { nom: string; duree: number } | null; pancarte: boolean }) => void }) {
  const [action, setAction] = useState<ClePassage | null>(null);
  const [ajout, setAjout] = useState<"bulle" | "voix" | "pancarte" | null>(null);
  const [dit, setDit] = useState("");
  const [voix, setVoix] = useState<{ vue: VoixScene; nom: { nom: string; duree: number } } | null>(null);
  const miens = ACTIONS_PASSAGE.filter((a) => rushes[a.ami]);
  const fermes = ACTIONS_PASSAGE.filter((a) => !rushes[a.ami]);
  return (
    <div className="scd-mes-rushes" data-entrer-rushes>
      <b className="scd-mes-rushes-titre">{PHRASES_SCENE.feuilleEntrer(prenom)}</b>
      {miens.length ? <small>{PHRASES_SCENE.rushesChoisis}</small> : <small>{PHRASES_SCENE.rushesAucun}</small>}
      <div className="scd-mes-rushes-grille" role="radiogroup" aria-label={PHRASES_SCENE.rushesChoisis}>
        {miens.map((a) => (
          <button key={a.cle} type="button" role="radio" aria-checked={action === a.cle} className={action === a.cle ? "pris" : ""} onClick={() => setAction(a.cle)} data-passage-action={a.cle}>
            {ouverte ? <RushEnBoucle r={rushes[a.ami]} fond="#2a1626" className="scd-mes-rushes-video" /> : <span className="scd-mes-rushes-video" aria-hidden="true" />}
            <span>{a.nom}</span>
          </button>
        ))}
        {miens.length > 0 &&
          fermes.map((a) => (
            <button key={a.cle} type="button" className="ferme" onClick={() => ouvrirLaBoutique()} aria-label={`${a.nom} : ${PHRASES_SCENE.rushesCadenas}`} data-passage-ferme={a.cle}>
              <i aria-hidden="true">🔒</i>
              <span>{a.nom}</span>
            </button>
          ))}
      </div>
      {action && (
        <>
          <small>{PHRASES_SCENE.rushesAjoute}</small>
          <div className="scd-mes-rushes-ajouts">
            {(["bulle", "voix", "pancarte"] as const).map((k) => (
              <button key={k} type="button" className={ajout === k ? "pris" : ""} aria-pressed={ajout === k} onClick={() => setAjout((x) => (x === k ? null : k))} data-ajout={k}>
                {k === "bulle" ? PHRASES_SCENE.rushesBulle : k === "voix" ? PHRASES_SCENE.rushesVoix : PHRASES_SCENE.rushesPancarte}
              </button>
            ))}
          </div>
          {(ajout === "bulle" || ajout === "pancarte") && (
            <input className="scd-mes-rushes-champ" value={dit} maxLength={MOT_SCENE_MAX} onChange={(e) => setDit(e.target.value)} placeholder={ajout === "pancarte" ? PHRASES_SCENE.rushesPancarteAide : PHRASES_SCENE.rushesBulleAide} aria-label={ajout === "pancarte" ? PHRASES_SCENE.rushesPancarteAide : PHRASES_SCENE.rushesBulleAide} data-passage-dit-champ />
          )}
          {ajout === "voix" && <TaVoix voix={voix?.vue ?? null} onVoix={(vue, nom) => setVoix(vue && nom ? { vue, nom } : null)} />}
          <button
            type="button"
            className="scd-principal"
            disabled={envoi}
            onClick={() => onEntrer({ passage: action, dit: ajout === "bulle" || ajout === "pancarte" ? dit.trim() : "", voix: ajout === "voix" ? (voix?.nom ?? null) : null, pancarte: ajout === "pancarte" && Boolean(dit.trim()) })}
            data-passage-entrer
          >
            {PHRASES_SCENE.rushesEntrer}
          </button>
        </>
      )}
      {miens.length > 0 && fermes.length > 0 && <small className="scd-mes-rushes-cadenas">{PHRASES_SCENE.rushesCadenas}</small>}
    </div>
  );
}

/** 🎬 (P3) Entrer en vrai : ce que fait sa figurine (quatre actions), ce qu'elle dit, et sa vraie voix s'il veut. */
function EntrerEnVrai({ prenom, envoi, onEntrer, titre, bouton, children }: { prenom: string; envoi: boolean; onEntrer: (x: { passage: ClePassage; dit: string; voix: { nom: string; duree: number } | null }) => void; /** (P5) dans une vidéo */ titre?: string; bouton?: string; children?: React.ReactNode }) {
  const [action, setAction] = useState<ClePassage | null>(null);
  const [dit, setDit] = useState("");
  const [voix, setVoix] = useState<{ vue: VoixScene; nom: { nom: string; duree: number } } | null>(null);
  return (
    <div className="scd-en-vrai" data-entrer-en-vrai>
      <b>{titre ?? PHRASES_SCENE.passageTitre(prenom)}</b>
      {children}
      <div className="scd-passage-actions" role="radiogroup">
        {ACTIONS_PASSAGE_VIDEO.map((a) => (
          <button key={a.cle} type="button" role="radio" aria-checked={action === a.cle} className={action === a.cle ? "pris" : ""} onClick={() => setAction(a.cle)} data-passage-action={a.cle}>
            <i aria-hidden="true">{a.e}</i>
            <span>
              {a.nom}
              <small>
                {prenom} : {a.reaction}
              </small>
            </span>
          </button>
        ))}
      </div>
      <label className="scd-dit">
        <small>{PHRASES_SCENE.passageDit}</small>
        <input value={dit} maxLength={MOT_SCENE_MAX} onChange={(e) => setDit(e.target.value)} placeholder={PHRASES_SCENE.passageDitAide} data-passage-dit-champ />
      </label>
      <p className="scd-voix-titre">{PHRASES_SCENE.passageVoix}</p>
      <TaVoix voix={voix?.vue ?? null} onVoix={(vue, nom) => setVoix(vue && nom ? { vue, nom } : null)} />
      <button type="button" className="scd-principal" disabled={!action || envoi} onClick={() => action && onEntrer({ passage: action, dit: dit.trim(), voix: voix?.nom ?? null })} data-passage-entrer>
        {action ? (bouton ?? PHRASES_SCENE.passageEntrer) : PHRASES_SCENE.passageChoisis}
      </button>
    </div>
  );
}

/**
 * 🎬 (P3) LE PUBLIC : une tête par passage, sous la scène ; un toucher rejoue son passage (avec sa voix). Dans sa scène à
 * lui : « ↩ Répondre à … » (sa figurine le dit à la fin du passage).
 */
function PublicDesPassages({ v, onRevoir, onChange, epure = false }: { v: SceneVue; onRevoir: (cle: string) => void; onChange: (v: SceneVue) => void; /** 🧹 (FR2) les têtes, sans la phrase */ epure?: boolean }) {
  const passages = v.entrees.filter((e) => e.passage);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  if (!passages.length || v.ici) return null;
  const e = passages.find((x) => x.de.cle === choisi);
  async function repondre() {
    if (!e || envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ scene?: SceneVue }>({ action: "repondre", cle: e.de.cle, texte: texte.trim() });
    setEnvoi(false);
    if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    onChange(j.scene);
    setChoisi(null);
    onRevoir(e.de.cle);
  }
  return (
    <div className="scd-public" data-public>
      {!epure && <small>{v.moi ? PHRASES_SCENE.passagePublic : PHRASES_SCENE.passagePublicAmi}</small>}
      <div className="scd-tetes">
        {passages.map((x) => (
          <button
            key={x.de.cle}
            type="button"
            className={choisi === x.de.cle ? "pris" : ""}
            aria-label={`${x.moi ? "Ton passage" : `Le passage de ${x.de.prenom}`} : ${passageDe(x.passage)?.nom ?? ""}`}
            onClick={() => {
              onRevoir(x.de.cle);
              if (v.moi) {
                setChoisi(x.de.cle);
                setTexte(x.reponse ?? "");
              }
            }}
            data-tete-passage={x.de.cle}
          >
            <Fig className="scd-tete-img" src={x.de.image} secours={x.de.image} />
            <i aria-hidden="true">{passageDe(x.passage)?.e}</i>
          </button>
        ))}
      </div>
      {v.moi && e && (
        <div className="scd-repondre" data-repondre-passage>
          <b>{PHRASES_SCENE.passageRepondre(e.de.prenom)}</b>
          <small>{PHRASES_SCENE.passageReponseAide}</small>
          <div>
            <input value={texte} maxLength={MOT_SCENE_MAX} onChange={(x) => setTexte(x.target.value)} aria-label={PHRASES_SCENE.passageRepondre(e.de.prenom)} />
            <button type="button" disabled={envoi || (!texte.trim() && !e.reponse)} onClick={() => void repondre()}>
              {PHRASES_SCENE.passageReponseEnvoyer}
            </button>
          </div>
          {erreur && <p className="scd-erreur">{erreur}</p>}
        </div>
      )}
    </div>
  );
}

/**
 * 📸 (15 décembre 2026, le propriétaire : « ma figurine se met devant la scène au lieu d'être intégrée ») Sa scène publiée
 * sans sa photo intégrée (humeur du matin, ou photo pas encore faite) : le serveur la fait en fond dès qu'il rend ses
 * scènes ; sa carte demande où elle en est toutes les 5 s, deux minutes au plus, et la montre dès qu'elle est faite.
 */
function usePhotoDeMaScene(v: SceneVue): { url?: string; enCours?: boolean } {
  const cle = v.moi && !v.ici && !v.photo ? decorPhotoDe(v.decor).cle : "";
  const [etat, setEtat] = useState<{ cle: string; url?: string; enCours?: boolean }>({ cle: "" });
  useEffect(() => {
    if (!cle) return;
    let fini = false;
    let n = 0;
    let k = 0;
    const demander = async () => {
      const j = (await fetch(`${ROUTE}?photo=${encodeURIComponent(cle)}`, { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({}))) as { url?: string; enCours?: true };
      if (fini) return;
      n += 1;
      setEtat({ cle, url: j.url, enCours: Boolean(j.enCours) });
      if (!j.url && (j.enCours || n < 3) && n < 24) k = window.setTimeout(() => void demander(), 5000);
    };
    k = window.setTimeout(() => void demander(), 1500);
    return () => {
      fini = true;
      window.clearTimeout(k);
    };
  }, [cle]);
  return cle && etat.cle === cle ? etat : {};
}

function CarteScene({ v: vRecue, soir, onChange, onModifier, envoyee = false, sansAmis = false, rushes, entreesRush, mesRushes }: { v: SceneVue; soir: boolean; onChange: (v: SceneVue) => void; onModifier?: (etape: "humeur" | "scene") => void; envoyee?: boolean; sansAmis?: boolean; /** 🎬 (FJ1) ses rushes de réaction tournés */ rushes?: CleReactionRush[]; /** 🎬 (FJ3) ses rushes pour entrer, tournés */ entreesRush?: CleEntreeRush[]; /** 🎭 (FR3) ses rushes verts, par clé, pour la grille de « 🎭 Entrer » */ mesRushes?: Record<string, RushScene> }) {
  // (📸 15/12 : sa photo intégrée, dès qu'elle est faite, remplace sa figurine posée)
  const maPhoto = usePhotoDeMaScene(vRecue);
  const v = useMemo(() => (maPhoto.url ? { ...vRecue, photo: maPhoto.url } : vRecue), [vRecue, maPhoto.url]);
  const [tour, setTour] = useState(0);
  const [changer, setChanger] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [juste, setJuste] = useState(false);
  const [demande, setDemande] = useState<{ cle: string; n: number } | null>(null);
  // 🧹 (FR2) la feuille 🎭, la ligne 💬, le menu ⋯ de sa scène
  const [feuille, setFeuille] = useState(false);
  const [ecrire, setEcrire] = useState(false);
  const [menu, setMenu] = useState(false);
  const fermerFeuille = useCallback(() => setFeuille(false), []);
  const dedans = v.entrees.some((e) => e.moi);
  const prenoms = v.entrees.map((e) => e.de.prenom);
  async function entrer(g: CleGesteScene | null, rush?: CleEntreeRush, passage?: { passage: ClePassage; dit: string; voix: { nom: string; duree: number } | null; pancarte?: boolean }) {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ scene?: SceneVue }>({ action: "entrer", cle: v.de.cle, ...(g ? { geste: g } : {}), ...(rush ? { rush } : {}), ...(passage ? { passage: passage.passage, dit: passage.dit, ...(passage.voix ? { voix: passage.voix } : {}), ...(passage.pancarte ? { pancarte: true } : {}) } : {}) });
    setEnvoi(false);
    if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    setChanger(false);
    setJuste(true);
    setFeuille(false);
    onChange(j.scene);
    setTour((t) => t + 1);
  }
  const surprise = nomSurprise(v.decor || "piece", v.surprise ?? 0);
  const peutEntrer = !v.moi && !v.inconnu && !soir;
  // (les huit gestes et les rushes pour entrer : sous la scène avant, dans la feuille 🎭 maintenant)
  const gestes = (
    <div className="scd-gestes scd-gestes-fil">
      <p>{PHRASES_SCENE.passageSimpleGeste}</p>
      <div>
        {GESTES_SCENE.map((g) => (
          <button key={g.cle} type="button" disabled={envoi} onClick={() => void entrer(g.cle)}>
            <i>{g.e}</i>
            {g.nom}
          </button>
        ))}
      </div>
      {(entreesRush ?? []).length > 0 && (
        <div className="scd-entrer-rush" data-entrer-rush>
          <p>{PHRASES_SCENE.avecMonRush}</p>
          <div>
            {ENTREES_RUSH.filter((x) => (entreesRush ?? []).includes(x.cle)).map((x) => (
              <button key={x.cle} type="button" disabled={envoi} onClick={() => void entrer(null, x.cle)} data-entree-rush={x.cle}>
                <i>{x.e}</i>
                {x.nom}
              </button>
            ))}
          </div>
        </div>
      )}
      <a className="scd-lien scd-en-video" href={adresseStudioScene(v.de.cle)} data-entrer-video>
        {PHRASES_SCENE.enVideo}
      </a>
    </div>
  );
  if (FIL_EPURE) {
    return (
      <article className={`scd-carte scd-post scd-epure${v.moi ? " moi" : ""}`} data-scene={v.de.cle}>
        {v.moi && envoyee && (
          <p className="scd-envoyee" data-envoyee>
            {sansAmis ? (
              <>
                <b>✓ Ta scène est prête.</b> Envoie-la par WhatsApp : on y entre sans compte.
              </>
            ) : (
              <>
                <b>✓ Partagée</b> {v.seulement?.length ? `🔒 Ta scène est chez ${listePrenoms(v.seulement.map((q) => q.prenom))}` : "Ta scène est chez tous tes amis"}
              </>
            )}
          </p>
        )}
        <header>
          <Fig className="scd-avatar" src={v.de.image} secours={v.de.image} />
          <b>{v.moi ? PHRASES_SCENE.maScene : v.de.prenom}</b>
          <small title={`${nomHumeur(v.humeur)} · ${nomDecor(v.decor || "piece")}${surprise ? ` · ${surprise}` : ""}`}>
            {v.public ? "🌍 " : ""}
            {emojiHumeur(v.humeur)} · {heure(v.le)}
          </small>
          {!v.moi && v.prive && <span className="scd-prive">{PHRASES_SCENE.pourToiSeul}</span>}
          {v.moi && !soir && onModifier && (
            <span className="scd-menu">
              <button type="button" className="scd-menu-bouton" aria-label={PHRASES_SCENE.menuScene} aria-expanded={menu} onClick={() => setMenu((m) => !m)} data-menu-scene>
                ⋯
              </button>
              {menu && (
                <span className="scd-menu-liste" role="menu">
                  <button type="button" role="menuitem" onClick={() => (setMenu(false), onModifier("scene"))} data-modifier-scene>
                    ✏️ Modifier ma scène
                  </button>
                  <button type="button" role="menuitem" onClick={() => (setMenu(false), onModifier("humeur"))} data-changer-humeur>
                    Changer d’humeur
                  </button>
                </span>
              )}
            </span>
          )}
        </header>
        {envieDe(v.envie) && (
          <p className="scd-envie" data-envie={v.envie}>
            {envieDe(v.envie)?.e} {envieDe(v.envie)?.nom}
          </p>
        )}
        <div className="scd-scene-boite">
          <Scene v={v} tour={tour} demande={demande} onToucher={() => setTour((t) => t + 1)} />
          {maPhoto.enCours && !maPhoto.url && (
            <p className="scp-photo-etat en-cours scd-photo-carte" role="status" data-photo-etat>
              {PHRASES_SCENE.photoEnCours}
            </p>
          )}
          {!soir && (
            <span className="scd-badge-clip" title={PHRASES_SCENE.barreClipAide} aria-label={PHRASES_SCENE.barreClipAide}>
              {PHRASES_SCENE.barreClip}
            </span>
          )}
        </div>
        <PublicDesPassages v={v} epure onRevoir={(cle) => setDemande((d) => ({ cle, n: (d?.n ?? 0) + 1 }))} onChange={onChange} />
        <ReactionsVivantes v={v} rushes={rushes ?? []} onChange={onChange} seul="ronds" />
        <FaceAFace v={v} />
        <VideosDeLaScene v={v} />
        {v.moi && soir && prenoms.length > 0 && <ClipDuSoir v={v} />}
        <div className="scd-barre" data-barre>
          {peutEntrer && (
            <button type="button" className="scd-barre-entrer" onClick={() => setFeuille(true)} data-entrer-feuille>
              {juste || dedans ? PHRASES_SCENE.barreRejouer : PHRASES_SCENE.barreEntrer}
            </button>
          )}
          <button type="button" className={`scd-barre-rond${ecrire ? " on" : ""}`} aria-label={PHRASES_SCENE.barreMot} aria-pressed={ecrire} onClick={() => setEcrire((x) => !x)} data-un-mot>
            💬{(v.mots ?? []).length > 0 && <small>{(v.mots ?? []).length}</small>}
          </button>
          {!v.moi && !v.inconnu && (
            <a className="scd-barre-rond" href={adresseStudioScene(v.de.cle)} aria-label={PHRASES_SCENE.barreVideo} data-repondre-scene>
              🎥
            </a>
          )}
          {!v.moi && !v.inconnu && (
            <button type="button" className="scd-barre-rond scd-barre-parler" onClick={() => luiParler(v.de.cle)} aria-label={PHRASES_SCENE.barreParler} data-lui-parler={v.de.cle}>
              ✉️
            </button>
          )}
        </div>
        {erreur && !feuille && <p className="scd-erreur">{erreur}</p>}
        <MotsDeLaScene v={v} onChange={onChange} epure ecrire={ecrire} />
        {peutEntrer && (
          <Feuille ouverte={feuille} onFermer={fermerFeuille} titre={PHRASES_SCENE.feuilleEntrer(v.de.prenom)} className="scd-feuille scd-feuille-entrer">
            <EntrerAvecMesRushes prenom={v.de.prenom} envoi={envoi} ouverte={feuille} rushes={mesRushes ?? {}} onEntrer={(x) => void entrer(null, undefined, x)} />
            {gestes}
            <ReactionsVivantes v={v} rushes={rushes ?? []} onChange={onChange} seul="bouton" />
            {erreur && <p className="scd-erreur">{erreur}</p>}
          </Feuille>
        )}
      </article>
    );
  }
  return (
    <article className={`scd-carte scd-post${v.moi ? " moi" : ""}`} data-scene={v.de.cle}>
      {/* (🔔 le fil des figurines, maquette validée le 10 décembre 2026 : ce qu'on a fait de sa scène, en tête) */}
      {v.moi && !envoyee && v.entrees.length > 0 && (
        <p className="scd-nouveau" data-nouveau>
          🔔 {listePrenoms(v.entrees.map((e) => e.de.prenom))} {v.entrees.length > 1 ? "sont" : "est"} dans ta scène
        </p>
      )}
      {v.moi && envoyee && (
        <p className="scd-envoyee" data-envoyee>
          {sansAmis ? (
            <>
              <b>✓ Ta scène est prête.</b> Envoie-la par WhatsApp : on y entre sans compte.
            </>
          ) : (
            <>
              <b>✓ Partagée</b> {v.seulement?.length ? `🔒 Ta scène est chez ${listePrenoms(v.seulement.map((q) => q.prenom))}` : "Ta scène est chez tous tes amis"}
            </>
          )}
        </p>
      )}
      <header>
        <Fig className="scd-avatar" src={v.de.image} secours={v.de.image} />
        <span className="scd-qui">
          <b>{v.moi ? PHRASES_SCENE.maScene : v.de.prenom}</b>
          <small>
            {v.public ? "🌍 " : ""}
            {v.moi ? "" : "sa scène du jour · "}
            {emojiHumeur(v.humeur)} {nomHumeur(v.humeur)} · {nomDecor(v.decor || "piece")}
            {surprise ? ` · ${surprise}` : ""} · {heure(v.le)}
          </small>
        </span>
        {!v.moi && v.prive && <span className="scd-prive">{PHRASES_SCENE.pourToiSeul}</span>}
      </header>
      {envieDe(v.envie) && (
        <p className="scd-envie" data-envie={v.envie}>
          {envieDe(v.envie)?.e} {envieDe(v.envie)?.nom}
        </p>
      )}
      <Scene v={v} tour={tour} demande={demande} onToucher={() => setTour((t) => t + 1)} />
      {maPhoto.enCours && !maPhoto.url && (
        <p className="scp-photo-etat en-cours" role="status" data-photo-etat>
          {PHRASES_SCENE.photoEnCours}
        </p>
      )}
      <PublicDesPassages v={v} onRevoir={(cle) => setDemande((d) => ({ cle, n: (d?.n ?? 0) + 1 }))} onChange={onChange} />
      <FaceAFace v={v} />
      <VideosDeLaScene v={v} />
      {!soir && <p className="scd-annonce">{v.moi ? (prenoms.length ? PHRASES_SCENE.annonceMoiAvec(prenoms) : PHRASES_SCENE.annonceMoi) : PHRASES_SCENE.annonceAmi}</p>}
      <Entres v={v} />
      {/* 🌙 (lot SC3) 21 h : le clip de sa journée, s'il y a quelqu'un dedans (sinon rien, et aucun message triste) */}
      {v.moi && soir && prenoms.length > 0 && <ClipDuSoir v={v} />}
      {v.moi && !soir && onModifier && (
        <div className="scd-rangee scd-apres">
          <button type="button" className="scd-lien" onClick={() => onModifier("scene")} data-modifier-scene>
            ✏️ Modifier ma scène
          </button>
          <button type="button" className="scd-lien" onClick={() => onModifier("humeur")} data-changer-humeur>
            Changer d’humeur
          </button>
        </div>
      )}
      {!v.moi && (juste || dedans) && !changer && (
        <p className="scd-ok">
          ✓ {PHRASES_SCENE.entre(v.de.prenom)}
          {!soir && (
            <button type="button" className="scd-lien scd-changer" onClick={() => setChanger(true)}>
              {PHRASES_SCENE.rentrer}
            </button>
          )}
        </p>
      )}
      {/* (les huit gestes, tout de suite sous la scène : un toucher, et sa figurine entre ; pas chez un inconnu) */}
      {!v.moi && !v.inconnu && !soir && (
        <>
          {/* 🎬 (P3) entrer en vrai : une action, sa phrase, sa voix */}
          {(!(juste || dedans) || changer) && <EntrerEnVrai prenom={v.de.prenom} envoi={envoi} onEntrer={(x) => void entrer(null, undefined, x)} />}
          {(!(juste || dedans) || changer) && gestes}
          {erreur && <p className="scd-erreur">{erreur}</p>}
        </>
      )}
      <ReactionsVivantes v={v} rushes={rushes ?? []} onChange={onChange} />
      <MotsDeLaScene v={v} onChange={onChange} />
      {/* 💬 (menu à 4, lot L2) de sa scène à votre conversation */}
      {!v.moi && !v.inconnu && (
        <button type="button" className="scd-lui-parler" onClick={() => luiParler(v.de.cle)} data-lui-parler={v.de.cle}>
          💬 Lui parler
        </button>
      )}
    </article>
  );
}

/** Les humeurs du premier écran : de grandes tuiles (une question, huit réponses). */
const TUILES: { k: Humeur; d: string; c: string }[] = [
  { k: "joie", d: "De bonne humeur", c: "linear-gradient(135deg,#ffb547,#ff7a3d)" },
  { k: "rire", d: "Je ris aux larmes", c: "linear-gradient(135deg,#ff2e9a,#ff7a3d)" },
  // (😐 12/12, marius : « Normal » à la place d'« Euphorie »)
  { k: "normal", d: "Une journée tranquille", c: "linear-gradient(135deg,#6b7a8f,#a3b1c6)" },
  { k: "amour", d: "Le cœur qui bat", c: "linear-gradient(135deg,#ff4f7a,#ff9ad0)" },
  { k: "grimace", d: "D’humeur farceuse", c: "linear-gradient(135deg,#2bb673,#b6e03c)" },
  { k: "tete", d: "Journée « oh non »", c: "linear-gradient(135deg,#5a6b8c,#8a7a9c)" },
  { k: "tristesse", d: "Besoin de douceur", c: "linear-gradient(135deg,#3a6ea8,#6fa3d8)" },
  { k: "colere", d: "Faut que ça sorte", c: "linear-gradient(135deg,#b3264f,#ff5a3d)" },
];
type Qui = "amis" | "un" | "wa" | "tous";

/** 🔗 Le lien de sa scène, pour quelqu'un sans ClikMe : la feuille de partage du téléphone, sinon WhatsApp. */
async function envoyerLeLien(prenom: string): Promise<string> {
  const j = await poster<{ url?: string }>({ action: "lien" });
  if (!j.url) return j.error || "Le lien n’est pas prêt. Réessaie.";
  const texte = PHRASES_SCENE.messageLien(prenom);
  try {
    if (navigator.share) {
      await navigator.share({ text: texte, url: j.url });
      return "";
    }
  } catch {
    return "";
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texte} ${j.url}`)}`, "_blank", "noopener");
  return "";
}

/**
 * ☀️ FAIRE SA SCÈNE (lot SM1 : la maquette v3 validée le 10 décembre 2026). Quatre temps, une seule action principale
 * par écran : 1. « Comment tu te sens aujourd'hui ? », huit grandes tuiles ; 2. « Ta scène prend vie » : un clap, la
 * scène en grand (toucher : une autre surprise), « Change d'univers » en grandes vignettes, « C'est ma scène → » ;
 * 3. « Ta touche » (si on veut), dans une feuille ; 4. « Qui veux-tu faire entrer dans ta scène ? » et « PARTAGER MA
 * SCÈNE ». Rien ne part avant ce dernier toucher. `existante` : sa scène du jour, qu'il modifie.
 */
function FaireMaScene({ depart, existante, etapeDepart, poses, vivants, peutPublic = false, onFini, onAnnuler }: { depart: Humeur | null; existante: SceneVue | null; etapeDepart: "humeur" | "scene"; poses?: PosesVues; /** 🟩 (P2) ses rushes verts d'humeur */ vivants?: Record<string, RushScene>; peutPublic?: boolean; onFini: (v: SceneVue | null) => void; onAnnuler?: () => void }) {
  const [etape, setEtape] = useState<"humeur" | "scene" | "partage">(depart || etapeDepart === "scene" ? "scene" : "humeur");
  const [humeur, setHumeur] = useState<Humeur>(depart ?? ((existante?.humeur as Humeur) || "joie"));
  const [h, setH] = useState<Habits>(() => ({
    decor: depart && depart !== existante?.humeur ? UNIVERS_DE_L_HUMEUR[depart] || "piece" : existante?.decor || (depart ? UNIVERS_DE_L_HUMEUR[depart] : "") || "piece",
    surprise: depart && depart !== existante?.humeur ? 0 : (existante?.surprise ?? 0),
    phrase: existante?.phrase ?? "",
    effet: existante?.effet ?? "",
    envie: existante?.envie ?? "",
  }));
  const [qui, setQui] = useState<Qui>(existante?.seulement?.length ? "un" : existante?.public && peutPublic ? "tous" : "amis");
  const [choisis, setChoisis] = useState<Set<string>>(() => new Set((existante?.seulement ?? []).map((q) => q.cle)));
  const [amis, setAmis] = useState<QuiScene[] | null>(null);
  const [tour, setTour] = useState(0);
  const [clap, setClap] = useState(Boolean(depart));
  const [bandeau, setBandeau] = useState("");
  const [touche, setTouche] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [fig, setFig] = useState<FigurineVue | null>(null);
  // 📷 (lot SM3) sa photo d'ici et sa voix, telles qu'on les voit (adresses signées)
  const [iciUrl, setIciUrl] = useState(existante?.ici ?? "");
  const [voixVue, setVoixVue] = useState<VoixScene | null>(existante?.voix ?? null);
  const [feuilleIci, setFeuilleIci] = useState(false);
  const [photoEnvoi, setPhotoEnvoi] = useState(false);
  useEffect(() => {
    let fini = false;
    void chargerMaFigurine().then((f) => !fini && setFig(f));
    return () => {
      fini = true;
      arreterMusique();
    };
  }, []);
  useEffect(() => {
    if (qui !== "un" || amis) return;
    void fetch(`${ROUTE}?amis=1`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { amis?: QuiScene[] }) => setAmis(Array.isArray(j.amis) ? j.amis : []))
      .catch(() => setAmis([]));
  }, [qui, amis]);
  const neutre = fig?.neutre || existante?.de.image || "";
  const visage = visageDeLHumeur(humeur);
  const image = (visage && fig?.expressions[visage]?.n) || (existante?.humeur === humeur ? existante.tete : "") || neutre;
  const graine = `moi|${humeur}|${h.decor}|${h.surprise}`;
  const pret = Boolean(neutre);

  function choisirHumeur(v: Humeur) {
    setHumeur(v);
    setH((x) => ({ ...x, decor: UNIVERS_DE_L_HUMEUR[v] || "piece", surprise: 0 }));
    setClap(true);
    setTour((t) => t + 1);
    setEtape("scene");
    humeurDeLaMusique(v);
  }
  function changerUnivers(d: string) {
    setH((x) => ({ ...x, decor: d, surprise: 0, ...(iciUrl ? { ici: null } : {}) }));
    setIciUrl("");
    setBandeau("");
    setClap(true);
    setTour((t) => t + 1);
  }
  // (📸 DP2 : un décor gardé 1,5 s → sa photo dans ce décor se prépare en fond, une seule fois ; elle sera là pour ses amis)
  const decorDeLaPhoto = iciUrl ? "" : decorPhotoDe(h.decor).cle;
  // (📸 14/12, le propriétaire : « photo faite dès le choix du décor ») l'aperçu la suit : il demande où elle en est toutes les
  // 4 s, deux minutes au plus, et la montre dès qu'elle est faite (gardée : un décor déjà fait s'affiche tout de suite)
  const [photos, setPhotos] = useState<Record<string, { url?: string; enCours?: boolean; rate?: boolean; plein?: boolean }>>({});
  useEffect(() => {
    if (!decorDeLaPhoto) return;
    let fini = false;
    let n = 0;
    let k = 0;
    const demander = async () => {
      if (fini) return;
      const j = (await fetch(`${ROUTE}?photo=${encodeURIComponent(decorDeLaPhoto)}`)
        .then((r) => r.json())
        .catch(() => ({}))) as { url?: string; enCours?: true; rate?: true; plein?: true };
      if (fini) return;
      setPhotos((x) => ({ ...x, [decorDeLaPhoto]: { url: j.url, enCours: Boolean(j.enCours) || (!j.url && !j.rate && !j.plein && n < 3), rate: Boolean(j.rate), plein: Boolean(j.plein) } }));
      n += 1;
      if (!j.url && !j.rate && !j.plein && n < 30) k = window.setTimeout(() => void demander(), 4000);
    };
    const t = window.setTimeout(() => {
      void fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "photo-decor", decor: decorDeLaPhoto }) })
        .catch(() => null)
        .then(() => window.setTimeout(() => void demander(), 1500));
    }, 1500);
    return () => {
      fini = true;
      window.clearTimeout(t);
      window.clearTimeout(k);
    };
  }, [decorDeLaPhoto]);
  const photoVue = decorDeLaPhoto ? photos[decorDeLaPhoto] : undefined;
  /** 📸 La photo d'ici : réduite par le téléphone, déposée tout de suite (elle ne part chez ses amis qu'avec « Partager »). */
  async function photoIci(fichier: File | undefined) {
    if (!fichier || photoEnvoi) return;
    setPhotoEnvoi(true);
    setErreur("");
    try {
      const image = await photoReduite(fichier);
      const j = await poster<{ nom?: string; url?: string }>({ action: "ici", image });
      if (!j.nom || !j.url) throw new Error(j.error || PHRASES_SCENE.iciRate);
      setH((x) => ({ ...x, ici: j.nom }));
      setIciUrl(j.url);
      setFeuilleIci(false);
      setBandeau("");
      setClap(true);
      setTour((t) => t + 1);
    } catch (e) {
      setErreur(e instanceof Error && e.message ? e.message : PHRASES_SCENE.iciRate);
    } finally {
      setPhotoEnvoi(false);
    }
  }
  function autreSurprise() {
    if (iciUrl) return setTour((t) => t + 1);
    const l = decorDe(h.decor).surprises;
    const n = (h.surprise + 1) % l.length;
    setH((x) => ({ ...x, surprise: n }));
    setBandeau(l[n] || "");
    setClap(false);
    setTour((t) => t + 1);
  }
  const basculer = (cle: string) =>
    setChoisis((c) => {
      const n = new Set(c);
      if (n.has(cle)) n.delete(cle);
      else if (n.size < SCENE.seulementMax) n.add(cle);
      return n;
    });

  /** Sa scène part (ou change), toute habillée, en une fois. */
  async function poserLaScene(pour: "amis" | string[]): Promise<SceneVue | null | false> {
    const habits = { decor: h.decor, surprise: h.surprise, phrase: h.phrase, effet: h.effet || null, envie: h.envie || null, pour, public: qui === "tous", ...(h.ici !== undefined ? { ici: h.ici } : {}), ...(h.voix !== undefined ? { voix: h.voix } : {}) };
    if (existante && existante.humeur === humeur) {
      const j = await poster<{ scene?: SceneVue }>({ action: "habiller", habits });
      if (!j.scene) {
        setErreur(j.error || "Ce n’est pas parti. Réessaie.");
        return false;
      }
      return j.scene;
    }
    try {
      await choisir(humeur, habits);
      return null;
    } catch (e) {
      setErreur(messageErreur(e));
      return false;
    }
  }
  async function partager() {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    const r = await poserLaScene(qui === "un" ? [...choisis] : "amis");
    if (r !== false && qui === "wa") {
      const e = await envoyerLeLien(fig?.prenom || existante?.de.prenom || "");
      if (e) setErreur(e);
    }
    setEnvoi(false);
    if (r !== false) {
      arreterMusique();
      onFini(r);
    }
  }
  async function laOuJeSuis() {
    if (envoi) return;
    if (existante) return void (window.location.href = adresseStudioScene("moi"));
    setEnvoi(true);
    setErreur("");
    const r = await poserLaScene("amis");
    setEnvoi(false);
    if (r !== false) window.location.href = adresseStudioScene("moi");
  }

  if (etape === "humeur")
    return (
      <article className="scd-carte moi vide scd-faire" data-faire-scene>
        <b className="scd-question">Comment tu te sens aujourd’hui ?</b>
        <p className="scd-aide">Un toucher, et ta figurine joue ta journée.</p>
        <div className="scp-humeurs" role="radiogroup" aria-label="Ton humeur du jour">
          {TUILES.map((t) => (
            <button key={t.k} type="button" role="radio" aria-checked={t.k === humeur && Boolean(existante)} className="scp-tuile" style={{ background: t.c }} data-humeur={t.k} onClick={() => choisirHumeur(t.k)}>
              <i aria-hidden="true">{emojiHumeur(t.k)}</i>
              <span>
                {nomHumeur(t.k)}
                <small>{t.d}</small>
              </span>
            </button>
          ))}
        </div>
        {onAnnuler && (
          <button type="button" className="scd-lien" onClick={onAnnuler}>
            Garder ma scène
          </button>
        )}
      </article>
    );

  const surprise = nomSurprise(h.decor, h.surprise);
  const plateau = (petite: boolean) =>
    pret ? (
      <ScenePlateau
        humeur={humeur}
        decor={h.decor}
        surprise={h.surprise}
        effet={h.effet}
        phrase={h.phrase}
        image={image}
        secours={neutre}
        poses={poses}
        ici={iciUrl || undefined}
        photoFaite={photoVue?.url || (existante?.photo && decorPhotoDe(existante.decor).cle === decorPhotoDe(h.decor).cle ? existante.photo : undefined)}
        voix={voixVue}
        vivant={rushesDeLHumeur(humeur).map((k) => vivants?.[k]).find(Boolean) ?? null}
        graine={graine}
        tour={tour}
        clap={clap && !petite}
        bandeau={petite ? undefined : bandeau}
        son={!petite}
        petite={petite}
        onToucher={autreSurprise}
        titre={
          petite ? undefined : (
            <>
              <span>
                <b>
                  {emojiHumeur(humeur)} {nomHumeur(humeur)}
                </b>
                <small>
                  {nomDecor(h.decor)}
                  {surprise ? ` · ${surprise}` : ""}
                </small>
              </span>
              <em>✨ Touche : autre surprise</em>
            </>
          )
        }
      />
    ) : (
      <div className="scd-attente" aria-label="Chargement" />
    );

  if (etape === "partage")
    return (
      <article className="scd-carte moi scd-faire" data-partage-scene>
        {plateau(true)}
        <b className="scd-question">Qui veux-tu faire entrer dans ta scène ?</b>
        <div className="scd-qui">
          <button type="button" className={`scd-choix${qui === "amis" ? " pris" : ""}`} onClick={() => setQui("amis")} data-qui="amis">
            <i>👯</i>
            <span>
              <b>{PHRASES_SCENE.tousMesAmis}</b>
              <small>Tout en haut de leur onglet Figurines</small>
            </span>
          </button>
          <button type="button" className={`scd-choix${qui === "un" ? " pris" : ""}`} onClick={() => setQui("un")} data-qui="un">
            <i>💌</i>
            <span>
              <b>Quelqu’un en particulier</b>
              <small>D’une à cinq personnes</small>
            </span>
          </button>
          {qui === "un" &&
            (amis === null ? (
              <p className="scd-aide">…</p>
            ) : amis.length ? (
              <div className="scd-tetes">
                {amis.map((a) => (
                  <button key={a.cle} type="button" className={choisis.has(a.cle) ? "pris" : ""} onClick={() => basculer(a.cle)}>
                    <Fig className="scd-avatar" src={a.image} secours={a.image} />
                    {a.prenom}
                  </button>
                ))}
              </div>
            ) : (
              <p className="scd-aide">{PHRASES_SCENE.aucunAmi}</p>
            ))}
          {peutPublic && (
            <button type="button" className={`scd-choix${qui === "tous" ? " pris" : ""}`} onClick={() => setQui("tous")} data-qui="tous">
              <i>🌍</i>
              <span>
                <b>Tout le monde</b>
                <small>Tes amis, et « D’autres figurines »</small>
              </span>
            </button>
          )}
          <button type="button" className={`scd-choix${qui === "wa" ? " pris" : ""}`} onClick={() => setQui("wa")} data-qui="wa">
            <i>🔗</i>
            <span>
              <b>Quelqu’un sans ClikMe</b>
              <small>Par WhatsApp, sans compte</small>
            </span>
          </button>
        </div>
        {erreur && <p className="scd-erreur">{erreur}</p>}
        <button type="button" className="scp-partager" disabled={envoi || (qui === "un" && !choisis.size)} onClick={() => void partager()} data-partager-scene>
          {envoi ? "Ta scène part…" : "PARTAGER MA SCÈNE"}
        </button>
        <p className="scp-prive">
          {qui === "un"
            ? "🔒 Seules les personnes choisies la voient : « Rien que pour toi »."
            : qui === "tous"
              ? "🌍 Les figurines de plus de 18 ans la voient aussi, et peuvent y écrire un mot. Seuls tes amis y entrent d’un geste."
              : qui === "wa"
              ? "🔒 Le lien ne marche qu’aujourd’hui. Ton visage n’apparaît pas. Tes amis la voient aussi."
              : "🔒 Seuls tes amis la voient. Ils y entrent d’un geste jusqu’à 21 h."}
        </p>
        <button type="button" className="scd-lien" onClick={() => setEtape("scene")}>
          ← Revenir à ma scène
        </button>
      </article>
    );

  return (
    <article className="scd-carte moi scd-faire scp-studio" data-scene-prend-vie>
      {plateau(false)}
      {photoVue && !photoVue.url && (photoVue.enCours || photoVue.rate || photoVue.plein) && (
        <p className={`scp-photo-etat${photoVue.enCours ? " en-cours" : ""}`} role="status" data-photo-etat>
          {photoVue.enCours ? PHRASES_SCENE.photoEnCours : photoVue.rate ? PHRASES_SCENE.photoRatee : PHRASES_SCENE.photoPlein}
        </p>
      )}
      <div className="scp-defile">
        <b>Change d’univers</b>
        <small>{DECORS_PHOTO.length + 1} décors, fais défiler →</small>
      </div>
      <div className="scp-univers">
        {DECORS_PHOTO.map((d) => (
          <VignettePhoto key={d.cle} cle={d.cle} nom={d.nom} style={STYLES_DECOR[d.style]} pris={d.cle === decorPhotoDe(h.decor).cle && !iciUrl} onChoisi={() => changerUnivers(d.cle)} />
        ))}
        <button type="button" className={`scp-vig scp-ici${iciUrl ? " pris" : ""}`} aria-pressed={Boolean(iciUrl)} onClick={() => setFeuilleIci(true)} disabled={envoi} data-la-ou-je-suis>
          {iciUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={iciUrl} alt="" />
          ) : (
            <i aria-hidden="true">📷</i>
          )}
          <span>Là où je suis</span>
        </button>
      </div>
      <button type="button" className="scd-lien scp-touche" onClick={() => setTouche(true)} data-ta-touche>
        ✨ Donne-lui ta touche (si tu veux)
      </button>
      {erreur && <p className="scd-erreur">{erreur}</p>}
      <button type="button" className="scp-principal" disabled={!pret} onClick={() => setEtape("partage")} data-c-est-ma-scene>
        C’est ma scène →
      </button>
      <button type="button" className="scd-lien" onClick={() => (existante && onAnnuler ? onAnnuler() : setEtape("humeur"))}>
        {existante && onAnnuler ? "Garder ma scène comme elle est" : "← Une autre humeur"}
      </button>
      <Feuille ouverte={touche} onFermer={() => setTouche(false)} titre="Ta touche" className="scd-feuille">
        <TaTouche
          h={h}
          voix={voixVue}
          onChange={(x) => setH((y) => ({ ...y, ...x }))}
          onVoix={(v, nom) => {
            setVoixVue(v);
            setH((y) => ({ ...y, voix: nom }));
          }}
          onFini={() => setTouche(false)}
        />
      </Feuille>
      <Feuille ouverte={feuilleIci} onFermer={() => setFeuilleIci(false)} titre={PHRASES_SCENE.iciTitre} className="scd-feuille">
        <div className="scp-ici-choix" data-ici-choix>
          <label className={`scp-ici-btn${photoEnvoi ? " envoi" : ""}`} data-ici-photo>
            <input type="file" accept="image/*" capture="environment" disabled={photoEnvoi} onChange={(e) => void photoIci(e.target.files?.[0]).finally(() => (e.target.value = ""))} />
            <b>{photoEnvoi ? PHRASES_SCENE.iciEnvoi : PHRASES_SCENE.iciPhoto}</b>
            <small>{PHRASES_SCENE.iciPhotoSous}</small>
          </label>
          <button type="button" className="scp-ici-btn" onClick={() => void laOuJeSuis()} disabled={envoi || photoEnvoi} data-ici-video>
            <b>{PHRASES_SCENE.iciVideo}</b>
            <small>{PHRASES_SCENE.iciVideoSous}</small>
          </button>
          {iciUrl && (
            <button
              type="button"
              className="scd-lien"
              onClick={() => {
                setIciUrl("");
                setH((x) => ({ ...x, ici: null }));
                setFeuilleIci(false);
                setTour((t) => t + 1);
              }}
              data-ici-retirer
            >
              {PHRASES_SCENE.iciRetirer}
            </button>
          )}
          {qui === "tous" && <p className="scd-aide">{PHRASES_SCENE.iciInconnus}</p>}
          {erreur && <p className="scd-erreur">{erreur}</p>}
        </div>
      </Feuille>
    </article>
  );
}

/** 📸 Une vignette de décor photo : sa version vide, son nom et son style. */
function VignettePhoto({ cle, nom, style, pris, onChoisi }: { cle: string; nom: string; style: string; pris: boolean; onChoisi: () => void }) {
  return (
    <button type="button" className={`scp-vig scp-vig-photo${pris ? " pris" : ""}`} aria-pressed={pris} onClick={onChoisi} data-decor-choix={cle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageDecorVide(cle)} alt="" loading="lazy" />
      <span>
        <i>{style}</i>
        {nom}
      </span>
    </button>
  );
}

/** ✨ « Ta touche » (si on veut) : une phrase dans une bulle, une envie, un effet. Tout se voit tout de suite sur la scène. */
function TaTouche({ h, voix, onChange, onVoix, onFini }: { h: Habits; voix: VoixScene | null; onChange: (x: Partial<Habits>) => void; onVoix: (v: VoixScene | null, nom: { nom: string; duree: number } | null) => void; onFini: () => void }) {
  const [quoi, setQuoi] = useState<"phrase" | "envie" | "effet" | "voix">("phrase");
  return (
    <div className="scp-touches" data-touches>
      <p className="scd-aide">Rien d’obligatoire : ta scène est déjà prête.</p>
      <div className="scp-touches-choix">
        <button type="button" className={quoi === "phrase" ? "pris" : ""} onClick={() => setQuoi("phrase")}>
          💬 Une phrase<small>Elle la dit dans une bulle</small>
        </button>
        <button type="button" className={quoi === "envie" ? "pris" : ""} onClick={() => setQuoi("envie")}>
          💛 Une envie<small>Ce qui te ferait du bien</small>
        </button>
        <button type="button" className={quoi === "effet" ? "pris" : ""} onClick={() => setQuoi("effet")}>
          ✨ Un effet<small>Paillettes, néon</small>
        </button>
        <button type="button" className={quoi === "voix" ? "pris" : ""} onClick={() => setQuoi("voix")} data-touche-voix>
          🎙 Ta voix<small>5 s, ta vraie voix</small>
        </button>
      </div>
      {quoi === "voix" && <TaVoix voix={voix} onVoix={onVoix} />}
      {quoi === "phrase" && (
        <>
          <div className="scd-chips">
            {PHRASES_PROPOSEES.map((p) => (
              <button key={p} type="button" className={h.phrase === p ? "pris" : ""} onClick={() => onChange({ phrase: h.phrase === p ? "" : p })} data-phrase-choix>
                {p}
              </button>
            ))}
          </div>
          <input className="scp-phrase" value={h.phrase} maxLength={PHRASE_SCENE_MAX} placeholder="Ou écris la tienne" onChange={(e) => onChange({ phrase: e.target.value })} aria-label="Ta phrase" />
        </>
      )}
      {quoi === "envie" && (
        <div className="scd-chips">
          {ENVIES_SCENE.map((e) => (
            <button key={e.cle} type="button" className={h.envie === e.cle ? "pris" : ""} onClick={() => onChange({ envie: h.envie === e.cle ? "" : e.cle })} data-envie-choix={e.cle}>
              {e.e} {e.nom}
            </button>
          ))}
        </div>
      )}
      {quoi === "effet" && (
        <div className="scd-chips">
          {EFFETS_SCENE.map((e) => (
            <button key={e.cle} type="button" className={h.effet === e.cle ? "pris" : ""} onClick={() => onChange({ effet: h.effet === e.cle ? "" : e.cle })} data-effet-choix={e.cle}>
              {e.nom}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="scp-principal" onClick={onFini}>
        C’est bon
      </button>
    </div>
  );
}

/** 📸 (lot SM3) La photo, réduite par le téléphone (1080 px de haut au plus, JPEG) : elle part vite, même en 4G. */
async function photoReduite(f: File): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error(PHRASES_SCENE.iciRate));
      i.src = url;
    });
    const k = Math.min(1, 1080 / Math.max(img.naturalHeight, img.naturalWidth));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const enDataUrl = (b: Blob) =>
  new Promise<string>((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => ko(r.error);
    r.readAsDataURL(b);
  });

/**
 * 🎙 (lot SM3) « Ta voix (5 s) » : on maintient pour parler, ça s'arrête seul à 5 s. Sa vraie voix, jamais une voix de
 * synthèse. Déposée tout de suite, elle n'entre dans sa scène qu'avec « Partager ».
 */
function TaVoix({ voix, onVoix }: { voix: VoixScene | null; onVoix: (v: VoixScene | null, nom: { nom: string; duree: number } | null) => void }) {
  const [etat, setEtat] = useState<"pret" | "ecoute" | "envoi">("pret");
  const [erreur, setErreur] = useState("");
  const [reste, setReste] = useState<number>(SCENE_ICI.voixMaxS);
  const enreg = useRef<{ rec: MediaRecorder; flux: MediaStream; debut: number; fin: number } | null>(null);
  const lecteur = useRef<HTMLAudioElement | null>(null);
  useEffect(
    () => () => {
      const e = enreg.current;
      if (e) {
        window.clearInterval(e.fin);
        e.flux.getTracks().forEach((t) => t.stop());
      }
      lecteur.current?.pause();
    },
    [],
  );
  async function commencer() {
    if (etat !== "pret" || enreg.current) return;
    setErreur("");
    let flux: MediaStream;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErreur(PHRASES_SCENE.voixMicro);
      return;
    }
    const type = ["audio/mp4", "audio/webm", "audio/ogg"].find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(flux, type ? { mimeType: type } : undefined);
    } catch {
      flux.getTracks().forEach((t) => t.stop());
      setErreur(PHRASES_SCENE.voixMicro);
      return;
    }
    const morceaux: Blob[] = [];
    rec.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
    const debut = performance.now();
    rec.onstop = () => {
      flux.getTracks().forEach((t) => t.stop());
      const duree = Math.min(SCENE_ICI.voixMaxS, (performance.now() - debut) / 1000);
      void envoyer(new Blob(morceaux, { type: rec.mimeType || type || "audio/webm" }), duree);
    };
    rec.start(200);
    setReste(SCENE_ICI.voixMaxS);
    const fin = window.setInterval(() => {
      const r = SCENE_ICI.voixMaxS - (performance.now() - debut) / 1000;
      setReste(Math.max(0, Math.ceil(r)));
      if (r <= 0) arreter();
    }, 200);
    enreg.current = { rec, flux, debut, fin };
    setEtat("ecoute");
  }
  function arreter() {
    const e = enreg.current;
    if (!e) return;
    enreg.current = null;
    window.clearInterval(e.fin);
    if (e.rec.state !== "inactive") e.rec.stop();
    setEtat("envoi");
  }
  async function envoyer(b: Blob, duree: number) {
    if (duree < 0.5 || !b.size) {
      setEtat("pret");
      return;
    }
    try {
      const son = (await enDataUrl(b)).replace(/^data:audio\/x-m4a/, "data:audio/mp4");
      const j = await poster<{ voix?: { nom: string; duree: number }; url?: string }>({ action: "voix", son, duree });
      if (!j.voix || !j.url) throw new Error(j.error || PHRASES_SCENE.voixRate);
      onVoix({ url: j.url, duree: j.voix.duree }, j.voix);
    } catch (e) {
      setErreur(e instanceof Error && e.message ? e.message : PHRASES_SCENE.voixRate);
    } finally {
      setEtat("pret");
    }
  }
  return (
    <div className="scp-voix-feuille" data-ta-voix>
      {voix && etat === "pret" ? (
        <div className="scd-chips">
          <button
            type="button"
            onClick={() => {
              const a = (lecteur.current ??= new Audio());
              a.src = voix.url;
              void a.play().catch(() => null);
            }}
            data-voix-ecouter
          >
            {PHRASES_SCENE.ecouterMoi} ({Math.round(voix.duree)} s)
          </button>
          <button type="button" onClick={() => onVoix(null, null)} data-voix-retirer>
            {PHRASES_SCENE.voixRetirer}
          </button>
        </div>
      ) : null}
      <button
        type="button"
        className={`scp-micro${etat === "ecoute" ? " ecoute" : ""}`}
        disabled={etat === "envoi"}
        onPointerDown={(e) => {
          e.preventDefault();
          void commencer();
        }}
        onPointerUp={arreter}
        onPointerLeave={() => etat === "ecoute" && arreter()}
        onContextMenu={(e) => e.preventDefault()}
        data-voix-micro
      >
        {etat === "ecoute" ? `${PHRASES_SCENE.voixEnCours} ${reste} s` : etat === "envoi" ? "…" : voix ? PHRASES_SCENE.voixRefaire : `🎙 ${PHRASES_SCENE.voixMaintiens}`}
      </button>
      {erreur && <p className="scd-erreur">{erreur}</p>}
    </div>
  );
}

/** 🎥 (lot SC5b) Les vidéos de la scène (« Là où je suis », et celles des amis entrés en vidéo) : on les regarde ici. */
function VideosDeLaScene({ v }: { v: SceneVue }) {
  const [vue, setVue] = useState<{ prenom: string; video: VideoScene } | null>(null);
  const l = [...(v.video ? [{ cle: "moi", prenom: v.moi ? "toi" : v.de.prenom, video: v.video }] : []), ...v.entrees.filter((e) => e.video).map((e) => ({ cle: e.de.cle, prenom: e.moi ? "toi" : e.de.prenom, video: e.video as VideoScene }))];
  if (!l.length) return null;
  return (
    <>
      <div className="scd-films">
        {l.map((x) => (
          <button key={x.cle} type="button" onClick={() => setVue(x)} data-video-scene={x.cle}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.video.vignette} alt="" />
            <span>{x.prenom === "toi" ? "▶ Ta vidéo" : PHRASES_SCENE.voirVideo(x.prenom)}</span>
          </button>
        ))}
      </div>
      <Feuille ouverte={Boolean(vue)} onFermer={() => setVue(null)} titre={vue ? (vue.prenom === "toi" ? "Ta vidéo" : `La vidéo de ${vue.prenom}`) : ""}>
        {vue && <video className="scd-film" src={vue.video.url} poster={vue.video.vignette} controls autoPlay playsInline />}
      </Feuille>
    </>
  );
}


/**
 * 🌙 (lot SC3) LE CLIP DU SOIR : passé 21 h, sa scène se ferme en clip de 10 s, fabriqué dans le téléphone au toucher
 * « ▶ Voir mon clip » (la musique ne peut partir que dans un toucher). Puis le partager (story, WhatsApp) ou le garder.
 */
function ClipDuSoir({ v }: { v: SceneVue }) {
  const [etat, setEtat] = useState<"pret" | "fabrique" | "fait" | "rate">("pret");
  const [fichier, setFichier] = useState<File | null>(null);
  const [adresse, setAdresse] = useState("");
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => () => void (adresse && URL.revokeObjectURL(adresse)), [adresse]);
  async function fabriquer() {
    setEtat("fabrique");
    let ctx: AudioContext | null = null;
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      ctx = C ? new C() : null;
      await ctx?.resume();
    } catch {
      ctx = null;
    }
    const police = getComputedStyle(boite.current ?? document.body).fontFamily || "sans-serif";
    const f = await fabriquerClip({ scene: v, police, ctx }).catch(() => null);
    void ctx?.close().catch(() => undefined);
    if (!f) return setEtat("rate");
    setFichier(f);
    setAdresse(URL.createObjectURL(f));
    setEtat("fait");
  }
  async function partager() {
    if (!fichier) return;
    try {
      if (navigator.canShare?.({ files: [fichier] })) return void (await navigator.share({ files: [fichier], text: "Ma journée sur ClikMe" }));
    } catch {
      return;
    }
    garder();
  }
  function garder() {
    if (!adresse || !fichier) return;
    const a = document.createElement("a");
    a.href = adresse;
    a.download = fichier.name;
    a.click();
  }
  const prenoms = listePrenoms(v.entrees.map((e) => e.de.prenom));
  return (
    <div className="scd-clip" ref={boite} data-clip>
      <p className="scd-clip-titre">🌙 Ta journée est prête : ton clip de {Math.round(dureeDuClip(v) / 1000)} s, avec {prenoms}</p>
      {etat === "fait" && adresse ? (
        <>
          <video className="scd-clip-video" src={adresse} controls playsInline autoPlay />
          <div className="scd-rangee">
            <button type="button" className="scd-puce scd-whatsapp" onClick={() => void partager()}>
              📤 Story ou WhatsApp
            </button>
            <button type="button" className="scd-puce" onClick={garder}>
              📌 Garder
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="scd-entrer" disabled={etat === "fabrique"} onClick={() => void fabriquer()}>
          {etat === "fabrique" ? "🎬 Ton clip se fabrique…" : "▶ Voir mon clip"}
        </button>
      )}
      {etat === "rate" && <p className="scd-erreur">Ce téléphone ne sait pas fabriquer le clip. Essaie depuis un autre navigateur.</p>}
    </div>
  );
}


/**
 * 🎥 (lot SC4) LES VIDÉOS ＋ CRÉER, SOUS LES SCÈNES : celles de ses amis d'abord, puis celles des autres figurines de sa
 * maison (les mêmes que l'onglet Figurines de Découvrir, lues une fois). Une vignette touchée : la vidéo, dans sa salle.
 */
/** Les publications d'inconnus, par jour (le propriétaire, le 10 décembre 2026 : dix). */
const AUTRES_PAR_JOUR = 10;

function VideosDesFigurines({ connus, onVoir, scenes = [], carte }: { connus: string[]; onVoir: (id?: string) => void; scenes?: SceneVue[]; carte: (v: SceneVue) => React.ReactNode }) {
  const visible = useContext(OngletVisible);
  const [videos, setVideos] = useState<VideoFigurine[] | null>(null);
  const lues = useRef(false);
  useEffect(() => {
    if (!visible || lues.current) return;
    lues.current = true;
    let fini = false;
    void chargerVideosFigurines().then((l) => !fini && setVideos(l));
    return () => {
      fini = true;
    };
  }, [visible]);
  if (videos === null) return null;
  if (!videos.length)
    return (
      <button type="button" className="scd-videos" onClick={() => onVoir()}>
        <i>🎥</i>
        <span>
          <b>Les vidéos des figurines</b>
          <small>Ceux que tu connais d’abord, puis ta maison</small>
        </span>
        <em>›</em>
      </button>
    );
  const set = new Set(connus);
  const amis = videos.filter((v) => v.moi || set.has(v.cle));
  const autres = videos.filter((v) => !v.moi && !set.has(v.cle));
  // (le fil : les vidéos de ceux qu'il connaît, les siennes comprises ; puis « 🌍 D'autres figurines », dix au plus)
  return (
    <>
      {amis.map((v) => (
        <PostVideo key={v.id} v={v} onVoir={onVoir} />
      ))}
      {(autres.length > 0 || scenes.length > 0) && (
        <div className="scd-sep" data-autres-figurines>
          <b>{PHRASES_SCENE.autresFigurines}</b>
          <small>{PHRASES_SCENE.autresFigurinesSous}</small>
        </div>
      )}
      {scenes.slice(0, AUTRES_PAR_JOUR).map(carte)}
      {autres.slice(0, Math.max(0, AUTRES_PAR_JOUR - scenes.length)).map((v) => (
        <PostVideo key={v.id} v={v} onVoir={onVoir} />
      ))}
    </>
  );
}


/** 🎭 L'onglet. `onVideos` : une vidéo ＋ Créer (ou toutes), dans l'onglet Figurines de Découvrir, qui la joue avec sa salle. */
/** Une seule fabrication de poses à la fois, pour toute la page. */
let posesEnCours = false;

export function OngletFigurines(p: { onVideos: (id?: string) => void; creer?: boolean }) {
  // (📷 lot PC1, `docs/univers/figurines-photo.md` : la photo commentée, (lot PC15 : pour tous, `photosPourTous` ; `?photos=0` remet l'ancien) — jusqu'à la fin
  // du prototype ; l'ancien onglet reste tel quel pour les autres)
  const photos = usePhotosCommentees();
  return photos ? <FilPhotos /> : <OngletFigurinesScenes {...p} />;
}

function OngletFigurinesScenes({ onVideos, creer = false }: { onVideos: (id?: string) => void; creer?: boolean }) {
  const visible = useContext(OngletVisible);
  const [etat, setEtat] = useState<ScenesDuJour | null>(null);
  const [panne, setPanne] = useState(false);
  // (🎭 sa scène vient de partir, ici même : « ✓ Partagée »)
  const [juste, setJuste] = useState(vientDePartir);
  // (🎬 lot SM1 : faire ou modifier sa scène — l'humeur touchée dans la feuille du matin arrive ici, à l'étape 2)
  const [faire, setFaire] = useState<{ depart: Humeur | null; etape: "humeur" | "scene" } | null>(() => {
    const d = prendreHumeurPourLaScene();
    return d ? { depart: d, etape: "scene" } : null;
  });
  const lu = useRef(0);
  const lire = useCallback(async () => {
    lu.current = Date.now();
    const j = await lireScenes();
    if (j) {
      setEtat(j);
      setPanne(false);
    } else setPanne(true);
  }, []);
  useEffect(() => {
    if (!visible || Date.now() - lu.current <= RELIRE_MS) return;
    const t = window.setTimeout(() => void lire(), 0);
    return () => window.clearTimeout(t);
  }, [visible, lire]);
  useEffect(() => {
    // (sa scène vient de partir : « ✓ Partagée »)
    const relire = () => (setJuste(true), setFaire(null), void lire());
    // (une humeur touchée dans la feuille du matin : sa scène prend vie ici)
    const humeur = () => {
      const d = prendreHumeurPourLaScene();
      if (d) setFaire({ depart: d, etape: "scene" });
    };
    window.addEventListener(EVENEMENT_SCENE_POSEE, relire);
    window.addEventListener(EVENEMENT_SCENE_HUMEUR, humeur);
    return () => {
      window.removeEventListener(EVENEMENT_SCENE_POSEE, relire);
      window.removeEventListener(EVENEMENT_SCENE_HUMEUR, humeur);
    };
  }, [lire]);
  // (🧍 lot SM2 : ses poses de scène se font en fond, une par passage, pendant que l'onglet est ouvert)
  const aFaire = Boolean(etat?.posesAFaire);
  useEffect(() => {
    if (!aFaire || posesEnCours) return;
    posesEnCours = true;
    let fini = false;
    void (async () => {
      for (let i = 0; i < 8 && !fini; i++) {
        const r = (await fetch("/api/direct/poses-scene", { method: "POST" })
          .then((x) => x.json())
          .catch(() => null)) as { fait?: string; reste?: boolean } | null;
        if (r?.fait) void lire();
        if (!r?.reste) break;
      }
    })();
    return () => {
      fini = true;
    };
  }, [aFaire, lire]);
  // 🎭 (menu à 4, lot L2) « Sa scène », depuis une conversation : on descend jusqu'à elle, une fois les scènes lues
  const [versScene, setVersScene] = useState("");
  useEffect(() => {
    const prendre = () => {
      const c = prendreSceneAttendue();
      if (c) setVersScene(c);
    };
    prendre();
    window.addEventListener(EVENEMENT_ALLER_SCENE, prendre);
    return () => window.removeEventListener(EVENEMENT_ALLER_SCENE, prendre);
  }, []);
  useEffect(() => {
    if (!versScene || !etat || !visible) return;
    const t = window.setTimeout(() => {
      document.querySelector(`#o-figurines [data-scene="${CSS.escape(versScene)}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setVersScene("");
    }, 120);
    return () => window.clearTimeout(t);
  }, [versScene, etat, visible]);
  const remplacer = (v: SceneVue) =>
    setEtat((e) => (!e ? e : v.moi ? { ...e, mienne: v } : { ...e, amis: e.amis.map((x) => (x.de.cle === v.de.cle ? v : x)) }));

  if (!etat) return <div className="scd">{panne ? <p className="scd-aide">Les scènes ne sont pas arrivées. <button type="button" className="scd-lien" onClick={() => void lire()}>Réessayer</button></p> : <div className="scd-attente" aria-label="Chargement" />}</div>;
  const mienne = etat.mienne;
  // (🗞️ le fil, maquette validée le 10 décembre 2026 : d'abord les scènes de ses amis où sa figurine n'est pas encore,
  // puis la sienne, puis celles où il est déjà, puis les vidéos)
  const pasEncore = etat.amis.filter((v) => !v.entrees.some((e) => e.moi));
  const deja = etat.amis.filter((v) => v.entrees.some((e) => e.moi));
  const carteAmi = (v: SceneVue) => <CarteScene key={v.de.cle} v={v} soir={etat.soir} onChange={remplacer} rushes={etat.mesRushes} entreesRush={etat.mesEntrees} mesRushes={etat.mesVivants} />;
  return (
    <div className="scd scd-fil">
      <Ronds etat={etat} creer={creer} onMaScene={() => {
          if (etat.soir) return;
          setFaire({ depart: null, etape: "humeur" });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }} />
      {etat.soir && <p className="scd-soir">{PHRASES_SCENE.apres21}</p>}
      {/* 🤝 la rencontre du jour : une nouvelle personne, vos figurines parlent d'une vidéo du jour (`rencontre.tsx`) */}
      <Rencontres visible={visible} />
      {/* 🔗 (FJ2) la réplique en chaîne : lancer, rejouer, ajouter sa réplique */}
      <Chaines visible={visible} />
      {!etat.soir && (faire || !mienne) ? (
        <FaireMaScene
          key={`${faire?.depart ?? ""}-${faire?.etape ?? ""}`}
          depart={faire?.depart ?? null}
          existante={mienne}
          etapeDepart={faire?.etape ?? "humeur"}
          poses={etat.mesPoses}
          vivants={etat.mesVivants}
          peutPublic={Boolean(etat.peutPublic)}
          onFini={(v) => {
            setFaire(null);
            setJuste(true);
            if (v) remplacer(v);
          }}
          onAnnuler={mienne ? () => setFaire(null) : undefined}
        />
      ) : null}
      {pasEncore.map(carteAmi)}
      {!(!etat.soir && (faire || !mienne)) && mienne && <CarteScene v={mienne} soir={etat.soir} onChange={remplacer} onModifier={(e) => setFaire({ depart: null, etape: e })} envoyee={juste} sansAmis={!(etat.connus ?? []).length} rushes={etat.mesRushes} entreesRush={etat.mesEntrees} mesRushes={etat.mesVivants} />}
      {/* 😇😈 (lot V2) team ange ou team démon : les questions de ses amis */}
      <QuestionsDuFil visible={visible} mesRushes={etat.mesRushes ?? []} />
      {/* 🕵️ (lot FJ4) l'affaire du jour de sa bande de potes */}
      <QuiAFaitCa visible={visible} />
      {/* 📤 (lot FJ5) sa figurine en « GIF », à envoyer */}
      <EnvoyerMaFigurine visible={visible} />
      {deja.map(carteAmi)}
      {!etat.amis.length && <p className="scd-aide">{PHRASES_SCENE.amisVides}</p>}
      <VideosDesFigurines connus={etat.connus ?? []} onVoir={onVideos} scenes={etat.autres} carte={(v) => <CarteScene key={`inconnu-${v.de.cle}`} v={v} soir={etat.soir} rushes={etat.mesRushes} entreesRush={etat.mesEntrees} onChange={(x) => setEtat((e) => (e ? { ...e, autres: (e.autres ?? []).map((y) => (y.de.cle === x.de.cle ? { ...x, inconnu: true } : y)) } : e))} />} />
    </div>
  );
}

export const STYLES_SCENE_DU_JOUR = `${STYLES_PLATEAU}
.scd-epure header small{flex:none}
.scd-menu{position:relative;margin-left:auto}
.scd-menu-bouton{width:44px;height:44px;border:0;border-radius:50%;background:none;color:#D9C3CB;font:inherit;font-size:22px;line-height:1;cursor:pointer}
.scd-menu-liste{position:absolute;right:0;top:44px;z-index:8;display:flex;flex-direction:column;min-width:210px;padding:6px;border-radius:16px;background:#2a1626;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.scd-menu-liste button{min-height:44px;padding:0 12px;border:0;border-radius:12px;background:none;color:#FFF4E6;font:inherit;font-size:14.5px;font-weight:700;text-align:left;cursor:pointer}
.scd-menu-liste button:active{background:rgba(255,255,255,.08)}
.scd-scene-boite{position:relative}
.scp-photo-etat{margin:8px 0 0;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.07);color:#FFF4E6;font-size:13.5px;font-weight:700;text-align:center}
.scp-photo-etat.en-cours.scd-photo-carte{position:absolute;left:8px;right:8px;bottom:8px;margin:0;z-index:5;background-color:rgba(20,10,30,.72)}
.scp-photo-etat.en-cours{background:linear-gradient(90deg,rgba(255,46,154,.12),rgba(255,46,154,.32),rgba(255,46,154,.12));background-size:200% 100%;animation:scp-luit 1.6s linear infinite}
@keyframes scp-luit{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.scp-photo-etat.en-cours{animation:none}}
.scd-badge-clip{position:absolute;right:10px;bottom:10px;z-index:7;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.5);color:#fff;font-size:12px;font-weight:800;pointer-events:none;backdrop-filter:blur(6px)}
.scd-epure .scd-public{margin:2px 2px 0}
.scd-barre{display:flex;align-items:center;gap:8px}
.scd-barre-entrer{min-height:44px;padding:0 16px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-size:15px;font-weight:900;cursor:pointer;-webkit-tap-highlight-color:transparent}
.scd-barre-rond{position:relative;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.09);color:#FFF4E6;font:inherit;font-size:20px;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.scd-barre-rond.on{background:rgba(255,46,154,.3)}
.scd-barre-rond small{position:absolute;right:-2px;top:-2px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#FF2E9A;color:#fff;font-size:11px;font-weight:900;line-height:18px}
.scd-barre-parler{margin-left:auto}
.scd-barre-entrer:focus-visible,.scd-barre-rond:focus-visible,.scd-menu-bouton:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.scd-feuille-entrer .tf-feuille-corps{display:flex;flex-direction:column;gap:12px}
.scd-feuille-entrer .scd-en-vrai{margin:0}
.scd-mes-rushes{display:flex;flex-direction:column;gap:9px}
.scd-mes-rushes-titre{font-size:17px;padding-right:40px}
.scd-mes-rushes small{color:#D9C3CB;font-size:13px}
.scd-mes-rushes-grille{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.scd-mes-rushes-grille button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:118px;padding:0;overflow:hidden;border:3px solid transparent;border-radius:14px;background:#2a1626;color:#FFF4E6;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}
.scd-mes-rushes-grille button.pris{border-color:#FF2E9A}
.scd-mes-rushes-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.scd-mes-rushes-grille button>span:last-child{position:relative;width:100%;padding:12px 2px 5px;background:linear-gradient(transparent,rgba(0,0,0,.78))}
.scd-mes-rushes-grille button.ferme{justify-content:center;gap:4px;background:rgba(255,255,255,.05);color:#D9C3CB}
.scd-mes-rushes-grille button.ferme>span:last-child{padding:0;background:none}
.scd-mes-rushes-grille button.ferme i{font-style:normal;font-size:20px}
.scd-mes-rushes-ajouts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.scd-mes-rushes-ajouts button{min-height:46px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer}
.scd-mes-rushes-ajouts button.pris{background:rgba(255,46,154,.35)}
.scd-mes-rushes-champ{min-height:46px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:#1a0c17;color:#fff;font:inherit;font-size:16px}
.scd-mes-rushes-cadenas{text-align:center}
.scd-lui-parler{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:10px;border:0;border-radius:999px;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-size:15px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}
.scd-lui-parler:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.scp-passage{position:absolute;inset:0;pointer-events:none;animation:scp-arrive-d .5s cubic-bezier(.2,.9,.2,1) both}
.scp-passage.gauche{animation-name:scp-arrive-g}
.scp-passage.sort{opacity:0;transition:opacity .5s}
@keyframes scp-arrive-d{from{transform:translateX(60%);opacity:0}to{transform:none;opacity:1}}
@keyframes scp-arrive-g{from{transform:translateX(-60%);opacity:0}to{transform:none;opacity:1}}
.scp-passage-fig{width:100%;height:100%;object-fit:contain;object-position:50% 90%}
.scp-lui{transition:left .5s ease}
.scp-bulle-passage{position:absolute;z-index:6;top:20%;max-width:58%;margin:0;padding:8px 11px;border-radius:16px;background:#fff;color:#1a0b14;font-weight:800;font-size:14px;line-height:1.25;box-shadow:0 6px 18px rgba(0,0,0,.35);opacity:0;transform:scale(.6);transition:.25s;pointer-events:none}
.scp-bulle-passage.droite{right:3%;transform-origin:80% 100%}
.scp-bulle-passage.gauche{left:4%;transform-origin:20% 100%}
.scp-bulle-passage.moi{top:12%;background:#FFF4E6}
.scp-bulle-passage.vue{opacity:1;transform:none}
.scp-bulle-passage.pancarte{top:auto;bottom:46%;padding:10px 12px;border-radius:4px;background:#FFF8E7;border:3px solid #6b4a2b;font-family:"Comic Sans MS","Chalkboard SE",cursive;font-size:15px;text-align:center}
.scp-bulle-passage.pancarte::after{content:"";position:absolute;left:50%;top:100%;width:5px;height:38px;margin-left:-2.5px;background:#6b4a2b;border-radius:0 0 2px 2px}
.scp-bulle-passage small{display:block;margin-top:3px;font-size:11.5px;font-weight:600;color:#a0447a}
.scp-pop{position:absolute;z-index:6;top:24%;font-size:32px;animation:scp-pop .3s cubic-bezier(.2,1.4,.4,1) both;pointer-events:none}
.scp-pop.gauche{left:5%}.scp-pop.droite{right:6%}
@keyframes scp-pop{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}
.scd-public{margin:10px 2px 4px}
.scd-public>small{display:block;font-size:12.5px;opacity:.75;margin-bottom:6px}
.scd-tetes{display:flex;flex-wrap:wrap;gap:6px}
.scd-tetes button{position:relative;width:44px;height:44px;padding:0;border-radius:50%;border:2px solid rgba(255,255,255,.18);background:#2a1626;cursor:pointer}
.scd-tetes button.pris{border-color:#FF2E9A}
.scd-tete-img{width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:50% 12%}
.scd-tetes button i{position:absolute;right:-4px;bottom:-4px;font-style:normal;font-size:15px}
.scd-repondre{display:flex;flex-direction:column;gap:4px;margin-top:10px;padding:10px;border-radius:14px;background:rgba(255,255,255,.06)}
.scd-repondre small{opacity:.75;font-size:12.5px}
.scd-repondre div{display:flex;gap:6px}
.scd-repondre input,.scd-dit input{flex:1;min-width:0;min-height:44px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:#1a0c17;color:#fff;font:inherit;font-size:16px}
.scd-repondre button{min-height:44px;padding:0 14px;border:0;border-radius:12px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800}
.scd-repondre button:disabled{opacity:.5}
.scd-en-vrai{display:flex;flex-direction:column;gap:8px;margin-bottom:14px;padding:12px;border-radius:18px;background:rgba(255,46,154,.08);border:1px solid rgba(255,46,154,.35)}
.scd-passage-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.scd-passage-actions button{display:flex;gap:8px;align-items:center;min-height:48px;padding:6px 10px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-weight:800;font-size:14px;text-align:left;cursor:pointer}
.scd-passage-actions button.pris{background:#FF2E9A;color:#fff}
.scd-passage-actions i{font-style:normal;font-size:20px}
.scd-passage-actions small{display:block;font-weight:500;font-size:12px;opacity:.8}
.scd-dit{display:flex;flex-direction:column;gap:4px}
.scd-dit small,.scd-voix-titre{font-size:12.5px;opacity:.8;margin:0}
.scd-principal{min-height:48px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:15px;cursor:pointer}
.scd-principal:disabled{opacity:.55}
.scp-calque{position:absolute;inset:0}
.scp-vig-photo{position:relative;overflow:hidden}
.scp-vig-photo>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.scp-vig-photo>span{position:absolute;left:0;right:0;bottom:0;padding:16px 6px 6px;background:linear-gradient(transparent,rgba(0,0,0,.78));color:#fff;text-align:left}
.scp-vig-photo>span i{display:block;font-style:normal;font-size:9.5px;font-weight:600;color:#f3c98e}
.scd-scene.scp[data-photo]{aspect-ratio:9/16}
.scp-studio>.scd-scene.scp[data-photo]{width:min(100%,38vh);margin:0 auto}
.scp-decor-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;user-select:none}
.scp-photo-lumiere{position:absolute;inset:0;mix-blend-mode:soft-light;pointer-events:none}
.scp-photo-fig{aspect-ratio:3/4;transform:translateX(-50%)}
.scd-scene[data-photo] .scp-vivante:not(.scp-photo-fig)::before{content:"";position:absolute;left:32%;right:32%;top:91%;height:4%;border-radius:50%;background:rgba(0,0,0,.42);filter:blur(5px)}
.scd-scene[data-photo] .scp-vivante canvas{filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))}
.scp-photo-fig::before,.scd-ami.photo::before{content:"";position:absolute;left:18%;right:18%;bottom:-2%;height:7%;border-radius:50%;background:rgba(0,0,0,.38);filter:blur(4px)}
.scd-ami.photo{bottom:auto}
.scp-calque>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.scp-vivante{position:absolute;transform-origin:50% 100%}
.scp-vivante canvas{filter:drop-shadow(0 0 2.5px rgba(255,236,200,.9)) drop-shadow(0 8px 7px rgba(0,0,0,.3))}${STYLES_QUI_A_FAIT_CA}${STYLES_ENVOYER_FIGURINE}
.scp{cursor:pointer;-webkit-tap-highlight-color:transparent;aspect-ratio:360/405;background:#140f17}
.scd-scene.scp.petite{aspect-ratio:360/300}
.scp-bulle{position:absolute;left:50%;top:5%;transform:translateX(-50%);max-width:78%;margin:0;background:#fff;color:#1a1208;font-weight:900;font-size:15px;line-height:1.2;padding:9px 14px;border-radius:18px;box-shadow:0 6px 20px rgba(0,0,0,.35);text-align:center;animation:scp-pop .5s 1.2s both;z-index:3}
@keyframes scp-pop{from{transform:translateX(-50%) scale(.4);opacity:0}}
.scp-titre{position:absolute;left:12px;right:12px;bottom:10px;display:flex;justify-content:space-between;align-items:flex-end;gap:8px;pointer-events:none;z-index:3}
.scp-titre b{display:block;font-size:19px;line-height:1.05;font-weight:900;text-shadow:0 2px 12px rgba(0,0,0,.7)}
.scp-titre small{display:block;font-size:12px;font-weight:700;opacity:.9;text-shadow:0 1px 6px rgba(0,0,0,.7)}
.scp-titre em{font-style:normal;font-size:11px;font-weight:800;background:rgba(0,0,0,.45);border-radius:12px;padding:4px 9px;white-space:nowrap}
.scp-son{position:absolute;right:10px;top:10px;width:40px;height:40px;border:0;border-radius:20px;background:rgba(0,0,0,.45);color:#fff;font-size:17px;cursor:pointer;z-index:4}
.scp-surprise{position:absolute;left:50%;top:42%;margin:0;transform:translate(-50%,-50%);background:#FFB547;color:#1a1208;font-weight:900;font-size:15px;padding:10px 16px;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.45);white-space:nowrap;opacity:0;pointer-events:none;z-index:4;animation:scp-surprise 2s ease both}
@keyframes scp-surprise{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}25%,80%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-80%)}}
.scp-clap{position:absolute;inset:0;display:grid;place-items:center;background:#0b080d;color:#FFB547;font-weight:900;font-size:20px;pointer-events:none;z-index:5;animation:scp-clap 1.1s ease both}
.scp-clap span{display:flex;flex-direction:column;align-items:center;gap:8px}
.scp-clap b{display:block;width:70px;height:12px;background:repeating-linear-gradient(-45deg,#fff 0 10px,#111 10px 20px);transform-origin:0 100%;animation:scp-claque .5s .15s ease both}
@keyframes scp-clap{0%,55%{opacity:1}100%{opacity:0}}
@keyframes scp-claque{from{transform:rotate(-28deg)}to{transform:none}}
.scp-studio{padding:0;overflow:hidden}
.scp-studio>*:not(.scd-scene){margin-left:12px;margin-right:12px}
.scp-studio>.scd-scene{border-radius:22px 22px 0 0}
.scp-studio>:last-child{margin-bottom:12px}
.scp-defile{display:flex;justify-content:space-between;align-items:center}
.scp-defile b{font-size:13px;color:#D9C3CB}
.scp-defile small{font-size:11px;color:#D9C3CB;opacity:.7}
.scp-univers{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:2px}
.scp-vig{position:relative;flex:none;width:104px;height:132px;padding:0;border:0;border-radius:18px;overflow:hidden;background:#2a0f22;color:#FFF4E6;font:inherit;cursor:pointer;scroll-snap-align:start;box-shadow:inset 0 0 0 3px transparent}
.scp-vig.pris{box-shadow:0 0 0 3px #FF2E9A}
.scp-vig-svg,.scp-vig-svg>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.scp-vig span{position:absolute;left:0;right:0;bottom:0;padding:18px 8px 7px;background:linear-gradient(transparent,rgba(0,0,0,.78));text-align:left;font-size:11.5px;font-weight:800;line-height:1.15}
.scp-ici{background:linear-gradient(160deg,#c98a5a,#5a3a2a)}
.scp-ici i{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font-style:normal;font-size:34px}
.scp-ici img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.scp-ici-choix{display:flex;flex-direction:column;gap:9px}
.scp-ici-btn{position:relative;display:flex;flex-direction:column;gap:3px;padding:14px 16px;border:0;border-radius:18px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;text-align:left;cursor:pointer}
.scp-ici-btn b{font-size:16px}
.scp-ici-btn small{font-size:12.5px;opacity:.75}
.scp-ici-btn input{position:absolute;inset:0;opacity:0;cursor:pointer}
.scp-ici-btn.envoi{opacity:.6}
.scp-voix{position:absolute;left:10px;bottom:10px;z-index:6;padding:6px 11px;border:0;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;backdrop-filter:blur(6px)}
.scp-voix.joue{background:#FF2E9A}
.scp-voix-feuille{display:flex;flex-direction:column;gap:9px;align-items:stretch}
.scp-micro{min-height:64px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-size:16px;font-weight:900;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.scp-micro.ecoute{background:#ff4d4d;animation:scp-pulse-micro 1s ease-in-out infinite}
@keyframes scp-pulse-micro{50%{transform:scale(1.04)}}
.scp-principal{min-height:52px;border:0;border-radius:18px;background:#FFB547;color:#1a1208;font:inherit;font-size:16px;font-weight:900;cursor:pointer;width:100%}
.scp-principal:disabled,.scp-partager:disabled{opacity:.55}
.scp-partager{min-height:54px;border:0;border-radius:18px;background:#FF2E9A;color:#fff;font:inherit;font-size:16px;font-weight:900;letter-spacing:.02em;cursor:pointer;width:100%;box-shadow:0 10px 22px -12px rgba(255,46,154,.9)}
.scp-prive{margin:0;text-align:center;font-size:12px;color:#D9C3CB}
.scp-touche{align-self:center}
.scp-humeurs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%}
.scp-tuile{display:flex;align-items:center;gap:10px;min-height:80px;padding:10px 14px;border:0;border-radius:22px;color:#fff;font:inherit;font-size:15px;font-weight:900;text-align:left;cursor:pointer;overflow:hidden}
.scp-tuile i{font-style:normal;font-size:40px;line-height:1;transition:transform .2s}
.scp-tuile:active i{transform:scale(1.18) rotate(-6deg)}
.scp-tuile small{display:block;font-size:11.5px;font-weight:600;opacity:.88}
.scp-touches{display:flex;flex-direction:column;gap:10px}
.scp-touches-choix{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.scp-touches-choix button{min-height:60px;padding:8px 10px;border:0;border-radius:16px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:13px;font-weight:800;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 2px transparent}
.scp-touches-choix button.pris{box-shadow:inset 0 0 0 2px #FF2E9A;background:rgba(255,46,154,.16)}
.scp-touches-choix small{display:block;font-size:11px;font-weight:600;opacity:.75}
.scp-phrase{width:100%;min-height:44px;padding:0 12px;border:0;border-radius:14px;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-size:16px}
.scd-apres{justify-content:space-between}

.scd{display:flex;flex-direction:column;gap:14px;max-width:540px;margin:0 auto;padding-bottom:10px}
.scd-titre{margin:8px 2px 0;font-size:15px;font-weight:900;color:#F2C46B}
.scd-carte{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:22px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,200,230,.1)}
.scd-carte.moi{background:linear-gradient(160deg,rgba(255,46,154,.16),rgba(242,196,107,.08));box-shadow:inset 0 0 0 1px rgba(255,46,154,.35)}
.scd-carte.vide{align-items:flex-start}
.scd-carte header{display:flex;align-items:center;gap:8px;min-width:0}
.scd-carte header b{font-size:15px}
.scd-carte header small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#D9C3CB;font-size:12.5px}
.scd-avatar{flex:none;width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a1530}
.scd-prive{margin-left:auto;flex:none;padding:3px 9px;border-radius:999px;background:rgba(242,196,107,.18);color:#F2C46B;font-size:11.5px;font-weight:800}
.scd-scene{position:relative;overflow:hidden;aspect-ratio:4/3.4;border-radius:18px;container-type:inline-size;
  background:radial-gradient(70% 55% at 30% 30%,rgba(255,200,150,.35),transparent 70%),linear-gradient(180deg,#4a2238,#2a0f22 62%,#1d0a17)}
.scd-scene[data-humeur=tristesse],.scd-scene[data-humeur=tete]{background:radial-gradient(70% 55% at 30% 30%,rgba(140,170,255,.3),transparent 70%),linear-gradient(180deg,#243049,#161b30 62%,#10121f)}
.scd-scene[data-humeur=colere]{background:radial-gradient(70% 55% at 30% 30%,rgba(255,110,90,.35),transparent 70%),linear-gradient(180deg,#4a1d1d,#2a0f12 62%,#1d0a0c)}
.scd-sol{position:absolute;left:-10%;right:-10%;bottom:-16%;height:38%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,180,210,.16),transparent)}
.scd-humeur{position:absolute;left:8%;top:7%;font-size:11cqw;animation:scd-flotte 3s ease-in-out infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4))}
.scd-hote{position:absolute;left:50%;bottom:4%;height:78%;transform:translateX(-50%);transform-origin:50% 100%;animation:scd-respire 3.2s ease-in-out infinite;filter:drop-shadow(0 10px 14px rgba(0,0,0,.45))}
.scd-hote.rejoint{left:34%;animation:scd-glisse .7s cubic-bezier(.2,.9,.3,1) both,scd-joie-saut .5s ease-out var(--fin) 3 both}
.scd-ami{position:absolute;left:var(--x);bottom:4%;height:62%;aspect-ratio:3/4;transform:translateX(-50%);z-index:var(--z);animation:scd-arrive .9s cubic-bezier(.2,1.3,.4,1) var(--d) both}
.scd-ami-fig{display:block;height:100%;margin:0 auto;filter:drop-shadow(0 8px 12px rgba(0,0,0,.45))}
.scd-geste{position:absolute;left:10%;top:18%;font-size:10cqw;opacity:0;animation:scd-lance 1s cubic-bezier(.3,.7,.4,1) calc(var(--d) + .55s) both}
.scd-joie{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 34% 45%,rgba(255,220,120,.45),transparent 45%);opacity:0;animation:scd-flash 1.4s ease-out var(--fin) both}
.scd-rangee{display:flex;flex-wrap:wrap;gap:7px}
.scd-puce{min-height:36px;padding:6px 13px;border:0;border-radius:999px;background:rgba(255,255,255,.09);color:#FFF4E6;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.scd-whatsapp{background:rgba(37,211,102,.16);color:#9CF2BC}
.scd-clip{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:18px;background:linear-gradient(160deg,rgba(120,140,255,.18),rgba(255,46,154,.12))}
.scd-clip-titre{margin:0;font-weight:900;color:#E3E8FF}
.scd-clip-video{width:min(100%,280px);aspect-ratio:9/16;align-self:center;border-radius:16px;background:#000}
.scd-annonce{margin:0;color:#FFB547;font-weight:800;font-size:14px}
.scd-aide{margin:0;color:#D9C3CB;font-size:13.5px}
.scd-ok{margin:0;color:#7CE3B0;font-weight:800;font-size:14px}
.scd-erreur{margin:0;color:#FF8FB1;font-weight:700;font-size:13.5px}
.scd-soir{margin:0;padding:10px 14px;border-radius:16px;background:rgba(120,140,255,.14);color:#C9D2FF;font-weight:700}
.scd-entrer{min-height:48px;padding:10px 18px;border:0;border-radius:16px;background:linear-gradient(135deg,#FF2E9A,#FF7A59);color:#fff;font:inherit;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 10px 22px -12px rgba(255,46,154,.9)}
.scd-entrer.discret{background:rgba(255,255,255,.09);box-shadow:none;font-size:14px;min-height:42px}
.scd-entrer:disabled{opacity:.55}
.scd-gestes p{margin:0 0 7px;color:#FFB547;font-weight:800;font-size:14px}
.scd-gestes div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.scd-gestes button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}
.scd-gestes button i{font-style:normal;font-size:26px;line-height:1.1}
.scd-gestes button:active{transform:scale(.94)}
.scd-videos{display:flex;align-items:center;gap:12px;padding:14px;border:0;border-radius:20px;background:rgba(255,255,255,.06);color:#FFF4E6;font:inherit;text-align:left;cursor:pointer}
.scd-videos i{font-style:normal;font-size:26px}
.scd-videos span{display:flex;flex-direction:column;flex:1}
.scd-videos small{color:#D9C3CB}
.scd-videos em{font-style:normal;font-size:24px;color:#F2C46B}
.scd-grille{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.scd-grille button{position:relative;overflow:hidden;aspect-ratio:9/16;padding:0;border:0;border-radius:14px;background:#2a0f22;cursor:pointer}
.scd-grille img{display:block;width:100%;height:100%;object-fit:cover}
.scd-grille span{position:absolute;left:0;right:0;bottom:0;padding:16px 7px 6px;background:linear-gradient(transparent,rgba(0,0,0,.75));color:#FFF4E6;font-size:12px;font-weight:800;text-align:left}
.scd-lien{padding:0;border:0;background:none;color:#F2C46B;font:inherit;font-weight:800;text-decoration:underline;cursor:pointer}
.scd-attente{height:260px;border-radius:22px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.1),rgba(255,255,255,.05));background-size:200% 100%;animation:scd-brille 1.4s linear infinite}
.scd-qui{display:flex;flex-direction:column;gap:9px}
.scd-choix{display:flex;align-items:center;gap:12px;padding:12px;border:0;border-radius:16px;background:rgba(255,255,255,.07);color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 2px transparent}
.scd-choix.pris{box-shadow:inset 0 0 0 2px #FF2E9A}
.scd-choix i{font-style:normal;font-size:24px}
.scd-choix span{display:flex;flex-direction:column}
.scd-choix small{color:#D9C3CB}
.scd-tetes{display:flex;flex-wrap:wrap;gap:8px}
.scd-tetes button{display:flex;flex-direction:column;align-items:center;gap:3px;width:68px;padding:6px 2px;border:0;border-radius:14px;background:none;color:#FFF4E6;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
.scd-tetes button .scd-avatar{width:48px;height:48px;box-shadow:0 0 0 3px transparent}
.scd-tetes button.pris .scd-avatar{box-shadow:0 0 0 3px #FF2E9A}
.scd-envie{margin:0;align-self:flex-start;padding:4px 11px;border-radius:999px;background:rgba(242,196,107,.16);color:#F2C46B;font-size:13px;font-weight:800}
.scd-habiller small{font-weight:600;color:#D9C3CB}
.scd-habits{display:flex;flex-direction:column;gap:7px;padding:10px;border-radius:16px;background:rgba(255,255,255,.05)}
.scd-habits>p{margin:0;color:#F2C46B;font-weight:800;font-size:13px}
.scd-chips{display:flex;flex-wrap:wrap;gap:6px}
.scd-chips button{min-height:34px;padding:5px 11px;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
.scd-chips button.pris{background:rgba(255,46,154,.3);box-shadow:inset 0 0 0 2px #FF2E9A}
.scd-chips button:disabled{opacity:.6}
.scd-scene[data-decor=couette]{background:radial-gradient(60% 40% at 70% 20%,rgba(255,220,170,.35),transparent 70%),linear-gradient(180deg,#5a3a5e,#3a2440 58%,#e9d6f0 58.5%,#c9b3d6)}
.scd-scene[data-decor=parc]{background:radial-gradient(18% 14% at 82% 16%,#FFE79A,transparent 70%),linear-gradient(180deg,#7cc4f0,#bfe6ff 55%,#5fb36a 55.5%,#3d8a4a)}
.scd-scene[data-decor=bureau]{background:linear-gradient(180deg,#2d3a52,#3b4b68 60%,#8a6a4a 60.5%,#6a4f36)}
.scd-scene[data-decor=cuisine]{background:repeating-linear-gradient(90deg,rgba(255,255,255,.06) 0 22px,transparent 22px 44px),linear-gradient(180deg,#f0c98a,#e0a96a 60%,#b9583f 60.5%,#8e3f2d)}
.scd-scene[data-decor=nuit]{background:radial-gradient(1.5px 1.5px at 20% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 70% 12%,#fff,transparent),radial-gradient(2px 2px at 45% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 85% 40%,#fff,transparent),radial-gradient(14% 11% at 80% 18%,#FFF3C4,transparent 70%),linear-gradient(180deg,#0d1640,#1b1f4a 62%,#10122a)}
.scd-decor{position:absolute;right:5%;top:6%;font-size:13cqw;opacity:.9;pointer-events:none}
.scd-scene[data-decor=couette] .scd-decor::after{content:"🛏️"}
.scd-scene[data-decor=parc] .scd-decor::after{content:"🌳"}
.scd-scene[data-decor=bureau] .scd-decor::after{content:"💻"}
.scd-scene[data-decor=cuisine] .scd-decor::after{content:"🍳"}
.scd-scene[data-decor=nuit] .scd-decor::after{content:"🌙"}
.scd-films{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
.scd-films button{position:relative;flex:none;width:96px;aspect-ratio:9/14;overflow:hidden;padding:0;border:0;border-radius:14px;background:#2a0f22;cursor:pointer}
.scd-films img{display:block;width:100%;height:100%;object-fit:cover}
.scd-films span{position:absolute;left:0;right:0;bottom:0;padding:14px 6px 5px;background:linear-gradient(transparent,rgba(0,0,0,.78));color:#FFF4E6;font-size:11.5px;font-weight:800;text-align:left}
.scd-film{display:block;width:100%;max-height:70vh;border-radius:16px;background:#000}
.scd-studio{display:inline-flex;align-items:center;text-decoration:none}
.scd-en-video{display:inline-block;margin-top:9px;font-size:14px;text-decoration:none}
.scd-faire{gap:10px}
.scd-question{font-size:19px;font-weight:900;line-height:1.15}
.scd-visages{width:100%}
.scd-visages.envoi{opacity:.6;pointer-events:none}
.scd-envoyee{margin:0;padding:9px 12px;border-radius:14px;background:rgba(124,227,176,.14);color:#CFF7E2;font-size:13.5px}
.scd-envoyee b{color:#7CE3B0;margin-right:4px}
@keyframes scd-flotte{50%{transform:translateY(-6%) rotate(-6deg)}}
@keyframes scd-respire{50%{transform:translateX(-50%) scale(1.02,.985)}}
@keyframes scd-glisse{from{left:50%}}
@keyframes scd-joie-saut{0%,100%{transform:translateX(-50%) translateY(0) scale(1)}35%{transform:translateX(-50%) translateY(-9%) scale(.97,1.04)}70%{transform:translateX(-50%) translateY(0) scale(1.05,.95)}}
@keyframes scd-arrive{0%{transform:translateX(160%) translateY(0);opacity:0}30%{opacity:1;transform:translateX(90%) translateY(-22%)}55%{transform:translateX(20%) translateY(0) scale(1.04,.94)}75%{transform:translateX(-50%) translateY(-10%)}100%{transform:translateX(-50%) translateY(0)}}
@keyframes scd-lance{0%{opacity:0;transform:translate(0,0) scale(.4)}20%{opacity:1;transform:translate(-30%,-40%) scale(1.2)}100%{opacity:1;transform:translate(-160%,-10%) scale(1)}}
@keyframes scd-flash{0%{opacity:0}25%{opacity:1}100%{opacity:0}}
@keyframes scd-brille{to{background-position:-200% 0}}
/* 🗞️ le fil des figurines (maquette validée le 10 décembre 2026) */
.scd-ronds{display:flex;gap:12px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:none}
.scd-ronds::-webkit-scrollbar{display:none}
.scd-rond.boutique>span{background:linear-gradient(135deg,#ff2d75,#8a3ffc)!important;font-size:28px}
.scd-rond{flex:none;position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;width:66px;padding:0;border:0;background:none;color:#FFF4E6;font:inherit;cursor:pointer}
.scd-rond>span{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;overflow:hidden;background:#2a0f22;box-shadow:0 0 0 3px rgba(255,255,255,.14);font-size:26px;font-weight:900}
.scd-rond.neuf>span{box-shadow:0 0 0 3px #FF2E9A,0 0 14px rgba(255,46,154,.5)}
.scd-rond i{position:absolute;right:-2px;top:40px;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#1a0a16;font-style:normal;font-size:17px}
.scd-rond small{max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:700;opacity:.85}
.scd-rond-tete{width:100%;height:100%;object-fit:cover;object-position:50% 14%}
.scd-rond.creer .fv-creer{display:grid;place-items:center;width:62px;height:62px;padding:0;border:0;border-radius:50%;background:#FF2E9A;color:#fff;font:inherit;font-size:30px;font-weight:900;cursor:pointer;box-shadow:0 6px 18px rgba(255,46,154,.4)}
.scd-post header{gap:10px}
.scd-qui{display:flex;flex-direction:column;min-width:0;line-height:1.2}
.scd-post header .scd-avatar{width:40px;height:40px}
.scd-nouveau{margin:-12px -12px 0;padding:8px 12px;border-radius:22px 22px 0 0;background:rgba(255,46,154,.18);color:#FFD1EA;font-size:13px;font-weight:800}
.scd-entres{display:flex;align-items:center;gap:8px;margin:0;font-size:13.5px;color:#F3E6EC}
.scd-pile{display:flex;flex:none}
.scd-pile-tete{width:26px;height:26px;margin-left:-8px;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a1530;box-shadow:0 0 0 2px #1a0a16}
.scd-pile-tete:first-child{margin-left:0}
.scd-gestes-fil div{grid-template-columns:repeat(4,minmax(0,1fr))}
.scd-actions{display:flex;flex-wrap:wrap;gap:6px}
.scd-actions button,.scd-actions a{display:inline-flex;align-items:center;min-height:38px;padding:0 13px;border:0;border-radius:19px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:13px;font-weight:800;text-decoration:none;cursor:pointer}
.scd-vid{position:relative;display:block;width:100%;aspect-ratio:4/5;padding:0;border:0;border-radius:16px;overflow:hidden;background:#2a0f22;cursor:pointer}
.scd-vid img{display:block;width:100%;height:100%;object-fit:cover}
.scd-vid-q{position:absolute;left:10px;right:10px;top:10px;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.5);color:#FFF4E6;font-size:13.5px;font-weight:800;text-align:left}
.scd-vid-d{position:absolute;left:10px;bottom:10px;padding:3px 9px;border-radius:10px;background:rgba(0,0,0,.5);color:#FFF4E6;font-size:12px;font-weight:800}
.scd-vid-sur-place{cursor:default}
.scd-vid-sur-place video{display:block;width:100%;height:100%;object-fit:cover;background:#000}
.scd-vid-passage{position:absolute;right:2%;bottom:8%;width:46%;display:flex;flex-direction:column;align-items:center;pointer-events:none;animation:scd-vid-entre .45s cubic-bezier(.2,1.4,.4,1) both}
.scd-vid-passage.auteur{right:auto;left:2%;animation-name:scd-vid-entre-g}
.scd-vid-passage.miroir .scd-vid-rush{transform:scaleX(-1)}
.scd-vid-rush{display:block;width:100%;aspect-ratio:9/14;object-fit:cover;filter:drop-shadow(0 8px 14px rgba(0,0,0,.55))}
.scd-vid-passage small{margin-top:-4px;padding:2px 9px;border-radius:9px;background:rgba(0,0,0,.55);color:#FFF4E6;font-size:12px;font-weight:800}
.scd-vid-bulle{position:relative;max-width:210%;margin-bottom:4px;padding:7px 11px;border-radius:14px;background:#FFF4E6;color:#2a0f22;font-size:13.5px;font-weight:800;line-height:1.25;text-align:center;box-shadow:0 6px 16px rgba(0,0,0,.4)}
.scd-vid-passage:not(.auteur) .scd-vid-bulle{align-self:flex-end}
@keyframes scd-vid-entre{from{opacity:0;transform:translateX(60%)}to{opacity:1;transform:none}}
@keyframes scd-vid-entre-g{from{opacity:0;transform:translateX(-60%)}to{opacity:1;transform:none}}
.scd-passer-video{margin-top:8px}
@media (prefers-reduced-motion:reduce){.scd-vid-passage{animation:none}}
.scd-sep{display:flex;flex-direction:column;padding:8px 2px 0}
.scd-sep b{font-size:16px;font-weight:900;color:#F2C46B}
.scd-sep small{font-size:12.5px;opacity:.7}
.scd-changer{display:block;margin-top:4px;font-size:13px}
.scd-mots{display:flex;flex-direction:column;gap:6px}
.scd-entrer-rush{margin-top:10px}
.scd-entrer-rush div{grid-template-columns:repeat(3,minmax(0,1fr))}
.scd-face{position:relative;display:flex;gap:6px;margin:8px 0;padding:6px;border-radius:16px;background:#12060f}
.scd-face figure{position:relative;flex:1 1 0;margin:0;height:260px;border-radius:12px;overflow:hidden;background:#000}
.scd-face video,.scd-face [data-rush-vert],.scd-face-tete{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 30%}
.scd-face-tete{object-fit:contain;object-position:50% 100%}
.scd-face figcaption{position:absolute;left:0;right:0;bottom:0;padding:16px 8px 7px;color:#fff;font-size:12px;font-weight:800;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.72))}
.scd-face-vs{position:absolute;left:50%;top:44%;z-index:2;transform:translate(-50%,-50%);font-size:30px;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}
.scd-rv{display:flex;flex-direction:column;gap:7px;margin-bottom:8px}
.scd-rv-ronds{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.scd-rv-ronds small{flex:1 1 100%;font-size:12px;font-weight:600;opacity:.72}
.scd-rv-rond{position:relative;width:44px;height:44px;flex:none}
.scd-rv-rond video,.scd-rv-rond [data-rush-vert]{width:100%;height:100%;border-radius:50%;border:2px solid #FF2E9A;object-fit:cover;object-position:50% 30%;background:#000;display:block;transform:scale(1);}
.scd-rv-rond i{position:absolute;right:-4px;bottom:-3px;font-style:normal;font-size:15px;line-height:1}
.scd-rv-bouton{align-self:flex-start;min-height:36px;padding:7px 14px;border-radius:999px;border:0;background:rgba(255,255,255,.12);color:inherit;font:700 13.5px system-ui,sans-serif;cursor:pointer}
.scd-rv-choix{display:flex;flex-wrap:wrap;gap:6px}
.scd-rv-choix button{min-height:36px;padding:6px 11px;border-radius:999px;border:0;background:rgba(255,255,255,.12);color:inherit;font:600 13px system-ui,sans-serif;cursor:pointer}
.scd-rv-choix button b{margin-right:4px}
.scd-rv-choix button.on{background:#FF2E9A;color:#fff}
.scd-mot{margin:0;font-size:13.5px;line-height:1.35;color:#F3E6EC;overflow-wrap:anywhere}
.scd-mot b{margin-right:4px;font-weight:900}
.scd-tous-mots{align-self:flex-start;font-size:12.5px;opacity:.8}
.scd-ecrire{display:flex;gap:6px}
.scd-ecrire input{flex:1;min-width:0;width:0;min-height:40px;padding:0 14px;border:1.5px solid rgba(255,244,230,.18);border-radius:20px;background:rgba(0,0,0,.25);color:#FFF4E6;font:inherit;font-size:16px}
.scd-ecrire button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:20px;background:#FF2E9A;color:#fff;font:inherit;font-size:13.5px;font-weight:900;cursor:pointer}
.scd-ecrire button:disabled{opacity:.45}
@media (prefers-reduced-motion:reduce){.scd-scene *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
