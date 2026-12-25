"use client";

import { useEffect, useState } from "react";
import { EcranMini, miniDuTelephone } from "../ecrans";

export function RetourCadeau({ titre, mot, lettre, paye }: { titre: string; mot: string; /** la conversation où il était */ lettre?: string; paye: boolean }) {
  // (`null` : pas encore regardé ; vide : payé dans un autre navigateur, son cadeau est déjà parti)
  const [chezLui, setChezLui] = useState<string | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const jeton = miniDuTelephone();
      setChezLui(jeton ? `/m/${jeton}#${lettre ? `reponse-${lettre}` : "messages"}` : "");
    }, 0);
    return () => window.clearTimeout(t);
  }, [lettre]);
  return (
    <EcranMini>
      <div className="pm-pousse" />
      <h1 data-cadeau={paye ? "ok" : "non"}>{titre}</h1>
      <p className="pm-sous">{mot}</p>
      <div className="pm-pousse" />
      {chezLui ? (
        <a className="pm-btn" href={chezLui}>
          {paye ? "Le lui dire" : "Retour à mes messages"}
        </a>
      ) : chezLui === "" ? (
        <p className="pm-sous">Rouvre ton lien : vos messages t’y attendent.</p>
      ) : null}
    </EcranMini>
  );
}
