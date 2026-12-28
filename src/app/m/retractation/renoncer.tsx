"use client";

/**
 * ↩️ RENONCER À UN ACHAT, À L'ÉCRAN : il dit qui il est et quel achat, il relit, il confirme ; puis sa preuve, avec l'heure. Les mots
 * « Renoncer au contrat ici » et « Confirmer la rétractation » sont ceux de la loi : on ne les change pas.
 */
import { useState } from "react";
import { ACHATS_A_RENONCER, NOM_MAX, achatARenoncer, jourEnMots, type AchatARenoncer, type RetractationRecue } from "@/lib/direct/mini-retractation";
import { appelMini } from "../appel";
import { EcranMini } from "../ecrans";

export function Renoncer() {
  const [f, setF] = useState<{ nom: string; email: string; achat: AchatARenoncer | ""; jour: string }>({ nom: "", email: "", achat: "", jour: "" });
  const [relit, setRelit] = useState(false);
  const [attente, setAttente] = useState("");
  const [erreur, setErreur] = useState("");
  const [recue, setRecue] = useState<RetractationRecue | null>(null);
  const achat = achatARenoncer(f.achat);
  const confirmer = async () => {
    setErreur("");
    setAttente("Un instant…");
    const r = await appelMini<RetractationRecue>(f, "/api/mini/retractation");
    setAttente("");
    if (r.erreur !== undefined) return setErreur(r.erreur);
    setRecue({ numero: r.numero ?? "", quand: r.quand ?? "", email: Boolean(r.email) });
  };
  if (recue)
    return (
      <EcranMini>
        <div data-retractation-recue={recue.numero}>
          <h1 style={{ marginTop: 40 }}>C’est bien reçu</h1>
          <p className="pm-sous">Le {recue.quand}, numéro {recue.numero}.</p>
          <p className="pm-sous">{recue.email ? `Ta preuve vient de partir à ${f.email.trim()}.` : "L’e-mail n’est pas parti : fais une capture de cet écran, c’est ta preuve."}</p>
          <p className="pm-sous">{achat?.suite}</p>
        </div>
      </EcranMini>
    );
  if (relit && achat)
    return (
      <EcranMini retour={() => setRelit(false)} erreur={erreur} attente={attente}>
        <h1>C’est bien ça ?</h1>
        <dl className="pm-garder" style={{ textAlign: "left", overflowWrap: "anywhere" }} data-relire>
          <dt>Je renonce à</dt>
          <dd style={{ margin: "0 0 12px", fontWeight: 800 }}>
            {achat.nom}
            {f.jour ? `, le ${jourEnMots(f.jour)}` : ""}
          </dd>
          <dt>Mon nom</dt>
          <dd style={{ margin: "0 0 12px", fontWeight: 800 }}>{f.nom}</dd>
          <dt>Ma preuve arrive à</dt>
          <dd style={{ margin: 0, fontWeight: 800 }}>{f.email}</dd>
        </dl>
        <p className="pm-sous">{achat.suite}</p>
        <div className="pm-pousse" />
        <button type="button" className="pm-btn" disabled={Boolean(attente)} onClick={() => void confirmer()} data-confirmer-retractation>
          Confirmer la rétractation
        </button>
      </EcranMini>
    );
  return (
    <EcranMini erreur={erreur}>
      <h1 style={{ marginTop: 40 }}>Renoncer au contrat ici</h1>
      <p className="pm-sous">Tu as 14 jours pour changer d’avis sur ce qui n’a pas encore servi.</p>
      <p className="pm-garder" data-pas-rembourse>
        <b>Pas remboursés :</b> un Mini-moi fabriqué, un film tourné, un crédit utilisé. Tu les as voulus tout de suite, et tu l’as accepté avant de payer.
      </p>
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (f.achat) setRelit(true);
        }}
      >
        <fieldset style={{ border: 0, margin: "18px 0 0", padding: 0 }}>
          <legend className="pm-l" style={{ padding: 0 }}>
            Quel achat ?
          </legend>
          {ACHATS_A_RENONCER.map((a) => (
            <label key={a.cle} className="pm-case">
              <input type="radio" name="achat" required checked={f.achat === a.cle} onChange={() => setF({ ...f, achat: a.cle })} data-achat={a.cle} />
              <span>{a.nom}</span>
            </label>
          ))}
        </fieldset>
        <label className="pm-l">
          Prénom et nom
          <input className="pm-champ" required minLength={2} maxLength={NOM_MAX} autoComplete="name" value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} data-nom />
        </label>
        <label className="pm-l">
          L’e-mail donné au paiement
          <input className="pm-champ" type="email" inputMode="email" required maxLength={180} autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-email />
        </label>
        <label className="pm-l">
          Le jour de l’achat (si tu t’en souviens)
          <input className="pm-champ" type="date" value={f.jour} onChange={(e) => setF({ ...f, jour: e.target.value })} data-jour />
        </label>
        <button type="submit" className="pm-btn" style={{ marginTop: 20 }} data-continuer>
          Continuer
        </button>
        <p className="pm-sous" style={{ fontSize: 14 }}>
          Il y a un problème avec ton achat ? Écris à <a href="mailto:contact@popey.academy" style={{ color: "#ffe27a" }}>contact@popey.academy</a>.
        </p>
      </form>
    </EcranMini>
  );
}
