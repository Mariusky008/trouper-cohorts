/**
 * 🎬 LE PLATEAU DE LA SCÈNE DU JOUR (lot SM1, `docs/univers/scene-du-jour.md` § 7 ; la maquette v3 validée le
 * 10 décembre 2026 : https://claude.ai/artifact/UnzWfM4ahNrZtwm1YSgs5y).
 *
 * Une scène n'est plus « sa figurine devant un fond, un objet dans un coin » : c'est une situation. Trois plans (le fond,
 * sa figurine, le premier plan qui passe devant elle), une lumière, et l'HUMEUR QUI TRANSFORME TOUT : sa couleur, ses
 * particules, le mouvement de la figurine et de la caméra. Chaque univers a ses petites aventures (`DECORS_SCENE`,
 * « Touche : autre surprise »). La figurine est éclairée par sa scène : un liseré de lumière, une ombre au sol (un halo
 * quand elle flotte), une traînée qui suit ses mouvements, la poussière quand elle retombe.
 *
 * Tout est dessiné ici, en SVG et en CSS : rien à fabriquer, rien à calculer sur le serveur. Sa figurine est l'image
 * qu'elle a déjà (assise dans son fauteuil, avec la tête de son humeur) ; les poses de scène viendront au lot SM2.
 *
 * Les tirages au hasard (où tombent les confettis…) suivent une graine : la même scène se joue pareil chez ses amis.
 */

type Humeur = { rim: string; grade: string; go: number; cam: string; m: string };
const HUMEURS: Record<string, Humeur> = {
  joie: { rim: "#ffd27a", grade: "#ffb547", go: 0.16, cam: "", m: "rebond" },
  rire: { rim: "#ffd1ea", grade: "#ff7ac0", go: 0.14, cam: "cam-bounce", m: "fou" },
  euphorie: { rim: "#ffffff", grade: "#b06bff", go: 0.12, cam: "cam-pulse", m: "saut" },
  // (😐 12/12 « Normal » : la lumière du jour, rien ne s'agite)
  normal: { rim: "#e8eef7", grade: "#8fa3bf", go: 0.1, cam: "cam-drift", m: "balance" },
  amour: { rim: "#ff7ab0", grade: "#ff3d8a", go: 0.42, cam: "cam-drift", m: "balance" },
  grimace: { rim: "#e6ff6a", grade: "#b6ff3c", go: 0.16, cam: "", m: "penche" },
  tete: { rim: "#9fb3d9", grade: "#4a5a7a", go: 0.45, cam: "", m: "affale" },
  tristesse: { rim: "#9fd0ff", grade: "#2b5a9c", go: 0.5, cam: "", m: "affale" },
  colere: { rim: "#ff5a3d", grade: "#ff2a2a", go: 0.34, cam: "cam-shake", m: "tremble" },
};
const humeurDe = (k: string) => HUMEURS[k] ?? HUMEURS.joie;

/** Un tirage au hasard qui suit une graine (mulberry32). */
function hasard(graine: string) {
  let a = 2166136261;
  for (let i = 0; i < graine.length; i++) a = Math.imul(a ^ graine.charCodeAt(i), 16777619);
  return (min: number, max: number) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return min + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min);
  };
}
const rep = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
const attr = (t: string) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const C4 = ["#ff2e9a", "#ffb547", "#7fd0ff", "#2bb673", "#fff"];

