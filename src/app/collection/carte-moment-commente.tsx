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

export { STYLES_MOMENT_COMMENTE } from "./fil-videos-styles";
