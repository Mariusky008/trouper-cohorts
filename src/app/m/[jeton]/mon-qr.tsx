"use client";

/**
 * 🔳 AJOUTER UN AMI (« Moi », `docs/univers/album.md` § 38) : son QR code, à montrer à quelqu'un qui est à côté de lui. Dès que l'autre l'a
 * scanné, ça se voit ici : il dit oui, ou il lit son premier message. Le code se dessine dans le téléphone, et change tout seul.
 */
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { CarnetPublic } from "@/lib/direct/mini-clikme";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { appelMini } from "../appel";
import { DateNaissance } from "../date-naissance";
import { EcranMini } from "../ecrans";
import { SceneMoi } from "./moi-vivant";

const STYLES = `
.pm-qr{align-self:center;width:min(256px,68vw);aspect-ratio:1;border-radius:28px;background:#fff;padding:20px;box-shadow:0 14px 40px #0007;flex:none}
.pm-qr svg{display:block;width:100%;height:100%}
.pm-voila{border-radius:26px;padding:20px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;flex:none}
.pm-voila p{margin:0;color:#ffffffd9}
.pm-voila .pm-rond{width:84px;height:84px}
`;
/** (il sert un quart d'heure : on en montre un neuf bien avant) */
const NEUF_MS = 8 * 60_000;

function Code({ url }: { url: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let la = true;
    void QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1c1026", light: "#ffffff" } })
      .then((x) => la && setSvg(x))
      .catch(() => undefined);
    return () => {
      la = false;
    };
  }, [url]);
  return <div className="pm-qr" role="img" aria-label="Ton QR code" data-mon-qr={url} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function MonQr({ c, jeton, image, vie, appel, erreur, attente, retour, versFil, versReponse, donnerSaPlace }: { c: CarnetPublic; jeton: string; image: string; vie?: ViePublique; appel: (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<{ carnet?: CarnetPublic } | null>; erreur: string; attente: string; retour: () => void; versFil: (id: string) => void; versReponse: (id: string) => void; donnerSaPlace: () => void }) {
  const { droit, reponses } = c.lettres;
  const [naissance, setNaissance] = useState("");
  const [url, setUrl] = useState("");
  const [panne, setPanne] = useState("");
  /** ce qu'il avait déjà en ouvrant : le reste vient d'arriver */
  const [avant] = useState(() => new Set([...c.amis.map((a) => a.id), ...reponses.map((r) => r.id)]));

  useEffect(() => {
    if (droit !== "oui") return;
    let le = 0;
    const neuf = async () => {
      if (document.visibilityState !== "visible" || Date.now() - le < NEUF_MS) return;
      le = Date.now();
      const r = await appelMini<{ qr: string }>({ jeton, action: "qr" });
      if (r.erreur === undefined && r.qr) {
        setPanne("");
        return setUrl(`${window.location.origin}/m/ami/${r.qr}`);
      }
      le = 0;
      setPanne(r.erreur ?? "Ça n’a pas marché. Réessaie.");
    };
    void neuf();
    const t = window.setInterval(() => void neuf(), 5_000);
    // (le téléphone sort de la poche : le code d'avant ne sert peut-être plus)
    document.addEventListener("visibilitychange", neuf);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", neuf);
    };
  }, [droit, jeton]);
  useEffect(() => {
    if (droit !== "oui") return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void appel("etat"), 4_000);
    return () => window.clearInterval(t);
  }, [droit, appel]);

  const veut = c.veulent[0];
  const ami = c.amis.find((a) => !avant.has(a.id));
  const reponse = reponses.find((r) => !avant.has(r.id));
  const dit = veut ? "Tiens, quelqu’un !" : ami ? "Un de plus !" : reponse ? "Il y a un message !" : droit === "oui" ? "Scanne-moi !" : droit === "demander" ? "Juste une question avant." : "Bientôt !";
  const tete = (src: string | undefined, nom: string) => (
    <span className="pm-rond">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : nom.slice(0, 1).toUpperCase()}
    </span>
  );
  return (
    <EcranMini plein decor={c.role} retour={retour} erreur={erreur || panne} attente={attente}>
      <style>{STYLES}</style>
      <SceneMoi role={c.role} image={image} vie={vie} dit={dit} hauteur={150} titre={<h1>Ajouter un ami</h1>} />
      <div className="pm-sous-lui" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {veut ? (
          <div className="pm-voila pm-verre" role="status" data-veut={veut.id}>
            {tete(veut.image, veut.prenom)}
            <h2>{veut.prenom} veut t’ajouter</h2>
            {veut.majeur ? <p data-majeur>18 ans ou plus</p> : null}
            <button type="button" className="pm-btn" onClick={() => void appel("qr-repondre", { id: veut.id, oui: true }, "Un instant…")} data-dire-oui-ami>
              Oui, on est amis
            </button>
            <button type="button" className="pm-lien" style={{ margin: 0 }} onClick={() => void appel("qr-repondre", { id: veut.id, oui: false }, "Un instant…")} data-dire-non-ami>
              Non
            </button>
          </div>
        ) : ami ? (
          <div className="pm-voila pm-verre" role="status" data-nouvel-ami={ami.id}>
            {tete(ami.montre?.image, ami.prenom)}
            <h2>{ami.prenom} et toi, vous êtes amis</h2>
            <button type="button" className="pm-btn" onClick={() => versFil(ami.id)} data-lui-ecrire>
              Ouvrir notre conversation
            </button>
          </div>
        ) : reponse ? (
          <div className="pm-voila pm-verre" role="status" data-nouveau-mot={reponse.id}>
            {tete(undefined, reponse.prenom)}
            <h2>{reponse.prenom} t’a écrit</h2>
            <button type="button" className="pm-btn" onClick={() => versReponse(reponse.id)} data-lire-son-mot>
              Ouvrir notre conversation
            </button>
          </div>
        ) : droit === "oui" ? (
          <>
            {url ? <Code url={url} /> : <div className="pm-qr" aria-hidden="true" />}
            <p className="pm-sous" style={{ margin: 0 }}>
              Ton ami le scanne avec son appareil photo. Même sans Mini-moi, il pourra te parler.
            </p>
            {c.placeAmi ? (
              <button type="button" className="pm-lien" style={{ margin: 0 }} onClick={donnerSaPlace} data-donner-sa-place>
                J’ai un trio à lui offrir
              </button>
            ) : null}
          </>
        ) : droit === "demander" ? (
          <>
            <DateNaissance change={setNaissance} />
            <button type="button" className="pm-btn" disabled={!naissance} onClick={() => void appel("dire-age", { naissance }, "Un instant…")} data-dire-mon-age>
              C’est bon
            </button>
            <p className="pm-sous" style={{ margin: 0 }}>On ne la montre à personne.</p>
          </>
        ) : (
          <h2 style={{ textAlign: "center" }} data-trop-jeune>
            Ajouter un ami, c’est à partir de 15 ans.
          </h2>
        )}
      </div>
    </EcranMini>
  );
}