// ─── les décors, en trois plans ──────────────────────────────────────────────────────────────────────────────────
type Decor = { fond: string; devant: string; sol: number; lum: string };
function decor(u: string, id: string): Decor {
  switch (u) {
    case "bureau":
      return {
        fond: `<defs><linearGradient id="bu${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3550"/><stop offset="1" stop-color="#1a2034"/></linearGradient></defs>
<rect width="360" height="440" fill="url(#bu${id})"/><rect x="200" y="40" width="130" height="110" rx="6" fill="#0e1424"/><g fill="#ffd27a" opacity=".8">${rep(8, (i) => `<rect class="scp-scint" style="--d:${3 + (i % 3)}s;--r:${i * 0.4}s" x="${210 + (i % 4) * 28}" y="${70 + Math.floor(i / 4) * 36}" width="9" height="12"/>`)}</g><rect x="200" y="40" width="130" height="110" rx="6" fill="none" stroke="#3c4868" stroke-width="6"/>
<rect x="30" y="70" width="110" height="8" rx="3" fill="#4a3a2c"/><rect x="40" y="46" width="14" height="24" fill="#b3264f"/><rect x="56" y="40" width="12" height="30" fill="#3a6ea8"/><rect x="70" y="50" width="16" height="20" fill="#ffb547"/><circle cx="118" cy="58" r="12" fill="#2bb673"/>`,
        devant: `<path d="M0 300 H360 V440 H0 Z" fill="#6b4a33"/><rect x="0" y="292" width="360" height="16" fill="#8a6142"/>
<g transform="translate(236 222)"><path d="M0 70 L14 0 H104 L96 70 Z" fill="#c9ccd4"/><path class="scp-ecran" d="M8 64 L20 8 H98 L90 64 Z" fill="#7fd0ff"/><rect x="-10" y="68" width="120" height="8" rx="3" fill="#a9adb6"/></g>
<g transform="translate(66 262)"><rect x="0" y="0" width="30" height="32" rx="5" fill="#f5ece4"/><path d="M30 8 q14 0 14 10 q0 10 -14 10" stroke="#f5ece4" stroke-width="5" fill="none"/><rect x="3" y="3" width="24" height="6" fill="#4a2a18"/>
<path class="scp-vapeur" d="M10 -4 q-6 -10 0 -20 q6 -10 0 -20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path class="scp-vapeur" style="--r:1.3s" d="M20 -4 q-6 -10 0 -20 q6 -10 0 -20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>
<g transform="translate(16 200)"><rect x="18" y="0" width="5" height="96" fill="#333"/><path d="M0 0 L40 0 L30 -26 L10 -26 Z" fill="#ffb547"/><path d="M2 2 L-30 100 L70 100 L38 2 Z" fill="#ffd98a" opacity=".16"/></g>`,
        sol: 330,
        lum: "#ffd98a",
      };
    case "couette":
      return {
        fond: `<defs><linearGradient id="co${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2348"/><stop offset="1" stop-color="#2d2a55"/></linearGradient></defs>
<rect width="360" height="440" fill="url(#co${id})"/><rect x="40" y="40" width="110" height="120" rx="8" fill="#0d1230"/><circle cx="100" cy="86" r="22" fill="#fff4c8"/><circle cx="110" cy="80" r="20" fill="#0d1230"/>${rep(5, (i) => `<circle class="scp-scint" style="--r:${i * 0.5}s" cx="${55 + i * 20}" cy="${130 - (i % 2) * 30}" r="1.8" fill="#fff"/>`)}<rect x="40" y="40" width="110" height="120" rx="8" fill="none" stroke="#3a3f6e" stroke-width="6"/>
<path d="M30 200 Q180 150 330 200 V300 H30 Z" fill="#6a4a7a"/><rect x="70" y="236" width="220" height="70" rx="34" fill="#f2ecf7"/>
<g transform="translate(316 170)"><rect x="-4" y="20" width="8" height="70" fill="#444"/><path d="M-22 22 L22 22 L14 0 L-14 0 Z" fill="#ffcf7a"/><circle cx="0" cy="40" r="60" fill="#ffcf7a" opacity=".12"/></g>`,
        devant: `<path d="M-10 312 Q60 292 120 304 Q200 322 260 302 Q330 287 370 308 V440 H-10 Z" fill="#ff8fb8"/><path d="M-10 328 Q80 310 160 326 Q250 342 370 322" stroke="#ffb3cf" stroke-width="10" fill="none"/>${rep(7, (i) => `<circle cx="${20 + i * 52}" cy="${380 + (i % 2) * 26}" r="9" fill="#fff" opacity=".5"/>`)}
<g transform="translate(262 330) rotate(-12)"><rect width="40" height="66" rx="8" fill="#111"/><rect x="4" y="6" width="32" height="52" rx="4" fill="#8fd3ff" class="scp-scint" style="--d:3s"/></g>`,
        sol: 320,
        lum: "#ffcf7a",
      };
    case "parc":
      return {
        fond: `<defs><linearGradient id="pa${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fc3ff"/><stop offset="1" stop-color="#d9f1ff"/></linearGradient></defs>
<rect width="360" height="440" fill="url(#pa${id})"/><g class="scp-tourne" style="--d:40s;transform-origin:290px 70px">${rep(8, (i) => `<rect x="288" y="10" width="4" height="22" rx="2" fill="#ffe08a" transform="rotate(${i * 45} 290 70)"/>`)}</g><circle cx="290" cy="70" r="28" fill="#ffd34d"/>
<g class="scp-derive" style="--d:38s"><ellipse cx="60" cy="70" rx="40" ry="14" fill="#fff"/><ellipse cx="80" cy="60" rx="24" ry="14" fill="#fff"/></g>
<path d="M0 250 Q90 200 180 240 T360 230 V440 H0 Z" fill="#7cc46a"/><path d="M0 290 Q120 260 240 290 T360 280 V440 H0 Z" fill="#5fae55"/>
<g transform="translate(20 150)"><rect x="18" y="60" width="12" height="70" fill="#7a5235"/><circle cx="24" cy="50" r="38" fill="#3f9a4a"/><circle cx="6" cy="66" r="24" fill="#4cae57"/></g>
<g transform="translate(320 170)"><rect x="-6" y="40" width="10" height="60" fill="#7a5235"/><circle cx="0" cy="34" r="30" fill="#3f9a4a"/></g>`,
        devant: `<path d="M0 370 Q60 350 120 366 T240 360 T360 362 V440 H0 Z" fill="#4a9a46"/>${rep(9, (i) => `<path d="M${10 + i * 42} 382 l4 -16 l4 16" fill="#3d8a3b"/>`)}<circle cx="50" cy="392" r="6" fill="#fff"/><circle cx="50" cy="392" r="2.5" fill="#ffd34d"/><circle cx="310" cy="402" r="6" fill="#ff9ad0"/>`,
        sol: 352,
        lum: "#ffe08a",
      };
    case "nuit":
      return {
        fond: `<defs><radialGradient id="et${id}" cx=".5" cy=".5" r=".8"><stop offset="0" stop-color="#3b1f6e"/><stop offset="1" stop-color="#07061a"/></radialGradient></defs>
<rect width="360" height="440" fill="url(#et${id})"/>${rep(40, (i) => `<circle class="scp-scint" style="--d:${1.5 + (i % 5) * 0.6}s;--r:${(i % 7) * 0.3}s" cx="${(i * 83) % 360}" cy="${(i * 137) % 440}" r="${0.8 + (i % 3) * 0.7}" fill="#fff"/>`)}
<circle cx="56" cy="80" r="30" fill="#ff9a5a"/><ellipse cx="56" cy="80" rx="50" ry="10" fill="none" stroke="#ffd2a8" stroke-width="4" transform="rotate(-18 56 80)"/>
<path d="M304 36 a26 26 0 1 0 22 40 a20 20 0 1 1 -22 -40" fill="#fff6d0"/>
<path class="scp-gag scp-filante" d="M0 40 l70 -3 l-70 7z" fill="#fff"/>
<g class="scp-tourne" style="--d:9s;transform-origin:180px 200px"><circle cx="180" cy="40" r="13" fill="#7fd0ff"/></g>`,
        devant: "",
        sol: 320,
        lum: "#b08bff",
      };
    case "fete":
      return {
        fond: `<defs><linearGradient id="fe${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0b2e"/><stop offset="1" stop-color="#3a0f3f"/></linearGradient></defs>
<rect width="360" height="440" fill="url(#fe${id})"/><path d="M0 30 Q90 70 180 30 T360 30" stroke="#ffb547" stroke-width="2" fill="none"/>${rep(8, (i) => `<path d="M${20 + i * 44} ${42 + Math.round(Math.sin(i) * 10)} l10 18 l10 -18 z" fill="${C4[i % 4]}"/>`)}
<path class="scp-balaye" d="M70 0 L20 440 L130 440 Z" fill="#ff2e9a" opacity=".22"/><path class="scp-balaye" style="animation-delay:-1.5s" d="M290 0 L230 440 L340 440 Z" fill="#7fd0ff" opacity=".22"/>
<g class="scp-tourne" style="--d:6s;transform-origin:180px 74px"><circle cx="180" cy="74" r="20" fill="#cfd3de"/>${rep(4, (i) => `<rect x="${168 + i * 6}" y="58" width="4" height="32" fill="#fff" opacity=".6"/>`)}</g><rect x="179" y="0" width="2" height="54" fill="#999"/>
<rect x="40" y="326" width="280" height="22" rx="6" fill="#2a1030"/>`,
        devant: `<rect x="0" y="384" width="360" height="56" fill="#14081c"/>${rep(6, (i) => `<circle class="scp-flash" style="animation-delay:${(i * 0.23).toFixed(2)}s" cx="${30 + i * 60}" cy="396" r="6" fill="${C4[i % 3]}"/>`)}`,
        sol: 330,
        lum: "#ff7ad0",
      };
    case "plage":
      return {
        fond: `<defs><linearGradient id="pl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a6a"/><stop offset=".55" stop-color="#ffd9a0"/></linearGradient></defs>
<rect width="360" height="440" fill="url(#pl${id})"/><circle cx="260" cy="196" r="46" fill="#fff2b0"/><rect x="0" y="200" width="360" height="90" fill="#2f8fc9"/><g class="scp-vague">${rep(6, (i) => `<path d="M${i * 80 - 40} ${228 + (i % 2) * 22} q20 -10 40 0 t40 0" stroke="#bfe6ff" stroke-width="4" fill="none"/>`)}</g>
<rect x="0" y="280" width="360" height="160" fill="#f2d39a"/>
<g transform="translate(30 180)"><path d="M8 110 q6 -60 -6 -110" stroke="#7a5235" stroke-width="8" fill="none"/>${rep(5, (i) => `<path d="M2 0 q${-40 + i * 20} ${-10 + Math.abs(i - 2) * 8} ${-60 + i * 30} ${20 + Math.abs(i - 2) * 10}" stroke="#2f8f4a" stroke-width="9" fill="none" stroke-linecap="round"/>`)}</g>`,
        devant: `<path d="M0 384 Q120 370 240 384 T360 382 V440 H0 Z" fill="#e8c482"/><g transform="translate(290 366)"><path d="M0 0 h26 l-4 -20 h-18z" fill="#ff5a3d"/><rect x="2" y="-4" width="22" height="4" fill="#ffd34d"/></g><circle cx="60" cy="404" r="7" fill="#fff"/>`,
        sol: 360,
        lum: "#ffb37a",
      };
    case "cuisine":
      return {
        fond: `<rect width="360" height="440" fill="#f3e6d6"/>${rep(48, (i) => `<rect x="${(i % 8) * 46}" y="${30 + Math.floor(i / 8) * 30}" width="44" height="28" fill="${i % 2 ? "#e9f4f2" : "#d9ecea"}"/>`)}
<rect x="12" y="40" width="110" height="60" rx="6" fill="#c08a5a"/><rect x="238" y="40" width="110" height="60" rx="6" fill="#c08a5a"/>${rep(4, (i) => `<path d="M${30 + i * 24} 110 v26" stroke="#888" stroke-width="3"/><circle cx="${30 + i * 24}" cy="140" r="7" fill="${["#ff5a3d", "#ffb547", "#2bb673", "#7fd0ff"][i]}"/>`)}`,
        devant: `<rect x="0" y="300" width="360" height="140" fill="#9a6a43"/><rect x="0" y="292" width="360" height="14" fill="#e8e1d8"/><g transform="translate(236 272)"><ellipse cx="40" cy="20" rx="40" ry="10" fill="#333"/><rect x="76" y="16" width="56" height="7" rx="3" fill="#333"/><path class="scp-vapeur" d="M30 10 q-6 -10 0 -20 q6 -10 0 -20" stroke="#fff" stroke-width="4" fill="none"/><path class="scp-vapeur" style="--r:1s" d="M50 10 q-6 -10 0 -20 q6 -10 0 -20" stroke="#fff" stroke-width="4" fill="none"/></g>`,
        sol: 330,
        lum: "#ffe0b0",
      };
    default:
      return {
        fond: `<defs><linearGradient id="pi${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a5e"/><stop offset="1" stop-color="#3e2a44"/></linearGradient></defs>
<rect width="360" height="440" fill="url(#pi${id})"/><rect x="0" y="300" width="360" height="140" fill="#e7d9ee"/><rect x="236" y="60" width="96" height="120" rx="6" fill="#ffd9a8" opacity=".55"/><rect x="236" y="60" width="96" height="120" rx="6" fill="none" stroke="#7a587e" stroke-width="6"/><rect x="282" y="60" width="4" height="120" fill="#7a587e"/>
<g transform="translate(16 210)"><rect x="10" y="60" width="40" height="36" rx="6" fill="#c07a4a"/><path d="M30 60 q-30 -40 -10 -70 M30 60 q10 -50 30 -60 M30 60 q-4 -30 0 -60" stroke="#3f9a4a" stroke-width="9" fill="none" stroke-linecap="round"/></g>`,
        devant: "",
        sol: 350,
        lum: "#ffd9a8",
      };
  }
}

// ─── les aventures (la scène de base, puis les surprises), avec la figurine qu'elle a ──────────────────────────────
/** Où est sa figurine (assise dans son fauteuil), dans le cadre 360 × 440 : son cadre, son mouvement, et ce qui l'entoure. */
type Aventure = { x: number; bas: number; h: number; m: string; vol?: boolean; ombre?: boolean; back?: string; front?: string; sansDevant?: boolean; porteDevant?: boolean };
const CHAT = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 18 q10 -26 24 -8 q14 -18 26 6 q16 0 18 -10 l4 12 l-8 8 h-60 z" fill="#1b1b1b"/><path d="M14 4 l4 -10 l5 9 M30 4 l5 -10 l4 10" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="3"/><circle cx="20" cy="10" r="2" fill="#ffd34d"/><circle cx="32" cy="10" r="2" fill="#ffd34d"/></g>`;
const PIGEON = (x: number, y: number, f = false) =>
  `<g transform="translate(${x} ${y}) scale(${f ? -1 : 1} 1)"><ellipse cx="0" cy="0" rx="14" ry="10" fill="#8e95a3"/><circle cx="11" cy="-8" r="6" fill="#7a8190"/><path d="M16 -8 l6 2 l-6 2z" fill="#e2a23a"/><path d="M-14 -2 l-10 -4 l2 8z" fill="#6c7280"/><circle cx="12" cy="-9" r="1.4" fill="#000"/></g>`;
const tombe = (R: (a: number, b: number) => number, n: number, l: number, h: number, couleurs: string[]) =>
  rep(n, (i) => `<rect class="scp-p scp-tombe" style="--d:${R(1.8, 3.6).toFixed(2)}s;--r:${(-R(0, 4)).toFixed(2)}s;--x:${R(-50, 50).toFixed(0)}px" x="${R(0, 360).toFixed(0)}" y="0" width="${l}" height="${h}" rx="2" fill="${couleurs[i % couleurs.length]}"/>`);

function aventure(u: string, n: number, h: Humeur, k: string, R: (a: number, b: number) => number): Aventure {
  const fete = k === "euphorie" || k === "rire";
  switch (u) {
    case "bureau":
      if (n === 1) return { x: 180, bas: 360, h: 250, m: "glisse", sansDevant: true, back: `<rect x="0" y="330" width="360" height="110" fill="#4a3424"/>`, front: `<g><rect x="135" y="350" width="90" height="10" rx="5" fill="#333"/>${rep(3, (i) => `<circle cx="${144 + i * 36}" cy="368" r="7" fill="#222"/>`)}</g>${tombe(R, 8, 22, 28, ["#fff"])}` };
      // (assis DERRIÈRE le bureau : le bureau cache le bas du siège, comme une chaise de bureau — retour iPhone du 10/12,
      // le fauteuil semblait posé dessus)
      if (n === 2) return { x: 180, bas: 396, h: 260, m: "tremble", ombre: false, front: `<g class="scp-arrive" style="--a:0px;--b:-420px">${rep(7, (i) => `<rect x="${22 + (i % 2) * 12}" y="${278 - i * 14}" width="80" height="14" rx="2" fill="${C4[i % 4]}" transform="rotate(${((i % 3) - 1) * 6} 62 ${284 - i * 14})"/>`)}</g>` };
      return { x: 170, bas: 396, h: 260, m: h.m, ombre: false };
    case "couette":
      if (n === 1) return { x: 180, bas: 460, h: 290, m: "affale", ombre: false, front: `<g class="scp-arrive" style="--a:220px;--b:-60px">${CHAT(140, 162, 1.3)}</g>` };
      if (n === 2) return { x: 180, bas: 460, h: 290, m: "bob", ombre: false, porteDevant: true, back: rep(14, () => `<circle class="scp-scint" cx="${R(0, 360).toFixed(0)}" cy="${R(0, 200).toFixed(0)}" r="1.6" fill="#fff"/>`) };
      return { x: 180, bas: 460, h: 290, m: fete ? "rebond" : k === "colere" ? "tremble" : "affale", ombre: false };
    case "parc":
      if (n === 1) return { x: 180, bas: 360, h: 250, m: "balance", front: `<g class="scp-arrive" style="--a:-200px;--b:-200px">${PIGEON(184, 118)}</g><g class="scp-arrive" style="--r:.4s;--a:240px;--b:-160px">${PIGEON(262, 262, true)}</g><g class="scp-arrive" style="--r:.8s;--a:-240px;--b:-60px">${PIGEON(96, 360)}</g>` };
      if (n === 2) return { x: 180, bas: 360, h: 250, m: "envol", vol: true, front: `<path d="M250 230 L300 70" stroke="#fff" stroke-width="1.5"/><g transform="translate(300 40)"><path d="M0 -30 L22 0 L0 30 L-22 0 Z" fill="#ff2e9a"/><path d="M0 -30 V30 M-22 0 H22" stroke="#fff" stroke-width="2"/></g>` };
      return { x: 180, bas: 360, h: 250, m: h.m };
    case "nuit":
      if (n === 1)
        return {
          x: 150,
          bas: 352,
          h: 230,
          m: "balance",
          back: `<circle cx="180" cy="580" r="240" fill="#efe6c4"/><circle cx="96" cy="380" r="16" fill="#d9cfa8"/><circle cx="270" cy="396" r="22" fill="#d9cfa8"/><circle cx="200" cy="430" r="10" fill="#d9cfa8"/>`,
          front: `<path d="M226 250 L312 110" stroke="#c9a27e" stroke-width="4" stroke-linecap="round"/><path d="M312 110 Q318 190 312 240" stroke="#fff" stroke-width="1.2" fill="none"/><g class="scp-m-bob"><path d="M312 238 l5 11 l12 1 l-9 8 l3 12 l-11 -6 l-11 6 l3 -12 l-9 -8 l12 -1z" fill="#ffd34d"/></g><g transform="translate(250 336)"><path d="M0 0 h34 l-4 28 h-26z" fill="#7a8190"/><path d="M8 -2 l4 -9 l4 9z M20 -4 l4 -9 l4 9z" fill="#ffd34d"/></g>`,
        };
      if (n === 2) return { x: 180, bas: 320, h: 220, m: "vol", vol: true, back: `<g class="scp-m-vol"><path d="M50 330 h200 q50 0 70 -20 q-20 -20 -70 -20 h-200z" fill="#e8e8ee"/><circle cx="262" cy="310" r="10" fill="#7fd0ff" stroke="#999" stroke-width="3"/><path d="M50 290 l-26 -22 v84 l26 -22z" fill="#ff5a3d"/><path class="scp-flamme" d="M24 298 l-50 12 l50 12z" fill="#ffb547"/></g>` };
      return { x: 180, bas: 330, h: 240, m: "flotte", vol: true };
    case "fete":
      if (n === 1) return { x: 180, bas: 300, h: 220, m: "balance", sansDevant: true, back: `<circle cx="180" cy="372" r="74" fill="#cfd3de"/>${rep(30, (i) => `<rect class="scp-scint" style="--d:${0.6 + (i % 3) * 0.4}s" x="${126 + (i % 6) * 18}" y="${318 + Math.floor(i / 6) * 18}" width="15" height="15" fill="#fff" opacity="${(0.2 + (i % 4) * 0.18).toFixed(2)}"/>`)}` };
      if (n === 2) return { x: 180, bas: 336, h: 250, m: "saut", front: `<g transform="translate(18 340) rotate(-30)"><rect width="60" height="26" rx="6" fill="#ff2e9a"/></g>${tombe(R, 30, 7, 12, C4)}` };
      return { x: 180, bas: 336, h: 250, m: fete || k === "joie" ? "saut" : h.m };
    case "plage":
      if (n === 1) return { x: 180, bas: 346, h: 240, m: "balance", sansDevant: true, back: `<path d="M-20 360 Q60 200 200 260 Q300 300 380 240 V440 H-20z" fill="#2f8fc9"/><path class="scp-vague" d="M-20 300 Q60 220 140 250" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M80 352 q100 18 200 0 q-100 -16 -200 0z" fill="#ffb547"/>` };
      if (n === 2) return { x: 180, bas: 370, h: 250, m: "saut", front: `<g class="scp-arrive" style="--a:200px;--b:0px"><ellipse cx="262" cy="380" rx="20" ry="13" fill="#ff5a3d"/><path d="M244 372 l-14 -10 M280 372 l14 -10" stroke="#ff5a3d" stroke-width="6" stroke-linecap="round"/><circle cx="256" cy="370" r="3" fill="#000"/><circle cx="268" cy="370" r="3" fill="#000"/></g>` };
      return { x: 180, bas: 370, h: 250, m: h.m };
    case "cuisine":
      if (n === 1) return { x: 160, bas: 330, h: 250, m: "rebond", ombre: false, front: `<ellipse class="scp-crepe" cx="276" cy="282" rx="30" ry="9" fill="#f2c46a" stroke="#d9a040" stroke-width="2"/>` };
      return { x: 160, bas: 330, h: 250, m: fete ? "saut" : h.m, ombre: false };
    default:
      if (n === 1) return { x: 180, bas: 360, h: 270, m: "decolle", vol: true, front: `<g class="scp-m-decolle"><path class="scp-flamme" d="M140 368 l20 50 l20 -50z" fill="#ffb547"/><path class="scp-flamme" d="M190 368 l20 50 l20 -50z" fill="#ff5a3d"/></g>` };
      if (n === 2) return { x: 180, bas: 360, h: 270, m: h.m, back: `<g class="scp-pousse"><path d="M50 310 q-10 -200 120 -260 q80 -30 140 10" stroke="#3f9a4a" stroke-width="14" fill="none"/>${rep(6, (i) => `<ellipse cx="${70 + i * 42}" cy="${200 - i * 26}" rx="26" ry="12" fill="#4cae57" transform="rotate(${-30 + i * 12} ${70 + i * 42} ${200 - i * 26})"/>`)}<circle cx="304" cy="48" r="20" fill="#ff7ab0"/><circle cx="304" cy="48" r="8" fill="#ffd34d"/></g>` };
      return { x: 180, bas: 360, h: 270, m: h.m };
  }
}

// ─── l'humeur transforme toute la scène : lumière, couleurs, mouvement, décor ──────────────────────────────────────
function ambiance(k: string, id: string, R: (a: number, b: number) => number): { back: string; front: string } {
  switch (k) {
    case "joie":
      return {
        back: `<g opacity=".5">${rep(5, (i) => `<path d="M360 -20 L${-40 + i * 70} 440 L${10 + i * 70} 440 Z" fill="#fff3c0" opacity=".25"/>`)}</g>`,
        front: rep(7, () => `<text class="scp-monte" style="--d:${R(3, 5).toFixed(2)}s;--r:${R(0, 4).toFixed(2)}s;--x:${R(-20, 20).toFixed(0)}px" x="${R(60, 300).toFixed(0)}" y="300" font-size="22" fill="#fff">♪</text>`),
      };
    case "rire":
      return { back: "", front: tombe(R, 26, 7, 12, C4) + `<text class="scp-pulse" x="244" y="120" font-size="30" font-weight="900" fill="#fff" stroke="#ff2e9a" stroke-width="2">HA HA</text>` };
    case "euphorie":
      return {
        back: `<g class="scp-tourne" style="--d:10s;transform-origin:180px 200px;opacity:.35">${rep(12, (i) => `<path d="M180 200 L${(180 + 400 * Math.cos((i * Math.PI) / 6)).toFixed(0)} ${(200 + 400 * Math.sin((i * Math.PI) / 6)).toFixed(0)} L${(180 + 400 * Math.cos((i * Math.PI) / 6 + 0.25)).toFixed(0)} ${(200 + 400 * Math.sin((i * Math.PI) / 6 + 0.25)).toFixed(0)} Z" fill="${C4[i % 4]}"/>`)}</g>`,
        front: rep(8, (i) => `<g class="scp-monte" style="--d:${R(4, 6).toFixed(2)}s;--r:${R(0, 4).toFixed(2)}s;--x:${R(-20, 20).toFixed(0)}px"><ellipse cx="${30 + i * 42}" cy="420" rx="14" ry="18" fill="${C4[i % 4]}"/><path d="M${30 + i * 42} 438 q4 14 -2 30" stroke="#fff" fill="none"/></g>`),
      };
    case "amour":
      return {
        back: `<defs><radialGradient id="am${id}"><stop offset="0" stop-color="#ff7ab0" stop-opacity=".9"/><stop offset="1" stop-color="#ff7ab0" stop-opacity="0"/></radialGradient></defs>
<rect width="360" height="440" fill="#ff3d8a" opacity=".18"/>${rep(7, () => `<circle class="scp-scint" style="--d:${R(3, 6).toFixed(2)}s" cx="${R(0, 360).toFixed(0)}" cy="${R(40, 420).toFixed(0)}" r="${R(20, 46).toFixed(0)}" fill="url(#am${id})" opacity="${R(0.25, 0.6).toFixed(2)}"/>`)}
<g class="scp-pulse" style="opacity:.55"><path d="M180 300 C 60 220, 80 90, 180 150 C 280 90, 300 220, 180 300Z" fill="url(#am${id})"/></g><path d="M0 440 Q180 340 360 440Z" fill="#ff9ad0" opacity=".35"/>`,
        front:
          rep(10, () => `<path class="scp-p scp-tombe" style="--d:${R(4, 7).toFixed(2)}s;--r:${(-R(0, 6)).toFixed(2)}s;--x:${R(-60, 60).toFixed(0)}px" d="M${R(0, 360).toFixed(0)} 0 q8 -8 14 0 q-6 10 -14 0z" fill="#ff6f9f"/>`) +
          rep(6, () => `<text class="scp-monte" style="--d:${R(3, 5).toFixed(2)}s;--r:${R(0, 4).toFixed(2)}s;--x:${R(-30, 30).toFixed(0)}px" x="${R(60, 300).toFixed(0)}" y="380" font-size="${R(16, 26).toFixed(0)}" fill="#ff4f7a">❤</text>`),
      };
    case "grimace":
      return {
        back: `<g opacity=".25">${rep(16, (i) => `<path d="M180 200 L${(180 + 400 * Math.cos((i * Math.PI) / 8)).toFixed(0)} ${(200 + 400 * Math.sin((i * Math.PI) / 8)).toFixed(0)}" stroke="#fff" stroke-width="3"/>`)}</g>`,
        front: rep(10, () => `<text class="scp-scint" style="--d:${R(0.6, 1.4).toFixed(2)}s;--r:${R(0, 1).toFixed(2)}s" x="${R(30, 320).toFixed(0)}" y="${R(60, 300).toFixed(0)}" font-size="${R(14, 26).toFixed(0)}" fill="#e6ff6a">✦</text>`) + `<text class="scp-pulse" x="30" y="120" font-size="28" font-weight="900" fill="#e6ff6a" stroke="#1a1208" stroke-width="2">BOING</text>`,
      };
    case "tete":
      return {
        back: `<rect width="360" height="440" fill="#000" class="scp-flash" opacity=".18" style="animation-duration:3.7s"/>`,
        front:
          rep(3, (i) => `<text class="scp-monte" style="--d:3.6s;--r:${i * 1.2}s;--x:30px" x="120" y="200" font-size="${18 + i * 4}" font-weight="900" fill="#cfe0ff">z</text>`) +
          `<g transform="translate(120 24)"><ellipse cx="50" cy="26" rx="50" ry="20" fill="#5d6680"/><ellipse cx="26" cy="20" rx="26" ry="16" fill="#6c7590"/>${rep(8, (i) => `<rect class="scp-pluie" style="--r:${R(0, 0.7).toFixed(2)}s" x="${10 + i * 11}" y="42" width="2.5" height="11" fill="#9fd0ff"/>`)}</g>`,
      };
    case "tristesse":
      return { back: "", front: rep(40, () => `<rect class="scp-pluie" style="--r:${R(0, 0.7).toFixed(2)}s;animation-duration:${R(0.5, 0.9).toFixed(2)}s" x="${R(0, 360).toFixed(0)}" y="${R(-20, 400).toFixed(0)}" width="1.6" height="${R(12, 22).toFixed(0)}" fill="#bfe2ff" opacity=".6"/>`) + `<ellipse cx="180" cy="424" rx="120" ry="10" fill="#9fd0ff" opacity=".25"/>` };
    case "colere":
      return {
        back: `<rect y="240" width="360" height="200" fill="#ff2a2a" opacity=".22"/>`,
        front: `<g transform="translate(110 8)"><ellipse cx="70" cy="30" rx="70" ry="26" fill="#2b2b38"/><ellipse cx="34" cy="22" rx="34" ry="20" fill="#3a3a4a"/><path class="scp-flash" d="M74 50 l-14 26 h12 l-10 26 l26 -34 h-12 l10 -18z" fill="#ffd34d"/></g>` + rep(4, (i) => `<circle class="scp-vapeur" style="--r:${(i * 0.6).toFixed(1)}s" cx="${150 + i * 20}" cy="96" r="${10 + i * 2}" fill="#fff" opacity=".6"/>`),
      };
    default:
      return { back: "", front: "" };
  }
}

export type PlateauOptions = {
  humeur: string;
  decor?: string | null;
  surprise?: number;
  effet?: string | null;
  /** sa figurine (l'image déjà vérifiée : celle de son humeur, sinon la neutre) */
  image: string;
  graine: string;
  /** une vignette : ni particules, ni gags (neuf petites scènes à l'écran) */
  calme?: boolean;
  /** unique dans la page (les dégradés et les filtres de deux scènes ne se mélangent pas) */
  uid?: string;
  /** 📷 (lot SM3) « Là où je suis » : sa photo devient le décor, sa figurine se pose devant */
  ici?: string;
};

/** 🎬 La scène, en SVG (cadre 360 × 440, à couper au besoin : `preserveAspectRatio="xMidYMid slice"`). */
export function plateauSvg(o: PlateauOptions): string {
  return plateauCalques(o).svg;
}

/**
 * 🟩 (lot P2, 11 décembre 2026) La scène en deux calques, pour y glisser SA FIGURINE VIVANTE (son rush détouré) entre
 * le décor et le premier plan : `fond` (le décor, l'ambiance, l'ombre), `devant` (le premier plan, les gags, la lumière),
 * et `boite` : où se tient la figurine (en unités du cadre 360 × 440 : le centre `x`, les pieds `bas`, la hauteur `h`).
 */
export type CalquesPlateau = { svg: string; fond: string; devant: string; boite: { x: number; bas: number; h: number; vol: boolean } };
export function plateauCalques(o: PlateauOptions): CalquesPlateau {
  const R = hasard(o.graine);
  const k = HUMEURS[o.humeur] ? o.humeur : "joie";
  const h = humeurDe(k);
  const u = o.decor || "piece";
  const id = `${o.calme ? "v" : "s"}${(o.uid ?? "").replace(/[^a-zA-Z0-9]/g, "")}${Math.floor(R(0, 1e9)).toString(36)}`;
  const d: Decor = o.ici
    ? {
        fond: `<defs><linearGradient id="ic${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs><image href="${attr(o.ici)}" x="0" y="0" width="360" height="440" preserveAspectRatio="xMidYMid slice"/><rect width="360" height="440" fill="url(#ic${id})"/>`,
        devant: "",
        sol: 420,
        lum: "#ffffff",
      }
    : decor(u, id);
  // (sur sa photo : la figurine au premier plan, avec le mouvement de son humeur, sans les gags d'un univers dessiné)
  const a: Aventure = o.ici ? { ...aventure("piece", 0, h, k, R), x: 180, bas: 428, h: 280, back: "", front: "", sansDevant: true, porteDevant: false, vol: false } : aventure(u, o.surprise ?? 0, h, k, R);
  const amb = o.calme ? { back: ambiance(k, id, R).back, front: "" } : ambiance(k, id, R);
  const m = a.m;
  const w = Math.round(a.h * 0.86);
  const img = `<image href="${attr(o.image)}" x="${a.x - w / 2}" y="${a.bas - a.h}" width="${w}" height="${a.h}" preserveAspectRatio="xMidYMax meet"/>`;
  const ombre = a.ombre === false ? "" : a.vol ? `<ellipse class="scp-ombre scp-o-${m}" cx="${a.x}" cy="${a.bas + 36}" rx="70" ry="12" fill="${h.rim}" opacity=".55" filter="url(#flou${id})"/>` : `<ellipse class="scp-ombre scp-o-${m}" cx="${a.x}" cy="${a.bas - 4}" rx="62" ry="9" fill="#000" opacity=".35" filter="url(#flou${id})"/>`;
  const traine = !o.calme && ["flotte", "saut", "vol", "envol", "decolle", "glisse"].includes(m);
  const fantomes = traine ? [0.24, 0.12].map((op, i) => `<g class="scp-fig scp-m-${m}" style="animation-delay:-${((i + 1) * 0.12).toFixed(2)}s;opacity:${op}"><use href="#f${id}"/></g>`).join("") : "";
  const poussiere = !o.calme && m === "saut" ? rep(2, (i) => `<circle class="scp-poussiere" cx="${a.x - 30 + i * 60}" cy="${a.bas - 4}" r="10" fill="#fff" opacity=".7"/>`) : "";
  const halo = a.vol ? `<g class="scp-fig scp-m-${m}"><ellipse cx="${a.x}" cy="${a.bas - a.h / 2}" rx="120" ry="${a.h / 2 + 20}" fill="url(#halo${id})"/></g>` : "";
  const devant = a.sansDevant ? "" : d.devant;
  const corps = `<g class="scp-fig scp-m-${m}" filter="url(#rim${id})"><use href="#f${id}"/>${a.porteDevant ? devant : ""}</g>`;
  const effet = o.effet === "paillettes" && !o.calme ? rep(18, () => `<text class="scp-scint" style="--d:${R(0.8, 1.6).toFixed(2)}s" x="${R(10, 350).toFixed(0)}" y="${R(20, 420).toFixed(0)}" font-size="12" fill="#fff6a8">✦</text>`) : "";
  const neon = o.effet === "neon" ? `<rect x="6" y="6" width="348" height="428" rx="18" fill="none" stroke="#ff2e9a" stroke-width="5" class="scp-flash"/>` : "";
  const ecran = u === "bureau" && k === "tete" ? " scp-veille" : "";
  const ouvre = `<svg viewBox="0 0 360 440" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" class="scp-svg${ecran}" aria-hidden="true">`;
  const defs = `<defs><g id="f${id}">${img}</g>
<filter id="rim${id}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="2.5" flood-color="${h.rim}" flood-opacity=".95"/><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#000" flood-opacity=".3"/></filter>
<filter id="flou${id}"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="halo${id}"><stop offset="0" stop-color="${h.rim}" stop-opacity=".45"/><stop offset="1" stop-color="${h.rim}" stop-opacity="0"/></radialGradient>
<radialGradient id="vig${id}" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
`;
  const derriere = `<g>${d.fond}</g><g>${amb.back}</g><g>${a.back ?? ""}</g>${halo}${ombre}${poussiere}`;
  const lumiere = `<rect width="360" height="440" fill="${h.grade}" opacity="${h.go}" style="mix-blend-mode:color"/>
<rect width="360" height="440" fill="${d.lum}" opacity=".12" style="mix-blend-mode:soft-light"/>`;
  const premier = `<g>${a.porteDevant ? "" : devant}</g><g>${o.calme ? "" : (a.front ?? "")}</g><g>${amb.front}</g>${effet}`;
  const vignette = `<rect width="360" height="440" fill="url(#vig${id})"/>${neon}`;
  return {
    svg: `${ouvre}
${defs}
${derriere}${fantomes}${corps}${premier}
${lumiere}
${vignette}
</svg>`,
    // (le décor prend la lumière de l'humeur ; le premier plan passe devant la figurine vivante)
    fond: `${ouvre}${defs}${derriere}${lumiere}</svg>`,
    // (la couette qui suivait la figurine reste posée devant elle)
    devant: `${ouvre}${defs}<g>${devant}</g><g>${o.calme ? "" : (a.front ?? "")}</g><g>${amb.front}</g>${effet}${vignette}</svg>`,
    boite: { x: a.x, bas: a.bas, h: a.h, vol: Boolean(a.vol) },
  };
}

/** 📸 La lumière de l'humeur, posée sur un décor photo (sa couleur et sa force). */
export const lumiereDe = (humeur: string) => ({ grade: humeurDe(humeur).grade, go: humeurDe(humeur).go });
/** Le mouvement de caméra de l'humeur (la colère fait trembler l'image, l'amour s'approche lentement…). */
export const cameraDe = (humeur: string) => humeurDe(humeur).cam;

export const STYLES_PLATEAU = `
.scp-cam{position:absolute;inset:0;transform-origin:50% 60%}
.scp-cam>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.scp-entree .scp-cam{animation:scp-entree 1.1s cubic-bezier(.2,.8,.2,1) both}
@keyframes scp-entree{from{transform:scale(1.25);filter:brightness(.2) blur(3px)}to{transform:none;filter:none}}
.scp-fig{transform-box:fill-box;transform-origin:50% 100%}
.scp-m-rebond{animation:scp-rebond 1.6s ease-in-out infinite}@keyframes scp-rebond{50%{transform:translateY(-6px)}}
.scp-m-fou{animation:scp-fou .28s linear infinite}@keyframes scp-fou{25%{transform:rotate(-3deg) translateY(-2px)}75%{transform:rotate(3deg)}}
.scp-m-saut{animation:scp-saut .9s cubic-bezier(.3,0,.5,1) infinite}@keyframes scp-saut{40%{transform:translateY(-46px) scaleY(1.04)}80%{transform:translateY(0) scaleY(.94)}}
.scp-m-balance{animation:scp-balance 3s ease-in-out infinite}@keyframes scp-balance{25%{transform:rotate(-4deg)}75%{transform:rotate(4deg)}}
.scp-m-affale{animation:scp-affale 4s ease-in-out infinite}@keyframes scp-affale{50%{transform:translateY(3px) scaleY(.98)}}
.scp-m-tremble{animation:scp-tremble .12s linear infinite}@keyframes scp-tremble{50%{transform:translateX(2px)}}
.scp-m-penche{animation:scp-penche 1.2s ease-in-out infinite}@keyframes scp-penche{25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}
.scp-m-flotte{animation:scp-flotte 6s ease-in-out infinite}@keyframes scp-flotte{50%{transform:translateY(-14px) rotate(6deg)}}
.scp-m-glisse{animation:scp-glisse 3.2s ease-in-out infinite}@keyframes scp-glisse{0%,100%{transform:translateX(-90px) rotate(-6deg)}50%{transform:translateX(90px) rotate(8deg)}}
.scp-m-envol{animation:scp-envol 3s ease-in-out infinite}@keyframes scp-envol{50%{transform:translateY(-60px) rotate(-6deg)}}
.scp-m-decolle{animation:scp-decolle 3s ease-in-out infinite}@keyframes scp-decolle{0%,100%{transform:translateY(0)}20%{transform:translateY(4px)}60%{transform:translateY(-120px) rotate(3deg)}}
.scp-m-vol{animation:scp-vol 5s ease-in-out infinite}@keyframes scp-vol{0%,100%{transform:translate(-50px,20px) rotate(-8deg)}50%{transform:translate(50px,-40px) rotate(8deg)}}
.scp-m-bob{animation:scp-bob 2.4s ease-in-out infinite;transform-box:fill-box}@keyframes scp-bob{50%{transform:translateY(10px)}}
.scp-ombre{transform-box:fill-box;transform-origin:center}
.scp-o-saut{animation:scp-osaut .9s cubic-bezier(.3,0,.5,1) infinite}@keyframes scp-osaut{40%{transform:scale(.45);opacity:.35}}
.scp-o-flotte,.scp-o-envol,.scp-o-decolle,.scp-o-vol{animation:scp-oflotte 4s ease-in-out infinite}@keyframes scp-oflotte{50%{transform:scale(.75);opacity:.5}}
.scp-poussiere{animation:scp-poussiere .9s ease-out infinite;opacity:0;transform-box:fill-box;transform-origin:center}@keyframes scp-poussiere{0%,70%{opacity:0;transform:scale(.3)}80%{opacity:.8}100%{opacity:0;transform:scale(1.6) translateY(-6px)}}
.scp-p{transform-box:fill-box;transform-origin:center}
.scp-tombe{animation:scp-tombe var(--d,3s) linear var(--r,0s) infinite}@keyframes scp-tombe{from{transform:translate(0,-40px) rotate(0)}to{transform:translate(var(--x,0px),480px) rotate(540deg)}}
.scp-monte{animation:scp-monte var(--d,4s) ease-in var(--r,0s) infinite;opacity:0}@keyframes scp-monte{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(var(--x,0px),-260px) scale(1.1)}}
.scp-pluie{animation:scp-pluie .7s linear var(--r,0s) infinite}@keyframes scp-pluie{from{transform:translateY(-30px)}to{transform:translateY(90px);opacity:0}}
.scp-vapeur{animation:scp-vapeur 2.6s ease-out var(--r,0s) infinite;opacity:0}@keyframes scp-vapeur{0%{opacity:0;transform:translateY(0) scale(.6)}30%{opacity:.7}100%{opacity:0;transform:translateY(-40px) scale(1.4)}}
.scp-scint{animation:scp-scint var(--d,2s) ease-in-out var(--r,0s) infinite}@keyframes scp-scint{50%{opacity:.15}}
.scp-tourne{animation:scp-tourne var(--d,20s) linear infinite;transform-box:view-box}@keyframes scp-tourne{to{transform:rotate(360deg)}}
.scp-derive{animation:scp-derive var(--d,30s) linear infinite}@keyframes scp-derive{from{transform:translateX(-120px)}to{transform:translateX(480px)}}
.scp-balaye{animation:scp-balaye 3s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 0}@keyframes scp-balaye{from{transform:rotate(-30deg)}to{transform:rotate(30deg)}}
.scp-veille .scp-ecran{animation:scp-veille 5s ease-in-out infinite}@keyframes scp-veille{0%,40%{opacity:1}55%,100%{opacity:.08}}
.scp-flash{animation:scp-flash 1.4s ease-in-out infinite}@keyframes scp-flash{50%{opacity:0}}
.scp-filante{animation:scp-filante 2.2s ease-in 2s infinite;transform:translate(-80px,-30px)}@keyframes scp-filante{0%{transform:translate(-80px,-30px)}60%,100%{transform:translate(460px,160px)}}
.scp-pulse{animation:scp-pulse 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes scp-pulse{50%{transform:scale(1.12);opacity:.65}}
.scp-arrive{animation:scp-arrive 1.2s cubic-bezier(.2,.8,.2,1) var(--r,0s) both}@keyframes scp-arrive{from{transform:translate(var(--a,-200px),var(--b,-120px))}}
.scp-vague{animation:scp-vague 2.4s ease-in-out infinite}@keyframes scp-vague{50%{transform:translateX(-30px)}}
.scp-flamme{animation:scp-flamme .18s linear infinite alternate;transform-box:fill-box;transform-origin:50% 0}@keyframes scp-flamme{to{transform:scaleY(1.35)}}
.scp-crepe{animation:scp-crepe 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes scp-crepe{0%,20%{transform:translate(0,0) rotate(0)}55%{transform:translate(-50px,-170px) rotate(540deg)}80%,100%{transform:translate(-110px,-110px) rotate(720deg)}}
.scp-pousse{animation:scp-pousse 3s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:50% 100%}@keyframes scp-pousse{from{transform:scale(.1)}}
.cam-shake{animation:scp-camshake .25s linear infinite}@keyframes scp-camshake{25%{transform:translate(2px,-1px)}75%{transform:translate(-2px,1px)}}
.cam-bounce{animation:scp-cambounce .6s ease-in-out infinite}@keyframes scp-cambounce{50%{transform:scale(1.02)}}
.cam-drift{animation:scp-camdrift 8s ease-in-out infinite alternate}@keyframes scp-camdrift{to{transform:scale(1.08)}}
.cam-pulse{animation:scp-campulse .9s ease-in-out infinite}@keyframes scp-campulse{50%{transform:scale(1.03)}}
@media (prefers-reduced-motion:reduce){.scp-cam *,.scp-cam{animation:none!important}}
`;
