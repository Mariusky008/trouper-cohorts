"use client";

import { useState } from "react";

/** « Ne plus rien recevoir » de ce commerce (son accord aux cadeaux est retiré). */
export function Stop({
  jeton,
  commerce,
  deja,
}: {
  jeton: string;
  commerce: string;
  deja: boolean;
}) {
  const [fait, setFait] = useState(deja);
  const [erreur, setErreur] = useState("");
  if (fait)
    return (
      <p
        style={{
          textAlign: "center",
          color: "#a79fc4",
          fontSize: 14,
          marginTop: 18,
        }}
      >
        C’est noté : {commerce} ne t’enverra plus rien.
      </p>
    );
  return (
    <div style={{ textAlign: "center", marginTop: 18 }}>
      <button
        type="button"
        onClick={async () => {
          setErreur("");
          const r = await fetch("/api/serie-pro/avis", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: "stop", message: jeton }),
          }).catch(() => null);
          if (r?.ok) setFait(true);
          else setErreur("Ça n’a pas marché. Réessaie.");
        }}
        style={{
          background: "none",
          border: "none",
          color: "#a79fc4",
          textDecoration: "underline",
          fontSize: 14,
          cursor: "pointer",
        }}
        data-stop
      >
        Ne plus rien recevoir de {commerce}
      </button>
      {erreur && <p style={{ color: "#ff8a8a", fontSize: 14 }}>{erreur}</p>}
    </div>
  );
}
