"use client";

import { useEffect, useState } from "react";
import { miniAvantDePayer } from "../crees";
import { EcranMini, miniDuTelephone } from "../ecrans";

export function RetourCredits({ titre, mot, ami, pour, abonne, paye }: { /** 🔓 ce qu’il allait prendre, dans la boutique ou à offrir */ pour?: string; /** 📅 il vient de s’abonner */ abonne?: boolean; titre: string; mot: string; /** la conversation où il était */ ami?: string; paye: boolean }) {
  // (`null` : pas encore regardé ; vide : payé dans un autre navigateur, ses crédits l'attendent chez lui)
  const [chezLui, setChezLui] = useState<string | null>(null);
  const [pourMini, setPourMini] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const jeton = miniDuTelephone();
      // (🎨 parti d'un Mini-moi du catalogue : il y revient)
      const mini = miniAvantDePayer();
      setPourMini(!pour && Boolean(mini));
      setChezLui(jeton ? `/m/${jeton}#${pour ?? (mini ? `mini-${mini}` : ami ? `fil-${ami}` : "messages")}` : "");
    }, 0);
    return () => window.clearTimeout(t);
  }, [ami, pour]);
  return (
    <EcranMini>
      {paye ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/mini/mondes/toit.jpg" alt="" style={{ width: "calc(100% + 32px)", maxWidth: "none", margin: "0 -16px 24px", height: "48dvh", objectFit: "cover", flex: "none" }} />
      ) : (
        <div className="pm-pousse" />
      )}
      <h1 data-credits={paye ? "ok" : "non"}>{titre}</h1>
      <p className="pm-sous">{mot}</p>
      <div className="pm-pousse" />
      {chezLui ? (
        <a className="pm-btn" href={chezLui}>
          {paye && pour ? "Continuer" : pourMini ? "Revenir au Mini-moi" : paye && ami ? "Tourner notre film" : "Retour à mes messages"}
        </a>
      ) : chezLui === "" ? (
        <p className="pm-sous">Rouvre ton lien : tes crédits t’y attendent.</p>
      ) : null}
      {chezLui && abonne ? (
        <a className="pm-lien" href={`${chezLui.split("#")[0]}#abonnement`} data-voir-abonnement>
          Voir mon abonnement
        </a>
      ) : null}
    </EcranMini>
  );
}
