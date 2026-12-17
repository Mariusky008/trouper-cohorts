"use client";

/**
 * 🎬 (lot PC5, maquette écran 12) COMMENTER UNE VIDÉO DU JOUR AU FORMAT PHOTO.
 *
 * On choisit une vidéo du jour, puis le moment (6 secondes) : il tourne en boucle en haut du cadre, et sa figurine
 * s'assoit dessous, sur le bord, comme sur une photo. Ensuite c'est la même publication (qui parle, les cinq tons, l'IA
 * qui regarde CE moment ou « J'écris », sa vraie voix), et les proches viennent s'asseoir un à la fois.
 *
 * La vidéo YouTube n'est jamais copiée : le lecteur de YouTube la joue de la seconde choisie à six secondes plus loin, sans
 * le son tant qu'on ne touche pas. Hors de l'écran, le lecteur s'en va (sa vignette reste).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { chargerYouTube } from "@/app/univers/tele-duo";
import { vignetteYouTube } from "@/lib/direct/tele";
import { EXTRAIT_S, PHRASES_EXTRAIT as P, minuteSeconde, type Extrait } from "@/lib/direct/photo-commentee";
import type { CarteVideo, FilVideos } from "@/lib/direct/fil-videos";

type LecteurYT = {
  destroy?: () => void;
  playVideo?: () => void;
  seekTo?: (s: number, ok: boolean) => void;
  getCurrentTime?: () => number;
  mute?: () => void;
  unMute?: () => void;
  isMuted?: () => boolean;
};
type EspaceYT = { Player: new (el: HTMLElement, o: Record<string, unknown>) => LecteurYT };

/** (« ▶ Revoir le moment » : chaque lecteur à l'écran repart au début de son moment) */
const revoirs = new Set<() => void>();
export function revoirLeMoment() {
  revoirs.forEach((f) => f());
}

