"use client";

/**
 * 📤 « ENVOIE TA FIGURINE » dans l'onglet 🎭 Figurines (lot FJ5, `figurine-gif.ts`) : un de ses rushes tournés, sa vraie
 * voix (4 s) ou un mot, et le téléphone fabrique la petite vidéo marquée ClikMe, à envoyer (feuille de partage) ou à
 * garder. Rien ne part sur le serveur. Rien ne s'affiche tant qu'aucun rush n'est tourné.
 */
import { useEffect, useRef, useState } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { GIF, NOMS_RUSHES, PHRASES_GIF as P, fabriquerFigurineGif, type RushAEnvoyer } from "./figurine-gif";

/** (l'horloge du micro, hors du rendu) */
const maintenant = () => performance.now();

export function EnvoyerMaFigurine({ visible }: { visible: boolean }) {
  const [rushes, setRushes] = useState<RushAEnvoyer[] | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [choisi, setChoisi] = useState<string>("");
  const [mot, setMot] = useState("");
  const [voix, setVoix] = useState<Blob | null>(null);
  const [micro, setMicro] = useState<number | null>(null);
  const [etat, setEtat] = useState<"choix" | "fabrique" | "pret">("choix");
  const [fichier, setFichier] = useState<File | null>(null);
  const [apercu, setApercu] = useState("");
  const [erreur, setErreur] = useState("");
  const enreg = useRef<{ rec: MediaRecorder; flux: MediaStream; fin: number } | null>(null);
  const boite = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!visible || rushes) return;
    let vivant = true;
    fetch("/api/direct/mes-rushes", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { rushes?: RushAEnvoyer[] }) => {
        if (!vivant) return;
        const l = (j.rushes ?? []).filter((x) => NOMS_RUSHES[x.cle]);
        setRushes(l);
        if (l[0]) setChoisi(l[0].cle);
      })
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, [visible, rushes]);
  useEffect(() => () => void (apercu && URL.revokeObjectURL(apercu)), [apercu]);
  if (!rushes?.length) return null;
  const rush = rushes.find((x) => x.cle === choisi) ?? rushes[0];

  async function parler() {
    if (enreg.current) return arreter();
    setErreur("");
    let flux: MediaStream;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setErreur(P.voixMicro);
    }
    const type = ["audio/mp4", "audio/webm", "audio/ogg"].find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(flux, type ? { mimeType: type } : undefined);
    } catch {
      flux.getTracks().forEach((t) => t.stop());
      return setErreur(P.voixMicro);
    }
    const morceaux: Blob[] = [];
    rec.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
    rec.onstop = () => {
      flux.getTracks().forEach((t) => t.stop());
      setVoix(new Blob(morceaux, { type: rec.mimeType || type || "audio/webm" }));
      setMicro(null);
    };
    const debut = maintenant();
    rec.start(200);
    setMicro(GIF.voixMaxS);
    const fin = window.setInterval(() => {
      const r = GIF.voixMaxS - (maintenant() - debut) / 1000;
      setMicro(Math.max(0, Math.ceil(r)));
      if (r <= 0) arreter();
    }, 200);
    enreg.current = { rec, flux, fin };
  }
  function arreter() {
    const e = enreg.current;
    if (!e) return;
    enreg.current = null;
    window.clearInterval(e.fin);
    if (e.rec.state !== "inactive") e.rec.stop();
  }
  async function fabriquer() {
    setErreur("");
    setEtat("fabrique");
    // (le son du téléphone se réveille dans ce toucher : sinon l'iPhone le garde endormi)
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const ctx = voix && Ctx ? new Ctx() : null;
    const police = getComputedStyle(boite.current ?? document.body).fontFamily || "sans-serif";
    const f = await fabriquerFigurineGif({ rush, mot: mot.trim(), voix, ctx, police }).catch(() => null);
    void ctx?.close().catch(() => undefined);
    if (!f) {
      setEtat("choix");
      return setErreur(P.rate);
    }
    setFichier(f);
    setApercu(URL.createObjectURL(f));
    setEtat("pret");
  }
  async function envoyer() {
    if (!fichier) return;
    const n = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (n.share && n.canShare?.({ files: [fichier] })) {
      await n.share({ files: [fichier] }).catch(() => undefined);
      return;
    }
    garder();
  }
  function garder() {
    if (!apercu || !fichier) return;
    const a = document.createElement("a");
    a.href = apercu;
    a.download = fichier.name;
    a.click();
  }

  return (
    <section className="emf" ref={boite} data-envoyer-figurine>
      {!ouvert ? (
        <button type="button" className="emf-ouvrir" onClick={() => setOuvert(true)} data-ouvrir-gif>
          <RushEnBoucle r={rushes[0]} className="emf-rond" />
          <span>
            <b>{P.ouvrir}</b>
            <small>{P.sous}</small>
          </span>
        </button>
      ) : etat === "pret" && apercu ? (
        <div className="emf-pret" data-gif-pret>
          <video src={apercu} autoPlay loop playsInline controls className="emf-apercu" />
          <div className="emf-rangee">
            <button type="button" className="emf-principal" onClick={() => void envoyer()} data-envoyer-gif>
              {P.envoyer}
            </button>
            <button type="button" className="emf-second" onClick={garder}>
              {P.garder}
            </button>
            <button type="button" className="emf-second" onClick={() => setEtat("choix")}>
              {P.voixRefaire}
            </button>
          </div>
        </div>
      ) : (
        <div className="emf-feuille">
          <div className="emf-tete">
            <b>{P.ouvrir}</b>
            <button type="button" className="emf-fermer" onClick={() => setOuvert(false)} aria-label={P.fermer}>
              ✕
            </button>
          </div>
          <RushEnBoucle key={rush.cle} r={rush} className="emf-grand" />
          <p>{P.plan}</p>
          <div className="emf-plans">
            {rushes.map((x) => (
              <button key={x.cle} type="button" className={x.cle === rush.cle ? "choisi" : ""} onClick={() => setChoisi(x.cle)} data-plan-gif={x.cle}>
                <i>{NOMS_RUSHES[x.cle]?.e}</i>
                {NOMS_RUSHES[x.cle]?.nom}
              </button>
            ))}
          </div>
          <input className="emf-mot" value={mot} maxLength={GIF.motMax} placeholder={P.mot} onChange={(e) => setMot(e.target.value)} data-mot-gif />
          <div className="emf-rangee">
            <button type="button" className={`emf-second${micro !== null ? " rouge" : ""}`} onClick={() => void parler()} data-voix-gif>
              {micro !== null ? P.voixEnCours(micro) : voix ? P.voixPrete : P.voix}
            </button>
            {voix && micro === null && (
              <button type="button" className="emf-second" onClick={() => setVoix(null)}>
                {P.voixRefaire}
              </button>
            )}
          </div>
          <button type="button" className="emf-principal" disabled={etat === "fabrique" || micro !== null} onClick={() => void fabriquer()} data-fabriquer-gif>
            {etat === "fabrique" ? P.enCours : P.fabriquer}
          </button>
        </div>
      )}
      {erreur && <p className="emf-erreur">{erreur}</p>}
    </section>
  );
}

