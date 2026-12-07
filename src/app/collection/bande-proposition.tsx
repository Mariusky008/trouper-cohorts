"use client";

/**
 * 🔥 TA BANDE : LA PROPOSITION, À CHACUN (lot L5 ; `docs/univers/suite.md`, section 0.1 ; la planche « Proposition » de la
 * maquette https://claude.ai/artifact/Wy6hjyqGX2Hsjh5t3Qx7xz).
 *
 * Les cinq têtes (la mienne au centre), chacune avec sa pastille (✓ a dit oui, … pas encore) ; le néon de la passion
 * commune ; ce qu'on a partagé avec chacun ; « Chacun dit oui de son côté » ; « ✓ J'en suis » et « Pas maintenant ».
 * Après le oui : mon étiquette pour le générique (dans la liste), où en sont les autres, « 💬 Ouvrir le salon de la bande ».
 */
import { useState } from "react";
import { THEMES_DECOUVRIR } from "@/lib/direct/decouvrir";
import { ETIQUETTES_BANDE, PHRASES_BANDE as PB, ouEnEstLaBande, type BandeVue, type MembreBande } from "@/lib/direct/bande";

const ROUTE = "/api/direct/mes-groupes";
/** les cinq têtes : la mienne au centre, plus grande */
const PLACES = [
  { x: 13, y: 18, d: 62 },
  { x: 31, y: 74, d: 62 },
  { x: 50, y: 26, d: 92 },
  { x: 69, y: 74, d: 62 },
  { x: 87, y: 18, d: 62 },
];

/** La passion commune, avec son emoji et son nom (« 😂 HUMOUR »). */
function passionLisible(id: string | null): string | null {
  if (!id) return null;
  const t = THEMES_DECOUVRIR.find((x) => x.id === id);
  return t ? `${t.e} ${t.court.toUpperCase()}` : null;
}

