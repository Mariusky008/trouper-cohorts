"use client";

/**
 * 💬 (lot F5, décidé le 19 décembre 2026, `docs/univers/fil-mini-moi.md`) MES RÉPONSES DANS LES PARTAGES DES AUTRES : demandé
 * une seule fois, juste après ma première réponse publique (`QuestionReglagePartage`), puis modifiable dans Ma maison
 * (`LigneReglagePartage`). Oui : ma réponse apparaît avec mon prénom quand l'auteur partage sa photo hors de ClikMe ; non
 * (ou pas encore répondu) : une silhouette sans texte. Jamais posé aux 15-17 ans : leurs réponses ne sortent jamais.
 */
import { useEffect, useState } from "react";
import { PHRASES_REGLAGE_PARTAGE as R } from "@/lib/direct/amis";

type Etat = { oui: boolean | null; demander: boolean } | null;

function useReglagePartage(actif: boolean) {
  const [etat, setEtat] = useState<Etat>(null);
  useEffect(() => {
    if (!actif) return;
    let vivant = true;
    void fetch("/api/direct/reglage-partage", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { oui?: boolean | null; demander?: boolean } | null) => vivant && j && setEtat({ oui: typeof j.oui === "boolean" ? j.oui : null, demander: j.demander === true }))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, [actif]);
  const dire = async (oui: boolean) => {
    const r = await fetch("/api/direct/reglage-partage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ oui }) }).catch(() => null);
    if (r?.ok) setEtat({ oui, demander: false });
    return Boolean(r?.ok);
  };
  return { etat, dire };
}

/** La question, une seule fois, après ma première réponse publique (`actif`). */
export function QuestionReglagePartage({ actif }: { actif: boolean }) {
  const { etat, dire } = useReglagePartage(actif);
  const [fini, setFini] = useState(false);
  if (!actif || fini || !etat?.demander) return null;
  const choisir = async (oui: boolean) => {
    if (await dire(oui)) setFini(true);
  };
  return (
    <div className="rgp rgp-question" role="group" aria-label={R.reglage} data-question-partage>
      <p>{R.question}</p>
      <div>
        <button type="button" className="oui" onClick={() => void choisir(true)} data-partage-oui>
          {R.oui}
        </button>
        <button type="button" onClick={() => void choisir(false)} data-partage-non>
          {R.non}
        </button>
      </div>
      <small>{R.modifiable}</small>
      <style>{STYLES}</style>
    </div>
  );
}

/** La ligne de Ma maison : le réglage, modifiable d'un toucher (rien pour un 15-17 ans). */
export function LigneReglagePartage({ actif }: { actif: boolean }) {
  const { etat, dire } = useReglagePartage(actif);
  if (!etat || (etat.oui === null && !etat.demander)) return null;
  const oui = etat.oui === true;
  return (
    <div className="rgp rgp-ligne" data-reglage-partage={oui ? "oui" : "non"}>
      <span>
        💬 {R.reglage} : <b>{oui ? R.reglageOui : R.reglageNon}</b>
      </span>
      <button type="button" role="switch" aria-checked={oui} aria-label={R.reglage} onClick={() => void dire(!oui)}>
        <i />
      </button>
      <style>{STYLES}</style>
    </div>
  );
}

const STYLES = `
.rgp{color:#fff4e6;font-size:14px;line-height:1.4}
.rgp-question{display:flex;flex-direction:column;gap:8px;margin:0 0 12px;padding:12px 14px;border-radius:16px;background:rgba(255,46,154,.12);border:1.5px solid rgba(255,46,154,.35)}
.rgp-question p{margin:0;font-weight:700}
.rgp-question div{display:flex;flex-wrap:wrap;gap:8px}
.rgp-question button{flex:1 1 140px;min-height:44px;border:1.5px solid rgba(255,244,230,.3);border-radius:14px;background:rgba(255,255,255,.06);color:inherit;font:inherit;font-weight:800;cursor:pointer}
.rgp-question button.oui{border-color:#ff2e9a;background:#ff2e9a;color:#fff}
.rgp-question small{opacity:.7;font-size:12.5px}
.rgp-ligne{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 2px}
.rgp-ligne b{font-weight:800}
.rgp-ligne button{flex:none;position:relative;width:50px;height:30px;border:0;border-radius:15px;background:rgba(255,255,255,.2);cursor:pointer}
.rgp-ligne button[aria-checked=true]{background:#ff2e9a}
.rgp-ligne button i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .2s}
.rgp-ligne button[aria-checked=true] i{transform:translateX(20px)}
.rgp button:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.rgp-ligne button i{transition:none}}
`;
