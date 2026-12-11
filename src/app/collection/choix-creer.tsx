"use client";

/**
 * ＋ « CRÉER » : LE BOUTON ET SA FEUILLE (8 décembre 2026, le propriétaire, sur son iPhone : « quand j'appuie sur Créer, ça
 * prend jusqu'à 5 secondes pour s'ouvrir, et parfois ça ne s'ouvre même pas » ; « cette interface se confond avec le fil
 * d'actualité, une pop-up serait plus claire »).
 *
 * - Le bouton tient son propre état : le toucher n'oblige plus tout le fil (des dizaines de cartes et de lecteurs) à se
 *   redessiner — c'était la lenteur. La feuille s'ouvre au toucher, par-dessus tout (un portail), le fil assombri derrière.
 * - Dès que le doigt se pose sur « ＋ Créer », les deux pages sont demandées d'avance (`router.prefetch`) ; un choix
 *   touché y va sans recharger l'appli (`Link`), et leur écran d'attente (`loading.tsx`) s'affiche aussitôt.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PHRASES_COMMENTAIRE as P, adresseCommenter } from "@/lib/direct/commentaires";
import { CLES_CREER } from "@/lib/direct/creer";

export const ADRESSE_CREER = "/collection/creer-video";
/** 🎬 (11 décembre 2026) le montage « Avec mes rushes » : ses plans vivants sur un décor, sa vraie voix dessus */
export const ADRESSE_CREER_RUSHES = "/collection/creer-rushes";

export function BoutonCreer({ libelle }: { libelle: string }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [parti, setParti] = useState<"video" | "rushes" | "commenter" | null>(null);
  const davance = () => {
    try {
      router.prefetch(ADRESSE_CREER);
      router.prefetch(ADRESSE_CREER_RUSHES);
      router.prefetch(adresseCommenter());
    } catch {
      /* rien */
    }
  };
  useEffect(() => {
    if (!ouvert) return;
    const echap = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [ouvert]);
  return (
    <>
      <button
        type="button"
        className="fv-creer"
        data-creer-video
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        onPointerDown={davance}
        onFocus={davance}
        onClick={() => {
          setParti(null);
          setOuvert(true);
          try {
            window.localStorage.setItem(CLES_CREER.bulle, "1");
          } catch {
            /* rien */
          }
        }}
      >
        {libelle}
      </button>
      {ouvert &&
        createPortal(
          <div className="cc-fond" role="presentation" onClick={() => setOuvert(false)} data-choix-creer>
            <div className="cc-feuille" role="dialog" aria-modal="true" aria-label="Créer" onClick={(e) => e.stopPropagation()}>
              <span className="cc-poignee" aria-hidden="true" />
              <p className="cc-titre">Qu’est-ce que tu crées ?</p>
              <Link href={ADRESSE_CREER} prefetch className={`cc-choix${parti === "video" ? " parti" : ""}`} onClick={() => setParti("video")} data-choix-creer-video>
                <b>{P.choixVideo}</b>
                <small>{P.choixVideoSous}</small>
                {parti === "video" && <i className="cc-roue" aria-hidden="true" />}
              </Link>
              <Link href={ADRESSE_CREER_RUSHES} prefetch className={`cc-choix${parti === "rushes" ? " parti" : ""}`} onClick={() => setParti("rushes")} data-choix-creer-rushes>
                <b>🎬 Avec mes rushes</b>
                <small>Tes plans vivants sur un décor, ta vraie voix dessus</small>
                {parti === "rushes" && <i className="cc-roue" aria-hidden="true" />}
              </Link>
              <Link href={adresseCommenter()} prefetch className={`cc-choix${parti === "commenter" ? " parti" : ""}`} onClick={() => setParti("commenter")} data-choix-creer-commenter>
                <b>{P.choixCommenter}</b>
                <small>{P.choixCommenterSous}</small>
                {parti === "commenter" && <i className="cc-roue" aria-hidden="true" />}
              </Link>
              <button type="button" className="cc-fermer" onClick={() => setOuvert(false)}>
                Fermer
              </button>
            </div>
            <style>{STYLES_CHOIX_CREER}</style>
          </div>,
          document.body,
        )}
    </>
  );
}

const STYLES_CHOIX_CREER = `
.cc-fond{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(6,3,2,.62);animation:cc-fond .14s ease-out both;-webkit-tap-highlight-color:transparent}
.cc-feuille{width:min(100%,560px);box-sizing:border-box;display:grid;gap:10px;padding:10px 14px calc(16px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;background:#1d140e;color:#FFF4E6;box-shadow:0 -14px 40px rgba(0,0,0,.55);animation:cc-monte .2s cubic-bezier(.2,.9,.3,1) both;font-family:inherit}
.cc-poignee{justify-self:center;width:42px;height:5px;border-radius:3px;background:rgba(255,244,230,.25)}
.cc-titre{margin:2px 2px 2px;font-size:17px;font-weight:900}
.cc-choix{position:relative;display:grid;gap:3px;padding:16px 46px 16px 16px;border-radius:18px;background:#2f2117;color:#FFF4E6;text-decoration:none;border:2px solid transparent;touch-action:manipulation}
.cc-choix:active,.cc-choix.parti{border-color:#FF2E9A;background:#3a1b2c}
.cc-choix b{font-size:17px}
.cc-choix small{font-size:13px;opacity:.78;line-height:1.3}
.cc-choix::after{content:"›";position:absolute;right:16px;top:50%;transform:translateY(-50%);font-size:28px;opacity:.5}
.cc-choix.parti::after{content:none}
.cc-roue{position:absolute;right:14px;top:50%;width:22px;height:22px;margin-top:-11px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:#FF2E9A;animation:cc-tourne .7s linear infinite}
.cc-fermer{min-height:44px;border:0;border-radius:14px;background:none;color:#FFC23D;font:inherit;font-weight:800;cursor:pointer}
@keyframes cc-fond{from{opacity:0}to{opacity:1}}
@keyframes cc-monte{from{transform:translateY(40%);opacity:.4}to{transform:none;opacity:1}}
@keyframes cc-tourne{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.cc-fond,.cc-feuille{animation:none}}
`;
