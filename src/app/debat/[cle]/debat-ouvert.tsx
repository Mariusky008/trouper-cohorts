"use client";

/**
 * ↗ (phase 3, lot E6) La page du débat, ouverte par le lien, sans compte : la vignette de l'épisode (un toucher, il se
 * joue), « Et toi, tu serais dans quelle tribune ? » (deux tribunes, des têtes sans nom ; sa silhouette s'y assoit), puis
 * « ✨ Créer ma figurine » et « ▶ Voir d'autres débats du jour ». Jamais de cul-de-sac.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PHRASES_DUEL as P, type CoteDuel, type SpectateurDuel } from "@/lib/direct/duel-eclair";
import { PHRASES_EPISODE as PE, dureeDeLEpisode, plansDeLEpisode } from "@/lib/direct/episode-duel";
import type { DebatPublic } from "@/lib/direct/duel-eclair-serveur";
import { EpisodeDuel } from "@/app/collection/episode-duel";
import { PHRASES_DUEL_DIRECT as PDD } from "@/lib/direct/duel-direct";

function Tetes({ l }: { l: SpectateurDuel[] }) {
  return (
    <span className="db-tetes" aria-hidden="true">
      {l.map((x) => (
        <i key={x.q} className={x.moi ? "moi" : ""} />
      ))}
    </span>
  );
}

export function DebatOuvert({ cle, depart, habitant }: { cle: string; depart: DebatPublic; habitant: boolean }) {
  const [d, setD] = useState(depart);
  const [ouvert, setOuvert] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  // (la page arrive complète du serveur ; ses boutons répondent une fois le script là)
  const racine = useRef<HTMLElement>(null);
  useEffect(() => { racine.current?.setAttribute("data-pret", "1"); }, []);
  const { duel, salle } = d;
  const b = duel.b!;
  const r = salle.resultat!;
  const prenom = (c: CoteDuel) => (c === "a" ? duel.a.prenom : b.prenom);
  const camp = (c: CoteDuel) => duel.camps[(c === "a" ? duel.a : b).camp - 1];
  const choisir = async (cote: CoteDuel) => {
    if (occupe) return;
    setOccupe(true);
    setNote("");
    const rep = await fetch(`/api/direct/debat/${encodeURIComponent(cle)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cote }) })
      .then(async (x) => ({ ok: x.ok, j: (await x.json().catch(() => ({}))) as { debat?: DebatPublic; error?: string } }))
      .catch(() => ({ ok: false, j: {} as { debat?: DebatPublic; error?: string } }));
    setOccupe(false);
    if (!rep.ok || !rep.j.debat) return setNote(rep.j.error ?? "Ça n’a pas marché. Réessaie.");
    setD(rep.j.debat);
  };
  return (
    <main className="db" data-debat-ouvert={duel.id} data-ma-tribune={d.mienne ?? ""} ref={racine} data-pret="0">
      <header className="db-haut">
        <b>ClikMe</b>
        <small>{P.debatDe(duel.a.prenom, b.prenom)}</small>
      </header>
      <button type="button" className="db-vignette" data-jouer-episode onClick={() => setOuvert(true)}>
        <i className="k k1" aria-hidden="true" />
        <i className="k k2" aria-hidden="true" />
        <i className="k k3" aria-hidden="true" />
        <i className="k k4" aria-hidden="true" />
        <strong>{duel.question}</strong>
        <span>{PE.vs(duel.a.prenom, b.prenom)}</span>
        <em>{r.bascule === "egal" ? PE.egal : PE.basculeChez(prenom(r.bascule))}</em>
        <small className="db-duree">▶ {PE.duree(dureeDeLEpisode(plansDeLEpisode(duel, salle)))}</small>
      </button>
      <h1>{P.etToi}</h1>
      <div className="db-tribunes">
        {(["a", "b"] as const).map((c) => (
          <button key={c} type="button" className={`db-tribune${d.mienne === c ? " mienne" : ""}`} data-tribune-debat={c} aria-pressed={d.mienne === c} disabled={occupe} onClick={() => void choisir(c)}>
            <b>{`${camp(c).e} ${camp(c).texte}`}</b>
            <small>{P.avec(prenom(c))}</small>
            <Tetes l={salle.tribunes[c]} />
          </button>
        ))}
      </div>
      {d.mienne ? (
        <div className="db-assis" data-assis>
          <b>{P.assis(prenom(d.mienne))}</b>
          <small>{habitant ? (d.duel.direct ? PDD.apresCoup : P.apresCoup) : P.visage}</small>
        </div>
      ) : (
        <p className="db-doux">{P.sansCompte}</p>
      )}
      {note && (
        <p className="db-doux" role="status">
          {note}
        </p>
      )}
      <div className="db-bas">
        <Link className="db-rose" href="/collection" data-creer-figurine>
          {habitant ? P.ouvrir : P.creer}
        </Link>
        <Link className="db-second" href="/collection#decouvrir" data-autres-debats>
          {P.autres}
        </Link>
      </div>
      {ouvert && <EpisodeDuel duel={duel} salle={salle} silhouettes={d.silhouettes} onFermer={() => setOuvert(false)} />}
      <style>{STYLES}</style>
    </main>
  );
}

const STYLES = `
body{margin:0;background:#120c09}
.db{min-height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;max-width:460px;margin:0 auto;padding:max(16px,env(safe-area-inset-top)) 16px max(22px,env(safe-area-inset-bottom));background:radial-gradient(circle at 0% 0%,rgba(245,162,58,.18),transparent 45%),#120c09;color:#fff4e6;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.db-haut{display:flex;justify-content:space-between;align-items:center;gap:10px}
.db-haut b{font-size:20px;font-weight:900}
.db-haut small{color:#cdb8a4;font-size:12.5px;text-align:right}
.db-vignette{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:250px;padding:24px 18px 56px;border:1px solid rgba(255,196,140,.14);border-radius:20px;background:#0d0907;color:inherit;font:inherit;cursor:pointer;text-align:center}
.db-vignette .k{position:absolute;width:14px;height:14px;border:0 solid #ff2e9a}
.db-vignette .k1{top:10px;left:10px;border-top-width:3px;border-left-width:3px}
.db-vignette .k2{top:10px;right:10px;border-top-width:3px;border-right-width:3px}
.db-vignette .k3{bottom:10px;left:10px;border-bottom-width:3px;border-left-width:3px}
.db-vignette .k4{bottom:10px;right:10px;border-bottom-width:3px;border-right-width:3px}
.db-vignette strong{font-size:clamp(30px,10vw,44px);line-height:1;font-weight:900;text-transform:uppercase;overflow-wrap:anywhere}
.db-vignette span{font-weight:700}
.db-vignette em{font-style:normal;font-weight:900;text-transform:uppercase;color:#f6b54b}
.db-duree{position:absolute;left:14px;bottom:14px;padding:6px 10px;border-radius:999px;background:rgba(18,12,9,.85);font-weight:700}
.db h1{margin:0;font-size:24px;line-height:1.2;font-style:italic;color:#f6b54b}
.db-tribunes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.db-tribune{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-height:140px;padding:14px 12px;border:1px solid rgba(255,196,140,.14);border-radius:20px;background:#1c1411;color:inherit;font:inherit;text-align:left;cursor:pointer}
.db-tribune.mienne{border-color:#ff2e9a;box-shadow:0 0 0 1px #ff2e9a}
.db-tribune b{font-size:15px}
.db-tribune small{color:#cdb8a4}
.db-tetes{display:flex;flex-wrap:wrap;gap:4px}
.db-tetes i{width:22px;height:22px;border-radius:50%;background:#3a2c25;border:1px dashed rgba(255,244,230,.5);box-sizing:border-box}
.db-tetes i.moi{border-color:#ff2e9a;border-style:solid}
.db-assis{display:flex;flex-direction:column;gap:4px}
.db-assis small,.db-doux{margin:0;color:#cdb8a4;font-size:13.5px;line-height:1.45}
.db-bas{margin-top:auto;display:flex;flex-direction:column;gap:8px}
.db-rose,.db-second{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:999px;font-weight:800;text-decoration:none}
.db-rose{background:#ff2e9a;color:#fff;box-shadow:0 8px 22px rgba(255,46,154,.35)}
.db-second{border:1px solid rgba(255,196,140,.14);background:#1c1411;color:#fff4e6}
`;
