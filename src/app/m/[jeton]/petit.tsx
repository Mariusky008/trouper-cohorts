"use client";

/**
 * 🎭 LE PETIT CLIKME (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 15 et 44) :
 *   · Jouer : « Salut Kilian, qui joue ? », ses six rôles, ceux qui sont fermés sous leur cadenas, puis la scène (`scene.tsx`) ;
 *   · Moi : son Mini-moi, ses souvenirs, son lien, le réglage du figurant, tout effacer.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ROLES_MINI, costume, chezQui, estRoleMini, roleMini, ilYA, souvenirDuJour, type CarnetPublic, type RoleMini } from "@/lib/direct/mini-clikme";
import { Cadenas, EcranMini, SurLeSocle, Trace, garderSurLeTelephone } from "../ecrans";
import { IlEstAToi, JeReviens, Payer, TroisFacons } from "./ouvrir";
import { Inviter, MonBillet, OuvrirUnCadenas } from "./places";
import { QueFaire, Studio, UnSouvenir, type Depart } from "./scene";

type Onglet = "jouer" | "moi";
/** Ce qui est ouvert par-dessus les onglets. */
type Ouvert = { quoi: "faire" } | { quoi: "scene"; depart: Depart; no: number } | { quoi: "souvenir"; id: string } | { quoi: "inviter" } | { quoi: "cadenas"; role: RoleMini | null } | { quoi: "billet" } | { quoi: "facons" | "revenir" | "payer" | "ouvert"; role: RoleMini } | null;
const jourEnMots = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

