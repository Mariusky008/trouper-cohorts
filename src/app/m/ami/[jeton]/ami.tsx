"use client";

/**
 * 🔳 IL VIENT DE SCANNER LE QR CODE D'UN AMI (`docs/univers/album.md` § 38). Sans Mini-moi : il arrive dans une conversation avec lui, et la
 * retrouve s'il rescanne. Avec le sien : il demande à être ami, l'autre dit oui sur son écran, et leur conversation s'ouvre.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { deQui, type CarnetPublic, type EtatQr, type QrPublic } from "@/lib/direct/mini-clikme";
import type { LettrePublique } from "@/lib/direct/mini-lettres";
import { SceneMoi } from "../../[jeton]/moi-vivant";
import { appelMini } from "../../appel";
import { DateNaissance } from "../../date-naissance";
import { EcranMini, cleDuMot, garderIci, lireIci, miniDuTelephone } from "../../ecrans";

/** Leur conversation est-elle encore là ? (sans réseau : on le croit) */
async function encoreLa(lettre: string): Promise<boolean> {
  const cle = lireIci(cleDuMot(lettre));
  if (cle) {
    const r = await appelMini<object>({ action: "suite-lettre", lettre, cle });
    return r.erreur === undefined || r.statut !== 410;
  }
  const r = await appelMini<{ lettre: LettrePublique }>({ action: "voir-lettre", lettre });
  return r.erreur === undefined ? r.lettre?.etat === "ouverte" : r.statut !== 404;
}

