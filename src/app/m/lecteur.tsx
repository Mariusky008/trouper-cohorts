"use client";

/**
 * ▶️ LE LECTEUR DE YOUTUBE DE LA NOUVELLE APPLI (`docs/univers/album.md` § 30.8), pour les vidéos du jour et chez l'ami.
 *
 * (27 décembre 2026, le propriétaire : « en fait aucune des 3 n etait visible ».) Un seul refus ne suffit plus pour abandonner : il
 * essaie jusqu'au bout d'une autre façon, puis le dit à l'écran qui le montre (`rate`), avec le code de YouTube.
 *   1. le lecteur, sur `youtube-nocookie.com` ;
 *   2. le même, sur `www.youtube.com` ;
 *   3. le script de YouTube ne se charge pas (un bloqueur, un réseau) : le cadre seul, à qui l'on parle par messages.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { chargerYouTube } from "@/app/univers/tele-duo";
import { estRefusDeYouTube, lienVideo } from "@/lib/direct/mini-videos";

type Joueur = { playVideo?: () => void; pauseVideo?: () => void; seekTo?: (s: number, vraiment: boolean) => void; getCurrentTime?: () => number; destroy?: () => void };
/** Ce qu'on demande au lecteur, d'en dehors. */
export type Telecommande = { ou: () => number; arreter: (la: number) => void; repartir: () => void };
type Options = { id: string; debut: number; auto?: boolean; pret: () => void; erreur: (code: number) => void };

const SANS_TRACE = "https://www.youtube-nocookie.com";
const YOUTUBE = "https://www.youtube.com";
/** Au bout de combien de temps un lecteur muet est abandonné. */
const PATIENCE_MS = 10_000;
/** Le code qu'on donne quand YouTube n'a rien répondu. */
const SANS_REPONSE = 0;

const reglages = ({ debut, auto }: Options) => ({ autoplay: auto ? 1 : 0, playsinline: 1, rel: 0, controls: 1, ...(debut ? { start: debut } : {}), origin: window.location.origin });

/** Le cadre seul, sans le script de YouTube : les mêmes ordres, par messages. */
function cadreSeul(ici: HTMLElement, o: Options): Joueur {
  const f = document.createElement("iframe");
  const u = new URL(`${SANS_TRACE}/embed/${o.id}`);
  for (const [k, v] of Object.entries({ ...reglages(o), enablejsapi: 1 })) u.searchParams.set(k, String(v));
  f.src = u.href;
  f.title = "La vidéo";
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.referrerPolicy = "strict-origin-when-cross-origin";
  let temps = o.debut;
  let pret = false;
  const envoyer = (x: object) => f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: "widget", ...x }), SANS_TRACE);
  const ordre = (func: string, ...args: unknown[]) => envoyer({ event: "command", func, args });
  const recu = (e: MessageEvent) => {
    if (e.source !== f.contentWindow || e.origin !== SANS_TRACE || typeof e.data !== "string") return;
    let x: { event?: string; info?: unknown };
    try {
      x = JSON.parse(e.data);
    } catch {
      return;
    }
    if (x.event === "onError") return o.erreur(Number(x.info) || SANS_REPONSE);
    const t = (x.info as { currentTime?: unknown } | null)?.currentTime;
    if (typeof t === "number") temps = t;
    if (pret) return;
    pret = true;
    ordre("addEventListener", "onError");
    o.pret();
  };
  window.addEventListener("message", recu);
  // (il ne parle qu'à qui s'est annoncé)
  const appel = window.setInterval(() => (pret ? window.clearInterval(appel) : envoyer({ event: "listening" })), 250);
  ici.replaceWith(f);
  return {
    playVideo: () => ordre("playVideo"),
    pauseVideo: () => ordre("pauseVideo"),
    seekTo: (s, vraiment) => {
      temps = s;
      ordre("seekTo", s, vraiment);
    },
    getCurrentTime: () => temps,
    destroy: () => {
      window.clearInterval(appel);
      window.removeEventListener("message", recu);
      f.remove();
    },
  };
}

