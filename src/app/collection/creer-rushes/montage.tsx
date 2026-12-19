"use client";

/**
 * 🎬 « AVEC MES RUSHES » : le montage, sur le téléphone (voir `page.tsx`). Un canevas 720 × 1280 : un décor photo de la
 * scène du jour, en version vide (📸 lot DP3, cahier § 10 : cadré sur sa première place, un peu flou), et dessus sa
 * figurine vivante (le rush du plan, détouré à chaque image, `detourage-vert.ts`), sa bulle de BD par-dessus. « 🎙 Enregistrer avec ma voix » : le
 * montage défile (trois secondes par plan) pendant qu'il parle ; le canevas filmé (`captureStream`), sa voix et la musique
 * (qui baisse quand il parle) forment la vidéo. Puis il la revoit et la publie dans le fil des figurines.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { detourer } from "@/lib/direct/detourage-vert";
import { DECORS_PHOTO, imageDecorVide, placeDuDecor, type CleDecorPhoto } from "@/lib/direct/scene-du-jour";
import { useVenteOuverte } from "../boutique/vente-ouverte";
import { ouvrirLaBoutique } from "../boutique/popup";
import { FIG_DANS_LE_RUSH, MONTAGE_RUSHES as M, PLANS_VIVANTS, groupeDuPlan, nomDuPlan, type RushVivant } from "@/lib/direct/plans-vivants";
import { PHRASES_VIDEOS_FIGURINES, VIDEOS_FIGURINES } from "@/lib/direct/videos-figurines";
import { adresseMusique } from "../musique-scene";
import { deposerAvecProgres, videoPourEnvoi } from "../videos";
import { formatVideo } from "@/app/univers/salons/video-du-moment";

const W = 720;
const H = 1280;

/** Police des bulles : celle des bandes dessinées du téléphone (Chalkboard SE sur iPhone). */
const POLICE_BD = `"Chalkboard SE","Comic Sans MS","Marker Felt","Comic Neue",system-ui,sans-serif`;

/** Coupe une réplique en lignes d'au plus `large` pixels (3 lignes au plus). */
function lignesDeBulle(c: CanvasRenderingContext2D, texte: string, large: number): string[] {
  const lignes: string[] = [];
  let ligne = "";
  // « ?! », « : » restent collés au mot d'avant (espace insécable, comme en typographie française)
  const mots = texte.trim().replace(/\s+([?!:;»])/g, "\u00a0$1").replace(/([«])\s+/g, "$1\u00a0").split(/[ \t\n]+/);
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ligne && c.measureText(essai).width > large) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  if (ligne) lignes.push(ligne);
  return lignes.slice(0, 3);
}

