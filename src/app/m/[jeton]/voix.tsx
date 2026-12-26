"use client";

/** 🎙️ « Le dire avec ma voix » (lot MC7) : sa vraie voix, dix secondes au plus. Elle reste dans son téléphone, puis dans son clip. */
import { useEffect, useRef, useState } from "react";
import { Trace } from "../ecrans";
import { VOIX_MAX, leSon } from "../film";

/** (dit au-dessus de sa phrase, le temps qu'il parle) */
export const J_ECOUTE = "Je t’écoute… touche pour finir";
export function MaVoix({ voix, onVoix, onMot }: { voix: AudioBuffer | null; onVoix: (v: AudioBuffer | null) => void; onMot: (m: string) => void }) {
  const [ecoute, setEcoute] = useState(false);
  const appareil = useRef<MediaRecorder | null>(null);
  useEffect(
    () => () => {
      const a = appareil.current;
      if (a && a.state !== "inactive") a.stop();
    },
    [],
  );
  const dire = async () => {
    if (ecoute) return appareil.current?.stop();
    onMot("");
    const son = leSon();
    const micro = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!micro) return onMot("Ton micro est fermé. Ouvre-le dans les réglages de ton téléphone.");
    const a = new MediaRecorder(micro);
    const morceaux: Blob[] = [];
    let fin = 0;
    a.ondataavailable = (e) => void morceaux.push(e.data);
    a.onstop = () => {
      window.clearTimeout(fin);
      micro.getTracks().forEach((t) => t.stop());
      setEcoute(false);
      onMot("");
      void new Blob(morceaux, { type: a.mimeType })
        .arrayBuffer()
        .then((o) => son.decodeAudioData(o))
        .then((v) => (v.duration > 0.4 ? onVoix(v) : onMot("Trop court. Recommence.")))
        .catch(() => onMot("On ne t’a pas entendu. Recommence."));
    };
    appareil.current = a;
    a.start();
    fin = window.setTimeout(() => a.state !== "inactive" && a.stop(), VOIX_MAX * 1000);
    onVoix(null);
    setEcoute(true);
    onMot(J_ECOUTE);
  };
  const reecouter = () => {
    const son = leSon();
    const s = son.createBufferSource();
    s.buffer = voix;
    s.connect(son.destination);
    s.start();
  };
  return (
    <>
      {voix && !ecoute ? (
        <>
          <button type="button" className="pm-cr-rond" onClick={reecouter} aria-label="Réécouter ma voix" data-reecouter>
            <Trace t="lire" taille={20} />
          </button>
          <button type="button" className="pm-cr-rond" onClick={() => onVoix(null)} aria-label="Sans ma voix" data-sans-voix>
            <Trace t="croix" taille={20} />
          </button>
        </>
      ) : null}
      <button type="button" className={`pm-cr-rond ${ecoute ? "ecoute" : voix ? "dite" : ""}`} onClick={() => void dire()} aria-pressed={ecoute} aria-label={ecoute ? "J’ai fini" : voix ? "Recommencer" : "Le dire avec ma voix"} data-ma-voix={ecoute ? "ecoute" : voix ? "dite" : ""}>
        <Trace t={ecoute ? "stop" : "micro"} taille={21} />
      </button>
    </>
  );
}
