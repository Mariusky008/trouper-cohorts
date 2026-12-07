"use client";

/**
 * 🗳️ « ET TES POTES ? », À L'ÉCRAN (lot L3 — `src/lib/direct/potes-duel.ts` ; maquette validée le 5 décembre 2026,
 * https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1).
 *
 * - `PotesDesJoueurs` : aux deux joueurs seulement — « 🗳️ Et tes potes ? · 7 votes », la jauge (sans chiffre de côté),
 *   « 🔒 Fabiano et toi seuls voyez ce chiffre · jusqu'à demain 18 h 42 », « ↗ Partager encore » ; à la fin des 24 h,
 *   « 🏁 Les potes ont basculé chez Fabiano » à côté du verdict de la salle.
 * - `VerdictDesPotes` : à tous les autres, une fois le vote fermé — le verdict des potes, jamais le nombre.
 */
import { useEffect, useState } from "react";
import type { CoteDuel, DuelVu, SalleDuel } from "@/lib/direct/duel-eclair";
import { PHRASES_POTES as PP, jusquA, type PotesVus } from "@/lib/direct/potes-duel";

/** La jauge des potes : de « a » (à gauche) à « b » (à droite), sans chiffre. */
export function JaugePotes({ penche, a, b }: { penche: number; a: string; b: string }) {
  return (
    <div className="pt-jauge" data-jauge-potes={Math.round(50 + penche * 50)} aria-hidden="true">
      <span className="pt-curseur" style={{ left: `calc(${Math.round(50 + penche * 50)}% - 3px)` }} />
      <small className="pt-g">{a}</small>
      <small className="pt-d">{b}</small>
    </div>
  );
}

/** (l'heure, pour « jusqu'à … » : relue une fois par minute) */
function useMaintenant() {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setT(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

/** 🗳️ Aux deux joueurs : le compteur, la jauge, « ↗ Partager encore » ; puis le verdict des potes. */
export function PotesDesJoueurs({ duel, salle, onPartager }: { duel: DuelVu; salle: Pick<SalleDuel, "potes" | "resultat">; onPartager?: () => void }) {
  const maintenant = useMaintenant();
  const p = salle.potes;
  const b = duel.b;
  const moi: CoteDuel | null = duel.a.moi ? "a" : b?.moi ? "b" : null;
  if (!p || !b || !moi || typeof p.total !== "number") return null;
  const autre = moi === "a" ? b.prenom : duel.a.prenom;
  const nom = (c: CoteDuel) => (c === moi ? "Toi" : c === "a" ? duel.a.prenom : b.prenom);
  const chez = (c: CoteDuel) => (c === moi ? "toi" : c === "a" ? duel.a.prenom : b.prenom);
  const r = salle.resultat;
  return (
    <div className={`pt-bloc${p.ouvert ? "" : " ferme"}`} data-potes-joueurs={p.ouvert ? "ouvert" : "ferme"} data-potes-total={p.total}>
      <style>{STYLES_POTES}</style>
      {p.ouvert ? (
        <>
          <div className="pt-l1">
            <span data-compteur-potes>{PP.compteur(p.total)}</span>
            {onPartager && (
              <button type="button" className="pt-encore" data-partager-encore onClick={onPartager}>
                {PP.partagerEncore}
              </button>
            )}
          </div>
          <JaugePotes penche={p.penche ?? 0} a={nom("a")} b={nom("b")} />
          <small className="pt-doux">
            {PP.seuls(autre)} · {jusquA(p.jusqua, maintenant)}
          </small>
        </>
      ) : (
        <>
          <b className="pt-l1" data-potes-verdict={p.bascule ?? "egal"}>
            {p.bascule && p.bascule !== "egal" ? PP.basculeChez(chez(p.bascule)) : PP.partages}
          </b>
          <small className="pt-doux">
            {PP.votes(p.total)} · {PP.seuls(autre)}
          </small>
          {r && (
            <div className="pt-deux">
              <span>
                {PP.laSalle}
                <small>{r.bascule === "egal" ? PP.egal : PP.chez(chez(r.bascule))}</small>
              </span>
              <span>
                {PP.lesPotes}
                <small>{!p.bascule || p.bascule === "egal" ? PP.egal : PP.chez(chez(p.bascule))}</small>
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** 🗳️ À tous les autres, une fois le vote des potes fermé : leur verdict, sans le nombre. */
export function VerdictDesPotes({ duel, potes }: { duel: DuelVu; potes: PotesVus | undefined }) {
  if (!potes || potes.ouvert || !potes.bascule || typeof potes.total === "number") return null;
  const prenom = potes.bascule === "a" ? duel.a.prenom : potes.bascule === "b" ? (duel.b?.prenom ?? "") : "";
  return (
    <p className="pt-verdict" data-verdict-potes={potes.bascule}>
      <style>{STYLES_POTES}</style>
      {prenom ? PP.basculeChez(prenom) : PP.partages}
    </p>
  );
}

export const STYLES_POTES = `
.pt-bloc{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:18px;background:#1a1310;border:1.5px solid #f5a23a;color:#fff4e6;text-align:left}
.pt-l1{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:900}
.pt-l1 span{flex:1;min-width:0}
.pt-encore{flex:none;min-height:34px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,196,140,.16);background:#261b16;color:#fff4e6;font:inherit;font-size:11.5px;font-weight:700;white-space:nowrap;cursor:pointer}
.pt-jauge{position:relative;height:16px;margin:4px 0 18px;border-radius:999px;background:linear-gradient(90deg,#ff2e9a,#ff8fcb 45%,#a9c1ff 55%,#7aa2ff);border:2px solid #3a2c25}
.pt-curseur{position:absolute;top:-5px;width:6px;height:22px;border-radius:3px;background:#fff;box-shadow:0 0 8px #fff;transition:left .6s}
.pt-jauge small{position:absolute;top:16px;font-size:10.5px;font-weight:800}
.pt-jauge .pt-g{left:0;color:#ff8fcb}
.pt-jauge .pt-d{right:0;color:#7aa2ff}
.pt-doux{font-size:11.5px;color:#cdb8a4;line-height:1.35}
.pt-deux{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
.pt-deux span{display:flex;flex-direction:column;padding:7px 9px;border-radius:12px;background:#261b16;font-size:12px;font-weight:800;line-height:1.25}
.pt-deux span small{font-size:10.5px;color:#cdb8a4;font-weight:600}
.pt-verdict{margin:0;font-size:13px;font-weight:800;color:#f6b54b}
`;