/** La bulle de BD : blanche, cerclée d'encre, avec sa pointe vers la tête de la figurine. */
function bulleBD(c: CanvasRenderingContext2D, texte: string) {
  c.save();
  const taille = 42;
  c.font = `800 ${taille}px ${POLICE_BD}`;
  const lignes = lignesDeBulle(c, texte, W * 0.64);
  const larg = Math.max(...lignes.map((l) => c.measureText(l).width));
  const bw = Math.min(W * 0.94, Math.max(280, larg * 1.25 + 60));
  const bh = lignes.length * taille * 1.18 * 1.3 + 56;
  const cx = W / 2 - 10;
  // le bas de la bulle reste juste au-dessus de la tête : la pointe garde la même longueur
  const cy = Math.max(H * 0.03 + bh / 2, H * 0.225 - bh / 2);
  const encre = "#14100c";
  // la pointe part du bas de l'ovale et file vers la tête de la figurine
  const surOvale = (x: number) => cy + (bh / 2) * Math.sqrt(Math.max(0, 1 - ((x - cx) / (bw / 2)) ** 2)) - 10;
  const g = cx + 14;
  const d = cx + 74;
  const pointe = { x: W / 2 + 46, y: H * 0.275 };
  const queue = (retrait: number) => {
    c.moveTo(g + retrait, surOvale(g));
    c.quadraticCurveTo(g + 10, (surOvale(g) + pointe.y) / 2 + 6, pointe.x - retrait * 0.6, pointe.y - retrait * 2);
    c.quadraticCurveTo(d - 6, (surOvale(d) + pointe.y) / 2, d - retrait, surOvale(d));
    c.closePath();
  };
  const forme = () => {
    c.beginPath();
    c.ellipse(cx, cy, bw / 2, bh / 2, 0, 0, Math.PI * 2);
    queue(0);
  };
  c.lineJoin = "round";
  c.shadowColor = "rgba(0,0,0,.35)";
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  c.fillStyle = "#fffdf7";
  forme();
  c.fill();
  c.shadowColor = "transparent";
  c.lineWidth = 6;
  c.strokeStyle = encre;
  forme();
  c.stroke();
  // on repeint l'intérieur pour effacer le trait entre l'ovale et la pointe
  c.fillStyle = "#fffdf7";
  c.beginPath();
  c.ellipse(cx, cy, bw / 2 - 3, bh / 2 - 3, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  queue(3.5);
  c.fill();
  c.fillStyle = encre;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const h0 = cy - ((lignes.length - 1) * taille * 1.18) / 2;
  lignes.forEach((l, i) => c.fillText(l, cx, h0 + i * taille * 1.18, bw - 70));
  c.restore();
}

type Plan = { cle: string; dit: string };
type Etat = "charge" | "vide" | "choisir" | "tourne" | "fait";
type Pub = { quoi: "" | "prepare" | "envoi" | "controle" | "erreur"; part?: number; texte?: string };

async function demanderFil<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch("/api/direct/videos-figurines", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    return ((await r.json().catch(() => ({}))) ?? {}) as T & { error?: string };
  } catch {
    return { error: "Pas de réseau : réessaie dans un instant." } as T & { error?: string };
  }
}
export function MontageRushes() {
  const vente = useVenteOuverte();
  const [etat, setEtat] = useState<Etat>("charge");
  const [rushes, setRushes] = useState<RushVivant[]>([]);
  const [decor, setDecor] = useState<CleDecorPhoto>("coloc");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [film, setFilm] = useState<{ url: string; blob: Blob; duree: number; type: string } | null>(null);
  const [erreur, setErreur] = useState("");
  const [pub, setPub] = useState<Pub>({ quoi: "" });
  const toile = useRef<HTMLCanvasElement>(null);
  const calques = useRef<{ fond: HTMLImageElement | null; devant: HTMLImageElement | null; decor: CleDecorPhoto }>({ fond: null, devant: null, decor: "coloc" });
  const lecteurs = useRef(new Map<string, HTMLVideoElement>());
  const plansRef = useRef<Plan[]>([]);
  const rushesRef = useRef<RushVivant[]>([]);
  /** (le tournage en cours : son début, et le plan montré) */
  const tournage = useRef<{ debut: number } | null>(null);
  const montre = useRef("");
  const vert = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    plansRef.current = plans;
  }, [plans]);
  useEffect(() => {
    rushesRef.current = rushes;
  }, [rushes]);

  // (ses rushes verts)
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/mes-rushes")
      .then((r) => r.json())
      .then((j: { rushes?: (RushVivant & { vert?: boolean })[] }) => {
        if (fini) return;
        // (📍 les rushes du lieu restent dans la caméra de ＋ Créer : ils se jouent à l'envers ou à taille constante)
        const l = (j.rushes ?? []).filter((r) => r.vert && groupeDuPlan(r.cle) !== "lieu" && PLANS_VIVANTS.some((p) => p.cle === r.cle));
        setRushes(l);
        if (!l.length) return setEtat("vide");
        // (au départ : il arrive, il est choqué, il rit — ceux qui sont tournés)
        const depart = ["marche", "choc", "rit"].filter((k) => l.some((r) => r.cle === k));
        setPlans((depart.length ? depart : [l[0].cle]).map((cle) => ({ cle, dit: "" })));
        setEtat("choisir");
      })
      .catch(() => !fini && setEtat("vide"));
    const tous = lecteurs.current;
    return () => {
      fini = true;
      for (const v of tous.values()) {
        v.pause();
        v.removeAttribute("src");
        v.load();
      }
      tous.clear();
    };
  }, []);

  // (📸 le décor : sa version vide, en photo, cadrée sur la place de la figurine — cahier de la scène § 10, lot DP3)
  useEffect(() => {
    let fini = false;
    const im = new Image();
    im.onload = () => {
      if (!fini) calques.current = { fond: im, devant: null, decor };
    };
    im.src = imageDecorVide(decor);
    return () => {
      fini = true;
    };
  }, [decor]);

  const lecteur = useCallback((cle: string): HTMLVideoElement | null => {
    const r = rushesRef.current.find((x) => x.cle === cle);
    if (!r) return null;
    let v = lecteurs.current.get(cle);
    if (!v) {
      v = document.createElement("video");
      v.crossOrigin = "anonymous";
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = r.video;
      lecteurs.current.set(cle, v);
    }
    return v;
  }, []);

  // (la boucle : le plan du moment, dessiné)
  useEffect(() => {
    const c = toile.current?.getContext("2d");
    if (!c) return;
    let r = 0;
    const debut = performance.now();
    const tour = (maintenant: number) => {
      const l = plansRef.current;
      const t = tournage.current ? maintenant - tournage.current.debut : maintenant - debut;
      const i = l.length ? Math.floor(t / (M.parPlan * 1000)) % l.length : -1;
      const p = i >= 0 ? l[i] : null;
      // (le décor)
      c.fillStyle = "#14121a";
      c.fillRect(0, 0, W, H);
      const { fond, devant } = calques.current;
      // (le plan rapproché : le décor grandit pour que sa place soit à la taille de la figurine, ses pieds au même endroit ;
      // un léger flou, comme une faible profondeur de champ)
      const place = placeDuDecor(calques.current.decor, 0);
      const z = Math.min(2.6, Math.max(1, 0.6 / place.h));
      const [dw, dh] = [W * z, H * z];
      const dx = Math.min(0, Math.max(W - dw, W / 2 - place.x * dw));
      const dy = Math.min(0, Math.max(H - dh, H * 0.9 - place.bas * dh));
      if (fond) {
        c.save();
        c.filter = "blur(2px)";
        c.drawImage(fond, dx, dy, dw, dh);
        c.restore();
      }
      // (sa figurine vivante)
      if (p) {
        const rv = rushesRef.current.find((x) => x.cle === p.cle);
        const v = lecteur(p.cle);
        if (rv && v) {
          if (montre.current !== `${i}:${p.cle}`) {
            for (const [k, autre] of lecteurs.current) if (k !== p.cle) autre.pause();
            v.currentTime = rv.debut ?? 0;
            montre.current = `${i}:${p.cle}`;
          }
          if (v.paused) void v.play().catch(() => undefined);
          if (rv.fin !== undefined && v.currentTime >= rv.fin) v.currentTime = rv.debut ?? 0;
          if (v.videoWidth && v.videoHeight) {
            const toileVert = (vert.current ??= document.createElement("canvas"));
            const tw = Math.min(v.videoWidth, 360);
            const th = Math.round((tw * v.videoHeight) / v.videoWidth);
            if (toileVert.width !== tw || toileVert.height !== th) Object.assign(toileVert, { width: tw, height: th });
            const tc = toileVert.getContext("2d", { willReadFrequently: true });
            if (tc) {
              tc.clearRect(0, 0, tw, th);
              tc.drawImage(v, 0, 0, tw, th);
              const im = tc.getImageData(0, 0, tw, th);
              detourer(im.data);
              tc.putImageData(im, 0, 0);
              const hf = H * 0.6;
              const Hr = hf / FIG_DANS_LE_RUSH.haut;
              const Wr = (Hr * tw) / th;
              const bas = H * 0.9;
              c.fillStyle = "rgba(0,0,0,.28)";
              c.beginPath();
              c.ellipse(W / 2, bas, hf * 0.17, hf * 0.025, 0, 0, Math.PI * 2);
              c.fill();
              c.drawImage(toileVert, (W - Wr) / 2, bas - Hr * FIG_DANS_LE_RUSH.pieds, Wr, Hr);
            }
          }
        }
      }
      if (devant) c.drawImage(devant, dx, dy, dw, dh);
      // (sa bulle)
      if (p?.dit) bulleBD(c, p.dit);
      // (le numéro du plan, hors tournage)
      if (!tournage.current && p) {
        c.fillStyle = "rgba(0,0,0,.55)";
        c.beginPath();
        c.roundRect?.(24, H - 84, 300, 56, 18);
        c.fill();
        c.fillStyle = "#FFF4E6";
        c.font = "800 28px system-ui, -apple-system, sans-serif";
        c.textAlign = "left";
        c.textBaseline = "middle";
        c.fillText(`Plan ${i + 1} · ${nomDuPlan(p.cle)?.nom ?? ""}`, 44, H - 56, 270);
      }
      r = requestAnimationFrame(tour);
    };
    r = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(r);
  }, [lecteur, etat]);

  function toucherPlan(cle: string) {
    setPlans((l) => {
      const k = l.findIndex((x) => x.cle === cle);
      if (k >= 0) return l.filter((_, i) => i !== k);
      // 💬 un rush du pack « Ça se dit » arrive avec son expression dans la bulle (elle se change)
      return l.length >= M.plansMax ? l : [...l, { cle, dit: (nomDuPlan(cle)?.mot ?? "").slice(0, M.bulle) }];
    });
  }

  /** 🎙 Le tournage : le montage défile, sa voix (ou pas) et la musique dessous. */
  async function tourner(avecVoix: boolean) {
    const c = toile.current as (HTMLCanvasElement & { captureStream?: (ips?: number) => MediaStream }) | null;
    if (!c?.captureStream || !plans.length) return;
    setErreur("");
    const format = formatVideo(true);
    if (!format) return setErreur("Ce téléphone ne sait pas encore fabriquer la vidéo.");
    let micro: MediaStream | null = null;
    if (avecVoix) {
      try {
        micro = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch {
        return setErreur("Le micro est refusé : autorise-le, ou fais-la sans ta voix.");
      }
    }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const ctx = C ? new C() : null;
    await ctx?.resume().catch(() => undefined);
    const duree = Math.min(M.secondesMax, plans.length * M.parPlan);
    const dest = ctx?.createMediaStreamDestination() ?? null;
    let analyse: AnalyserNode | null = null;
    let musique: GainNode | null = null;
    if (ctx && dest) {
      if (micro) {
        const src = ctx.createMediaStreamSource(micro);
        src.connect(dest);
        analyse = ctx.createAnalyser();
        analyse.fftSize = 512;
        src.connect(analyse);
      }
      try {
        const r = await fetch(adresseMusique("joie"));
        const son = r.ok ? await ctx.decodeAudioData(await r.arrayBuffer()) : null;
        if (son) {
          const l = ctx.createBufferSource();
          l.buffer = son;
          l.loop = true;
          musique = ctx.createGain();
          musique.gain.value = micro ? 0.22 : 0.5;
          l.connect(musique).connect(dest);
          const t0 = ctx.currentTime;
          musique.gain.setValueAtTime(musique.gain.value, t0 + duree - 0.8);
          musique.gain.linearRampToValueAtTime(0, t0 + duree);
          l.start(t0);
          l.stop(t0 + duree + 0.1);
        }
      } catch {
        /* (sans musique) */
      }
    }
    const flux = new MediaStream([...c.captureStream(30).getVideoTracks(), ...(dest ? dest.stream.getAudioTracks() : [])]);
    let enreg: MediaRecorder;
    try {
      enreg = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: 3_000_000, audioBitsPerSecond: 96_000 });
    } catch {
      micro?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
      return setErreur("Ce téléphone ne sait pas encore fabriquer la vidéo.");
    }
    const morceaux: Blob[] = [];
    enreg.ondataavailable = (x) => x.data.size && morceaux.push(x.data);
    const fin = new Promise<void>((ok) => {
      enreg.onstop = () => ok();
      enreg.onerror = () => ok();
    });
    setEtat("tourne");
    montre.current = "";
    tournage.current = { debut: performance.now() };
    enreg.start(250);
    // (la musique baisse quand il parle)
    const buf = new Uint8Array(analyse?.fftSize ?? 0);
    const veille = window.setInterval(() => {
      if (!analyse || !musique || !ctx) return;
      analyse.getByteTimeDomainData(buf);
      let s = 0;
      for (const x of buf) s += ((x - 128) / 128) ** 2;
      const rms = Math.sqrt(s / Math.max(1, buf.length));
      musique.gain.setTargetAtTime(rms > 0.04 ? 0.08 : 0.22, ctx.currentTime, 0.12);
    }, 100);
    await new Promise((ok) => window.setTimeout(ok, duree * 1000));
    window.clearInterval(veille);
    enreg.requestData?.();
    if (enreg.state !== "inactive") enreg.stop();
    await Promise.race([fin, new Promise((ok) => window.setTimeout(ok, 3000))]);
    tournage.current = null;
    flux.getTracks().forEach((t) => t.stop());
    micro?.getTracks().forEach((t) => t.stop());
    void ctx?.close().catch(() => undefined);
    const type = format.split(";")[0];
    const blob = new Blob(morceaux, { type });
    if (blob.size < 10_000) {
      setEtat("choisir");
      return setErreur("La vidéo n’a pas pu se faire. Réessaie.");
    }
    setFilm({ url: URL.createObjectURL(blob), blob, duree, type });
    setEtat("fait");
  }

  async function publier() {
    if (!film) return;
    setPub({ quoi: "prepare" });
    const fichier = new File([film.blob], `ma-figurine.${film.type.includes("mp4") ? "mp4" : "webm"}`, { type: film.type });
    const lue = await videoPourEnvoi(fichier, { duree: VIDEOS_FIGURINES.dureeMax, max: VIDEOS_FIGURINES.max });
    if ("erreur" in lue) return setPub({ quoi: "erreur", texte: lue.erreur });
    URL.revokeObjectURL(lue.apercu);
    const duree = Number.isFinite(lue.duree) && lue.duree >= VIDEOS_FIGURINES.dureeMin ? lue.duree : film.duree;
    if (duree < VIDEOS_FIGURINES.dureeMin) return setPub({ quoi: "erreur", texte: PHRASES_VIDEOS_FIGURINES.courte });
    const d = await demanderFil<{ seau?: string; chemin?: string; jeton?: string; id?: string }>({ action: "depot", type: lue.type });
    if (!d.jeton || !d.seau || !d.chemin || !d.id) return setPub({ quoi: "erreur", texte: d.error || PHRASES_VIDEOS_FIGURINES.partie });
    const partie = await deposerAvecProgres(d.seau, d.chemin, d.jeton, lue.blob, (part) => setPub({ quoi: "envoi", part }));
    if (!partie) return setPub({ quoi: "erreur", texte: PHRASES_VIDEOS_FIGURINES.partie });
    setPub({ quoi: "controle" });
    const r = await demanderFil<{ ok?: boolean }>({ action: "publier", id: d.id, type: lue.type, duree, images: lue.images, sujet: null, reponse: null });
    if (!r.ok) return setPub({ quoi: "erreur", texte: r.error || PHRASES_VIDEOS_FIGURINES.partie });
    window.location.href = "/collection#figurines";
  }

  function recommencer() {
    if (film) URL.revokeObjectURL(film.url);
    setFilm(null);
    setPub({ quoi: "" });
    setEtat("choisir");
  }

  const tournes = PLANS_VIVANTS.filter((p) => rushes.some((r) => r.cle === p.cle));
  return (
    <main className="mr">
      <header className="mr-haut">
        <a href="/collection#figurines" aria-label="Retour aux Mini-moi">
          ‹
        </a>
        <b>🎬 Avec mes rushes</b>
        <span />
      </header>
      {etat === "vide" ? (
        <div className="mr-vide" data-montage-vide>
          <p>Tes plans vivants ne sont pas encore tournés : ils arrivent après la création de ton Mini-moi.</p>
          <a href="/collection/creer-video">🎥 Filmer avec ma caméra</a>
        </div>
      ) : (
        <>
          <div className="mr-scene">
            <canvas ref={toile} width={W} height={H} className={etat === "fait" ? "cache" : ""} />
            {etat === "fait" && film && <video src={film.url} controls playsInline autoPlay data-montage-film />}
            {etat === "charge" && <p className="mr-attente">Tes plans arrivent…</p>}
            {etat === "tourne" && <p className="mr-rec">● Tu parles, ton montage défile</p>}
          </div>
          {etat === "choisir" && (
            <div className="mr-reglages">
              <div className="mr-decors" role="group" aria-label="Le décor">
                {DECORS_PHOTO.map((d) => (
                  <button key={d.cle} type="button" aria-pressed={decor === d.cle} aria-label={d.nom} title={d.nom} onClick={() => setDecor(d.cle)} data-montage-decor={d.cle}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageDecorVide(d.cle)} alt="" loading="lazy" />
                    <span>{d.nom}</span>
                  </button>
                ))}
              </div>
              <p className="mr-titre">
                Tes plans · touche-les dans l’ordre ({M.plansMax} au plus, {M.parPlan} s chacun)
              </p>
              <div className="mr-grille">
                {tournes.map((p) => {
                  const k = plans.findIndex((x) => x.cle === p.cle);
                  return (
                    <button key={p.cle} type="button" className={k >= 0 ? "pris" : ""} aria-pressed={k >= 0} onClick={() => toucherPlan(p.cle)} data-montage-plan={p.cle}>
                      <i aria-hidden="true">{p.e}</i>
                      {p.nom}
                      {k >= 0 && <em>{k + 1}</em>}
                    </button>
                  );
                })}
                {vente && (
                  <button type="button" className="mr-plus" onClick={() => ouvrirLaBoutique()} data-montage-boutique>
                    <i aria-hidden="true">＋</i>
                    Plus de rushes
                  </button>
                )}
              </div>
              {plans.length > 0 && (
                <div className="mr-ligne">
                  {plans.map((x, i) => (
                    <label key={x.cle}>
                      <b>{i + 1}</b>
                      <small>{nomDuPlan(x.cle)?.nom}</small>
                      <input value={x.dit} maxLength={M.bulle} placeholder="💬 Ce que dit ton Mini-moi" onChange={(e) => setPlans((l) => l.map((y, j) => (j === i ? { ...y, dit: e.target.value } : y)))} data-montage-bulle={i} />
                    </label>
                  ))}
                </div>
              )}
              {erreur && <p className="mr-erreur">{erreur}</p>}
              <button type="button" className="mr-principal" disabled={!plans.length} onClick={() => void tourner(true)} data-montage-voix>
                🎙 Enregistrer avec ma voix ({Math.min(M.secondesMax, plans.length * M.parPlan)} s)
              </button>
              <button type="button" className="mr-second" disabled={!plans.length} onClick={() => void tourner(false)} data-montage-sans-voix>
                Sans ma voix : les bulles et la musique
              </button>
            </div>
          )}
          {etat === "fait" && (
            <div className="mr-reglages">
              {pub.quoi === "erreur" && <p className="mr-erreur">{pub.texte}</p>}
              <button type="button" className="mr-principal" disabled={pub.quoi !== "" && pub.quoi !== "erreur"} onClick={() => void publier()} data-montage-publier>
                {pub.quoi === "envoi" ? `Envoi… ${Math.round((pub.part ?? 0) * 100)} %` : pub.quoi === "controle" || pub.quoi === "prepare" ? "Un instant…" : "Publier dans Mini-moi"}
              </button>
              <button type="button" className="mr-second" onClick={recommencer}>
                ↺ Refaire
              </button>
            </div>
          )}
        </>
      )}
      <style>{STYLES}</style>
    </main>
  );
}

