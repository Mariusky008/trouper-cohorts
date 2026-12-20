"use client";

/**
 * 📷 LE FIL DES PHOTOS COMMENTÉES (l'onglet Figurines refait, lot PC1 ; `docs/univers/figurines-photo.md`, maquette validée
 * le 16 décembre 2026, écrans 1 et 2).
 *
 * En haut, « ＋ Créer » puis les ronds des figurines de ceux qui ont publié. Dessous, les photos : la figurine de l'auteur
 * assise sur le bord bas de la photo (son rush « parle sur le siège », détouré), les jambes qui pendent devant, et sa
 * phrase dans une bulle BD. « ＋ Créer » ouvre la feuille : choisir ou prendre une photo, puis « ✨ L'IA lit ma photo »
 * (une phrase par ton) ou « ✏️ J'écris », puis « Publier ».
 *
 * Derrière l'interrupteur `?photos=1` (gardé sur le téléphone, `?photos=0` l'enlève) jusqu'à la fin du prototype (PC3).
 */
import { Fragment, createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent as SourisEvent } from "react";
import { createPortal } from "react-dom";
import { DemoPablito } from "../demo-pablito";
import { demoPablitoVue, retenirDemoPablito } from "@/lib/direct/demo-pablito";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { QuestionReglagePartage } from "./reglage-partage";
import { ASSISE_DANS_LE_RUSH, ATTITUDES, AU_REVOIR, PHRASES_SANS, genreSansValide, type GenreSans, GLISSER_PX, SORTIE_MS, CHOIX_CREER, NOMS_TONS, PHRASE_MAX, PHRASES_PHOTO_COMMENTEE as P, PIEDS_DANS_LE_RUSH, TONS, type Acteur, type CommentaireVue, type Extrait, PHRASES_EXTRAIT, PHRASES_AMI, FILTRES_SCENES, PHRASES_SCENES, type FiltreScenes, type SceneVue, type PhotoVue, type ProcheVu, type Qui, type Rush, type Ton, type VoixVue, VOIX_MAX_S, VOIX_MIN_S, type QuiParle } from "@/lib/direct/photo-commentee";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ADRESSE_CREER } from "../choix-creer";
import { FondSansPhoto, PublierSansPhoto } from "./sans-photo";
import { MiseDemandee } from "./ami-en-scene";
import { RencontreAssise, RencontresAssises, useRencontresContinuees } from "./rencontre-assise";
import { ChoisirLaVideo, ChoisirLeMoment, ExtraitVideo, extraitDe, useVideosDuJour } from "./video-du-jour";
import { OngletVisible } from "../guide";
import { Feuille } from "../ma-figurine";
import { CSS_BONS_PLANS, OuEsTu, PastilleLieu } from "./ou-es-tu";
import { CSS_DOUBLE_VERDICT, ChoixDuCamp, DoubleVerdict, PastilleVerdict, ReponsesQuestion } from "./double-verdict";
import { NOMS_CAMPS, PHRASES_TOUTES_FAITES, PHRASES_VERDICT, type Camp } from "@/lib/direct/double-verdict";
import type { Avis, Lieu } from "@/lib/direct/bons-plans";
import { BoutonToc } from "../toc-toc";
import { CSS_PARTAGER_POST, PartagerPost, postPartageable } from "./partager-post";
import { PHRASES_PARTAGE } from "@/lib/direct/amis";
import { FeuilleAmis } from "../feuille-amis";
import { BonsPlans, CSS_ONGLET_BONS_PLANS } from "./bons-plans-onglet";
import { PHRASES_ONGLET_BONS_PLANS } from "@/lib/direct/bons-plans";

const CLE_INTERRUPTEUR = "clikme-photos-commentees";
const OCTETS_MAX = 590_000;
const COTE_MAX = 1080;
const RELIRE_MS = 60_000;

type Figurine = Acteur & { attitudes?: { cle: string; rush: Rush }[]; angeDemon?: PhotoVue["angeDemon"] };
export type FigurinePhoto = Figurine;
type Fil = { photos: PhotoVue[]; moi: Figurine; proches: ProcheVu[] };

/** 📷 (lot PC15) La photo commentée pour tout le monde, telle que le serveur la donne (`photosPourTous`). */
export const PhotosPourTous = createContext(false);
/**
 * L'interrupteur : celui du serveur (allumé pour tous depuis le lot PC15) ; un téléphone peut toujours choisir, `?photos=1`
 * l'allume et `?photos=0` l'éteint (gardé sur le téléphone).
 */
export function usePhotosCommentees(): boolean {
  const pourTous = useContext(PhotosPourTous);
  const [choix, setChoix] = useState<boolean | null>(null);
  useEffect(() => {
    let v: boolean | null = null;
    try {
      const q = new URLSearchParams(window.location.search).get("photos");
      if (q === "1" || q === "0") window.localStorage.setItem(CLE_INTERRUPTEUR, q);
      const garde = window.localStorage.getItem(CLE_INTERRUPTEUR);
      v = garde === "1" ? true : garde === "0" ? false : null;
    } catch {
      /* rien */
    }
    const t = window.setTimeout(() => setChoix(v), 0);
    return () => window.clearTimeout(t);
  }, []);
  return choix ?? pourTous;
}

/** 😇😈 Son Ange et son Démon : faits, en fabrication (grisés « se préparent »), ou rien pour lui. */
type EtatAngeDemon = "pret" | "fabrication" | "non";

/**
 * 😇😈 (🐞 l'audit du 18 décembre 2026, B16) la fabrique de son Ange et de son Démon avance aussi depuis Figurines (avant :
 * seulement dans Découvrir) : toutes les 25 s, tant qu'ils manquent (40 fois au plus). `fait` : relire le fil.
 * Renvoie vrai tant qu'elle est en cours.
 */
function useAngeDemonEnFabrique(manque: boolean, onFait: () => void): boolean {
  const [enCours, setEnCours] = useState(false);
  const fait = useRef(onFait);
  useEffect(() => {
    fait.current = onFait;
  }, [onFait]);
  useEffect(() => {
    if (!manque) return;
    let fini = false;
    let n = 0;
    let enVol = false;
    const demander = async () => {
      if (fini || enVol || document.hidden) return;
      if (++n > 40) return void (fini = true);
      enVol = true;
      const j = (await fetch("/api/direct/mon-ange-demon", { method: "POST" })
        .then((r) => r.json())
        .catch(() => null)) as { etat?: string } | null;
      enVol = false;
      if (fini || !j) return;
      setEnCours(j.etat === "en-cours");
      if (j.etat === "fait") {
        fini = true;
        fait.current();
      } else if (j.etat === "sans" || j.etat === "attente") fini = true;
    };
    const premier = window.setTimeout(() => void demander(), 1500);
    const i = window.setInterval(() => void demander(), 25_000);
    return () => {
      fini = true;
      window.clearTimeout(premier);
      window.clearInterval(i);
    };
  }, [manque]);
  return manque && enCours;
}

/** La photo du téléphone, réduite (1 080 pixels au plus) et ré-encodée en JPEG (donc sans EXIF). */
export async function photoReduite(f: File): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, COTE_MAX / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    let url = c.toDataURL("image/jpeg", 0.82);
    if (url.length * 0.75 > OCTETS_MAX) url = c.toDataURL("image/jpeg", 0.6);
    return url.length * 0.75 > OCTETS_MAX ? null : url;
  } catch {
    return null;
  }
}

export async function appeler<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch("/api/direct/photo-commentee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as T & { error?: string };
    return r.ok ? j : ({ ...j, error: j.error || "Ça n’a pas marché : réessaie." } as T & { error?: string });
  } catch {
    return { error: "Pas de réseau : réessaie dans un instant." } as T & { error?: string };
  }
}

/**
 * 📰 (lot F3) LES NOUVEAUX MESSAGES : sur ce téléphone, pour chaque photo, le moment où j'ai lu sa discussion
 * (`localStorage`, `pcm-lu`). Un message d'un autre, plus récent : nouveau. La toute première fois, rien n'est nouveau.
 */
const CLE_LU = "pcm-lu";
/** (une photo jamais ouverte : nouveau, ce qui est arrivé depuis que ce téléphone compte) */
const DEPUIS = "_depuis";
type Lus = Record<string, string>;
const luPour = (l: Lus, id: string) => l[id] ?? l[DEPUIS] ?? "";
function lireLus(): Lus | null {
  try {
    const x = JSON.parse(window.localStorage.getItem(CLE_LU) ?? "null") as unknown;
    return x && typeof x === "object" ? (x as Lus) : null;
  } catch {
    return null;
  }
}
function ecrireLus(l: Lus) {
  try {
    // (les 200 plus récentes seulement)
    const garde = Object.entries(l).filter(([k]) => k !== DEPUIS).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 200);
    window.localStorage.setItem(CLE_LU, JSON.stringify({ ...Object.fromEntries(garde), [DEPUIS]: l[DEPUIS] ?? new Date().toISOString() }));
  } catch {
    /* rien : sans mémoire, rien n'est nouveau */
  }
}
const dernierMot = (p: PhotoVue) => p.commentaires.reduce((m, c) => (c.cree > m ? c.cree : m), p.cree);
/** les messages des autres arrivés depuis ma dernière lecture */
export const nouveauxDe = (p: PhotoVue, lu: string | undefined) => (lu === undefined ? 0 : p.commentaires.filter((c) => !c.moi && c.cree > lu).length);

const ilYa = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (m < 1) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : "hier";
};

/**
 * La figurine assise sur le bord bas de la photo : le haut du cube du rush (à `ASSISE_DANS_LE_RUSH` de sa hauteur) tombe
 * sur le bord, les jambes pendent devant. Sans rush assis tourné, sa figurine debout, posée sur le bord.
 */
/** (le bord gauche et le bord droit du rush s'effacent sur 14 % : le bout des ailes ne finit plus par un trait) */
const AILES_FONDUES = "linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%)";
export function FigurineAuBord({ f, largeur = "34%", cote = "gauche", rush, pose, ailes, decale }: { f: Partial<Acteur> & { figurine: string }; largeur?: string; cote?: "gauche" | "droite"; rush?: Rush | null; pose?: "assis" | "debout" | "profil"; /** (une position à gauche, en part de la photo : le démon qui se pousse) */ decale?: string; /** (😇😈 les ailes sortent du cadre du rush quand elles s'ouvrent : ses bords s'effacent au lieu d'être coupés net) */ ailes?: boolean }) {
  const ou: CSSProperties = decale ? { left: decale, right: "auto", transition: "left .45s cubic-bezier(.2,.9,.3,1.2)" } : cote === "droite" ? { left: "auto", right: "3%" } : { left: "3%" };
  // (assis sur le bord si son rush assis est tourné ; sinon debout sur le bord, avec son rush « parle debout » ; sinon son image)
  const r = rush ?? f.assis ?? f.debout ?? null;
  const assis = rush ? pose !== "debout" : Boolean(f.assis);
  // (👥 lot PC9 : le rush de profil regarde vers la droite ; à droite, joué en miroir, il regarde vers la gauche)
  const miroir = cote === "droite" && (!assis || pose === "profil");
  if (r) {
    // (le décalage vers le bas est en part de SA hauteur : `translateY` compte en part de l'élément lui-même)
    const bas = assis ? 1 - ASSISE_DANS_LE_RUSH : 1 - PIEDS_DANS_LE_RUSH;
    const style: CSSProperties = { ...ou, width: largeur, bottom: 0, transform: `translateY(${Math.round(bas * 100)}%)${miroir ? " scaleX(-1)" : ""}`, ...(ailes && !r.marge ? { maskImage: AILES_FONDUES, WebkitMaskImage: AILES_FONDUES } : {}) };
    return (
      <span className="pcm-assis" style={style} aria-hidden>
        <RushEnBoucle r={r} fond="transparent" style={{ width: "100%", aspectRatio: "9 / 16", display: "block", filter: "drop-shadow(0 8px 10px rgba(0,0,0,.45))" }} />
      </span>
    );
  }
  if (!f.figurine) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="pcm-debout" style={cote === "droite" ? { left: "auto", right: "4%" } : undefined} src={f.figurine} alt="" aria-hidden />;
}

/** Ce qu'on commente : la photo, ou (lot PC4) la phrase sur son fond, ou (lot PC5) le moment d'une vidéo du jour. */
function Visuel({ v, alt, paresseux }: { v: Pick<PhotoVue, "photo" | "sans" | "extrait">; alt: string; paresseux?: boolean }) {
  if (v.sans) return <FondSansPhoto sans={v.sans} />;
  if (v.extrait) return <ExtraitVideo e={v.extrait} alt={alt} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="pcm-img" src={v.photo} alt={alt} loading={paresseux ? "lazy" : undefined} />;
}

/** Ce que dit l'auteur sur sa photo : sa figurine (assise, ou dans une attitude), ou son ange et son démon qui se répondent. */
function Auteur({ qui, texte, texte2, acteur, attitude, angeDemon, bulle, serre = false, reponse, sansBulles = false }: { qui: Qui; texte: string; texte2: string; acteur: Partial<Acteur> & { figurine: string }; attitude: Rush | null; angeDemon: PhotoVue["angeDemon"]; bulle?: React.ReactNode; /** (quelqu'un s'assoit à droite, ou sa place est gardée : le démon se pousse près de l'ange) */ serre?: boolean; /** (ping-pong : la réponse de l'auteur, à la place des deux bulles) */ reponse?: React.ReactNode; /** (19 décembre 2026, le fil : les bulles passent SOUS la photo, dans la bande, pour ne plus la cacher) */ sansBulles?: boolean }) {
  if (qui === "ange-demon" && angeDemon)
    return (
      <>
        {sansBulles ? null : reponse ?? (
          <>
            {texte && <p className={`pcm-bulle pcm-bulle-ange${serre ? " serre" : ""}`}>{texte}</p>}
            {texte2 && <p className={`pcm-bulle pcm-bulle-demon${serre ? " serre" : ""}`}>{texte2}</p>}
          </>
        )}
        <FigurineAuBord f={{ figurine: "" }} rush={angeDemon.ange} pose="assis" largeur={serre ? "26%" : "30%"} ailes {...(serre ? { decale: "1%" } : {})} />
        <FigurineAuBord f={{ figurine: "" }} rush={angeDemon.demon} pose="assis" largeur={serre ? "26%" : "30%"} cote="droite" ailes {...(serre ? { decale: "24%" } : {})} />
      </>
    );
  return (
    <>
      {sansBulles ? null : bulle ?? (texte ? <p className="pcm-bulle pcm-bulle-auteur">{texte}</p> : null)}
      <FigurineAuBord f={acteur} rush={qui === "reaction" ? attitude : null} pose="debout" />
    </>
  );
}

/** (lot PC13) « ▶ 0:04 » dans une bulle : sa vraie voix. La bulle reste lisible sans le son (c'est le sous-titre). */
export function Ecouter({ voix }: { voix: VoixVue }) {
  const son = useRef<HTMLAudioElement>(null);
  const [joue, setJoue] = useState(false);
  return (
    <button
      type="button"
      className={`pcm-ecouter${joue ? " joue" : ""}`}
      aria-label={joue ? "Arrêter sa voix" : "Écouter sa voix"}
      onClick={(e) => {
        e.stopPropagation();
        const a = son.current;
        if (!a) return;
        if (joue) return (a.pause(), (a.currentTime = 0), setJoue(false));
        a.currentTime = 0;
        void a.play().then(() => setJoue(true)).catch(() => setJoue(false));
      }}
    >
      <span aria-hidden>{joue ? "🔊" : "▶"}</span>
      <span className="pcm-onde" aria-hidden><i /><i /><i /><i /></span>
      <span>0:0{Math.max(1, Math.round(voix.duree))}</span>
      <audio ref={son} src={voix.url} preload="none" onEnded={() => setJoue(false)} />
    </button>
  );
}