export function PropositionBande({ bande, onFermer, onChange, onSalon, apercu }: { bande: BandeVue; onFermer: () => void; onChange: (b: BandeVue | null) => void; onSalon?: () => void; apercu?: boolean }) {
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  // (la mienne au centre)
  const moi = bande.membres.find((m) => m.moi);
  const autres = bande.membres.filter((m) => !m.moi);
  const ordre: MembreBande[] = moi ? [autres[0], autres[1], moi, autres[2], autres[3]].filter(Boolean) : autres;
  const passion = passionLisible(bande.passion);

  async function repondre(reponse: "oui" | "pas-maintenant" | "quitter" | "etiquette", etiquette?: string) {
    if (occupe) return;
    if (apercu) {
      // (👀 l'aperçu : rien ne part, l'écran suit)
      if (reponse === "quitter") return onChange(null);
      const membres = bande.membres.map((m) => (m.moi ? { ...m, oui: reponse === "oui" || (reponse === "etiquette" && m.oui), ...(etiquette ? { etiquette } : {}) } : m));
      return onChange({ ...bande, membres, oui: reponse === "oui" || (reponse === "etiquette" && bande.oui), ...(reponse === "pas-maintenant" ? { pasMaintenant: true as const } : {}), ...(etiquette ? { etiquette } : {}), ouvert: membres.filter((m) => m.oui).length >= 2 });
    }
    setOccupe(true);
    setErreur("");
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "bande", bande: bande.id, reponse, ...(etiquette ? { etiquette } : {}) }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { bande?: BandeVue | null; error?: string };
    setOccupe(false);
    if (!r?.ok) return setErreur(j.error || "Pas de réseau : réessaie dans un instant.");
    onChange(j.bande ?? null);
  }

  return (
    <div className="bnd" role="dialog" aria-modal="true" aria-label={PB.titre} data-proposition-bande>
      <button type="button" className="bnd-fermer" onClick={onFermer} aria-label={PB.fermer}>
        ✕
      </button>
      <h2 className="bnd-titre">{PB.titre}</h2>
      <div className="bnd-tetes">
        {ordre.map((m, i) => {
          const p = PLACES[i] ?? PLACES[0];
          return (
            <span key={m.q} className="bnd-tete" style={{ left: `${p.x}%`, top: p.y, width: p.d, animationDelay: `${-i * 0.5}s` }}>
              <span className="bnd-rond" style={{ width: p.d, height: p.d }}>
                {m.figurine ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.figurine} alt={m.prenom} />
                ) : (
                  <i aria-label={m.prenom} />
                )}
              </span>
              <span className={`bnd-pastille${m.oui ? " oui" : ""}`} aria-label={m.oui ? PB.aDitOui : PB.pasEncore}>
                {m.oui ? "✓" : "…"}
              </span>
              <span className="bnd-nom">{m.moi ? PB.toi : m.prenom}</span>
            </span>
          );
        })}
      </div>
      {passion && <div className="bnd-neon">{PB.passion(passion)}</div>}
      {bande.partages.length > 0 && (
        <div className="bnd-partages">
          {bande.partages.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      )}

      {!bande.oui ? (
        <>
          <p className="bnd-regle">{bande.pasMaintenant ? PB.pasMaintenantDit : PB.regle}</p>
          <div className="bnd-bas">
            <button type="button" className="bnd-oui" onClick={() => void repondre("oui")} disabled={occupe} data-bande-oui>
              {PB.oui}
            </button>
            {!bande.pasMaintenant && (
              <button type="button" className="bnd-non" onClick={() => void repondre("pas-maintenant")} disabled={occupe}>
                {PB.pasMaintenant}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="bnd-etiquette">
            <div className="bnd-et-t">{PB.etiquetteTitre}</div>
            <div className="bnd-et-s">{PB.etiquetteSous}</div>
            <div className="bnd-puces">
              {ETIQUETTES_BANDE.map((e) => (
                <button key={e} type="button" className={bande.etiquette === e ? "choisie" : ""} aria-pressed={bande.etiquette === e} onClick={() => void repondre("etiquette", e)} disabled={occupe}>
                  {e}
                </button>
              ))}
            </div>
            <div className="bnd-ou">{ouEnEstLaBande(bande.membres)}</div>
          </div>
          <div className="bnd-bas">
            {onSalon && bande.ouvert && (
              <button type="button" className="bnd-salon" onClick={onSalon} data-ouvrir-salon-bande>
                {PB.ouvrir}
              </button>
            )}
            <button type="button" className="bnd-quitter" onClick={() => void repondre("quitter")} disabled={occupe}>
              {PB.quitter}
            </button>
          </div>
        </>
      )}
      {erreur && (
        <p className="bnd-erreur" role="alert">
          {erreur}
        </p>
      )}
      <style>{STYLES_BANDE_PROPOSITION}</style>
    </div>
  );
}

export const STYLES_BANDE_PROPOSITION = `
.bnd{position:fixed;inset:0;z-index:60;overflow-y:auto;padding:max(18px,env(safe-area-inset-top)) 0 calc(24px + env(safe-area-inset-bottom));box-sizing:border-box;background:radial-gradient(90% 50% at 50% 30%,#6b1024 0%,#2a0810 60%,#120a0c 100%);color:#fff;display:flex;flex-direction:column}
.bnd-fermer{position:absolute;right:12px;top:max(12px,env(safe-area-inset-top));width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:18px;cursor:pointer}
.bnd-titre{margin:26px 0 0;text-align:center;font-size:36px;font-weight:900;letter-spacing:-.5px;text-shadow:0 0 24px rgba(255,46,90,.8)}
.bnd-tetes{position:relative;flex:none;width:min(390px,100%);height:196px;margin:6px auto 0}
.bnd-tete{position:absolute;transform:translateX(-50%);text-align:center;animation:bnd-flot 2.6s ease-in-out infinite}
.bnd-rond{position:relative;display:block;margin:0 auto;border-radius:50%;overflow:hidden;background:#3a2430;box-shadow:0 0 0 3px #ff2e5a,0 0 24px rgba(255,46,90,.7)}
.bnd-rond img{width:100%;height:100%;object-fit:cover;object-position:50% 14%;transform:scale(1.14)}
.bnd-rond i{display:block;width:100%;height:100%}
.bnd-pastille{position:absolute;right:-4px;top:-4px;display:grid;place-items:center;min-width:22px;height:22px;padding:0 4px;box-sizing:border-box;border:2px solid #2a0810;border-radius:11px;background:#6b5a60;font-size:12px;font-weight:900}
.bnd-pastille.oui{background:#16b37a}
.bnd-nom{display:block;margin-top:5px;font-size:12px;font-weight:800;white-space:nowrap}
.bnd-neon{flex:none;width:fit-content;margin:4px auto 0;padding:7px 16px;border:2px solid #ffd23d;border-radius:12px;box-shadow:0 0 18px rgba(255,210,61,.55),inset 0 0 12px rgba(255,210,61,.3);color:#fff3b0;font-size:14px;font-weight:800;text-shadow:0 0 8px #ffd23d;animation:bnd-neon 3s linear infinite}
.bnd-partages{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:14px 16px 0}
.bnd-partages span{padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.08);font-size:11.5px;font-weight:600;text-align:center}
.bnd-regle{margin:14px 24px 0;text-align:center;color:#e3d2d7;font-size:12.5px;line-height:1.5}
.bnd-bas{display:flex;flex-direction:column;gap:10px;margin:auto 16px 0;padding-top:20px}
.bnd-oui,.bnd-salon{min-height:54px;border:0;border-radius:27px;background:linear-gradient(90deg,#ff2e5a,#ff8a3d);box-shadow:0 10px 30px rgba(255,46,90,.45);color:#fff;font:inherit;font-size:17px;font-weight:900;cursor:pointer}
.bnd-salon{background:linear-gradient(90deg,#FF2E9A,#a142ff);box-shadow:0 10px 30px rgba(161,66,255,.4);font-size:16px}
.bnd-non{min-height:46px;border:1.5px solid rgba(255,255,255,.22);border-radius:23px;background:transparent;color:#e3d2d7;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.bnd-quitter{min-height:44px;border:0;background:none;color:#c9b8bd;font:inherit;font-size:13px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.bnd-etiquette{margin:16px 16px 0;padding:14px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:rgba(20,10,14,.7);animation:bnd-in .5s ease-out}
.bnd-et-t{font-size:14px;font-weight:800}
.bnd-et-s{margin-top:2px;color:#c9b8bd;font-size:12px}
.bnd-puces{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.bnd-puces button{min-height:36px;padding:0 12px;border:1.5px solid rgba(255,255,255,.22);border-radius:18px;background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}
.bnd-puces button.choisie{border-color:#ff2e5a;background:rgba(255,46,90,.28)}
.bnd-ou{margin-top:10px;color:#9ff0c4;font-size:12px}
.bnd-erreur{margin:10px 16px 0;text-align:center;color:#ffb3c4;font-size:13px}
.bnd button:disabled{opacity:.6;cursor:default}
@keyframes bnd-neon{0%,100%{opacity:1}8%{opacity:.4}10%{opacity:1}55%{opacity:.85}}
@keyframes bnd-in{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
@keyframes bnd-flot{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-5px)}}
@media (prefers-reduced-motion:reduce){.bnd *{animation:none!important}}
`;
