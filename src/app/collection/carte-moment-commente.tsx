"use client";

/**
 * 🃏 LA CARTE DU MOMENT COMMENTÉ, DANS LE FIL (maquette validée le 9 décembre 2026,
 * https://claude.ai/artifact/UetjtRK7KBaZWxRHr21UWm ; `MOMENTS_COMMENTES` dans `lib/direct/commentaires.ts`).
 *
 * « Marius a commenté un moment · 1:14 » : la vidéo figée à sa seconde (sa vignette), sa figurine et sa bulle, ses gags.
 * « ▶ Voir le moment » : la vidéo, dans le fil, qui repart trois secondes avant — sa figurine y surgit à sa seconde.
 * « 😂 Réagir » : la vidéo, là où l'on réagit. Lues une fois à l'ouverture du fil (`?commentaires=1`), jamais en boucle.
 */
import { PHRASES_MOMENTS_COMMENTES as P, REACTIONS_COMMENTAIRE, type MomentCommente } from "@/lib/direct/commentaires";
import { gagDe } from "@/lib/direct/gags";
import { vignetteYouTube } from "@/lib/direct/tele";

const ROUTE = "/api/direct/fil-videos";

/** (les moments commentés de ma maison, une seule lecture ; rien en cas de panne : pas de carte) */
export async function chargerMomentsCommentes(): Promise<MomentCommente[]> {
  try {
    const r = await fetch(`${ROUTE}?commentaires=1`, { cache: "no-store" });
    if (!r.ok) return [];
    const j = (await r.json()) as { moments?: MomentCommente[] };
    return Array.isArray(j.moments) ? j.moments : [];
  } catch {
    return [];
  }
}

/** Les moments glissés dans une liste : une carte après la `apres`-ième, puis toutes les `toutesLes`. */
export function glisserLesMoments<T>(l: readonly T[], moments: readonly MomentCommente[], compte: (x: T) => boolean, o: { apres: number; toutesLes: number }): (T | { sorte: "moment"; m: MomentCommente })[] {
  if (!moments.length) return [...l];
  const out: (T | { sorte: "moment"; m: MomentCommente })[] = [];
  let n = 0;
  let k = 0;
  for (const x of l) {
    out.push(x);
    if (!compte(x)) continue;
    n++;
    if (k < moments.length && n >= o.apres && (n - o.apres) % o.toutesLes === 0) out.push({ sorte: "moment", m: moments[k++] });
  }
  return out;
}

export function CarteMomentCommente({ m, titre, onVoir, onReagir }: { m: MomentCommente; titre: string; onVoir: () => void; onReagir: () => void }) {
  const reaction = REACTIONS_COMMENTAIRE.find((r) => r.cle === m.reaction)?.e;
  const gags = m.gags.map((g) => gagDe(g)?.e).filter(Boolean) as string[];
  const bulle = m.sorte === "voix" ? (m.texte || P.voix(m.duree ?? 1)) : m.texte;
  return (
    <article className="mcm" data-moment-commente={`${m.video}.${m.q}`}>
      <p className="mcm-qui">
        <span className="mcm-initiale" aria-hidden="true">
          {[...(m.moi ? "Toi" : m.prenom)][0] ?? "?"}
        </span>
        {m.sorte === "reaction" ? P.quiReaction(m.prenom, m.moi, m.t) : P.qui(m.prenom, m.moi, m.t)}
      </p>
      <button type="button" className="mcm-scene" onClick={onVoir} aria-label={P.voir}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="mcm-fond" src={vignetteYouTube(m.video)} alt="" loading="lazy" />
        <span className="mcm-fige">{P.fige(m.t)}</span>
        {m.figurine ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="mcm-figurine" src={m.figurine} alt="" loading="lazy" />
        ) : (
          <span className="mcm-figurine mcm-sans" aria-hidden="true">
            🎭
          </span>
        )}
        {reaction && (
          <span className="mcm-reaction" aria-hidden="true">
            {reaction}
          </span>
        )}
        {bulle && <span className="mcm-bulle">{bulle}</span>}
        {gags.length > 0 && (
          <span className="mcm-gags" aria-hidden="true">
            {gags.join(" ")}
          </span>
        )}
      </button>
      {titre && <p className="mcm-titre">{titre}</p>}
      <div className="mcm-boutons">
        <button type="button" className="mcm-voir" onClick={onVoir} data-moment-voir>
          {P.voir}
        </button>
        <button type="button" className="mcm-reagir" onClick={onReagir} data-moment-reagir>
          {P.reagir}
        </button>
      </div>
    </article>
  );
}

export const STYLES_MOMENT_COMMENTE = `
.mcm{margin:12px 10px;border-radius:20px;overflow:hidden;background:#24180f;border:2px solid #FFC23D;box-shadow:0 12px 30px rgba(255,194,61,.16);color:#FFF4E6}
.mcm-qui{margin:0;padding:10px 12px;display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;color:#FFC23D}
.mcm-initiale{flex:none;width:26px;height:26px;border-radius:50%;background:#FFC23D;color:#120c09;display:grid;place-items:center;font-size:13px;font-weight:900}
.mcm-scene{position:relative;display:block;width:100%;aspect-ratio:4/3;max-height:340px;padding:0;border:0;background:#120c09;cursor:pointer;overflow:hidden;font:inherit;color:inherit;text-align:left}
.mcm-fond{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.62)}
.mcm-fige{position:absolute;top:10px;left:10px;padding:4px 9px;border-radius:999px;background:rgba(0,0,0,.62);font-size:12px;font-weight:800}
.mcm-figurine{position:absolute;left:6%;bottom:0;height:78%;width:auto;max-width:44%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.mcm-sans{display:grid;place-items:end center;font-size:72px;width:40%}
.mcm-reaction{position:absolute;left:30%;top:22%;font-size:34px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}
.mcm-bulle{position:absolute;left:46%;right:12px;top:24%;padding:11px 13px;border-radius:22px 22px 22px 6px;background:#FFF4E6;color:#1b0a17;font-weight:900;font-size:16px;line-height:1.25;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.mcm-gags{position:absolute;right:14px;bottom:12px;font-size:22px;letter-spacing:4px}
.mcm-titre{margin:10px 12px 2px;font-size:14px;font-weight:800;line-height:1.3}
.mcm-boutons{display:flex;gap:8px;padding:8px 12px 12px}
.mcm-voir{flex:1;min-height:46px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:15px;cursor:pointer}
.mcm-reagir{min-height:46px;padding:0 16px;border:0;border-radius:999px;background:#2c1f15;color:#FFF4E6;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.mcm-voir:active,.mcm-reagir:active,.mcm-scene:active{transform:scale(.97)}
`;
