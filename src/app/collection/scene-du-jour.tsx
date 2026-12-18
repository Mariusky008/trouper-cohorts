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
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { decorDe, decorPhotoDe, imageDecorVide, placeDuDecor, type PlaceDecor, gesteDe, PASSAGES_A_L_OUVERTURE, passageDe, type RushScene, entreeRushDe, poseDeScene, type PosesVues, type EntreeVue, type SceneVue, type VoixScene } from "@/lib/direct/scene-du-jour";
import { humeurDe } from "@/lib/direct/rituel";
import type { Humeur } from "@/lib/direct/ma-figurine";
import { FilPhotos } from "./photo-commentee/fil-photos";
import { STYLES_PLATEAU, cameraDe, lumiereDe, plateauCalques } from "./scene-plateau";
import { STYLES_QUI_A_FAIT_CA } from "./qui-a-fait-ca";
import { STYLES_ENVOYER_FIGURINE } from "./envoyer-ma-figurine";
import { arreterMusique, humeurDeLaMusique, jouerMusique, musiqueJoue, surMusique } from "./musique-scene";

/** Envoyé par le rituel quand l'humeur du jour est posée (la scène vient de naître). */
export const EVENEMENT_SCENE_POSEE = "clikme-scene-posee";


const nomHumeur = (h: string) => humeurDe(h as Humeur)?.court ?? "";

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

const nomDecor = (d: string) => decorDe(d).nom;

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





















/**
 * 🎭 L'onglet Figurines : la photo commentée (`docs/univers/figurines-photo.md`). L'ancien onglet (l'humeur du matin
 * devenue une scène, Ta scène, les chaînes, les décors « C'est ma scène », Qui a fait ça, le GIF) a été effacé le
 * 18 décembre 2026 (lot PC16) ; ce fichier garde la scène elle-même, que montre la page d'une scène partagée
 * (`/scene/[id]`).
 */
export function OngletFigurines() {
  return <FilPhotos />;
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
