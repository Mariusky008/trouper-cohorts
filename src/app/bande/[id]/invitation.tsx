"use client";

/**
 * 🎟️ L'invitation, telle que l'ami la voit (`page.tsx`) : la table, les raisons, « Prendre ma place ». Avec une figurine
 * sur ce téléphone, il s'assoit tout de suite et retrouve sa bande dans Mes bandes ; sans, l'invitation est gardée
 * (`MEMOIRE_INVITATION`) le temps qu'il crée la sienne : Mes bandes le fera asseoir ensuite.
 */
import { useEffect, useState } from "react";
import { STYLES_TABLE, TableBande, placesAutour, type PlaceTable } from "@/app/collection/table-bande";
import { MEMOIRE_INVITATION, PHRASES_MES_BANDES as P, PLACES_BANDE, type InvitationBandeVue } from "@/lib/direct/mes-bandes";

const VERS_MES_BANDES = "/collection#groupes";

export function InvitationBande({ invitation: inv, id, aUneFigurine, univers = false }: { invitation: InvitationBandeVue | null; id: string; aUneFigurine: boolean; /** l'atelier du selfie ouvert à tous (`universPourTous`) */ univers?: boolean }) {
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  // (le bouton répond une fois la page prête)
  const [pret, setPret] = useState(false);
  useEffect(() => void Promise.resolve().then(() => setPret(true)), []);

  if (!inv)
    return (
      <main className="ib">
        <section className="ib-fin">
          <h1>{P.partie}</h1>
          <a className="ib-bouton" href="/collection">
            ClikMe
          </a>
        </section>
        <style>{STYLES_INVITATION}</style>
      </main>
    );

  const hote = inv.assis.find((a) => a.hote) ?? inv.assis[0];
  const centre: PlaceTable = hote ? { cle: "hote", prenom: hote.prenom, figurine: hote.figurine } : null;
  const autres: PlaceTable[] = inv.assis.filter((a) => a !== hote).map((a, i) => ({ cle: `a${i}`, prenom: a.prenom, figurine: a.figurine }));
  const deja = inv.assis.filter((a) => a !== hote).map((a) => a.prenom);

  async function prendre() {
    setErreur("");
    if (!aUneFigurine) {
      try {
        window.localStorage.setItem(MEMOIRE_INVITATION, id);
      } catch {
        /* rien : l'adresse le porte aussi */
      }
      // (🐞 l'audit du 18/12 : tout droit au selfie, l'invitation dans l'adresse — l'inscription le ramène à sa place)
      window.location.assign(univers ? `/univers/figurine?invite=${encodeURIComponent(id)}` : `/collection?bande-amis=${encodeURIComponent(id)}${VERS_MES_BANDES.slice("/collection".length)}`);
      return;
    }
    setOccupe(true);
    const r = await fetch("/api/direct/bande-amis", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "rejoindre", bande: id }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { error?: string; procheSeulement?: true };
    setOccupe(false);
    if (!r?.ok) return setErreur(j.error || "Pas de réseau.");
    // (🧭 lot L3 : table pleine, ou déjà à une autre table — il est devenu proche : vos conversations)
    window.location.assign(j.procheSeulement ? "/collection#proches" : VERS_MES_BANDES);
  }

  return (
    <main className="ib">
      <section className="ib-carte">
        <TableBande places={placesAutour(centre, autres, PLACES_BANDE)} />
        <div className="ib-reste">{inv.libres ? P.invReste(inv.libres) : P.complete}</div>
        {inv.mot ? <p className="ib-mot">« {inv.mot} »</p> : null}
      </section>
      <h1>{P.invPage(inv.hote.prenom)}</h1>
      <p className="ib-sous">{P.invDeja(deja)}</p>
      {inv.libres > 0 ? (
        <div className="ib-place">
          <span className="ib-sil" aria-hidden="true" />
          <span>
            <b>{P.taPlace}</b>
            <small>{aUneFigurine ? P.taPlaceSousDeja : P.taPlaceSous}</small>
          </span>
        </div>
      ) : null}
      <ul className="ib-raisons">
        {P.raisons.map((r) => (
          <li key={r.t}>
            <span aria-hidden="true">{r.e}</span>
            <span>
              <b>{r.t}</b>
              <small>{r.s}</small>
            </span>
          </li>
        ))}
      </ul>
      {/* (🧭 lot L3 : le lien de la table est aussi celui de « ＋ Ajouter un proche » — pleine, on devient proches) */}
      {inv.libres > 0 ? null : <p className="ib-sous">{P.pleine}</p>}
      <button type="button" className="ib-bouton" onClick={() => void prendre()} disabled={occupe} data-prendre-place {...(pret ? { "data-pret": "" } : {})}>
        {inv.libres > 0 ? P.prendre : P.devenirProches}
      </button>
      {erreur ? (
        <p className="ib-erreur" role="alert">
          {erreur}
        </p>
      ) : null}
      <p className="ib-mini">{P.privee}</p>
      <style>{STYLES_TABLE + STYLES_INVITATION}</style>
    </main>
  );
}

