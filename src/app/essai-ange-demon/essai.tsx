"use client";
/**
 * 😇😈 L'essai de l'ange et du démon sur l'épaule (étape 1, `page.tsx`). Tout est dessiné dans un seul canevas : la caméra
 * (en miroir en selfie, recadrée), puis le personnage détouré (`detourer`), puis la bulle BD. C'est ce canevas qu'on
 * enregistre, avec le micro : changer de caméra ne coupe donc pas l'enregistrement.
 */
import { useEffect, useRef, useState } from "react";
import { detourer } from "@/lib/direct/detourage-vert";
import { ouvrirCorps, type Point } from "./corps";

const W = 720;
const H = 1280;
const DUREE_MAX = 60;
const RUSHES = "/collection/ange-demon/essai";
/** (dans les rushes assis : l'assise à 70 % de la hauteur de l'image) */
const ASSISE = 0.7;

type Qui = "kilian" | "elodie";
type Cote = "ange" | "demon";
type Epaule = "gauche" | "droite";
type Cadrage = "bouche" | "tete" | "epaules" | "entier";
type Geste = "chuchote" | "bouche" | "ailes";
type Etat = { quoi: "pose" } | { quoi: "parle"; depuis: number; fin: number } | { quoi: "chasse"; depuis: number } | { quoi: "parti" };

const CADRAGES: { cle: Cadrage; nom: string; zoom: number }[] = [
  { cle: "bouche", nom: "Jusqu'à la bouche", zoom: 2.6 },
  { cle: "tete", nom: "La tête", zoom: 1.9 },
  { cle: "epaules", nom: "Tête et épaules", zoom: 1.3 },
  { cle: "entier", nom: "En entier", zoom: 1 },
];

type Lettre = { c: string; fx: number; fy: number; sx: number; sy: number };
type Bulle = { lettres: Lettre[]; x: number; y: number; w: number; h: number; taille: number };

