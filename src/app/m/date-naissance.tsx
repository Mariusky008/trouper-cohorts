"use client";

/** 🎂 Le mois et l'année de naissance (« 2010-04 »), pour qui envoie son Mini-moi à un ami et pour l'ami qui répond. */
import { useState } from "react";

const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
export function DateNaissance({ change }: { change: (v: string) => void }) {
  const [mois, setMois] = useState("");
  const [annee, setAnnee] = useState("");
  const [cette] = useState(() => new Date().getFullYear());
  const poser = (m: string, a: string) => {
    setMois(m);
    setAnnee(a);
    change(m && a ? `${a}-${m}` : "");
  };
  return (
    <fieldset className="pm-naissance">
      <legend className="pm-l">Ta date de naissance</legend>
      <select className="pm-champ" value={mois} onChange={(e) => poser(e.target.value, annee)} aria-label="Mois" data-naissance-mois>
        <option value="">Mois</option>
        {MOIS.map((m, i) => (
          <option key={m} value={String(i + 1).padStart(2, "0")}>
            {m}
          </option>
        ))}
      </select>
      <select className="pm-champ" value={annee} onChange={(e) => poser(mois, e.target.value)} aria-label="Année" data-naissance-annee>
        <option value="">Année</option>
        {Array.from({ length: 100 }, (_, i) => cette - i).map((a) => (
          <option key={a}>{a}</option>
        ))}
      </select>
    </fieldset>
  );
}