/** Le moment de la vidéo en haut du cadre (4 / 5, comme une photo), sa vignette floutée derrière ; `children` : la figurine assise et ses bulles. */
export function ExtraitVideo({ e, children, alt }: { e: Extrait; children?: ReactNode; alt?: string }) {
  const cadre = useRef<HTMLDivElement>(null);
  const hote = useRef<HTMLDivElement>(null);
  const lecteur = useRef<LecteurYT | null>(null);
  const bornes = useRef({ debut: e.debut });
  const [visible, setVisible] = useState(false);
  const [pret, setPret] = useState(false);
  const [muet, setMuet] = useState(true);

  // (à l'écran : au moins la moitié du cadre)
  useEffect(() => {
    const el = cadre.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([x]) => setVisible(x.intersectionRatio >= 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // (le moment change pendant qu'il joue : on y saute, sans refaire le lecteur)
  useEffect(() => {
    bornes.current.debut = e.debut;
    lecteur.current?.seekTo?.(e.debut, true);
  }, [e.debut]);

  useEffect(() => {
    const ici = hote.current;
    if (!visible || !ici) return;
    let fini = false;
    let boucle = 0;
    const div = document.createElement("div");
    ici.replaceChildren(div);
    const revoir = () => {
      lecteur.current?.seekTo?.(bornes.current.debut, true);
      lecteur.current?.playVideo?.();
    };
    revoirs.add(revoir);
    chargerYouTube()
      .then((YT) => {
        if (fini) return;
        lecteur.current = new (YT as unknown as EspaceYT).Player(div, {
          videoId: e.youtube,
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, mute: 1, controls: 0, playsinline: 1, rel: 0, disablekb: 1, iv_load_policy: 3, fs: 0, start: e.debut },
          events: {
            onReady: () => {
              if (fini) return;
              setPret(true);
              lecteur.current?.mute?.();
              revoir();
            },
            // (la fin de la vidéo avant la fin du moment : on repart au début du moment)
            onStateChange: (x: { data: number }) => x.data === 0 && revoir(),
          },
        });
        // (la boucle de six secondes)
        boucle = window.setInterval(() => {
          const t = lecteur.current?.getCurrentTime?.();
          if (typeof t === "number" && (t >= bornes.current.debut + EXTRAIT_S || t < bornes.current.debut - 1)) revoir();
        }, 250);
      })
      .catch(() => undefined);
    return () => {
      fini = true;
      window.clearInterval(boucle);
      revoirs.delete(revoir);
      try {
        lecteur.current?.destroy?.();
      } catch {
        /* (déjà parti) */
      }
      lecteur.current = null;
      setPret(false);
      setMuet(true);
      ici.replaceChildren();
    };
  }, [visible, e.youtube]); // eslint-disable-line react-hooks/exhaustive-deps

  const son = () => {
    const l = lecteur.current;
    if (!l) return;
    if (muet) l.unMute?.();
    else l.mute?.();
    setMuet(!muet);
  };

  return (
    <div ref={cadre} className={`pcx${e.haut ? " haut" : ""}`} style={{ ["--pcx-vignette" as string]: `url(${vignetteYouTube(e.youtube)})` }}>
      <div className="pcx-ecran">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pcx-vignette" src={vignetteYouTube(e.youtube)} alt={alt ?? (e.titre || "La vidéo du jour")} loading="lazy" />
        <div ref={hote} className={`pcx-lecteur${pret ? " pret" : ""}`} />
        <button type="button" className="pcx-son" onClick={son} aria-label={muet ? "Mettre le son" : "Couper le son"}>
          {muet ? "🔇" : "🔊"}
        </button>
      </div>
      <span className="pcx-titre">📺 {e.titre || "La vidéo du jour"}</span>
      <span className="pcx-temps">
        🔁 {minuteSeconde(e.debut)} → {minuteSeconde(e.debut + EXTRAIT_S)}
      </span>
      {children}
    </div>
  );
}

/** Les vidéos du jour (celles de son fil de Découvrir, sans les vidéos de figurines). */
export function useVideosDuJour(ouvert: boolean): { cartes: CarteVideo[] | null; panne: string } {
  const [cartes, setCartes] = useState<CarteVideo[] | null>(null);
  const [panne, setPanne] = useState("");
  useEffect(() => {
    if (!ouvert || cartes) return;
    let fini = false;
    fetch("/api/direct/fil-videos", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { fil?: FilVideos }) => {
        if (fini) return;
        const c = (j.fil?.cartes ?? []).filter((x) => !x.figurine && /^[\w-]{11}$/.test(x.id));
        setCartes(c);
        if (!c.length) setPanne(P.aucune);
      })
      .catch(() => !fini && setPanne(P.aucune));
    return () => {
      fini = true;
    };
  }, [ouvert, cartes]);
  return { cartes, panne };
}

/** Le moment de départ proposé : vers le tiers de la vidéo (souvent après l'introduction). */
export function extraitDe(c: CarteVideo): Extrait {
  const duree = Math.max(0, Math.floor(c.duree || 0));
  const max = Math.max(0, duree - EXTRAIT_S);
  return { youtube: c.id, titre: c.titre.slice(0, 90), debut: Math.min(max, Math.floor(duree / 3)), duree, ...(c.hauteur ? { haut: true as const } : {}) };
}

/** La rangée des vidéos du jour : une vignette et son titre. */
export function ChoisirLaVideo({ cartes, choisie, onChoix }: { cartes: CarteVideo[]; choisie: string; onChoix: (c: CarteVideo) => void }) {
  return (
    <div className="pcx-videos" role="radiogroup" aria-label="La vidéo du jour">
      {cartes.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={choisie === c.id} className={`pcx-video${choisie === c.id ? " on" : ""}`} onClick={() => onChoix(c)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={vignetteYouTube(c.id)} alt="" loading="lazy" />
          <span>{c.titre}</span>
        </button>
      ))}
    </div>
  );
}

