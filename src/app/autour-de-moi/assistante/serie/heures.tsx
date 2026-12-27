"use client";

/**
 * ⏰ CLIKME PRO — « MES HEURES LIBRES » (`docs/univers/mes-pros.md` § 7) : les métiers à rendez-vous n'ont pas de menu à cacher sous une
 * cloche. Le pro touche les heures qu'il a libres, le réveil se règle dessus ; ses clients les reçoivent dans Messages, une personne par
 * heure. Ici : préparer, puis qui a pris quoi. À qui, et l'envoi : `table.tsx`.
 */
import { useState, type ReactNode } from "react";
import { HEURE, HEURES_MAX, HEURES_RONDES, heureEnMots, heureParis, nomDuJour, type TableEnvoyee } from "@/lib/direct/mes-pros";
import { jourParis } from "@/lib/jour-paris";
import { Reveil, SceneTable } from "@/app/m/table";

/** Pour quand : une pastille par service, ou par jour (elles défilent quand il y en a trop). */
export function Quand({ noms, k, choisir }: { noms: string[]; k: number; choisir: (k: number) => void }) {
  return (
    <div className="tb-quand tb-verre" role="group" aria-label="Pour quand">
      <style href="tb-quand" precedence="default">
        {STYLES}
      </style>
      {noms.map((nom, i) => (
        <button key={i} type="button" aria-pressed={i === k} onClick={() => choisir(i)} data-quand={i}>
          {nom}
        </button>
      ))}
    </div>
  );
}

export function PreparerHeures({ pro, jours, jour, choisirJour, heures, changer, erreur, retour, suite }: { pro: string; jours: string[]; jour: number; choisirJour: (k: number) => void; heures: string[]; changer: (h: string[]) => void; erreur: string; retour: ReactNode; suite: () => void }) {
  const [montre, setMontre] = useState("");
  const passee = (h: string) => jours[jour] === jourParis() && h <= heureParis();
  const toucher = (h: string) => {
    if (heures.includes(h)) return changer(heures.filter((x) => x !== h));
    if (heures.length >= HEURES_MAX || passee(h)) return;
    setMontre(h);
    changer([...heures, h].sort());
  };
  const toutes = [...new Set([...HEURES_RONDES, ...heures])].sort();
  const n = heures.length;
  return (
    <SceneTable
      nom="Mes heures libres"
      lieu="cabinet"
      lignes={4}
      pro={pro}
      dit={{ qui: "pro", texte: !n ? "Je propose quelle heure ?" : n === 1 ? "Une place, pour toi !" : "J’ai de la place !" }}
      erreur={erreur}
      pose={<Reveil heure={montre || "10:10"} sonne={montre} />}
      tete={
        <>
          {retour}
          <Quand noms={jours.map((j) => nomDuJour(j))} k={jour} choisir={choisirJour} />
        </>
      }
    >
      <div className="tb-carte">
        <div className="tb-puces quatre" role="group" aria-label="Mes heures libres">
          {toutes.map((h) => (
            <button key={h} type="button" aria-pressed={heures.includes(h)} disabled={!heures.includes(h) && (passee(h) || n >= HEURES_MAX)} onClick={() => toucher(h)} data-mon-heure={h}>
              {heureEnMots(h)}
            </button>
          ))}
          <label className="autre">
            Autre
            <input type="time" aria-label="Une autre heure" onBlur={(x) => (HEURE.test(x.target.value) && !heures.includes(x.target.value) && toucher(x.target.value), (x.target.value = ""))} data-autre-heure />
          </label>
        </div>
      </div>
      <div className="tb-pied">
        <button type="button" className="tb-btn" disabled={!n} onClick={suite} data-choisir-mes-clients>
          Choisir mes clients
        </button>
      </div>
    </SceneTable>
  );
}

/** Qui a pris quoi. Une heure encore libre se touche : prise au téléphone, elle disparaît chez les clients. */
export function HeuresEnvoyees({ t, pro, tete, erreur, fermer, nouvelles }: { t: TableEnvoyee; pro: string; tete: ReactNode; erreur: string; fermer: (heure: string, oui: boolean) => void; nouvelles: () => void }) {
  const dernier = t.viennent.at(-1);
  const heures = t.quand.heures ?? [];
  const libres = heures.some((h) => !t.viennent.some((v) => v.heure === h));
  return (
    <SceneTable
      nom="Mes heures libres"
      lieu="cabinet"
      lignes={3}
      pro={pro}
      client={dernier?.image}
      dit={dernier ? { qui: "client", texte: `Je prends ${heureEnMots(dernier.heure)} !` } : { qui: "pro", texte: "C’est parti !" }}
      erreur={erreur}
      pose={<Reveil heure={dernier?.heure ?? heures[0]} sonne={dernier?.heure ?? ""} />}
      tete={tete}
    >
      <div className="tb-carte" data-qui-vient={t.viennent.length}>
        <div className="tb-puces" role="group" aria-label="Mes heures">
          {heures.map((h) => {
            const v = t.viennent.find((x) => x.heure === h);
            const fermee = t.fermees.includes(h);
            return (
              <button key={h} type="button" className={v ? "pris" : fermee ? "fermee" : "libre"} disabled={Boolean(v)} aria-pressed={v ? undefined : fermee} onClick={() => fermer(h, !fermee)} data-heure-envoyee={h}>
                {fermee ? <s>{heureEnMots(h)}</s> : heureEnMots(h)}
                <small>{v ? v.prenom : fermee ? "fermée" : "libre"}</small>
              </button>
            );
          })}
        </div>
        <p className="tb-petit" data-ouverts={t.ouverts}>
          {libres ? "Une heure prise au téléphone ? Touche-la." : "Tout est pris !"}
        </p>
      </div>
      <div className="tb-pied">
        <button type="button" className="tb-btn" onClick={nouvelles} data-nouveau-menu>
          Proposer d’autres heures
        </button>
      </div>
    </SceneTable>
  );
}

const STYLES = `
.tb-quand{margin-left:auto;border-radius:22px;padding:3px;display:flex;min-width:0;overflow-x:auto;scrollbar-width:none}.tb-quand::-webkit-scrollbar{display:none}
.tb-quand button{flex:none;min-height:38px;border-radius:19px!important;padding:0 12px!important;font-weight:800!important;font-size:14px!important;white-space:nowrap}
.tb-quand [aria-pressed=true]{background:#ffffff38!important}
.tb-puces .autre{position:relative;border:1.5px dashed #ffffff80;display:grid;place-items:center;font-weight:800}
.tb-puces .autre input{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;cursor:pointer}
.tb-puces .autre input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;cursor:pointer}
.tb-puces .autre:focus-within{outline:3px solid #ffe27a}
`;
