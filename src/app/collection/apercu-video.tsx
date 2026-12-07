"use client";

/**
 * ▶ L'APERÇU QUI SE LANCE TOUT SEUL (26 novembre 2026, le propriétaire : « comme sur YouTube : quand je scrolle, je vois
 * le début de la vidéo avec le son, et ça me donne envie »).
 *
 * Une vignette de vidéo (Découvrir : la télé d'un salon, d'une séance, d'un rendez-vous ; Mes groupes : l'écran d'une
 * proposition, les pochettes d'« Avec mes proches ») devient un lecteur dès qu'elle est À L'ÉCRAN — UNE SEULE À LA FOIS
 * dans toute l'appli : celle qui se voit le mieux (au moins 60 % d'elle), la plus haute puis la plus à gauche si deux se
 * valent. On glisse : la suivante démarre, la précédente s'arrête (et son lecteur s'en va : rien ne tourne pour rien).
 *
 * LE SON. Les navigateurs (Safari, Chrome) refusent qu'une page lance du son toute seule tant qu'on ne l'a pas touchée.
 * Donc :
 *   · avant le premier toucher, l'aperçu démarre sans le son, avec « 🔇 Touche pour le son » ;
 *   · au premier toucher (n'importe où), le son vient, et ensuite chaque vidéo qui démarre a le son, comme sur YouTube ;
 *   · « 🔊 » coupe le son pour toutes les suivantes (on s'en souvient) ; « 🔇 » le remet ;
 *   · si le navigateur refuse quand même (un iPhone, parfois), la vidéo continue sans le son, et le bouton reste là.
 *
 * UN SEUL LECTEUR PAR RANGÉE (27 novembre 2026, le propriétaire : « sur mon téléphone il faut que j'appuie à chaque fois
 * sur le haut-parleur »). Un iPhone ne donne le son qu'au lecteur qu'on a touché : un lecteur neuf pour chaque vidéo
 * redemandait donc le toucher à chaque fois. Là où les vignettes défilent dans une même boîte (le fil de Découvrir, la
 * rangée des propositions de Mes groupes : `data-apercu-scene`), c'est le MÊME lecteur qui passe d'une vignette à
 * l'autre (posé par-dessus celle qui joue, il change seulement de vidéo) : le son donné une fois reste.
 *
 * Le lecteur ne prend jamais le doigt : on glisse par-dessus comme sur la vignette (le fil, les rangées de côté).
 *
 * ⏸ LA PAUSE (29 novembre 2026, le propriétaire : « il manque le bouton pause si on veut mettre en pause la vidéo qu'on
 * regarde en cliquant sur la vidéo ») : là où la page le permet (`data-apercu-pause`, le fil des vidéos), un toucher sur la
 * vidéo la met en pause, un autre la relance (`basculerPauseDeLApercu`). Le tout premier toucher sur une vidéo encore
 * sans le son donne d'abord le son. Mise en pause, rien ne la relance tout seul (ni le son, ni la boucle) ; elle repart
 * quand on la relance, ou quand une autre vidéo prend le lecteur.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { chargerYouTube, signalerVideoRefusee } from "@/app/univers/tele-duo";

export const PHRASES_APERCU = {
  pourLeSon: "Touche pour le son",
  couper: "Couper le son",
  remettre: "Remettre le son",
} as const;

const CLE_SON_COUPE = "clikme-apercu-son-coupe";
/** au moins cette part de la vignette à l'écran pour qu'elle démarre */
const SEUIL = 0.6;
/** le temps de s'arrêter dessus (un glissé rapide ne lance rien) */
const ATTENTE_MS = 350;

type Lecteur = {
  destroy?: () => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  loadVideoById?: (id: string) => void;
  seekTo?: (s: number, permis?: boolean) => void;
  mute?: () => void;
  unMute?: () => void;
  isMuted?: () => boolean;
  setVolume?: (v: number) => void;
  getPlayerState?: () => number;
  getCurrentTime?: () => number;
  unloadModule?: (m: string) => void;
};
/** (maquette « Salon et réactions », validée le 27/11 : « la vidéo sans texte par-dessus ») muette, YouTube pose ses
 *  sous-titres d'office : on les retire dès qu'elle joue. */
