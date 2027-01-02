"use client";

/**
 * 🎬 LE FILM DE LA CHASSE : trente secondes, montées sur le téléphone, avec les vrais chemins et les vraies voix. Le chemin est dessiné
 * sans carte ni nom de rue : on ne peut pas savoir où c'était. Rien ne part tout seul : il faut toucher « Envoyer ».
 */
import { useEffect, useRef, useState } from "react";
import { Play, Share2 } from "lucide-react";
import { deMu, F_VOIX, FILM_ENTREE, FILM_SORTIE, moments, montre, portraitDe, rayonA, RAYON, tempsDuFilm, type Lieu, type Pas } from "@/lib/direct/chasse";
import { surImage } from "@/lib/direct/chasse-ville";
import type { Partie } from "./moteur";
import { VITESSE } from "./seul";

const L = 540;
const H = 960;
const COULEURS = ["#ffd23f", "#ff6b9a", "#5ee0c8", "#8fb4ff", "#ff9f5a", "#c9a0ff"];

const a = (trace: readonly Pas[], t: number): Lieu | null => {
  const i = trace.findIndex((p) => p.t >= t);
  if (i < 0) return trace.at(-1) ?? null;
  if (!i) return trace[0];
  const [p, q] = [trace[i - 1], trace[i]];
  const u = (t - p.t) / Math.max(0.01, q.t - p.t);
  return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u };
};

/** Coupe une phrase en lignes qui tiennent dans la largeur. */
function lignes(g: CanvasRenderingContext2D, texte: string, large: number): string[] {
  const r: string[] = [];
  for (const mot of texte.split(" ")) {
    const d = r.at(-1);
    if (d !== undefined && g.measureText(`${d} ${mot}`).width <= large) r[r.length - 1] = `${d} ${mot}`;
    else r.push(mot);
  }
  return r;
}

