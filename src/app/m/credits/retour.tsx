"use client";

import { useEffect, useState } from "react";
import { EcranMini, miniDuTelephone } from "../ecrans";

export function RetourCredits({ titre, mot, ami, paye }: { titre: string; mot: string; /** la conversation où il était */ ami?: string; paye: boolean }) {
  // (`null` : pas encore regardé ; vide : payé dans un autre navigateur, ses crédits l'attendent chez lui)
  const [chezLui, setChezLui] = useState<string | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const jeton = miniDuTelephone();
      setChezLui(jeton ? `/m/${jeton}#${ami ? `fil-${ami}` : "messages"}` : "");
    }, 0);
    return () => window.clearTimeout(t);
  }, [ami]);
  return (
    <EcranMini>
      <div className="pm-pousse" />
      <h1 data-credits={paye ? "ok" : "non"}>{titre}</h1>
      <p className="pm-sous">{mot}</p>
      <div className="pm-pousse" />
      {chezLui ? (
        <a className="pm-btn" href={chezLui}>
          Retour à mes messages
        </a>
      ) : chezLui === "" ? (
        <p className="pm-sous">Rouvre ton lien : tes crédits t’y attendent.</p>
      ) : null}
    </EcranMini>
  );
}
