"use client";

/**
 * ↗ (phase 3, lot E6) La page du débat, ouverte par le lien, sans compte. Jamais de cul-de-sac : « ✨ Créer ma figurine »
 * et « ▶ D'autres débats du jour ».
 *
 * 🗳️ (lot L3 ; maquette validée le 5 décembre 2026, https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1, « Vu par Inès ») :
 * - la vignette joue les meilleurs moments en silence (un toucher : l'épisode, avec les voix) ;
 * - « 🗳️ Et tes potes ? Qui a raison ? » : deux gros boutons, un camp chacun, pendant 24 h après le verdict ; un toucher,
 *   sa silhouette s'assoit, et elle voit alors où penchent les potes (des têtes, jamais un chiffre) ;
 * - les deux verdicts côte à côte : celui de la salle ne bouge pas ; à la fin des 24 h, celui des potes ;
 * - un des deux joueurs qui ouvre son lien voit le compteur (lui seul, et l'autre joueur).
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PHRASES_DUEL as P, type CoteDuel, type DuelVu, type SpectateurDuel } from "@/lib/direct/duel-eclair";
import { PHRASES_EPISODE as PE, dureeDeLEpisode, nomDansLEpisode, plansDeLEpisode } from "@/lib/direct/episode-duel";
import { PHRASES_MOMENTS as PM, lignesDuMoment, type Montage } from "@/lib/direct/moments-duel";
import { PHRASES_POTES as PP, jusquA } from "@/lib/direct/potes-duel";
import type { DebatPublic } from "@/lib/direct/duel-eclair-serveur";
import { EpisodeDuel } from "@/app/collection/episode-duel";
import { JaugePotes, STYLES_POTES } from "@/app/collection/potes-duel";

function Tetes({ l, cote }: { l: SpectateurDuel[]; cote: CoteDuel }) {
  return (
    <span className="db-tetes" data-potes-tetes={cote} aria-hidden="true">
      {l.map((x) => (
        <i key={x.q} className={x.moi ? "moi" : ""} />
      ))}
    </span>
  );
}

function Rond({ src, prenom, taille, silhouette }: { src: string | null; prenom: string; taille: number; silhouette?: boolean }) {
  if (silhouette) return <span className="db-rond db-sil" style={{ width: taille, height: taille }} />;
  return (
    <span className="db-rond" style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : <b>{(prenom.trim()[0] ?? "?").toUpperCase()}</b>}
    </span>
  );
}

/** ✨ Les meilleurs moments, en silence dans la vignette : un moment après l'autre (la voix, un toucher plus loin). */
function MomentsMuets({ duel, montage, silhouettes }: { duel: DuelVu; montage: Montage; silhouettes: { a: boolean; b: boolean } }) {
  const [k, setK] = useState(0);
  const n = montage.moments.length;
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setK((x) => (x + 1) % n), 3200);
    return () => window.clearInterval(id);
  }, [n]);
  const x = montage.phrases[montage.moments[k]];
  if (!x) return null;
  const j = x.de === "a" ? duel.a : duel.b!;
  const tour = duel.tours.find((t) => t.de === x.de);
  const texte = x.arme === "pancarte" ? tour?.texte : x.arme === "preuve" ? PE.preuve(j.prenom, tour?.t ?? 0) : x.texte;
  const chez = (c: CoteDuel) => (c === "a" ? duel.a.prenom : (duel.b?.prenom ?? ""));
  // (la salle sans nom : « 🚶 passe chez Fabiano », « 😂 La salle a ri »)
  const ligne = lignesDuMoment(x.rx, chez, x.de).at(-1);
  return (
    <span className="db-muet" key={k} data-moment-muet={k + 1}>
      <span className="db-tag">{PM.moment(k + 1, n)}</span>
      <Rond src={j.figurine} prenom={j.prenom} taille={64} silhouette={silhouettes[x.de]} />
      {texte ? <span className="db-st">{x.arme === "pancarte" ? texte : `« ${texte} »`}</span> : null}
      {ligne ? <span className="db-ps">{ligne.texte}</span> : null}
    </span>
  );
}

