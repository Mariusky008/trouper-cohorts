"use client";

/**
 * 🎬 LA PAGE DU MOMENT QUI LE REJOUE (les grands moments, lot R4 ; `docs/univers/grands-moments.md`). En haut, la vidéo —
 * d'abord sa miniature et « ▶ Revoir le moment » ; un toucher : elle repart quatre secondes avant, avec le son. Dessous, la
 * figurine de celui qui l'a envoyé, assise ; à la seconde de sa réaction, elle prend la scène (son grand moment : la tête
 * de l'émotion, l'aura, la bulle, les émojis). YouTube ne répond pas (ou tarde) : la miniature
 * reste, et le moment se joue quand même.
 *
 * 📸 (« Mon Moment », lot M1, 29 novembre 2026) Un moment, pas la vidéo entière : elle s'arrête quatre secondes après sa
 * seconde, « ↻ Revoir » la rejoue, et la page passe à « Et toi, tu aurais réagi comment ? » (`et-toi.tsx`, prévenu par
 * l'événement `FIN_DU_MOMENT`).
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { chargerYouTube } from "@/app/univers/tele-duo";
import { GrandMoment } from "@/app/univers/salons/grand-moment";
import { GRAND_MOMENT, MOMENTS, type CleMoment } from "@/lib/direct/grands-moments";
import { MOMENT_PARTAGE as MP, PHRASES_MOMENT as P, minuteDuMoment } from "@/lib/direct/moment-partage";

type Lecteur = { getCurrentTime?: () => number; destroy?: () => void; playVideo?: () => void; pauseVideo?: () => void; unMute?: () => void; mute?: () => void };
const H = 300;
/** (📸 M1) l'événement de la fenêtre quand le moment s'est rejoué : « Et toi ? » s'allume */
export const FIN_DU_MOMENT = "clikme-moment-fini";

/**
 * (☀️ 30 novembre 2026, « Quoi de neuf ? » : la même scène pour une réaction du moment, sans moment envoyé) `miniature`,
 * `assise` et `figure` remplacent ce que la page du moment demande à son adresse ; `auto` : la lecture part tout de suite
 * (on vient de toucher la carte). (30 novembre 2026, le propriétaire : « il me faut appuyer sur play pour que la vidéo se
 * lance ») Un téléphone ne laisse partir seule qu'une vidéo muette : elle part muette, et « 🔊 Le son » le remet.
 */
