"use client";
/**
 * 😇😈 L'essai « l'ange et le démon sur ta photo » (`page.tsx`) : choisir une photo, poser sa question, les voir répondre
 * (`ScenePhoto`, dans `/ange-ou-demon/scene-photo.tsx`), en faire un clip, et la publier pour que ses amis votent (lot V1).
 * Le clip, c'est le canevas enregistré pendant qu'ils reparlent.
 */
import { useCallback, useRef, useState } from "react";
import { ScenePhoto, deroule, type Qui, type Repliques } from "@/app/ange-ou-demon/scene-photo";
import { PHRASES_VOTE } from "@/lib/direct/ange-demon-question";

/** (la photo envoyée : ce côté au plus, en JPEG) */
const COTE_ENVOI = 900;

export function EssaiPhoto() {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const [image, setImage] = useState<HTMLCanvasElement | null>(null);
  const [qui, setQui] = useState<Qui>("kilian");
  const [envoi, setEnvoi] = useState("");
  const [question, setQuestion] = useState("");
  const [posee, setPosee] = useState("");
  const [attente, setAttente] = useState(false);
  const [erreur, setErreur] = useState("");
  const [repliques, setRepliques] = useState<Repliques | null>(null);
  const [debut, setDebut] = useState<number | null>(null);
  const [fini, setFini] = useState(false);
  const [film, setFilm] = useState<{ url: string; type: string } | null>(null);
  const [filme, setFilme] = useState(false);
  const [lien, setLien] = useState("");
  const [publie, setPublie] = useState(false);
  const quandFini = useCallback(() => setFini(true), []);

  const choisirPhoto = async (f: File | undefined) => {
    if (!f) return;
    setErreur("");
    try {
      const bitmap = await createImageBitmap(f);
      const k = Math.min(1, COTE_ENVOI / Math.max(bitmap.width, bitmap.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bitmap.width * k);
      c.height = Math.round(bitmap.height * k);
      c.getContext("2d")?.drawImage(bitmap, 0, 0, c.width, c.height);
      setImage(c);
      setEnvoi(c.toDataURL("image/jpeg", 0.82));
      setRepliques(null);
      setDebut(null);
      setPosee("");
      setFini(false);
      setFilm(null);
      setLien("");
    } catch {
      setErreur("Cette photo ne s'ouvre pas. Essaie une autre.");
    }
  };

  const jouer = (r: Repliques, decalage = 0) => {
    setRepliques(r);
    setDebut(performance.now() + decalage * 1000);
    setFini(false);
  };

  const demander = async () => {
    if (!envoi || attente) return;
    setErreur("");
    setAttente(true);
    setRepliques(null);
    setDebut(null);
    setFilm(null);
    setLien("");
    setPosee(question.trim());
    try {
      const r = await fetch("/api/direct/ange-demon-photo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ photo: envoi, question: question.trim() }),
      });
      const j = (await r.json().catch(() => ({}))) as { ange?: string; demon?: string; error?: string; detail?: string };
      if (!r.ok || !j.ange || !j.demon) {
        setErreur(`${j.error || "Ils n'ont rien trouvé à dire. Réessaie."}${j.detail ? ` (${j.detail})` : r.ok ? "" : ` (${r.status})`}`);
        return;
      }
      jouer({ ange: j.ange, demon: j.demon });
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setAttente(false);
    }
  };

  const faireLeClip = () => {
    const c = toile.current;
    if (!c || !repliques || filme) return;
    const flux = c.captureStream(30);
    const type = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find((x) => MediaRecorder.isTypeSupported?.(x)) ?? "";
    const rec = type ? new MediaRecorder(flux, { mimeType: type }) : new MediaRecorder(flux);
    const morceaux: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
    rec.onstop = () => {
      const tp = rec.mimeType || type || "video/mp4";
      setFilm({ url: URL.createObjectURL(new Blob(morceaux, { type: tp })), type: tp });
      setFilme(false);
    };
    setFilme(true);
    setFilm(null);
    // (une seconde calme, puis ils reparlent, puis ils restent une seconde et demie, bulles affichées)
    jouer(repliques, 1);
    rec.start();
    setTimeout(() => rec.stop(), (1 + deroule(repliques).fin) * 1000);
  };

  // 📤 (lot V1) publier sa question : le lien de vote, à envoyer sur WhatsApp
  const demanderAuxAmis = async () => {
    if (publie) return;
    setPublie(true);
    setErreur("");
    try {
      let id = lien;
      if (!id) {
        const r = await fetch("/api/direct/ange-demon-question", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "publier", qui }) });
        const j = (await r.json().catch(() => ({}))) as { id?: string; error?: string };
        if (!j.id) return setErreur(j.error || "Le lien n'est pas prêt. Réessaie.");
        id = j.id;
        setLien(id);
      }
      const url = `${location.origin}/ange-ou-demon/${id}`;
      if (navigator.share) await navigator.share({ text: PHRASES_VOTE.partage, url }).catch(() => undefined);
      else await navigator.clipboard?.writeText(`${PHRASES_VOTE.partage} ${url}`).catch(() => undefined);
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setPublie(false);
    }
  };

  const bouton = (on: boolean): React.CSSProperties => ({ flex: 1, padding: "12px 8px", borderRadius: 99, border: 0, font: "700 15px system-ui", background: on ? "#ff2e8f" : "#2a1823", color: "#fff", minHeight: 46, textAlign: "center", cursor: "pointer" });
  const ligne: React.CSSProperties = { display: "flex", gap: 8, marginTop: 10 };

  return (
    <main style={{ minHeight: "100dvh", background: "#140a11", color: "#fff", font: "15px/1.4 system-ui", padding: "10px 10px 30px", maxWidth: 460, margin: "0 auto" }}>
      <h1 style={{ font: "800 22px system-ui", margin: "4px 0 10px", textAlign: "center" }}>😇 L&apos;ange et le démon sur ta photo 😈</h1>
      {envoi ? (
        <ScenePhoto toile={toile} image={image} qui={qui} question={posee} repliques={repliques} debut={debut} attente={attente} onFini={quandFini} />
      ) : (
        <p style={{ color: "#d8c2cd", textAlign: "center", margin: "30px 10px" }}>
          Ta tenue, ton assiette, la capture d&apos;un message… Choisis une photo : ils s&apos;assoient sur son bord et te donnent leur avis.
        </p>
      )}
      {erreur ? <p style={{ color: "#ffb0c8", textAlign: "center", margin: "10px 0 0" }}>{erreur}</p> : null}
      <div style={ligne}>
        <label style={bouton(!envoi)}>
          📷 {envoi ? "Autre photo" : "Prendre une photo"}
          <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => choisirPhoto(e.target.files?.[0])} />
        </label>
        <label style={bouton(false)}>
          🖼️ Mes photos
          <input type="file" accept="image/*" hidden onChange={(e) => choisirPhoto(e.target.files?.[0])} />
        </label>
      </div>
      {envoi ? (
        <>
          <div style={ligne}>
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && demander()}
              maxLength={160}
              placeholder="Ta question…"
              aria-label="Ta question"
              style={{ flex: 1, borderRadius: 99, border: "1.5px solid #3a2832", background: "#1f141b", color: "#fff", padding: "12px 16px", fontSize: 16 }}
            />
            <button type="button" style={{ ...bouton(true), flex: "none", padding: "12px 18px" }} onClick={demander} disabled={attente}>
              {attente ? "…" : "Demander"}
            </button>
          </div>
          <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "#a993a0", textAlign: "center" }}>🎙️ Tu peux la dicter avec le micro du clavier.</p>
          {repliques ? (
            <div style={ligne}>
              <button type="button" style={bouton(false)} onClick={demander} disabled={attente}>🔁 Autre réponse</button>
              <button type="button" style={bouton(true)} onClick={demanderAuxAmis} disabled={publie}>📤 Demander à mes amis</button>
            </div>
          ) : null}
          {lien ? (
            <p style={{ margin: "8px 0 0", fontSize: 13, color: "#d8c2cd", textAlign: "center", wordBreak: "break-all" }}>
              Le lien de vote : <a href={`/ange-ou-demon/${lien}`} style={{ color: "#ff8cc4" }}>/ange-ou-demon/{lien}</a>
            </p>
          ) : null}
          {repliques ? (
            <div style={ligne}>
              <button type="button" style={bouton(fini && !filme)} onClick={faireLeClip} disabled={!fini || filme}>{filme ? "🎬 Ça tourne…" : "🎬 Faire mon clip"}</button>
            </div>
          ) : null}
          {film ? (
            <div style={{ marginTop: 14 }}>
              <video src={film.url} controls playsInline style={{ width: "100%", borderRadius: 14 }} />
              <div style={ligne}>
                <button type="button" style={bouton(true)} onClick={() => partager(film)}>📤 Partager ou enregistrer</button>
              </div>
            </div>
          ) : null}
          <div style={ligne}>
            <button type="button" style={bouton(qui === "kilian")} onClick={() => setQui("kilian")}>Kilian</button>
            <button type="button" style={bouton(qui === "elodie")} onClick={() => setQui("elodie")}>Élodie</button>
          </div>
        </>
      ) : null}
    </main>
  );
}

async function partager(film: { url: string; type: string }) {
  const blob = await fetch(film.url).then((r) => r.blob());
  const nom = `ange-demon.${film.type.includes("webm") ? "webm" : "mp4"}`;
  const fichier = new File([blob], nom, { type: film.type });
  if (navigator.canShare?.({ files: [fichier] })) {
    await navigator.share({ files: [fichier] }).catch(() => undefined);
    return;
  }
  const a = document.createElement("a");
  a.href = film.url;
  a.download = nom;
  a.click();
}

