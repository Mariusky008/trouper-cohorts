"use client";

/**
 * 🎭 L'ONGLET « FIGURINES » DE DÉCOUVRIR (lot F2 ; `docs/univers/fil-figurines.md` ; le serveur :
 * `lib/direct/videos-figurines-serveur.ts`).
 *
 * Les vidéos de figurines de sa maison, d'aujourd'hui et d'hier, les plus récentes d'abord : une par écran, on glisse pour
 * la suivante. La liste est lue UNE fois (`chargerVideosFigurines`, en haut du fil), jamais en boucle.
 *
 * - La vidéo ne se télécharge qu'à l'écran (`preload="none"`, sa vignette en attendant) : chaque vidéo regardée sort du
 *   stockage de Supabase, c'est ce qui coûte.
 * - Elle part sans le son ; un toucher le met, et il reste pour la visite (la règle du fil, `fil-videos.md`). Un toucher sur
 *   la vidéo, ensuite, la met en pause.
 * - La sienne : « Effacer » (deux touchers).
 */
import { useEffect, useRef, useState } from "react";
import type { VideoFigurine } from "@/lib/direct/videos-figurines";

const ROUTE = "/api/direct/videos-figurines";
/** La page qui filme et publie (« ＋ Créer »). */
export const ADRESSE_CREER_VIDEO = "/collection/creer-video";

/** Les vidéos de figurines de sa maison ; `[]` : aucune, ou pas encore ouvert (la table), ou une panne. */
export async function chargerVideosFigurines(): Promise<VideoFigurine[]> {
  try {
    const r = await fetch(ROUTE, { cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as {
      videos?: VideoFigurine[];
    };
    return Array.isArray(j.videos) ? j.videos : [];
  } catch {
    return [];
  }
}

/** (le son, une fois mis, reste pour la visite) */
let sonMis = false;

const ilYA = (le: number) => {
  const m = Math.max(0, Math.round((Date.now() - le) / 60_000));
  if (m < 1) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : "hier";
};

export function FilFigurines({
  videos,
  onEffacee,
}: {
  videos: VideoFigurine[];
  onEffacee: (id: string) => void;
}) {
  return (
    <div className="ff" data-fil-figurines>
      {videos.map((v) => (
        <CarteFigurine key={v.id} v={v} onEffacee={() => onEffacee(v.id)} />
      ))}
      <div className="ff-fin">
        <p>C’est tout pour aujourd’hui.</p>
        <a className="fv-bouton ff-creer-grand" href={ADRESSE_CREER_VIDEO}>
          ＋ Créer ma vidéo
        </a>
      </div>
    </div>
  );
}

function CarteFigurine({
  v,
  onEffacee,
}: {
  v: VideoFigurine;
  onEffacee: () => void;
}) {
  const carte = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [aLEcran, setALEcran] = useState(false);
  // (une fois venue à l'écran, elle garde sa source : on ne la retélécharge pas en revenant)
  const [chargee, setChargee] = useState(false);
  const [pause, setPause] = useState(false);
  const [son, setSon] = useState(sonMis);
  const [effacer, setEffacer] = useState<"" | "demande" | "en-cours" | "rate">(
    "",
  );

  // (à l'écran, elle joue ; ailleurs, elle s'arrête)
  useEffect(() => {
    const c = carte.current;
    if (!c || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        const oui = e.isIntersecting && e.intersectionRatio >= 0.6;
        setALEcran(oui);
        if (oui) setChargee(true);
      },
      { threshold: [0, 0.6, 1] },
    );
    io.observe(c);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.muted = !son;
    if (aLEcran && !pause) void el.play().catch(() => undefined);
    else el.pause();
  }, [aLEcran, pause, son]);

  const toucher = () => {
    if (!son) {
      sonMis = true;
      setSon(true);
      setPause(false);
      return;
    }
    setPause((p) => !p);
  };
  const lEffacer = async () => {
    if (effacer !== "demande") return setEffacer("demande");
    setEffacer("en-cours");
    try {
      const r = await fetch(ROUTE, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "effacer", id: v.id }),
      });
      if (!r.ok) throw new Error("effacer");
      onEffacee();
    } catch {
      setEffacer("rate");
    }
  };

  return (
    <article className="ff-carte" ref={carte} data-video-figurine={v.id}>
      <video
        ref={video}
        className="ff-video"
        src={chargee ? v.url : undefined}
        poster={v.vignette}
        preload="none"
        playsInline
        loop
        muted
        aria-label={`La vidéo de ${v.prenom}`}
        onClick={toucher}
      />
      <div className="ff-voile" aria-hidden="true" />
      {!son && aLEcran && (
        <button type="button" className="ff-son" onClick={toucher}>
          🔇 Touche pour le son
        </button>
      )}
      {son && pause && (
        <button
          type="button"
          className="ff-pause"
          onClick={toucher}
          aria-label="Reprendre"
        >
          ▶
        </button>
      )}
      <div className="ff-auteur">
        <div className="ff-qui">
          {v.tete ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.tete} alt="" className="ff-tete" />
          ) : (
            <span className="ff-tete ff-tete-vide" aria-hidden="true">
              🎭
            </span>
          )}
          <b>{v.moi ? "Toi" : v.prenom}</b>
          <small>· {ilYA(v.le)}</small>
        </div>
        {v.question && <p className="ff-question">« {v.question} »</p>}
        {v.moi && (
          <button
            type="button"
            className="ff-effacer"
            onClick={() => void lEffacer()}
            disabled={effacer === "en-cours"}
          >
            {effacer === "demande"
              ? "Effacer ? Touche encore"
              : effacer === "en-cours"
                ? "…"
                : effacer === "rate"
                  ? "Pas effacée : réessaie"
                  : "🗑 Effacer"}
          </button>
        )}
      </div>
    </article>
  );
}

