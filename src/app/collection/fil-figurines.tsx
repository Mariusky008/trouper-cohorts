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

export function FilFigurines({ videos, vers, onChange }: { videos: VideoFigurine[]; vers?: string | null; onChange: (efface?: string) => void }) {
  // (🔔 une notification « t'a répondu en vidéo » : l'onglet s'ouvre sur cette conversation)
  useEffect(() => {
    if (!vers) return;
    document.querySelector(`[data-video-figurine="${CSS.escape(vers)}"]`)?.scrollIntoView({ block: "start" });
  }, [vers]);
  return (
    <div className="ff" data-fil-figurines>
      {videos.map((v) => (
        <CarteFigurine key={v.id} v={v} onChange={onChange} />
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

/**
 * Une conversation : sa première vidéo, puis ses réponses en vidéo à la suite (lot F3), comme les épisodes d'une série —
 * les petits traits en haut disent où on en est ; à la fin de la dernière, on revient à la première.
 */
function CarteFigurine({ v, onChange }: { v: VideoFigurine; onChange: (efface?: string) => void }) {
  const suite = [v, ...(v.reponses ?? [])];
  const carte = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [n, setN] = useState(0);
  const ici = suite[Math.min(n, suite.length - 1)];
  const [aLEcran, setALEcran] = useState(false);
  // (une fois venue à l'écran, elle garde sa source : on ne la retélécharge pas en revenant)
  const [chargee, setChargee] = useState(false);
  const [pause, setPause] = useState(false);
  const [son, setSon] = useState(sonMis);
  const [part, setPart] = useState(0);
  const [effacer, setEffacer] = useState<"" | "demande" | "en-cours" | "rate">("");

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
  }, [aLEcran, pause, son, n, chargee]);

  const toucher = () => {
    if (!son) {
      sonMis = true;
      setSon(true);
      setPause(false);
      return;
    }
    setPause((p) => !p);
  };
  const aller = (k: number) => {
    setN(((k % suite.length) + suite.length) % suite.length);
    setPart(0);
    setPause(false);
    setEffacer("");
  };
  const lEffacer = async () => {
    if (effacer !== "demande") return setEffacer("demande");
    setEffacer("en-cours");
    try {
      const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "effacer", id: ici.id }) });
      if (!r.ok) throw new Error("effacer");
      setN(0);
      onChange(ici.id);
    } catch {
      setEffacer("rate");
    }
  };
  // (on répond à la dernière de la conversation : la réponse se colle au bout)
  const repondre = `${ADRESSE_CREER_VIDEO}?reponse=${encodeURIComponent(suite[suite.length - 1].id)}`;
  const reste = suite.length - 1 - n;

  return (
    <article className="ff-carte" ref={carte} data-video-figurine={v.id}>
      <video
        key={ici.id}
        ref={video}
        className="ff-video"
        src={chargee ? ici.url : undefined}
        poster={ici.vignette}
        preload="none"
        playsInline
        loop={suite.length === 1}
        muted
        aria-label={`La vidéo de ${ici.prenom}`}
        onClick={toucher}
        onTimeUpdate={(e) => {
          const d = e.currentTarget.duration || ici.duree;
          if (d > 0) setPart(e.currentTarget.currentTime / d);
        }}
        onEnded={() => aller(n + 1)}
      />
      <div className="ff-voile" aria-hidden="true" />
      {suite.length > 1 && (
        <div className="ff-traits" aria-hidden="true">
          {suite.map((x, k) => (
            <i key={x.id}>
              <b style={{ width: `${k < n ? 100 : k === n ? Math.round(part * 100) : 0}%` }} />
            </i>
          ))}
        </div>
      )}
      {!son && aLEcran && (
        <button type="button" className="ff-son" onClick={toucher}>
          🔇 Touche pour le son
        </button>
      )}
      {son && pause && (
        <button type="button" className="ff-pause" onClick={toucher} aria-label="Reprendre">
          ▶
        </button>
      )}
      <div className="ff-droite">
        <a href={repondre} className="ff-rond" data-repondre-video>
          <i>↩</i>Répondre
        </a>
      </div>
      <div className="ff-auteur">
        <div className="ff-qui">
          {ici.tete ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ici.tete} alt="" className="ff-tete" />
          ) : (
            <span className="ff-tete ff-tete-vide" aria-hidden="true">
              🎭
            </span>
          )}
          <b>{ici.moi ? "Toi" : ici.prenom}</b>
          <small>
            {n > 0 ? `· ↩ répond à ${suite[n - 1].moi ? "toi" : suite[n - 1].prenom} ` : ""}· {ilYA(ici.le)}
          </small>
        </div>
        {n === 0 && ici.question && <p className="ff-question">« {ici.question} »</p>}
        <div className="ff-ligne">
          {reste > 0 && (
            <button type="button" className="ff-petit" onClick={() => aller(n + 1)} data-reponses-video>
              ↓ {reste === 1 ? "1 réponse en vidéo" : `${reste} réponses en vidéo`}
            </button>
          )}
          {n > 0 && reste === 0 && (
            <button type="button" className="ff-petit" onClick={() => aller(0)}>
              ↑ Depuis le début
            </button>
          )}
          {ici.moi && (
            <button type="button" className="ff-petit" onClick={() => void lEffacer()} disabled={effacer === "en-cours"}>
              {effacer === "demande" ? "Effacer ? Touche encore" : effacer === "en-cours" ? "…" : effacer === "rate" ? "Pas effacée : réessaie" : "🗑 Effacer"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * 🎭 (lot F4) Une vidéo de figurine glissée dans le fil des vidéos du jour, au début (tant que l'onglet a peu de vidéos) :
 * sa vignette, l'étiquette ambre, l'auteur et sa question ; « ▶ Voir les figurines » ouvre l'onglet sur elle. Rien ne se
 * télécharge d'autre que la vignette.
 */
export function FigurineDansLeFil({ v, onVoir }: { v: VideoFigurine; onVoir: () => void }) {
  const n = v.reponses?.length ?? 0;
  return (
    <article className="ff-glissee" data-figurine-glissee={v.id}>
      <button type="button" className="ff-glissee-image" onClick={onVoir} aria-label={`Voir la vidéo de ${v.prenom}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.vignette} alt="" loading="lazy" />
      </button>
      <span className="ff-etiquette">🎭 Une figurine de ta maison</span>
      <div className="ff-glissee-bas">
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
        <div className="ff-ligne">
          <button type="button" className="fv-bouton ff-voir" onClick={onVoir}>
            ▶ Voir les figurines
          </button>
          {n > 0 && <span className="ff-petit ff-info">↓ {n === 1 ? "1 réponse" : `${n} réponses`}</span>}
        </div>
      </div>
    </article>
  );
}

export const STYLES_FIL_FIGURINES = `
.fv-creer{flex:none;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:#FF2E9A;color:#fff;font-size:13.5px;font-weight:900;text-decoration:none;white-space:nowrap}
.fv.fv-figurines{scroll-snap-type:y mandatory}
.ff{display:flex;flex-direction:column;gap:12px;padding:8px 12px 0}
.ff-carte{position:relative;scroll-snap-align:start;scroll-margin-top:56px;height:calc(100dvh - 240px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:360px;border-radius:22px;overflow:hidden;background:#000}
.ff-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}
.ff-voile{position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(0,0,0,.75));pointer-events:none}
.ff-son{position:absolute;top:12px;left:50%;transform:translateX(-50%);min-height:40px;padding:0 14px;border:0;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.ff-pause{position:absolute;top:50%;left:50%;width:72px;height:72px;margin:-36px 0 0 -36px;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:28px;cursor:pointer}
.ff-auteur{position:absolute;left:14px;right:74px;bottom:14px;display:flex;flex-direction:column;gap:6px;pointer-events:none}
.ff-auteur button{pointer-events:auto}
.ff-qui{display:flex;align-items:center;gap:8px;font-size:16px}
.ff-qui small{color:rgba(251,243,234,.75);font-size:13px}
.ff-tete{width:36px;height:36px;border-radius:50%;object-fit:cover;object-position:top;background:#2b1327;border:2px solid #fff;flex:none}
.ff-tete-vide{display:grid;place-items:center;font-size:18px}
.ff-question{margin:0;font-size:15px;font-weight:700;line-height:1.3}
.ff-ligne{display:flex;flex-wrap:wrap;gap:6px}
.ff-petit{min-height:36px;padding:0 12px;border:0;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer;backdrop-filter:blur(6px)}
.ff-traits{position:absolute;top:8px;left:12px;right:12px;display:flex;gap:4px}
.ff-traits i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35);overflow:hidden}
.ff-traits b{display:block;height:100%;background:#fff}
.ff-droite{position:absolute;right:10px;bottom:120px;display:flex;flex-direction:column;gap:14px}
.ff-rond{display:flex;flex-direction:column;align-items:center;gap:2px;color:#fff;font-size:11px;font-weight:700;text-decoration:none}
.ff-rond i{font-style:normal;font-size:22px;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.5)}
.ff-glissee{position:relative;margin:0 12px 12px;height:min(440px,70dvh);border-radius:22px;overflow:hidden;background:#000}
.ff-glissee-image{position:absolute;inset:0;padding:0;border:0;background:none;cursor:pointer}
.ff-glissee-image img{width:100%;height:100%;object-fit:cover;display:block}
.ff-etiquette{position:absolute;left:10px;top:10px;background:#F2C46B;color:#1a0812;font-size:12px;font-weight:900;border-radius:999px;padding:4px 10px;pointer-events:none}
.ff-glissee-bas{position:absolute;left:0;right:0;bottom:0;padding:48px 14px 14px;display:flex;flex-direction:column;gap:8px;background:linear-gradient(transparent,rgba(0,0,0,.85));pointer-events:none}
.ff-glissee-bas button{pointer-events:auto}
.ff-voir{padding:0 18px}
.ff-info{display:inline-flex;align-items:center}
.ff-fin{display:flex;flex-direction:column;align-items:center;gap:12px;padding:28px 16px 8px;text-align:center;color:#C9AFC0}
.ff-fin p{margin:0;font-weight:800}
.ff-creer-grand{display:inline-flex;align-items:center;justify-content:center;padding:0 20px;text-decoration:none}
`;
