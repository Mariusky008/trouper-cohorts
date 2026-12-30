"use client";

/** 🥇 L'un des 50 premiers donne une place à un ami (`docs/accueil.md`) : son lien porte le code, et ils sont amis dès qu'il s'en sert. */
import { costume, type CarnetPublic } from "@/lib/direct/mini-clikme";
import { EcranMini } from "../ecrans";
import { partagerLien } from "../partage";

const TEXTE = "J’ai mon Mini-moi, mon Ange et mon Démon. Les tiens t’attendent : je t’ai gardé une place, c’est offert.";

export function PlaceAmi({ c, fini }: { c: CarnetPublic; fini: () => void }) {
  const moi = c.roles.find((r) => r.cle === "normal") ?? c.roles[0];
  const lien = `${window.location.origin}/m?code=${c.placeAmi}`;
  return (
    <EcranMini retour={fini}>
      <h1 data-place-ami={c.placeAmi}>Tu as une place pour un ami</h1>
      <p className="pm-sous">À deux, vos Mini-moi se parlent. Son trio est offert, comme le tien.</p>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 26, height: 210, margin: "26px 0 22px", borderBottom: "16px solid #e0187c", flex: "none" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={moi?.image ?? costume("normal")} alt="Ton Mini-moi" style={{ height: 178 }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={costume("normal")} alt="La place de ton ami" style={{ height: 178, opacity: 0.45 }} />
      </div>
      <p className="pm-sous" style={{ textAlign: "left", background: "#2c1b3a", borderRadius: 18, padding: "12px 16px", textWrap: "wrap" }}>
        {TEXTE}
      </p>
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" onClick={() => void partagerLien(TEXTE, lien)} data-envoyer-place-ami>
        Envoyer sa place à un ami
      </button>
      <button type="button" className="pm-lien" onClick={fini} data-place-ami-plus-tard>
        Plus tard, dans Messages
      </button>
    </EcranMini>
  );
}
