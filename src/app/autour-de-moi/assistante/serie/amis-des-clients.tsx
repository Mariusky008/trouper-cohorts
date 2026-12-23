"use client";

/**
 * 💺 CLIKME PRO — SES CLIENTS LUI AMÈNENT LEURS AMIS (`docs/univers/mini-clikme.md` § 3.2, maquette
 * https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écran 13) : de vrais comptes, qui est venu grâce à qui, et le QR du
 * comptoir, à imprimer : c'est lui qui réveille le Mini-moi des amis.
 */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { deQui } from "@/lib/direct/mini-clikme";
import type { PlacesDuPro } from "@/lib/direct/mini-places-serveur";

export function TesClientsAmenent({ avis, places, commerce }: { avis: number; places: PlacesDuPro; commerce: string }) {
  const [qr, setQr] = useState("");
  useEffect(() => {
    void QRCode.toString(`${window.location.origin}/m/comptoir/${places.comptoir}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" })
      .then((svg) => setQr(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`))
      .catch(() => setQr(""));
  }, [places.comptoir]);
  const imprimer = () => {
    const f = window.open("", "_blank");
    if (!f) return;
    f.document.title = "Le QR de ton comptoir";
    const page = f.document.createElement("div");
    page.setAttribute("style", "font-family:system-ui,sans-serif;text-align:center;padding:40px");
    const titre = f.document.createElement("h1");
    titre.textContent = "Ton Mini-moi est ici";
    const img = f.document.createElement("img");
    img.width = 420;
    img.onload = () => f.print();
    const nom = f.document.createElement("h2");
    nom.textContent = commerce;
    page.append(titre, img, nom);
    f.document.body.append(page);
    img.src = qr;
  };
  const marches: [number, string][] = [
    [avis, "avis"],
    [places.invites, places.invites > 1 ? "amis invités" : "ami invité"],
    [places.reserves, places.reserves > 1 ? "places réservées" : "place réservée"],
    [places.venus, places.venus > 1 ? "sont venus au comptoir" : "est venu au comptoir"],
  ];
  const haut = Math.max(1, ...marches.map(([n]) => n));
  return (
    <div data-amis-des-clients>
      <div className="lab">Tes clients t’amènent leurs amis</div>
      <div className="ligne" style={{ display: "block" }}>
        {marches.map(([n, mot], k) => (
          <div key={mot} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: k ? 6 : 0 }} data-marche={n}>
            <span style={{ width: `${18 + (32 * n) / haut}%`, minWidth: 44, borderRadius: 10, padding: "6px 0", textAlign: "center", fontWeight: 800, background: k === 3 ? "#ffd23f" : "#7a4a9c", color: k === 3 ? "#1c1026" : "#fff" }}>{n}</span>
            <span>{mot}</span>
          </div>
        ))}
        {places.amis.map((a, k) => (
          <div key={k} style={{ marginTop: 10 }} data-ami-du-client>
            <b>{a.venu ? `${a.prenom}, grâce à ${a.de}` : `${a.prenom} a réservé la place ${deQui(a.de)}`}</b>
            {a.tel ? (
              <a href={`https://wa.me/${a.tel}`} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
                Lui écrire
              </a>
            ) : null}
          </div>
        ))}
        {qr ? (
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Le QR de ton comptoir" style={{ width: 96, height: 96, background: "#fff", borderRadius: 10, padding: 4 }} data-qr-comptoir={places.comptoir} />
            <span>
              <small>Le QR de ton comptoir : tes clients y laissent leur avis, et le Mini-moi de leurs amis s’y réveille. Pose-le chez toi, ne le publie pas.</small>
              <button type="button" className="puce" style={{ marginTop: 6 }} onClick={imprimer}>
                Imprimer
              </button>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
