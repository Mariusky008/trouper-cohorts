"use client";

/**
 * 🎬 LE FIGURANT, CÔTÉ CLIENT (lot MC6, maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écran 50) : un commerçant
 * lui demande de jouer. Il voit la photo de l'épisode, son Mini-moi et la phrase exacte ; Oui, Non, ou rien (et c'est non).
 */
import type { DemandeFigurant } from "@/lib/direct/mini-clikme";
import { EcranMini } from "../ecrans";

export function LigneDemande({ d, ouvrir }: { d: DemandeFigurant; ouvrir: () => void }) {
  return (
    <button type="button" className={`pm-facon${d.etat === "attente" ? " premiere" : ""}`} onClick={ouvrir} data-demande-pro={d.id}>
      <span className="pm-rond" style={{ width: 60, height: 60 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.photo ? <img src={d.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", margin: 0 }} /> : d.commerce.slice(0, 1).toUpperCase()}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b>{d.commerce}</b>
        <small>{d.etat === "attente" ? "Te veut dans son épisode" : d.episode ? "Ton épisode est sorti" : "Tu joues dans son épisode"}</small>
      </span>
    </button>
  );
}

export function UneDemande({ d, attente, erreur, retour, repondre }: { d: DemandeFigurant; attente: string; erreur: string; retour: () => void; repondre: (oui: boolean) => void }) {
  return (
    <EcranMini retour={retour} attente={attente} erreur={erreur}>
      <div style={{ position: "relative", height: 440, borderRadius: 22, overflow: "hidden", background: "#3a1f52", flex: "none" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.photo ? <img src={d.photo} alt={`La photo de ${d.commerce}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pm-pop" src={d.image} alt="Ton Mini-moi" style={{ position: "absolute", left: "50%", bottom: -6, height: 290, maxWidth: "none", transform: "translateX(-50%)" }} />
        <div className="pm-bulle" style={{ bottom: 298 }} data-bulle>
          {d.phrase}
        </div>
      </div>
      <h1 style={{ marginTop: 18 }}>{d.etat === "oui" ? "Tu joues dans l’épisode !" : `${d.commerce} te veut dans son épisode`}</h1>
      <p className="pm-sous">{d.etat === "oui" ? `Chez ${d.commerce.replace(/^chez /i, "")}, sur ses réseaux` : "Tu diras exactement ça, sur ses réseaux"}</p>
      <div className="pm-pousse" />
      {d.etat === "attente" ? (
        <>
          <div className="pm-cote">
            <button type="button" className="pm-btn b" style={{ minHeight: 64, fontSize: 20 }} onClick={() => repondre(false)} data-repondre="non">
              Non
            </button>
            <button type="button" className="pm-btn" style={{ minHeight: 64, fontSize: 20 }} onClick={() => repondre(true)} data-repondre="oui">
              Oui
            </button>
          </div>
          <p className="pm-sous" style={{ fontSize: 14 }}>
            Sans réponse, c’est non.
          </p>
        </>
      ) : (
        <>
          {d.episode ? (
            <a className="pm-btn" href={d.episode} data-voir-episode>
              Voir l’épisode
            </a>
          ) : null}
          <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={() => window.confirm("Ne plus jouer dans cet épisode ?") && repondre(false)} data-ne-plus-jouer>
            Ne plus jouer dedans
          </button>
        </>
      )}
    </EcranMini>
  );
}
