"use client";

import { useEffect, useState } from "react";
import { costume, mouvementMini, type Cible, type RoleMini } from "@/lib/direct/mini-clikme";
import { EcranMini, SurLeSocle, miniDuTelephone } from "../ecrans";

export function RetourPaiement({ titre, mot, role, mini }: { titre: string; mot: string; role: Cible | ""; /** 🎨 celui qu'il a inventé */ mini?: string }) {
  // (`null` : pas encore regardé ; vide : payé dans un autre navigateur, il rouvre son lien et son Mini-moi l'y attend)
  const [chezLui, setChezLui] = useState<string | null>(null);
  useEffect(() => {
    const jeton = miniDuTelephone();
    const adresse = jeton ? `/m/${jeton}${role ? `#ouvrir-${role}` : mini ? `#mini-${mini}` : ""}` : "";
    const t = window.setTimeout(() => {
      setChezLui(adresse);
      if (adresse && (role || mini)) window.location.replace(adresse);
    }, role || mini ? 1200 : 0);
    return () => window.clearTimeout(t);
  }, [role, mini]);
  return (
    <EcranMini>
      {role ? <SurLeSocle src={costume(mouvementMini(role) ? "normal" : (role as RoleMini))} nom="" dit="Enfin libre !" /> : <div style={{ height: 90 }} />}
      <h1 style={{ marginTop: 18 }} data-paye={role || mini ? "ok" : "non"}>
        {titre}
      </h1>
      <p className="pm-sous">{mot}</p>
      <div className="pm-pousse" />
      {chezLui ? (
        <a className="pm-btn" href={chezLui}>
          Voir mes Mini-moi
        </a>
      ) : chezLui === "" ? (
        <p className="pm-sous">Rouvre ton lien : tes Mini-moi t’y attendent.</p>
      ) : null}
    </EcranMini>
  );
}