function sansSousTitres(l: Lecteur | null | undefined) {
  try {
    l?.unloadModule?.("captions");
    l?.unloadModule?.("cc");
  } catch {
    /* (rien) */
  }
}

// ═══ QUI JOUE : UN SEUL APERÇU DANS TOUTE L'APPLI ═══
type Inscrit = { ratio: number; allumer: (oui: boolean) => void };
const inscrits = new Map<Element, Inscrit>();
let observateur: IntersectionObserver | null = null;
let actif: Element | null = null;
let minuterie = 0;
/** une feuille ouverte par-dessus (la vidéo en grand) : plus d'aperçu tant qu'elle est là */
let suspendus = 0;

function choisir() {
  window.clearTimeout(minuterie);
  minuterie = window.setTimeout(() => {
    let meilleur: Element | null = null;
    let haut = Infinity;
    let gauche = Infinity;
    if (!suspendus && document.visibilityState === "visible")
      for (const [el, i] of inscrits) {
        if (i.ratio < SEUIL) continue;
        const r = el.getBoundingClientRect();
        if (r.top < haut - 4 || (Math.abs(r.top - haut) <= 4 && r.left < gauche)) {
          meilleur = el;
          haut = r.top;
          gauche = r.left;
        }
      }
    if (meilleur === actif) return;
    if (actif) inscrits.get(actif)?.allumer(false);
    actif = meilleur;
    if (actif) inscrits.get(actif)?.allumer(true);
  }, ATTENTE_MS);
}

function inscrire(el: Element, allumer: (oui: boolean) => void) {
  if (!observateur) {
    observateur = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) {
          const i = inscrits.get(e.target);
          if (i) i.ratio = e.isIntersecting ? e.intersectionRatio : 0;
        }
        choisir();
      },
      { threshold: [0, 0.3, 0.6, 0.8, 1] },
    );
    document.addEventListener("visibilitychange", choisir);
  }
  inscrits.set(el, { ratio: 0, allumer });
  observateur.observe(el);
  return () => {
    observateur?.unobserve(el);
    inscrits.delete(el);
    if (actif === el) {
      actif = null;
      allumer(false);
    }
    choisir();
  };
}

/** Une feuille par-dessus qui joue sa propre vidéo (« Voir la vidéo ») : les aperçus se taisent tant qu'elle est ouverte. */
export function useSuspendreApercus(oui: boolean) {
  useEffect(() => {
    if (!oui) return;
    suspendus++;
    choisir();
    return () => {
      suspendus--;
      choisir();
    };
  }, [oui]);
}

// ═══ LE SON : VOULU PAR DÉFAUT, PERMIS APRÈS LE PREMIER TOUCHER ═══
let sonCoupe = false;
try {
  sonCoupe = typeof window !== "undefined" && window.localStorage.getItem(CLE_SON_COUPE) === "1";
} catch {
  /* (pas de mémoire : le son est voulu) */
}
let touche = false;
/** le lecteur qui joue en ce moment, pour lui donner le son au premier toucher */
let lecteurActif: { lecteur: Lecteur; donnerLeSon: () => void; id: string } | null = null;
/** ⏸ le lecteur mis en pause d'un toucher : rien ne le relance tout seul */
let pauseVoulue: Lecteur | null = null;
/** (les lecteurs à qui un toucher sur la vidéo a déjà essayé de donner le son : le suivant met en pause) */
const sonEssayeSur = new WeakSet<Lecteur>();

/**
 * ⏱️ (le fil des vidéos, lot FV1) La seconde où en est l'aperçu qui joue, s'il joue bien cette vidéo-là ; sinon `null`.
 * Le fil s'en sert pour faire passer les réactions et les mots des autres à leur seconde, et pour noter la sienne.
 */
