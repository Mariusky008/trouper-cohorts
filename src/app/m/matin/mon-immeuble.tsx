"use client";

/**
 * 🏢 « J'allume qui, là-haut ? » (`immeuble.ts`) : il choisit l'ami dans la surprise même, l'immeuble écrit son prénom, puis son mot à
 * mesure qu'il le tape. Le mot part d'ici ; sa voix se dit dans la conversation, et un ami sans ClikMe le reçoit par un lien.
 */
import { useRef, useState } from "react";
import { MOT_MATIN_MAX, POUR_MAX, type Matin as MatinEnvoye, type MatinPublic } from "@/lib/direct/mini-matin";
import { Trace } from "../ecrans";
import { Tete } from "../messagerie";
import { Matin } from "./matin";
import type { Immeuble } from "./outils";

const idees = (nom: string) => [`Courage ${nom}`, "Tu me manques", "Je pense à toi", `Bravo ${nom}\u00a0!`, "Merci d’être là"];
/** (le temps de les voir sur le toit) */
const SUR_LE_TOIT_MS = 2_600;
/** (un téléphone lent joue la scène au ralenti : il n'attend pas son champ plus longtemps) */
const AU_PLUS_TARD_MS = 9_000;

type Ami = { id: string; prenom: string; image?: string };
export function MonImmeuble<A extends Ami>({ matin, assis, prenom, amis, erreur, envoyer, avecMaVoix, nouvelAmi, parti, fermer }: { matin: MatinPublic; assis: string; prenom: string; amis: A[]; erreur: string; /** son mot part ; vrai : c'est fait */ envoyer: (a: A, m: MatinEnvoye, mot: string) => Promise<boolean>; avecMaVoix: (a: A, m: MatinEnvoye) => void; nouvelAmi?: (m: MatinEnvoye, mot: string) => void; /** (une fois sur le toit) */ parti: (a: A) => void; fermer: () => void }) {
  const immeuble = useRef<Partial<Immeuble>>({});
  const [pour, setPour] = useState<{ ami: A | null; prenom: string } | null>(null);
  const [nomme, setNomme] = useState(!amis.length);
  const [nom, setNom] = useState("");
  const [mot, setMot] = useState("");
  /** (son prénom est écrit : à lui) */
  const [prete, setPrete] = useState(false);
  const [part, setPart] = useState<"" | "part" | "parti">("");
  /** le mot qui n'a pas pu partir (dès qu'il le change, on n'en parle plus) */
  const [rate, setRate] = useState("");
  const personne = !amis.length && !nouvelAmi;
  const elle: MatinEnvoye = { matin: matin.matin, roles: matin.acteurs.map((a) => a.role), ...(pour ? { pour: pour.prenom } : {}) };
  const allumer = (ami: A | null, qui: string) => {
    const court = qui.trim().slice(0, POUR_MAX);
    if (!court) return;
    setPour({ ami, prenom: court });
    void immeuble.current.chez?.({ prenom: court, image: ami?.image }).then(() => setPrete(true));
    window.setTimeout(() => setPrete(true), AU_PLUS_TARD_MS);
  };
  const ecrire = (v: string) => {
    setMot(v);
    if (pour) immeuble.current.ecrire?.(v.trim() || pour.prenom);
  };
  const envoie = async () => {
    const v = mot.trim();
    if (!pour || !v || part) return;
    if (!pour.ami) return nouvelAmi?.(elle, v);
    const { ami } = pour;
    setPart("part");
    if (!(await envoyer(ami, elle, v))) {
      setRate(v);
      return setPart("");
    }
    setPart("parti");
    immeuble.current.ensemble?.();
    window.setTimeout(() => parti(ami), SUR_LE_TOIT_MS);
  };
  return (
    <Matin matin={matin} assis={assis} salut={`Salut ${prenom}\u00a0!`} fermer={fermer} prise={(p) => void ((immeuble.current = p), personne && p.seul?.(`Salut ${prenom} !`))} boutons={[{ nom: "Continuer", cle: "continuer", faire: fermer }]}>
      {personne ? undefined : part === "parti" ? (
        <p className="pm-mt-etat" role="status">
          C’est parti chez {pour?.prenom}&nbsp;!
        </p>
      ) : pour && !prete ? (
        <></>
      ) : pour ? (
        <form
          className="pm-mt-immeuble"
          onSubmit={(e) => {
            e.preventDefault();
            void envoie();
          }}
          data-immeuble="mot"
        >
          <div className="idees" role="group" aria-label="Des idées">
            {idees(pour.prenom).map((x, k) => (
              <button key={x} type="button" className="pm-pilule b pm-verre" onClick={() => ecrire(x)} data-immeuble-idee={k}>
                {x}
              </button>
            ))}
          </div>
          {erreur && rate && rate === mot.trim() ? <p role="alert">{erreur}</p> : null}
          <div className="ligne">
            <input className="pm-verre" value={mot} maxLength={MOT_MATIN_MAX} onChange={(e) => ecrire(e.target.value)} placeholder={`Ton mot pour ${pour.prenom}`} aria-label={`Ton mot pour ${pour.prenom}`} autoComplete="off" enterKeyHint="send" data-immeuble-mot />
            {pour.ami && !mot.trim() ? (
              <button type="button" className="rond" onClick={() => pour.ami && avecMaVoix(pour.ami, elle)} aria-label="Le dire avec ma voix" data-immeuble-voix>
                <Trace t="micro" />
              </button>
            ) : (
              <button type="submit" className="rond" disabled={!mot.trim() || Boolean(part)} aria-label="Envoyer" data-immeuble-envoyer>
                <Trace t="envoi" />
              </button>
            )}
          </div>
        </form>
      ) : nomme ? (
        <form
          className="pm-mt-immeuble"
          onSubmit={(e) => {
            e.preventDefault();
            allumer(null, nom);
          }}
          data-immeuble="nom"
        >
          <div className="ligne">
            <input className="pm-verre" value={nom} maxLength={POUR_MAX} onChange={(e) => setNom(e.target.value)} placeholder="Le prénom d’un ami" aria-label="Le prénom d’un ami" autoComplete="off" data-immeuble-nom />
            <button type="submit" className="pm-btn" disabled={!nom.trim()} data-immeuble-allumer>
              Allumer
            </button>
          </div>
        </form>
      ) : (
        <div className="a-qui pm-verre" data-immeuble="qui">
          <div>
            {amis.map((a) => (
              <button key={a.id} type="button" onClick={() => allumer(a, a.prenom)} data-matin-a={a.id}>
                <Tete image={a.image} taille={56} />
                <span>{a.prenom}</span>
              </button>
            ))}
            {nouvelAmi ? (
              <button type="button" onClick={() => setNomme(true)} data-matin-a="nouveau">
                <span className="pm-rond vide" style={{ width: 56, height: 56 }}>
                  <Trace t="plus" />
                </span>
                Un autre
              </button>
            ) : null}
          </div>
        </div>
      )}
    </Matin>
  );
}