export function EssaiAngeDemon() {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const camera = useRef<HTMLVideoElement | null>(null);
  const rushes = useRef<Partial<Record<Geste, HTMLVideoElement>>>({});
  const [ouvert, setOuvert] = useState(false);
  const [erreur, setErreur] = useState("");
  const [qui, setQui] = useState<Qui>("kilian");
  const [cote, setCote] = useState<Cote>("ange");
  const [epaule, setEpaule] = useState<Epaule>("gauche");
  const [cadrage, setCadrage] = useState<Cadrage>("epaules");
  const [selfie, setSelfie] = useState(true);
  const [texte, setTexte] = useState("Réfléchis à ce que tu vas lui dire.");
  const [etatVu, setEtatVu] = useState<Etat["quoi"]>("pose");
  const [enreg, setEnreg] = useState<{ depuis: number } | null>(null);
  const [secondes, setSecondes] = useState(0);
  const [film, setFilm] = useState<{ url: string; type: string } | null>(null);
  const [corpsPret, setCorpsPret] = useState(false);

  // (ce que la boucle de dessin lit sans se relancer)
  const reglages = useRef({ qui, cote, epaule, cadrage, selfie });
  useEffect(() => {
    reglages.current = { qui, cote, epaule, cadrage, selfie };
  }, [qui, cote, epaule, cadrage, selfie]);
  const etat = useRef<Etat>({ quoi: "pose" });
  const bulle = useRef<Bulle | null>(null);
  const changeLe = useRef(0);
  const micro = useRef<MediaStream | null>(null);
  const enregistreur = useRef<MediaRecorder | null>(null);
  const morceaux = useRef<Blob[]>([]);

  const changerEtat = (e: Etat) => {
    etat.current = e;
    setEtatVu(e.quoi);
  };

  // 🎬 les trois rushes du personnage choisi (vert, détourés au dessin)
  useEffect(() => {
    const l: Partial<Record<Geste, HTMLVideoElement>> = {};
    for (const g of ["chuchote", "bouche", "ailes"] as Geste[]) {
      const v = document.createElement("video");
      v.src = `${RUSHES}/${qui}-${cote}-${g}.mp4`;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.crossOrigin = "anonymous";
      v.preload = "auto";
      if (ouvert) void v.play().catch(() => undefined);
      l[g] = v;
    }
    rushes.current = l;
    return () => Object.values(l).forEach((v) => v?.pause());
  }, [qui, cote, ouvert]);

  // 📷 la caméra (avant ou arrière)
  async function brancherCamera(avant: boolean) {
    const v = camera.current;
    if (!v) return;
    changeLe.current = performance.now();
    (v.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
    const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: avant ? "user" : "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    v.srcObject = flux;
    await v.play().catch(() => undefined);
  }

  async function ouvrir() {
    setErreur("");
    try {
      await brancherCamera(true);
      micro.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => null);
      Object.values(rushes.current).forEach((r) => void r?.play().catch(() => undefined));
      setOuvert(true);
    } catch {
      setErreur("La caméra ne s'ouvre pas : autorise-la dans les réglages de Safari, puis recharge la page.");
    }
  }

  async function retourner() {
    const avant = !selfie;
    setSelfie(avant);
    await brancherCamera(avant).catch(() => setErreur("La caméra n'a pas voulu changer."));
    if (avant && etat.current.quoi !== "parti") changerEtat({ quoi: "pose" });
  }

  function faireParler() {
    if (etat.current.quoi === "parti") changerEtat({ quoi: "pose" });
    const t = texte.trim().slice(0, 90);
    if (!t) return;
    bulle.current = null;
    const maintenant = performance.now();
    changerEtat({ quoi: "parle", depuis: maintenant, fin: maintenant + 1400 + t.length * 40 + 3500 });
    bulleTexte.current = t;
  }
  const bulleTexte = useRef("");

  function chasser() {
    if (etat.current.quoi === "chasse" || etat.current.quoi === "parti") return;
    bulle.current = null;
    changerEtat({ quoi: "chasse", depuis: performance.now() });
  }

  function enregistrer() {
    const c = toile.current;
    if (!c || enregistreur.current) return;
    const flux = c.captureStream(30);
    micro.current?.getAudioTracks().forEach((t) => flux.addTrack(t));
    const type = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? "";
    const r = type ? new MediaRecorder(flux, { mimeType: type }) : new MediaRecorder(flux);
    morceaux.current = [];
    r.ondataavailable = (e) => e.data.size && morceaux.current.push(e.data);
    r.onstop = () => {
      const t = r.mimeType || type || "video/mp4";
      setFilm({ url: URL.createObjectURL(new Blob(morceaux.current, { type: t })), type: t });
      enregistreur.current = null;
      setEnreg(null);
    };
    r.start(500);
    enregistreur.current = r;
    setFilm(null);
    setEnreg({ depuis: performance.now() });
  }
  const arreter = () => enregistreur.current?.state === "recording" && enregistreur.current.stop();

  useEffect(() => {
    if (!enreg) return;
    const t = setInterval(() => {
      const s = Math.floor((performance.now() - enreg.depuis) / 1000);
      setSecondes(s);
      if (s >= DUREE_MAX) arreter();
    }, 250);
    return () => clearInterval(t);
  }, [enreg]);

  // 🧍 la lecture du corps
  const corps = useRef<{ lire: (v: HTMLVideoElement) => Point[] | null; fermer: () => void } | null>(null);
  useEffect(() => {
    if (!ouvert) return;
    let fini = false;
    void ouvrirCorps()
      .then((c) => {
        if (fini) return c.fermer();
        corps.current = c;
        setCorpsPret(true);
      })
      .catch(() => setErreur("La lecture du corps ne s'est pas chargée : le personnage restera dans un coin."));
    return () => {
      fini = true;
      corps.current?.fermer();
      corps.current = null;
    };
  }, [ouvert]);

  // 🖌️ la boucle de dessin
  useEffect(() => {
    if (!ouvert) return;
    const c = toile.current!;
    const ctx = c.getContext("2d")!;
    const fond = document.createElement("canvas");
    fond.width = W;
    fond.height = H;
    const fctx = fond.getContext("2d")!;
    const petit = document.createElement("canvas");
    petit.width = 180;
    petit.height = 320;
    const pctx = petit.getContext("2d", { willReadFrequently: true })!;
    let centre = { x: 0.5, y: 0.5 };
    let points: Point[] | null = null;
    let lu = 0;
    const lisse = new Map<number, { x: number; y: number }>();
    const avant = new Map<number, { x: number; y: number; t: number }>();
    let anim = 0;

    const dessiner = (t: number) => {
      anim = requestAnimationFrame(dessiner);
      const r = reglages.current;
      const v = camera.current!;
      const pret = v.readyState >= 2 && v.videoWidth > 0;
      // (la lecture du corps : en selfie, toutes les 50 ms au plus)
      if (pret && r.selfie && corps.current && t - lu > 50) {
        lu = t;
        points = corps.current.lire(v);
      }
      if (!r.selfie) points = null;
      const zoom = r.selfie ? CADRAGES.find((x) => x.cle === r.cadrage)!.zoom : 1;
      const nez = points?.[0];
      const epY = points ? (points[11].y + points[12].y) / 2 : 0.5;
      const vise = !nez || zoom === 1 ? { x: 0.5, y: 0.5 } : r.cadrage === "epaules" ? { x: nez.x, y: (nez.y + epY) / 2 } : r.cadrage === "bouche" ? { x: nez.x, y: nez.y - 0.03 } : { x: nez.x, y: nez.y + 0.02 };
      centre = { x: centre.x + (vise.x - centre.x) * 0.12, y: centre.y + (vise.y - centre.y) * 0.12 };
      const vw = v.videoWidth || W;
      const vh = v.videoHeight || H;
      const s = Math.max(W / vw, H / vh) * zoom;
      const dx = Math.min(0, Math.max(W - vw * s, W / 2 - centre.x * vw * s));
      const dy = Math.min(0, Math.max(H - vh * s, H / 2 - centre.y * vh * s));
      const versToile = (p: { x: number; y: number }) => {
        const x = dx + p.x * vw * s;
        return { x: r.selfie ? W - x : x, y: dy + p.y * vh * s };
      };
      // 1. la caméra (la dernière image gardée pendant qu'elle change)
      if (pret) {
        fctx.save();
        if (r.selfie) {
          fctx.translate(W, 0);
          fctx.scale(-1, 1);
        }
        fctx.drawImage(v, dx, dy, vw * s, vh * s);
        fctx.restore();
      }
      ctx.drawImage(fond, 0, 0);
      const depuisChange = t - changeLe.current;
      if (depuisChange < 700) {
        ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - depuisChange / 700)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. où est le personnage
      const pts = (i: number) => {
        const p = points?.[i];
        if (!p || p.v < 0.5) return null;
        const q = versToile(p);
        const l = lisse.get(i);
        const m = l ? { x: l.x + (q.x - l.x) * 0.45, y: l.y + (q.y - l.y) * 0.45 } : q;
        lisse.set(i, m);
        return m;
      };
      const g = pts(11);
      const d = pts(12);
      const sur = r.epaule === "gauche" ? g : d;
      const dedans = (p: { x: number; y: number } | null) => Boolean(p && p.x > 20 && p.x < W - 20 && p.y > 60 && p.y < H - 20);
      const largeur = g && d ? Math.abs(g.x - d.x) : 0;
      const nezT = pts(0);
      let place: { x: number; y: number; h: number; geste: Geste; vole: boolean };
      if (r.selfie && sur && dedans(sur) && largeur > 60) {
        const h = largeur * 1.15;
        const dehors = sur.x < W / 2 ? -1 : 1;
        place = { x: sur.x + dehors * largeur * 0.04, y: sur.y - ASSISE * h, h, geste: "chuchote", vole: false };
      } else if (r.selfie && nezT) {
        // (pas d'épaule dans l'image : il vole à côté du visage)
        const h = H * 0.34;
        const cotePlace = r.epaule === "gauche" ? -1 : 1;
        const x = Math.min(W - h * 0.3, Math.max(h * 0.3, nezT.x + cotePlace * W * 0.3));
        place = { x, y: Math.min(H - h, Math.max(0, nezT.y - h * 0.45)) + Math.sin(t / 400) * 10, h, geste: "ailes", vole: true };
      } else {
        // (caméra arrière, ou personne en vue : il vole dans un coin)
        const h = H * 0.36;
        place = { x: r.epaule === "gauche" ? h * 0.32 : W - h * 0.32, y: H - h - 150 + Math.sin(t / 420) * 12, h, geste: "ailes", vole: true };
      }

      // 3. le revers de main
      if (etat.current.quoi === "pose" || etat.current.quoi === "parle") {
        for (const i of [15, 16, 19, 20]) {
          const p = pts(i);
          if (!p) continue;
          const a = avant.get(i);
          avant.set(i, { ...p, t });
          if (!a || place.vole) continue;
          const vitesse = Math.hypot(p.x - a.x, p.y - a.y) / Math.max(1, t - a.t);
          const cx = place.x;
          const cy = place.y + place.h * 0.5;
          if (vitesse > 0.9 && Math.hypot(p.x - cx, p.y - cy) < Math.max(110, place.h * 0.45)) {
            bulle.current = null;
            etat.current = { quoi: "chasse", depuis: t };
            setEtatVu("chasse");
          }
        }
      }

      // 4. le personnage
      const e = etat.current;
      if (e.quoi === "parle" && t > e.fin) {
        etat.current = { quoi: "pose" };
        setEtatVu("pose");
        bulle.current = null;
      }
      const geste: Geste = e.quoi === "parle" ? "bouche" : e.quoi === "chasse" ? "ailes" : place.geste;
      const rush = rushes.current[geste];
      let alpha = 1;
      let monte = 0;
      if (e.quoi === "chasse") {
        const k = Math.min(1, (t - e.depuis) / 1300);
        alpha = 1 - k;
        if (r.cote === "ange") monte = k * place.h * 0.9;
        if (k >= 1) {
          etat.current = { quoi: "parti" };
          setEtatVu("parti");
        }
      }
      if (e.quoi !== "parti" && rush && rush.readyState >= 2) {
        pctx.clearRect(0, 0, 180, 320);
        pctx.drawImage(rush, 0, 0, 180, 320);
        const img = pctx.getImageData(0, 0, 180, 320);
        detourer(img.data);
        pctx.putImageData(img, 0, 0);
        const h = place.h;
        const w = (h * 9) / 16;
        // (il se tourne vers la tête : l'ange chuchote vers la droite, le démon vers la gauche)
        const versDroite = r.cote === "ange";
        const doitRegarderDroite = place.x < W / 2;
        const retourne = place.geste === "chuchote" && versDroite !== doitRegarderDroite;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(place.x, place.y - monte);
        if (retourne) ctx.scale(-1, 1);
        ctx.drawImage(petit, -w / 2, 0, w, h);
        ctx.restore();
        // (le démon chassé : un nuage de fumée rouge)
        if (e.quoi === "chasse" && r.cote === "demon") {
          const k = Math.min(1, (t - e.depuis) / 1300);
          for (let i = 0; i < 9; i += 1) {
            const a = (i / 9) * Math.PI * 2;
            const rr = h * (0.08 + k * 0.32);
            ctx.fillStyle = `rgba(${150 + i * 10},20,30,${0.55 * (1 - k)})`;
            ctx.beginPath();
            ctx.arc(place.x + Math.cos(a) * rr, place.y + h * 0.5 + Math.sin(a) * rr * 0.8, h * (0.06 + k * 0.1), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. la bulle BD : les lettres sortent de la bouche, partent dans tous les sens, puis se rangent
      if (e.quoi === "parle") {
        const bouche = { x: place.x, y: place.y + place.h * 0.3 };
        if (!bulle.current) bulle.current = composerBulle(ctx, bulleTexte.current, bouche, place);
        dessinerBulle(ctx, bulle.current, bouche, (t - e.depuis) / 1000);
      }
    };
    anim = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(anim);
  }, [ouvert]);

  const bouton = (on: boolean): React.CSSProperties => ({ flex: 1, padding: "10px 6px", borderRadius: 99, border: 0, font: "700 14px system-ui", background: on ? "#ff2e8f" : "#2a1823", color: "#fff", minHeight: 44 });
  const ligne: React.CSSProperties = { display: "flex", gap: 6, marginTop: 8 };

  return (
    <main style={{ minHeight: "100dvh", background: "#140a11", color: "#fff", font: "15px/1.4 system-ui", padding: "10px 10px 30px" }}>
      <video ref={camera} playsInline muted style={{ display: "none" }} />
      <canvas ref={toile} width={W} height={H} style={{ display: ouvert ? "block" : "none", width: "100%", maxHeight: "68dvh", objectFit: "contain", borderRadius: 18, background: "#000" }} />
      {!ouvert ? (
        <div style={{ textAlign: "center", padding: "60px 16px" }}>
          <h1 style={{ font: "800 26px system-ui", margin: "0 0 8px" }}>😇 L&apos;ange et le démon 😈</h1>
          <p style={{ color: "#d8c2cd" }}>Pose ton ange ou ton démon sur ton épaule, bouge, chasse-le d&apos;un revers de main, retourne la caméra, et enregistre. Rien ne quitte ton téléphone.</p>
          <button type="button" onClick={ouvrir} style={{ ...bouton(true), flex: "none", padding: "14px 26px", fontSize: 17 }}>
            📷 Ouvrir la caméra
          </button>
        </div>
      ) : null}
      {erreur ? <p style={{ color: "#ffb3b3" }}>{erreur}</p> : null}
      {ouvert ? (
        <>
          <div style={{ ...ligne, justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "#d8c2cd" }}>
            <span>{corpsPret ? "🧍 Corps suivi" : erreur ? "⚠️ Sans suivi du corps" : "⏳ Lecture du corps…"}</span>
            <span>{enreg ? `🔴 ${secondes} s / ${DUREE_MAX} s` : etatVu === "parti" ? "Parti !" : ""}</span>
          </div>
          <div style={ligne}>
            {enreg ? (
              <button type="button" style={bouton(true)} onClick={arreter}>⏹ Arrêter</button>
            ) : (
              <button type="button" style={bouton(true)} onClick={enregistrer}>⏺ Enregistrer</button>
            )}
            <button type="button" style={bouton(false)} onClick={retourner}>🔄 {selfie ? "Caméra arrière" : "Selfie"}</button>
          </div>
          <div style={ligne}>
            <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={90} aria-label="Ce qu'il dit" style={{ flex: 2, borderRadius: 99, border: "1.5px solid #3a2832", background: "#1f141b", color: "#fff", padding: "10px 14px", fontSize: 16 }} />
            <button type="button" style={bouton(false)} onClick={faireParler}>💬 Parler</button>
          </div>
          <div style={ligne}>
            <button type="button" style={bouton(cote === "ange")} onClick={() => setCote("ange")}>😇 Ange</button>
            <button type="button" style={bouton(cote === "demon")} onClick={() => setCote("demon")}>😈 Démon</button>
            {etatVu === "parti" ? (
              <button type="button" style={bouton(false)} onClick={() => changerEtat({ quoi: "pose" })}>↩︎ Rappeler</button>
            ) : (
              <button type="button" style={bouton(false)} onClick={chasser}>👋 Chasser</button>
            )}
          </div>
          <div style={ligne}>
            <button type="button" style={bouton(epaule === "gauche")} onClick={() => setEpaule("gauche")}>Épaule gauche</button>
            <button type="button" style={bouton(epaule === "droite")} onClick={() => setEpaule("droite")}>Épaule droite</button>
          </div>
          <div style={{ ...ligne, flexWrap: "wrap" }}>
            {CADRAGES.map((x) => (
              <button key={x.cle} type="button" style={{ ...bouton(cadrage === x.cle), flex: "1 1 45%" }} onClick={() => setCadrage(x.cle)}>
                {x.nom}
              </button>
            ))}
          </div>
          <div style={ligne}>
            <button type="button" style={bouton(qui === "kilian")} onClick={() => setQui("kilian")}>Kilian</button>
            <button type="button" style={bouton(qui === "elodie")} onClick={() => setQui("elodie")}>Élodie</button>
          </div>
          {film ? (
            <div style={{ marginTop: 14 }}>
              <video src={film.url} controls playsInline style={{ width: "100%", borderRadius: 14 }} />
              <div style={ligne}>
                <button type="button" style={bouton(true)} onClick={() => partager(film)}>📤 Partager ou enregistrer</button>
              </div>
            </div>
          ) : null}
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

const POLICE = (taille: number) => `900 ${taille}px "Bangers", "Impact", "Arial Black", system-ui`;

/** Range le texte dans une bulle au-dessus du personnage, et donne à chaque lettre un point d'envol au hasard. */
function composerBulle(ctx: CanvasRenderingContext2D, texte: string, bouche: { x: number; y: number }, place: { x: number; y: number; h: number }): Bulle {
  const taille = 40;
  ctx.font = POLICE(taille);
  const largeurMax = 440;
  const mots = texte.split(/\s+/);
  const lignes: string[] = [];
  let l = "";
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m;
    if (ctx.measureText(essai).width > largeurMax && l) {
      lignes.push(l);
      l = m;
    } else l = essai;
  }
  if (l) lignes.push(l);
  const hl = taille * 1.15;
  const w = Math.max(...lignes.map((x) => ctx.measureText(x).width)) + 44;
  const h = lignes.length * hl + 30;
  const x = Math.min(W - w - 12, Math.max(12, place.x - w / 2));
  const y = Math.max(12, place.y - h - 30);
  const lettres: Lettre[] = [];
  lignes.forEach((li, j) => {
    let cx = x + (w - ctx.measureText(li).width) / 2;
    for (const c of li) {
      const cw = ctx.measureText(c).width;
      lettres.push({ c, fx: cx, fy: y + 15 + hl * (j + 0.8), sx: bouche.x + (Math.random() - 0.5) * 420, sy: bouche.y - 40 - Math.random() * 260 });
      cx += cw;
    }
  });
  return { lettres, x, y, w, h, taille };
}

const doux = (k: number) => k * k * (3 - 2 * k);
function dessinerBulle(ctx: CanvasRenderingContext2D, b: Bulle, bouche: { x: number; y: number }, s: number) {
  const n = b.lettres.length;
  const finLettres = 0.12 + n * 0.04 + 1.2;
  const fondK = Math.min(1, Math.max(0, (s - finLettres + 0.3) / 0.3));
  if (fondK > 0) {
    ctx.save();
    ctx.globalAlpha = fondK;
    ctx.fillStyle = "#16090f";
    arrondi(ctx, b.x + 5, b.y + 6, b.w, b.h, 22);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#16090f";
    ctx.lineWidth = 5;
    arrondi(ctx, b.x, b.y, b.w, b.h, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.font = POLICE(b.taille);
  ctx.textBaseline = "alphabetic";
  b.lettres.forEach((l, i) => {
    const k = (s - 0.12 - i * 0.04) / 1.2;
    if (k <= 0) return;
    let x: number;
    let y: number;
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
    } else {
      x = l.fx;
      y = l.fy;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(e, e);
    ctx.lineWidth = 6;
    ctx.strokeStyle = fondK > 0.5 ? "#fff" : "#16090f";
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