const STYLES_INVITATION = `
body{margin:0;background:#0c0a18}
.ib{min-height:100dvh;max-width:520px;margin:0 auto;padding:calc(16px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom));box-sizing:border-box;color:#f3f0ff;font-family:var(--font-poppins,system-ui),system-ui,sans-serif;background:radial-gradient(600px 300px at 50% -10%,#241c4d,transparent 70%)}
.ib-carte{border-radius:26px;overflow:hidden;background:linear-gradient(160deg,#3d1d3f,#1b1734 65%);border:1px solid rgba(255,61,139,.33)}
.ib-reste{padding:4px 16px 14px;text-align:center;color:#ffb347;font-weight:800;font-size:15px}
.ib-mot{margin:-4px 16px 16px;text-align:center;color:#f3f0ff;font-size:15px}
.ib h1{margin:22px 4px 4px;font-size:30px;font-weight:800;line-height:1.08;text-wrap:balance}
.ib-sous{margin:4px 4px 0;color:#b4acd6;font-size:15.5px}
.ib-place{display:flex;align-items:center;gap:12px;margin:16px 0 4px;padding:14px;border:1.5px dashed rgba(255,179,71,.6);border-radius:18px;animation:tb-sallume 2.4s ease-in-out infinite}
.ib-place b,.ib-raisons b{display:block;font-size:15.5px}
.ib-place small,.ib-raisons small{display:block;color:#b4acd6;font-size:14px;line-height:1.4}
.ib-sil{flex:none;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 50% 38%,rgba(255,255,255,.25) 0 22%,transparent 23%),radial-gradient(circle at 50% 100%,rgba(255,255,255,.25) 0 40%,transparent 41%),rgba(255,255,255,.06)}
.ib-raisons{list-style:none;margin:16px 0;padding:0}
.ib-raisons li{display:flex;gap:12px;margin-bottom:8px;padding:12px;border-radius:18px;background:rgba(255,255,255,.04)}
.ib-raisons li>span:first-child{font-size:24px;line-height:1}
.ib-bouton{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;border:0;border-radius:18px;background:#ff3d8b;box-shadow:0 8px 24px rgba(255,61,139,.33);color:#fff;font:inherit;font-size:17px;font-weight:800;text-decoration:none;cursor:pointer}
.ib-bouton:disabled{opacity:.6}
.ib-bouton:focus-visible{outline:3px solid #fff;outline-offset:2px}
.ib-erreur{margin:10px 0 0;text-align:center;color:#ff9fb8;font-size:14px}
.ib-mini{margin:10px 0 0;text-align:center;color:#b4acd6;font-size:12.5px}
.ib-fin{padding-top:30vh;text-align:center}
@media (prefers-reduced-motion:reduce){.ib-place{animation:none}}
`;
