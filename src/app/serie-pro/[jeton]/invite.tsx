"use client";

/**
 * 🎬 CLIKME PRO — LE LIEN D'UN EMPLOYÉ : son selfie (et son accord), son caractère, sa voix ; « Sortir de la série » quand
 * il veut (son Mini-moi est effacé). Le serveur : `/api/serie-pro/invitation`.
 */
import { useCallback, useEffect, useState } from "react";
import type { Ton } from "@/lib/direct/serie-pro";
import { Fiche, Rond, STYLES_SERIE, type PersonnagePublic, type Reglage } from "@/app/autour-de-moi/assistante/serie/commun";
import { Selfie } from "@/app/autour-de-moi/assistante/serie/ma-serie";

type Etat = { commerce: { nom: string; metier: string }; ton: Ton; moi: PersonnagePublic };

export function Invite({ jeton }: { jeton: string }) {
  const [etat, setEtat] = useState<Etat | null | undefined>(undefined);
  const [ecran, setEcran] = useState<"selfie" | "fiche" | "fini" | "sorti">("selfie");
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const [v, setV] = useState<Reglage | null>(null);

  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const r = await fetch("/api/serie-pro/invitation", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as Partial<Etat> & { error?: string; sorti?: boolean };
        if (r.status === 404 && action === "etat") {
          setEtat(null);
          return null;
        }
        if (!r.ok) {
          setErreur(j.error || "Ça n’a pas marché. Réessaie.");
          return null;
        }
        if (j.moi) setEtat(j as Etat);
        return j;
      } catch {
        setErreur("Pas de réseau. Réessaie.");
        return null;
      } finally {
        if (mot) setAttente("");
      }
    },
    [jeton],
  );

  useEffect(() => {
    void appel("etat").then((j) => {
      if (j?.moi) {
        setV({ caracteres: j.moi.caracteres, jauges: j.moi.jauges, voix: j.moi.voix });
        if (j.moi.fabrication !== "attend-selfie") setEcran("fiche");
      }
    });
  }, [appel]);

  const err = erreur ? <div className="erreur">{erreur}</div> : null;
  const voile = attente ? (
    <div className="gen" role="status">
      <i className="charge" />
      {attente}
    </div>
  ) : null;

  return (
    <div className="sp">
      <style>{STYLES_SERIE}</style>
      {etat === undefined && <div className="corps" />}
      {(etat === null || ecran === "sorti") && (
        <div className="corps" style={{ textAlign: "center", paddingTop: 80 }}>
          <div className="titre-grand">{ecran === "sorti" ? "Tu n’es plus dans la série." : "Ce lien n’est plus valable."}</div>
          <p className="sous">{ecran === "sorti" ? "Ton Mini-moi est effacé. Il ne jouera plus dans aucun épisode." : "Demande un nouveau lien à ton patron."}</p>
        </div>
      )}
      {etat && ecran === "selfie" && (
        <>
          <div className="corps" style={{ paddingTop: 30, flex: "none" }}>
            <div className="titre-grand">
              {etat.moi.nom}, tu entres dans <em>la série de {etat.commerce.nom}</em>.
            </div>
            <p className="sous">Un selfie, et on en fait ton Mini-moi. Tu choisis ensuite ton caractère et ta voix.</p>
          </div>
          <Selfie p={etat.moi} moi erreur={err} onEnvoyer={async (selfie) => Boolean(await appel("selfie", { selfie, accord: true }, "On fabrique ton Mini-moi…"))} onSuite={() => setEcran("fiche")} />
        </>
      )}
      {etat && v && ecran === "fiche" && (
        <>
          <div className="haut">
            <h2>Ton caractère</h2>
          </div>
          <div className="corps">
            <Fiche
              p={etat.moi}
              ton={etat.ton}
              valeur={v}
              onChange={setV}
              avant={
                <div style={{ textAlign: "center" }}>
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
                    <Rond p={etat.moi} gd />
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900 }}>{etat.moi.nom}</div>
                  <div className="sous">
                    {etat.moi.metier} · {etat.commerce.nom}
                  </div>
                </div>
              }
            />
            {err}
            <button
              type="button"
              className="puce"
              style={{ marginTop: 18 }}
              onClick={async () => {
                if (!window.confirm("Sortir de la série ? Ton Mini-moi sera effacé.")) return;
                if (await appel("sortir")) setEcran("sorti");
              }}
              data-sortir
            >
              Sortir de la série
            </button>
          </div>
          <div className="bas">
            <button type="button" className="btn" onClick={async () => (await appel("fiche", { ...v })) && setEcran("fini")} data-valider>
              Valider
            </button>
          </div>
        </>
      )}
      {etat && ecran === "fini" && (
        <div className="corps" style={{ textAlign: "center", paddingTop: 60 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
            <Rond p={etat.moi} gd />
          </div>
          <div className="titre-grand">C’est fait&nbsp;!</div>
          <p className="sous">Tu joues dans la série de {etat.commerce.nom}. Garde ce lien : il te permet de changer ton caractère, ou de sortir de la série quand tu veux.</p>
          <button type="button" className="btn gris petit" onClick={() => setEcran("fiche")}>
            Changer mon caractère
          </button>
        </div>
      )}
      {voile}
    </div>
  );
}
