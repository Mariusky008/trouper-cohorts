"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

const rose = { minHeight: 44, padding: "0 16px", borderRadius: 10, border: 0, background: "#c2185b", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" } as const;

/** (le bouton s'éteint pendant qu'il travaille : deux touchers ne font pas deux lots de codes) */
export function Creer() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} style={{ ...rose, gridColumn: "1 / -1", minHeight: 48, opacity: pending ? 0.6 : 1 }} data-creer-codes>
      {pending ? "Un instant…" : "Créer"}
    </button>
  );
}

/** 🎁 Le trio pour ceux d'avant. */
export function OffrirLeTrio() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} style={{ ...rose, minHeight: 48, opacity: pending ? 0.6 : 1 }} data-offrir-trios>
      {pending ? "Un instant…" : "Leur offrir"}
    </button>
  );
}

/** Le message prêt à envoyer : son lien a déjà le code dedans. */
export function Envoyer({ code, credits = 0 }: { code: string; /** des crédits de film, à la place du trio */ credits?: number }) {
  const [copie, setCopie] = useState("");
  const copier = (quoi: string, mots: string) =>
    void navigator.clipboard.writeText(mots).then(
      () => {
        setCopie(quoi);
        window.setTimeout(() => setCopie(""), 2000);
      },
      () => window.prompt("À copier :", mots),
    );
  const clair = { ...rose, background: "#fff", color: "#c2185b", border: "1px solid #c2185b" };
  const texte = credits ? `Je t’offre ${credits} crédits pour tourner un film de vous deux sur ClikMe. Dans une conversation, touche le nuage, puis Film, « En acheter », et tape ton code (valable une seule fois) : ${code}` : `Je t’offre ton Mini-moi, ton Ange et ton Démon sur ClikMe : https://www.clikme.fr/m?code=${code}\nTon code, valable une seule fois : ${code}`;
  return (
    <>
      <a href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer" style={{ ...rose, display: "inline-flex", alignItems: "center", textDecoration: "none" }} data-whatsapp>
        Envoyer par WhatsApp
      </a>
      <button type="button" style={clair} onClick={() => copier("code", code)} data-copier-code>
        {copie === "code" ? "Copié" : "Copier le code seul"}
      </button>
      <button type="button" style={clair} onClick={() => copier("message", texte)} data-copier>
        {copie === "message" ? "Copié" : "Copier le message"}
      </button>
    </>
  );
}