type Prise = { r: MediaRecorder; flux: MediaStream; t0: number; morceaux: Blob[]; fin: number; tic: number };
/** (lot PC13) « 🎙 Ma voix » : 1 à 5 s, envoyée tout de suite ; le sous-titre revient pour la bulle. */
function MaVoix({ onVoix }: { onVoix: (v: { id: string; duree: number; sousTitre: string; url: string } | null) => void }) {
  const [etat, setEtat] = useState<"" | "enregistre" | "envoi" | "prete">("");
  const [ecoule, setEcoule] = useState(0);
  const [voix, setVoix] = useState<{ url: string; duree: number } | null>(null);
  const [erreur, setErreur] = useState("");
  const prise = useRef<Prise | null>(null);
  useEffect(
    () => () => {
      const p = prise.current;
      if (!p) return;
      window.clearTimeout(p.fin);
      window.clearInterval(p.tic);
      p.flux.getTracks().forEach((x) => x.stop());
    },
    [],
  );
  const enregistrer = async () => {
    if (etat === "enregistre" || etat === "envoi") return;
    setErreur("");
    setVoix(null);
    onVoix(null);
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find((x) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(x));
      const r = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48_000 });
      const t0 = performance.now();
      const p: Prise = { r, flux, t0, morceaux: [], fin: 0, tic: 0 };
      r.ondataavailable = (e) => void (e.data.size && p.morceaux.push(e.data));
      r.onstop = async () => {
        window.clearTimeout(p.fin);
        window.clearInterval(p.tic);
        flux.getTracks().forEach((x) => x.stop());
        prise.current = null;
        const duree = Math.min(VOIX_MAX_S, (performance.now() - t0) / 1000);
        if (duree < VOIX_MIN_S || !p.morceaux.length) return (setEtat(""), setErreur(P.tropCourt));
        const blob = new Blob(p.morceaux, { type: (r.mimeType || "audio/webm").split(";")[0] });
        setEtat("envoi");
        const son = await new Promise<string>((ok) => {
          const l = new FileReader();
          l.onload = () => ok(String(l.result));
          l.onerror = () => ok("");
          l.readAsDataURL(blob);
        });
        const j = await appeler<{ id?: string; duree?: number; sousTitre?: string }>({ action: "voix", son, duree: Math.round(duree * 10) / 10 });
        if (j.error || !j.id) return (setEtat(""), setErreur(j.error || "Ta voix n’est pas passée. Réessaie."));
        const url = URL.createObjectURL(blob);
        setVoix({ url, duree: j.duree ?? duree });
        setEtat("prete");
        onVoix({ id: j.id, duree: j.duree ?? duree, sousTitre: j.sousTitre ?? "", url });
      };
      prise.current = p;
      r.start(250);
      setEtat("enregistre");
      setEcoule(0);
      p.fin = window.setTimeout(() => r.state !== "inactive" && r.stop(), VOIX_MAX_S * 1000);
      p.tic = window.setInterval(() => setEcoule((performance.now() - t0) / 1000), 150);
    } catch {
      setEtat("");
      setErreur(P.microRefuse);
    }
  };
  const arreter = () => prise.current?.r.state === "recording" && prise.current.r.stop();
  return (
    <div className="pcm-voix">
      {etat === "enregistre" ? (
        <button type="button" className="pcm-voix-bouton enregistre" onClick={arreter}>
          {P.arreter} <small>{ecoule.toFixed(1)} / {VOIX_MAX_S} s</small>
          <span className="pcm-jauge" style={{ width: `${Math.min(100, (ecoule / VOIX_MAX_S) * 100)}%` }} />
        </button>
      ) : etat === "prete" && voix ? (
        <div className="pcm-voix-prete">
          <Ecouter voix={voix} />
          <button type="button" className="pcm-lien" onClick={() => void enregistrer()}>{P.refaire}</button>
          <button type="button" className="pcm-lien" onClick={() => (setEtat(""), setVoix(null), onVoix(null))}>{P.sansVoix}</button>
        </div>
      ) : (
        <button type="button" className="pcm-voix-bouton" onClick={() => void enregistrer()} disabled={etat === "envoi"}>
          {etat === "envoi" ? "…" : P.maVoix} <small>{P.maVoixAide}</small>
        </button>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </div>
  );
}

/** La bulle d'un invité assis à droite (lavande et pastille quand elle est privée). */
function BulleInvite({ c, camp }: { c: Pick<CommentaireVue, "texte" | "prive" | "avec"> & { voix?: VoixVue | null; mise?: CommentaireVue["mise"]; prenom?: string; moi?: boolean; choix?: Camp }; camp?: string }) {
  // (👯 lot PC7 : une mise en scène se voit tout de suite — pointillés et italique ; sa vraie parole, bulle pleine)
  const m = c.mise;
  return (
    <p className={`pcm-bulle pcm-bulle-invite${c.prive ? " prive" : ""}${m && m.statut !== "vrai" ? " mise" : ""}${m?.statut === "demande" ? " attente" : ""}`}>
      {m && (
        <span className={`pcm-mise${m.statut === "vrai" ? " vrai" : ""}`}>
          {m.statut === "vrai" ? PHRASES_AMI.pourDeVrai(c.moi ? "toi" : c.prenom ?? "") : m.statut === "demande" ? PHRASES_AMI.enAttente(c.moi ? "toi" : c.prenom ?? "") : PHRASES_AMI.ilLeFaitParler(m.par)}
        </span>
      )}
      {c.prive && <span className="pcm-pastille-prive">{P.pastillePrive(c.avec)}</span>}
      {camp && <span className="pcm-camp">⚖️ {camp}</span>}
      {c.choix && <span className="pcm-camp">{NOMS_CAMPS[c.choix].choix}</span>}
      {c.voix && <Ecouter voix={c.voix} />}
      {c.texte}
    </p>
  );
}

/**
 * (19 décembre 2026) Où poser la bulle sans cacher ce qui compte : le haut de la photo (le ciel, un mur) ou le milieu,
 * celui des deux qui bouge le moins. La photo est réduite à 24 × 30 points, on compare la somme des écarts entre voisins.
 * Le bas est pour les Mini-moi. Sans réponse (photo d'un autre domaine, pas encore chargée) : le haut.
 */
const RUSH_DEBOUT_CLE = "debout";

function useZoneCalme(src: string): "" | "milieu" {
  const [zone, setZone] = useState<"" | "milieu">("");
  useEffect(() => {
    if (!src) return;
    let fini = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (fini) return;
      try {
        const L = 24, H = 30;
        const c = document.createElement("canvas");
        c.width = L;
        c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g) return;
        g.drawImage(img, 0, 0, L, H);
        const d = g.getImageData(0, 0, L, H).data;
        const lum = (x: number, y: number) => { const i = (y * L + x) * 4; return d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; };
        const agitation = (de: number, a: number) => {
          let t = 0;
          for (let y = de; y < a; y++) for (let x = 1; x < L; x++) t += Math.abs(lum(x, y) - lum(x - 1, y)) + (y > de ? Math.abs(lum(x, y) - lum(x, y - 1)) : 0);
          return t;
        };
        // (la bulle couvre à peu près 9 lignes sur 30 : en haut, de 1 à 10 ; au milieu, de 9 à 18)
        setZone(agitation(9, 18) < agitation(1, 10) * 0.7 ? "milieu" : "");
      } catch {
        // (image d'un autre domaine sans autorisation : on ne peut pas la lire, la bulle reste en haut)
      }
    };
    img.src = src;
    return () => { fini = true; };
  }, [src]);
  return zone;
}

/** 📰 (lot F2) Qui répond : son Mini-moi (rien), son Ange, son Démon, ou une de ses attitudes tournées. */
type Parle = { qui: QuiParle; att?: string } | null;
const rushDuParle = (moi: Figurine, x: Parle): Rush | null =>
  !x ? null : x.qui === "reaction" ? (moi.attitudes?.find((a) => a.cle === x.att)?.rush ?? null) : (moi.angeDemon?.[x.qui === "ange" ? "ange" : "demon"] ?? null);
/** Son Mini-moi (ou son Ange, son Démon, son attitude) assis au bord, pour ce qu'il dit. */
function ParleAuBord({ f, parle, cote, largeur }: { f: Partial<Acteur> & { figurine: string }; parle?: { qui: QuiParle; rush: Rush } | null; cote?: "gauche" | "droite"; largeur?: string }) {
  return parle ? <FigurineAuBord f={{ figurine: "" }} rush={parle.rush} pose={parle.qui === "reaction" ? "debout" : "assis"} ailes={parle.qui !== "reaction"} cote={cote} largeur={largeur} /> : <FigurineAuBord f={f} cote={cote} largeur={largeur} />;
}
const nomDuParle = (qui: QuiParle | undefined, moi: boolean) => (qui === "ange" ? (moi ? "ton Ange" : "son Ange") : qui === "demon" ? (moi ? "ton Démon" : "son Démon") : "");
/** « Qui répond ? » : la rangée des Mini-moi qu'on peut faire parler. */
function QuiRepond({ moi, valeur, onChange }: { moi: Figurine; valeur: Parle; onChange: (x: Parle) => void }) {
  const choix: { cle: string; nom: string; e?: string; parle: Parle }[] = [
    { cle: "moi", nom: P.quiMoiSeul, parle: null },
    ...(moi.attitudes ?? []).filter((a) => a.cle !== RUSH_DEBOUT_CLE).flatMap((a) => {
      const t = ATTITUDES.find((x) => x.cle === a.cle);
      return t ? [{ cle: `att-${a.cle}`, nom: t.nom, e: t.e, parle: { qui: "reaction" as const, att: a.cle } }] : [];
    }),
    ...(moi.angeDemon ? [{ cle: "ange", nom: P.quiAnge, e: "😇", parle: { qui: "ange" as const } }, { cle: "demon", nom: P.quiDemon, e: "😈", parle: { qui: "demon" as const } }] : []),
  ];
  const actif = !valeur ? "moi" : valeur.qui === "reaction" ? `att-${valeur.att}` : valeur.qui;
  if (choix.length < 2) return null;
  return (
    <>
      <p className="pcm-etiquette">{P.quiRepond}</p>
      <div className="pcm-qui-repond" role="radiogroup" aria-label={P.quiRepond}>
        {choix.map((c) => (
          <button key={c.cle} type="button" role="radio" aria-checked={actif === c.cle} className={actif === c.cle ? "on" : ""} onClick={() => onChange(c.parle)} data-qui={c.cle}>
            {c.e ? <span aria-hidden>{c.e}</span> : moi.figurine ? <img src={moi.figurine} alt="" /> : <span aria-hidden>🙂</span>}
            <small>{c.nom}</small>
          </button>
        ))}
      </div>
    </>
  );
}