export function secondeDeLApercu(id: string): number | null {
  const a = lecteurActif;
  if (!a || a.id !== id) return null;
  try {
    const t = Number(a.lecteur.getCurrentTime?.());
    return Number.isFinite(t) && t >= 0 ? t : null;
  } catch {
    return null;
  }
}
/** ⏪ (phase 2, le duel éclair) la preuve vidéo : l'aperçu qui joue cette vidéo saute à cette seconde, et rejoue. */
export function allerALaSecondeDeLApercu(id: string, t: number): boolean {
  const a = lecteurActif;
  if (!a || a.id !== id || !(t >= 0)) return false;
  try {
    a.lecteur.seekTo?.(t, true);
    a.lecteur.playVideo?.();
    return true;
  } catch {
    return false;
  }
}
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());
const sAbonner = (f: () => void) => {
  abonnes.add(f);
  return () => void abonnes.delete(f);
};

const enPause = (id: string) => Boolean(pauseVoulue && lecteurActif && lecteurActif.lecteur === pauseVoulue && lecteurActif.id === id);
/** (elle ne l'est plus : une autre vidéo prend le lecteur, il s'en va, ou elle rejoue) */
function oublierLaPause(l: Lecteur | null | undefined) {
  if (!l || pauseVoulue !== l) return;
  pauseVoulue = null;
  prevenir();
}
/**
 * ⏸ Un toucher sur la vidéo qui joue : la pause, ou la reprise. Le premier toucher sur une vidéo encore sans le son (le
 * son voulu) donne le son. Rend ce qui s'est passé, ou `null` si cette vidéo ne joue pas.
 */
export function basculerPauseDeLApercu(id: string): "pause" | "lecture" | "son" | null {
  const a = lecteurActif;
  if (!a || a.id !== id) return null;
  const l = a.lecteur;
  touche = true;
  if (pauseVoulue === l) {
    pauseVoulue = null;
    try {
      l.playVideo?.();
    } catch {
      /* (rien) */
    }
    prevenir();
    return "lecture";
  }
  let muet = false;
  try {
    muet = Boolean(l.isMuted?.());
  } catch {
    /* (rien) */
  }
  if (muet && !sonCoupe && !sonEssayeSur.has(l)) {
    sonEssayeSur.add(l);
    a.donnerLeSon();
    return "son";
  }
  pauseVoulue = l;
  try {
    l.pauseVideo?.();
  } catch {
    /* (rien) */
  }
  prevenir();
  return "pause";
}
/**
 * 📺 (lot R9) Un moment commenté : la vidéo qui joue s'arrête (comme d'un toucher, sans toucher au son), puis reprend.
 * Rend `false` si cette vidéo ne joue pas.
 */
export function pauserPourCommentaire(id: string): boolean {
  const a = lecteurActif;
  if (!a || a.id !== id) return false;
  pauseVoulue = a.lecteur;
  try {
    a.lecteur.pauseVideo?.();
  } catch {
    /* (rien) */
  }
  prevenir();
  return true;
}
export function reprendreApresCommentaire(id: string): boolean {
  const a = lecteurActif;
  if (!a || a.id !== id || pauseVoulue !== a.lecteur) return false;
  pauseVoulue = null;
  try {
    a.lecteur.playVideo?.();
  } catch {
    /* (rien) */
  }
  prevenir();
  return true;
}
/** ⏸ Cette vidéo est-elle en pause (d'un toucher) ? Se met à jour tout seul. */
export function useApercuEnPause(id: string): boolean {
  return useSyncExternalStore(sAbonner, () => enPause(id), () => false);
}

const aEteTouche = () => {
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  return touche || Boolean(ua?.hasBeenActive);
};

let ecoute = false;
function ecouterLePremierToucher() {
  if (ecoute || typeof window === "undefined") return;
  ecoute = true;
  const surGeste = (e: Event) => {
    // (un glissé n'est pas un toucher pour le navigateur : on ne compte que ce qu'il compte)
    const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
    if (ua && !ua.isActive) return;
    touche = true;
    // (le bouton du son, et la vidéo qu'un toucher met en pause : ils décident eux-mêmes)
    if (!sonCoupe && lecteurActif && !(e.target as Element | null)?.closest?.("[data-apercu-son],[data-apercu-pause]")) lecteurActif.donnerLeSon();
  };
  for (const t of ["pointerup", "keydown", "touchend", "click"]) window.addEventListener(t, surGeste, true);
}