export function RejouerLeMoment({
  id,
  video,
  t,
  e,
  mot,
  prenom,
  miniature,
  assise,
  figure: figureFournie,
  auto = false,
}: {
  id: string;
  video: { id: string; titre: string };
  t: number;
  e: CleMoment;
  mot: string;
  prenom: string;
  miniature?: string;
  assise?: (h: number) => ReactNode;
  figure?: (h: number) => ReactNode;
  auto?: boolean;
}) {
  const m = MOMENTS[e];
  const [phase, setPhase] = useState<"attente" | "lecture" | "moment" | "fini">(auto ? "lecture" : "attente");
  const [simple, setSimple] = useState(false);
  const [L, setL] = useState(0);
  // (📸 M1 : « ↻ Revoir » recommence la lecture)
  const [tour, setTour] = useState(0);
  // (partie seule, muette : « 🔊 Le son » ; la première fois seulement — « ↻ Revoir », touché, repart avec le son)
  const [muette, setMuette] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const tele = useRef<HTMLDivElement>(null);
  const lecteur = useRef<Lecteur | null>(null);
  const figure = `/api/direct/moment/${id}/figurine`;
  const minute = minuteDuMoment(t);
  const debut = Math.max(0, Math.floor(t) - MP.avant);

  useLayoutEffect(() => {
    const el = scene.current;
    if (!el) return;
    const mesurer = () => setL(el.clientWidth);
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // (la lecture : la vidéo trois secondes avant ; à sa seconde, son grand moment)
  useEffect(() => {
    if (phase !== "lecture") return;
    let fini = false;
    let attente = 0;
    let suivi = 0;
    let secours = 0;
    let joue = false;
    // (« ↻ Revoir » : l'ancien lecteur s'en va, un nouveau repart quatre secondes avant)
    try {
      lecteur.current?.destroy?.();
    } catch {
      /* (déjà parti) */
    }
    lecteur.current = null;
    const jouerLeMoment = () => {
      if (fini || joue) return;
      joue = true;
      window.clearTimeout(secours);
      setPhase("moment");
    };
    const sansYouTube = () => {
      setSimple(true);
      attente = window.setTimeout(jouerLeMoment, (t - debut) * 1000);
    };
    // (YouTube lent, ou la lecture bloquée : le moment se joue quand même, un peu après sa seconde)
    secours = window.setTimeout(() => {
      if (!lecteur.current?.getCurrentTime || Number(lecteur.current.getCurrentTime()) <= 0) setSimple(true);
      jouerLeMoment();
    }, (t - debut) * 1000 + 6000);
    chargerYouTube()
      .then((YT) => {
        if (fini || !tele.current) return;
        const cible = document.createElement("div");
        tele.current.replaceChildren(cible);
        lecteur.current = new YT.Player(cible, {
          videoId: video.id,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, start: debut, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, origin: window.location.origin, ...(auto && tour === 0 ? { mute: 1 } : {}) },
          events: {
            onReady: (x: { target?: Lecteur }) => {
              if (auto && tour === 0) {
                x.target?.mute?.();
                setMuette(true);
              } else x.target?.unMute?.();
              x.target?.playVideo?.();
              suivi = window.setInterval(() => {
                const ici = Number(lecteur.current?.getCurrentTime?.() ?? -1);
                if (ici >= t) {
                  window.clearInterval(suivi);
                  jouerLeMoment();
                }
              }, 150);
            },
            onError: () => !fini && sansYouTube(),
          },
        }) as Lecteur;
      })
      .catch(() => !fini && sansYouTube());
    return () => {
      fini = true;
      window.clearTimeout(attente);
      window.clearTimeout(secours);
      window.clearInterval(suivi);
    };
  }, [phase === "lecture" || phase === "attente" ? phase : "suite", video.id, t, debut, tour]); // eslint-disable-line react-hooks/exhaustive-deps

  // (son grand moment joué, la vidéo encore quatre secondes : elle s'arrête ; la légende « Léa a réagi à 0:42 »)
  useEffect(() => {
    if (phase !== "moment") return;
    const x = window.setTimeout(() => {
      try {
        lecteur.current?.pauseVideo?.();
      } catch {
        /* (le lecteur n'est plus là) */
      }
      setPhase("fini");
      window.dispatchEvent(new Event(FIN_DU_MOMENT));
    }, Math.max(GRAND_MOMENT.ms + 400, MP.apres * 1000));
    return () => window.clearTimeout(x);
  }, [phase]);

  useEffect(
    () => () => {
      try {
        lecteur.current?.destroy?.();
      } catch {
        /* (déjà parti) */
      }
    },
    [],
  );

  // (sa place, assise au milieu, en bas de la scène)
  const h = Math.round(H * 0.5);
  const de = { x: L / 2, y: H - 6, h };
  return (
    <div className="rm" data-rejouer={phase} style={{ ["--c" as string]: m.couleur } as React.CSSProperties}>
      <div className="rm-tele">
        {phase === "attente" || simple ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="rm-mini" src={miniature ?? `/api/direct/moment/${id}/miniature`} alt="" />
            {phase === "attente" && (
              <button type="button" className="rm-revoir" data-revoir onClick={() => setPhase("lecture")}>
                ▶ Revoir le moment
              </button>
            )}
            <span className="rm-heure">à {minute}</span>
          </>
        ) : null}
        <div ref={tele} className="rm-lecteur" hidden={phase === "attente" || simple} />
        {muette && !simple && phase !== "attente" && (
          <button
            type="button"
            className="rm-son"
            data-le-son
            onClick={() => {
              lecteur.current?.unMute?.();
              setMuette(false);
            }}
          >
            {P.leSon}
          </button>
        )}
        {phase === "fini" && (
          <button
            type="button"
            className="rm-revoir encore"
            data-revoir-encore
            onClick={() => {
              setSimple(false);
              setMuette(false);
              setTour((n) => n + 1);
              setPhase("lecture");
            }}
          >
            {P.revoirEncore}
          </button>
        )}
      </div>
      {video.titre && <p className="rm-titre">{video.titre}</p>}
      <div ref={scene} className={`rm-scene${phase === "moment" ? " en-moment" : ""}`} style={{ height: H }}>
        {assise ? (
          <span className="rm-fig" style={{ height: h, left: de.x, bottom: 6, opacity: phase === "moment" ? 0 : 1 }}>
            {assise(h)}
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="rm-fig" src={figure} alt={prenom} style={{ height: h, left: de.x, bottom: 6, opacity: phase === "moment" ? 0 : 1 }} />
        )}
        <small className="rm-qui" style={{ left: de.x }}>
          {prenom}
        </small>
        {phase === "moment" && L > 0 && (
          <GrandMoment
            id={id}
            m={m}
            L={L}
            H={H}
            // eslint-disable-next-line @next/next/no-img-element
            vedettes={[{ cle: "auteur", mot, de, figure: figureFournie ?? ((hh) => <img src={figure} alt="" style={{ height: hh }} />) }]}
          />
        )}
      </div>
      <p className="rm-legende">{phase === "fini" ? P.aReagi(prenom, minute) : phase === "attente" ? `${prenom} a réagi ici : revois-le avec son Mini-moi` : " "}</p>
      <style>{STYLES}</style>
    </div>
  );
}

const STYLES = `
.rm{width:100%;max-width:480px;display:flex;flex-direction:column;gap:8px}
.rm-tele{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:16px;overflow:hidden}
.rm-mini,.rm-lecteur{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.rm-lecteur iframe{width:100%;height:100%;border:0}
.rm-revoir{position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%);border:0;border-radius:999px;padding:12px 20px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:16px;box-shadow:0 10px 24px -8px #000;cursor:pointer}
.rm-son{position:absolute;z-index:2;right:10px;top:10px;min-height:38px;padding:0 14px;border:0;border-radius:999px;background:rgba(0,0,0,.66);color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer;backdrop-filter:blur(4px)}
.rm-revoir.encore{background:rgba(0,0,0,.62);border:2px solid rgba(255,255,255,.85);backdrop-filter:blur(4px)}
.rm-heure{position:absolute;left:10px;bottom:10px;padding:3px 10px;border-radius:9px;background:#FF2E9A;color:#fff;font-weight:800;font-size:13px}
.rm-titre{margin:0;font-size:13px;opacity:.75;text-align:left}
.rm-scene{position:relative;width:100%;border-radius:18px;overflow:hidden;background:radial-gradient(120% 80% at 50% 100%,#3a1633,#1f0a1b 70%)}
.rm-fig{position:absolute;transform:translateX(-50%);width:auto;max-width:none;transition:opacity .2s;filter:drop-shadow(0 8px 10px rgba(0,0,0,.5))}
.rm-qui{position:absolute;bottom:4px;transform:translateX(-50%);padding:1px 8px;border-radius:999px;background:rgba(0,0,0,.6);font-size:11px;font-weight:800}
.rm-legende{margin:0;min-height:1.3em;font-weight:700}
`;