export const STYLES_ENVOYER_FIGURINE = `
.emf{margin:14px 0;padding:12px;border-radius:20px;background:linear-gradient(160deg,#1f1430,#120a1c);color:#FFF4E6}
.emf-ouvrir{display:flex;align-items:center;gap:12px;width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.emf-ouvrir span{display:flex;flex-direction:column;gap:2px}
.emf-ouvrir b{font-size:16px}
.emf-ouvrir small{font-size:12px;opacity:.72;font-weight:600}
.emf-rond{width:56px;height:56px;flex:none;border-radius:50%;object-fit:cover;object-position:50% 30%;background:#000;border:2px solid #FF2E9A}
.emf-tete{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.emf-fermer{border:0;background:rgba(255,255,255,.1);color:#fff;border-radius:50%;width:30px;height:30px;cursor:pointer}
.emf-grand,.emf-apercu{display:block;width:62%;margin:0 auto 10px;aspect-ratio:9/16;object-fit:cover;object-position:50% 30%;border-radius:16px;background:#000}
.emf-feuille p{margin:6px 0;color:#FFB547;font-weight:800;font-size:14px}
.emf-plans{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.emf-plans button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 2px;border:0;border-radius:12px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:11px;font-weight:800;cursor:pointer}
.emf-plans button i{font-style:normal;font-size:22px}
.emf-plans button.choisi{outline:2px solid #FF2E9A}
.emf-mot{width:100%;box-sizing:border-box;margin:10px 0 8px;padding:10px 12px;border:0;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:15px}
.emf-rangee{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.emf-principal{width:100%;padding:12px;border:0;border-radius:14px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
.emf-principal:disabled{opacity:.6}
.emf-second{padding:9px 12px;border:0;border-radius:12px;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.emf-second.rouge{background:#d6304a}
.emf-pret .emf-rangee{margin-top:4px}
.emf-erreur{color:#ff8a8a;font-weight:700;margin:8px 0 0}
`;
