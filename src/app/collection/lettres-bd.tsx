"use client";
/**
 * 💬 (lot AD2 de `docs/univers/ange-demon.md`, maquette validée le 17 décembre 2026 :
 * https://claude.ai/artifact/2W8vpJLnXvyTvf49VmK3tH) LA BOUCHE BD : les lettres sortent une à une d'un point (la bouche
 * grande ouverte, figée, du rush « bouche ouverte »), partent dans tous les sens, puis se rangent dans une bulle BD qui
 * reste. Jamais de voix : les mots sont écrits. Dessiné par le téléphone (rien à payer), le même geste que la bulle de
 * l'essai `essai-ange-demon/essai.tsx`, mais en éléments de la page pour se poser sur n'importe quel écran.
 *
 * Le parent est en `position: relative|absolute` ; `bouche` est donnée dans son repère, en pixels.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type CoteBD = "ange" | "demon";
const doux = (k: number) => k * k * (3 - 2 * k);
const PAS = 0.045; // (une lettre toutes les 45 ms)
const VOL = 1.1; // (le vol d'une lettre : sortie puis rangement)
const LARGEUR_MAX = 210;
const LIGNE = 30;

type Lettre = { c: string; fx: number; fy: number; sx: number; sy: number; rot: number };
type Mise = { lettres: Lettre[]; x: number; y: number; w: number; h: number; queue: number };

/** Range le texte dans une bulle au-dessus de la bouche, et donne à chaque lettre un point d'envol au hasard. */
function miseEnPage(texte: string, bouche: { x: number; y: number }, largeurParent: number, mesurer: (t: string) => number, libre = false): Mise {
  const lignes: string[] = [];
  let l = "";
  for (const m of texte.split(/\s+/).filter(Boolean)) {
    const essai = l ? `${l} ${m}` : m;
    if (mesurer(essai) > LARGEUR_MAX && l) {
      lignes.push(l);
      l = m;
    } else l = essai;
  }
  if (l) lignes.push(l);
  const w = Math.max(40, ...lignes.map(mesurer)) + 34;
  const h = lignes.length * LIGNE + 20;
  // (« libre » : le parent est étroit, la bulle le dépasse, centrée sur la bouche)
  const x = libre ? bouche.x - w / 2 : Math.min(largeurParent - w - 6, Math.max(6, bouche.x - w / 2));
  const y = bouche.y - h - 46;
  const lettres: Lettre[] = [];
  lignes.forEach((li, j) => {
    let cx = x + (w - mesurer(li)) / 2;
    for (const c of li) {
      lettres.push({ c, fx: cx, fy: y + 10 + LIGNE * j, sx: bouche.x + (Math.random() - 0.5) * 300, sy: bouche.y - 30 - Math.random() * 200, rot: (Math.random() - 0.5) * 120 });
      cx += mesurer(c === " " ? "\u00a0" : c);
    }
  });
  return { lettres, x, y, w, h, queue: Math.min(w - 30, Math.max(14, bouche.x - x - 11)) };
}

