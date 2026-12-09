"use client";

/**
 * 🔗 Entrer dans la scène d'un ami par son lien (lot SC2) : la scène qui se joue, son prénom (facultatif), les gestes en
 * un toucher, puis « ✨ Faire ma figurine » — jamais obligatoire.
 */
import Link from "next/link";
import { useState } from "react";
import { GESTES_SCENE, PHRASES_SCENE, envieDe, type CleGesteScene, type SceneDuLien } from "@/lib/direct/scene-du-jour";
import { Scene, STYLES_SCENE_DU_JOUR } from "@/app/collection/scene-du-jour";

export function EntrerParLeLien({ id, depart }: { id: string; depart: SceneDuLien | null }) {
  const [scene, setScene] = useState(depart);
  const [tour, setTour] = useState(0);
  const [prenom, setPrenom] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [juste, setJuste] = useState(false);
  const [changer, setChanger] = useState(false);
  const dedans = juste || Boolean(scene?.dedans);

  async function entrer(g: CleGesteScene) {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch("/api/direct/scene", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "entrer-lien", id, geste: g, prenom }) });
      const j = (await r.json().catch(() => ({}))) as { scene?: SceneDuLien; error?: string };
      if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
      setScene(j.scene);
      setJuste(true);
      setChanger(false);
      setTour((t) => t + 1);
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <main className="scl">
      <Link className="scl-logo" href="/">
        Clik<b>Me</b>
      </Link>
      {!scene ? (
        <p className="scd-aide">Ce lien n’existe pas, ou plus.</p>
      ) : scene.fini ? (
        <>
          <p className="scl-titre">{PHRASES_SCENE.lienFini(scene.de.prenom)}</p>
          <a className="scd-entrer scl-bouton" href="/collection">
            {PHRASES_SCENE.lienFigurine}
          </a>
        </>
      ) : (
        <>
          <h1 className="scl-titre">{PHRASES_SCENE.lienTitre(scene.de.prenom)}</h1>
          {envieDe(scene.envie) && (
            <p className="scd-envie">
              {envieDe(scene.envie)?.e} {envieDe(scene.envie)?.nom}
            </p>
          )}
          <Scene v={{ ...scene, de: { image: scene.de.image } }} tour={tour} />
          <button type="button" className="scd-puce" onClick={() => setTour((t) => t + 1)}>
            ▶ Rejouer
          </button>
          {scene.soir ? (
            <p className="scd-soir">{PHRASES_SCENE.apres21}</p>
          ) : dedans ? (
            <>
              <p className="scd-ok">✓ {PHRASES_SCENE.lienEntre(scene.de.prenom)}</p>
              <p className="scd-aide">{PHRASES_SCENE.lienDemain}</p>
              <a className="scd-entrer scl-bouton" href="/collection" data-faire-figurine>
                {PHRASES_SCENE.lienFigurine}
              </a>
              {!changer && (
                <button type="button" className="scd-puce" onClick={() => setChanger(true)}>
                  {PHRASES_SCENE.rentrer}
                </button>
              )}
            </>
          ) : null}
          {!scene.soir && (!dedans || changer) && (
            <div className="scd-gestes">
              <p>⏱ {PHRASES_SCENE.touche}</p>
              <input className="scl-prenom" value={prenom} maxLength={20} placeholder={PHRASES_SCENE.lienPrenom} onChange={(e) => setPrenom(e.target.value)} aria-label={PHRASES_SCENE.lienPrenom} />
              <div>
                {GESTES_SCENE.map((g) => (
                  <button key={g.cle} type="button" disabled={envoi} onClick={() => void entrer(g.cle)}>
                    <i>{g.e}</i>
                    {g.nom}
                  </button>
                ))}
              </div>
              <p className="scd-aide scl-aide">{PHRASES_SCENE.lienAide}</p>
            </div>
          )}
          {erreur && <p className="scd-erreur">{erreur}</p>}
        </>
      )}
      <style>{STYLES_SCENE_DU_JOUR + STYLES_LIEN}</style>
    </main>
  );
}

const STYLES_LIEN = `
body{margin:0;background:#12060F}
.scl{display:flex;flex-direction:column;gap:12px;max-width:520px;min-height:100dvh;box-sizing:border-box;margin:0 auto;padding:calc(14px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));
  background:radial-gradient(100% 38% at 50% 0%,rgba(255,46,154,.22),transparent 72%),linear-gradient(180deg,#1E0C18,#12060F 40%);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;line-height:1.45}
.scl-logo{align-self:flex-start;font-size:20px;font-weight:900;color:#FFF4E6;text-decoration:none}
.scl-logo b{color:#FF2E9A}
.scl-titre{margin:4px 0 0;font-size:22px;font-weight:900;line-height:1.2}
.scl-bouton{display:grid;place-items:center;text-decoration:none}
.scl .scd-puce{align-self:flex-start}
.scl-prenom{width:100%;box-sizing:border-box;margin:0 0 8px;padding:11px 14px;border:0;border-radius:14px;background:rgba(255,255,255,.09);color:#FFF4E6;font:inherit;font-size:16px}
.scl-prenom::placeholder{color:#B79FAA}
.scl-aide{margin-top:8px}
`;
