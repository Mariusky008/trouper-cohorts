"use client";

/**
 * 👯 LA FEUILLE « AMIS » (lot AM1, `docs/univers/inviter-ajouter-partager.md`) : le bouton « 👯 Amis », en haut de chaque
 * onglet, l'ouvre. Ma figurine demande « On ramène qui ? » et propose trois chemins :
 *   · 🪑 Inviter un ami (pas encore sur ClikMe) : son prénom, puis WhatsApp, SMS ou le lien copié ;
 *   · ✊ Ajouter un ami (déjà sur ClikMe) : le même lien, qui rend proches tous les deux ;
 *   · 📲 Il est à côté de toi : ma figurine tient une pancarte avec le code de ce lien, il le scanne.
 * Le lien est celui de ma table (`lien-ajouter-proche.ts`, lot L3 du menu à 4) : l'ouvrir rend proches réciproques et
 * fait asseoir à ma table. 🎬 AM2 : inviter, c'est préparer sa bande-annonce (la chaise à son prénom, les 5 répliques de
 * ma figurine, `bande-annonce-serveur.ts`) ; le lien envoyé est `/bande/<table>/a/<id>`. La page d'arrivée : AM3.
 */
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { lienAjouterUnProche } from "./lien-ajouter-proche";
import { lienWhatsApp } from "@/lib/direct/carnet-proches";
import { FACE_GUET_MAX_MS, FACE_GUET_MS, MINIS_INVITE, NOMS_MINIS_INVITE, PHRASES_FACE as F, lienScanne, nouvellesCles, PHRASES_AMIS as P, PHRASES_BA as B, REPLIQUE_MAX, lienBandeAnnonce, lienPour, lienSms, prenomInvite, repliquesParDefaut, type MiniInvite, type RushInvite } from "@/lib/direct/amis";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";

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

type Proche = { cle: string; prenom: string; figurine: string };
type Detecteur = { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> };

/** 📷 (AM5) Scanner sa pancarte : le lecteur de codes du navigateur s'il existe ; sinon, l'appareil photo du téléphone. */
function Scanner({ onFermer }: { onFermer: () => void }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [note, setNote] = useState("");
  const Lecteur = typeof window !== "undefined" ? (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detecteur }).BarcodeDetector : undefined;
  useEffect(() => {
    if (!Lecteur) return;
    let vivant = true;
    let flux: MediaStream | null = null;
    let tour = 0;
    const lecteur = new Lecteur({ formats: ["qr_code"] });
    void (async () => {
      try {
        flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (!vivant || !video.current) return flux.getTracks().forEach((t) => t.stop());
        video.current.srcObject = flux;
        await video.current.play().catch(() => undefined);
        const lire = async () => {
          if (!vivant || !video.current) return;
          const codes = await lecteur.detect(video.current).catch(() => []);
          for (const c of codes) {
            const vers = lienScanne(c.rawValue, window.location.origin);
            if (vers) return void window.location.assign(vers);
            setNote(F.pasClikme);
          }
          tour = window.setTimeout(() => void lire(), 350);
        };
        void lire();
      } catch {
        if (vivant) setNote(F.camera);
      }
    })();
    return () => {
      vivant = false;
      window.clearTimeout(tour);
      flux?.getTracks().forEach((t) => t.stop());
    };
  }, [Lecteur]);
  if (!Lecteur)
    return (
      <p className="fa-note fa-scan-sans" data-scan-sans>
        {F.sansScanner}
      </p>
    );
  return (
    <div className="fa-scan" data-scanner>
      <video ref={video} playsInline muted aria-label={F.viser} />
      <span className="fa-scan-cadre" aria-hidden="true" />
      <b>{F.viser}</b>
      {note ? (
        <p className="fa-note" role="alert">
          {note}
        </p>
      ) : null}
      <button type="button" className="fa-copier" onClick={onFermer}>
        {F.arreter}
      </button>
    </div>
  );
}