export const STYLES_FIL_FIGURINES = `
.fv-barre{position:sticky;top:0;z-index:5;background:linear-gradient(#0B0409 85%,rgba(11,4,9,0))}
.fv-barre .fv-filtres{position:static;background:none}
.fv-onglets{display:flex;align-items:center;gap:6px;padding:6px 12px 0}
.fv-onglets>button{min-height:40px;padding:0 10px;border:0;border-bottom:2px solid transparent;background:none;color:rgba(251,243,234,.65);font:inherit;font-size:15px;font-weight:900;cursor:pointer}
.fv-onglets>button[aria-pressed="true"]{color:#FBF3EA;border-color:#FBF3EA}
.fv-creer{margin-left:auto;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:#FF2E9A;color:#fff;font-size:14px;font-weight:900;text-decoration:none;white-space:nowrap}
.fv.fv-figurines{scroll-snap-type:y mandatory}
.ff{display:flex;flex-direction:column;gap:12px;padding:8px 12px 0}
.ff-carte{position:relative;scroll-snap-align:start;scroll-margin-top:56px;height:calc(100dvh - 240px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:360px;border-radius:22px;overflow:hidden;background:#000}
.ff-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}
.ff-voile{position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(0,0,0,.75));pointer-events:none}
.ff-son{position:absolute;top:12px;left:50%;transform:translateX(-50%);min-height:40px;padding:0 14px;border:0;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.ff-pause{position:absolute;top:50%;left:50%;width:72px;height:72px;margin:-36px 0 0 -36px;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:28px;cursor:pointer}
.ff-auteur{position:absolute;left:14px;right:14px;bottom:14px;display:flex;flex-direction:column;gap:6px;pointer-events:none}
.ff-auteur button{pointer-events:auto}
.ff-qui{display:flex;align-items:center;gap:8px;font-size:16px}
.ff-qui small{color:rgba(251,243,234,.75);font-size:13px}
.ff-tete{width:36px;height:36px;border-radius:50%;object-fit:cover;object-position:top;background:#2b1327;border:2px solid #fff;flex:none}
.ff-tete-vide{display:grid;place-items:center;font-size:18px}
.ff-question{margin:0;font-size:15px;font-weight:700;line-height:1.3}
.ff-effacer{align-self:flex-start;min-height:36px;padding:0 12px;border:0;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.ff-fin{display:flex;flex-direction:column;align-items:center;gap:12px;padding:28px 16px 8px;text-align:center;color:#C9AFC0}
.ff-fin p{margin:0;font-weight:800}
.ff-creer-grand{display:inline-flex;align-items:center;justify-content:center;padding:0 20px;text-decoration:none}
`;
