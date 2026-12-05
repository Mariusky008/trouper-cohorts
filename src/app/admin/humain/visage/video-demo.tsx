"use client";

/**
 * 👋 LA DÉMO DE LA BIENVENUE (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo-serveur.ts`, `docs/audit-ux.md` section 15) :
 * ce que le nouveau venu verra — les figurines de l'essai prêtes (la sienne d'abord, « Pablito »), la vidéo et la seconde de
 * son moment drôle — et le réglage de la vidéo : un lien YouTube, où elle commence, le moment drôle (en secondes après ce
 * début). Vide : la première vidéo animaux du jour. « ▶ Voir la démo » la joue dans l'appli, telle quelle.
 */
import { useCallback, useEffect, useState } from "react";
import { DEMO_BIENVENUE, HISTOIRE_DEMO, minuteDemo, type DemoBienvenue } from "@/lib/direct/bienvenue-demo";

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
  // 🌅 (🎬 4 décembre 2026, v6) la photo du matin de l'héroïne
  const [accordMatin, setAccordMatin] = useState(false);
  const deposerMatin = async (f: File | null) => {
    if (!f) return;
    setOccupe(true);
    setNote("…");
    const photo = await new Promise<string>((ok) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result ?? ""));
      r.onerror = () => ok("");
      r.readAsDataURL(f);
    });
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "matin", photo, accord: accordMatin }) }).catch(() => null);
    const j = ((await r?.json().catch(() => ({}))) ?? {}) as { error?: string };
    setNote(j.error ? j.error : "✓ La photo du matin est enregistrée.");
    setOccupe(false);
    if (!j.error) await charger();
  };
  const effacerMatin = async () => {
    setOccupe(true);
    await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "matin", photo: "" }) }).catch(() => null);
    setNote("✓ La photo du matin est effacée.");
    setOccupe(false);
    await charger();
  };
  const v = demo?.video;
  const pret = !!v && (demo?.figurines.length ?? 0) >= DEMO_BIENVENUE.figurinesMin;
  return (
    <section style={{ marginTop: 28 }} data-video-demo-admin>
      <h2 style={{ fontSize: 19, margin: "0 0 4px" }}>👋 La démo de la bienvenue</h2>
      <p style={{ margin: "0 0 8px", color: "#52525b", fontSize: 14 }}>
        Ce qu’un nouveau venu voit à sa toute première arrivée : ClikMe en 40 secondes, raconté par Pablito (le fil, le salon et le duel, l’épisode, le baromètre, la bande, le café). {HISTOIRE_DEMO.heroine} et {HISTOIRE_DEMO.pote} sont pris dans les figurines prêtes ci-dessus, par leur prénom. La vidéo est la dernière du fil, celle du salon et du duel : elle doit montrer une demande en mariage dans un stade (leurs répliques en parlent). La version longue, mise de côté, parle d’un chat qui joue du piano.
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
        <a href="/collection?demo=longue" style={{ ...leger, textDecoration: "none" }} data-voir-demo-longue>
          ▶ La version longue
        </a>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginTop: 12 }} data-matin-admin>
        {demo?.matin ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={demo.matin} alt="" style={{ width: 64, height: 80, objectFit: "cover", borderRadius: 8 }} data-matin-apercu />
        ) : null}
        <span style={{ fontSize: 13 }}>
          🌅 La photo du matin de {HISTOIRE_DEMO.heroine} (pas coiffée), {demo?.histoire ? "✓ " + HISTOIRE_DEMO.heroine + " et " + HISTOIRE_DEMO.pote + " sont prêts" : "✗ " + HISTOIRE_DEMO.heroine + " ou " + HISTOIRE_DEMO.pote + " manque : la démo se joue sans la voix de Pablito"}
        </span>
        <label style={{ fontSize: 13, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={accordMatin} onChange={(e) => setAccordMatin(e.target.checked)} data-matin-accord />
          Elle est d’accord
        </label>
        <input type="file" accept="image/*" disabled={occupe || !accordMatin} onChange={(e) => void deposerMatin(e.target.files?.[0] ?? null)} data-matin-fichier />
        {demo?.matin && (
          <button type="button" style={leger} disabled={occupe} onClick={() => void effacerMatin()} data-matin-effacer>
            Effacer la photo
          </button>
        )}
      </div>
      {note && (
        <p style={{ margin: "6px 0 0", fontSize: 13 }} data-note-demo>
          {note}
        </p>
      )}
    </section>
  );
}
