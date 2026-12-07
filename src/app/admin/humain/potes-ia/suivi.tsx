"use client";

// 📊 LES POTES IA — LE SUIVI (lot P5, `docs/univers/potes-ia.md`, section 9) : la mesure, et les réponses signalées par les
// habitants (🚩), à relire. Réservé à l'administrateur.
import { useEffect, useState, type CSSProperties } from "react";
import { nomPoteIA, potePourCle, type MesurePotesIA, type MessagePoteIA } from "@/lib/direct/potes-ia";

type Signalee = { qui: string; message: MessagePoteIA; avant: MessagePoteIA[]; le: number };
type Suivi = { mesure: MesurePotesIA & { signalees: number; lus: number }; signalees: { l: Signalee[]; total: number } };

const carte: CSSProperties = { padding: 14, borderRadius: 14, background: "#f5f5f7", border: "1px solid #e5e5ea" };
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : "—");
const qui = (de: MessagePoteIA["de"]) => (de === "moi" ? "L’habitant" : (potePourCle(de) ? nomPoteIA(potePourCle(de)!) : de));
const quand = (le: number) => new Date(le).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function SuiviPotesIA() {
  const [s, setS] = useState<Suivi | null>(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let vivant = true;
    fetch("/api/admin/direct/potes-ia?suivi=1", { cache: "no-store" })
      .then(async (r) => {
        const j = (await r.json().catch(() => ({}))) as Partial<Suivi> & { error?: string };
        if (!vivant) return;
        if (!r.ok || !j.mesure || !j.signalees) setErreur(j.error ?? "Le suivi ne répond pas.");
        else setS({ mesure: j.mesure, signalees: j.signalees });
      })
      .catch(() => vivant && setErreur("Pas de réseau."));
    return () => {
      vivant = false;
    };
  }, []);

  if (erreur) return <p style={{ color: "#b00020" }}>{erreur}</p>;
  if (!s) return <p style={{ color: "#555" }}>📊 Le suivi se calcule…</p>;
  const m = s.mesure;
  const lignes: [string, string, string][] = [
    ["Gardent leurs potes IA", `${m.oui} oui · ${m.non} non · ${m.sansReponse} sans réponse`, `${pct(m.oui, m.oui + m.non)} de ceux qui ont répondu`],
    ["Messages à la bande IA", `${m.messagesParJour} par personne et par jour d’activité`, `${m.joursActifs} jours d’activité sur 7 jours`],
    ["Revenus le lendemain", `${m.j1.revenus} sur ${m.j1.sur}`, pct(m.j1.revenus, m.j1.sur)],
    ["Revenus à 7 jours ou plus", `${m.j7.revenus} sur ${m.j7.sur}`, pct(m.j7.revenus, m.j7.sur)],
    ["Duels d’entraînement", `${m.duels.total} duels, ${m.duels.joueurs} personnes`, `${m.duels.vraiDuelApres} ont fait un vrai duel ensuite (${pct(m.duels.vraiDuelApres, m.duels.joueurs)})`],
    ["Réponses signalées", String(m.signalees), "les 200 dernières sont gardées"],
  ];
  return (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ fontSize: 20, margin: "0 0 4px" }}>📊 Le suivi</h2>
      <p style={{ margin: "0 0 10px", color: "#555", fontSize: 14 }}>
        Calculé sur les fichiers de {m.lus} personnes ({m.vus} ont ouvert Mes groupes depuis l’arrivée des potes IA). Les messages « avec et sans potes IA » : seulement avec, pour
        l’instant.
      </p>
      <div style={{ display: "grid", gap: 8 }}>
        {lignes.map(([t, v, d]) => (
          <div key={t} style={carte}>
            <div style={{ fontSize: 13, color: "#555", fontWeight: 600 }}>{t}</div>
            <div style={{ fontSize: 18, fontWeight: 800, margin: "2px 0" }}>{v}</div>
            <div style={{ fontSize: 13, color: "#555" }}>{d}</div>
          </div>
        ))}
      </div>

      <h2 style={{ fontSize: 20, margin: "24px 0 4px" }}>🚩 Les réponses signalées ({s.signalees.total})</h2>
      {s.signalees.l.length === 0 ? <p style={{ color: "#555" }}>Aucune pour l’instant.</p> : null}
      <div style={{ display: "grid", gap: 10 }}>
        {s.signalees.l.map((x) => (
          <div key={`${x.message.id}-${x.le}`} style={carte}>
            <div style={{ fontSize: 12, color: "#555" }}>
              Signalée le {quand(x.le)} · habitant {x.qui}…
            </div>
            {x.avant.map((a) => (
              <div key={a.id} style={{ fontSize: 13, color: "#666", marginTop: 4 }}>
                <b>{qui(a.de)}</b> : {a.texte}
              </div>
            ))}
            <div style={{ marginTop: 6, padding: "8px 10px", borderRadius: 10, background: "#fff0f0", border: "1px solid #ffc9c9", fontSize: 14 }}>
              <b>{qui(x.message.de)}</b> : {x.message.texte}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