function Carte({ p, onAsseoir, onRepondre, onToutLire, onGarder, onPartager, onInviter, onMaj, reagir = false, angeDemon = false, nouveaux = 0 }: { p: PhotoVue; /** (20 décembre 2026) sur mon post : inviter des proches à répondre */ onInviter: () => void; /** (lot F3) les messages arrivés depuis ma dernière lecture */ nouveaux?: number; onAsseoir: (p: PhotoVue, depart?: Parle) => void; onRepondre: (p: PhotoVue, c: CommentaireVue, depart?: Parle) => void; /** (lot F2) j'ai des attitudes, un Ange et un Démon : leurs boutons dans la barre */ reagir?: boolean; angeDemon?: boolean; onToutLire: (p: PhotoVue) => void; onGarder: (p: PhotoVue) => void; onPartager: (p: PhotoVue) => void; onMaj: () => void }) {
  // (un seul invité visible à la fois, « Suivant » le remplace ; les réponses de l'auteur ne sont pas des invités)
  const invites = p.commentaires.filter((c) => !c.reponseA);
  const [i, setI] = useState(0);
  const rang = invites.length ? Math.min(i, invites.length - 1) : 0;
  const invite = invites.length ? invites[rang] : undefined;
  // (lot PC14) pousser l'invité du rebord : on le glisse vers la droite (ou « Suivant »), il salue et saute, le suivant s'assoit
  const [part, setPart] = useState(false);
  const [dx, setDx] = useState(0);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (minuterie.current) clearTimeout(minuterie.current); }, []);
  const poussable = invites.length > 1;
  const pousser = () => {
    if (!poussable || part) return;
    setPart(true);
    setDx(0);
    minuterie.current = setTimeout(() => {
      setI((rang + 1) % invites.length);
      setPart(false);
    }, SORTIE_MS);
  };
  const glisse = poussable
    ? {
        onPointerDown: (e: React.PointerEvent) => { if (!part) depart.current = { x: e.clientX, y: e.clientY }; },
        onPointerMove: (e: React.PointerEvent) => {
          const d = depart.current;
          if (!d) return;
          const x = e.clientX - d.x;
          // (un geste plutôt vertical, c'est le fil qui défile : on laisse)
          if (Math.abs(e.clientY - d.y) > Math.abs(x) + 10) { depart.current = null; setDx(0); return; }
          setDx(Math.max(0, x));
        },
        onPointerUp: () => { if (depart.current && dx > GLISSER_PX) pousser(); else setDx(0); depart.current = null; },
        onPointerCancel: () => { depart.current = null; setDx(0); },
      }
    : {};
  // (ping-pong : la dernière réponse de l'auteur à cet invité prend la place de sa phrase)
  const reponse = invite ? p.commentaires.filter((c) => c.reponseA === invite.id).at(-1) : undefined;
  // (🤔 lot DV2) l'auteur tranche après ses proches
  const [tranche, setTranche] = useState(false);
  const trancher = async (c: Camp) => {
    if (tranche) return;
    setTranche(true);
    const r = await appeler<{ ok?: boolean }>({ action: "trancher", id: p.id, verdict: c });
    setTranche(false);
    if (!r.error) onMaj();
  };
  const memeCamp = p.verdict ? p.commentaires.filter((c) => c.choix === p.verdict && !c.reponseA && !c.moi).map((c) => c.prenom) : [];
  // (19 décembre 2026, le fil refait : `docs/univers/fil-mini-moi.md`) la photo reste entière, les bulles passent dessous
  const angeDemonParle = p.qui === "ange-demon" && Boolean(p.angeDemon) && !reponse;
  const bulleAuteur = reponse ?? (p.texte || p.voix ? { texte: p.texte, voix: p.voix, prive: false } : null);
  const quiAuteur = p.moi ? "Toi" : p.prenom;
  const paroles: { cle: string; nom: string; cote: "gauche" | "droite"; place: string; classe?: string; contenu: React.ReactNode }[] = [];
  if (angeDemonParle) {
    if (p.texte) paroles.push({ cle: "ange", nom: P.sonAnge(p.moi ? "Ton" : p.prenom), cote: "gauche", place: "sur-ange", contenu: <p>{p.texte}</p> });
    if (p.texte2) paroles.push({ cle: "demon", nom: P.sonDemon(p.moi ? "Ton" : p.prenom), cote: "droite", place: "sur-demon", classe: "demon", contenu: <p>{p.texte2}</p> });
  } else if (bulleAuteur) {
    paroles.push({
      cle: "auteur",
      nom: reponse ? `${quiAuteur}${reponse.parle && reponse.parle.qui !== "reaction" ? ` · ${nomDuParle(reponse.parle.qui, p.moi)}` : ""} ↩︎ ${invite?.moi ? "toi" : invite?.prenom}` : quiAuteur,
      cote: "gauche",
      place: "sur-auteur",
      classe: [bulleAuteur.prive ? "prive" : "", reponse?.parle?.qui === "demon" ? "demon" : ""].filter(Boolean).join(" ") || undefined,
      contenu: (
        <p>
          {bulleAuteur.voix && <Ecouter key={reponse?.id ?? p.id} voix={bulleAuteur.voix} />}
          {bulleAuteur.texte}
        </p>
      ),
    });
  }
  if (invite && !part)
    paroles.push({
      cle: `invite-${invite.id}`,
      nom: `+ ${invite.moi ? "toi" : invite.prenom}${invite.parle?.qui === "ange" || invite.parle?.qui === "demon" ? ` · ${nomDuParle(invite.parle.qui, invite.moi)}` : ""}`,
      cote: "droite",
      place: "sur-invite",
      classe: `invite${invite.parle?.qui === "demon" ? " demon" : ""}`,
      contenu: (
        <>
          <BulleInvite c={invite} camp={p.sans?.genre === "deux-choix" && invite.camp ? (invite.camp === 1 ? p.sans.a : p.sans.b) : undefined} />
          {/* ✊ (lot AM4) pas encore mon proche : ma figurine peut aller frapper à sa porte */}
          {invite.ajout && <BoutonToc cle={invite.ajout} prenom={invite.prenom} figurine={invite.figurine} />}
        </>
      ),
    });
  // (qui parle d'abord : le dernier qui a parlé — l'invité s'il attend une réponse, sinon l'auteur)
  const [choisi, setChoisi] = useState<{ rang: number; cle: string } | null>(null);
  const parDefaut = invite && !reponse && !part ? `invite-${invite.id}` : paroles[0]?.cle;
  const parle = choisi && choisi.rang === rang && paroles.some((x) => x.cle === choisi.cle) ? choisi.cle : parDefaut;
  const [montre, setMontre] = useState(true);
  const basculer = (e: SourisEvent) => {
    // (un toucher sur la photo, pas sur un bouton ni sur la vidéo : les bulles s'effacent, puis reviennent)
    if ((e.target as HTMLElement).closest("button, a, iframe, audio, video, [role=button]") || dx > 0) return;
    setMontre((m) => !m);
  };
  const zone = useZoneCalme(p.sans || p.extrait ? "" : p.photo);
  // (« À toi de répondre » : sur ma photo, un invité attend ma réponse ; chez un proche, l'auteur m'a répondu en dernier)
  const derniers = [...p.commentaires].sort((x, y) => x.cree.localeCompare(y.cree));
  const dernier = derniers.at(-1);
  const aToi = p.moi
    ? invites.some((c) => !c.moi && !c.mise && !p.commentaires.some((r) => r.reponseA === c.id))
    : Boolean(dernier?.reponseA && invites.find((c) => c.id === dernier.reponseA)?.moi);
  const peutRepondre = (p.moi && invite && !invite.moi && !invite.mise) || p.peutCommenter;
  const repondre = (depart?: Parle) => (p.moi && invite && !invite.moi && !invite.mise ? onRepondre(p, invite, depart) : onAsseoir(p, depart));
  const apercu = derniers.slice(-2);
  const nomDe = (c: CommentaireVue) => (c.moi ? "Toi" : c.prenom);
  return (
    <article className={`pcm-carte${p.place?.pourMoi ? " pour-moi" : ""}${nouveaux > 0 ? " a-nouveau" : ""}`} data-photo={p.id}>
      <header className="pcm-tete">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.figurine ? <img src={p.figurine} alt="" /> : <span className="pcm-tete-vide" aria-hidden />}
        <span className="pcm-tete-nom">
          <b>{p.moi ? "Toi" : p.prenom}</b> <small>· {ilYa(p.cree)}</small>
        </span>
        {nouveaux > 0 && (
          <button type="button" className="pcm-nouveaux" onClick={() => onToutLire(p)} data-nouveaux={nouveaux}>
            {P.nouveaux(nouveaux)}
          </button>
        )}
        {aToi && <span className="pcm-a-toi">{P.aToi}</span>}
      </header>
      {p.place?.pourMoi && <p className="pcm-te-garde">{P.teGarde(p.prenom)}</p>}
      <div className={`pcm-photo${invite ? " avec-invite" : ""}${poussable ? " poussable" : ""}`} {...glisse} onClick={basculer}>
        <Visuel v={p} alt={`La photo de ${p.prenom}`} paresseux />
        {p.lieu && <PastilleLieu lieu={p.lieu} avis={p.avis} />}
        {!montre && paroles.length > 0 && <span className="pcm-bulles-cachees">{P.bullesCachees}</span>}
        {reponse?.parle ? (
          <ParleAuBord f={{ figurine: p.figurine }} parle={reponse.parle} />
        ) : (
          <Auteur
            qui={p.qui}
            serre={Boolean(invite || p.place)}
            texte={p.texte}
            texte2={p.texte2}
            acteur={{ assis: p.assis, debout: p.debout, figurine: p.figurine }}
            attitude={p.attitude}
            angeDemon={p.angeDemon}
            sansBulles
          />
        )}
        {/* (19 décembre 2026) les bulles DANS la photo sans la cacher : en verre dépoli, une seule à la fois (les autres,
            « … » au-dessus de la tête), posées dans la zone la plus calme ; un toucher sur la photo les efface */}
        {montre && paroles.map((x) =>
          x.cle === parle ? (
            <div key={x.cle} className={`pcm-verre ${x.cote} ${zone}${x.classe ? ` ${x.classe}` : ""}`} data-parle={x.cle}>
              <small>{x.nom}</small>
              {x.contenu}
            </div>
          ) : (
            <button key={x.cle} type="button" className={`pcm-pastille-parole ${x.place}`} onClick={() => setChoisi({ rang, cle: x.cle })} aria-label={P.faireParler(x.nom)}>
              …
            </button>
          ),
        )}
        {!invite && p.place && (
          <span className="pcm-place" aria-label={p.place.pourMoi ? "Ta place" : P.gardee(p.place.prenom)}>
            <small>🪑 {p.place.pourMoi ? "Ta place" : P.gardee(p.place.prenom)}</small>
          </span>
        )}
        {invite && (
          <span
            key={invite.id}
            className={`pcm-invite${part ? " sort" : " entre"}`}
            style={dx ? { transform: `translateX(${dx}px) rotate(${Math.min(dx / 8, 14)}deg)`, transition: "none" } : undefined}
          >
            <ParleAuBord f={{ assis: invite.assis, figurine: invite.figurine }} parle={invite.parle} cote="droite" largeur="30%" />
          </span>
        )}
        {invite && part && <span className="pcm-pouf" aria-hidden>{AU_REVOIR[rang % AU_REVOIR.length]}</span>}
        {/* (19 décembre 2026 : la file des têtes qui attendent n'est plus posée sur la photo, elle se chevauchait avec les
            bulles ; « Suivant › 2/6 » sous la photo dit combien attendent) */}
      </div>
      {p.verdict && <PastilleVerdict camp={p.verdict} prenom={p.moi ? "" : p.prenom} avec={memeCamp} />}
      {p.question && <ReponsesQuestion p={p} onTrancher={(c) => void trancher(c)} onRepondre={() => onAsseoir(p)} occupe={tranche} />}
      <MiseDemandee p={p} onFait={onMaj} />
      <div className="pcm-barre">
        {peutRepondre && reagir && (
          <button type="button" className="pcm-barre-bouton" onClick={() => repondre({ qui: "reaction", att: "rit" })} data-reagir>
            <span aria-hidden>😂</span>
            {P.reagir}
          </button>
        )}
        {peutRepondre && (
          <button type="button" className="pcm-barre-bouton fort" onClick={() => repondre()} data-repondre>
            <span aria-hidden>💬</span>
            {P.repondreCourt}
          </button>
        )}
        {peutRepondre && angeDemon && (
          <button type="button" className="pcm-barre-bouton" onClick={() => repondre({ qui: "demon" })} data-ange-demon>
            <span aria-hidden>😇😈</span>
            {P.angeDemonCourt}
          </button>
        )}
        {/* 👯 (20 décembre 2026) sur mon post, une vraie barre de fil : faire venir mes proches */}
        {p.moi && !peutRepondre && (
          <button type="button" className="pcm-barre-bouton fort" onClick={onInviter} aria-label={P.inviterAria} data-inviter>
            <span aria-hidden>👯</span>
            {P.inviterCourt}
          </button>
        )}
        {/* 📤 (lot AM6) mes posts avec une photo, hors de ClikMe : ma phrase seulement */}
        {postPartageable(p) && (
          <button type="button" className="pcm-barre-bouton" onClick={() => onPartager(p)} aria-label={PHRASES_PARTAGE.boutonAria} data-partager>
            <span aria-hidden>📤</span>
            {P.partagerCourt}
          </button>
        )}
        {p.moi && (
          <button type="button" className="pcm-barre-bouton" onClick={() => onGarder(p)} aria-label={P.garder.replace(/^\S+\s/, "")} data-garder>
            <span aria-hidden>🪑</span>
            {P.garderCourt}
          </button>
        )}
      </div>
      {invites.length > 1 && (
        <button type="button" className="pcm-asseoir pcm-suivant" onClick={pousser} aria-label={`${P.pousser(invite?.moi ? "ton Mini-moi" : invite?.prenom ?? "")}, ${P.suivant} (${rang + 1} sur ${invites.length})`}>
          {P.suivant} <small>{rang + 1}/{invites.length}</small>
        </button>
      )}
      {apercu.length > 0 && (
        <ul className="pcm-apercu-fil">
          {apercu.map((c) => (
            <li key={c.id} className={c.prive ? "prive" : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.reponseA ? p.figurine : c.figurine} alt="" />
              <span>
                <b>{c.reponseA ? (p.moi ? "Toi" : p.prenom) : nomDe(c)}</b>
                {c.reponseA && <small> ↩︎ {(() => { const a = invites.find((x) => x.id === c.reponseA); return a ? (a.moi ? "toi" : a.prenom) : ""; })()}</small>}{" "}
                {c.prive && <small>🔒 </small>}
                {c.parle?.qui === "ange" ? "😇 " : c.parle?.qui === "demon" ? "😈 " : ""}
                {c.texte}
              </span>
            </li>
          ))}
        </ul>
      )}
      {p.commentaires.length > 0 && (
        <button type="button" className="pcm-voir-discussion" onClick={() => onToutLire(p)} data-discussion>
          {P.voirDiscussion(p.commentaires.length)}
        </button>
      )}
      {peutRepondre ? (
        <button type="button" className="pcm-repondre-champ" onClick={() => repondre()}>
          {P.repondsA(p.moi && invite ? (invite.moi ? "toi" : invite.prenom) : p.prenom)}
        </button>
      ) : (
        p.moi && (
          <button type="button" className="pcm-repondre-champ" onClick={onInviter} data-inviter-champ>
            {P.invitePourRepondre}
          </button>
        )
      )}
    </article>
  );
}

/** (lot PC3) « ≡ Tout lire » : la phrase de l'auteur, puis chaque invité suivi des réponses de l'auteur. */
/**
 * 📰 (lot F3, `docs/univers/fil-mini-moi.md` § 5) LA DISCUSSION, comme une messagerie : une conversation par personne
 * (« Avec moi », puis chaque invité, puis « Tout »), les bulles à gauche (les autres) et à droite (moi) dans l'ordre,
 * « Nouveau » avant le premier message pas encore lu, « ↩︎ Répondre » sous chaque message auquel je peux répondre.
 * Avant F3, c'était « Tout lire » : une liste par invité, où l'on se perdait dès deux allers-retours.
 */