function couperLeSon(oui: boolean) {
  sonCoupe = oui;
  try {
    if (oui) window.localStorage.setItem(CLE_SON_COUPE, "1");
    else window.localStorage.removeItem(CLE_SON_COUPE);
  } catch {
    /* (on s'en souviendra le temps de la page) */
  }
  prevenir();
}

type Etat = "rien" | "charge" | "muet" | "son";

/**
 * Le son, essayé sur le lecteur qui joue (au premier toucher, ou parce que la page a déjà été touchée) ; le navigateur
 * peut refuser : on regarde un moment, et s'il a refusé, la vidéo continue sans le son.
 */
function essayerLeSonSur(l: Lecteur, encore: () => boolean, setEtat: (e: Etat) => void): () => void {
  let verif = 0;
  try {
    l.unMute?.();
    l.setVolume?.(100);
  } catch {
    return () => {};
  }
  let n = 0;
  const regarder = () => {
    if (!encore()) return;
    // (mise en pause d'un toucher : le son reste donné, la vidéo reste en pause)
    if (pauseVoulue === l) return;
    let etatLecteur = -1;
    let muet = true;
    try {
      etatLecteur = l.getPlayerState?.() ?? -1;
      muet = Boolean(l.isMuted?.());
    } catch {
      /* (rien) */
    }
    if (etatLecteur === 1) return setEtat(muet ? "muet" : "son");
    // (elle charge encore : on attend un peu ; arrêtée, ou trop longtemps : le navigateur a refusé)
    if (etatLecteur !== 2 && ++n < 10) {
      verif = window.setTimeout(regarder, 400);
      return;
    }
    try {
      l.mute?.();
      l.playVideo?.();
    } catch {
      /* (rien) */
    }
    setEtat("muet");
  };
  verif = window.setTimeout(regarder, 500);
  return () => window.clearTimeout(verif);
}

// ═══ UN SEUL LECTEUR PAR RANGÉE : IL PASSE D'UNE VIGNETTE À L'AUTRE (le son reste) ═══
type Rappels = { etat: (e: Etat) => void; joue: (oui: boolean) => void };
type Scene = {
  el: HTMLElement;
  hote: HTMLDivElement;
  lecteur: Lecteur | null;
  pret: boolean;
  slot: Element | null;
  id: string;
  rappels: Rappels | null;
  arreterVerif: () => void;
  ro: ResizeObserver | null;
};
const scenes = new WeakMap<Element, Scene>();

function placer(s: Scene) {
  const slot = s.slot;
  if (!slot) return;
  const r = slot.getBoundingClientRect();
  const c = s.el.getBoundingClientRect();
  const st = s.hote.style;
  st.left = `${r.left - c.left - s.el.clientLeft + s.el.scrollLeft}px`;
  st.top = `${r.top - c.top - s.el.clientTop + s.el.scrollTop}px`;
  st.width = `${r.width}px`;
  st.height = `${r.height}px`;
}

function sceneDe(el: HTMLElement): Scene {
  const deja = scenes.get(el);
  if (deja && deja.hote.parentElement === el) return deja;
  const hote = document.createElement("div");
  hote.className = "av-scene";
  hote.setAttribute("aria-hidden", "true");
  hote.setAttribute("data-apercu-hote", "");
  el.appendChild(hote);
  const s: Scene = { el, hote, lecteur: null, pret: false, slot: null, id: "", rappels: null, arreterVerif: () => {}, ro: null };
  let image = 0;
  const replacer = () => {
    cancelAnimationFrame(image);
    image = requestAnimationFrame(() => placer(s));
  };
  // (ce qui bouge autour : la vignette grandit, la fenêtre tourne, du contenu arrive au-dessus)
  if (typeof ResizeObserver !== "undefined") {
    s.ro = new ResizeObserver(replacer);
    s.ro.observe(el);
  }
  el.addEventListener("scroll", replacer, { passive: true });
  window.addEventListener("resize", replacer);
  scenes.set(el, s);
  return s;
}

function donnerLeSonScene(s: Scene) {
  const l = s.lecteur;
  const r = s.rappels;
  const slot = s.slot;
  if (!l || !r || !slot) return;
  s.arreterVerif();
  s.arreterVerif = essayerLeSonSur(l, () => s.slot === slot, r.etat);
}