export function LettresBD({ texte, cote, bouche, largeurParent, libre = false }: { texte: string; cote: CoteBD; bouche: { x: number; y: number }; largeurParent: number; libre?: boolean }) {
  const mesure = useRef<HTMLSpanElement>(null);
  const lettresRef = useRef<(HTMLSpanElement | null)[]>([]);
  const [mise, setMise] = useState<Mise | null>(null);
  const [bulleVue, setBulleVue] = useState(false);
  useLayoutEffect(() => {
    const m = mesure.current;
    if (!m) return;
    const mesurer = (t: string) => {
      m.textContent = t;
      return m.getBoundingClientRect().width;
    };
    setMise(miseEnPage(texte.toUpperCase(), bouche, largeurParent, mesurer, libre));
    // (une seule mise en page par cri : la bouche ne bouge pas pendant qu'il crie)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texte]);
  useEffect(() => {
    if (!mise) return;
    const calme = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const n = mise.lettres.length;
    const fin = 0.12 + n * PAS + VOL;
    const poser = (i: number, X: number, Y: number, R: number, E: number, o: number) => {
      const el = lettresRef.current[i];
      if (!el) return;
      el.style.opacity = String(o);
      el.style.transform = `translate(${X}px,${Y}px) rotate(${R}deg) scale(${E})`;
    };
    if (calme) {
      mise.lettres.forEach((L, i) => poser(i, L.fx, L.fy, 0, 1, 1));
      const t = window.setTimeout(() => setBulleVue(true), 0);
      return () => window.clearTimeout(t);
    }
    const debut = performance.now();
    let raf = 0;
    const image = (t: number) => {
      const s = (t - debut) / 1000;
      mise.lettres.forEach((L, i) => {
        const k = (s - 0.12 - i * PAS) / VOL;
        if (k <= 0) return poser(i, mise.lettres[i].sx, mise.lettres[i].sy, 0, 0.3, 0);
        if (k < 0.45) {
          const q = doux(k / 0.45);
          return poser(i, bouche.x + (L.sx - bouche.x) * q, bouche.y + (L.sy - bouche.y) * q, L.rot * q, 0.3 + q * 1.5, 1);
        }
        if (k < 1) {
          const q = doux((k - 0.45) / 0.55);
          return poser(i, L.sx + (L.fx - L.sx) * q, L.sy + (L.fy - L.sy) * q, L.rot * (1 - q), 1.8 - q * 0.8, 1);
        }
        poser(i, L.fx, L.fy, 0, 1, 1);
      });
      if (s > fin - 0.35) setBulleVue(true);
      if (s < fin + 0.2) raf = requestAnimationFrame(image);
    };
    raf = requestAnimationFrame(image);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mise]);
  return (
    <span className={`lbd ${cote}`} data-lettres-bd={cote} aria-label={texte} role="img">
      <span ref={mesure} className="lbd-l lbd-mesure" aria-hidden="true" />
      {mise && (
        <>
          <span className={`lbd-bulle${bulleVue ? " vue" : ""}`} data-bulle-bd={bulleVue ? "1" : undefined} aria-hidden="true" style={{ left: mise.x, top: mise.y, width: mise.w, height: mise.h, ["--queue" as string]: `${mise.queue}px` }} />
          {mise.lettres.map((L, i) => (
            <span
              key={i}
              ref={(el) => {
                lettresRef.current[i] = el;
              }}
              className="lbd-l"
              aria-hidden="true"
              style={{ opacity: 0 }}
            >
              {L.c}
            </span>
          ))}
        </>
      )}
      <style>{CSS_LETTRES_BD}</style>
    </span>
  );
}

/** (la durée du cri, en ms : les lettres puis la bulle) */
export const dureeDuCri = (texte: string) => Math.round((0.12 + texte.length * PAS + VOL + 0.3) * 1000);

const CSS_LETTRES_BD = `
.lbd{position:absolute;inset:0;pointer-events:none;z-index:4;overflow:visible}
.lbd-l{position:absolute;left:0;top:0;font:900 26px/1 Bangers,Impact,"Arial Black",system-ui,sans-serif;white-space:pre;will-change:transform;color:#16090f}
.lbd.ange .lbd-l{color:#7a5600}.lbd.demon .lbd-l{color:#a3001a}
.lbd-mesure{visibility:hidden}
.lbd-bulle{position:absolute;background:#fff;border:4px solid #16090f;border-radius:20px;box-shadow:5px 6px 0 #16090f;opacity:0;transform:scale(.6);transition:opacity .25s,transform .3s cubic-bezier(.2,1.6,.4,1)}
.lbd-bulle.vue{opacity:1;transform:none}
.lbd-bulle::after{content:"";position:absolute;bottom:-14px;left:var(--queue);width:22px;height:22px;background:#fff;border-right:4px solid #16090f;border-bottom:4px solid #16090f;transform:rotate(45deg)}
`;

/**
 * 💬 Le cri d'un personnage posé dans `parent` : la bouche est prise sur `fig` (au milieu, au tiers haut : le rush
 * « bouche ouverte » est cadré en pied), au moment où le cri commence.
 */
export function CriBD({ parent, fig, texte, cote, hauteurBouche = 0.3 }: { parent: React.RefObject<HTMLElement | null>; fig: React.RefObject<HTMLElement | null>; texte: string; cote: CoteBD; hauteurBouche?: number }) {
  const [place, setPlace] = useState<{ bouche: { x: number; y: number }; largeur: number } | null>(null);
  useLayoutEffect(() => {
    const p = parent.current?.getBoundingClientRect();
    const f = fig.current?.getBoundingClientRect();
    if (!p || !f) return;
    setPlace({ bouche: { x: f.left - p.left + f.width / 2, y: f.top - p.top + f.height * hauteurBouche }, largeur: p.width });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texte]);
  return place ? <LettresBD texte={texte} cote={cote} bouche={place.bouche} largeurParent={place.largeur} /> : null;
}
