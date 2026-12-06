"use client";

/**
 * ✏️ LA CORRECTION DE L'ÉCRIT, DANS LE SALON (les règles : `lib/direct/correction.ts` ; le serveur :
 * `correction-serveur.ts` ; la maquette validée le 6 décembre 2026 : https://claude.ai/artifact/56FWsN9Ag8bNdcygxkwvA7).
 *
 *   · LE CRAYON « ✏️ Corriger » au-dessus du champ, à droite, dès deux mots tapés ; jamais rien de corrigé tout seul ;
 *   · « Je relis… », puis la carte : la phrase, les mots corrigés en vert ; un toucher sur l'un d'eux remet le sien
 *     (ambre), un autre le reprend ; « Garder mes mots » ferme, « ✓ Prendre » met le texte dans le champ — il l'envoie
 *     lui-même, avec la flèche ;
 *   · « ✓ Rien à corriger », « Je n'y touche pas : c'est toi qui sais » : une petite bulle, deux secondes ;
 *   · « ✏️ C'est tout pour aujourd'hui » (trente) : le crayon s'efface jusqu'au lendemain (ce téléphone s'en souvient).
 *
 * FICHIER NAVIGATEUR.
 */
import { Fragment, useEffect, useRef, useState } from "react";
import { CORRECTION, PHRASES_CORRECTION as P, nombreDeMots, texteChoisi, type Passage, type ReponseCorrection } from "@/lib/direct/correction";
import { jourParis } from "@/lib/jour-paris";
import { demander } from "./depot";

const MEMOIRE_ASSEZ = "clikme-correction-assez";
const assezAujourdhui = () => {
  try {
    return localStorage.getItem(MEMOIRE_ASSEZ) === jourParis();
  } catch {
    return false;
  }
};

type Etat = { quoi: "rien" } | { quoi: "relis"; texte: string } | { quoi: "propose"; texte: string; passages: Passage[]; gardes: Set<number> };

export function CorrigerEcrit({ texte, ouvert, onPris }: { texte: string; ouvert: boolean; onPris: (t: string) => void }) {
  const [etat, setEtat] = useState<Etat>({ quoi: "rien" });
  const [note, setNote] = useState("");
  const [assez, setAssez] = useState(assezAujourdhui);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** (le texte du champ, pour la réponse qui arrive après coup) */
  const actuel = useRef(texte);
  useEffect(() => () => void (minuteur.current && clearTimeout(minuteur.current)), []);
  useEffect(() => {
    actuel.current = texte;
  }, [texte]);
  // (il a retouché son texte pendant la relecture, ou après : la proposition ne vaut plus)
  const vu: Etat = etat.quoi !== "rien" && etat.texte !== texte.trim() ? { quoi: "rien" } : etat;

  const montrer = (t: string) => {
    setNote(t);
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => setNote(""), 2200);
  };

  async function relire() {
    const t = texte.trim();
    if (!t || vu.quoi === "relis") return;
    setEtat({ quoi: "relis", texte: t });
    const r = await demander<Partial<ReponseCorrection>>({ action: "corriger", texte: t }).catch(() => null);
    // (il a retouché son texte pendant ce temps : on ne montre rien)
    if (actuel.current.trim() !== t) return setEtat({ quoi: "rien" });
    const j = r?.j;
    if (j?.etat === "propose" && Array.isArray(j.passages)) {
      setEtat({ quoi: "propose", texte: t, passages: j.passages, gardes: new Set() });
      return;
    }
    setEtat({ quoi: "rien" });
    if (j?.etat === "assez") {
      try {
        localStorage.setItem(MEMOIRE_ASSEZ, jourParis());
      } catch {}
      setAssez(true);
      montrer(P.assez);
    } else if (j?.etat === "rien") montrer(P.rien);
    else if (j?.etat === "trop") montrer(P.trop);
    else if (j?.etat === "ferme") {
      setAssez(true);
      montrer(P.ferme);
    } else montrer(P.panne);
  }

  const crayon = ouvert && !assez && vu.quoi !== "propose" && nombreDeMots(texte) >= CORRECTION.motsMin;
  return (
    <div className="sd-corriger" data-corriger>
      <style>{STYLES_CORRIGER}</style>
      {note && (
        <p className="sd-corriger-note" role="status" data-corriger-note>
          {note}
        </p>
      )}
      {crayon && (
        <button type="button" className="sd-crayon" aria-label={P.aria} data-crayon disabled={vu.quoi === "relis"} onClick={() => void relire()}>
          {vu.quoi === "relis" ? (
            <span className="sd-relis" aria-live="polite">
              <i />
              <i />
              <i /> {P.relis}
            </span>
          ) : (
            P.bouton
          )}
        </button>
      )}
      {vu.quoi === "propose" && (
        <div className="sd-correction" role="dialog" aria-label={P.titre} data-correction>
          <small>{P.titre}</small>
          <p className="sd-correction-phrase">
            {vu.passages.map((p, k) =>
              p.a === p.b ? (
                <span key={k}>{p.b}</span>
              ) : (
                <Fragment key={k}>
                  <button
                    type="button"
                    className={`sd-mot${vu.gardes.has(k) ? " garde" : ""}`}
                    data-mot={k}
                    aria-pressed={vu.gardes.has(k)}
                    aria-label={vu.gardes.has(k) ? `Ton mot : ${p.a.trim() || "rien"}. Toucher pour reprendre la correction` : `Corrigé : ${p.b.trim() || "rien"}. Toucher pour remettre le tien`}
                    onClick={() =>
                      setEtat((e) => {
                        if (e.quoi !== "propose") return e;
                        const g = new Set(e.gardes);
                        if (g.has(k)) g.delete(k);
                        else g.add(k);
                        return { ...e, gardes: g };
                      })
                    }
                  >
                    {(vu.gardes.has(k) ? p.a : p.b).trim() || "·"}
                  </button>
                  {/\s$/.test(vu.gardes.has(k) ? p.a : p.b) ? " " : ""}
                </Fragment>
              ),
            )}
          </p>
          <p className="sd-correction-aide">{P.aide}</p>
          <span className="sd-correction-choix">
            <button type="button" data-garder-mots onClick={() => setEtat({ quoi: "rien" })}>
              {P.garder}
            </button>
            <button
              type="button"
              className="oui"
              data-prendre
              onClick={() => {
                const t = texteChoisi(vu.passages, vu.gardes);
                setEtat({ quoi: "rien" });
                onPris(t);
                montrer(P.pris);
              }}
            >
              {P.prendre}
            </button>
          </span>
        </div>
      )}
    </div>
  );
}

