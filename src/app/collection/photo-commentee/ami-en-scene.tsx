"use client";

/**
 * 👯 (lot PC7, maquette écran 7) L'AMI MIS EN SCÈNE, EN TROIS TEMPS.
 *
 * 1. La demande : l'auteur choisit un proche et écrit ce qu'il lui fait dire. Selon ce que ce proche permet (« Qui peut me
 *    mettre en scène ? »), la scène attend son accord (vue d'eux deux seulement) ou part tout de suite.
 * 2. La mise en scène : la bulle de l'ami est en pointillés, en italique, sous « 🎭 X le fait parler » : personne ne croit
 *    qu'il l'a dit.
 * 3. Pour de vrai : l'ami répond lui-même ; sa bulle est pleine, « ✓ X, pour de vrai », et la phrase de l'auteur reste
 *    lisible dans « ≡ Tout lire ».
 * Entre 15 et 17 ans : seulement entre 15-17 ans, toujours avec l'accord, jamais en public (le serveur en décide).
 */
import { useEffect, useState } from "react";
import { PHRASES_AMI as A, PHRASE_MAX, REGLES_SCENE, type PhotoVue, type RegleScene } from "@/lib/direct/photo-commentee";

async function poster(corps: Record<string, unknown>): Promise<{ error?: string; scene?: RegleScene }> {
  try {
    const r = await fetch("/api/direct/photo-commentee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    return (await r.json().catch(() => ({}))) as { error?: string; scene?: RegleScene };
  } catch {
    return { error: "Pas de réseau. Réessaie." };
  }
}

/** « Qui peut me mettre en scène ? » : trois choix, gardés tout de suite. */
/** (`replie` : 🐞 l'audit B17, Ma maison sur un seul écran — une ligne, le choix du moment ; un toucher la déplie) */
export function RegleSceneChoix({ replie = false }: { replie?: boolean } = {}) {
  const [scene, setScene] = useState<RegleScene | null>(null);
  const [note, setNote] = useState("");
  const [deplie, setDeplie] = useState(!replie);
  useEffect(() => {
    let fini = false;
    fetch("/api/direct/photo-commentee?reglage=1", { cache: "no-store" })
      .then((r) => r.json().catch(() => ({})))
      .then((j: { scene?: RegleScene }) => !fini && j.scene && setScene(j.scene))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, []);
  const choisir = async (c: RegleScene) => {
    const avant = scene;
    setScene(c);
    setNote("");
    const r = await poster({ action: "regle-scene", scene: c });
    if (r.error) {
      setScene(avant);
      setNote(r.error);
    } else {
      setNote(A.regleGardee);
      if (replie) setDeplie(false);
    }
  };
  if (!deplie)
    return (
      <button type="button" className="ams-regle-ligne" aria-expanded="false" onClick={() => setDeplie(true)} data-regle-repliee>
        <span>
          <strong>{A.regleTitre}</strong>
          <small>{note || (REGLES_SCENE.find((r) => r.cle === scene)?.nom ?? "…")}</small>
        </span>
        <i aria-hidden="true">›</i>
      </button>
    );
  return (
    <div className="ams-regle" role="radiogroup" aria-label={A.regleTitre}>
      <strong>{A.regleTitre}</strong>
      {REGLES_SCENE.map((r) => (
        <button key={r.cle} type="button" role="radio" aria-checked={scene === r.cle} className={scene === r.cle ? "on" : ""} onClick={() => void choisir(r.cle)} disabled={!scene}>
          <span aria-hidden="true" />
          {r.nom}
        </button>
      ))}
      <small>{note || A.regleJeunes}</small>
    </div>
  );
}

/** Sous une photo où l'auteur me met en scène : accepter, le dire à ma façon, refuser (la demande) ; ou répondre pour de vrai. */
export function MiseDemandee({ p, onFait }: { p: PhotoVue; onFait: () => void }) {
  const [ecrire, setEcrire] = useState(false);
  const [texte, setTexte] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  if (!p.miseDemandee) return null;
  const repondre = async (reponse: "accepter" | "refuser" | "vrai") => {
    if (occupe) return;
    if (reponse === "vrai" && !texte.trim()) return setErreur("Écris ce que tu dis.");
    setOccupe(true);
    setErreur("");
    const r = await poster({ action: "mise-en-scene", id: p.id, reponse, ...(reponse === "vrai" ? { texte } : {}) });
    setOccupe(false);
    if (r.error) return setErreur(r.error);
    setEcrire(false);
    setTexte("");
    onFait();
  };
  const demande = p.miseDemandee === "demande";
  return (
    <div className="ams-demande">
      {demande && <strong>{A.demandeTitre(p.prenom)}</strong>}
      {ecrire ? (
        <>
          <label className="pcm-etiquette">{A.maPhrase}</label>
          <textarea className="pcm-texte" value={texte} maxLength={PHRASE_MAX} rows={2} onChange={(e) => setTexte(e.target.value)} autoFocus />
          <div className="ams-boutons">
            <button type="button" className="ams-oui" onClick={() => void repondre("vrai")} disabled={occupe || !texte.trim()}>
              {occupe ? "…" : A.envoyer}
            </button>
            <button type="button" className="ams-non" onClick={() => setEcrire(false)} disabled={occupe}>
              ✕
            </button>
          </div>
        </>
      ) : demande ? (
        <div className="ams-boutons">
          <button type="button" className="ams-oui" onClick={() => void repondre("accepter")} disabled={occupe}>
            {A.accepter}
          </button>
          <button type="button" className="ams-facon" onClick={() => setEcrire(true)} disabled={occupe}>
            {A.aMaFacon}
          </button>
          <button type="button" className="ams-non" onClick={() => void repondre("refuser")} disabled={occupe}>
            {A.refuser}
          </button>
        </div>
      ) : (
        <button type="button" className="ams-oui" onClick={() => setEcrire(true)}>
          {A.repondrePourDeVrai}
        </button>
      )}
      {demande && !ecrire && <small>{A.rienNePart}</small>}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </div>
  );
}

export const STYLES_AMI = `
.pcm-bulle-invite.mise{background:rgba(255,255,255,.84);border:3px dashed #1a0f0a;font-style:italic}
.pcm-bulle-invite.mise::after{border-top-color:rgba(255,255,255,.84)}
.pcm-bulle-invite.attente{opacity:.8}
.pcm-mise{display:block;font-style:normal;font-size:11px;font-weight:800;color:#7a5a46;margin-bottom:3px}
.pcm-mise.vrai{display:inline-block;padding:1px 8px;border-radius:999px;background:#3de2a6;color:#120c09}
.ams-demande{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:18px;background:#1c1411;border:1px solid rgba(255,196,140,.14)}
.ams-demande strong{font-size:15px}
.ams-demande small{font-size:12px;color:#cdb8a4}
.ams-boutons{display:flex;gap:6px}
.ams-boutons button,.ams-demande>.ams-oui{min-height:46px;border-radius:999px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;padding:0 14px}
.ams-oui{flex:1;border:0;background:#ff2e9a;color:#fff}
.ams-facon{flex:1.3;border:1px solid rgba(255,196,140,.14);background:#261b16;color:#fff4e6}
.ams-non{border:0;background:none;color:#cdb8a4}
.ams-regle{display:flex;flex-direction:column;gap:6px}
.ams-regle-ligne{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:10px 14px;border:1px solid rgba(255,196,140,.16);border-radius:16px;background:transparent;color:#fff4e6;font:inherit;text-align:left;cursor:pointer}
.ams-regle-ligne span{display:flex;flex-direction:column;flex:1;gap:2px}
.ams-regle-ligne strong{font-size:14px}
.ams-regle-ligne small{font-size:12.5px;color:#ffb37a}
.ams-regle-ligne i{font-style:normal;color:#cdb8a4;font-size:18px}
.ams-regle strong{font-size:14px}
.ams-regle button{display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 12px;border-radius:14px;border:2px solid rgba(255,196,140,.14);background:#1c1411;color:#fff4e6;text-align:left;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.ams-regle button span{flex:none;width:16px;height:16px;border-radius:50%;border:2px solid #f5a23a}
.ams-regle button.on{border-color:#f5a23a}
.ams-regle button.on span{background:#f5a23a}
.ams-regle small{font-size:12px;color:#cdb8a4;line-height:1.4}
.pcm-amis{display:flex;gap:10px;overflow-x:auto;padding:2px;scrollbar-width:none}
.pcm-amis .pcm-rond:disabled{opacity:.45;cursor:not-allowed}
`;