const STYLES = `
.mr{min-height:100dvh;background:#14121a;color:#FFF4E6;font-family:system-ui,-apple-system,sans-serif;padding:calc(10px + env(safe-area-inset-top)) 12px calc(20px + env(safe-area-inset-bottom));box-sizing:border-box;max-width:520px;margin:0 auto}
.mr-haut{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.mr-haut a{color:#FFF4E6;text-decoration:none;font-size:30px;width:30px}
.mr-haut b{font-size:17px}
.mr-haut span{width:30px}
.mr-scene{position:relative;width:100%;max-height:56dvh;aspect-ratio:9/16;margin:0 auto;border-radius:18px;overflow:hidden;background:#000}
.mr-scene canvas,.mr-scene video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}
.mr-scene canvas.cache{visibility:hidden}
.mr-attente,.mr-rec{position:absolute;left:50%;top:12px;transform:translateX(-50%);margin:0;padding:5px 12px;border-radius:12px;background:rgba(0,0,0,.6);font-weight:800;font-size:13px;white-space:nowrap}
.mr-rec{background:#d1332e}
.mr-reglages{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.mr-decors{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
.mr-decors button{position:relative;flex:none;width:58px;height:84px;padding:0;border:2px solid transparent;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.08);color:#fff;font:800 9.5px/1.1 system-ui,sans-serif;cursor:pointer}
.mr-decors button img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mr-decors button span{position:absolute;left:0;right:0;bottom:0;padding:10px 3px 4px;background:linear-gradient(transparent,rgba(0,0,0,.8));text-align:left}
.mr-decors button[aria-pressed="true"]{border-color:#FFB547}
.mr-titre{margin:4px 0 0;font-size:13px;font-weight:800;opacity:.7}
.mr-grille{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.mr-grille button{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:#FFF4E6;font:800 11.5px system-ui,sans-serif;cursor:pointer}
.mr-grille button i{font-style:normal;font-size:24px}
.mr-grille button.pris{background:#3a1b2c;outline:2px solid #FF2E9A;outline-offset:-2px}
.mr-plus{border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:8px 2px;border-radius:14px;background:#ff2d75;color:#fff;font:800 11.5px system-ui,sans-serif;text-decoration:none}
.mr-plus i{font-style:normal;font-size:24px}
.mr-grille em{position:absolute;top:4px;right:4px;width:18px;height:18px;border-radius:50%;background:#FF2E9A;color:#fff;font-style:normal;font-size:11px;line-height:18px}
.mr-ligne{display:flex;flex-direction:column;gap:6px}
.mr-ligne label{display:flex;align-items:center;gap:8px;padding:6px;border-radius:12px;background:rgba(255,255,255,.06)}
.mr-ligne b{flex:none;width:22px;height:22px;border-radius:50%;background:#FF2E9A;display:grid;place-items:center;font-size:12px}
.mr-ligne small{flex:none;width:84px;font-weight:800;font-size:12px}
.mr-ligne input{flex:1;min-width:0;min-height:34px;border:0;border-radius:9px;background:rgba(0,0,0,.35);color:#FFF4E6;padding:0 8px;font:inherit;font-size:14px}
.mr-principal{min-height:50px;border:0;border-radius:25px;background:#FF2E9A;color:#fff;font:900 16px system-ui,sans-serif;cursor:pointer}
.mr-principal:disabled{opacity:.5}
.mr-second{min-height:44px;border:0;border-radius:22px;background:rgba(255,255,255,.08);color:#FFF4E6;font:800 14px system-ui,sans-serif;cursor:pointer}
.mr-erreur{margin:0;color:#ff8a8a;font-weight:700;font-size:13.5px}
.mr-vide{display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;margin-top:30vh}
.mr-vide a{padding:12px 18px;border-radius:22px;background:#FF2E9A;color:#fff;font-weight:900;text-decoration:none}
`;
