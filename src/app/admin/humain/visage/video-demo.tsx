"use client";

/**
 * 👋 LA DÉMO DE LA BIENVENUE (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo-serveur.ts`, `docs/audit-ux.md` section 15) :
 * ce que le nouveau venu verra — les figurines de l'essai prêtes (la sienne d'abord, « Pablito »), la vidéo et la seconde de
 * son moment drôle — et le réglage de la vidéo : un lien YouTube, où elle commence, le moment drôle (en secondes après ce
 * début). Vide : la première vidéo animaux du jour. « ▶ Voir la démo » la joue dans l'appli, telle quelle.
 */
import { useCallback, useEffect, useState } from "react";
import { DEMO_BIENVENUE, minuteDemo, type DemoBienvenue } from "@/lib/direct/bienvenue-demo";

const ROUTE = "/api/admin/direct/bienvenue-demo";
const bouton = { border: "1px solid #111", borderRadius: 8, padding: "5px 10px", background: "#111", color: "#fff", cursor: "pointer", fontSize: 13 } as const;
const leger = { ...bouton, background: "#fff", color: "#111" } as const;
const champ = { border: "1px solid #d4d4d8", borderRadius: 8, padding: "6px 8px", fontSize: 14 } as const;
type Reglage = { video?: string; titre?: string; debut?: number; gag?: number };

export function VideoDemoBienvenue() {
  const [demo, setDemo] = useState<DemoBienvenue | null>(null);
  const [reglage, setReglage] = useState<Reglage>({});
  const [lien, setLien] = useState("");
  const [debut, setDebut] = useState("0");
  const [gag, setGag] = useState(String(DEMO_BIENVENUE.gagParDefaut));
  const [note, setNote] = useState("");
  const [occupe, setOccupe] = useState(false);
  const charger = useCallback(async () => {
    const [r, d] = await Promise.all([
      fetch(ROUTE, { cache: "no-store" })
        .then((x) => x.json())
        .catch(() => ({})),
      fetch(`/api/direct/bienvenue-demo?frais=${Date.now()}`, { cache: "no-store" })
        .then((x) => x.json())
        .catch(() => ({})),
    ]);
    const g = ((r as { reglage?: Reglage }).reglage ?? {}) as Reglage;
    setReglage(g);
    if (g.video) {
      setLien(`https://youtu.be/${g.video}`);
      setDebut(String(g.debut ?? 0));
      setGag(String(g.gag ?? DEMO_BIENVENUE.gagParDefaut));
    }
    setDemo((d as { demo?: DemoBienvenue }).demo ?? null);
  }, []);
  useEffect(() => {
    void Promise.resolve().then(charger);
  }, [charger]);
  const enregistrer = async (vider = false) => {
    setOccupe(true);
    setNote("…");
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(vider ? { video: "" } : { video: lien, debut: Number(debut), gag: Number(gag) }) }).catch(() => null);
    const j = ((await r?.json().catch(() => ({}))) ?? {}) as { reglage?: Reglage; error?: string };
    setNote(j.error ? j.error : vider ? "✓ La démo prend la première vidéo animaux du jour." : "✓ Enregistré.");
    if (vider) {
      setLien("");
      setDebut("0");
      setGag(String(DEMO_BIENVENUE.gagParDefaut));
    }
    setOccupe(false);
    if (!j.error) await charger();
  };
  const v = demo?.video;
  const pret = !!v && (demo?.figurines.length ?? 0) >= DEMO_BIENVENUE.figurinesMin;
  return (
    <section style={{ marginTop: 28 }} data-video-demo-admin>
      <h2 style={{ fontSize: 19, margin: "0 0 4px" }}>👋 La démo de la bienvenue</h2>
      <p style={{ margin: "0 0 8px", color: "#52525b", fontSize: 14 }}>
        Ce qu’un nouveau venu voit à sa toute première arrivée, sans le son : le fil, la vidéo à huit, les figurines entre elles, la fiche, l’envoi sur WhatsApp. Les figurines prêtes ci-dessus y jouent (la tienne s’appelle « Pablito »).
      </p>
      {demo && (
        <p style={{ margin: "0 0 8px", fontSize: 14 }} data-demo-prete={pret ? "oui" : "non"}>
          <b>{pret ? "✓ La démo se joue" : "✗ La démo ne se joue pas : l’ancienne bienvenue la remplace"}</b> · {demo.figurines.length} figurine{demo.figurines.length > 1 ? "s" : ""} prête{demo.figurines.length > 1 ? "s" : ""} (au moins {DEMO_BIENVENUE.figurinesMin})
          {v ? (
            <>
              {" "}
              · la vidéo : <a href={`https://www.youtube.com/watch?v=${v.id}&t=${v.debut + v.gag}s`} target="_blank" rel="noreferrer">{v.titre || v.id}</a>, le moment drôle à {minuteDemo(v.debut + v.gag)}
              {reglage.video ? " (choisie ici)" : " (la première vidéo animaux du jour)"}
            </>
          ) : (
            " · pas de vidéo"
          )}
        </p>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-end" }}>
        <label style={{ display: "grid", gap: 3, fontSize: 12, flex: "1 1 260px" }}>
          Lien YouTube (une vidéo drôle sans le son)
          <input style={champ} value={lien} onChange={(e) => setLien(e.target.value)} placeholder="https://youtu.be/…" data-lien-demo />
        </label>
        <label style={{ display: "grid", gap: 3, fontSize: 12, width: 110 }}>
          Début (s)
          <input style={champ} inputMode="numeric" value={debut} onChange={(e) => setDebut(e.target.value.replace(/\D/g, ""))} data-debut-demo />
        </label>
        <label style={{ display: "grid", gap: 3, fontSize: 12, width: 150 }}>
          Moment drôle (s après)
          <input style={champ} inputMode="numeric" value={gag} onChange={(e) => setGag(e.target.value.replace(/\D/g, ""))} data-gag-demo />
        </label>
        <button type="button" style={bouton} disabled={occupe || !lien.trim()} onClick={() => void enregistrer()} data-enregistrer-demo>
          Enregistrer
        </button>
        {reglage.video && (
          <button type="button" style={leger} disabled={occupe} onClick={() => void enregistrer(true)} data-vider-demo>
            Revenir aux vidéos du jour
          </button>
        )}
        <a href="/collection?demo=bienvenue" style={{ ...leger, textDecoration: "none" }} data-voir-demo>
          ▶ Voir la démo
        </a>
      </div>
      {note && (
        <p style={{ margin: "6px 0 0", fontSize: 13 }} data-note-demo>
          {note}
        </p>
      )}
    </section>
  );
}
