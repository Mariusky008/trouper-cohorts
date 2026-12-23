"use client";

/**
 * 🎭 LE PETIT CLIKME (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 15 et 44) :
 *   · Jouer : « Salut Kilian, qui joue ? », ses six rôles, ceux qui sont fermés sous leur cadenas ;
 *   · Moi : son Mini-moi, ses souvenirs, son lien, le réglage du figurant, tout effacer.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ROLES_MINI, costume, chezQui, roleMini, type CarnetPublic, type RoleMini } from "@/lib/direct/mini-clikme";
import { Cadenas, EcranMini, SurLeSocle, Trace, garderSurLeTelephone } from "../ecrans";

type Onglet = "jouer" | "moi";
const jourEnMots = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

export function Petit({ jeton }: { jeton: string }) {
  const [c, setC] = useState<CarnetPublic | null | undefined>(undefined);
  const [onglet, setOnglet] = useState<Onglet>("jouer");
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const [ferme, setFerme] = useState<RoleMini | null>(null);

  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const r = await fetch("/api/mini", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as { carnet?: CarnetPublic; efface?: boolean; error?: string };
        if (r.status === 404) {
          setC(null);
          return null;
        }
        if (!r.ok) {
          setErreur(j.error || "Ça n’a pas marché. Réessaie.");
          return null;
        }
        if (j.carnet) setC(j.carnet);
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
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("etat").then((j) => j?.carnet && garderSurLeTelephone(jeton));
  }, [appel, jeton]);

  if (c === undefined)
    return (
      <EcranMini erreur={erreur}>
        {erreur ? (
          <button type="button" className="pm-btn b" onClick={() => void appel("etat")}>
            Réessayer
          </button>
        ) : (
          <p className="pm-sous" role="status">
            Il arrive…
          </p>
        )}
      </EcranMini>
    );
  if (c === null)
    return (
      <EcranMini>
        <h1 style={{ marginTop: 80 }}>Ce lien n’est plus valable.</h1>
      </EcranMini>
    );

  const moi = c.roles.find((r) => r.cle === c.role) ?? c.roles[0];
  const sien = roleMini(c.role);
  const nav = (
    <nav className="pm-nav" aria-label="Menu">
      {(
        [
          ["jouer", "Jouer"],
          ["moi", "Moi"],
        ] as const
      ).map(([cle, nom]) => (
        <button key={cle} type="button" aria-current={onglet === cle ? "page" : undefined} onClick={() => setOnglet(cle)} data-onglet-mini={cle}>
          <Trace t={cle} />
          <span>{nom}</span>
        </button>
      ))}
    </nav>
  );

  if (onglet === "moi") {
    const n = c.souvenirs.length;
    const vides = Math.max(0, 6 - n);
    const envoyer = async () => {
      const url = `${window.location.origin}/m/${jeton}`;
      if (navigator.share) await navigator.share({ title: "Mon Mini-moi", url }).catch(() => undefined);
      else {
        await navigator.clipboard?.writeText(url).catch(() => undefined);
        setErreur("Lien copié. Garde-le pour toi : il ouvre ton Mini-moi.");
      }
    };
    return (
      <EcranMini nav={nav} attente={attente} erreur={erreur}>
        <SurLeSocle src={moi.image} nom={sien.nom} dit={n > 1 ? "On en a vécu, des trucs !" : "Tout neuf, déjà culotté."} hauteur={172} boite={256} />
        <div style={{ textAlign: "center", marginTop: 16 }}>
          <div style={{ font: "800 34px/1 var(--pm-titre),sans-serif", color: "#ffd23f" }} data-nb-souvenirs>
            {n} souvenir{n > 1 ? "s" : ""}
          </div>
          <div style={{ fontSize: 15, color: "#d9cbe4", marginTop: 4 }}>
            Né {chezQui(c.commerce)}, le {jourEnMots(c.ne)}
          </div>
        </div>
        <div className="pm-souvenirs">
          {c.souvenirs.map((x) => {
            const r = c.roles.find((y) => y.cle === x.role) ?? moi;
            return (
              <div key={x.id} className="pm-souvenir" role="img" aria-label={`${x.lieu}, le ${jourEnMots(x.le)}`} data-souvenir>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {x.photo ? <img src={x.photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.image} alt="" style={{ position: "absolute", left: "50%", bottom: -6, height: 90, maxWidth: "none", transform: "translateX(-50%)" }} />
              </div>
            );
          })}
          {Array.from({ length: vides }, (_, i) => (
            <div key={i} className="pm-souvenir vide" aria-hidden="true">
              ?
            </div>
          ))}
        </div>
        <button type="button" className="pm-regle" role="switch" aria-checked={c.figurant === true} onClick={() => void appel("figurant", { oui: c.figurant !== true })} data-regle-figurant style={{ marginTop: 22 }}>
          <span style={{ flex: 1 }}>
            <b>Les commerçants de {c.ville}</b>
            <small>{c.figurant ? "Peuvent me demander de jouer" : "Ne peuvent pas me demander (à partir de 18 ans)"}</small>
          </span>
          <span className="pm-inter">
            <i />
          </span>
        </button>
        <button type="button" className="pm-btn b" style={{ marginTop: 12 }} onClick={() => void envoyer()} data-mon-lien>
          M’envoyer mon lien
        </button>
        <button
          type="button"
          style={{ background: "none", border: 0, color: "#d9cbe4", textDecoration: "underline", font: "inherit", fontSize: 14, minHeight: 44, marginTop: 10, cursor: "pointer" }}
          onClick={async () => {
            if (!window.confirm("Tout effacer ? Ton Mini-moi, tes souvenirs et ton avis.")) return;
            if (await appel("effacer", {}, "On efface…")) {
              garderSurLeTelephone("");
              setC(null);
            }
          }}
          data-effacer-mini
        >
          Tout effacer
        </button>
      </EcranMini>
    );
  }

  const vu = ferme ? roleMini(ferme) : sien;
  return (
    <EcranMini nav={nav} attente={attente} erreur={erreur}>
      <h1>Salut {c.prenom}, qui joue ?</h1>
      <SurLeSocle src={ferme ? costume(ferme) : moi.image} nom={vu.nom} dit={ferme ? "Sors-moi de là !" : sien.salut} hauteur={250} boite={370} />
      <h2 style={{ marginTop: 22 }}>Mes Mini-moi</h2>
      <div className="pm-coffre">
        {ROLES_MINI.map((r) => {
          const o = c.roles.find((x) => x.cle === r.cle);
          return (
            <button
              key={r.cle}
              type="button"
              className={o ? "" : "ferme"}
              aria-pressed={vu.cle === r.cle}
              aria-label={o ? r.nom : `${r.nom}, fermé`}
              onClick={() => {
                setFerme(o ? null : r.cle);
                if (o && r.cle !== c.role) void appel("role", { role: r.cle });
              }}
              data-coffre={r.cle}
              data-ouvert={o ? "" : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o ? o.image : costume(r.cle)} alt="" />
              {o ? null : <Cadenas />}
            </button>
          );
        })}
      </div>
    </EcranMini>
  );
}