function allumerDansScene(el: HTMLElement, slot: Element, id: string, r: Rappels): () => void {
  const s = sceneDe(el);
  // (« ça charge » ne passe pas par-dessus ce qui a déjà été dit : sans le son, avec le son)
  let dit = false;
  const rappels: Rappels = {
    etat: (e) => {
      dit = true;
      r.etat(e);
    },
    joue: r.joue,
  };
  oublierLaPause(s.lecteur);
  s.slot = slot;
  s.id = id;
  s.rappels = rappels;
  s.ro?.observe(slot);
  placer(s);
  // (ce qui la déplace sans changer sa taille — une police, une image qui arrive, la salle qui s'ouvre — n'alerte pas
  // l'observateur des tailles : le lecteur se recale encore un peu, dans la seconde qui suit)
  const recalages = [120, 400, 900, 1600].map((ms) => window.setTimeout(() => s.slot === slot && placer(s), ms));
  s.hote.classList.add("la");
  void Promise.resolve().then(() => s.slot === slot && !dit && r.etat("charge"));

  const partir = (l: Lecteur) => {
    if (s.slot !== slot) return;
    lecteurActif = { lecteur: l, donnerLeSon: () => donnerLeSonScene(s), id };
    if (!sonCoupe && aEteTouche()) donnerLeSonScene(s);
    else rappels.etat("muet");
  };

  if (s.lecteur && s.pret) {
    const l = s.lecteur;
    try {
      if (sonCoupe) l.mute?.();
      l.loadVideoById?.(id);
    } catch {
      /* (rien) */
    }
    partir(l);
  } else if (!s.lecteur) {
    chargerYouTube()
      .then((YT) => {
        if (s.lecteur || s.slot !== slot || !s.hote.isConnected) return;
        const cible = document.createElement("div");
        s.hote.replaceChildren(cible);
        const l = new YT.Player(cible, {
          videoId: id,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, mute: 1, playsinline: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, modestbranding: 1, iv_load_policy: 3, cc_load_policy: 0, origin: window.location.origin },
          events: {
            onReady: () => {
              s.pret = true;
              // (entre-temps, une autre vignette a pu prendre la place, ou plus aucune)
              if (!s.slot) {
                try {
                  l.pauseVideo?.();
                } catch {
                  /* (rien) */
                }
                return;
              }
              try {
                l.mute?.();
                if (s.id !== id) l.loadVideoById?.(s.id);
                else l.playVideo?.();
              } catch {
                /* (rien) */
              }
              lecteurActif = { lecteur: l, donnerLeSon: () => donnerLeSonScene(s), id: s.id };
              if (!sonCoupe && aEteTouche()) donnerLeSonScene(s);
              else s.rappels?.etat("muet");
            },
            onStateChange: (e: { data?: number }) => {
              if (!s.slot || !s.rappels) return;
              if (e.data === 1) {
                sansSousTitres(s.lecteur);
                oublierLaPause(l);
                s.hote.classList.add("joue");
                s.rappels.joue(true);
              }
              // (la fin : elle recommence, comme une boucle)
              if (e.data === 0)
                try {
                  l.seekTo?.(0, true);
                  l.playVideo?.();
                } catch {
                  /* (rien) */
                }
            },
            onError: (e: { data?: number }) => {
              signalerVideoRefusee(s.id, e?.data);
              if (!s.slot || !s.rappels) return;
              s.hote.classList.remove("joue");
              s.rappels.joue(false);
              s.rappels.etat("rien");
            },
          },
        }) as unknown as Lecteur;
        s.lecteur = l;
      })
      .catch(() => s.slot === slot && rappels.etat("rien"));
  }
  // (sinon : le lecteur se prépare ; à son « prêt », il prendra la vidéo de la vignette du moment)

  return () => {
    recalages.forEach((t) => window.clearTimeout(t));
    s.ro?.unobserve(slot);
    if (s.slot !== slot) return;
    s.arreterVerif();
    s.slot = null;
    s.rappels = null;
    s.hote.classList.remove("joue", "la");
    oublierLaPause(s.lecteur);
    if (s.lecteur && lecteurActif?.lecteur === s.lecteur) lecteurActif = null;
    try {
      s.lecteur?.pauseVideo?.();
    } catch {
      /* (rien) */
    }
    rappels.joue(false);
    rappels.etat("rien");
  };
}

