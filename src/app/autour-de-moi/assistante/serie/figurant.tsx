"use client";

/**
 * 🎬 CLIKME PRO : TROUVER UN FIGURANT (le petit ClikMe, lot MC6 ; maquette
 * https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 47 à 49). Ses clients, ou toute sa ville : seulement ceux qui
 * veulent bien. Il écrit ce que la personne dira, l'envoie, et rien ne sort sans son oui.
 */
import { useCallback, useEffect, useState } from "react";
import { MOT_FIGURANT_MAX, type FigurantTrouve } from "@/lib/direct/mini-clikme";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<Record<string, unknown> | null>;
const simple = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function FeuilleFigurant({ photo, appel, onFermer }: { photo: string; appel: Appel; onFermer: () => void }) {
  const [ou, setOu] = useState<"clients" | "ville">("clients");
  const [ville, setVille] = useState("");
  const [liste, setListe] = useState<FigurantTrouve[] | null>(null);
  const [cherche, setCherche] = useState("");
  const [choisi, setChoisi] = useState<FigurantTrouve | null>(null);
  const [phrase, setPhrase] = useState("");
  const [parti, setParti] = useState(false);
  const chercher = useCallback(
    (nouveau: "clients" | "ville") => {
      setOu(nouveau);
      setListe(null);
      void appel("figurants", { ou: nouveau }).then((j) => {
        setListe((j?.figurants as FigurantTrouve[] | undefined) ?? []);
        setVille(String(j?.ville ?? ""));
      });
    },
    [appel],
  );
  useEffect(() => {
    let la = true;
    void appel("figurants", { ou: "clients" }).then((j) => {
      if (!la) return;
      setListe((j?.figurants as FigurantTrouve[] | undefined) ?? []);
      setVille(String(j?.ville ?? ""));
    });
    return () => {
      la = false;
    };
  }, [appel]);
  const vus = (liste ?? []).filter((f) => simple(f.prenom).includes(simple(cherche.trim())));
  const titre = { fontSize: 24, textAlign: "center" } as const;
  return (
    <div className="feuille" onClick={onFermer}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: "94dvh", overflowY: "auto" }} data-feuille-figurant>
        {choisi ? (
          <>
            <div style={{ position: "relative", height: 340, borderRadius: 20, overflow: "hidden", background: "var(--carte)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo ? <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={choisi.image} alt={`Le Mini-moi de ${choisi.prenom}`} style={{ position: "absolute", left: "50%", bottom: -6, height: 210, maxWidth: "none", transform: "translateX(-50%)" }} />
              <div style={{ position: "absolute", left: "50%", bottom: 218, transform: "translateX(-50%)", width: "max-content", maxWidth: "80%", background: "#fff", color: "#111", border: "2px solid #111", borderRadius: 14, padding: "7px 12px", fontWeight: 800, fontSize: 17, lineHeight: 1.2, textAlign: "center", overflowWrap: "anywhere" }} data-bulle>
                {phrase.trim() || "…"}
                <i style={{ position: "absolute", left: "50%", bottom: -11, width: 16, height: 11, marginLeft: -8, background: "#111", clipPath: "polygon(0 0,100% 0,50% 100%)" }} />
              </div>
            </div>
            {parti ? (
              <>
                <div className="titre-grand" style={{ ...titre, marginTop: 16 }}>
                  Demande envoyée à {choisi.prenom}
                </div>
                <p className="sous" style={{ textAlign: "center" }}>
                  Sa réponse arrivera ici, dans ton épisode.
                </p>
                <button type="button" className="btn" onClick={onFermer}>
                  Fermer
                </button>
              </>
            ) : (
              <>
                <label className="lab" htmlFor="figurant-phrase">
                  Ce que {choisi.prenom} dira dans ton épisode
                </label>
                <textarea id="figurant-phrase" className="champ" rows={2} maxLength={MOT_FIGURANT_MAX} value={phrase} onChange={(e) => setPhrase(e.target.value)} style={{ resize: "none" }} data-figurant-phrase />
                <p className="sous" style={{ textAlign: "center" }}>
                  Rien ne sort sans son oui.
                </p>
                <button type="button" className="btn" disabled={!phrase.trim()} onClick={() => void appel("figurant-demander", { figurant: choisi.id, phrase }, "On envoie ta demande…").then((j) => j && setParti(true))} data-envoyer-demande>
                  Envoyer la demande
                </button>
                <button type="button" className="btn gris petit" onClick={() => setChoisi(null)}>
                  Choisir quelqu’un d’autre
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <div className="titre-grand" style={titre}>
              Trouver un figurant
            </div>
            <div className="puces" style={{ flexWrap: "nowrap" }}>
              <button type="button" className={`puce${ou === "clients" ? " on" : ""}`} style={{ flex: 1 }} aria-pressed={ou === "clients"} onClick={() => chercher("clients")} data-ou="clients">
                Mes clients
              </button>
              <button type="button" className={`puce${ou === "ville" ? " on" : ""}`} style={{ flex: 1 }} aria-pressed={ou === "ville"} onClick={() => chercher("ville")} data-ou="ville">
                Tout {ville || "ma ville"}
              </button>
            </div>
            <input className="champ" aria-label="Chercher un prénom" placeholder="Chercher un prénom" value={cherche} maxLength={30} onChange={(e) => setCherche(e.target.value)} data-chercher />
            {liste === null && <i className="charge" />}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 12 }}>
              {vus.map((f) => (
                <button key={f.id} type="button" onClick={() => setChoisi(f)} style={{ height: 212, borderRadius: 20, border: "2px solid #3a2e66", background: "var(--carte)", color: "var(--txt)", cursor: "pointer", padding: "10px 4px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", font: "inherit" }} data-figurant-trouve={f.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.image} alt="" style={{ height: 146, maxWidth: "100%", objectFit: "contain" }} />
                  <b style={{ fontSize: 18 }}>{f.prenom}</b>
                  {ou === "ville" && f.client ? <small style={{ color: "var(--doux)" }}>Ton client</small> : null}
                </button>
              ))}
            </div>
            {liste && !vus.length ? (
              <p className="sous" style={{ textAlign: "center", margin: "28px 0" }}>
                {cherche.trim() ? "Personne à ce prénom." : "Personne pour l’instant."}
              </p>
            ) : null}
            <p className="sous" style={{ textAlign: "center", fontSize: 14 }}>
              Seulement ceux qui veulent bien qu’on leur demande
            </p>
          </>
        )}
      </div>
    </div>
  );
}