/** `temps` : où il en est, cinq fois par seconde. `rate` : rien n'a marché, et le code de YouTube (0 : aucune réponse). */
export function Lecteur({ id, debut = 0, auto, mainRef, temps, pret, rate, autre }: { id: string; debut?: number; /** il vient de la choisir : elle part */ auto?: boolean; mainRef?: RefObject<Telecommande | null>; temps?: (t: number) => void; pret?: () => void; rate?: (code: number) => void; /** en passer une autre, si celle-ci ne se lit pas */ autre?: () => void }) {
  const place = useRef<HTMLDivElement | null>(null);
  const [code, setCode] = useState<number | null>(null);
  const dire = useRef({ temps, pret, rate });
  useEffect(() => {
    dire.current = { temps, pret, rate };
  }, [temps, pret, rate]);
  useEffect(() => {
    let parti = false;
    let joueur: Joueur | null = null;
    let montre = 0;
    let essai = 0;
    const boite = place.current;
    const oter = () => {
      window.clearTimeout(montre);
      try {
        joueur?.destroy?.();
      } catch {
        /* (déjà parti) */
      }
      joueur = null;
      boite?.replaceChildren();
    };
    const abandonner = (c: number) => {
      oter();
      setCode(c);
      dire.current.rate?.(c);
    };
    /** Une façon de la lire ; `sinon` : ce qu'on fait si elle ne marche pas. */
    const essayer = (faire: (ici: HTMLElement, o: Options) => Joueur, sinon: (c: number) => void) => {
      oter();
      const moi = ++essai;
      const encore = () => !parti && moi === essai;
      const ici = document.createElement("div");
      boite?.append(ici);
      const finir = (c: number) => {
        if (!encore()) return;
        essai++;
        // (partie, ou privée : la redemander ailleurs n'y changera rien)
        if (c === 100) abandonner(c);
        else sinon(c);
      };
      montre = window.setTimeout(() => finir(SANS_REPONSE), PATIENCE_MS);
      joueur = faire(ici, {
        id,
        debut,
        auto,
        pret: () => {
          if (!encore()) return;
          window.clearTimeout(montre);
          if (auto) joueur?.playVideo?.();
          dire.current.pret?.();
        },
        erreur: finir,
      });
    };
    void chargerYouTube().then(
      (YT) => {
        if (parti) return;
        const sur = (host: string) => (ici: HTMLElement, o: Options) =>
          new YT.Player(ici, { videoId: id, host, width: "100%", height: "100%", playerVars: reglages(o), events: { onReady: o.pret, onError: (e: { data?: number }) => o.erreur(Number(e?.data) || SANS_REPONSE) } }) as Joueur;
        essayer(sur(SANS_TRACE), () => essayer(sur(YOUTUBE), abandonner));
      },
      () => !parti && essayer(cadreSeul, abandonner),
    );
    const ou = () => Number(joueur?.getCurrentTime?.()) || 0;
    if (mainRef) mainRef.current = { ou, arreter: (la) => (joueur?.pauseVideo?.(), joueur?.seekTo?.(la, true)), repartir: () => joueur?.playVideo?.() };
    const t = window.setInterval(() => dire.current.temps?.(ou()), 200);
    return () => {
      parti = true;
      window.clearInterval(t);
      if (mainRef) mainRef.current = null;
      oter();
    };
  }, [id, debut, auto, mainRef]);
  return (
    <div className="lecteur" data-lecteur={id}>
      <div ref={place} hidden={code !== null} />
      {code === null ? null : (
        <div className="rate" role="alert" data-rate={code}>
          <span>
            {estRefusDeYouTube(code) ? "Cette vidéo ne se regarde que sur YouTube." : "YouTube ne répond pas ici."} <small>({code})</small>
          </span>
          {autre ? (
            <button type="button" className="pm-pilule" onClick={autre} data-une-autre>
              Une autre vidéo
            </button>
          ) : null}
          <a className={autre ? "pm-lien" : "pm-pilule"} href={lienVideo(id, debut)} target="_blank" rel="noreferrer">
            La voir sur YouTube
          </a>
        </div>
      )}
    </div>
  );
}