// ═══ 🎭 (lot F2b du fil des figurines) UNE CONVERSATION DE VIDÉOS À NOUS, À LA SUITE, VUE COMME UN LECTEUR YOUTUBE ═══
/** Un morceau d'une conversation : sa vidéo et sa durée (secondes). */
export type MorceauApercu = { url: string; duree: number };
/**
 * Un <video> qui enchaîne les morceaux (la première vidéo, puis ses réponses), et se présente comme un lecteur YouTube :
 * sa seconde court sur toute la conversation (`getCurrentTime`), `seekTo` saute au bon morceau. À la fin, il recommence.
 */
function lecteurDeMorceaux(v: HTMLVideoElement, morceaux: MorceauApercu[], surMorceau: (i: number) => void): Lecteur & { aller: (i: number) => void } {
  let i = 0;
  const debutDe = (k: number) => morceaux.slice(0, k).reduce((n, m) => n + (m.duree || 0), 0);
  const aller = (k: number, t = 0) => {
    i = ((k % morceaux.length) + morceaux.length) % morceaux.length;
    const muet = v.muted;
    v.src = morceaux[i].url;
    v.muted = muet;
    if (t > 0) v.currentTime = t;
    void v.play().catch(() => undefined);
    surMorceau(i);
  };
  v.addEventListener("ended", () => aller(i + 1));
  return {
    aller: (k) => aller(k),
    playVideo: () => void v.play().catch(() => undefined),
    pauseVideo: () => v.pause(),
    mute: () => void (v.muted = true),
    unMute: () => void (v.muted = false),
    isMuted: () => v.muted,
    setVolume: (x: number) => void (v.volume = Math.max(0, Math.min(1, x / 100))),
    // (comme YouTube : 1 joue, 2 en pause, 0 finie, 3 charge)
    getPlayerState: () => (v.ended ? 0 : v.paused ? (v.readyState < 3 && !v.error ? 3 : 2) : 1),
    getCurrentTime: () => debutDe(i) + (Number.isFinite(v.currentTime) ? v.currentTime : 0),
    seekTo: (t: number) => {
      let k = 0;
      while (k < morceaux.length - 1 && t >= debutDe(k + 1)) k++;
      const dans = Math.max(0, t - debutDe(k));
      if (k === i) v.currentTime = dans;
      else aller(k, dans);
    },
    destroy: () => {
      v.pause();
      v.removeAttribute("src");
      v.load();
    },
  };
}
/** les lecteurs de conversations, par vignette : pour sauter au morceau suivant (« ↓ 2 réponses en vidéo ») */
const conversations = new Map<string, { aller: (i: number) => void }>();
/** 🎭 Saute au morceau `i` de la conversation qui joue (s'il joue) ; rend `false` sinon. */
export function allerAuMorceau(id: string, i: number): boolean {
  const c = conversations.get(id);
  if (!c || lecteurActif?.id !== id) return false;
  c.aller(i);
  return true;
}

/**
 * ▶ L'aperçu d'une vidéo YouTube : posé DANS le cadre de la vignette (`position: relative`), par-dessus l'image, sous ce
 * qui est écrit dessus. Rien ne change tant qu'il n'est pas à l'écran.
 */