/** 📲 (AM5) Face à face : ma figurine tient la pancarte ; dès qu'on la scanne, TOPE LÀ ! des deux côtés. */
function FaceAFace({ url, figurine }: { url: string; figurine?: string | null }) {
  const [scanner, setScanner] = useState(false);
  const [tope, setTope] = useState<Proche | null>(null);
  useEffect(() => {
    let vivant = true;
    let avant: string[] | null = null;
    const debut = Date.now();
    let t = 0;
    const guetter = async () => {
      if (!vivant || Date.now() - debut > FACE_GUET_MAX_MS) return;
      const j = (await fetch("/api/direct/toc-toc?face=1", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)) as { cles?: string[] } | null;
      const cles = Array.isArray(j?.cles) ? j!.cles : null;
      if (cles) {
        if (avant === null) avant = cles;
        else {
          const nouveau = nouvellesCles(avant, cles)[0];
          if (nouveau) {
            const q = (await fetch(`/api/direct/toc-toc?qui=${encodeURIComponent(nouveau)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)) as { proche?: Proche } | null;
            if (q?.proche && vivant) return setTope(q.proche);
            avant = cles;
          }
        }
      }
      t = window.setTimeout(() => void guetter(), FACE_GUET_MS);
    };
    void guetter();
    return () => {
      vivant = false;
      window.clearTimeout(t);
    };
  }, []);
  if (tope)
    return (
      <div className="fa-tope" data-tope-la role="status">
        <div className="fa-tope-duo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {figurine ? <img src={figurine} alt="Ton Mini-moi" /> : <span className="fa-rond">🎭</span>}
          <b>✋</b>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {tope.figurine ? <img src={tope.figurine} alt={tope.prenom} className="miroir" /> : <span className="fa-rond">🎭</span>}
        </div>
        <strong className="fa-tope-titre">{F.topeLa}</strong>
        <p>{F.proches(tope.prenom)}</p>
        <a className="fa-ba-preparer fa-tope-parler" href={`/collection?parler=${encodeURIComponent(tope.cle)}#proches`}>
          💬 Lui parler
        </a>
      </div>
    );
  return (
    <div className="fa-face" data-face-a-face>
      <p className="fa-note">{P.aCoteChapo}</p>
      <div className="fa-face-scene">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {figurine ? <img className="fa-face-moi" src={figurine} alt="Ton Mini-moi" draggable={false} /> : null}
        <Pancarte url={url} />
      </div>
      <small className="fa-note">{F.guette}</small>
      {scanner ? (
        <Scanner onFermer={() => setScanner(false)} />
      ) : (
        <button type="button" className="fa-ch" onClick={() => setScanner(true)} data-scanner-ouvrir>
          <b>{F.scanner}</b>
          <small>{F.scannerDit}</small>
        </button>
      )}
    </div>
  );
}

/** 🎬 Inviter en bande-annonce (AM2) : son prénom en néon sur la chaise, les 5 répliques, puis l'envoi. */
function InviterBandeAnnonce({ figurine, lien }: { figurine?: string | null; lien: string | null | undefined }) {
  const [prenom, setPrenom] = useState("");
  // (une réplique non touchée suit le prénom ; touchée, elle reste telle quelle)
  const [ecrites, setEcrites] = useState<(string | null)[]>([null, null, null, null, null]);
  const [prete, setPrete] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  // 📰 (lot F4) mes Mini-moi qui peuvent inviter (tournés), et celui que je choisis
  const [minis, setMinis] = useState<Partial<Record<MiniInvite, RushInvite>>>({});
  const [mini, setMini] = useState<MiniInvite>("moi");
  useEffect(() => {
    let vivant = true;
    void fetch("/api/direct/bande-annonce", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { minis?: Partial<Record<MiniInvite, RushInvite>> } | null) => vivant && j?.minis && setMinis(j.minis))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, []);
  const choix = MINIS_INVITE.filter((m) => minis[m]);
  const montre = minis[mini] ?? minis.moi;
  const defaut = repliquesParDefaut(prenom);
  const repliques = defaut.map((d, i) => ecrites[i] ?? d);
  const changer = () => {
    setPrete(null);
    setErreur("");
  };
  async function preparer() {
    if (!lien) return;
    setOccupe(true);
    setErreur("");
    const r = await fetch("/api/direct/bande-annonce", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pour: prenom, repliques, mini }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { id?: string; error?: string };
    setOccupe(false);
    if (!r?.ok || !j.id) return setErreur(j.error || P.sansLien);
    setPrete(lienBandeAnnonce(lien, j.id));
  }
  return (
    <div className="fa-ba" data-bande-annonce>
      <div className="fa-ba-haut">
        <div className="fa-ba-vignette" aria-hidden="true">
          <span className="fa-neon fa-ba-garde">{B.garde}</span>
          {montre ? (
            <span className="fa-ba-moi vivant">
              <RushEnBoucle r={montre} fond="transparent" style={{ width: "100%", aspectRatio: "9 / 16", display: "block" }} />
            </span>
          ) : figurine ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="fa-ba-moi" src={figurine} alt="" draggable={false} />
          ) : null}
          <span className="fa-ba-chaise">
            <span className="fa-neon fa-ba-nom">{prenom.toUpperCase()}</span>
            <svg viewBox="0 0 120 170" width="56" height="80">
              <path d="M28 10 Q60 0 92 10 L92 84 L28 84 Z" fill="rgba(255,46,154,.12)" stroke="#ffb3d6" strokeWidth="4" strokeLinejoin="round" />
              <path d="M14 84 H106 Q110 84 110 90 V100 H10 V90 Q10 84 14 84Z" fill="rgba(242,196,107,.2)" stroke="#ffb3d6" strokeWidth="4" />
              <path d="M22 100 L16 166 M98 100 L104 166 M38 100 L36 146 M82 100 L84 146" stroke="#ffb3d6" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
        </div>
        <div className="fa-ba-prenom">
          <label className="fa-label" htmlFor="fa-prenom">
            {B.prenom}
          </label>
          <input
            id="fa-prenom"
            className="fa-champ"
            value={prenom}
            maxLength={14}
            autoComplete="off"
            data-prenom
            onChange={(e) => {
              setPrenom(prenomInvite(e.target.value));
              changer();
            }}
          />
          <small>{B.chapo}</small>
        </div>
      </div>
      {choix.length > 1 ? (
        <div className="fa-ba-minis" role="radiogroup" aria-label={B.quiInvite} data-minis>
          <b className="fa-label">{B.quiInvite}</b>
          <div>
            {choix.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mini === m}
                className={mini === m ? "choisi" : ""}
                data-mini={m}
                onClick={() => {
                  setMini(m);
                  changer();
                }}
              >
                {NOMS_MINIS_INVITE[m]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <b className="fa-label">{B.dira}</b>
      {repliques.map((r, i) => (
        <div className="fa-ba-rep" key={i}>
          <span>{i + 1}.</span>
          <input
            className="fa-champ"
            aria-label={B.replique(i + 1)}
            value={r}
            maxLength={REPLIQUE_MAX}
            data-replique={i + 1}
            onChange={(e) => {
              const v = e.target.value;
              setEcrites((x) => x.map((y, k) => (k === i ? v : y)));
              changer();
            }}
          />
        </div>
      ))}
      <small className="fa-note">{B.bulles}</small>
      {erreur ? (
        <p className="fa-note fa-erreur" role="alert">
          {erreur}
        </p>
      ) : null}
      {prete ? (
        <>
          <p className="fa-ba-ok">{B.prete}</p>
          <Envoyer texte={P.texteInvitation(prenom)} url={prete} data="inviter" />
        </>
      ) : (
        <button type="button" className="fa-ba-preparer" disabled={!lien || occupe} onClick={() => void preparer()} data-preparer>
          {occupe ? P.attendre : B.preparer}
        </button>
      )}
      {/* (secours : sans réseau pour la bande-annonce, le lien de la table marche toujours) */}
      {erreur && lien ? <Envoyer texte={P.texteInvitation(prenom)} url={lienPour(lien, prenom)} data="inviter-secours" /> : null}
    </div>
  );
}

/** 👯 La feuille. `figurine` : l'image de ma figurine (sinon, un rond). */
export function FeuilleAmis({ figurine, onFermer }: { figurine?: string | null; onFermer: () => void }) {
  const [chemin, setChemin] = useState<Chemin>("choix");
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
        <div className={`fa-moi${chemin === "a-cote" ? " cache" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {figurine ? <img src={figurine} alt="Ton Mini-moi" draggable={false} /> : <span className="fa-rond" aria-hidden="true">🎭</span>}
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

        {chemin === "inviter" && <InviterBandeAnnonce figurine={figurine} lien={lien} />}
        {chemin === "ajouter" && lien && <Envoyer texte={P.texteAjouter} url={lien} data="ajouter" />}
        {chemin === "a-cote" && lien && <FaceAFace url={lien} figurine={figurine} />}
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
.fa-ba{display:flex;flex-direction:column;gap:8px}
.fa-ba-haut{display:flex;gap:10px;align-items:stretch}
.fa-ba-vignette{position:relative;flex:none;width:122px;height:180px;border-radius:14px;overflow:hidden;background:radial-gradient(80% 55% at 50% 42%,#6a2234,#2a120e 50%,#0b0806)}
.fa-neon{color:#ffe3f1;text-shadow:0 0 4px #FF2E9A,0 0 10px #FF2E9A,0 0 18px #F2C46B;font-weight:900}
.fa-ba-garde{position:absolute;left:4px;right:4px;top:8px;text-align:center;font-size:10.5px;line-height:1.1}
.fa-ba-moi{position:absolute;left:-10px;bottom:6px;width:84px;height:auto}
.fa-ba-moi.vivant{left:-14px;bottom:0;width:92px}
.fa-ba-minis{display:flex;flex-direction:column;gap:6px;margin:4px 0 2px}
.fa-ba-minis>div{display:flex;flex-wrap:wrap;gap:6px}
.fa-ba-minis button{min-height:40px;padding:0 12px;border-radius:20px;border:1.5px solid rgba(255,244,230,.25);background:rgba(255,255,255,.06);color:#fff4e6;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.fa-ba-minis button.choisi{border-color:#F2C46B;background:rgba(242,196,107,.18);box-shadow:0 0 12px rgba(242,196,107,.35)}
.fa-ba-minis button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.fa-ba-chaise{position:absolute;right:6px;bottom:14px;display:block;filter:drop-shadow(0 0 5px #FF2E9A) drop-shadow(0 0 12px #F2C46B)}
.fa-ba-chaise svg{display:block}
.fa-ba-nom{position:absolute;top:9px;left:0;right:0;text-align:center;font-size:7px;letter-spacing:.4px;z-index:1}
.fa-ba-prenom{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.fa-ba-prenom small{font-size:12px;line-height:1.4;color:#e8d6c4}
.fa-ba-rep{display:flex;align-items:center;gap:8px}
.fa-ba-rep span{flex:none;width:20px;font-size:12px;font-weight:800;color:#ffb3d6}
.fa-ba-rep .fa-champ{flex:1;min-width:0;height:42px;font-size:14px}
.fa-ba-preparer{min-height:54px;border:0;border-radius:14px;background:linear-gradient(90deg,#FF2E9A,#F2C46B);color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer}
.fa-ba-preparer:disabled{opacity:.6}
.fa-ba-ok{margin:0;font-weight:800;color:#F2C46B;text-align:center}
.fa-erreur{color:#ff9fb8}
.fa-moi.cache{display:none}
.fa-face{display:flex;flex-direction:column;gap:10px}
.fa-face-scene{position:relative;display:flex;justify-content:center;align-items:flex-end;min-height:300px}
.fa-face-moi{position:absolute;bottom:0;left:50%;width:210px;height:auto;transform:translateX(-50%);filter:drop-shadow(0 10px 16px rgba(0,0,0,.5))}
.fa-face-scene .fa-pancarte{position:relative;z-index:1;margin-bottom:56px;animation:fa-balance 3s ease-in-out infinite}
@keyframes fa-balance{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(2deg) translateY(-3px)}}
.fa-scan{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px}
.fa-scan video{width:100%;max-height:300px;border-radius:16px;object-fit:cover;background:#000}
.fa-scan-cadre{position:absolute;top:50px;width:170px;height:170px;border:3px solid #F2C46B;border-radius:18px;box-shadow:0 0 0 999px rgba(0,0,0,.25)}
.fa-scan .fa-copier{height:46px;padding:0 16px;border-radius:12px;border:0}
.fa-scan-sans{padding:12px;border-radius:14px;background:#261b16;font-size:14px;line-height:1.4}
.fa-tope{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;animation:fa-monte .3s ease-out}
.fa-tope-duo{display:flex;align-items:flex-end;justify-content:center;gap:4px}
.fa-tope-duo img{width:120px;height:auto}
.fa-tope-duo img.miroir{transform:scaleX(-1)}
.fa-tope-duo b{font-size:44px;animation:fa-tope .7s cubic-bezier(.2,1.6,.4,1)}
@keyframes fa-tope{from{transform:scale(.2) rotate(-30deg)}to{transform:none}}
.fa-tope-titre{font-family:Bangers,Poppins,system-ui,sans-serif;font-size:40px;letter-spacing:1px;color:#ffe3f1;text-shadow:0 0 6px #FF2E9A,0 0 16px #FF2E9A}
.fa-tope p{margin:0;font-weight:800}
.fa-tope-parler{display:flex;align-items:center;justify-content:center;width:100%;text-decoration:none}
@media (prefers-reduced-motion:reduce){.fa,.fa-feuille,.fa-face-scene .fa-pancarte,.fa-tope,.fa-tope-duo b{animation:none}}
`;
