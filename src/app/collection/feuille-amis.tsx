"use client";

/**
 * 👯 LA FEUILLE « AMIS » (lot AM1, `docs/univers/inviter-ajouter-partager.md`) : le bouton « 👯 Amis », en haut de chaque
 * onglet, l'ouvre. Ma figurine demande « On ramène qui ? » et propose trois chemins :
 *   · 🪑 Inviter un ami (pas encore sur ClikMe) : son prénom, puis WhatsApp, SMS ou le lien copié ;
 *   · ✊ Ajouter un ami (déjà sur ClikMe) : le même lien, qui rend proches tous les deux ;
 *   · 📲 Il est à côté de toi : ma figurine tient une pancarte avec le code de ce lien, il le scanne.
 * Le lien est celui de ma table (`lien-ajouter-proche.ts`, lot L3 du menu à 4) : l'ouvrir rend proches réciproques et
 * fait asseoir à ma table. La bande-annonce de l'invitation (AM2) et la page d'arrivée (AM3) viendront s'y brancher.
 */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { lienAjouterUnProche } from "./lien-ajouter-proche";
import { lienWhatsApp } from "@/lib/direct/carnet-proches";
import { PHRASES_AMIS as P, lienPour, lienSms, prenomInvite } from "@/lib/direct/amis";

type Chemin = "choix" | "inviter" | "ajouter" | "a-cote";

/** (le lien de ma table, demandé une fois à l'ouverture) */
function useMonLien() {
  const [lien, setLien] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let vivant = true;
    void lienAjouterUnProche().then((x) => vivant && setLien(x));
    return () => {
      vivant = false;
    };
  }, []);
  return lien;
}

function Envoyer({ texte, url, data }: { texte: string; url: string; data: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <div className="fa-envoyer" {...{ [`data-envoyer-${data}`]: "" }}>
      <a className="fa-wa" href={lienWhatsApp(texte, url)} target="_blank" rel="noopener noreferrer" data-whatsapp>
        {P.whatsapp}
      </a>
      <a className="fa-sms" href={lienSms(texte, url)} data-sms>
        {P.sms}
      </a>
      <button
        type="button"
        className="fa-copier"
        data-copier
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(`${texte} ${url}`);
            setCopie(true);
            window.setTimeout(() => setCopie(false), 2500);
          } catch {
            window.prompt("Ton lien :", url);
          }
        }}
      >
        {copie ? P.copie : P.copier}
      </button>
    </div>
  );
}

function Pancarte({ url }: { url: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let vivant = true;
    void QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1a0f0a", light: "#00000000" } })
      .then((x) => vivant && setSvg(x))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, [url]);
  return (
    <div className="fa-pancarte" data-pancarte>
      {/* (le code de mon lien, dessiné ici : aucune image demandée à l'extérieur) */}
      <span className="fa-qr" role="img" aria-label="Le code de ton lien" dangerouslySetInnerHTML={{ __html: svg }} />
      <b>{P.scanneMoi}</b>
    </div>
  );
}

