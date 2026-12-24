"use client";

/**
 * 🔑 MON COMPTE (lot AL2, `docs/univers/album.md` § 3.6, écran 8 de la maquette) : son e-mail et un code à six chiffres gardent
 * son Mini-moi ; sur un nouveau téléphone, les mêmes le lui rendent (`/m/retrouver`).
 */
import { useState, type ReactNode } from "react";
import type { CarnetPublic } from "@/lib/direct/mini-clikme";
import { appelMini } from "./appel";
import { EcranMini, garderSurLeTelephone } from "./ecrans";

/** L'e-mail, puis les six chiffres. `envoyer` et `valider` rendent `true` quand c'est bon. */
export function EmailEtCode({ depart, mot, bouton = "Recevoir mon code", envoyer, valider }: { depart: string; /** sous les six chiffres */ mot: string; bouton?: string; envoyer: (email: string) => Promise<boolean>; valider: (email: string, code: string) => Promise<boolean> }) {
  const [email, setEmail] = useState(depart);
  const [code, setCode] = useState<string | null>(null);
  return (
    <form
      style={{ display: "contents" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (code === null) void envoyer(email).then((ok) => ok && setCode(""));
        else if (code.length === 6) void valider(email, code);
      }}
    >
      {code === null ? (
        <>
          <label className="pm-l">
            Mon e-mail
            <input className="pm-champ" type="email" inputMode="email" autoComplete="email" required maxLength={180} value={email} onChange={(e) => setEmail(e.target.value)} data-email />
          </label>
          <button type="submit" className="pm-btn pm-jaune" style={{ marginTop: 14 }} disabled={!email.trim()} data-envoyer-code>
            {bouton}
          </button>
        </>
      ) : (
        <>
          <label className="pm-l">
            Les 6 chiffres reçus par e-mail
            <input className="pm-champ pm-code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} data-code />
          </label>
          <p className="pm-sous" style={{ fontSize: 14 }}>
            {mot}
          </p>
          <button type="submit" className="pm-btn pm-jaune" style={{ marginTop: 14 }} disabled={code.length !== 6} data-valider-code>
            C’est moi
          </button>
          <button type="button" className="pm-lien" onClick={() => setCode(null)} data-changer-email>
            Changer d’e-mail, ou un autre code
          </button>
        </>
      )}
    </form>
  );
}

/** (8) Ses coordonnées, puis les réglages (`children`) qui étaient sous l'album. */
export function MonCompte({ c, erreur, attente, retour, envoyer, valider, garder, children }: { c: CarnetPublic; erreur: string; attente: string; retour: () => void; envoyer: (email: string) => Promise<boolean>; valider: (email: string, code: string) => Promise<{ autre?: string } | null>; garder: (x: { prenom: string; ville: string; tel: string }) => Promise<boolean>; children: ReactNode }) {
  const { email, tel } = c.compte;
  const [change, setChange] = useState(false);
  const [autre, setAutre] = useState("");
  const [f, setF] = useState({ prenom: c.prenom, ville: c.ville, tel: tel ? `+${tel}` : "" });
  const [fait, setFait] = useState(false);
  const mettre = (x: Partial<typeof f>) => {
    setFait(false);
    setF({ ...f, ...x });
  };
  return (
    <EcranMini retour={retour} erreur={erreur} attente={attente}>
      <h1>Mon compte</h1>
      {autre ? (
        <div className="pm-garder" data-autre-mini>
          <h2>Cet e-mail garde déjà un autre Mini-moi.</h2>
          <button
            type="button"
            className="pm-btn pm-jaune"
            onClick={() => {
              garderSurLeTelephone(autre);
              window.location.assign(`/m/${autre}`);
            }}
            data-ouvrir-autre
          >
            Ouvrir l’autre
          </button>
          <button type="button" className="pm-lien" onClick={() => setAutre("")}>
            Mettre un autre e-mail ici
          </button>
        </div>
      ) : email && !change ? (
        <div className="pm-garder" data-email-garde>
          <h2 style={{ overflowWrap: "anywhere" }}>{email}</h2>
          <p className="pm-sous">Avec lui, tu retrouves ton Mini-moi sur tous tes téléphones.</p>
          <button type="button" className="pm-lien" onClick={() => setChange(true)} data-changer-mon-email>
            Changer d’e-mail
          </button>
        </div>
      ) : (
        <div className="pm-garder" style={{ textAlign: "left" }}>
          <h2 style={{ textAlign: "center" }}>Tu changes de téléphone ? Il te suit.</h2>
          <EmailEtCode
            depart=""
            mot="Rien reçu ? Regarde dans les indésirables."
            envoyer={envoyer}
            valider={async (m, code) => {
              const r = await valider(m, code);
              if (r?.autre) setAutre(r.autre);
              if (r) setChange(false);
              return Boolean(r);
            }}
          />
        </div>
      )}
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          void garder(f).then(setFait);
        }}
      >
        <div className="pm-cote" style={{ marginTop: 14 }}>
          <label className="pm-l">
            Prénom
            <input className="pm-champ" value={f.prenom} maxLength={30} autoComplete="given-name" onChange={(e) => mettre({ prenom: e.target.value })} data-mon-prenom />
          </label>
          <label className="pm-l">
            Ville
            <input className="pm-champ" value={f.ville} maxLength={60} autoComplete="address-level2" onChange={(e) => mettre({ ville: e.target.value })} data-ma-ville />
          </label>
        </div>
        <label className="pm-l">
          Téléphone (si tu veux)
          <input className="pm-champ" type="tel" value={f.tel} maxLength={30} autoComplete="tel" onChange={(e) => mettre({ tel: e.target.value })} data-mon-tel />
        </label>
        <button type="submit" className="pm-btn b" style={{ marginTop: 12 }} disabled={!f.prenom.trim() || !f.ville.trim()} data-garder-profil>
          {fait ? "C’est noté" : "Enregistrer"}
        </button>
      </form>
      {children}
    </EcranMini>
  );
}

/** « J'ai déjà un Mini-moi » : un nouveau téléphone, le même Mini-moi. */
export function Retrouver() {
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const appel = async (mot: string, corps: Record<string, unknown>) => {
    setErreur("");
    setAttente(mot);
    const r = await appelMini<{ mini: string }>(corps);
    setAttente("");
    if (r.erreur !== undefined) {
      setErreur(r.erreur);
      return null;
    }
    return r;
  };
  return (
    <EcranMini erreur={erreur} attente={attente}>
      <h1 style={{ marginTop: 40 }}>J’ai déjà un Mini-moi</h1>
      <p className="pm-sous">Ton e-mail, un code, et le revoilà.</p>
      <EmailEtCode
        depart=""
        mot="Si cet e-mail garde un Mini-moi, le code arrive. Regarde aussi dans les indésirables."
        envoyer={async (email) => Boolean(await appel("Un instant…", { action: "retrouver-code", email }))}
        valider={async (email, code) => {
          const r = await appel("Il revient…", { action: "retrouver", email, code });
          if (!r?.mini) return false;
          garderSurLeTelephone(r.mini);
          window.location.replace(`/m/${r.mini}`);
          return true;
        }}
      />
    </EcranMini>
  );
}