function ToutLire({ p, lu, onFermer, onRepondre, onAsseoir, onMaj }: { p: PhotoVue | null; /** ma lecture d'avant (l'heure) */ lu?: string; onFermer: () => void; onRepondre: (p: PhotoVue, c: CommentaireVue) => void; onAsseoir: (p: PhotoVue) => void; onMaj?: () => void }) {
  // 🔔 (lot F5) « Me prévenir » : chez un proche, suivre la conversation sous sa photo
  const [suivie, setSuivie] = useState<boolean | null>(null);
  const [suit, setSuit] = useState(false);
  const suivre = async (x: PhotoVue, oui: boolean) => {
    if (suit) return;
    setSuit(true);
    const r = await appeler<{ suivie?: boolean }>({ action: "suivre", id: x.id, oui });
    setSuit(false);
    if (!r.error) {
      setSuivie(oui);
      onMaj?.();
    }
  };
  const [vue, setVue] = useState<PhotoVue | null>(p);
  const [avec, setAvec] = useState<string | null>(null);
  if (p && p !== vue) {
    if (p.id !== vue?.id) {
      setAvec(null);
      setSuivie(null);
    }
    setVue(p);
  }
  const v = vue;
  const invites = v?.commentaires.filter((c) => !c.reponseA) ?? [];
  // (une personne : son prénom ; moi : « moi » — tous ses messages, même en plusieurs fois)
  const personneDe = (c: CommentaireVue) => (c.moi ? "moi" : `p:${c.prenom}`);
  const personnes: { cle: string; nom: string; figurine: string }[] = [];
  for (const c of invites) if (!personnes.some((x) => x.cle === personneDe(c))) personnes.push({ cle: personneDe(c), nom: c.moi ? P.avecMoi : c.prenom, figurine: c.figurine });
  personnes.sort((x, y) => (x.cle === "moi" ? -1 : y.cle === "moi" ? 1 : 0));
  // (par défaut : chez un proche, ma conversation avec lui ; sur ma photo, celui qui attend ma réponse ; sinon tout)
  const attend = v?.moi ? invites.find((c) => !c.moi && !c.mise && !v.commentaires.some((r) => r.reponseA === c.id)) : undefined;
  const parDefaut = !v ? "tout" : !v.moi && personnes.some((x) => x.cle === "moi") ? "moi" : attend ? personneDe(attend) : personnes.length === 1 ? personnes[0]!.cle : "tout";
  const choisi = avec && (avec === "tout" || personnes.some((x) => x.cle === avec)) ? avec : parDefaut;
  const dans = (c: CommentaireVue) => {
    if (choisi === "tout") return true;
    const tete = c.reponseA ? invites.find((x) => x.id === c.reponseA) : c;
    return Boolean(tete && personneDe(tete) === choisi);
  };
  const messages = v ? v.commentaires.filter(dans).sort((x, y) => x.cree.localeCompare(y.cree)) : [];
  const premierNouveau = lu === undefined ? undefined : messages.find((c) => !c.moi && c.cree > lu)?.id;
  const auteur = v ? (v.moi ? "Toi" : v.prenom) : "";
  // (à qui je réponds : sur ma photo, à son message ; chez un proche, je reviens m'asseoir à côté)
  const repondreA = (c: CommentaireVue) => {
    if (!v || c.moi) return null;
    if (v.moi) {
      const tete = c.reponseA ? null : c;
      return tete && !tete.mise ? () => onRepondre(v, tete) : null;
    }
    return v.peutCommenter ? () => onAsseoir(v) : null;
  };
  const nomPersonne = personnes.find((x) => x.cle === choisi)?.nom;
  const repondreBas = !v ? null : v.moi ? (() => { const t = [...messages].reverse().find((c) => !c.moi && !c.reponseA && !c.mise); return t ? () => onRepondre(v, t) : null; })() : v.peutCommenter ? () => onAsseoir(v) : null;
  const titre = P.discussion(v?.commentaires.length ?? 0);
  return (
    <Feuille ouverte={Boolean(p)} onFermer={onFermer} titre={titre} className="pcm-feuille pcm-discussion">
      <h3 className="tf-feuille-titre">{titre}</h3>
      {v && (
        <>
          {personnes.length > 1 && (
            <div className="pcm-puces" role="tablist" aria-label={titre} data-puces>
              {personnes.map((x) => (
                <button key={x.cle} type="button" role="tab" aria-selected={choisi === x.cle} className={choisi === x.cle ? "on" : ""} onClick={() => setAvec(x.cle)} data-avec={x.cle}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {x.figurine ? <img src={x.figurine} alt="" /> : null}
                  {x.nom}
                </button>
              ))}
              <button type="button" role="tab" aria-selected={choisi === "tout"} className={choisi === "tout" ? "on" : ""} onClick={() => setAvec("tout")} data-avec="tout">
                {P.tout}
              </button>
            </div>
          )}
          {!v.moi && (
            <button type="button" className={`pcm-me-prevenir${(suivie ?? v.suivie) ? " on" : ""}`} onClick={() => void suivre(v, !(suivie ?? v.suivie))} disabled={suit} aria-pressed={Boolean(suivie ?? v.suivie)} data-me-prevenir={(suivie ?? v.suivie) ? "oui" : "non"}>
              {(suivie ?? v.suivie) ? P.prevenu : P.mePrevenir}
              {!(suivie ?? v.suivie) && <small>{P.mePrevenirDit}</small>}
            </button>
          )}
          <ol className="pcm-messagerie" data-messagerie>
            {/* (la photo commence la conversation : la phrase de son auteur) */}
            {(v.texte || v.voix) && (
              <li className={`pcm-msg ${v.moi ? "moi" : "lui"}`}>
                {!v.moi && <small className="pcm-msg-qui">{auteur}</small>}
                <p>
                  {v.voix && <Ecouter voix={v.voix} />}
                  {v.texte}
                  {v.texte2 ? <><br />{v.texte2}</> : null}
                </p>
                <time>{ilYa(v.cree)}</time>
              </li>
            )}
            {messages.map((c) => {
              const r = repondreA(c);
              const qui = c.reponseA ? auteur : c.moi ? "Toi" : c.prenom;
              const nouveau = c.id === premierNouveau;
              return (
                <Fragment key={c.id}>
                  {nouveau && (
                    <li className="pcm-msg-nouveau" data-nouveau>
                      <span>{P.nouveau}</span>
                    </li>
                  )}
                  {!c.reponseA && !c.moi && choisi === "tout" && <li className="pcm-msg-installe">{P.sInstalle(c.prenom)}</li>}
                  <li className={`pcm-msg ${c.moi ? "moi" : "lui"}${c.prive ? " prive" : ""}${c.parle?.qui === "demon" ? " demon" : c.parle?.qui === "ange" ? " ange" : ""}`} data-message={c.id}>
                    {!c.moi && (
                      <small className="pcm-msg-qui">
                        {c.mise && c.mise.statut !== "vrai" ? `${qui} · ${PHRASES_AMI.miseDe(c.mise.par)}` : qui}
                        {c.parle && c.parle.qui !== "reaction" ? ` · ${nomDuParle(c.parle.qui, false)}` : ""}
                      </small>
                    )}
                    {c.moi && c.parle && c.parle.qui !== "reaction" && <small className="pcm-msg-qui">{nomDuParle(c.parle.qui, true)}</small>}
                    {c.prive && <span className="pcm-pastille-prive">{P.pastillePrive(c.avec)}</span>}
                    <p>
                      {c.voix && <Ecouter voix={c.voix} />}
                      {c.texte}
                    </p>
                    {c.mise?.original && <small className="pcm-msg-original">{PHRASES_AMI.miseDe(c.mise.par)} : {c.mise.original}</small>}
                    <time>{ilYa(c.cree)}</time>
                    {r && (
                      <button type="button" className="pcm-msg-repondre" onClick={r} data-repondre-message={c.id}>
                        {P.repondreIci}
                      </button>
                    )}
                  </li>
                </Fragment>
              );
            })}
            {!invites.length && <li className="pcm-aide">{P.personne}</li>}
          </ol>
          {repondreBas && (
            <button type="button" className="pcm-repondre-champ" onClick={repondreBas} data-repondre-bas>
              {P.repondsA(v.moi ? (choisi !== "tout" && choisi !== "moi" && nomPersonne ? nomPersonne : "…") : v.prenom)}
            </button>
          )}
        </>
      )}
    </Feuille>
  );
}

/** (lot PC3) L'auteur répond à l'invité (ping-pong) ; privé si le commentaire l'était. */
function Repondre({ cible, moi, depart = null, onFermer, onRepondu }: { cible: { p: PhotoVue; c: CommentaireVue } | null; moi: Figurine; depart?: Parle; onFermer: () => void; onRepondu: () => void }) {
  const [parle, setParle] = useState<Parle>(depart);
  const [ton, setTon] = useState<Ton | null>(null);
  const [texte, setTexte] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [voix, setVoix] = useState<{ id: string; duree: number } | null>(null);
  const [vue, setVue] = useState(cible);
  if (cible && cible !== vue) {
    setVue(cible);
    setParle(depart);
    setTon(null);
    setTexte("");
    setVoix(null);
    setErreur("");
  }
  const envoyer = async () => {
    if (!vue || occupe) return;
    if (!texte.trim()) return setErreur(P.ecrisDabord);
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "repondre", id: vue.p.id, a: vue.c.id, texte, ton, ia: false, ...(parle ? { qui: parle.qui, att: parle.att } : {}), ...(voix ? { voix: voix.id, duree: voix.duree } : {}) });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "Ton Mini-moi n’a pas répondu. Réessaie.");
    onRepondu();
  };
  return (
    <Feuille ouverte={Boolean(cible)} onFermer={() => !occupe && onFermer()} titre={P.repondreA(vue?.c.prenom ?? "")} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{P.repondreA(vue?.c.prenom ?? "")}</h3>
      {vue && (
        <>
          <div className="pcm-photo pcm-apercu avec-invite">
            <Visuel v={vue.p} alt="Ta photo" />
            <p className={`pcm-bulle pcm-bulle-auteur${vue.c.prive ? " prive" : ""}`}>{texte.trim() || "…"}</p>
            <ParleAuBord f={moi} parle={parle && rushDuParle(moi, parle) ? { qui: parle.qui, rush: rushDuParle(moi, parle)! } : null} />
            <BulleInvite c={vue.c} />
            <ParleAuBord f={{ assis: vue.c.assis, figurine: vue.c.figurine }} parle={vue.c.parle} cote="droite" largeur="30%" />
          </div>
          <QuiRepond moi={moi} valeur={parle} onChange={setParle} />
          <ChoixPhrase mode="ecrire" propositions={null} ton={ton} texte={texte} setTon={setTon} setTexte={setTexte} setIa={() => undefined} />
          <MaVoix
            onVoix={(v) => {
              setVoix(v ? { id: v.id, duree: v.duree } : null);
              if (v?.sousTitre) setTexte(v.sousTitre);
            }}
          />
          {vue.c.prive && <p className="pcm-aide">{P.pastillePrive(vue.c.prenom)}</p>}
          <button type="button" className="pcm-publier" onClick={() => void envoyer()} disabled={occupe || !texte.trim()}>
            {occupe ? "…" : "Répondre"}
          </button>
        </>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </Feuille>
  );
}

/** Les cinq tons, puis la phrase (proposée par l'IA ou écrite). */
function ChoixPhrase({ mode, propositions, ton, texte, setTon, setTexte, setIa }: { mode: "ia" | "ecrire"; propositions: Record<Ton, string> | null; ton: Ton | null; texte: string; setTon: (t: Ton) => void; setTexte: (t: string) => void; setIa: (v: boolean) => void }) {
  return (
    <>
      <div className="pcm-tons" role="radiogroup" aria-label="Le ton">
        {TONS.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={ton === t}
            className={ton === t ? "on" : ""}
            onClick={() => {
              setTon(t);
              if (!propositions) return;
              setTexte(propositions[t]);
              setIa(true);
            }}
            title={NOMS_TONS[t].aide}
          >
            {NOMS_TONS[t].e} {NOMS_TONS[t].nom}
          </button>
        ))}
      </div>
      <textarea
        className="pcm-texte"
        value={texte}
        maxLength={PHRASE_MAX}
        rows={2}
        placeholder={mode === "ia" ? "" : "Ce que dit ton Mini-moi…"}
        onChange={(e) => {
          setTexte(e.target.value);
          if (propositions && ton && e.target.value !== propositions[ton]) setIa(false);
        }}
      />
    </>
  );
}

