"use client";

/**
 * 🔔 « PRÉVIENS-MOI » (`docs/univers/album.md` § 19) : juste après son premier message, un seul bouton. Sur iPhone, d'abord ClikMe sur
 * l'écran d'accueil (Apple l'exige) : on montre le geste. L'e-mail reste là pour qui préfère, ou n'a que ça.
 */
import { useState, type ReactNode } from "react";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { SceneMoi } from "./[jeton]/moi-vivant";
import { EmailEtCode } from "./compte";
import { EcranMini, Trace, type NomDeTrace } from "./ecrans";
import { BLOQUEE, allumer, couper, direPlusTard, useAProposer, useNotif, type Demandeur } from "./notif";

const GESTES: [NomDeTrace, ReactNode][] = [
  ["partager", <>Touche <b>Partager</b> (parfois rangé dans <b>···</b>)</>],
  ["accueil", <><b>Sur l’écran d’accueil</b>, un peu plus bas dans la liste</>],
  ["cloche", <>Ouvre <b>ClikMe</b> depuis sa nouvelle icône</>],
];
type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<{ autre?: string } | null>;

export function Previens({ jeton, email, moi, appel, erreur, attente, nav, cote, fini }: { jeton: string; email: string; moi: { role: RoleMini; image: string; vie?: ViePublique }; appel: Appel; erreur: string; attente: string; nav: ReactNode; cote: ReactNode; fini: () => void }) {
  const etat = useNotif(jeton);
  const [parMail, setParMail] = useState(false);
  const [pris, setPris] = useState(false);
  const [rate, setRate] = useState("");
  const [enCours, setEnCours] = useState(false);
  const surIphone = etat === "a-installer" && !parMail;
  const ici = etat === "a-demander" || etat === "coupee" || etat === "allumee";
  const mail = parMail || !(surIphone || ici);
  return (
    <EcranMini nav={nav} cote={cote} plein decor={moi.role} tchat="message grand" erreur={erreur || rate} attente={attente}>
      <SceneMoi {...moi} dit={surIphone ? "Mets-moi sur ton écran d’accueil !" : "Je te préviens dès qu’on t’écrit !"} hauteur={surIphone ? 160 : 190} titre={<h1>{""}</h1>} />
      <div className="pm-message" data-previens={mail ? "email" : surIphone ? "iphone" : "ici"}>
        {surIphone ? (
          <ol className="pm-gestes pm-verre">
            {GESTES.map(([t, mots]) => (
              <li key={t}>
                <i>
                  <Trace t={t} taille={24} />
                </i>
                <span>{mots}</span>
              </li>
            ))}
          </ol>
        ) : mail ? (
          <>
            <h2 style={{ fontSize: 24, textAlign: "center" }}>On te prévient où quand on te répond ?</h2>
            <EmailEtCode
              depart=""
              mot="Rien reçu ? Regarde dans les indésirables."
              bouton="Préviens-moi"
              envoyer={async (m) => Boolean(await appel("code", { email: m }, "Le code part…"))}
              valider={async (m, code) => {
                const j = await appel("poser-email", { email: m, code }, "Un instant…");
                setPris(Boolean(j?.autre));
                if (!j || j.autre) return false;
                direPlusTard();
                fini();
                return true;
              }}
            />
            {pris ? (
              <p className="pm-erreur" role="alert">
                Cet e-mail garde déjà un autre Mini-moi. Mets-en un autre.
              </p>
            ) : null}
          </>
        ) : (
          <button
            type="button"
            className="pm-btn"
            disabled={enCours}
            onClick={() => {
              setRate("");
              setEnCours(true);
              void allumer({ jeton }).then((x) => {
                setEnCours(false);
                setRate(x);
                if (!x) fini();
              });
            }}
            data-allumer-notif
          >
            Préviens-moi
          </button>
        )}
        {mail || email ? null : (
          <button type="button" className="pm-lien" onClick={() => setParMail(true)} data-plutot-email>
            Plutôt par e-mail
          </button>
        )}
        <button
          type="button"
          className="pm-lien"
          onClick={() => {
            direPlusTard();
            fini();
          }}
          data-plus-tard
        >
          Plus tard
        </button>
      </div>
    </EcranMini>
  );
}

/** La même demande, en une ligne discrète : dans ses conversations. `ouvrir` : l'écran entier, quand un toucher ne suffit pas. */
export function LignePrevenir({ qui, mot, email = false, ouvrir }: { qui: Demandeur; mot: string; email?: boolean; /** (sans lui : l'ami sans compte, seulement si un toucher suffit) */ ouvrir?: () => void }) {
  const id = "jeton" in qui ? qui.jeton : qui.lettre;
  const etat = useNotif(id);
  const propose = useAProposer(id, ouvrir ? email : true);
  const [rate, setRate] = useState("");
  if (!propose || (!ouvrir && etat !== "a-demander")) return null;
  return (
    <div className="pm-previens pm-verre" data-ligne-previens>
      <Trace t="cloche" taille={20} />
      <span role={rate ? "alert" : undefined}>{rate || mot}</span>
      <button type="button" onClick={() => (etat === "a-demander" ? void allumer(qui).then(setRate) : ouvrir?.())} data-oui-previens>
        Oui
      </button>
      <button type="button" className="x" onClick={direPlusTard} aria-label="Plus tard" data-non-previens>
        <Trace t="croix" taille={18} />
      </button>
    </div>
  );
}

/** L'interrupteur, dans « Mon compte ». */
export function RegleNotif({ jeton, ouvrir }: { jeton: string; ouvrir: () => void }) {
  const etat = useNotif(jeton);
  const [rate, setRate] = useState("");
  if (etat === "jamais") return null;
  const oui = etat === "allumee";
  return (
    <button type="button" className="pm-regle" role="switch" aria-checked={oui} onClick={() => (etat === "a-installer" ? ouvrir() : oui ? void couper(jeton) : etat === "refusee" ? setRate(BLOQUEE) : void allumer({ jeton }).then(setRate))} data-regle-notif style={{ marginTop: 22 }}>
      <span style={{ flex: 1 }}>
        <b>Me prévenir sur ce téléphone</b>
        <small>{!oui && rate ? rate : "Dès qu’on m’écrit"}</small>
      </span>
      <span className="pm-inter">
        <i />
      </span>
    </button>
  );
}
