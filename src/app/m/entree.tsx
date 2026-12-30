"use client";

/**
 * 🚪 L'ENTRÉE (`docs/univers/mini-clikme.md` § 3.8) : il a déjà un Mini-moi sur ce téléphone, il est chez lui. Sinon : son
 * selfie, son prénom et sa ville, puis (sauf pour les 50 premiers, `docs/accueil.md`) 2,99 € pour le trio (lui, son Ange et son Démon). Chez un pro, c'est l'avis qui l'offre : son QR a son propre chemin.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { appelMini } from "./appel";
import { EcranMini, LeTrio, garderSurLeTelephone, miniDuTelephone } from "./ecrans";
import { Payer, acheterLePremier } from "./[jeton]/ouvrir";
import { resteEnMots, type Offre } from "./premiers";
import { MonSelfie, garderSelfie } from "./selfie";

/** Le trio commence par lui : son Ange et son Démon se font à partir de lui. */
const role = "normal";

export function Entree({ vente, code, offre: ouverte }: { vente: boolean; code: string; /** 🥇 il reste des places offertes */ offre: Offre | null }) {
  const [vue, setVue] = useState<"attente" | "accueil" | "selfie" | "payer" | "complet">("attente");
  const [offre, setOffre] = useState(ouverte);
  /** pourquoi il n'a pas eu de place */
  const [refus, setRefus] = useState("");
  const [selfie, setSelfie] = useState("");
  const [f, setF] = useState({ prenom: "", ville: "" });
  const [attente, setAttente] = useState("");
  const [erreur, setErreur] = useState("");
  const peut = vente || Boolean(code || ouverte);
  useEffect(() => {
    const jeton = miniDuTelephone();
    if (jeton) return window.location.replace(`/m/${jeton}${window.location.hash}`);
    // (`#selfie` : il vient prendre sa place à côté d'un ami, `place-libre.tsx`)
    const t = window.setTimeout(() => setVue(window.location.hash === "#selfie" && peut ? "selfie" : "accueil"), 0);
    return () => window.clearTimeout(t);
  }, [peut]);
  const aller = (v: typeof vue) => {
    setErreur("");
    setVue(v);
    window.scrollTo(0, 0);
  };

  /** 🥇 Sa place se prend ici, selfie en main : regarder la page n'en bloque aucune. */
  const prendreMaPlace = () => {
    setErreur("");
    setAttente("On te garde ta place…");
    void appelMini<{ mini: string }>({ action: "commencer", role, ...f, offre: true }).then((r) => {
      if (r.erreur === undefined && r.mini) {
        garderSurLeTelephone(r.mini);
        garderSelfie(selfie);
        return window.location.assign(`/m/${r.mini}`);
      }
      setAttente("");
      if (r.erreur !== undefined && (r.statut === 409 || r.statut === 429)) {
        setRefus(r.statut === 409 ? "" : r.erreur);
        setOffre(null);
        return aller("complet");
      }
      setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
    });
  };

  if (vue === "attente") return <EcranMini>{null}</EcranMini>;
  if (vue === "complet")
    return (
      <EcranMini retour={() => aller("selfie")}>
        <LeTrio images={{}} hauteur={210} />
        <h1 style={{ marginTop: 18 }} data-complet={refus ? "ici" : "tout"}>
          {refus ? "Pas de place offerte ici" : "La dernière place vient de partir"}
        </h1>
        <p className="pm-sous">{refus || "Les places offertes sont toutes prises."} {vente ? "Ton selfie est prêt : le trio coûte 2,99 €, une seule fois." : "Reviens bientôt."}</p>
        <div className="pm-pousse" />
        {vente ? (
          <button type="button" className="pm-btn" onClick={() => aller("payer")} data-continuer-payer>
            Continuer pour 2,99 €
          </button>
        ) : null}
      </EcranMini>
    );
  if (vue === "payer")
    return (
      <Payer
        c={{ roles: [], droits: [], role }}
        role={role}
        premier
        code={code}
        attente={attente}
        erreur={erreur}
        retour={() => aller("selfie")}
        offrir={(x) => {
          setErreur("");
          setAttente("On regarde ton code…");
          void appelMini<{ mini: string }>({ action: "commencer", role, ...f, code: x }).then((r) => {
            if (r.erreur === undefined && r.mini) {
              garderSurLeTelephone(r.mini);
              garderSelfie(selfie);
              return window.location.assign(`/m/${r.mini}`);
            }
            setAttente("");
            setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
          });
        }}
        acheter={(accord) => {
          setErreur("");
          setAttente("On ouvre le paiement…");
          void (async () => {
            const r = await appelMini<{ mini: string }>({ action: "commencer", role, ...f });
            if (r.erreur === undefined && r.mini) {
              // (dès maintenant : s'il ferme la page du paiement, il retrouve où il en était)
              garderSurLeTelephone(r.mini);
              garderSelfie(selfie);
              const refus = await acheterLePremier(r.mini, role, accord);
              if (!refus) return;
              // (son petit ClikMe est ouvert : c'est là qu'il réessaie)
              window.location.assign(`/m/${r.mini}`);
              return;
            }
            setAttente("");
            setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
          })();
        }}
      />
    );
  if (vue === "selfie") {
    const pret = Boolean(selfie && f.prenom.trim() && f.ville.trim());
    return (
      <EcranMini retour={() => aller("accueil")} erreur={erreur} attente={attente}>
        <h1>Un selfie, trois Mini-moi</h1>
        <MonSelfie selfie={selfie} choisi={setSelfie} rate={setErreur} />
        <form
          style={{ display: "contents" }}
          onSubmit={(e) => {
            e.preventDefault();
            if (pret && !attente) (offre ? prendreMaPlace : () => aller("payer"))();
          }}
        >
          <div className="pm-cote">
            <label className="pm-l">
              Prénom
              <input className="pm-champ" value={f.prenom} maxLength={30} autoComplete="given-name" onChange={(e) => setF({ ...f, prenom: e.target.value })} data-mon-prenom />
            </label>
            <label className="pm-l">
              Ville
              <input className="pm-champ" value={f.ville} maxLength={60} autoComplete="address-level2" onChange={(e) => setF({ ...f, ville: e.target.value })} data-ma-ville />
            </label>
          </div>
          <div className="pm-pousse" />
          <p className="pm-sous" style={{ fontSize: 14, margin: "0 0 10px" }}>
            Mon selfie devient mes Mini-moi. On ne le garde pas.
          </p>
          <button type="submit" className="pm-btn" disabled={!pret} data-vers-payer>
            {offre ? "Recevoir mes trois Mini-moi" : "Continuer"}
          </button>
        </form>
      </EcranMini>
    );
  }
  return (
    <EcranMini>
      <LeTrio images={{}} dit="Il nous manque ta tête !" hauteur={230} />
      <h1 style={{ marginTop: 18 }}>Toi, ton Ange et ton Démon</h1>
      <p className="pm-sous">{code ? "On te les offre. Un selfie suffit." : offre ? `Offerts aux ${offre.total} premiers. ${resteEnMots(offre)}` : "Un selfie suffit. Le premier est offert chez les commerçants ClikMe, quand tu laisses ton avis."}</p>
      <div className="pm-pousse" />
      {peut ? (
        <button type="button" className="pm-btn" onClick={() => aller("selfie")} data-creer-le-mien>
          Créer mes Mini-moi
        </button>
      ) : null}
      <Link className="pm-btn b" style={{ marginTop: 10, textAlign: "center", textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center" }} href="/m/retrouver" data-jai-deja>
        J’ai déjà un Mini-moi
      </Link>
    </EcranMini>
  );
}