export function Film({ partie }: { partie: Partie }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const [joue, setJoue] = useState(false);
  const [fichier, setFichier] = useState<File | null>(null);
  const [mot, setMot] = useState("");
  const arret = useRef<(() => void) | null>(null);
  useEffect(() => () => arret.current?.(), []);

  const lancer = async () => {
    const c = toile.current;
    const g = c?.getContext("2d");
    const { jeu, issue } = partie;
    if (!c || !g || !jeu || !issue || joue) return;
    setJoue(true);
    setMot("");
    const ctx = partie.ctx;
    await ctx.resume().catch(() => undefined);
    const images = new Map<string, HTMLImageElement>();
    await Promise.all(
      [...new Set(jeu.joueurs.map((j) => j.perso))].map(async (p) => {
        const im = new Image();
        im.src = portraitDe(p);
        await im.decode().catch(() => undefined);
        images.set(p, im);
      }),
    );
    const fin = issue.s;
    const temps = (t: number) => montre(partie.env.ou ? t / VITESSE : t);
    // (jouée seul, la partie se passe dans la ville dessinée : on la montre)
    const ville = partie.env.ou ? new Image() : null;
    if (ville) {
      ville.src = "/essai-chasse/ville.webp";
      await ville.decode().catch(() => undefined);
    }
    const taupe = partie.taupe;
    const faits = partie.tousLesFaits().filter((f) => !f.voix || partie.voix.has(f.voix));
    const { liste, total } = moments(faits, taupe, partie.dureeVoix, fin);
    const police = getComputedStyle(c).fontFamily;
    const ondes = new Map([...partie.voix].map(([id, o]) => [id, deMu(o)]));

    // (le film se garde en même temps qu'il se joue, si ce téléphone sait le faire)
    const sortie = ctx.createGain();
    sortie.connect(ctx.destination);
    let garde: MediaRecorder | null = null;
    const morceaux: Blob[] = [];
    if (!fichier && typeof MediaRecorder !== "undefined" && "captureStream" in c) {
      const type = ["video/mp4", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
      try {
        const son = ctx.createMediaStreamDestination();
        sortie.connect(son);
        garde = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...son.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 3_000_000 });
        garde.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
        garde.onstop = () => {
          const t = garde?.mimeType.split(";")[0] || "video/mp4";
          if (morceaux.length) setFichier(new File(morceaux, `la-chasse.${t.includes("mp4") ? "mp4" : "webm"}`, { type: t }));
        };
        garde.start(1000);
      } catch {
        garde = null;
      }
    }

    const portrait = (id: string, zoom: number) => {
      const im = images.get(partie.joueur(id)?.perso ?? "");
      if (!im?.naturalWidth) return;
      const e = Math.max(L / im.naturalWidth, H / im.naturalHeight) * zoom;
      g.drawImage(im, (L - im.naturalWidth * e) / 2, (H - im.naturalHeight * e) * 0.3, im.naturalWidth * e, im.naturalHeight * e);
    };
    const tete = (id: string, x: number, y: number, r: number, couleur: string) => {
      const im = images.get(partie.joueur(id)?.perso ?? "");
      g.save();
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = couleur;
      g.fill();
      g.beginPath();
      g.arc(x, y, r - 4, 0, 7);
      g.clip();
      if (im?.naturalWidth) {
        const e = (r * 2.9) / im.naturalWidth;
        g.drawImage(im, x - r * 1.45, y - im.naturalHeight * e * 0.35, im.naturalWidth * e, im.naturalHeight * e);
      }
      g.restore();
    };
    const legende = (haut: string, bas = "") => {
      const d = g.createLinearGradient(0, H - 380, 0, H);
      d.addColorStop(0, "rgba(10,5,18,0)");
      d.addColorStop(0.55, "rgba(10,5,18,.88)");
      d.addColorStop(1, "rgba(10,5,18,1)");
      g.fillStyle = d;
      g.fillRect(0, H - 380, L, 380);
      g.textAlign = "center";
      g.font = `800 42px ${police}`;
      const h = lignes(g, haut, L - 60);
      g.font = `700 34px ${police}`;
      const b = bas ? lignes(g, bas, L - 60) : [];
      let y = H - 50 - (h.length - 1) * 48 - b.length * 42;
      g.font = `800 42px ${police}`;
      g.fillStyle = "#fff";
      for (const l of h) {
        g.fillText(l, L / 2, y);
        y += 48;
      }
      g.font = `700 34px ${police}`;
      g.fillStyle = "#ffd23f";
      for (const l of b) {
        g.fillText(l, L / 2, y);
        y += 42;
      }
    };
    const nom = partie.nom;
    const couleurDe = (id: string) => (id === jeu.proie ? "#fff" : COULEURS[jeu.joueurs.findIndex((j) => j.id === id) % COULEURS.length]);
    // (au plus près de leurs chemins : sinon, une partie jouée autour d'une place tiendrait dans un coin)
    const large = Math.min(RAYON, Math.max(90, ...[...partie.bilans.values()].flatMap((b) => b.trace.map((p) => Math.hypot(p.x, p.y)))));
    const plan = (t: number) => {
      g.fillStyle = "#140a20";
      g.fillRect(0, 0, L, H);
      const e = (L * 0.4) / large;
      const C = 660;
      const ou = (p: Lieu): [number, number] => {
        if (!ville) return [L / 2 + p.x * e, H * 0.42 - p.y * e];
        const i = surImage(p);
        return [(L - C) / 2 + i.u * C, 60 + i.v * C];
      };
      const lueur = g.createRadialGradient(L / 2, H * 0.42, 0, L / 2, H * 0.42, L * 0.62);
      lueur.addColorStop(0, "#4b2a1a");
      lueur.addColorStop(1, "#140a20");
      g.fillStyle = lueur;
      g.fillRect(0, 0, L, H);
      if (ville?.naturalWidth) g.drawImage(ville, (L - C) / 2, 60, C, C);
      g.strokeStyle = "rgba(255,210,63,.7)";
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i <= 60; i++) g.lineTo(...ou({ x: rayonA(t) * Math.cos((i * Math.PI) / 30), y: rayonA(t) * Math.sin((i * Math.PI) / 30) }));
      g.stroke();
      const ordre = [...partie.bilans].sort(([x]) => (x === jeu.proie ? 1 : -1));
      for (const [id, b] of ordre) {
        g.strokeStyle = couleurDe(id);
        g.globalAlpha = id === jeu.proie ? 1 : 0.6;
        g.lineWidth = id === jeu.proie ? 7 : 4;
        g.lineJoin = g.lineCap = "round";
        g.beginPath();
        b.trace.filter((p) => p.t <= t).forEach((p, i) => (i ? g.lineTo(...ou(p)) : g.moveTo(...ou(p))));
        const la = a(b.trace, t);
        if (la) g.lineTo(...ou(la));
        g.stroke();
        g.globalAlpha = 1;
      }
      for (const [id, b] of ordre) {
        const la = a(b.trace, t);
        if (la) tete(id, ...ou(la), id === jeu.proie ? 40 : 31, couleurDe(id));
      }
      legende(temps(t), `${nom(jeu.proie)} contre ${jeu.joueurs.length - 1}`);
    };

    let fini = false;
    const debut = ctx.currentTime;
    const entendues = new Set<string>();
    const dessiner = () => {
      if (fini) return;
      const s = ctx.currentTime - debut;
      if (s >= total) return terminer();
      if (s < FILM_ENTREE) {
        plan(0);
        g.fillStyle = "rgba(20,10,32,.82)";
        g.fillRect(0, 0, L, H);
        const n = jeu.joueurs.length;
        jeu.joueurs.forEach((j, i) => tete(j.id, L / 2 + (i - (n - 1) / 2) * Math.min(128, (L - 60) / n), H * 0.4, Math.min(62, (L - 70) / n / 2), couleurDe(j.id)));
        legende(`${n} ${ville ? "Mini-moi" : "amis"}.${taupe ? " L’un d’eux ment." : " Une proie."}`, "La Chasse");
      } else if (s > total - FILM_SORTIE) {
        const revele = taupe && s < total - FILM_SORTIE / 2;
        const qui = revele ? taupe : (issue.par ?? jeu.proie);
        portrait(qui, 1.06);
        if (revele) legende(`La taupe, c’était ${nom(taupe)}`);
        else legende(issue.issue === "attrapee" ? `${nom(issue.par)} a trouvé ${nom(jeu.proie)}` : `${nom(jeu.proie)} leur a échappé`, `en ${temps(fin)}`);
      } else {
        const { t, moment: m } = tempsDuFilm(s, liste, total, fin);
        if (!m) plan(t);
        else {
          let force = 0;
          if (m.voix) {
            const o = ondes.get(m.voix);
            const i = Math.floor((s - m.a) * F_VOIX);
            if (o) for (let k = i; k < Math.min(o.length, i + 400); k++) force = Math.max(force, Math.abs(o[k]));
            if (!entendues.has(m.voix)) {
              entendues.add(m.voix);
              partie.jouer(m.voix, sortie);
            }
          }
          portrait(m.qui, 1.02 + force * 0.07);
          const x = nom(m.qui);
          if (m.genre === "dit") legende(m.bas ? `${x}, tout bas` : m.qui === taupe ? `${x} leur dit` : `${x}, à ${temps(m.t)}`, `« ${m.texte} »`);
          else if (m.genre === "voix") legende(m.bas ? `${x}, tout bas` : m.qui === taupe ? `Ce que ${x} leur a dit` : `${x}, à ${temps(m.t)}`, m.qui === taupe && !m.bas ? "Et c’était la taupe" : "");
          else if (m.genre === "phrase") legende(`${x} leur laisse un mot`, `« ${m.texte} »`);
          else if (m.genre === "accusation") legende(`${x} accuse ${nom(m.texte)}`, m.texte === taupe ? "Et c’était vrai" : `${nom(m.texte)} disait vrai`);
          else legende(`${x} court`, "Et toute la ville l’a vu");
        }
      }
      requestAnimationFrame(dessiner);
    };
    const terminer = () => {
      if (fini) return;
      fini = true;
      arret.current = null;
      if (garde && garde.state !== "inactive") garde.stop();
      window.setTimeout(() => sortie.disconnect(), 300);
      setJoue(false);
    };
    arret.current = terminer;
    dessiner();
  };

  const envoyer = async () => {
    if (!fichier) return;
    try {
      if (navigator.canShare?.({ files: [fichier] })) return await navigator.share({ files: [fichier], title: "La Chasse" });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    const u = URL.createObjectURL(fichier);
    const l = document.createElement("a");
    l.href = u;
    l.download = fichier.name;
    l.click();
    window.setTimeout(() => URL.revokeObjectURL(u), 10_000);
    setMot("Film enregistré sur ton téléphone.");
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative w-full max-w-[19rem] overflow-hidden rounded-3xl bg-[#1d1029]">
        {!joue && !fichier && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={portraitDe(partie.joueur(partie.issue?.par ?? partie.jeu?.proie)?.perso ?? "")} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <canvas ref={toile} width={L} height={H} className="block w-full" data-film={joue ? "joue" : fichier ? "pret" : "attend"} />
        {!joue && (
          <button type="button" onClick={() => void lancer()} data-voir-film className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/35 text-[17px] font-extrabold">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ffd23f] text-[#1b1028]">
              <Play size={28} fill="currentColor" aria-hidden />
            </span>
            {fichier ? "Revoir" : "Voir notre film"}
          </button>
        )}
      </div>
      {fichier && !joue && (
        <button type="button" onClick={() => void envoyer()} className="flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-[16px] font-extrabold text-[#1b1028]">
          <Share2 size={18} aria-hidden /> Envoyer le film
        </button>
      )}
      {mot && <p role="status" className="text-[14px] text-white/80">{mot}</p>}
    </div>
  );
}
