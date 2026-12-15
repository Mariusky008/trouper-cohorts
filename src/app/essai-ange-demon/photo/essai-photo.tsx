"use client";
/**
 * 😇😈 L'essai « l'ange et le démon sur ta photo » (`page.tsx`). Tout est dessiné dans un seul canevas : la photo, puis
 * l'ange et le démon détourés (`detourer`), assis sur son bord bas, les jambes dans le vide, puis leurs bulles BD dont les
 * lettres sortent de la bouche grande ouverte. Le clip, c'est ce canevas enregistré pendant qu'ils reparlent.
 */
import { Bangers } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { detourer } from "@/lib/direct/detourage-vert";

const bangers = Bangers({ weight: "400", subsets: ["latin"], display: "swap" });

const W = 720;
const H = 1280;
/** (le bord bas de la photo : ils sont assis dessus, les jambes dans le vide en dessous) */
const BORD = 1150;
/** (la hauteur d'un rush dessiné : l'image entière, pas seulement le personnage) */
const HAUT_RUSH = 620;
/** (la photo envoyée : ce côté au plus, en JPEG) */
const COTE_ENVOI = 900;
const RUSHES = "/collection/ange-demon/essai";
/** Où sont l'assise (le haut du cube vert, invisible une fois détouré) et le haut du personnage (auréole ou cornes) dans
 * les rushes assis « calme » et « bouche » du 15 décembre, en part de la hauteur de l'image : mesurés sur les rushes. */
const MESURES: Record<string, { assise: number; haut: number }> = {
  "kilian-ange": { assise: 0.735, haut: 0.375 },
  "kilian-demon": { assise: 0.71, haut: 0.353 },
  "elodie-ange": { assise: 0.725, haut: 0.372 },
  "elodie-demon": { assise: 0.71, haut: 0.362 },
};

type Qui = "kilian" | "elodie";
type Cote = "ange" | "demon";
const COTES: Cote[] = ["ange", "demon"];
type Repliques = Record<Cote, string>;
type Lettre = { c: string; fx: number; fy: number; sx: number; sy: number };
type Bulle = { lettres: Lettre[]; x: number; y: number; w: number; h: number; pointe: number };

const COULEURS: Record<Cote, { fond: string; bord: string }> = {
  ange: { fond: "#fff9e4", bord: "#c49628" },
  demon: { fond: "#ffe2e2", bord: "#96141e" },
};
const TAILLE_LETTRE = 38;
const police = () => `400 ${TAILLE_LETTRE}px ${bangers.style.fontFamily}, Impact, "Arial Black", system-ui`;
/** (une lettre part tous les 40 ms, vole 1,2 s, puis le fond de la bulle apparaît) */
const dureeBulle = (n: number) => 0.12 + n * 0.04 + 1.2 + 0.3;
const PAUSE = 0.7;

/** Le déroulé : l'ange parle, puis le démon, puis tous deux se calment, bulles affichées. En secondes depuis le début. */
function deroule(r: Repliques) {
  const ange = { debut: 0, fin: dureeBulle(r.ange.length) + 0.6 };
  const demon = { debut: ange.fin + PAUSE, fin: ange.fin + PAUSE + dureeBulle(r.demon.length) + 0.6 };
  return { ange, demon, fin: demon.fin + 1.6 };
}

function place(qui: Qui, cote: Cote) {
  const m = MESURES[`${qui}-${cote}`];
  const h = HAUT_RUSH;
  const x = cote === "ange" ? 175 : W - 175;
  const y = BORD - m.assise * h;
  const tete = y + m.haut * h;
  return { x, y, h, w: (h * 9) / 16, bouche: { x, y: tete + h * 0.1 } };
}

