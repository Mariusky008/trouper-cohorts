"use client";

/** 👥 La liste des comptes : cocher, protéger, libérer un e-mail, effacer après confirmation (un par un, on voit où ça en est). */
import { useEffect, useRef, useState } from "react";
import type { Compte, SorteCompte, Verdict } from "@/lib/direct/comptes-serveur";

const bouton = { minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #bbb", background: "#fff", color: "#1d1d1f", fontWeight: 600, fontSize: 14, cursor: "pointer" } as const;
const rose = { ...bouton, width: "100%", minHeight: 50, border: 0, background: "#c2185b", color: "#fff", fontSize: 16 } as const;
const quand = (le: string) => (Number.isNaN(Date.parse(le)) ? "" : `créé le ${new Date(le).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`);

const PART: Record<SorteCompte, string[]> = {
  mini: ["ses Mini-moi et ses souvenirs", "ses conversations et ses films, chez ses amis aussi", "ses avis chez les pros"],
  pro: ["la troupe, les épisodes et les annonces", "les avis des clients et leurs vidéos", "la page et le lien privé"],
  ancien: ["son Mini-moi, son selfie et sa maison", "ses messages, chez ses proches aussi", "ses réactions et ses groupes"],
};

export function Liste({ sorte, comptes, agir }: { sorte: SorteCompte; comptes: Compte[]; agir: (quoi: "proteger" | "deproteger" | "liberer" | "effacer", sorte: string, id: string) => Promise<Verdict> }) {
  const [coches, setCoches] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [demande, setDemande] = useState<{ quoi: "effacer" | "liberer"; qui: Compte[] } | null>(null);
  const [sur, setSur] = useState(false);
  const [attente, setAttente] = useState("");
  const [dit, setDit] = useState<string[]>([]);
  const fenetre = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (demande) fenetre.current?.showModal();
    else fenetre.current?.close();
  }, [demande]);

  const choisis = comptes.filter((c) => coches.includes(c.id) && !c.protege);
  const cherche = q.trim().toLowerCase();
  const vus = comptes.filter((c) => `${c.nom} ${c.ville} ${c.email}`.toLowerCase().includes(cherche));
  const demander = (quoi: "effacer" | "liberer", qui: Compte[]) => {
    setSur(false);
    setDit([]);
    setDemande({ quoi, qui });
  };
  const lancer = async (quoi: "proteger" | "deproteger" | "liberer" | "effacer", qui: Compte[]) => {
    const mots: string[] = [];
    let faits = 0;
    for (const [i, c] of qui.entries()) {
      setAttente(quoi !== "effacer" ? "Un instant…" : qui.length > 1 ? `J’efface ${c.nom} (${i + 1} sur ${qui.length})…` : `J’efface ${c.nom}…`);
      const r = await agir(quoi, sorte, c.id).catch((): Verdict => ({ erreur: "Pas de réponse. Recharge la page pour voir où ça en est." }));
      if ("erreur" in r) mots.push(`${c.nom} : ${r.erreur}`);
      else {
        faits++;
        if (r.note) mots.push(`${c.nom} : ${r.note}`);
      }
    }
    if (faits && quoi === "effacer") mots.unshift(faits > 1 ? `${faits} comptes effacés.` : "Compte effacé.");
    if (faits && quoi === "liberer") mots.unshift("L’e-mail est libre.");
    setAttente("");
    setCoches([]);
    setDit(mots);
    setDemande(null);
    // (la réponse est en haut de la liste)
    if (mots.length) window.scrollTo({ top: 0 });
  };

  const credits = demande?.qui.reduce((n, c) => n + c.credits, 0) ?? 0;
  const emails = demande?.qui.filter((c) => c.email).length ?? 0;
  return (
    <>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Prénom, ville ou e-mail" aria-label="Chercher un compte" style={{ width: "100%", minHeight: 46, padding: "0 12px", marginBottom: 12, borderRadius: 10, border: "1px solid #bbb", fontSize: 16, background: "#fff", color: "#1d1d1f", boxSizing: "border-box" }} data-chercher />
      <div role="status">
        {dit.map((m) => (
          <p key={m} style={{ margin: "0 0 10px", padding: "10px 12px", borderRadius: 10, background: "#fff1d6", color: "#5b3b00" }} data-dit>
            {m}
          </p>
        ))}
      </div>
      <p style={{ margin: "0 0 8px", color: "#555" }} data-total={comptes.length}>
        {comptes.length > 1 ? `${comptes.length} comptes` : comptes.length ? "1 compte" : "Aucun compte."}
      </p>
      {vus.map((c) => {
        const coche = coches.includes(c.id) && !c.protege;
        return (
          <section key={c.id} style={{ display: "grid", gridTemplateColumns: "30px minmax(0,1fr)", gap: 8, padding: 12, marginBottom: 10, borderRadius: 14, border: `1px solid ${coche ? "#c2185b" : c.protege ? "#b9d3bd" : "#ddd"}`, background: coche ? "#fff5f8" : c.protege ? "#f4f8f4" : "#fff" }} data-compte={c.id} data-protege={c.protege}>
            <input type="checkbox" checked={coche} disabled={c.protege || Boolean(attente)} onChange={(e) => setCoches(e.target.checked ? [...coches, c.id] : coches.filter((x) => x !== c.id))} aria-label={`Choisir ${c.nom}`} style={{ width: 24, height: 24, margin: "2px 0 0", accentColor: "#c2185b" }} />
            <div style={{ minWidth: 0, lineHeight: 1.45, overflowWrap: "anywhere" }}>
              <b style={{ fontSize: 18 }}>{c.nom}</b>
              {c.ville ? ` · ${c.ville}` : ""}
              <small style={{ display: "block", color: "#555", fontSize: 14 }}>{[c.email || "Pas d’e-mail", quand(c.cree)].filter(Boolean).join(" · ")}</small>
              <small style={{ display: "block", color: "#555", fontSize: 14 }}>{c.dit}</small>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                <button type="button" style={bouton} disabled={Boolean(attente)} onClick={() => void lancer(c.protege ? "deproteger" : "proteger", [c])} data-proteger>
                  {c.protege ? "Protégé · enlever" : "Protéger"}
                </button>
                {c.email && sorte !== "ancien" ? (
                  <button type="button" style={bouton} disabled={Boolean(attente)} onClick={() => demander("liberer", [c])} data-liberer>
                    Libérer l’e-mail
                  </button>
                ) : null}
              </div>
            </div>
          </section>
        );
      })}
      {comptes.length > 0 && !vus.length && <p>Aucun compte ne correspond.</p>}
      {choisis.length > 0 && (
        <div style={{ position: "fixed", inset: "auto 0 0", padding: "12px 14px calc(12px + env(safe-area-inset-bottom))", background: "#fff", borderTop: "1px solid #ddd", zIndex: 40 }}>
          <button type="button" style={{ ...rose, display: "block", maxWidth: 652, margin: "0 auto" }} onClick={() => demander("effacer", choisis)} data-effacer>
            {choisis.length > 1 ? `Effacer ces ${choisis.length} comptes` : "Effacer ce compte"}
          </button>
        </div>
      )}
      <dialog
        ref={fenetre}
        onCancel={(e) => {
          e.preventDefault();
          if (!attente) setDemande(null);
        }}
        style={{ margin: "auto", border: 0, borderRadius: 18, padding: 20, width: "min(520px, calc(100% - 28px))", maxHeight: "88vh", background: "#fff", color: "#1d1d1f", lineHeight: 1.5 }}
      >
        {demande && (
          <>
            <h2 style={{ margin: "0 0 10px", fontSize: 21, lineHeight: 1.25, fontWeight: 700, overflowWrap: "anywhere" }}>{demande.quoi === "liberer" ? `Libérer ${demande.qui[0].email} ?` : `Effacer ${demande.qui.map((c) => c.nom).join(", ")} ?`}</h2>
            {demande.quoi === "liberer" ? (
              <p>
                {demande.qui[0].nom} garde tout. {sorte === "pro" ? "Son lien privé ne pourra plus lui être renvoyé par e-mail." : "Sans e-mail, ce compte ne s’ouvre plus que sur un téléphone où il est déjà."}
              </p>
            ) : (
              <>
                <p>Ça part pour toujours :</p>
                <ul style={{ margin: "6px 0 12px", paddingLeft: 20, listStyle: "disc" }}>
                  {PART[sorte].map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                  {credits > 0 && <li data-credits>{credits > 1 ? `${credits} crédits` : "1 crédit"}, sans remboursement</li>}
                </ul>
                {demande.qui.some((c) => c.abonne) && (
                  <p style={{ padding: "10px 12px", borderRadius: 10, background: "#fff1d6", color: "#5b3b00" }} data-abonne>
                    Un abonnement est en cours. Il est arrêté chez Stripe d’abord, sans remboursement. Si Stripe ne répond pas, rien n’est effacé.
                  </p>
                )}
                {emails > 0 && <p style={{ marginTop: 10 }}>{emails > 1 ? "Leurs e-mails redeviennent libres." : "L’e-mail redevient libre."}</p>}
                <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
                  <input type="checkbox" checked={sur} disabled={Boolean(attente)} onChange={(e) => setSur(e.target.checked)} style={{ width: 24, height: 24, accentColor: "#c2185b" }} data-sur />
                  Je comprends que c’est définitif
                </label>
              </>
            )}
            <button type="button" style={{ ...rose, marginTop: 10, opacity: attente || (demande.quoi === "effacer" && !sur) ? 0.5 : 1 }} disabled={Boolean(attente) || (demande.quoi === "effacer" && !sur)} onClick={() => void lancer(demande.quoi, demande.qui)} data-confirmer>
              {attente || (demande.quoi === "effacer" ? "Effacer pour de bon" : "Libérer l’e-mail")}
            </button>
            <button type="button" style={{ ...bouton, width: "100%", minHeight: 50, marginTop: 8, fontSize: 16 }} disabled={Boolean(attente)} onClick={() => setDemande(null)}>
              Annuler
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