export function ApercuVideo({ id, className, morceaux, onMorceau }: { id: string; className?: string; morceaux?: MorceauApercu[]; onMorceau?: (i: number) => void }) {
  const surMorceau = useRef(onMorceau);
  useEffect(() => {
    surMorceau.current = onMorceau;
  }, [onMorceau]);
  const lesMorceaux = morceaux?.length ? morceaux : null;
  const cleMorceaux = lesMorceaux ? lesMorceaux.map((m) => m.url).join("|") : "";
  const natif = Boolean(lesMorceaux);
  const cadre = useRef<HTMLSpanElement>(null);
  const hote = useRef<HTMLSpanElement>(null);
  const [allume, setAllume] = useState(false);
  const [etat, setEtat] = useState<Etat>("rien");
  const coupe = useSyncExternalStore(sAbonner, () => sonCoupe, () => false);

  // (à l'écran ou pas : c'est le chef d'orchestre qui décide)
  useEffect(() => {
    const el = cadre.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // (le forfait économe du téléphone : pas d'aperçu)
    const connexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connexion?.saveData) return;
    ecouterLePremierToucher();
    return inscrire(el, setAllume);
  }, []);

  // 🎭 (lot F2b) allumée, une conversation de vidéos à nous : son propre <video>, jamais le lecteur partagé de YouTube
  useEffect(() => {
    if (!allume || !lesMorceaux) return;
    const parent = cadre.current?.parentElement;
    const ici = hote.current;
    if (!ici) return;
    let fini = false;
    let arreterVerif = () => {};
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.preload = "auto";
    v.className = "av-natif";
    ici.replaceChildren(v);
    const lecteur = lecteurDeMorceaux(v, lesMorceaux, (i) => surMorceau.current?.(i));
    conversations.set(id, lecteur);
    const essayerLeSon = () => {
      if (fini) return;
      arreterVerif();
      arreterVerif = essayerLeSonSur(lecteur, () => !fini, setEtat);
    };
    const joue = () => {
      if (fini) return;
      oublierLaPause(lecteur);
      parent?.setAttribute("data-apercu-joue", "");
    };
    v.addEventListener("playing", joue);
    v.addEventListener("error", () => !fini && (setEtat("rien"), parent?.removeAttribute("data-apercu-joue")));
    void Promise.resolve().then(() => !fini && setEtat("charge"));
    lecteur.aller(0);
    lecteurActif = { lecteur, donnerLeSon: essayerLeSon, id };
    if (!sonCoupe && aEteTouche()) essayerLeSon();
    else void Promise.resolve().then(() => !fini && setEtat("muet"));
    return () => {
      fini = true;
      arreterVerif();
      oublierLaPause(lecteur);
      if (lecteurActif?.lecteur === lecteur) lecteurActif = null;
      if (conversations.get(id) === lecteur) conversations.delete(id);
      lecteur.destroy?.();
      ici.replaceChildren();
      parent?.removeAttribute("data-apercu-joue");
      setEtat("rien");
    };
    // (les morceaux : leur suite d'adresses, pas le tableau)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allume, id, cleMorceaux]);

  // ▶ allumé : le lecteur, sans le son d'abord (toujours permis), puis le son si on a déjà touché la page
  useEffect(() => {
    if (!allume || natif) return;
    const parent = cadre.current?.parentElement;
    const scene = cadre.current?.closest<HTMLElement>("[data-apercu-scene]");
    if (scene && cadre.current)
      return allumerDansScene(scene, cadre.current, id, {
        etat: setEtat,
        joue: (oui) => (oui ? parent?.setAttribute("data-apercu-joue", "") : parent?.removeAttribute("data-apercu-joue")),
      });
    // (pas de rangée autour : un lecteur à elle, comme avant)
    let fini = false;
    let lecteur: Lecteur | null = null;
    let arreterVerif = () => {};
    const ici = hote.current;

    const essayerLeSon = () => {
      const l = lecteur;
      if (!l || fini) return;
      arreterVerif();
      arreterVerif = essayerLeSonSur(l, () => !fini, setEtat);
    };

    void Promise.resolve().then(() => !fini && setEtat("charge"));
    chargerYouTube()
      .then((YT) => {
        if (fini || !ici) return;
        const cible = document.createElement("div");
        ici.replaceChildren(cible);
        lecteur = new YT.Player(cible, {
          videoId: id,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, mute: 1, playsinline: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, modestbranding: 1, iv_load_policy: 3, cc_load_policy: 0, loop: 1, playlist: id, origin: window.location.origin },
          events: {
            onReady: () => {
              if (fini || !lecteur) return;
              try {
                lecteur.mute?.();
                lecteur.playVideo?.();
              } catch {
                /* (rien) */
              }
              lecteurActif = { lecteur, donnerLeSon: essayerLeSon, id };
              if (!sonCoupe && aEteTouche()) essayerLeSon();
              else setEtat("muet");
            },
            onStateChange: (e: { data?: number }) => {
              if (fini) return;
              // (elle joue : l'image du dessous s'efface)
              if (e.data === 1) {
                sansSousTitres(lecteur);
                oublierLaPause(lecteur);
                parent?.setAttribute("data-apercu-joue", "");
              }
            },
            // (elle refuse d'être lue hors de YouTube, ou elle est partie : la vignette reste, simplement)
            onError: (e: { data?: number }) => {
              signalerVideoRefusee(id, e?.data);
              if (fini) return;
              setEtat("rien");
              parent?.removeAttribute("data-apercu-joue");
              ici?.replaceChildren();
            },
          },
        }) as unknown as Lecteur;
      })
      .catch(() => !fini && setEtat("rien"));

    return () => {
      fini = true;
      arreterVerif();
      oublierLaPause(lecteur);
      if (lecteurActif?.lecteur === lecteur) lecteurActif = null;
      try {
        lecteur?.destroy?.();
      } catch {
        /* (déjà parti) */
      }
      ici?.replaceChildren();
      parent?.removeAttribute("data-apercu-joue");
      setEtat("rien");
    };
  }, [allume, id, natif]);

  // (le son coupé ou remis depuis un autre aperçu : celui-ci suit)
  useEffect(() => {
    const l = lecteurActif;
    if (!allume || !l) return;
    if (coupe && etat === "son") {
      try {
        l.lecteur.mute?.();
      } catch {
        /* (rien) */
      }
      void Promise.resolve().then(() => setEtat("muet"));
    }
  }, [coupe, allume, etat]);

  const surSon = (e: React.MouseEvent) => {
    e.stopPropagation();
    touche = true;
    if (etat === "son") {
      couperLeSon(true);
      return;
    }
    couperLeSon(false);
    lecteurActif?.donnerLeSon();
  };

  return (
    <span ref={cadre} className={`av${className ? ` ${className}` : ""}`} data-apercu={id} data-apercu-etat={etat}>
      <span ref={hote} className="av-lecteur" aria-hidden="true" />
      {(etat === "muet" || etat === "son") && (
        <button
          type="button"
          className={`av-son${etat === "muet" && !coupe ? " invite" : ""}`}
          onClick={surSon}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          aria-label={etat === "son" ? PHRASES_APERCU.couper : PHRASES_APERCU.remettre}
          data-apercu-son={etat}
        >
          <span aria-hidden="true">{etat === "son" ? "🔊" : "🔇"}</span>
          {etat === "muet" && !coupe && <small>{PHRASES_APERCU.pourLeSon}</small>}
        </button>
      )}
    </span>
  );
}

