"use client";
// ✨ Les demandes sur mesure payées, à relire (lot B4 de la boutique, `/api/admin/direct/sur-mesure`) : « Accepter » (la
// fabrique la tournera quand la personne ouvre sa boutique, ou en lançant sa figurine ci-dessous) ou « Refuser » (Stripe
// rembourse). À refuser : une marque, une personne connue, un uniforme officiel, quoi que ce soit de déplacé.
import { useEffect, useState } from "react";

type Demande = { h: string; id: string; prenom: string; voeu: string; le: string };
const bouton = { minHeight: 44, padding: "0 16px", borderRadius: 12, border: 0, fontWeight: 700, fontSize: 15, cursor: "pointer" } as const;

export function SurMesureARelire() {
  const [demandes, setDemandes] = useState<Demande[] | null>(null);
  const [expressions, setExpressions] = useState<{ texte: string; fois: number }[]>([]);
  const [message, setMessage] = useState("");
  const [occupe, setOccupe] = useState("");
  useEffect(() => {
    fetch("/api/admin/direct/sur-mesure", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { demandes?: Demande[]; expressions?: { texte: string; fois: number }[]; error?: string }) => {
        setDemandes(j.demandes ?? []);
        setExpressions(j.expressions ?? []);
        if (j.error) setMessage(j.error);
      })
      .catch(() => setMessage("Pas de réseau."));
  }, []);
  const decider = async (d: Demande, action: "accepter" | "refuser") => {
    setOccupe(d.id);
    setMessage("");
    const j = (await fetch("/api/admin/direct/sur-mesure", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, h: d.h, id: d.id }) })
      .then((r) => r.json())
      .catch(() => ({ error: "Pas de réseau." }))) as { demandes?: Demande[]; error?: string };
    setOccupe("");
    if (j.demandes) setDemandes(j.demandes);
    setMessage(j.error ?? (action === "accepter" ? `✓ Acceptée : la fabrique tournera la figurine de ${d.prenom}.` : `✓ Refusée et remboursée.`));
  };
  return (
    <section style={{ margin: "18px 0", padding: 14, borderRadius: 16, background: "#fff7e0", border: "2px solid #ffc93c" }}>
      <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>✨ Sur mesure à relire</h2>
      <p style={{ margin: "0 0 10px", color: "#555", fontSize: 14 }}>Payées 29 €. À refuser : une marque, une personne connue, un uniforme officiel, quoi que ce soit de déplacé (Stripe rembourse).</p>
      {demandes === null ? (
        <p>…</p>
      ) : demandes.length === 0 ? (
        <p style={{ margin: 0 }}>Aucune demande en attente.</p>
      ) : (
        demandes.map((d) => (
          <div key={d.id} style={{ padding: "10px 0", borderTop: "1px solid #f0d890" }} data-demande={d.id}>
            <b>{d.prenom}</b> · {new Date(d.le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
            <p style={{ margin: "4px 0 8px", fontSize: 17 }}>« {d.voeu} »</p>
            <button type="button" style={{ ...bouton, background: "#1d1d1f", color: "#fff", marginRight: 8 }} disabled={Boolean(occupe)} onClick={() => void decider(d, "accepter")}>
              ✓ Accepter
            </button>
            <button type="button" style={{ ...bouton, background: "#f2f2f2" }} disabled={Boolean(occupe)} onClick={() => void decider(d, "refuser")}>
              ✕ Refuser et rembourser
            </button>
          </div>
        ))
      )}
      {message && <p style={{ margin: "8px 0 0", fontWeight: 700 }}>{message}</p>}
      <h2 style={{ margin: "16px 0 6px", fontSize: 20 }}>💬 Expressions demandées</h2>
      {expressions.length === 0 ? (
        <p style={{ margin: 0 }}>Personne n’en a encore proposé.</p>
      ) : (
        <ol style={{ margin: 0, paddingLeft: 22 }} data-expressions>
          {expressions.slice(0, 50).map((x) => (
            <li key={x.texte} style={{ padding: "3px 0" }}>
              « {x.texte} »{x.fois > 1 ? ` · demandée ${x.fois} fois` : ""}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