export function Petit({ jeton }: { jeton: string }) {
  const [c, setC] = useState<CarnetPublic | null | undefined>(undefined);
  const [onglet, setOnglet] = useState<Onglet>("jouer");
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const [ouvert, setOuvert] = useState<Ouvert>(null);
  const [ferme, setFerme] = useState<RoleMini | null>(null);

  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const r = await fetch("/api/mini", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as { carnet?: CarnetPublic; efface?: boolean; url?: string; error?: string };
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
  /** 🔓 Il se fabrique (gagné ou payé), puis « Il est à toi ». */
  const fabriquer = useCallback(
    (role: RoleMini) =>
      appel("ouvrir", { role }, "Il enfile son costume. Une petite minute…").then((j) => {
        if (!j) return;
        setFerme(null);
        setOuvert({ quoi: "ouvert", role });
        window.scrollTo(0, 0);
      }),
    [appel],
  );
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("etat").then((j) => {
      if (!j?.carnet) return;
      garderSurLeTelephone(jeton);
      // (il arrive de chez le pro : ses trois places d'abord)
      if (window.location.hash === "#inviter" && !j.carnet.billet?.dort) {
        window.history.replaceState(null, "", window.location.pathname);
        setOuvert({ quoi: "inviter" });
        void appel("places");
        return;
      }
      // (il revient du comptoir avec un cadenas à ouvrir, ou du paiement avec un Mini-moi à lui)
      const suite = window.location.hash;
      if (suite) window.history.replaceState(null, "", window.location.pathname);
      const role = suite.startsWith("#ouvrir-") ? suite.slice(8) : "";
      if (estRoleMini(role) && j.carnet.droits.includes(role)) void fabriquer(role);
      else if (suite === "#cadenas" && j.carnet.cles > 0) setOuvert({ quoi: "cadenas", role: null });
    });
  }, [appel, fabriquer, jeton]);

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
  const ouvrir = (o: Ouvert) => {
    setErreur("");
    setFerme(null);
    setOuvert(o);
    window.scrollTo(0, 0);
  };
  const inviter = () => {
    ouvrir({ quoi: "inviter" });
    void appel("places");
  };
  const toutEffacer = async () => {
    if (!window.confirm("Tout effacer, pour toujours ? Tous tes Mini-moi, tes souvenirs et ton avis.")) return;
    if (await appel("effacer", {}, "On efface…")) {
      garderSurLeTelephone("");
      setC(null);
    }
  };
  if (c.billet?.dort) return <MonBillet c={c} billet={c.billet} erreur={erreur} attente={attente} effacer={() => void toutEffacer()} />;
  if (ouvert?.quoi === "billet" && c.billet) return <MonBillet c={c} billet={c.billet} erreur={erreur} attente={attente} retour={() => ouvrir(null)} />;
  if (ouvert?.quoi === "inviter") return <Inviter c={c} photo={c.photo} erreur={erreur} retour={() => ouvrir(null)} envoyee={(place) => void appel("place-envoyee", { place })} />;
  if (ouvert?.quoi === "cadenas" && c.cles > 0)
    return (
      <OuvrirUnCadenas
        c={c}
        choisi={ouvert.role}
        erreur={erreur}
        attente={attente}
        retour={() => ouvrir(null)}
        ouvrir={(role) => void fabriquer(role)}
      />
    );
  if (ouvert?.quoi === "facons")
    return <TroisFacons c={c} role={ouvert.role} erreur={erreur} retour={() => ouvrir(null)} inviter={inviter} revenir={() => ouvrir({ quoi: "revenir", role: ouvert.role })} payer={() => ouvrir({ quoi: "payer", role: ouvert.role })} />;
  if (ouvert?.quoi === "revenir") return <JeReviens c={c} role={ouvert.role} retour={() => ouvrir({ quoi: "facons", role: ouvert.role })} />;
  if (ouvert?.quoi === "payer")
    return (
      <Payer
        c={c}
        role={ouvert.role}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir({ quoi: "facons", role: ouvert.role })}
        acheter={(tous) =>
          void appel("acheter", { role: ouvert.role, tous, renonce: true }, "On ouvre le paiement…").then((j) => {
            if (j?.url) window.location.assign(j.url);
          })
        }
      />
    );
  if (ouvert?.quoi === "ouvert") return <IlEstAToi c={c} role={ouvert.role} jouer={() => ouvrir({ quoi: "faire" })} voir={() => ouvrir(null)} />;
  const x = ouvert?.quoi === "souvenir" ? c.souvenirs.find((y) => y.id === ouvert.id) : undefined;
  if (x)
    return (
      <UnSouvenir
        c={c}
        x={x}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(null)}
        refaire={() => ouvrir(x.scene ? { quoi: "scene", depart: x.scene, no: 0 } : { quoi: "faire" })}
        retirer={() => void appel("retirer-souvenir", { id: x.id }, "On le retire…").then((j) => j && ouvrir(null))}
      />
    );
  if (ouvert?.quoi === "faire") return <QueFaire c={c} retour={() => ouvrir(null)} onIdee={(idee) => ouvrir({ quoi: "scene", depart: { idee }, no: 0 })} />;
  if (ouvert?.quoi === "scene")
    return (
      <Studio
        key={`${ouvert.depart.idee} ${ouvert.no}`}
        c={c}
        depart={ouvert.depart}
        retour={() => ouvrir({ quoi: "faire" })}
        changerRole={(role) => void appel("role", { role })}
        garder={async (scene) => Boolean(await appel("scene", scene))}
        encore={() => ouvrir({ quoi: "faire" })}
        erreur={erreur}
      />
    );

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
              <button key={x.id} type="button" className="pm-souvenir" onClick={() => ouvrir({ quoi: "souvenir", id: x.id })} aria-label={`${x.lieu || x.phrase}, le ${jourEnMots(x.le)}`} data-souvenir={x.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {x.photo ? <img src={x.photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                {/* (une scène composée ici est déjà complète) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {x.scene ? null : <img src={r.image} alt="" style={{ position: "absolute", left: "50%", bottom: -6, height: 90, maxWidth: "none", transform: "translateX(-50%)" }} />}
              </button>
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
          className="pm-lien"
          onClick={() => void toutEffacer()}
          data-effacer-mini
        >
          Tout effacer
        </button>
      </EcranMini>
    );
  }

  const rappel = souvenirDuJour(c.souvenirs);
  const vu = ferme ? roleMini(ferme) : sien;
  return (
    <EcranMini nav={nav} attente={attente} erreur={erreur}>
      <h1>Salut {c.prenom}, qui joue ?</h1>
      <SurLeSocle src={ferme ? costume(ferme) : moi.image} nom={vu.nom} dit={ferme ? "Sors-moi de là !" : sien.salut} hauteur={rappel ? 196 : 250} boite={rappel ? 296 : 370} />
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
      {c.billet ? (
        <button type="button" className="pm-rappel" onClick={() => ouvrir({ quoi: "billet" })} data-voir-billet>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.billet.photo ? <img src={c.billet.photo} alt="" /> : null}
          <span>
            {c.billet.ami} t’attend : {c.billet.commerce}
          </span>
        </button>
      ) : rappel ? (
        <button type="button" className="pm-rappel" onClick={() => ouvrir({ quoi: "souvenir", id: rappel.id })} data-rappel>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {rappel.photo ? <img src={rappel.photo} alt="" /> : null}
          <span>{ilYA(rappel.le)}, tu t’en souviens ?</span>
        </button>
      ) : null}
      <div className="pm-pousse" />
      {ferme && c.droits.includes(ferme) ? (
        <button type="button" className="pm-btn" style={{ background: "#ffd23f", color: "#1c1026" }} onClick={() => void fabriquer(ferme)} data-ouvrir-paye>
          L’ouvrir
        </button>
      ) : ferme || (c.cles > 0 && c.roles.length < ROLES_MINI.length) ? (
        c.cles > 0 ? (
          <button type="button" className="pm-btn" style={{ background: "#ffd23f", color: "#1c1026", marginBottom: ferme ? 0 : 10 }} onClick={() => ouvrir({ quoi: "cadenas", role: ferme })} data-j-ouvre>
            {ferme ? "L’ouvrir" : `Ouvrir ${c.cles > 1 ? `${c.cles} cadenas` : "un cadenas"}`}
          </button>
        ) : (
          <button type="button" className="pm-btn" onClick={() => ferme && ouvrir({ quoi: "facons", role: ferme })} data-comment-l-ouvrir>
            L’ouvrir
          </button>
        )
      ) : c.droits.length ? (
        <button type="button" className="pm-btn" style={{ background: "#ffd23f", color: "#1c1026", marginBottom: 10 }} onClick={() => setFerme(c.droits[0])} data-droits>
          {c.droits.length > 1 ? `${c.droits.length} Mini-moi à ouvrir` : "Un Mini-moi à ouvrir"}
        </button>
      ) : null}
      {ferme ? null : (
        <button type="button" className="pm-btn" onClick={() => ouvrir({ quoi: "faire" })} data-c-est-parti>
          C’est parti
        </button>
      )}
    </EcranMini>
  );
}