export const STYLES_CORRIGER = `
.sd-corriger{position:relative;height:0;flex:none;z-index:8}
.sd-crayon{position:absolute;right:12px;bottom:4px;height:34px;padding:0 13px!important;border-radius:17px;display:flex!important;align-items:center;gap:6px;background:rgba(36,16,31,.94)!important;color:#6fe39a!important;font:700 13px var(--app)!important;box-shadow:inset 0 0 0 1.5px rgba(111,227,154,.55),0 4px 14px rgba(0,0,0,.35)}
.sd-crayon:disabled{opacity:1}
.sd-relis{display:flex;align-items:center;gap:4px;color:var(--doux,#cdb0c4)}
.sd-relis i{width:6px;height:6px;border-radius:50%;background:#6fe39a;animation:sd-relis 1s infinite}
.sd-relis i:nth-child(2){animation-delay:.15s}.sd-relis i:nth-child(3){animation-delay:.3s}
@keyframes sd-relis{50%{opacity:.25;transform:translateY(-3px)}}
.sd-correction{position:absolute;left:12px;right:12px;bottom:6px;padding:12px;border-radius:18px;background:#24101f;color:var(--texte);box-shadow:inset 0 0 0 1px rgba(242,190,106,.25),0 -8px 30px rgba(0,0,0,.45);animation:sd-correction .25s ease-out both}
@keyframes sd-correction{from{transform:translateY(10px);opacity:0}}
.sd-correction small{display:block;margin-bottom:6px;font:600 12px var(--app);color:#cdb0c4}
.sd-correction-phrase{margin:0 0 6px;font:550 15px/1.6 var(--app);overflow-wrap:anywhere;white-space:pre-wrap;max-height:30vh;overflow-y:auto}
.sd-mot{display:inline!important;padding:0 3px!important;border-radius:6px;background:rgba(111,227,154,.18)!important;color:#6fe39a!important;font:inherit!important;box-shadow:inset 0 -2px 0 #6fe39a}
.sd-mot.garde{background:rgba(242,190,106,.16)!important;color:#ffd27a!important;box-shadow:inset 0 -2px 0 #ffd27a}
.sd-correction-aide{margin:0 0 10px;font:500 12px var(--app);color:#cdb0c4}
.sd-correction-choix{display:flex;gap:8px}
.sd-correction-choix button{flex:1;height:44px;border-radius:14px;background:rgba(255,255,255,.08)!important;color:var(--texte)!important;font:700 13.5px var(--app)!important;white-space:nowrap}
.sd-correction-choix button.oui{background:#6fe39a!important;color:#0d2416!important}
.sd-corriger-note{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);margin:0;padding:6px 14px;border-radius:999px;background:rgba(36,16,31,.96);color:var(--texte);font:600 13px var(--app);white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(242,190,106,.25),0 4px 14px rgba(0,0,0,.35)}
@media (prefers-reduced-motion:reduce){.sd-relis i,.sd-correction{animation:none}}
`;