/** (lot PC2) Venir s'asseoir à côté de la photo d'un proche : sa figurine, IA ou écrire, public ou privé. */
function Asseoir({ p, moi, depart = null, onFermer, onAssis }: { p: PhotoVue | null; moi: Figurine; depart?: Parle; onFermer: () => void; onAssis: () => void }) {
  const [parle, setParle] = useState<Parle>(depart);
  const [mode, setMode] = useState<"ia" | "ecrire" | null>(null);
  const [propositions, setPropositions] = useState<Record<Ton, string> | null>(null);
  const [ton, setTon] = useState<Ton | null>(null);
  const [texte, setTexte] = useState("");
  const [ia, setIa] = useState(false);
  const [prive, setPrive] = useState(false);
  const [voix, setVoix] = useState<{ id: string; duree: number; url: string } | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [vue, setVue] = useState<PhotoVue | null>(p);
  // (⚖️ lot PC4 : deux choix, il s'assoit d'un côté)
  const [camp, setCamp] = useState<1 | 2 | null>(null);
  // (🤔 lot DV2 : « Vous feriez quoi ? » posée à moi : je choisis un camp, puis une phrase toute faite ou la mienne)
  const [choix, setChoix] = useState<Camp | null>(null);
  const question = vue?.question?.pourMoi && vue.question.ouverte && !vue.question.aRepondu ? vue.question : null;
  // (la photo reste affichée pendant que la feuille se referme)
  if (p && p !== vue) {
    setVue(p);
    setParle(depart);
    setCamp(null);
    setChoix(null);
    setMode(null);
    setPropositions(null);
    setTon(null);
    setTexte("");
    setIa(false);
    setPrive(false);
    setVoix(null);
    setErreur("");
  }
  const fermer = () => !occupe && onFermer();
  const lancer = async (m: "ia" | "ecrire") => {
    if (!vue || occupe) return;
    setMode(m);
    setErreur("");
    if (m === "ecrire") return setIa(false);
    setOccupe(true);
    const r = await appeler<{ propositions?: Record<Ton, string> }>({ action: "proposer-commentaire", id: vue.id });
    setOccupe(false);
    if (r.error || !r.propositions) return (setErreur(r.error || P.rate), setMode(null));
    setPropositions(r.propositions);
    setTon(TONS[0]);
    setTexte(r.propositions[TONS[0]]);
    setIa(true);
  };
  const envoyer = async () => {
    if (!vue || occupe) return;
    if (!texte.trim()) return setErreur(P.ecrisDabord);
    setOccupe(true);
    setErreur("");
    if (vue.sans?.genre === "deux-choix" && !camp) return (setOccupe(false), setErreur("Choisis ton camp."));
    if (question && !choix) return (setOccupe(false), setErreur("Choisis ton camp."));
    const r = await appeler<{ id?: string }>({ action: "commenter", id: vue.id, texte, ton, ia, prive: choix ? false : prive, ...(camp ? { camp } : {}), ...(choix ? { choix } : {}), ...(parle ? { qui: parle.qui, att: parle.att } : {}), ...(voix ? { voix: voix.id, duree: voix.duree } : {}) });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "Ton Mini-moi ne s’est pas assis. Réessaie.");
    onAssis();
  };
  return (
    <Feuille ouverte={Boolean(p)} onFermer={fermer} titre={`M’asseoir à côté de ${vue?.prenom ?? ""}`} className="pcm-feuille">
      <h3 className="tf-feuille-titre">À côté de {vue?.prenom}</h3>
      {vue && (
        <>
          <div className="pcm-photo pcm-apercu avec-invite">
            <Visuel v={vue} alt={`La photo de ${vue.prenom}`} />
            <p className="pcm-bulle pcm-bulle-auteur">{vue.texte}</p>
            <FigurineAuBord f={{ assis: vue.assis, debout: vue.debout, figurine: vue.figurine }} />
            {texte.trim() && <BulleInvite c={{ texte, prive: prive && !choix, avec: vue.prenom, voix: voix ? { url: voix.url, duree: voix.duree } : null, ...(choix ? { choix } : {}) }} camp={vue.sans && camp ? (camp === 1 ? vue.sans.a : vue.sans.b) : undefined} />}
            <ParleAuBord f={moi} parle={parle && rushDuParle(moi, parle) ? { qui: parle.qui, rush: rushDuParle(moi, parle)! } : null} cote="droite" largeur="30%" />
          </div>
          <QuiRepond moi={moi} valeur={parle} onChange={setParle} />
          {question && (
            <>
              <p className="pcm-etiquette">« {question.texte} »</p>
              <ChoixDuCamp choix={choix} onChoix={setChoix} />
              {choix && (
                <>
                  <p className="pcm-aide">{PHRASES_VERDICT.toutesFaites}</p>
                  <div className="pcm-modes" role="group" aria-label={PHRASES_VERDICT.toutesFaites}>
                    {PHRASES_TOUTES_FAITES[choix].map((ph) => (
                      <button key={ph} type="button" className={texte === ph ? "on" : ""} onClick={() => (setMode("ecrire"), setTexte(ph), setIa(false), setTon(null))}>
                        {ph}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
          {vue.sans?.genre === "deux-choix" && (
            <>
              <p className="pcm-etiquette">{PHRASES_SANS.sonCamp}</p>
              <div className="pcm-modes" role="radiogroup" aria-label={PHRASES_SANS.sonCamp}>
                {([1, 2] as const).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={camp === k} className={camp === k ? "on" : ""} onClick={() => setCamp(k)}>
                    {k === 1 ? vue.sans!.a : vue.sans!.b}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="pcm-modes" role="group" aria-label="Qui écrit">
            {/* (sans photo, il n'y a rien à regarder pour l'IA : on écrit) */}
            {/* (🤔 lot DV2 : à « Vous feriez quoi ? », sa phrase est la sienne, jamais l'IA) */}
            {!vue.sans && !question && (
              <button type="button" className={mode === "ia" ? "on" : ""} onClick={() => void lancer("ia")} disabled={occupe}>
                ✨ L’IA me propose
              </button>
            )}
            <button type="button" className={mode === "ecrire" ? "on" : ""} onClick={() => void lancer("ecrire")} disabled={occupe}>
              {P.ecrire}
            </button>
          </div>
          {occupe && mode === "ia" && <p className="pcm-aide">Ton Mini-moi regarde la photo…</p>}
          {mode && !(occupe && mode === "ia") && (
            <>
              <ChoixPhrase mode={mode} propositions={propositions} ton={ton} texte={texte} setTon={setTon} setTexte={setTexte} setIa={setIa} />
              <MaVoix
                onVoix={(v) => {
                  setVoix(v ? { id: v.id, duree: v.duree, url: v.url } : null);
                  if (v?.sousTitre) { setTexte(v.sousTitre); setIa(false); }
                }}
              />
              {!question && <div className="pcm-modes pcm-qui-voit" role="radiogroup" aria-label="Qui le voit">
                <button type="button" role="radio" aria-checked={!prive} className={prive ? "" : "on"} onClick={() => setPrive(false)}>
                  {P.public}
                  <small>{P.publicAide}</small>
                </button>
                <button type="button" role="radio" aria-checked={prive} className={prive ? "on prive" : ""} onClick={() => setPrive(true)}>
                  {P.prive}
                  <small>{P.priveAide(vue.prenom)}</small>
                </button>
              </div>}
              <button type="button" className="pcm-publier" onClick={() => void envoyer()} disabled={occupe || !texte.trim()}>
                {occupe ? "…" : P.commenter}
              </button>
            </>
          )}
        </>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </Feuille>
  );
}

/** La feuille pour publier une photo (maquette, écran 2) : qui parle, sur quel ton, l'IA ou « J'écris ». */
function Publier({ ouverte, moi, quiDepart, video, proches = [], onFermer, onPubliee }: { ouverte: boolean; moi: Figurine; quiDepart: Qui; video?: boolean; proches?: ProcheVu[]; onFermer: () => void; onPubliee: () => void }) {
  // (👯 lot PC7 : un proche mis en scène, et ce que je lui fais dire)
  const [avecAmi, setAvecAmi] = useState(false);
  const [amiCle, setAmiCle] = useState("");
  const [texteAmi, setTexteAmi] = useState("");
  const amisPossibles = proches.filter((x) => x.scene && x.scene !== "personne");
  const ami = avecAmi ? proches.find((x) => x.cle === amiCle && x.scene !== "personne") : undefined;
  const [photo, setPhoto] = useState("");
  // (🎬 lot PC5 : un moment de 6 s d'une vidéo du jour à la place de la photo)
  const [extrait, setExtrait] = useState<Extrait | null>(null);
  const { cartes, panne: pasDeVideo } = useVideosDuJour(ouverte && Boolean(video));
  const X = PHRASES_EXTRAIT;
  const [qui, setQui] = useState<Qui>(quiDepart);
  const [attitude, setAttitude] = useState<string>("");
  const [mode, setMode] = useState<"ia" | "ecrire" | null>(null);
  const [propositions, setPropositions] = useState<Record<Ton, string> | null>(null);
  const [ton, setTon] = useState<Ton | null>(null);
  const [texte, setTexte] = useState("");
  const [texte2, setTexte2] = useState("");
  const [ia, setIa] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [depart, setDepart] = useState(quiDepart);
  const [voix, setVoix] = useState<{ id: string; duree: number } | null>(null);
  // (📍 lot BP1 : le lieu accroché à la photo, et « Tu y retournerais ? »)
  const [lieu, setLieu] = useState<Lieu | null>(null);
  const [avis, setAvis] = useState<Avis | null>(null);
  const choisirRef = useRef<HTMLInputElement>(null);
  const prendreRef = useRef<HTMLInputElement>(null);
  if (quiDepart !== depart) {
    setDepart(quiDepart);
    setQui(quiDepart);
  }
  const attitudes = moi.attitudes ?? [];
  const rushAttitude = attitudes.find((a) => a.cle === attitude)?.rush ?? null;

  const oublierLaPhrase = () => {
    setMode(null);
    setPropositions(null);
    setTon(null);
    setTexte("");
    setTexte2("");
    setIa(false);
  };
  const remettre = () => {
    setPhoto("");
    setExtrait(null);
    setAvecAmi(false);
    setAmiCle("");
    setTexteAmi("");
    setQui(quiDepart);
    setAttitude("");
    oublierLaPhrase();
    setVoix(null);
    setLieu(null);
    setAvis(null);
    setErreur("");
  };
  const fermer = () => {
    if (occupe) return;
    remettre();
    onFermer();
  };
  const changerQui = (q: Qui) => {
    setAvecAmi(false);
    if (q === qui) return;
    setQui(q);
    setErreur("");
    oublierLaPhrase();
    if (q === "reaction" && !attitude && attitudes[0]) setAttitude(attitudes[0].cle);
  };

  const recue = async (f: File | undefined) => {
    if (!f) return;
    setErreur("");
    const url = await photoReduite(f);
    if (!url) return setErreur("Cette photo ne passe pas. Choisis-en une autre.");
    setPhoto(url);
    oublierLaPhrase();
  };

  const lancer = async (m: "ia" | "ecrire") => {
    if (!(video ? extrait : photo) || occupe) return;
    setMode(m);
    setErreur("");
    setOccupe(true);
    const r = await appeler<{ propositions?: Record<Ton, string>; repliques?: { ange: string; demon: string } }>({ action: "proposer", ...(video && extrait ? { extrait } : { photo }), ia: m === "ia", qui });
    setOccupe(false);
    if (r.error || (!r.propositions && !r.repliques)) {
      setErreur(r.error || P.rate);
      if (m === "ia") setMode(null);
      return;
    }
    if (r.repliques) {
      setTexte(r.repliques.ange);
      setTexte2(r.repliques.demon);
      setIa(true);
    } else if (m === "ia" && r.propositions) {
      setPropositions(r.propositions);
      setTon(TONS[0]);
      setTexte(r.propositions[TONS[0]]);
      setIa(true);
    } else setIa(false);
  };

  const pret = qui === "ange-demon" ? Boolean(texte.trim() && texte2.trim()) : avecAmi ? Boolean(texte.trim() && ami && texteAmi.trim()) : Boolean(texte.trim());
  const publier = async () => {
    if (occupe) return;
    if (!pret) return setErreur(P.ecrisDabord);
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "publier", ...(video && extrait ? { extrait } : {}), ...(avecAmi && ami ? { ami: ami.cle, texteAmi } : {}), texte, texte2, ton, ia, qui, attitude: qui === "reaction" ? attitude : undefined, ...(voix && qui !== "ange-demon" ? { voix: voix.id, duree: voix.duree } : {}), ...(lieu && !video ? { lieu, avis } : {}) });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "La photo n’est pas partie. Réessaie.");
    remettre();
    onPubliee();
  };

  const choixQui: { q: Qui | "ami"; nom: string; ok: boolean; pourquoi?: string }[] = [
    { q: "moi", nom: P.quiMoi, ok: true },
    { q: "ange-demon", nom: P.quiAngeDemon, ok: Boolean(moi.angeDemon), pourquoi: P.angeDemonPasFait },
    { q: "reaction", nom: P.quiReaction, ok: attitudes.length > 0, pourquoi: P.pasDAttitude },
    { q: "ami", nom: P.quiAmi, ok: amisPossibles.length > 0, pourquoi: PHRASES_AMI.aucunProche },
  ];

  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={video ? X.titre : "Publier une photo"} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{video ? X.titre : qui === "ange-demon" ? "Ange et Démon sur ta photo" : "Publier une photo"}</h3>
      <input ref={choisirRef} type="file" accept="image/*" hidden onChange={(e) => (void recue(e.target.files?.[0]), (e.target.value = ""))} />
      <input ref={prendreRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (void recue(e.target.files?.[0]), (e.target.value = ""))} />
      {video && (cartes?.length ? (
        <ChoisirLaVideo
          cartes={cartes}
          choisie={extrait?.youtube ?? ""}
          onChoix={(c) => {
            if (c.id === extrait?.youtube) return;
            setExtrait(extraitDe(c));
            oublierLaPhrase();
          }}
        />
      ) : (
        <p className="pcm-aide">{pasDeVideo || X.charge}</p>
      ))}
      {video && !extrait ? (
        cartes?.length ? <p className="pcm-aide">Choisis la vidéo du jour que tu veux commenter : ton Mini-moi s’assoit sous le moment que tu choisis.</p> : null
      ) : !video && !photo ? (
        <div className="pcm-choix">
          <button type="button" className="pcm-gros" onClick={() => choisirRef.current?.click()}>{P.choisir}</button>
          <button type="button" className="pcm-gros" onClick={() => prendreRef.current?.click()}>{P.prendre}</button>
          <p className="pcm-aide">{qui === "ange-demon" ? "Ton Ange et ton Démon s’assoient sur le bord de ta photo et se la disputent." : "Ton Mini-moi s’assoit sur le bord de ta photo et la commente. Tes proches la voient dans leur fil."}</p>
        </div>
      ) : (
        <>
          <div className={`pcm-photo pcm-apercu${ami ? " avec-invite" : ""}`}>
            {video && extrait ? (
              <ExtraitVideo e={extrait} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="pcm-img" src={photo} alt="Ta photo" />
            )}
            <Auteur qui={qui} texte={texte.trim()} texte2={texte2.trim()} acteur={moi} attitude={rushAttitude} angeDemon={moi.angeDemon ?? null} serre={Boolean(ami)} />
            {ami && (
              <span className="pcm-invite">
                {texteAmi.trim() && <BulleInvite c={{ texte: texteAmi.trim(), prive: false, avec: "", prenom: ami.prenom, mise: { statut: ami.scene === "libre" ? "jeu" : "demande", par: "toi" } }} />}
                <FigurineAuBord f={{ assis: ami.assis ?? null, figurine: ami.figurine }} cote="droite" largeur="30%" />
              </span>
            )}
          </div>
          {video && extrait ? (
            <ChoisirLeMoment
              e={extrait}
              onDebut={(d) => {
                if (d === extrait.debut) return;
                setExtrait({ ...extrait, debut: d });
                // (des phrases de l'IA écrites sur un autre moment ne valent plus)
                if (ia) oublierLaPhrase();
              }}
            />
          ) : (
            <button type="button" className="pcm-lien pcm-autre-photo" onClick={() => choisirRef.current?.click()} disabled={occupe}>
              ↻ une autre photo
            </button>
          )}
          {!video && <OuEsTu lieu={lieu} avis={avis} onLieu={setLieu} onAvis={setAvis} occupe={occupe} />}
          <p className="pcm-etiquette">{P.quiParle}</p>
          <div className="pcm-tons pcm-qui" role="radiogroup" aria-label={P.quiParle}>
            {choixQui.map((c) => (
              <button
                key={c.q}
                type="button"
                role="radio"
                aria-checked={c.q === "ami" ? avecAmi : qui === c.q && !avecAmi}
                className={(c.q === "ami" ? avecAmi : qui === c.q && !avecAmi) ? "on" : ""}
                disabled={!c.ok || occupe}
                title={c.ok ? undefined : c.pourquoi}
                onClick={() => {
                  if (c.q !== "ami") return changerQui(c.q);
                  if (qui !== "moi") changerQui("moi");
                  setAvecAmi(true);
                  if (!amiCle && amisPossibles[0]) setAmiCle(amisPossibles[0].cle);
                }}
              >
                {c.nom}
                {!c.ok && <small>{c.q === "ami" ? "aucun proche" : "pas encore"}</small>}
              </button>
            ))}
          </div>
          {avecAmi && (
            <>
              <p className="pcm-etiquette">{PHRASES_AMI.choisir}</p>
              <div className="pcm-amis" role="radiogroup" aria-label={PHRASES_AMI.choisir}>
                {proches.map((a) => (
                  <button key={a.cle} type="button" role="radio" aria-checked={amiCle === a.cle} className={`pcm-rond${amiCle === a.cle ? " on" : ""}`} disabled={a.scene === "personne" || !a.scene} onClick={() => setAmiCle(a.cle)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span>{a.figurine ? <img src={a.figurine} alt="" /> : a.prenom.slice(0, 1)}</span>
                    <small>{a.scene === "personne" ? PHRASES_AMI.nePeutPas : a.prenom}</small>
                  </button>
                ))}
              </div>
              {ami && <p className="pcm-aide">{ami.scene === "libre" ? PHRASES_AMI.libre(ami.prenom) : PHRASES_AMI.accord(ami.prenom)}</p>}
            </>
          )}
          {qui === "reaction" && (
            <div className="pcm-tons pcm-attitudes" role="radiogroup" aria-label="Son attitude">
              {ATTITUDES.filter((a) => attitudes.some((x) => x.cle === a.cle)).map((a) => (
                <button key={a.cle} type="button" role="radio" aria-checked={attitude === a.cle} className={attitude === a.cle ? "on" : ""} onClick={() => setAttitude(a.cle)}>
                  {a.e} {a.nom}
                </button>
              ))}
            </div>
          )}
          <div className="pcm-modes" role="group" aria-label="Qui écrit">
            <button type="button" className={mode === "ia" ? "on" : ""} onClick={() => void lancer("ia")} disabled={occupe}>
              {video ? (qui === "ange-demon" ? X.iaAngeDemon : X.ia) : qui === "ange-demon" ? P.iaAngeDemon : P.ia}
            </button>
            <button type="button" className={mode === "ecrire" ? "on" : ""} onClick={() => void lancer("ecrire")} disabled={occupe}>
              {P.ecrire}
            </button>
          </div>
          {occupe && mode === "ia" && <p className="pcm-aide">{video ? (qui === "ange-demon" ? X.regardent : X.regarde) : qui === "ange-demon" ? "Ils regardent ta photo…" : "Ton Mini-moi regarde ta photo…"}</p>}
          {mode && !(occupe && mode === "ia") && (
            <>
              {qui === "ange-demon" ? (
                <>
                  <label className="pcm-etiquette">{P.ange}</label>
                  <textarea className="pcm-texte" value={texte} maxLength={PHRASE_MAX} rows={2} onChange={(e) => (setTexte(e.target.value), setIa(false))} />
                  <label className="pcm-etiquette">{P.demon}</label>
                  <textarea className="pcm-texte" value={texte2} maxLength={PHRASE_MAX} rows={2} onChange={(e) => (setTexte2(e.target.value), setIa(false))} />
                </>
              ) : (
                <>
                  <ChoixPhrase mode={mode} propositions={propositions} ton={ton} texte={texte} setTon={setTon} setTexte={setTexte} setIa={setIa} />
                  <MaVoix
                    onVoix={(v) => {
                      setVoix(v ? { id: v.id, duree: v.duree } : null);
                      if (v?.sousTitre) { setTexte(v.sousTitre); setIa(false); }
                    }}
                  />
                </>
              )}
              {ami && (
                <>
                  <label className="pcm-etiquette">{PHRASES_AMI.luiFaireDire(ami.prenom)}</label>
                  <textarea className="pcm-texte" value={texteAmi} maxLength={PHRASE_MAX} rows={2} onChange={(e) => setTexteAmi(e.target.value)} />
                </>
              )}
              <button type="button" className="pcm-publier" onClick={() => void publier()} disabled={occupe || !pret || (qui === "reaction" && !attitude)}>
                {occupe ? "…" : P.publier}
              </button>
            </>
          )}
        </>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </Feuille>
  );
}

/** (lot PC12, écran 17) Garder la place à côté de soi à l'ami qui aura la meilleure réplique : notification ou WhatsApp. */
function Garder({ p, proches, onFermer, onGardee }: { p: PhotoVue | null; proches: ProcheVu[]; onFermer: () => void; onGardee: () => void }) {
  const [cle, setCle] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [fait, setFait] = useState("");
  const [erreur, setErreur] = useState("");
  const [vue, setVue] = useState<PhotoVue | null>(p);
  if (p && p !== vue) {
    setVue(p);
    setCle(proches[0]?.cle ?? "");
    setFait("");
    setErreur("");
  }
  const ami = proches.find((x) => x.cle === cle);
  const garder = async (prevenir: boolean) => {
    if (!vue || !cle || occupe) return;
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ prenom?: string }>({ action: "garder-place", id: vue.id, cle, prevenir });
    setOccupe(false);
    if (r.error || !r.prenom) return setErreur(r.error || "La place n’a pas été gardée. Réessaie.");
    setFait(P.placeEnvoyee(r.prenom));
    onGardee();
  };
  const lien = vue && typeof window !== "undefined" ? `${window.location.origin}/collection?place=${vue.id}` : "";
  const whatsapp = vue ? `https://wa.me/?text=${encodeURIComponent(`${P.messageWhatsApp(ami?.prenom ?? "", vue.texte)} ${lien}`)}` : "";
  return (
    <Feuille ouverte={Boolean(p)} onFermer={() => !occupe && onFermer()} titre={P.garder} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{P.garderTitre}</h3>
      {!proches.length ? (
        <p className="pcm-aide">{P.pasDeProches}</p>
      ) : (
        <>
          <div className="pcm-ronds" role="radiogroup" aria-label="Le proche">
            {proches.map((a) => (
              <button key={a.cle} type="button" role="radio" aria-checked={cle === a.cle} className={`pcm-rond${cle === a.cle ? " on" : ""}`} onClick={() => (setCle(a.cle), setFait(""))}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span>{a.figurine ? <img src={a.figurine} alt="" /> : a.prenom.slice(0, 1)}</span>
                <small>{a.prenom}</small>
              </button>
            ))}
          </div>
          <p className="pcm-aide">{fait || P.garderAide}</p>
          <div className="pcm-modes">
            <button type="button" className="on" onClick={() => void garder(true)} disabled={occupe || !cle}>
              {occupe ? "…" : P.garderEnvoyer}
            </button>
            <a className="pcm-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-disabled={!cle} onClick={() => void garder(false)}>
              {P.garderWhatsApp}
            </a>
          </div>
        </>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </Feuille>
  );
}

/** « ＋ Créer » (maquette, écran 11) : ce qu'on peut lancer d'ici. */
function Creer({ ouverte, onFermer, onChoix, onSans, onVideo, onVerdict, angeDemon }: { ouverte: boolean; onFermer: () => void; onChoix: (q: Qui) => void; onSans: (g: GenreSans) => void; onVideo: () => void; onVerdict: () => void; /** son Ange et son Démon : faits, en fabrication, ou rien pour lui */ angeDemon: EtatAngeDemon }) {
  // (🚶 la feuille a pris une page d'historique : la fermer d'abord la « retire » par history.back(), qui annulait le
  // départ vers le studio — rien ne se passait. On remplace donc cette page par le studio, sans fermer la feuille.)
  const router = useRouter();
  const aller = (adresse: string) => (e: SourisEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    router.replace(adresse);
  };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre="Créer" className="pcm-feuille">
      <h3 className="tf-feuille-titre">Faire parler mes Mini-moi</h3>
      <div className="pcm-creer-grille">
        {/* (🐞 l'audit du 18 décembre 2026, B16 : « Ange et Démon » et « Le Double Verdict » ont besoin de son Ange et de son
            Démon ; ils menaient à une impasse. Le propriétaire a choisi (carte du 18 décembre) : fabriqués pour chaque nouvel
            inscrit ; grisés « se préparent » pendant la fabrication ; absents pour qui n'en aura pas) */}
        {/* (🐞 audit du 18 déc. 2026, B11 : ce qui n'est pas prêt ne se montre plus, au lieu de « · bientôt ») */}
        {CHOIX_CREER.filter((c) => c.pret && (angeDemon !== "non" || (c.cle !== "ange-demon" && c.cle !== "verdict"))).map((c) => {
          const attend = angeDemon === "fabrication" && (c.cle === "ange-demon" || c.cle === "verdict");
          const corps = (
            <>
              <span className="pcm-creer-e" aria-hidden>{c.e}</span>
              <b>{c.nom}</b>
              <small>{attend ? P.angeDemonSePreparent : c.pret ? c.aide : `${c.aide} · ${P.bientot}`}</small>
            </>
          );
          if (!c.pret || attend)
            return (
              <div key={c.cle} className="pcm-creer-choix bientot" aria-disabled="true">
                {corps}
              </div>
            );
          if (c.cle === "balade")
            return (
              <Link key={c.cle} href={`${ADRESSE_CREER}?balade=1`} prefetch className="pcm-creer-choix" onClick={aller(`${ADRESSE_CREER}?balade=1`)} data-creer-balade>
                {corps}
              </Link>
            );
          if (c.cle === "video")
            return (
              <Link key={c.cle} href={ADRESSE_CREER} prefetch className="pcm-creer-choix" onClick={aller(ADRESSE_CREER)}>
                {corps}
              </Link>
            );
          return (
            <button
              key={c.cle}
              type="button"
              className="pcm-creer-choix"
              onClick={() => {
                const g = genreSansValide(c.cle);
                // (🎬 lot PC5 : la vidéo du jour se commente ici, au format photo)
                if (c.cle === "video-du-jour") onVideo();
                // (😇😈 lot DV1 : le Double Verdict a sa feuille)
                else if (c.cle === "verdict") onVerdict();
                else if (g) onSans(g);
                else onChoix(c.cle === "ange-demon" ? "ange-demon" : "moi");
              }}
            >
              {corps}
            </button>
          );
        })}
      </div>
    </Feuille>
  );
}

/** 🗂 (lot PC8, écran 8) « Mes scènes » : chaque scène où ma figurine a parlé (deux semaines), la dernière phrase, « À toi
 * de répondre » ; un toucher la rouvre en entier, à sa place (on répond, et ça repart chez l'autre). */
function MesScenes({ version, carte }: { version: number; carte: (p: PhotoVue) => React.ReactNode }) {
  const [scenes, setScenes] = useState<SceneVue[] | null>(null);
  const [filtre, setFiltre] = useState<FiltreScenes>("toutes");
  const [ouverte, setOuverte] = useState("");
  const [rencontres, changer] = useRencontresContinuees(true);
  useEffect(() => {
    let fini = false;
    fetch("/api/direct/photo-commentee?scenes=1", { cache: "no-store" })
      .then((r) => r.json().catch(() => ({})))
      .then((j: { scenes?: SceneVue[] }) => !fini && setScenes(j.scenes ?? []))
      .catch(() => !fini && setScenes([]));
    return () => {
      fini = true;
    };
  }, [version]);
  if (!scenes) return <div className="pcm-attente" aria-label="Chargement" />;
  const S = PHRASES_SCENES;
  const liste = scenes.filter((x) => filtre === "toutes" || (filtre === "a-moi" && x.aMoi) || (filtre === "miennes" && x.p.moi));
  const titre = (p: PhotoVue) => (p.miseDemandee || p.commentaires.some((c) => c.moi && c.mise) ? `${p.prenom} te met en scène` : p.moi ? (p.sans ? "Ta publication sans photo" : p.extrait ? "Ta vidéo du jour" : "Ta photo") : `La publication de ${p.prenom}`);
  const vignette = (p: PhotoVue) =>
    p.sans ? <FondSansPhoto sans={p.sans} petit /> : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={p.extrait ? `https://i.ytimg.com/vi/${p.extrait.youtube}/hqdefault.jpg` : p.photo} alt="" loading="lazy" />
    );
  return (
    <div className="pcs">
      <div className="pcm-tons" role="radiogroup" aria-label="Filtrer">
        {FILTRES_SCENES.map((f) => (
          <button key={f.cle} type="button" role="radio" aria-checked={filtre === f.cle} className={filtre === f.cle ? "on" : ""} onClick={() => setFiltre(f.cle)}>
            {f.nom}
          </button>
        ))}
      </div>
      {filtre !== "miennes" &&
        rencontres.map((r) =>
          ouverte === `r-${r.jour}-${r.id}` ? (
            <div key={`${r.jour}-${r.id}`} className="pcs-ouverte">
              <RencontreAssise r={r} continuee onChange={changer} />
              <button type="button" className="pcm-lien" onClick={() => setOuverte("")}>{S.fermer}</button>
            </div>
          ) : filtre === "a-moi" && r.reponses.at(-1)?.de !== "lui" ? null : (
            <button key={`${r.jour}-${r.id}`} type="button" className="pcs-ligne" onClick={() => setOuverte(`r-${r.jour}-${r.id}`)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="pcs-vignette"><img src={r.lui.image} alt="" /></span>
              <span className="pcs-texte">
                <b>🤝 {r.lui.prenom}</b>
                <small>{r.reponses.length ? `${r.reponses.at(-1)!.de === "moi" ? "Toi" : r.lui.prenom} : « ${r.reponses.at(-1)!.phrase} »` : r.video.titre}</small>
                <i className={r.reponses.at(-1)?.de === "lui" ? "a-moi" : ""}>{r.reponses.at(-1)?.de === "lui" ? S.aMoi : S.rencontre}</i>
              </span>
            </button>
          ),
        )}
      {liste.map((x) =>
        ouverte === x.p.id ? (
          <div key={x.p.id} className="pcs-ouverte">
            {carte(x.p)}
            <button type="button" className="pcm-lien" onClick={() => setOuverte("")}>{S.fermer}</button>
          </div>
        ) : (
          <button key={x.p.id} type="button" className="pcs-ligne" onClick={() => setOuverte(x.p.id)}>
            <span className="pcs-vignette">{vignette(x.p)}</span>
            <span className="pcs-texte">
              <b>{titre(x.p)}</b>
              <small>{x.dernier}</small>
              <i className={x.aMoi ? "a-moi" : ""}>{x.aMoi ? S.aMoi : S.lu}</i>
            </span>
          </button>
        ),
      )}
      {!liste.length && !(filtre !== "miennes" && rencontres.length) && <p className="pcm-aide pcm-vide">{scenes.length ? S.aucuneFiltre : S.aucune}</p>}
      <p className="pcm-aide pcs-pied">{S.pied}</p>
    </div>
  );
}

export function FilPhotos() {
  const visible = useContext(OngletVisible);
  const [fil, setFil] = useState<Fil | null>(null);
  const [panne, setPanne] = useState(false);
  const [creer, setCreer] = useState(false);
  const [publier, setPublier] = useState<Qui | null>(null);
  // 🎬 (18 décembre 2026) la démo courte de Pablito « L'ange et le démon », la première fois qu'on choisit 😇😈
  const [demoAnge, setDemoAnge] = useState(false);
  // (🗂 lot PC8 : « Le fil » ou « Mes scènes » ; `version` relit Mes scènes après un commentaire ou une réponse)
  const [onglet, setOnglet] = useState<"fil" | "scenes" | "lieux">("fil");
  const [version, setVersion] = useState(0);
  // (🎬 lot PC5 : « Commenter une vidéo du jour »)
  const [video, setVideo] = useState(false);
  // (😇😈 lot DV1 : le Double Verdict)
  const [verdict, setVerdict] = useState(false);
  // (💭 lot PC4 : sans photo, le genre choisi dans « ＋ Créer »)
  const [sans, setSans] = useState<GenreSans | null>(null);
  const [qui, setQui] = useState<string>("");
  const [juste, setJuste] = useState<"" | "publie" | "commente" | "repondu">("");
  const [aCote, setACote] = useState<PhotoVue | null>(null);
  const [cible, setCible] = useState<{ p: PhotoVue; c: CommentaireVue } | null>(null);
  // (📰 lot F2 : « Réagir » et « Ange/Démon » ouvrent la feuille avec ce Mini-moi déjà choisi)
  const [depart, setDepart] = useState<Parle>(null);
  const [aLire, setALire] = useState<PhotoVue | null>(null);
  // (📰 lot F3) mes lectures (`pcm-lu`) ; `luAvant` : celle d'avant l'ouverture, pour placer « Nouveau »
  const [lus, setLus] = useState<Lus | null>(null);
  const [luAvant, setLuAvant] = useState<string | undefined>(undefined);
  const lireDiscussion = (x: PhotoVue) => {
    setLuAvant(lus ? luPour(lus, x.id) : undefined);
    setALire(x);
    const l = { ...(lus ?? {}), [x.id]: dernierMot(x) };
    setLus(l);
    ecrireLus(l);
  };
  const [aGarder, setAGarder] = useState<PhotoVue | null>(null);
  const [aPartager, setAPartager] = useState<PhotoVue | null>(null);
  const [inviter, setInviter] = useState(false);
  // (🪑 lot PC12 : arrivé par la notification ou le lien WhatsApp d'une place gardée, `?place=<id>`)
  const [placeAttendue, setPlaceAttendue] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("place") ?? "";
    if (!/^[a-z0-9]{12}$/.test(id)) return;
    const t = window.setTimeout(() => setPlaceAttendue(id), 0);
    return () => window.clearTimeout(t);
  }, []);
  // (🏠 lot PC11 : depuis Ma maison, `?creer=photo` ou `?creer=ange-demon` ouvre directement « Publier »)
  useEffect(() => {
    const u = new URL(window.location.href);
    const c = u.searchParams.get("creer");
    if (c !== "photo" && c !== "ange-demon" && c !== "video-du-jour") return;
    u.searchParams.delete("creer");
    window.history.replaceState(window.history.state, "", u.toString());
    const t = window.setTimeout(() => {
      setVideo(c === "video-du-jour");
      setPublier(c === "ange-demon" ? "ange-demon" : "moi");
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  // (📸 l'audit du 18 décembre 2026, B12 : arrivé par Activité ou la notification d'un commentaire, `?photo=<id>` : on y va)
  const [photoAttendue, setPhotoAttendue] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("photo") ?? "";
    if (!/^[a-z0-9]{12}$/.test(id)) return;
    const t = window.setTimeout(() => setPhotoAttendue(id), 0);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!photoAttendue || !fil) return;
    const t = window.setTimeout(() => {
      setPhotoAttendue("");
      const u = new URL(window.location.href);
      u.searchParams.delete("photo");
      window.history.replaceState(window.history.state, "", u.toString());
      document.querySelector(`[data-photo="${photoAttendue}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return () => window.clearTimeout(t);
  }, [photoAttendue, fil]);
  const [placeAbsente, setPlaceAbsente] = useState(false);
  useEffect(() => {
    if (!placeAttendue || !fil) return;
    const x = fil.photos.find((ph) => ph.id === placeAttendue);
    const t = window.setTimeout(() => {
      setPlaceAttendue("");
      const u = new URL(window.location.href);
      u.searchParams.delete("place");
      window.history.replaceState(window.history.state, "", u.toString());
      if (x?.peutCommenter) {
        document.querySelector(`[data-photo="${x.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        setACote(x);
      } else setPlaceAbsente(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [placeAttendue, fil]);
  const lu = useRef(0);
  const lire = useCallback(async () => {
    lu.current = Date.now();
    try {
      const r = await fetch("/api/direct/photo-commentee", { cache: "no-store" });
      const j = (await r.json()) as Partial<Fil> & { ok?: boolean };
      if (!r.ok || !j.ok) throw new Error();
      setFil({ photos: j.photos ?? [], moi: j.moi ?? { assis: null, debout: null, figurine: "" }, proches: j.proches ?? [] });
      // (📰 F3 : la première fois sur ce téléphone, tout est déjà lu)
      setLus((l) => {
        if (l) return l;
        const x = lireLus();
        if (x?.[DEPUIS]) return x;
        const neuf: Lus = { [DEPUIS]: new Date().toISOString() };
        for (const ph of j.photos ?? []) neuf[ph.id] = dernierMot(ph);
        ecrireLus(neuf);
        return neuf;
      });
      setVersion((v) => v + 1);
      setPanne(false);
    } catch {
      setPanne(true);
    }
  }, []);
  useEffect(() => {
    if (!visible || Date.now() - lu.current <= RELIRE_MS) return;
    const t = window.setTimeout(() => void lire(), 0);
    return () => window.clearTimeout(t);
  }, [visible, lire]);
  const angeDemonEnCours = useAngeDemonEnFabrique(Boolean(visible && fil && fil.moi.figurine && !fil.moi.angeDemon), lire);

  if (!fil)
    return (
      <div className="pcm">
        {panne ? (
          <p className="pcm-aide">
            Les photos ne sont pas arrivées. <button type="button" className="pcm-lien" onClick={() => void lire()}>Réessayer</button>
          </p>
        ) : (
          <div className="pcm-attente" aria-label="Chargement" />
        )}
      </div>
    );

  // (les ronds : une figurine par auteur, dans l'ordre du fil)
  const auteurs: { cle: string; prenom: string; figurine: string }[] = [];
  for (const p of fil.photos) {
    const cle = p.moi ? "moi" : p.prenom;
    if (!auteurs.some((a) => a.cle === cle)) auteurs.push({ cle, prenom: p.moi ? "Toi" : p.prenom, figurine: p.figurine });
  }
  const montrees = qui ? fil.photos.filter((p) => (p.moi ? "moi" : p.prenom) === qui) : fil.photos;
  const nouveauxTotal = lus ? montrees.reduce((n, ph) => n + nouveauxDe(ph, luPour(lus, ph.id)), 0) : 0;
  const carte = (p: PhotoVue) => <Carte key={p.id} p={p} nouveaux={lus ? nouveauxDe(p, luPour(lus, p.id)) : 0} reagir={Boolean(fil?.moi.attitudes?.some((a) => a.cle === "rit"))} angeDemon={Boolean(fil?.moi.angeDemon)} onAsseoir={(x, d) => (setJuste(""), setDepart(d ?? null), setACote(x))} onRepondre={(x, c, d) => (setJuste(""), setDepart(d ?? null), setCible({ p: x, c }))} onToutLire={lireDiscussion} onGarder={setAGarder} onPartager={setAPartager} onInviter={() => setInviter(true)} onMaj={() => void lire()} />;

  return (
    <div className="pcm">
      <div className="pcs-onglets" role="tablist">
        <button type="button" role="tab" aria-selected={onglet === "fil"} className={onglet === "fil" ? "on" : ""} onClick={() => setOnglet("fil")}>
          {PHRASES_SCENES.fil}
        </button>
        <button type="button" role="tab" aria-selected={onglet === "scenes"} className={onglet === "scenes" ? "on" : ""} onClick={() => setOnglet("scenes")}>
          {PHRASES_SCENES.onglet}
        </button>
        {/* 📍 (lots BP2 et BP4) les lieux où mes proches et moi avons posé une photo */}
        <button type="button" role="tab" aria-selected={onglet === "lieux"} className={onglet === "lieux" ? "on" : ""} onClick={() => setOnglet("lieux")} data-onglet-bons-plans>
          {PHRASES_ONGLET_BONS_PLANS.onglet}
        </button>
      </div>
      <nav className="pcm-ronds" aria-label="Les Mini-moi">
        <button type="button" className="pcm-rond pcm-creer" onClick={() => (setJuste(""), setCreer(true))}>
          <span>＋</span>
          <small>Créer</small>
        </button>
        {auteurs.length > 1 && (
          <button type="button" className={`pcm-rond${qui ? "" : " on"}`} onClick={() => setQui("")}>
            <span>✦</span>
            <small>Toutes</small>
          </button>
        )}
        {auteurs.map((a) => (
          <button key={a.cle} type="button" className={`pcm-rond${qui === a.cle ? " on" : ""}`} onClick={() => setQui(qui === a.cle ? "" : a.cle)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span>{a.figurine ? <img src={a.figurine} alt="" /> : a.prenom.slice(0, 1)}</span>
            <small>{a.prenom}</small>
          </button>
        ))}
      </nav>
      {placeAbsente && <p className="pcm-aide">{P.placePerdue}</p>}
      {juste && <p className="pcm-juste">{juste === "publie" ? (fil.proches?.length ? P.publie : P.publieSeul) : juste === "repondu" ? P.repondu : P.commente}</p>}
      {onglet === "lieux" ? (
        <BonsPlans version={version} onCreer={() => (setJuste(""), setPublier("moi"))} />
      ) : onglet === "scenes" ? (
        <MesScenes version={version} carte={carte} />
      ) : (
        <>
          {/* 🤝 (lot PC8, écran 9) la rencontre du jour, assise sur le fond de votre passion commune */}
          {!qui && <RencontresAssises visible={visible} />}
          {/* 💬 (lot F5) juste après ma réponse publique : la question du partage, une seule fois */}
          <QuestionReglagePartage actif={juste === "commente"} />
          {/* 📰 (lot F3) le bandeau rose : des messages arrivés depuis ma dernière lecture ; un toucher mène au premier */}
          {nouveauxTotal > 0 && (
            <button
              type="button"
              className="pcm-bandeau-nouveaux"
              onClick={() => {
                const x = montrees.find((ph) => lus && nouveauxDe(ph, luPour(lus, ph.id)) > 0);
                if (x) document.querySelector(`[data-photo="${x.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              data-bandeau-nouveaux={nouveauxTotal}
            >
              {P.bandeauNouveaux(nouveauxTotal)}
            </button>
          )}
          {montrees.length ? montrees.map(carte) : <p className="pcm-aide pcm-vide">{P.rien}</p>}
        </>
      )}
      <Repondre
        cible={cible}
        moi={fil.moi}
        depart={depart}
        onFermer={() => setCible(null)}
        onRepondu={() => {
          setCible(null);
          setJuste("repondu");
          void lire();
        }}
      />
      <ToutLire
        p={aLire ? (fil.photos.find((x) => x.id === aLire.id) ?? aLire) : null}
        lu={luAvant}
        onFermer={() => setALire(null)}
        onRepondre={(x, c) => (setALire(null), setJuste(""), setDepart(null), setCible({ p: x, c }))}
        onAsseoir={(x) => (setALire(null), setJuste(""), setDepart(null), setACote(x))}
        onMaj={() => void lire()}
      />
      <Garder p={aGarder} proches={fil.proches} onFermer={() => setAGarder(null)} onGardee={() => void lire()} />
      <PartagerPost p={aPartager} onFermer={() => setAPartager(null)} />
      {inviter && typeof document !== "undefined" && createPortal(<FeuilleAmis figurine={fil.moi.figurine || null} onFermer={() => setInviter(false)} />, document.body)}
      <Asseoir
        p={aCote}
        moi={fil.moi}
        depart={depart}
        onFermer={() => setACote(null)}
        onAssis={() => {
          setACote(null);
          setJuste("commente");
          void lire();
        }}
      />
      <Creer ouverte={creer} angeDemon={fil.moi.angeDemon ? "pret" : angeDemonEnCours ? "fabrication" : "non"} onFermer={() => setCreer(false)} onChoix={(q) => {
          setCreer(false);
          if (q === "ange-demon" && !demoPablitoVue("ange")) setDemoAnge(true);
          else setPublier(q);
        }} onSans={(g) => (setCreer(false), setSans(g))} onVideo={() => (setCreer(false), setVideo(true), setPublier("moi"))} onVerdict={() => (setCreer(false), setVerdict(true))} />
      {demoAnge &&
        createPortal(
          <DemoPablito
            demo="ange"
            onFini={() => {
              retenirDemoPablito("ange");
              setDemoAnge(false);
              setPublier("ange-demon");
            }}
            onCreer={() => {
              retenirDemoPablito("ange");
              setDemoAnge(false);
              setPublier("ange-demon");
            }}
          />,
          document.body,
        )}
      <DoubleVerdict
        ouverte={verdict}
        moi={fil.moi}
        proches={fil.proches}
        onFermer={() => setVerdict(false)}
        onPubliee={() => {
          setVerdict(false);
          setJuste("publie");
          setQui("");
          void lire();
        }}
      />
      <PublierSansPhoto
        genreDepart={sans}
        moi={fil.moi}
        onFermer={() => setSans(null)}
        onPubliee={() => {
          setSans(null);
          setJuste("publie");
          setQui("");
          void lire();
        }}
      />
      <Publier
        ouverte={publier !== null}
        quiDepart={publier ?? "moi"}
        video={video}
        proches={fil.proches}
        moi={fil.moi}
        onFermer={() => (setPublier(null), setVideo(false))}
        onPubliee={() => {
          setPublier(null);
          setVideo(false);
          setJuste("publie");
          setQui("");
          void lire();
        }}
      />
    </div>
  );
}

export const STYLES_PHOTO_COMMENTEE = `
.pcs-onglets{display:flex;gap:20px;border-bottom:1px solid rgba(255,196,140,.14)}
.pcs-onglets button{padding:8px 0 10px;border:0;border-bottom:3px solid transparent;background:none;color:#cdb8a4;font:inherit;font-size:16px;font-weight:800;cursor:pointer}
.pcs-onglets button.on{color:#fff4e6;border-bottom-color:#ff2e9a}
.pcs{display:flex;flex-direction:column;gap:10px}
.pcs-ligne{display:flex;gap:12px;align-items:center;padding:8px;border-radius:18px;background:#1c1411;border:1px solid rgba(255,196,140,.14);color:#fff4e6;text-align:left;font:inherit;cursor:pointer}
.pcs-vignette{flex:none;position:relative;width:70px;height:88px;border-radius:12px;overflow:hidden;background:#261b16}
.pcs-vignette img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top}
.pcs-vignette > *{width:100%;height:100%}
.pcs-texte{flex:1;display:flex;flex-direction:column;gap:3px;line-height:1.3;min-width:0}
.pcs-texte b{font-size:14px}
.pcs-texte small{font-size:13px;color:#cdb8a4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pcs-texte i{align-self:flex-start;margin-top:2px;padding:2px 9px;border-radius:999px;background:#261b16;color:#cdb8a4;font-style:normal;font-size:11.5px;font-weight:800}
.pcs-texte i.a-moi{background:#f5a23a;color:#120c09}
.pcs-ouverte{display:flex;flex-direction:column;gap:6px}
.pcs-pied{text-align:center;font-size:12.5px}
.pcm{display:flex;flex-direction:column;gap:18px;padding:8px 12px 96px;max-width:560px;margin:0 auto}
.pcm-attente{height:320px;border-radius:18px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:pcm-luit 1.4s linear infinite}
@keyframes pcm-luit{to{background-position:-200% 0}}
.pcm-aide{color:rgba(255,255,255,.72);font-size:14px;line-height:1.4;margin:0}
.pcm-vide{text-align:center;padding:24px 8px}
.pcm-lien{background:none;border:0;color:#ff8fc7;font:inherit;text-decoration:underline;padding:0;cursor:pointer}
.pcm-ronds{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 2px;scrollbar-width:none}
.pcm-ronds::-webkit-scrollbar{display:none}
.pcm-rond{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;color:#fff;cursor:pointer;padding:0;width:64px}
.pcm-rond span{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.18);font-size:22px}
.pcm-rond span img{width:100%;height:100%;object-fit:cover;object-position:top}
.pcm-rond small{font-size:11.5px;opacity:.85;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pcm-rond.on span{border-color:#ff5fa8;box-shadow:0 0 0 2px rgba(255,95,168,.35)}
.pcm-creer span{background:linear-gradient(135deg,#ff5fa8,#ff8a5c);border-color:transparent;font-size:30px;font-weight:300}
.pcm-juste{margin:0;padding:10px 14px;border-radius:12px;background:rgba(80,220,140,.14);color:#9ff0c2;font-weight:600;font-size:14px}
.pcm-carte{display:flex;flex-direction:column;gap:8px}
.pcm-photo{position:relative;border-radius:18px;margin-bottom:calc(34% * 16 / 9 * .2);background:#111}
.pcm-img{display:block;width:100%;aspect-ratio:4 / 5;object-fit:cover;border-radius:18px}
.pcm-assis{position:absolute;left:3%;pointer-events:none;z-index:2}
.pcm-debout{position:absolute;left:4%;bottom:-6px;height:42%;pointer-events:none;z-index:2;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))}
.pcm-bulle{position:absolute;left:34%;right:4%;bottom:16%;margin:0;padding:10px 13px;background:#fff;color:#151515;border-radius:16px;font-size:15px;line-height:1.3;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,.3);z-index:3;overflow-wrap:anywhere}
.pcm-bulle::after{content:"";position:absolute;left:-9px;bottom:14px;border:9px solid transparent;border-right-color:#fff;border-left:0}
.pcm-photo.avec-invite .pcm-bulle-auteur{left:4%;right:38%;bottom:38%}
.pcm-photo.avec-invite .pcm-bulle-auteur::after{left:22px;bottom:-9px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}
.pcm-bulle-invite{left:38%;right:4%;bottom:60%}
.pcm-bulle-invite::after{left:auto;right:26px;bottom:-9px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}
.pcm-bulle-invite.prive{background:#e9e0ff}
.pcm-bulle-invite.prive::after{border-top-color:#e9e0ff}
.pcm-pastille-prive{display:block;font-size:11px;font-weight:700;color:#5b3fb0;margin-bottom:3px}
.pcm-asseoir{align-self:flex-start;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.pcm-qui-voit button{display:flex;flex-direction:column;gap:2px;align-items:center}
.pcm-qui-voit small{font-size:11px;opacity:.7;font-weight:400}
.pcm-qui-voit button.on.prive{background:rgba(160,130,255,.25);border-color:#a98bff}
.pcm-bulle-auteur.prive{background:#e9e0ff}
.pcm-photo.avec-invite .pcm-bulle-auteur.prive::after{border-top-color:#e9e0ff}
.pcm-repond{display:block;font-size:11px;font-weight:700;color:#8a3a66;margin-bottom:3px}
.pcm-actions{display:flex;flex-wrap:wrap;gap:8px}
.pcm-actions .pcm-asseoir small{opacity:.6;font-weight:400;margin-left:4px}
.pcm-asseoir.pcm-discret{background:none;border-color:rgba(255,255,255,.12)}
.pcm-tout{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.pcm-ligne{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.07);font-size:14px;line-height:1.35}
.pcm-ligne b{font-size:12.5px;opacity:.8}
.pcm-ligne.reponse{margin-left:22px;background:rgba(255,95,168,.1)}
.pcm-ligne.prive{background:rgba(160,130,255,.16)}
.pcm-ligne .pcm-pastille-prive{color:#c9b8ff}
.pcm-etiquette{margin:2px 0 -2px;font-size:12.5px;font-weight:700;opacity:.75}
.pcm-qui button{display:flex;flex-direction:column;align-items:center;gap:1px}
.pcm-qui button small,.pcm-tons button small{font-size:10.5px;opacity:.65;font-weight:400}
.pcm-tons button:disabled{opacity:.45;cursor:default}
.pcm-bulle-ange{left:4%;right:40%;bottom:62%}
.pcm-bulle-ange::after{left:22px;bottom:-9px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}
.pcm-bulle-demon{left:40%;right:4%;bottom:38%;background:#ffe1dc}
.pcm-bulle-demon::after{left:auto;right:26px;bottom:-9px;border:9px solid transparent;border-top-color:#ffe1dc;border-bottom:0}
.pcm-bulle-ange.serre{left:3%;right:46%;bottom:66%}
.pcm-bulle-demon.serre{left:14%;right:40%;bottom:40%}
.pcm-bulle-demon.serre::after{right:auto;left:40%}
.pcm-photo .pcm-bulle-duo{left:4%;right:40%;bottom:44%}
.pcm-creer-grille{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pcm-creer-choix{display:flex;flex-direction:column;gap:3px;align-items:flex-start;text-align:left;padding:12px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:#fff;font:inherit;text-decoration:none;cursor:pointer}
.pcm-creer-choix b{font-size:14px;line-height:1.2}
.pcm-creer-choix small{font-size:11.5px;opacity:.7;line-height:1.3}
.pcm-creer-e{font-size:24px}
.pcm-creer-choix.bientot{opacity:.45;cursor:default}
.pcm-carte.pour-moi .pcm-photo{box-shadow:0 0 0 2px #ff5fa8}
.pcm-te-garde{margin:0;padding:8px 12px;border-radius:12px;background:rgba(255,95,168,.16);font-weight:700;font-size:14px}
.pcm-photo.poussable{touch-action:pan-y;user-select:none;-webkit-user-select:none}
.pcm-invite{position:absolute;inset:0;pointer-events:none;transform-origin:85% 100%;transition:transform .2s ease-out}
.pcm-invite.entre{animation:pcm-entre .55s cubic-bezier(.2,.9,.3,1.2) both}
.pcm-invite.sort{animation:pcm-sort .7s cubic-bezier(.4,0,.6,1) both}
@keyframes pcm-entre{from{transform:translateX(40%);opacity:0}to{transform:none;opacity:1}}
@keyframes pcm-sort{0%{transform:none}35%{transform:translate(8%,-6%) rotate(8deg)}100%{transform:translate(60%,10%) rotate(24deg);opacity:0}}
.pcm-pouf{position:absolute;right:8%;top:28%;z-index:4;padding:6px 12px;border-radius:16px;background:#ff2e9a;color:#fff;font-weight:900;font-size:18px;pointer-events:none;animation:pcm-pouf .8s ease-out both}
@keyframes pcm-pouf{0%{transform:scale(.4);opacity:0}30%{transform:scale(1.1);opacity:1}100%{transform:scale(1.3);opacity:0}}
@keyframes pcm-attend{0%,100%{transform:translateX(0)}50%{transform:translateX(-4px)}}
@media (prefers-reduced-motion:reduce){.pcm-invite.entre,.pcm-invite.sort,.pcm-pouf{animation:none}.pcm-invite.sort{opacity:0}}
.pcm-place{position:absolute;right:4%;bottom:-6%;width:28%;aspect-ratio:3 / 4;border:3px dashed #ff5fa8;border-radius:40% 40% 14px 14px;background:rgba(18,12,9,.35);display:flex;align-items:flex-start;justify-content:center;z-index:2}
.pcm-place small{margin-top:-26px;padding:3px 9px;border-radius:999px;background:#261b16;border:1px solid #ff5fa8;font-size:11.5px;font-weight:800;white-space:nowrap}
.pcm-asseoir.fort{background:linear-gradient(135deg,#ff5fa8,#ff8a5c);border-color:transparent}
.pcm-whatsapp{flex:1;display:flex;align-items:center;justify-content:center;padding:10px 8px;border-radius:12px;border:1px solid rgba(37,211,102,.6);background:rgba(37,211,102,.14);color:#fff;font-size:14px;font-weight:700;text-decoration:none}
.pcm-whatsapp[aria-disabled="true"]{opacity:.45;pointer-events:none}
.pcm-ecouter{display:inline-flex;align-items:center;gap:5px;margin:0 0 4px;padding:3px 9px;border-radius:999px;border:0;background:rgba(0,0,0,.08);color:inherit;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}
.pcm-bulle .pcm-ecouter{display:flex;width:max-content}
.pcm-onde{display:inline-flex;gap:2px;align-items:center;height:12px}
.pcm-onde i{display:block;width:3px;height:5px;border-radius:2px;background:currentColor;opacity:.6}
.pcm-ecouter.joue .pcm-onde i{animation:pcm-onde .5s ease-in-out infinite}
.pcm-ecouter.joue .pcm-onde i:nth-child(2){animation-delay:.1s}
.pcm-ecouter.joue .pcm-onde i:nth-child(3){animation-delay:.2s}
.pcm-ecouter.joue .pcm-onde i:nth-child(4){animation-delay:.3s}
@keyframes pcm-onde{0%,100%{height:4px}50%{height:12px}}
.pcm-voix{display:flex;flex-direction:column;gap:6px;margin-bottom:10px}
.pcm-voix-bouton{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;gap:2px;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.pcm-voix-bouton small{font-size:11px;font-weight:400;opacity:.7}
.pcm-voix-bouton.enregistre{border-color:#ff5fa8;background:rgba(255,95,168,.16)}
.pcm-jauge{position:absolute;left:0;bottom:0;height:3px;background:#ff5fa8}
.pcm-voix-prete{display:flex;align-items:center;gap:12px;color:#fff}
.pcm-voix-prete .pcm-ecouter{background:rgba(255,255,255,.12);margin:0}
@media (prefers-reduced-motion:reduce){.pcm-ecouter.joue .pcm-onde i{animation:none}}
.pcm-ton-pastille{font-size:12px;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.1)}
.pcm-choix{display:flex;flex-direction:column;gap:10px}
.pcm-gros{padding:16px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
.pcm-apercu{margin-bottom:calc(34% * 16 / 9 * .28 + 6px)}
.pcm-autre-photo{display:block;margin:0 0 10px auto;font-size:13px}
.pcm-modes{display:flex;gap:8px;margin-bottom:10px}
.pcm-modes button,.pcm-tons button{flex:1;padding:10px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:14px;cursor:pointer}
.pcm-modes button.on,.pcm-tons button.on{background:rgba(255,95,168,.22);border-color:#ff5fa8}
.pcm-tons{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.pcm-tons button{flex:1 1 30%;font-size:13px;padding:8px 6px}
.pcm-texte{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.25);color:#fff;font:inherit;font-size:15px;padding:10px 12px;resize:none;margin-bottom:10px}
.pcm-publier{width:100%;padding:14px;border-radius:14px;border:0;background:linear-gradient(135deg,#ff5fa8,#ff8a5c);color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
.pcm-publier:disabled,.pcm-modes button:disabled{opacity:.5;cursor:default}
.pcm-erreur{color:#ff9a9a;font-size:14px;margin:10px 0 0}
.pcm-tete{display:flex;align-items:center;gap:10px;color:#fff;padding:0 2px}
.pcm-tete img,.pcm-tete-vide{width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:50% 0;background:#2a1d18;flex:none}
.pcm-tete-nom{flex:1;min-width:0;font-size:15px}
.pcm-tete-nom small{opacity:.6;font-size:12.5px;font-weight:500}
.pcm-a-toi{flex:none;padding:4px 10px;border-radius:999px;background:#f2c46b;color:#1a0f0a;font-size:12px;font-weight:800}
.pcm-nouveaux{flex:none;min-height:28px;padding:0 10px;border:0;border-radius:999px;background:#ff2e9a;color:#fff;font:inherit;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 0 12px rgba(255,46,154,.5)}
.pcm-nouveaux:focus-visible,.pcm-bandeau-nouveaux:focus-visible,.pcm-puces button:focus-visible,.pcm-msg-repondre:focus-visible{outline:3px solid #fff;outline-offset:2px}
.pcm-bandeau-nouveaux{position:sticky;top:8px;z-index:5;display:block;width:100%;min-height:44px;margin:0 0 12px;border:0;border-radius:14px;background:linear-gradient(90deg,#ff2e9a,#ff6fb5);color:#fff;font:inherit;font-size:14.5px;font-weight:800;cursor:pointer;box-shadow:0 6px 20px rgba(255,46,154,.4)}
.pcm-puces{display:flex;gap:6px;overflow-x:auto;margin:0 0 12px;padding-bottom:2px;scrollbar-width:none}
.pcm-puces button{flex:none;display:flex;align-items:center;gap:6px;min-height:40px;padding:0 12px 0 6px;border:1.5px solid rgba(255,244,230,.2);border-radius:999px;background:rgba(255,255,255,.06);color:#fff4e6;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.pcm-puces button img{width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:top}
.pcm-puces button[data-avec=tout]{padding:0 14px}
.pcm-puces button.on{border-color:#f2c46b;background:rgba(242,196,107,.18)}
.pcm-messagerie{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.pcm-msg{position:relative;max-width:82%;padding:8px 12px 6px;border-radius:18px;font-size:14.5px;line-height:1.35}
.pcm-msg p{margin:0;overflow-wrap:anywhere}
.pcm-msg.lui{align-self:flex-start;background:rgba(255,255,255,.1);border-bottom-left-radius:4px}
.pcm-msg.moi{align-self:flex-end;background:linear-gradient(135deg,#ff2e9a,#d9367f);color:#fff;border-bottom-right-radius:4px}
.pcm-msg.prive{box-shadow:inset 0 0 0 1.5px rgba(201,184,255,.7)}
.pcm-msg.demon.lui{background:rgba(255,46,90,.18)}
.pcm-msg.ange.lui{background:rgba(255,236,170,.14)}
.pcm-msg-qui{display:block;font-size:12px;font-weight:800;opacity:.8;margin-bottom:2px}
.pcm-msg time{display:block;margin-top:3px;font-size:11px;opacity:.6;text-align:right}
.pcm-msg-original{display:block;margin-top:4px;font-size:12px;opacity:.7;font-style:italic}
.pcm-msg-repondre{display:block;min-height:32px;margin-top:4px;padding:0 10px;border:0;border-radius:999px;background:rgba(255,255,255,.12);color:inherit;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
.pcm-msg-nouveau{display:flex;align-items:center;gap:8px;color:#ff6fb5;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.5px}
.pcm-msg-nouveau::before,.pcm-msg-nouveau::after{content:"";flex:1;height:1.5px;background:#ff6fb5;opacity:.6}
.pcm-me-prevenir{display:flex;flex-direction:column;align-items:flex-start;gap:1px;width:100%;min-height:44px;margin:0 0 12px;padding:8px 14px;border:1.5px solid rgba(242,196,107,.5);border-radius:14px;background:rgba(242,196,107,.1);color:#fff4e6;font:inherit;font-size:14px;font-weight:800;text-align:left;cursor:pointer}
.pcm-me-prevenir small{font-weight:600;opacity:.75;font-size:12px}
.pcm-me-prevenir.on{border-color:rgba(255,244,230,.2);background:rgba(255,255,255,.05);font-weight:700}
.pcm-me-prevenir:focus-visible{outline:3px solid #fff;outline-offset:2px}
.pcm-msg-installe{align-self:center;font-size:12px;opacity:.6}
.pcm-discussion .pcm-repondre-champ{position:sticky;bottom:0;margin-top:12px}
.pcm-verre{position:absolute;top:4%;max-width:74%;z-index:4;display:flex;flex-direction:column;gap:2px;padding:7px 12px 8px;border-radius:16px;background:rgba(255,250,240,.72);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);color:#1a0f0a;box-shadow:0 2px 12px rgba(0,0,0,.2);animation:pcm-verre-entre .35s ease-out}
.pcm-verre.gauche{left:4%}
.pcm-verre.droite{right:4%}
.pcm-verre.milieu{top:30%}
.pcm-verre > small{font-size:11px;font-weight:800;opacity:.7}
.pcm-verre p,.pcm-verre .pcm-bulle{position:static;margin:0;padding:0;background:none;box-shadow:none;color:inherit;font-size:14.5px;font-weight:700;line-height:1.3;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;border-radius:0}
.pcm-verre .pcm-bulle::after{display:none}
.pcm-verre.demon{background:rgba(43,15,23,.62);color:#ffe3f1;border:1.5px solid rgba(255,46,154,.85)}
.pcm-verre.prive,.pcm-verre.invite:has(.prive){background:rgba(233,224,255,.78);color:#2a1d4a}
.pcm-verre .pcm-pastille-prive,.pcm-verre .pcm-mise,.pcm-verre .pcm-camp{display:inline-block;margin:0 6px 2px 0;font-size:11px}
.pcm-pastille-parole{position:absolute;bottom:41%;z-index:4;min-width:44px;min-height:30px;padding:2px 12px;border-radius:999px;border:0;background:rgba(255,250,240,.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#1a0f0a;font:inherit;font-size:16px;font-weight:900;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.pcm-pastille-parole.sur-auteur,.pcm-pastille-parole.sur-ange{left:10%}
.pcm-pastille-parole.sur-demon{left:44%}
.pcm-pastille-parole.sur-invite{right:10%}
.pcm-bulles-cachees{position:absolute;left:50%;top:4%;transform:translateX(-50%);z-index:4;padding:4px 10px;border-radius:999px;background:rgba(18,12,9,.7);color:#fff;font-size:11.5px;font-weight:700;white-space:nowrap;pointer-events:none}
@keyframes pcm-verre-entre{from{opacity:0;transform:translateY(-6px)}}
@media (prefers-reduced-motion:reduce){.pcm-verre{animation:none}}
.pcm-barre{display:flex;gap:4px}
.pcm-qui-repond{display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px;margin-bottom:6px;scrollbar-width:none}
.pcm-qui-repond button{flex:none;width:68px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px;border-radius:14px;border:2px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#fff;font:inherit;cursor:pointer}
.pcm-qui-repond button.on{border-color:#ff2e9a;background:rgba(255,46,154,.16)}
.pcm-qui-repond img{width:40px;height:40px;border-radius:50%;object-fit:cover;object-position:50% 0;background:#2a1d18}
.pcm-qui-repond span{font-size:28px;line-height:40px}
.pcm-qui-repond small{font-size:11px;font-weight:700;line-height:1.15;text-align:center}
.pcm-voir-discussion{align-self:flex-start;padding:0 2px;border:0;background:none;color:#ff6fb8;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.pcm-barre-bouton{flex:1 1 0;min-width:0;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:6px 1px;border-radius:14px;border:0;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:clamp(9.5px,2.6vw,11.5px);font-weight:700;line-height:1.1;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.pcm-barre-bouton span{font-size:18px;line-height:1}
.pcm-barre-bouton.fort{background:#ff2e9a;color:#140d0b}
.pcm-barre-bouton:disabled{opacity:.45;cursor:default}
.pcm-suivant{align-self:flex-end}
.pcm-apercu-fil{list-style:none;margin:0;padding:0 2px;display:flex;flex-direction:column;gap:6px}
.pcm-apercu-fil li{display:flex;gap:8px;align-items:flex-start;color:#fff;font-size:13.5px;line-height:1.35}
.pcm-apercu-fil li.prive span{color:#d9ccff}
.pcm-apercu-fil img{width:26px;height:26px;border-radius:50%;object-fit:cover;object-position:50% 0;background:#2a1d18;flex:none}
.pcm-apercu-fil small{opacity:.7}
.pcm-repondre-champ{display:block;width:100%;text-align:left;padding:12px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:rgba(255,255,255,.6);font:inherit;font-size:14px;cursor:pointer}
` + CSS_BONS_PLANS + CSS_ONGLET_BONS_PLANS + CSS_DOUBLE_VERDICT + CSS_PARTAGER_POST;
