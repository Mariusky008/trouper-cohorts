"use client";
/**
 * ⚔️ « MES DUELS » DANS MA MAISON (6 décembre 2026 — `src/lib/direct/mes-duels.ts`, `docs/univers/suite.md`, 2.9).
 *
 * À la place de « 🎯 Mes défis » (qui ne montrait que mes points des jeux du salon) : mes duels en cours, à moi seul.
 * Une ligne par duel : la tête de l'autre, « Contre Léa », la vidéo et sa seconde, où il en est (« À toi de jouer, avant
 * 20 h », « 🗳️ La salle vote jusqu'à 21 h »…), un bouton qui ouvre la scène du duel. Rien tant que je n'en ai pas.
 * Une fois le verdict tombé, le duel s'en va : il est sur l'étagère « ⭐ Mes moments forts ».
 */
import { useEffect, useState, type ReactNode } from "react";
import { PHRASES_MES_DUELS as P, boutonEnMots, etatEnMots, type MonDuel } from "@/lib/direct/mes-duels";

function Tete({ src, prenom }: { src: string | null; prenom: string | null }) {
  return (
    <span className="mdu-tete" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" draggable={false} /> : <b>{prenom ? (prenom.trim()[0] ?? "?").toUpperCase() : "📣"}</b>}
    </span>
  );
}

/** (`vide` : ce qu'on montre quand il n'y en a aucun, une fois la liste lue — la feuille de Ma maison ; sans lui, rien) */
export function MesDuels({ vide }: { vide?: ReactNode } = {}) {
  const [duels, setDuels] = useState<MonDuel[] | null>(null);
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/fil-videos?mes-duels=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { duels?: MonDuel[] } | null) => !fini && setDuels(Array.isArray(j?.duels) ? j.duels : []))
      .catch(() => !fini && setDuels([]));
    return () => {
      fini = true;
    };
  }, []);
  if (!duels) return null;
  if (!duels.length) return vide ? <>{vide}</> : null;
  return (
    <section className="mdu" data-mes-duels={duels.length} aria-label={P.titre}>
      <style>{STYLES}</style>
      <header>
        <b>{P.titre}</b>
        <small>{P.sous}</small>
      </header>
      {duels.map((d) => (
        <a key={d.id} className={`mdu-duel${d.statut === "a-jouer" || d.statut === "direct" ? " fort" : ""}`} href={d.lien} data-mon-duel={d.id} data-statut={d.statut}>
          <Tete src={d.contre?.figurine ?? null} prenom={d.contre?.prenom ?? null} />
          <span className="mdu-texte">
            <b>{d.contre ? P.contre(d.contre.prenom) : P.ouvert}</b>
            <small>{P.sur(d.titre, d.t)}</small>
            <em>{etatEnMots(d)}</em>
          </span>
          <span className="mdu-bouton">{boutonEnMots(d)}</span>
        </a>
      ))}
    </section>
  );
}

const STYLES = `
.mdu{display:flex;flex-direction:column;gap:10px;width:100%;max-width:440px;margin:14px auto 0;padding:0 4px;box-sizing:border-box;text-align:left;color:#fff4e6}
.mdu header{display:flex;flex-direction:column;gap:2px}
.mdu header b{font-size:18px;font-weight:800}
.mdu header small{font-size:12.5px;color:#cdb8a4}
.mdu-duel{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:12px;align-items:center;min-height:64px;padding:10px 12px;border:1px solid rgba(255,196,140,.14);border-radius:16px;background:#120c09;color:inherit;text-decoration:none}
.mdu-duel.fort{border-color:rgba(255,46,154,.55);box-shadow:0 0 0 1px rgba(255,46,154,.2)}
.mdu-tete{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;overflow:hidden;background:#2a1d17}
.mdu-tete img{width:100%;height:100%;object-fit:cover}
.mdu-tete b{font-size:20px;font-weight:800}
.mdu-texte{display:flex;flex-direction:column;gap:2px;min-width:0}
.mdu-texte b{font-size:15px;font-weight:800;overflow-wrap:anywhere}
.mdu-texte small{font-size:12px;color:#cdb8a4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mdu-texte em{font-style:normal;font-size:12.5px;font-weight:700;color:#f6b54b}
.mdu-bouton{display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:999px;background:rgba(255,196,140,.1);color:#f5a23a;font-weight:800;font-size:13px;white-space:nowrap}
.mdu-duel.fort .mdu-bouton{background:#ff2e9a;color:#fff}
`;
