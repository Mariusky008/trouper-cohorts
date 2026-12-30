"use client";

/**
 * 🐣 SES PREMIERS MINI-MOI (`docs/univers/mini-clikme.md` § 3.8) : payé, il se fabrique tout seul avec le selfie resté sur le
 * téléphone ; si le selfie n'y est plus (payé dans un autre navigateur), on le lui redemande. Pas encore payé : le paiement.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { costume, nomLot, type CarnetPublic } from "@/lib/direct/mini-clikme";
import { appelMini } from "../appel";
import { EcranMini, LeTrio, SurLeSocle } from "../ecrans";
import { MonSelfie, garderSelfie, selfieGarde } from "../selfie";
import { resteEnMots, useOffre } from "../premiers";
import { Payer, acheterLePremier } from "./ouvrir";

export function Naissance({ c, jeton, ne, effacer }: { c: CarnetPublic; jeton: string; ne: (c: CarnetPublic) => void; effacer: () => void }) {
  const [attente, setAttente] = useState("");
  const [erreur, setErreur] = useState("");
  const [selfie, setSelfie] = useState("");
  const [sansPlace, setSansPlace] = useState(false);
  const role = c.droits[0] ?? c.role;
  const paye = c.droits.length > 0;
  const offre = useOffre();
  const fabriquer = useCallback(
    async (image: string) => {
      setErreur("");
      setAttente("Il met ta tête. Une petite minute…");
      const r = await appelMini<{ carnet: CarnetPublic }>({ jeton, action: "naitre", selfie: image });
      setAttente("");
      if (r.erreur !== undefined || !r.carnet) {
        setSelfie("");
        return setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
      }
      garderSelfie("");
      ne(r.carnet);
    },
    [jeton, ne],
  );
  const lance = useRef(false);
  useEffect(() => {
    if (lance.current || !paye) return;
    const garde = selfieGarde();
    if (!garde) return;
    // (une seule fois : l'écran d'au-dessus se redessine pendant la fabrication, elle ne repart pas)
    const t = window.setTimeout(() => {
      lance.current = true;
      void fabriquer(garde);
    }, 0);
    return () => window.clearTimeout(t);
  }, [paye, fabriquer]);

  // (🥇 il était parti avant de payer : tant qu'il reste des places offertes, il n'a rien à payer)
  if (!paye && !offre) return <EcranMini>{null}</EcranMini>;
  if (!paye && offre?.reste && !sansPlace)
    return (
      <EcranMini attente={attente} erreur={erreur}>
        <LeTrio images={{}} dit="On t’attend !" hauteur={210} />
        <h1 style={{ marginTop: 18 }}>Toi, ton Ange et ton Démon</h1>
        <p className="pm-sous">{`Offerts aux ${offre.total} premiers. ${resteEnMots(offre)}`}</p>
        <div className="pm-pousse" />
        <button
          type="button"
          className="pm-btn"
          onClick={() => {
            setErreur("");
            setAttente("On te garde ta place…");
            void appelMini<{ carnet: CarnetPublic }>({ jeton, action: "place-offerte" }).then((r) => {
              setAttente("");
              if (r.erreur === undefined && r.carnet) return ne(r.carnet);
              setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
              // (plus de place, pour lui ou pour tous : le prix)
              if (r.erreur !== undefined && (r.statut === 409 || r.statut === 429)) setSansPlace(true);
            });
          }}
          data-place-offerte
        >
          Prendre ma place offerte
        </button>
      </EcranMini>
    );
  if (!paye)
    return (
      <Payer
        c={c}
        role={role}
        premier
        attente={attente}
        erreur={erreur}
        offrir={(code) => {
          setErreur("");
          setAttente("On regarde ton code…");
          void appelMini<{ carnet: CarnetPublic }>({ jeton, action: "utiliser-code", role, code }).then((r) => {
            setAttente("");
            if (r.erreur !== undefined || !r.carnet) return setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
            // (il est à lui : la fabrication part toute seule)
            ne(r.carnet);
          });
        }}
        acheter={(accord) => {
          setErreur("");
          setAttente("On ouvre le paiement…");
          void acheterLePremier(jeton, role, accord).then((refus) => {
            if (!refus) return;
            setAttente("");
            setErreur(refus);
          });
        }}
      >
        <button type="button" className="pm-lien" onClick={effacer} data-recommencer>
          Recommencer
        </button>
      </Payer>
    );
  return (
    <EcranMini attente={attente} erreur={erreur}>
      {c.droits.length > 1 ? <LeTrio images={{}} dit="Il nous manque ta tête !" /> : <SurLeSocle src={costume(role)} nom="" dit="Il me manque ta tête !" hauteur={172} boite={256} />}
      <h1 style={{ marginTop: 14 }}>Plus que ta tête !</h1>
      {c.droits.length > 1 ? <p className="pm-sous">{nomLot(c.droits)}</p> : null}
      <MonSelfie selfie={selfie} choisi={setSelfie} rate={setErreur} />
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" disabled={!selfie} onClick={() => void fabriquer(selfie)} data-naitre>
        Mettre ma tête dessus
      </button>
    </EcranMini>
  );
}
