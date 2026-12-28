"use client";

/**
 * 📅 MON ABONNEMENT (`docs/univers/album.md` § 22 bis, maquette https://claude.ai/artifact/KCmuqgVv4QWt88dAaM6YEE) : ce qu'il a, le prochain
 * paiement, et l'arrêter d'un toucher. Il s'ouvre depuis « Mon compte », si un abonnement est en cours.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { filmsEnMots, formuleDe, prixFormule, type AboPublic } from "@/lib/direct/mini-film";
import { appelMini } from "./appel";
import { EcranMini } from "./ecrans";

const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
/** (`undefined` : pas encore lu) */
function useAbo(jeton: string) {
  const [abo, setAbo] = useState<AboPublic | null>();
  const [erreur, setErreur] = useState("");
  const demander = async (action: string, plus: Record<string, unknown> = {}) => {
    const r = await appelMini<{ abo: AboPublic | null; url: string }>({ jeton, action, ...plus });
    if ("erreur" in r && r.erreur) return void setErreur(r.erreur);
    setErreur("");
    if ("url" in r && r.url) return void window.location.assign(r.url);
    if ("abo" in r) setAbo(r.abo ?? null);
  };
  useEffect(() => {
    let la = true;
    void appelMini<{ abo: AboPublic | null }>({ jeton, action: "mon-abonnement" }).then((r) => {
      if (!la) return;
      if ("erreur" in r && r.erreur) setErreur(r.erreur);
      else setAbo(("abo" in r && r.abo) || null);
    });
    return () => void (la = false);
  }, [jeton]);
  return { abo, erreur, demander };
}

/** La ligne dans « Mon compte » : rien s'il n'est pas abonné. */
export function RegleAbonnement({ jeton, ouvrir }: { jeton: string; ouvrir: () => void }) {
  const { abo } = useAbo(jeton);
  if (!abo) return null;
  return (
    <button type="button" className="pm-regle" onClick={ouvrir} data-regle-abonnement style={{ marginTop: 22 }}>
      <span style={{ flex: 1 }}>
        <b>Mon abonnement</b>
        <small>{abo.impaye ? "Le dernier paiement n’est pas passé" : abo.arrete ? `Il s’arrête le ${jour(abo.jusqua)}` : `${prixFormule(formuleDe(abo.formule)!)} par mois`}</small>
      </span>
    </button>
  );
}

export function MonAbonnement({ jeton, retour }: { jeton: string; retour: () => void }) {
  const { abo, erreur, demander } = useAbo(jeton);
  const [part, setPart] = useState(false);
  const faire = (action: string, plus?: Record<string, unknown>) => {
    setPart(true);
    void demander(action, plus).finally(() => setPart(false));
  };
  const f = formuleDe(abo?.formule);
  return (
    <EcranMini retour={retour} erreur={erreur}>
      <style>{STYLES}</style>
      <h1>Mon abonnement</h1>
      {abo && f ? (
        <>
          <dl className="pm-abo" data-abonnement={abo.impaye ? "impaye" : abo.arrete ? "arrete" : "actif"}>
            <div>
              <dt>Chaque mois</dt>
              <dd>{filmsEnMots(f.credits)}, et le nouveau Mini-moi</dd>
            </div>
            {abo.impaye ? null : (
              <div>
                <dt>{abo.arrete ? "Fin" : "Prochain paiement"}</dt>
                <dd>{abo.arrete ? `Le ${jour(abo.jusqua)}` : `${prixFormule(f)}, le ${jour(abo.jusqua)}`}</dd>
              </div>
            )}
          </dl>
          {abo.impaye ? <p className="pm-sous">Ta carte a été refusée. Mets-en une autre pour recevoir tes films du mois.</p> : null}
          {abo.arrete ? <p className="pm-sous">C’est arrêté, plus rien ne sera pris. Tes crédits et tes Mini-moi restent à toi.</p> : null}
          <Link className="pm-lien" style={{ alignSelf: "center", display: "flex", alignItems: "center" }} href="/m/retractation" data-renoncer>
            Abonné depuis moins de 14 jours ? Renoncer au contrat ici
          </Link>
          <div className="pm-pousse" />
          {abo.impaye ? (
            <button type="button" className="pm-btn" disabled={part} onClick={() => faire("changer-carte")} data-changer-carte>
              Changer de carte
            </button>
          ) : null}
          {abo.arrete ? (
            <button type="button" className="pm-btn" disabled={part} onClick={() => faire("arreter-abonnement", { arrete: false })} data-reprendre-abonnement>
              Reprendre l’abonnement
            </button>
          ) : (
            <button type="button" className="pm-btn b" disabled={part} style={{ marginTop: 10 }} onClick={() => faire("arreter-abonnement", { arrete: true })} data-arreter-abonnement>
              Arrêter l’abonnement
            </button>
          )}
        </>
      ) : abo === null ? (
        <p className="pm-sous" data-abonnement="aucun">
          Tu n’as pas d’abonnement en cours.
        </p>
      ) : null}
    </EcranMini>
  );
}

const STYLES = `
.pm-abo{margin:18px 0 14px;border-radius:22px;background:#2c1b3a;padding:4px 18px;font:700 16px/1.35 var(--pm-texte),sans-serif}
.pm-abo div{display:flex;justify-content:space-between;gap:16px;padding:16px 0}
.pm-abo div+div{border-top:1px solid #ffffff1f}
.pm-abo dt{color:#dccfe6;flex:none}
.pm-abo dd{margin:0;text-align:right;text-wrap:balance}
`;
