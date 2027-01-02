"use client";

/**
 * 🌃 LA VILLE VUE DU CIEL, quand on joue seul : on touche une rue, son Mini-moi y va. On voit ce qu'on verrait dehors : ceux qui sont
 * tout près, et ce que les règles montrent sur le téléphone.
 */
import { useEffect, useRef } from "react";
import * as R from "@/lib/direct/chasse";
import { dansLaRue, depuisImage, enLieu, surImage } from "@/lib/direct/chasse-ville";
import type { Partie } from "./moteur";
import { VITESSE, type Seul } from "./seul";

/** À cette distance, on se voit de ses propres yeux. */
const YEUX = 45;
const IMAGES: Record<string, number> = { aurelia: 8, kilian: 8, elodie: 12, fabiano: 8, jean: 8 };
const LARGE = 110;
const HAUT = 215;

export function Ville({ seul, p }: { seul: Seul; p: Partie }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const cadre = useRef({ x: 0, y: 0, k: 1 });

  useEffect(() => {
    const c = toile.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const charge = (src: string) => Object.assign(new Image(), { src });
    const ville = charge("/essai-chasse/ville.webp");
    const marche = new Map(Object.keys(IMAGES).map((n) => [n, charge(`/essai-chasse/${n}-marche.webp`)]));
    const police = getComputedStyle(c).fontFamily;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let avant = performance.now();
    let clair = 1;
    const cam = { x: 0, y: 0, pret: false };
    const pas = new Map<string, number>();

    const rond = (x: number, y: number, l: number, h: number, r: number) => {
      g.beginPath();
      g.roundRect(x, y, l, h, r);
    };
    const dessiner = (t: number) => {
      raf = requestAnimationFrame(dessiner);
      const dt = Math.min(0.1, (t - avant) / 1000);
      avant = t;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const L = c.clientWidth;
      const H = c.clientHeight;
      if (!L || !H) return;
      if (c.width !== Math.round(L * dpr) || c.height !== Math.round(H * dpr)) {
        c.width = Math.round(L * dpr);
        c.height = Math.round(H * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = p.temps();
      const K = Math.max(L * 1.02, H * 1.35, 1250);
      const moi = seul.monCorps;
      const ou = surImage(moi.lieu);
      const vise = { x: Math.min(0, Math.max(L - K, L / 2 - ou.u * K)), y: Math.min(H * 0.1, Math.max(H * 0.72 - K, H * 0.46 - ou.v * K)) };
      const suit = cam.pret && !calme ? Math.min(1, dt * 3.2) : 1;
      cam.x += (vise.x - cam.x) * suit;
      cam.y += (vise.y - cam.y) * suit;
      cam.pret = true;
      cadre.current = { x: cam.x, y: cam.y, k: K };
      const pt = (l: R.Lieu): [number, number, number] => {
        const i = surImage(l);
        return [cam.x + i.u * K, cam.y + i.v * K, i.e];
      };
      const allume = R.villeAllumee(s) || p.onMeVoit !== null;
      clair += ((allume ? 1 : p.eteints ? 0.22 : 0.62) - clair) * Math.min(1, dt * 4);
      g.fillStyle = "#07040c";
      g.fillRect(0, 0, L, H);
      if (ville.complete && ville.naturalWidth) {
        g.globalAlpha = clair;
        g.drawImage(ville, cam.x, cam.y, K, K);
        g.globalAlpha = 1;
      }

      // le terrain : tout ce qui est dehors s'assombrit
      const r = R.rayonA(s);
      const bord = new Path2D();
      for (let i = 0; i <= 72; i++) {
        const [x, y] = pt({ x: r * Math.cos((i * Math.PI) / 36), y: r * Math.sin((i * Math.PI) / 36) });
        if (i) bord.lineTo(x, y);
        else bord.moveTo(x, y);
      }
      const dehors = new Path2D();
      dehors.rect(0, 0, L, H);
      dehors.addPath(bord);
      g.fillStyle = "rgba(40,4,30,.6)";
      g.fill(dehors, "evenodd");
      g.strokeStyle = "#ffd23f";
      g.lineWidth = 4;
      g.shadowColor = "#ff9d2e";
      g.shadowBlur = 16;
      g.stroke(bord);
      g.shadowBlur = 0;

      // mon chemin
      if (moi.suite.length) {
        g.setLineDash([1, 11]);
        g.lineCap = "round";
        g.lineWidth = 6;
        g.strokeStyle = "#fff";
        g.beginPath();
        g.moveTo(...(pt(moi.lieu).slice(0, 2) as [number, number]));
        for (const q of moi.suite) g.lineTo(...(pt(enLieu(q)).slice(0, 2) as [number, number]));
        g.stroke();
        g.setLineDash([]);
      }
      // mes phrases par terre
      if (p.role === "proie")
        for (const ph of p.phrases) {
          const [x, y] = pt(ph);
          g.font = `800 15px ${police}`;
          g.textAlign = "center";
          g.lineWidth = 4;
          g.strokeStyle = "#07040c";
          g.strokeText(ph.texte, x, y);
          g.fillStyle = ph.lue.length ? "#ffd23f" : "#fff";
          g.fillText(ph.texte, x, y);
        }

      // ceux qu'on voit
      const vus: { id: string; l: R.Lieu; fantome: number; marche: boolean }[] = [];
      for (const [id, m] of seul.corps) {
        const moiMeme = id === p.moi.id;
        const proche = R.ecart(m.lieu, moi.lieu) <= YEUX && s >= R.AVANCE;
        const a = p.autres.get(id);
        const regle = p.role === "proie" ? Boolean(a && (a.court || R.villeAllumee(s))) : id !== p.jeu?.proie && !p.eteints;
        if (moiMeme || proche || regle) vus.push({ id, l: m.lieu, fantome: 1, marche: m.suite.length > 0 && (s >= R.AVANCE || id === p.jeu?.proie) });
        else if (id === p.jeu?.proie && p.vueProie && !p.eteints) {
          const age = (p.la - p.vueProie.le) / 1000;
          if (age < 90) vus.push({ id, l: p.vueProie, fantome: age < 4 ? 1 : 0.75 - age / 150, marche: age < 4 });
        }
      }
      vus.sort((x, y) => y.l.y - x.l.y);
      for (const v of vus) {
        const [x, y, e] = pt(v.l);
        const perso = p.joueur(v.id)?.perso ?? p.moi.perso;
        const n = IMAGES[perso] ?? 8;
        const im = marche.get(perso);
        const h = 92 * e;
        const l = (h * LARGE) / HAUT;
        const m = seul.corps.get(v.id);
        if (v.marche && !seul.pause) pas.set(v.id, (pas.get(v.id) ?? 0) + dt * 9 * Math.min(1.6, (m?.allure ?? 1.5) / 1.5));
        const i = v.marche ? Math.floor(pas.get(v.id) ?? 0) % n : 0;
        const proie = v.id === p.jeu?.proie;
        const moiMeme = v.id === p.moi.id;
        g.fillStyle = "rgba(0,0,0,.5)";
        g.beginPath();
        g.ellipse(x, y, l * 0.42, l * 0.17, 0, 0, 7);
        g.fill();
        if (moiMeme || proie) {
          const bat = calme ? 0.5 : (t / 900) % 1;
          g.strokeStyle = proie && !moiMeme ? "#ff4d6d" : "#fff";
          g.lineWidth = 3;
          g.globalAlpha = (1 - bat) * v.fantome;
          g.beginPath();
          g.ellipse(x, y, l * (0.45 + bat * 0.7), l * (0.2 + bat * 0.3), 0, 0, 7);
          g.stroke();
        }
        g.globalAlpha = v.fantome;
        if (im?.complete && im.naturalWidth) g.drawImage(im, i * LARGE, 0, LARGE, HAUT, x - l / 2, y - h + 3, l, h);
        const nom = moiMeme ? "Toi" : p.nom(v.id);
        g.font = `800 13px ${police}`;
        g.textAlign = "center";
        const ln = g.measureText(nom).width + 16;
        g.fillStyle = proie ? "#ff4d6d" : moiMeme ? "#fff" : "#ffd23f";
        rond(x - ln / 2, y + 7, ln, 20, 10);
        g.fill();
        g.fillStyle = proie ? "#fff" : "#1b1028";
        g.fillText(nom, x, y + 21.5);
        g.globalAlpha = 1;
        // ce qu'il vient de dire
        const b = p.bulles.get(v.id);
        if (b && (p.la - b.le) / 1000 < 5 * VITESSE) {
          g.font = `800 15px ${police}`;
          const mots = b.texte.split(" ");
          const lignes = [""];
          for (const mot of mots) {
            const d = lignes[lignes.length - 1];
            if (!d || g.measureText(`${d} ${mot}`).width < 150) lignes[lignes.length - 1] = d ? `${d} ${mot}` : mot;
            else lignes.push(mot);
          }
          const lb = Math.max(...lignes.map((q) => g.measureText(q).width)) + 24;
          const hb = lignes.length * 19 + 15;
          const bx = Math.max(8, Math.min(L - lb - 8, x - lb / 2));
          const by = y - h - hb - 8;
          g.fillStyle = b.bas ? "#6b3fd1" : "#fff";
          rond(bx, by, lb, hb, 15);
          g.fill();
          g.beginPath();
          g.moveTo(x - 7, by + hb - 1);
          g.lineTo(x + 7, by + hb - 1);
          g.lineTo(x, by + hb + 9);
          g.fill();
          g.fillStyle = b.bas ? "#fff" : "#1b1028";
          lignes.forEach((q, k) => g.fillText(q, bx + lb / 2, by + 21 + k * 19));
        }
      }
    };
    raf = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(raf);
  }, [seul, p]);

  return (
    <canvas
      ref={toile}
      className="absolute inset-0 h-full w-full cursor-pointer"
      style={{ touchAction: "none" }}
      role="img"
      aria-label="La ville vue du ciel. Touche une rue pour y aller."
      data-ville
      onPointerDown={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        const { x, y, k } = cadre.current;
        seul.aller(dansLaRue(depuisImage((e.clientX - b.left - x) / k, (e.clientY - b.top - y) / k)));
      }}
    />
  );
}