export function DebatOuvert({ cle, depart, habitant }: { cle: string; depart: DebatPublic; habitant: boolean }) {
  const [d, setD] = useState(depart);
  const [ouvert, setOuvert] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  const [maintenant, setMaintenant] = useState(() => Date.now());
  // (la page arrive complète du serveur ; ses boutons répondent une fois le script là)
  const racine = useRef<HTMLElement>(null);
  useEffect(() => {
    racine.current?.setAttribute("data-pret", "1");
    const id = window.setInterval(() => setMaintenant(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const { duel, salle, potes } = d;
  const b = duel.b!;
  const r = salle.resultat!;
  const prenom = (c: CoteDuel) => nomDansLEpisode(c === "a" ? duel.a : b);
  const joueurDe = (c: CoteDuel) => (c === "a" ? duel.a : b);
  const camp = (c: CoteDuel) => duel.camps[joueurDe(c).camp - 1];
  const moments = salle.montage && salle.montage.moments.length ? salle.montage : null;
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
  const mien = potes?.mien;
  const ouvertPotes = Boolean(potes?.ouvert);
  const autreJoueur = d.joueur === "a" ? b.prenom : duel.a.prenom;
  return (
    <main className="db" data-debat-ouvert={duel.id} data-ma-tribune={mien ?? ""} data-potes={potes ? (ouvertPotes ? "ouvert" : "ferme") : ""} ref={racine} data-pret="0">
      <header className="db-haut">
        <b>ClikMe</b>
        <small>{P.debatDe(duel.a.prenom, b.prenom)}</small>
      </header>
      <button type="button" className={`db-vignette${moments ? " vivante" : ""}`} data-jouer-episode onClick={() => setOuvert(true)}>
        <i className="k k1" aria-hidden="true" />
        <i className="k k2" aria-hidden="true" />
        <i className="k k3" aria-hidden="true" />
        <i className="k k4" aria-hidden="true" />
        {moments ? (
          <MomentsMuets duel={duel} montage={moments} silhouettes={d.silhouettes} />
        ) : (
          <>
            <strong>{duel.question}</strong>
            <span>{PE.vs(nomDansLEpisode(duel.a, true), nomDansLEpisode(b))}</span>
            <em>{r.bascule === "egal" ? PE.egal : PE.basculeChez(prenom(r.bascule))}</em>
          </>
        )}
        <small className="db-duree">▶ {PE.duree(dureeDeLEpisode(plansDeLEpisode(duel, salle)))}</small>
      </button>

      {potes && (
        <section className="db-potes" data-et-tes-potes>
          <h1>
            {PP.question}
            <small>{ouvertPotes ? PP.sansCompte(jusquA(potes.jusqua, maintenant)) : PP.ferme}</small>
          </h1>
          {d.joueur ? (
            // (un des deux joueurs : le compteur, lui seul et l'autre joueur)
            <div className="pt-bloc" data-potes-joueurs={ouvertPotes ? "ouvert" : "ferme"} data-potes-total={potes.total ?? 0}>
              <div className="pt-l1">
                <span data-compteur-potes>{PP.compteur(potes.total ?? 0)}</span>
              </div>
              <JaugePotes penche={potes.penche ?? 0} a={prenom("a")} b={prenom("b")} />
              <small className="pt-doux">{PP.seuls(autreJoueur)}</small>
            </div>
          ) : (
            <>
              {ouvertPotes && (
                <div className="db-tribunes">
                  {(["a", "b"] as const).map((c) => (
                    <button key={c} type="button" className={`db-tribune${mien === c ? " mienne" : ""}`} data-tribune-debat={c} aria-pressed={mien === c} disabled={occupe} onClick={() => void choisir(c)}>
                      <Rond src={joueurDe(c).figurine} prenom={joueurDe(c).prenom} taille={40} silhouette={d.silhouettes[c]} />
                      <b>{`${camp(c).e} ${camp(c).texte}`}</b>
                      <small>{PP.avec(prenom(c))}</small>
                    </button>
                  ))}
                </div>
              )}
              {mien ? (
                <div className="db-assis" data-assis>
                  <b>{PP.assise(prenom(mien))}</b>
                </div>
              ) : ouvertPotes ? (
                <p className="db-doux">{PP.avant}</p>
              ) : null}
              {potes.tetes && (
                <div className="db-rangs">
                  <span>
                    <small>{prenom("a")}</small>
                    <Tetes l={potes.tetes.a} cote="a" />
                  </span>
                  <span>
                    <Tetes l={potes.tetes.b} cote="b" />
                    <small>{prenom("b")}</small>
                  </span>
                </div>
              )}
            </>
          )}
          {note && (
            <p className="db-doux" role="status">
              {note}
            </p>
          )}
          <div className="db-deux" data-deux-verdicts>
            <span data-verdict-salle={r.bascule}>
              {`${PP.laSalle} · ${r.bascule === "egal" ? PP.egal : PP.chez(prenom(r.bascule))}`}
              <small>{PP.bougePas}</small>
            </span>
            <span data-verdict-potes={potes.bascule ?? ""}>
              {potes.bascule ? `${PP.lesPotes} · ${potes.bascule === "egal" ? PP.egal : PP.chez(prenom(potes.bascule))}` : PP.lesPotes}
              <small>{ouvertPotes ? jusquA(potes.jusqua, maintenant) : PP.ferme}</small>
            </span>
          </div>
        </section>
      )}

      <div className="db-bas">
        <Link className="db-rose" href="/collection" data-creer-figurine>
          {habitant ? P.ouvrir : P.creer}
          {!habitant && <small>{PP.uneMinute}</small>}
        </Link>
        <Link className="db-second" href="/collection#decouvrir" data-autres-debats>
          {P.autres}
        </Link>
      </div>
      {ouvert && <EpisodeDuel duel={duel} salle={salle} silhouettes={d.silhouettes} onFermer={() => setOuvert(false)} />}
      <style>{STYLES + STYLES_POTES}</style>
    </main>
  );
}

const STYLES = `
body{margin:0;background:#120c09}
.db{min-height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;max-width:460px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 16px max(20px,env(safe-area-inset-bottom));background:radial-gradient(circle at 0% 0%,rgba(245,162,58,.18),transparent 45%),#120c09;color:#fff4e6;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.db-haut{display:flex;justify-content:space-between;align-items:center;gap:10px}
.db-haut b{font-size:20px;font-weight:900}
.db-haut small{color:#cdb8a4;font-size:12.5px;text-align:right}
.db-vignette{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:220px;padding:24px 18px 50px;border:1px solid rgba(255,196,140,.14);border-radius:20px;background:#0d0907;color:inherit;font:inherit;cursor:pointer;text-align:center;overflow:hidden}
.db-vignette .k{position:absolute;width:14px;height:14px;border:0 solid #ff2e9a}
.db-vignette .k1{top:10px;left:10px;border-top-width:3px;border-left-width:3px}
.db-vignette .k2{top:10px;right:10px;border-top-width:3px;border-right-width:3px}
.db-vignette .k3{bottom:10px;left:10px;border-bottom-width:3px;border-left-width:3px}
.db-vignette .k4{bottom:10px;right:10px;border-bottom-width:3px;border-right-width:3px}
.db-vignette strong{font-size:clamp(30px,10vw,44px);line-height:1;font-weight:900;text-transform:uppercase;overflow-wrap:anywhere}
.db-vignette span{font-weight:700}
.db-vignette em{font-style:normal;font-weight:900;text-transform:uppercase;color:#f6b54b}
.db-duree{position:absolute;left:14px;bottom:14px;padding:6px 10px;border-radius:999px;background:rgba(18,12,9,.85);font-weight:700}
.db-muet{display:flex;flex-direction:column;align-items:center;gap:8px;animation:db-entre .35s ease-out}
.db-tag{position:absolute;left:14px;top:14px;padding:3px 10px;border-radius:999px;background:#f5a23a;color:#120c09;font-size:12px;font-weight:900}
.db-st{max-width:320px;padding:7px 11px;border-radius:12px;background:rgba(28,20,17,.92);font-size:14px;font-weight:600;line-height:1.3}
.db-ps{padding:4px 11px;border-radius:999px;background:#261b16;font-size:12px}
.db-rond{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#3a2433;box-shadow:0 0 0 2px rgba(255,255,255,.16)}
.db-rond img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
.db-rond b{font-size:45%}
.db-sil{background:#3a2c25;box-shadow:none;border:2px dashed rgba(255,244,230,.5);box-sizing:border-box}
.db-potes{display:flex;flex-direction:column;gap:10px}
.db h1{margin:0;font-size:22px;line-height:1.15;font-style:italic;color:#f6b54b}
.db h1 small{display:block;margin-top:3px;font-size:12.5px;font-style:normal;font-weight:600;color:#cdb8a4}
.db-tribunes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.db-tribune{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-height:110px;padding:12px;border:1.5px solid rgba(255,196,140,.14);border-radius:18px;background:#1c1411;color:inherit;font:inherit;text-align:left;cursor:pointer}
.db-tribune.mienne{border-color:#7aa2ff;background:rgba(122,162,255,.16);box-shadow:0 0 0 1px #7aa2ff}
.db-tribune b{font-size:14.5px}
.db-tribune small{color:#cdb8a4}
.db-rangs{display:flex;justify-content:space-between;gap:8px}
.db-rangs>span{display:flex;align-items:center;gap:6px;min-width:0}
.db-rangs small{font-size:11px;font-weight:800;color:#cdb8a4}
.db-tetes{display:flex;flex-wrap:wrap;gap:4px}
.db-tetes i{width:20px;height:20px;border-radius:50%;background:#3a2c25;border:2px dashed rgba(255,244,230,.5);box-sizing:border-box}
.db-tetes i.moi{border-color:#ff2e9a;border-style:solid;background:#4a2a3a}
.db-assis b{font-size:14px}
.db-doux{margin:0;color:#cdb8a4;font-size:13.5px;line-height:1.45}
.db-deux{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.db-deux span{display:flex;flex-direction:column;padding:8px 10px;border-radius:14px;background:#1c1411;border:1px solid rgba(255,196,140,.14);font-size:12.5px;font-weight:800;line-height:1.25}
.db-deux span small{font-size:10.5px;color:#cdb8a4;font-weight:600}
.db-bas{margin-top:auto;display:flex;flex-direction:column;gap:8px}
.db-rose,.db-second{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:50px;border-radius:999px;font-weight:800;text-decoration:none}
.db-rose{background:#ff2e9a;color:#fff;box-shadow:0 8px 22px rgba(255,46,154,.35)}
.db-rose small{font-size:11px;font-weight:700}
.db-second{border:1px solid rgba(255,196,140,.14);background:#1c1411;color:#fff4e6}
@keyframes db-entre{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.db-muet{animation:none}}
`;
