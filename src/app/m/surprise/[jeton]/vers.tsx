"use client";

import { useEffect, useState } from "react";
import { EcranMini, miniDuTelephone } from "../../ecrans";

export function VersLaSurprise({ jeton, de }: { jeton: string; de: string }) {
  const [sansLui, setSansLui] = useState(false);
  useEffect(() => {
    const mini = miniDuTelephone();
    if (mini && de) window.location.replace(`/m/${mini}#surprise-${jeton}`);
    const t = window.setTimeout(() => setSansLui(!mini), 0);
    return () => window.clearTimeout(t);
  }, [jeton, de]);
  return (
    <EcranMini>
      {de ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/mini/apercu?s=${jeton}`} alt="Une scène cachée" style={{ display: "block", width: "100%", aspectRatio: "4 / 5", borderRadius: 22, objectFit: "cover", background: "#21132d" }} />
          <h1 style={{ marginTop: 18 }}>{de} te fait parler</h1>
          {sansLui ? (
            <p className="pm-sous" data-sans-mini>
              Rouvre le lien de ton Mini-moi : la surprise t’y attend.
            </p>
          ) : null}
        </>
      ) : (
        <h1 style={{ marginTop: 80 }}>Cette surprise n’est plus là.</h1>
      )}
    </EcranMini>
  );
}