/** (à poser une fois avec les styles de la page qui s'en sert) */
export const STYLES_APERCU = `
.av{position:absolute;inset:0;pointer-events:none;border-radius:inherit;overflow:hidden}
.av-lecteur{position:absolute;inset:0;opacity:0;transition:opacity .35s ease}
[data-apercu-joue] .av-lecteur{opacity:1}
.av-lecteur iframe,.av-lecteur>div{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none}
.av-lecteur .av-natif{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;pointer-events:none}
.av-scene{position:absolute;left:0;top:0;width:0;height:0;z-index:1;overflow:hidden;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .35s ease}
.av-scene.la{visibility:visible}
.av-scene.la.joue{opacity:1}
.av-scene iframe,.av-scene>div{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none}
.av-son{position:absolute;right:8px;top:8px;z-index:2;pointer-events:auto;display:inline-flex;align-items:center;gap:6px;min-width:36px;min-height:36px;padding:0 10px;justify-content:center;border:0;border-radius:999px;background:rgba(11,4,9,.72);color:#fff;font:inherit;font-size:16px;cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.av-son small{font-size:12.5px;font-weight:800}
.av-son.invite{background:#FF2E9A;animation:av-bat 1.6s ease-in-out infinite}
@keyframes av-bat{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@media (prefers-reduced-motion:reduce){.av-son.invite{animation:none}}
`;