/** « Le moment que tu commentes » : la frise de la vidéo, la fenêtre de 6 s, ◀ 1 s, ▶ Revoir, 1 s ▶. */
export function ChoisirLeMoment({ e, onDebut }: { e: Extrait; onDebut: (s: number) => void }) {
  const max = Math.max(0, (e.duree || e.debut + EXTRAIT_S) - EXTRAIT_S);
  const aller = (s: number) => onDebut(Math.max(0, Math.min(max, Math.round(s))));
  return (
    <div className="pcx-moment">
      <div className="pcx-moment-tete">
        <strong>{P.moment}</strong>
        <span>{P.auPlus}</span>
      </div>
      <input
        type="range"
        className="pcx-frise"
        min={0}
        max={max}
        step={1}
        value={e.debut}
        aria-label={P.moment}
        aria-valuetext={`${minuteSeconde(e.debut)} à ${minuteSeconde(e.debut + EXTRAIT_S)}`}
        onChange={(x) => aller(Number(x.target.value))}
        style={{ ["--pcx-part" as string]: max ? `${(e.debut / max) * 100}%` : "0%" }}
      />
      <div className="pcx-boutons">
        <button type="button" onClick={() => aller(e.debut - 1)} disabled={e.debut <= 0}>
          {P.avant}
        </button>
        <button type="button" className="pcx-revoir" onClick={revoirLeMoment}>
          {P.revoir}
        </button>
        <button type="button" onClick={() => aller(e.debut + 1)} disabled={e.debut >= max}>
          {P.apres}
        </button>
      </div>
      <p className="pcm-aide">{P.aide}</p>
    </div>
  );
}

export const STYLES_EXTRAIT = `
.pcx{position:relative;width:100%;aspect-ratio:4 / 5;border-radius:18px;overflow:hidden;background:#111}
.pcx::before{content:"";position:absolute;inset:0;border-radius:18px;background:var(--pcx-vignette) center / cover no-repeat;filter:blur(18px) brightness(.55);transform:scale(1.02)}
.pcx-ecran{position:absolute;left:4%;right:4%;top:11%;aspect-ratio:16 / 9;border-radius:14px;overflow:hidden;background:#000;box-shadow:0 10px 26px rgba(0,0,0,.45)}
.pcx.haut .pcx-ecran{left:50%;right:auto;top:10%;height:60%;aspect-ratio:9 / 16;transform:translateX(-50%)}
.pcx-vignette{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pcx-lecteur{position:absolute;inset:0;opacity:0;transition:opacity .3s;pointer-events:none}
.pcx-lecteur.pret{opacity:1}
.pcx-lecteur iframe{width:100%;height:100%;border:0;display:block}
.pcx-son{position:absolute;right:6px;bottom:6px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:16px;cursor:pointer;z-index:1}
.pcx-titre,.pcx-temps{position:absolute;top:2.5%;max-width:62%;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:1}
.pcx-titre{left:3%}
.pcx-temps{right:3%;max-width:34%}
.pcx-videos{display:flex;gap:8px;overflow-x:auto;padding:2px;scrollbar-width:none}
.pcx-videos::-webkit-scrollbar{display:none}
.pcx-video{flex:none;width:132px;display:flex;flex-direction:column;gap:4px;padding:0;border:2px solid transparent;border-radius:12px;background:rgba(255,255,255,.06);color:#fff;font:inherit;cursor:pointer;text-align:left;overflow:hidden}
.pcx-video img{width:100%;aspect-ratio:16 / 9;object-fit:cover;display:block}
.pcx-video span{font-size:12px;line-height:1.25;padding:0 7px 6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pcx-video.on{border-color:#ff5fa8}
.pcx-moment{display:flex;flex-direction:column;gap:6px}
.pcx-moment-tete{display:flex;align-items:baseline;gap:8px}
.pcx-moment-tete strong{flex:1;font-size:14px}
.pcx-moment-tete span{font-size:12px;opacity:.7}
.pcx-frise{width:100%;height:30px;margin:0;-webkit-appearance:none;appearance:none;border-radius:8px;background:repeating-linear-gradient(90deg,#261b16 0 6px,#1c1411 6px 8px);cursor:pointer}
.pcx-frise::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:34px;height:30px;border-radius:6px;border:3px solid #f5a23a;background:rgba(245,162,58,.3)}
.pcx-frise::-moz-range-thumb{width:28px;height:24px;border-radius:6px;border:3px solid #f5a23a;background:rgba(245,162,58,.3)}
.pcx-boutons{display:flex;gap:6px}
.pcx-boutons button{flex:1;height:40px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#fff;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.pcx-boutons .pcx-revoir{flex:1.4}
.pcx-boutons button:disabled{opacity:.4}
`;