/** 👯 La feuille. `figurine` : l'image de ma figurine (sinon, un rond). */
export function FeuilleAmis({ figurine, onFermer }: { figurine?: string | null; onFermer: () => void }) {
  const [chemin, setChemin] = useState<Chemin>("choix");
  const [prenom, setPrenom] = useState("");
  const lien = useMonLien();
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [onFermer]);
  const bulle = chemin === "choix" ? P.bulle : chemin === "inviter" ? P.prenomAide : chemin === "ajouter" ? P.ajouterChapo : P.aCoteChapo;
  return (
    <div className="fa" role="dialog" aria-modal="true" aria-label={P.titre} data-feuille-amis onClick={onFermer}>
      <div className="fa-feuille" onClick={(e) => e.stopPropagation()}>
        <div className="fa-tete">
          {chemin !== "choix" ? (
            <button type="button" className="fa-retour" onClick={() => setChemin("choix")}>
              {P.retour}
            </button>
          ) : (
            <b>{P.titre}</b>
          )}
          <button type="button" className="fa-fermer" aria-label="Fermer" onClick={onFermer}>
            ✕
          </button>
        </div>
        <div className={`fa-moi${chemin === "a-cote" ? " grand" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {figurine ? <img src={figurine} alt="Ta figurine" draggable={false} /> : <span className="fa-rond" aria-hidden="true">🎭</span>}
          {chemin !== "a-cote" && <p className="fa-bulle">{bulle}</p>}
        </div>

        {chemin === "choix" && (
          <div className="fa-choix">
            <button type="button" className="fa-ch fort" data-chemin="inviter" onClick={() => setChemin("inviter")}>
              <b>{P.inviter}</b>
              <small>{P.inviterDit}</small>
            </button>
            <button type="button" className="fa-ch" data-chemin="ajouter" onClick={() => setChemin("ajouter")}>
              <b>{P.ajouter}</b>
              <small>{P.ajouterDit}</small>
            </button>
            <button type="button" className="fa-ch" data-chemin="a-cote" onClick={() => setChemin("a-cote")}>
              <b>{P.aCote}</b>
              <small>{P.aCoteDit}</small>
            </button>
          </div>
        )}

        {chemin !== "choix" && lien === undefined && <p className="fa-note">{P.attendre}</p>}
        {chemin !== "choix" && lien === null && (
          <p className="fa-note" role="alert">
            {P.sansLien}
          </p>
        )}

        {chemin === "inviter" && (
          <>
            <label className="fa-label" htmlFor="fa-prenom">
              {P.prenom}
            </label>
            <input id="fa-prenom" className="fa-champ" value={prenom} maxLength={14} autoComplete="off" data-prenom onChange={(e) => setPrenom(prenomInvite(e.target.value))} />
            {prenom && <p className="fa-chaise" aria-hidden="true">🪑 {prenom.toUpperCase()}</p>}
            {lien && <Envoyer texte={P.texteInvitation(prenom)} url={lienPour(lien, prenom)} data="inviter" />}
          </>
        )}
        {chemin === "ajouter" && lien && <Envoyer texte={P.texteAjouter} url={lien} data="ajouter" />}
        {chemin === "a-cote" && lien && <Pancarte url={lien} />}
      </div>
      <style>{STYLES_FEUILLE_AMIS}</style>
    </div>
  );
}

export const STYLES_FEUILLE_AMIS = `
.fa{position:fixed;inset:0;z-index:72;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,5,4,.55);animation:fa-voile .2s ease-out}
@keyframes fa-voile{from{opacity:0}to{opacity:1}}
.fa-feuille{width:100%;max-width:520px;max-height:90svh;overflow-y:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:14px 16px calc(18px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;background:#1c1411;color:#fff4e6;box-shadow:0 -10px 40px rgba(0,0,0,.5);animation:fa-monte .28s cubic-bezier(.2,.9,.25,1)}
@keyframes fa-monte{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.fa-tete{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}
.fa-tete b{font-size:18px}
.fa-retour{min-height:44px;padding:0 6px;border:0;background:none;color:#fff4e6;font:inherit;font-weight:700;font-size:15px;cursor:pointer}
.fa-fermer{width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff4e6;cursor:pointer}
.fa-moi{display:flex;align-items:center;gap:10px}
.fa-moi img{flex:none;width:76px;height:76px;object-fit:cover;object-position:50% 8%;border-radius:50%;background:#261b16}
.fa-moi.grand{justify-content:center}
.fa-moi.grand img{width:150px;height:auto;border-radius:0;background:none;object-fit:contain}
.fa-rond{flex:none;display:grid;place-items:center;width:76px;height:76px;border-radius:50%;background:#261b16;font-size:30px}
.fa-bulle{flex:1;margin:0;padding:9px 12px;background:#fff4e6;color:#1a0f0a;border:3px solid #1a0f0a;border-radius:16px 16px 16px 4px;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:19px;line-height:1.08;letter-spacing:.3px}
.fa-choix{display:flex;flex-direction:column;gap:8px}
.fa-ch{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:62px;padding:10px 16px;border:1px solid rgba(255,196,140,.2);border-radius:18px;background:#261b16;color:#fff4e6;font:inherit;text-align:left;cursor:pointer}
.fa-ch b{font-size:16px}
.fa-ch small{font-size:12.5px;color:#cdb8a4}
.fa-ch.fort{border:0;background:#FF2E9A;color:#fff}
.fa-ch.fort small{color:#fff;opacity:.92}
.fa-label{font-size:14px;font-weight:800}
.fa-champ{height:46px;box-sizing:border-box;padding:0 12px;border-radius:12px;border:1px solid rgba(255,196,140,.25);background:#261b16;color:#fff4e6;font:inherit;font-size:16px}
.fa-chaise{margin:0;align-self:flex-start;padding:4px 12px;border-radius:8px;background:#fff4e6;color:#1a0f0a;border:2px solid #1a0f0a;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:18px;letter-spacing:.6px}
.fa-envoyer{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:4px}
.fa-envoyer a,.fa-envoyer button{display:flex;align-items:center;justify-content:center;height:52px;border:0;border-radius:14px;font:inherit;font-size:14px;font-weight:800;text-decoration:none;cursor:pointer}
.fa-wa{background:#25a244;color:#fff}
.fa-sms{background:#FF2E9A;color:#fff}
.fa-copier{background:#261b16;color:#fff4e6;box-shadow:inset 0 0 0 1px rgba(255,196,140,.2)}
.fa-note{margin:0;font-size:13px;color:#cdb8a4;text-align:center}
.fa-pancarte{align-self:center;display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px;border-radius:16px;background:#fff4e6;border:4px solid #1a0f0a;color:#1a0f0a;transform:rotate(-2deg)}
.fa-qr{display:block;width:180px;height:180px}
.fa-qr svg{display:block;width:100%;height:100%}
.fa-pancarte b{font-family:Bangers,Poppins,system-ui,sans-serif;font-size:22px;letter-spacing:.6px}
@media (prefers-reduced-motion:reduce){.fa,.fa-feuille{animation:none}}
`;