export function EssaiPhoto() {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const image = useRef<HTMLCanvasElement | null>(null);
  const rushes = useRef<Partial<Record<string, HTMLVideoElement>>>({});
  const [qui, setQui] = useState<Qui>("kilian");
  const [envoi, setEnvoi] = useState("");
  const [question, setQuestion] = useState("");
  const [attente, setAttente] = useState(false);
  const [erreur, setErreur] = useState("");
  const [repliques, setRepliques] = useState<Repliques | null>(null);
  const [fini, setFini] = useState(false);
  const [film, setFilm] = useState<{ url: string; type: string } | null>(null);
  const [filme, setFilme] = useState(false);
  // (ce que lit la boucle de dessin, sans la relancer)
  const vu = useRef({ qui, question: "", repliques: null as Repliques | null, debut: 0, attente: false, bulles: {} as Partial<Record<Cote, Bulle>> });

  useEffect(() => {
    vu.current.qui = qui;
    vu.current.attente = attente;
  }, [qui, attente]);

  // les quatre rushes du personnage choisi, assis : calme (seules les ailes bougent) et bouche grande ouverte (il parle)
  useEffect(() => {
    const crees: HTMLVideoElement[] = [];
    for (const cote of COTES)
      for (const geste of ["calme", "bouche"]) {
        const v = document.createElement("video");
        v.src = `${RUSHES}/${qui}-${cote}-assis-${geste}.mp4`;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.setAttribute("playsinline", "");
        v.play().catch(() => undefined);
        rushes.current[`${cote}-${geste}`] = v;
        crees.push(v);
      }
    return () => crees.forEach((v) => v.pause());
  }, [qui]);

  // la boucle de dessin
  useEffect(() => {
    const c = toile.current;
    if (!c || !envoi) return;
    const ctx = c.getContext("2d");
    const petit = document.createElement("canvas");
    petit.width = 180;
    petit.height = 320;
    const pctx = petit.getContext("2d", { willReadFrequently: true });
    if (!ctx || !pctx) return;
    const fondu = pctx.createLinearGradient(0, 0, 180, 0);
    fondu.addColorStop(0, "rgba(0,0,0,0)");
    fondu.addColorStop(0.16, "rgba(0,0,0,1)");
    fondu.addColorStop(0.84, "rgba(0,0,0,1)");
    fondu.addColorStop(1, "rgba(0,0,0,0)");
    let anim = 0;
    void document.fonts?.load(police());
    const dessiner = () => {
      anim = requestAnimationFrame(dessiner);
      const etat = vu.current;
      ctx.fillStyle = "#140a11";
      ctx.fillRect(0, 0, W, H);
      // 1. la photo, recadrée pour remplir le haut
      const img = image.current;
      if (img) {
        const k = Math.max(W / img.width, BORD / img.height);
        const iw = img.width * k;
        const ih = img.height * k;
        ctx.save();
        arrondi(ctx, 0, 0, W, BORD, 34);
        ctx.clip();
        ctx.drawImage(img, (W - iw) / 2, (BORD - ih) / 2, iw, ih);
        ctx.restore();
      }
      // 2. la question, en haut
      if (etat.question) {
        ctx.font = "600 30px system-ui, sans-serif";
        const lignes = couper(ctx, `« ${etat.question} »`, W - 90).slice(0, 3);
        const hb = lignes.length * 38 + 28;
        ctx.fillStyle = "rgba(0,0,0,0.58)";
        arrondi(ctx, 20, 20, W - 40, hb, 22);
        ctx.fill();
        ctx.fillStyle = "#fff";
        lignes.forEach((l, i) => ctx.fillText(l, 44, 20 + 44 + i * 38));
      }
      const t = etat.repliques ? (performance.now() - etat.debut) / 1000 : -1;
      const temps = etat.repliques ? deroule(etat.repliques) : null;
      // 3. l'ange et le démon, assis sur le bord
      for (const cote of COTES) {
        const p = place(etat.qui, cote);
        const parle = temps ? t >= temps[cote].debut && t < temps[cote].fin : false;
        const rush = rushes.current[`${cote}-${parle ? "bouche" : "calme"}`];
        // (son ombre sur le bord)
        ctx.save();
        ctx.translate(p.x, BORD + 2);
        ctx.scale(1, 0.18);
        const dg = ctx.createRadialGradient(0, 0, 0, 0, 0, p.w * 0.34);
        dg.addColorStop(0, "rgba(0,0,0,0.55)");
        dg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (rush && rush.readyState >= 2) {
          pctx.clearRect(0, 0, 180, 320);
          pctx.drawImage(rush, 0, 0, 180, 320);
          const d = pctx.getImageData(0, 0, 180, 320);
          detourer(d.data);
          pctx.putImageData(d, 0, 0);
          // (les ailes dépassent du cadre des rushes : elles s'effacent en douceur au lieu d'être coupées net)
          pctx.save();
          pctx.globalCompositeOperation = "destination-in";
          pctx.fillStyle = fondu;
          pctx.fillRect(0, 0, 180, 320);
          pctx.restore();
          ctx.drawImage(petit, p.x - p.w / 2, p.y, p.w, p.h);
        }
        // (ils réfléchissent)
        if (etat.attente) {
          ctx.font = police();
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = "#16090f";
          ctx.lineWidth = 6;
          const points = ".".repeat(1 + (Math.floor(performance.now() / 400) % 3));
          ctx.strokeText(points, p.x - 14, p.bouche.y - 70);
          ctx.fillText(points, p.x - 14, p.bouche.y - 70);
        }
      }
      // 4. les bulles BD
      if (etat.repliques && temps) {
        for (const cote of COTES) {
          const s = t - temps[cote].debut;
          if (s < 0) continue;
          const p = place(etat.qui, cote);
          let b = etat.bulles[cote];
          if (!b) {
            b = composerBulle(ctx, etat.repliques[cote], cote, p.bouche);
            etat.bulles[cote] = b;
          }
          dessinerBulle(ctx, b, cote, p.bouche, s);
        }
        if (t >= temps.fin) setFini(true);
      }
    };
    anim = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(anim);
  }, [envoi]);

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
      image.current = c;
      setEnvoi(c.toDataURL("image/jpeg", 0.82));
      setRepliques(null);
      setFini(false);
      setFilm(null);
      vu.current.repliques = null;
      vu.current.question = "";
      vu.current.bulles = {};
    } catch {
      setErreur("Cette photo ne s'ouvre pas. Essaie une autre.");
    }
  };

  const jouer = (r: Repliques, decalage = 0) => {
    vu.current.repliques = r;
    vu.current.bulles = {};
    vu.current.debut = performance.now() + decalage * 1000;
    setFini(false);
  };

  const demander = async () => {
    if (!envoi || attente) return;
    setErreur("");
    setAttente(true);
    setRepliques(null);
    setFilm(null);
    vu.current.repliques = null;
    vu.current.question = question.trim();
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
      const rep = { ange: j.ange, demon: j.demon };
      setRepliques(rep);
      jouer(rep);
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

  const bouton = (on: boolean): React.CSSProperties => ({ flex: 1, padding: "12px 8px", borderRadius: 99, border: 0, font: "700 15px system-ui", background: on ? "#ff2e8f" : "#2a1823", color: "#fff", minHeight: 46, textAlign: "center", cursor: "pointer" });
  const ligne: React.CSSProperties = { display: "flex", gap: 8, marginTop: 10 };

  return (
    <main style={{ minHeight: "100dvh", background: "#140a11", color: "#fff", font: "15px/1.4 system-ui", padding: "10px 10px 30px", maxWidth: 460, margin: "0 auto" }}>
      <h1 style={{ font: "800 22px system-ui", margin: "4px 0 10px", textAlign: "center" }}>😇 L&apos;ange et le démon sur ta photo 😈</h1>
      {envoi ? (
        <canvas ref={toile} width={W} height={H} style={{ width: "100%", borderRadius: 22, display: "block" }} />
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

function couper(ctx: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
  const lignes: string[] = [];
  let l = "";
  for (const m of texte.split(/\s+/)) {
    const essai = l ? `${l} ${m}` : m;
    if (ctx.measureText(essai).width > largeur && l) {
      lignes.push(l);
      l = m;
    } else l = essai;
  }
  if (l) lignes.push(l);
  return lignes;
}

/** La bulle de chacun, de son côté de la photo, au-dessus de sa tête ; chaque lettre reçoit un point d'envol au hasard. */
function composerBulle(ctx: CanvasRenderingContext2D, texte: string, cote: Cote, bouche: { x: number; y: number }): Bulle {
  ctx.font = police();
  const lignes = couper(ctx, texte, 290);
  const hl = TAILLE_LETTRE * 1.12;
  const w = Math.max(...lignes.map((x) => ctx.measureText(x).width)) + 40;
  const h = lignes.length * hl + 26;
  const x = cote === "ange" ? 16 : W - 16 - w;
  // (le démon parle un peu plus bas que l'ange : les deux bulles ne se gênent pas)
  const bas = bouche.y - (cote === "ange" ? 150 : 110);
  const y = Math.max(cote === "ange" ? 150 : 200, bas - h);
  const lettres: Lettre[] = [];
  lignes.forEach((li, j) => {
    let cx = x + (w - ctx.measureText(li).width) / 2;
    for (const c of li) {
      lettres.push({ c, fx: cx, fy: y + 13 + hl * (j + 0.8), sx: bouche.x + (Math.random() - 0.5) * 360, sy: bouche.y - 60 - Math.random() * 280 });
      cx += ctx.measureText(c).width;
    }
  });
  return { lettres, x, y, w, h, pointe: Math.min(x + w - 40, Math.max(x + 40, bouche.x)) };
}

const doux = (k: number) => k * k * (3 - 2 * k);
function dessinerBulle(ctx: CanvasRenderingContext2D, b: Bulle, cote: Cote, bouche: { x: number; y: number }, s: number) {
  const n = b.lettres.length;
  const finLettres = 0.12 + n * 0.04 + 1.2;
  const fondK = Math.min(1, Math.max(0, (s - finLettres + 0.3) / 0.3));
  const { fond, bord } = COULEURS[cote];
  if (fondK > 0) {
    ctx.save();
    ctx.globalAlpha = fondK;
    // (la pointe, vers sa bouche)
    ctx.fillStyle = bord;
    ctx.beginPath();
    ctx.moveTo(b.pointe - 16, b.y + b.h - 4);
    ctx.lineTo(b.pointe + 16, b.y + b.h - 4);
    ctx.lineTo(b.pointe + (bouche.x - b.pointe) * 0.35, Math.min(bouche.y - 40, b.y + b.h + 46));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    arrondi(ctx, b.x + 5, b.y + 6, b.w, b.h, 24);
    ctx.fill();
    ctx.fillStyle = fond;
    ctx.strokeStyle = bord;
    ctx.lineWidth = 6;
    arrondi(ctx, b.x, b.y, b.w, b.h, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.font = police();
  ctx.textBaseline = "alphabetic";
  b.lettres.forEach((l, i) => {
    const k = (s - 0.12 - i * 0.04) / 1.2;
    if (k <= 0) return;
    let x = l.fx;
    let y = l.fy;
    let e = 1;
    if (k < 0.45) {
      const q = doux(k / 0.45);
      x = bouche.x + (l.sx - bouche.x) * q;
      y = bouche.y + (l.sy - bouche.y) * q;
      e = 0.4 + q * 1.4;
    } else if (k < 1) {
      const q = doux((k - 0.45) / 0.55);
      x = l.sx + (l.fx - l.sx) * q;
      y = l.sy + (l.fy - l.sy) * q;
      e = 1.8 - q * 0.8;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(e, e);
    ctx.lineWidth = 6;
    ctx.strokeStyle = fondK > 0.5 ? fond : "#16090f";
    ctx.strokeText(l.c, 0, 0);
    ctx.fillStyle = fondK > 0.5 ? "#16090f" : "#fff";
    ctx.fillText(l.c, 0, 0);
    ctx.restore();
  });
}

function arrondi(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