export function Scanne({ qr, x }: { qr: string; x: QrPublic | null }) {
  const [vue, setVue] = useState<EtatQr | "attente" | "prete" | "perime">("attente");
  const [mini, setMini] = useState("");
  const [sien, setSien] = useState("");
  const [ne, setNe] = useState(true);
  const [naissance, setNaissance] = useState("");
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");

  /** Pas de Mini-moi ici : la conversation d'avant, ou une neuve. */
  const parler = useCallback(async () => {
    if (!x) return;
    const garde = `clikme-ami-${x.qui}`;
    const avant = lireIci(garde);
    const aller = (lettre: string) => window.location.replace(`/m/mot/${lettre}`);
    if (avant && (await encoreLa(avant))) return aller(avant);
    if (!x.bon) return setVue("perime");
    const r = await appelMini<{ lettre: string }>({ action: "qr-ouvrir", qr });
    if (r.erreur !== undefined || !r.lettre) {
      if (r.erreur !== undefined && r.statut === 410) return setVue("perime");
      return setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
    }
    garderIci(garde, r.lettre);
    aller(r.lettre);
  }, [qr, x]);

  const parti = useRef(false);
  useEffect(() => {
    if (parti.current || !x) return;
    parti.current = true;
    void (async () => {
      const m = miniDuTelephone();
      if (!m) return parler();
      const r = await appelMini<{ carnet: CarnetPublic }>({ jeton: m, action: "etat" });
      // (un Mini-moi effacé depuis : comme s'il n'en avait pas)
      if (r.erreur !== undefined && r.statut === 404) return parler();
      setMini(m);
      if (r.erreur === undefined) setSien((r.carnet?.roles.find((y) => y.cle === r.carnet?.role) ?? r.carnet?.roles[0])?.image ?? "");
      setVue("prete");
    })();
  }, [parler, x]);

  const demander = useCallback(
    async (confirme = false, sansBruit = false) => {
      if (!sansBruit) setAttente("Un instant…");
      const r = await appelMini<{ etat: EtatQr; ami: string; ne: boolean }>({ jeton: mini, action: "qr-demander", qr, confirme });
      if (!sansBruit) setAttente("");
      if (r.erreur !== undefined) {
        if (r.statut === 410) return setVue("perime");
        return sansBruit ? undefined : setErreur(r.erreur);
      }
      setErreur("");
      setNe(r.ne !== false);
      if (r.etat === "amis" && r.ami) return window.location.replace(`/m/${mini}#fil-${r.ami}`);
      if (r.etat) setVue(r.etat);
    },
    [mini, qr],
  );
  /** Il attend le oui, à côté de lui. */
  useEffect(() => {
    if (vue !== "demande") return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void demander(true, true), 3_000);
    return () => window.clearInterval(t);
  }, [vue, demander]);

  const versMoi = mini ? (
    <a className="pm-btn b" href={`/m/${mini}`} data-chez-moi>
      {ne ? "Aller dans mes messages" : "Finir mon Mini-moi"}
    </a>
  ) : null;
  if (!x || vue === "perime")
    return (
      <EcranMini plein decor="ange">
        <h1 style={{ marginTop: 120 }} data-qr-perime>
          Ce code a changé
        </h1>
        <p className="pm-sous" style={{ marginBottom: 24 }}>
          Demande à {x?.prenom ?? "ton ami"} de rouvrir le sien, et scanne-le à nouveau.
        </p>
        {versMoi ?? (
          <Link className="pm-btn b" href="/m" data-creer-le-mien>
            Créer mon Mini-moi
          </Link>
        )}
      </EcranMini>
    );
  if (vue === "attente")
    return (
      <EcranMini plein decor={x.role} erreur={erreur}>
        <h1 style={{ marginTop: 120 }}>On ouvre votre conversation…</h1>
        {erreur ? (
          <button
            type="button"
            className="pm-btn"
            style={{ marginTop: 24 }}
            onClick={() => {
              setErreur("");
              void parler();
            }}
            data-reessayer
          >
            Réessayer
          </button>
        ) : null}
      </EcranMini>
    );
  const dit = vue === "demande" ? "Je regarde ça !" : vue === "moi" ? "Mais… c’est moi !" : vue === "jeune" ? "Reviens me voir plus tard !" : "On devient amis ?";
  return (
    <EcranMini plein decor={x.role} attente={attente} erreur={erreur}>
      <SceneMoi role={x.role} image={x.image} alt={`Le Mini-moi ${deQui(x.prenom)}, assis`} dit={dit} hauteur={196} voisin={sien && vue !== "moi" ? { image: sien } : undefined} titre={<h1>{vue === "moi" ? "C’est ton propre code" : x.prenom}</h1>} />
      <div className="pm-sous-lui" style={{ display: "flex", flexDirection: "column", gap: 12 }} data-scanne={vue}>
        {vue === "prete" ? (
          <button type="button" className="pm-btn" onClick={() => void demander()} data-devenir-amis>
            Devenir amis
          </button>
        ) : vue === "age" ? (
          <>
            <DateNaissance change={setNaissance} />
            <button
              type="button"
              className="pm-btn"
              disabled={!naissance}
              onClick={() =>
                void appelMini({ jeton: mini, action: "dire-age", naissance }).then((r) => (r.erreur === undefined ? demander() : setErreur(r.erreur)))
              }
              data-dire-mon-age
            >
              C’est bon
            </button>
            <p className="pm-sous" style={{ margin: 0 }}>On ne la montre à personne.</p>
          </>
        ) : vue === "adulte" ? (
          <>
            <h2 style={{ textAlign: "center" }}>{x.prenom} a 18 ans ou plus.</h2>
            <button type="button" className="pm-btn" onClick={() => void demander(true)} data-demander-quand-meme>
              On se connaît, devenir amis
            </button>
            {versMoi}
          </>
        ) : vue === "demande" ? (
          <>
            <h2 style={{ textAlign: "center" }} role="status">
              {x.prenom} doit dire oui
            </h2>
            <p className="pm-sous" style={{ margin: 0 }}>
              C’est sur son écran. {ne ? "Tu peux aussi fermer\u00a0: vous vous retrouverez dans Messages." : "Ta demande est gardée\u00a0: tu peux finir ton Mini-moi."}
            </p>
            {versMoi}
          </>
        ) : (
          <>
            {vue === "jeune" ? <h2 style={{ textAlign: "center" }}>Ajouter un ami, c’est à partir de 15 ans.</h2> : <p className="pm-sous">C’est à ton ami de le scanner, avec son appareil photo.</p>}
            {versMoi}
          </>
        )}
      </div>
    </EcranMini>
  );
}
