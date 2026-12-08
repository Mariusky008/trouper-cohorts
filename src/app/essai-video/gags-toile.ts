/**
 * 🎭 LES GAGS ET LA PANCARTE, DESSINÉS SUR LA TOILE DU STUDIO (lot R8 — `lib/direct/gags.ts`, maquette #r8).
 *
 * Tout est dessiné à chaque image sur la toile qu'on enregistre : la vidéo garde exactement ce qu'on a touché. Trois temps :
 * - `avantTout` : ce qui bouge toute l'image (le zoom ciné, la secousse du BOUM), avant le décor ;
 * - `corpsDesGags` : ce que les gestes font au corps de la figurine (danser, sauter, fondre…) ;
 * - `surLaFigurine` : ce qui est posé sur elle, dans son repère (lunettes, couronne, nuage, accessoires…) ;
 * - `penseeSurLaFigurine` : sa bulle de pensée (8 décembre 2026, à la place de la pancarte), dans le repère de l'écran ;
 * - `surTout` : ce qui couvre l'écran (confettis, éclair, vieux film).
 * Les sons (`jouerSon`) sont des bruitages fabriqués avec des notes et du bruit, jamais une voix.
 */
import { gagsEnCours, gesteEnTete, type GagJoue } from "@/lib/direct/gags";

/** Sa figurine sur la toile, dans son repère : le milieu des yeux, la largeur du visage, et son cadre. */
export type Repere = { cx: number; ey: number; fw: number; haut: number; bas: number };

const POLICE_EMOJI = `"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
const doux = (k: number) => k * k * (3 - 2 * k);
const borne01 = (k: number) => Math.max(0, Math.min(1, k));
/** apparaît (les premiers 8 %) et s'en va (les derniers 10 %) */
const presence = (k: number) => Math.min(borne01(k / 0.08), borne01((1 - k) / 0.1));
/** un nombre fixe par gag et par indice (les confettis, les cœurs) */
const hasard = (graine: number, i: number) => {
  const x = Math.sin(graine * 0.013 + i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

function emoji(ctx: CanvasRenderingContext2D, e: string, x: number, y: number, taille: number, rot = 0, alpha = 1, miroir = false) {
  if (taille <= 1 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (miroir) ctx.scale(-1, 1);
  ctx.font = `${Math.round(taille)}px ${POLICE_EMOJI}`;
  // (une ombre douce sous chaque objet : il est posé dans la scène, pas collé dessus)
  ctx.shadowColor = "rgba(0,0,0,.4)";
  ctx.shadowBlur = taille * 0.14;
  ctx.shadowOffsetY = taille * 0.07;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(e, 0, 0);
  ctx.restore();
}

function bulle(ctx: CanvasRenderingContext2D, texte: string, x: number, y: number, taille: number, alpha: number) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `900 ${Math.round(taille)}px "Arial Black", Impact, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const l = ctx.measureText(texte).width + taille;
  const h = taille * 1.6;
  ctx.fillStyle = "rgba(255,248,236,.95)";
  ctx.beginPath();
  ctx.roundRect(x - l / 2, y - h / 2, l, h, h / 2);
  ctx.fill();
  ctx.fillStyle = "#1b0a17";
  ctx.fillText(texte, x, y + taille * 0.04);
  ctx.restore();
}

/** Le zoom ciné et la secousse du BOUM : toute l'image, avant le décor (`ecran` : ses yeux, sur la toile). */
export function avantTout(ctx: CanvasRenderingContext2D, l: readonly GagJoue[], maintenant: number, ecran: { x: number; y: number } | null) {
  for (const { gag, k } of gagsEnCours(l, maintenant)) {
    if (gag.cle === "zoom" && ecran) {
      const z = 1 + 0.75 * doux(Math.min(borne01(k / 0.25), borne01((1 - k) / 0.2)));
      ctx.translate(ecran.x, ecran.y);
      ctx.scale(z, z);
      ctx.translate(-ecran.x, -ecran.y);
    }
    if (gag.cle === "boum" && k < 0.25) {
      const f = (1 - k / 0.25) * 18;
      ctx.translate(Math.sin(maintenant * 0.09) * f, Math.cos(maintenant * 0.11) * f);
    }
  }
}

/**
 * ✨ L'aura d'un geste, derrière elle (dessinée avant elle) : la couleur de l'émotion, comme les grands moments des salons
 * (`grands-moments.ts`). Elle s'allume vite et s'éteint en douceur.
 */
export function auraDesGags(ctx: CanvasRenderingContext2D, l: readonly GagJoue[], maintenant: number, r: Repere) {
  for (const { gag, k } of gagsEnCours(l, maintenant)) {
    const g2 = gesteEnTete(gag.cle);
    if (!g2) continue;
    const p = presence(k);
    const cy = (r.haut + r.bas) / 2;
    const rayon = Math.max(r.fw * 2, (r.bas - r.haut) * 0.62) * (1 + 0.04 * Math.sin(maintenant / 160));
    const grad = ctx.createRadialGradient(r.cx, cy, rayon * 0.15, r.cx, cy, rayon);
    grad.addColorStop(0, `${g2.couleur}cc`);
    grad.addColorStop(0.55, `${g2.couleur}55`);
    grad.addColorStop(1, `${g2.couleur}00`);
    ctx.save();
    ctx.globalAlpha *= 0.85 * p;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(r.cx, cy, rayon, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Ce que les gestes font au corps : décalage (en largeurs de visage), rotation, étirement. */
export function corpsDesGags(l: readonly GagJoue[], maintenant: number): { dx: number; dy: number; rot: number; sx: number; sy: number } {
  const m = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 };
  for (const { gag, k } of gagsEnCours(l, maintenant)) {
    const s = (k * gag.ms) / 1000;
    const p = presence(k);
    if (gag.cle === "danse") {
      m.rot += Math.sin(s * 14) * 0.16 * p;
      m.dx += Math.sin(s * 7) * 0.5 * p;
      m.dy -= Math.abs(Math.sin(s * 14)) * 0.3 * p;
    } else if (gag.cle === "saute") m.dy -= Math.abs(Math.sin(s * 7)) * 1.6 * p;
    else if (gag.cle === "fond") {
      const f = Math.sin(Math.PI * k);
      m.sy *= 1 - 0.45 * f;
      m.sx *= 1 + 0.25 * f;
    } else if (gag.cle === "muscles") {
      const f = 1 + 0.07 * Math.sin(Math.PI * k);
      m.sx *= f;
      m.sy *= f;
    } else if (gag.cle === "dodo") m.rot += 0.13 * p;
    else if (gag.cle === "bof") m.rot += Math.sin(s * 3) * 0.05 * p;
    else if (gag.cle === "bravo") m.dy -= Math.abs(Math.sin(s * 9)) * 0.12 * p;
    else if (gag.cle === "cachee") {
      m.dy += 0.9 * p;
      m.sy *= 1 - 0.12 * p;
    }
    else if (gag.cle === "boum" && k < 0.3) m.dx += Math.sin(s * 60) * 0.08;
  }
  return m;
}

/** Ce qui est posé sur elle, dans son repère (les gags, puis la pancarte). */
export function surLaFigurine(ctx: CanvasRenderingContext2D, l: readonly GagJoue[], maintenant: number, r: Repere) {
  const { cx, ey, fw } = r;
  for (const { gag, k, debut } of gagsEnCours(l, maintenant)) {
    const s = (k * gag.ms) / 1000;
    const p = presence(k);
    const pop = Math.min(1, k / 0.06);
    const tombe = (y: number) => y - (1 - doux(borne01(k / 0.14))) * (y + 400);
    // (✨ un geste : ce qui jaillit autour d'elle, comme dans les salons — autour, jamais sur son visage)
    const g2 = gesteEnTete(gag.cle);
    if (g2?.parts.length) {
      const hautCorps = (r.bas - r.haut) * 0.5;
      for (let i = 0; i < 8; i++) {
        const v = (k * 1.6 + hasard(debut, i)) % 1;
        const a = (i / 8) * Math.PI * 2 + hasard(debut, i + 9);
        const [dx, dy] =
          g2.sens === "monte"
            ? [(hasard(debut, i + 30) - 0.5) * fw * 3.2, -fw * 0.4 - v * hautCorps]
            : g2.sens === "tombe"
              ? [(hasard(debut, i + 30) - 0.5) * fw * 2.6, -fw * 1.4 + v * hautCorps * 0.8]
              : [Math.cos(a) * fw * (1.1 + v * 1.1), Math.sin(a) * fw * (0.9 + v * 0.9) - fw * 0.2];
        emoji(ctx, g2.parts[i % g2.parts.length], cx + dx, ey + dy, fw * (0.3 + hasard(debut, i + 50) * 0.2), 0, p * (1 - v * 0.7));
      }
    }
    switch (gag.cle) {
      case "danse":
        emoji(ctx, "🎶", cx + fw * 1.1, ey - fw * (0.8 + (s % 1) * 0.6), fw * 0.6, 0, p);
        break;
      case "bravo":
        emoji(ctx, "👏", cx, ey + fw * 1.4, fw * (0.8 + 0.15 * Math.abs(Math.sin(s * 12))), 0, p);
        break;
      // (😳 la honte : sa vraie tête — la grimace —, l'aura, et une goutte de sueur à la tempe ; plus d'emoji sur le visage)
      case "honte":
        emoji(ctx, "💧", cx + fw * 0.62, ey - fw * (0.35 - ((s * 0.5) % 1) * 0.25), fw * 0.32, 0.3, p);
        break;
      case "bof":
        bulle(ctx, "¯\\_(ツ)_/¯", cx, ey - fw * 1.35, fw * 0.32, p);
        break;
      case "dodo":
        for (let i = 0; i < 3; i++) emoji(ctx, "💤", cx + fw * (0.9 + i * 0.25), ey - fw * (0.6 + ((s + i * 0.4) % 1.2) * 0.8), fw * (0.35 + i * 0.1), 0, p);
        break;
      // (🙈 cachée : elle se baisse — `corpsDesGags` —, sa tête surprise ; plus de singe sur le visage)
      case "cachee":
        break;
      case "salut":
        emoji(ctx, "🫡", cx + fw * 1.25, ey - fw * 0.5, fw * 0.8, Math.sin(s * 4) * 0.1, p * pop);
        break;
      case "muscles":
        emoji(ctx, "💪", cx + fw * 1.35, ey + fw * 1.2, fw * 0.9, 0, p * pop);
        emoji(ctx, "💪", cx - fw * 1.35, ey + fw * 1.2, fw * 0.9, 0, p * pop, true);
        break;
      case "lunettes":
        emoji(ctx, "🕶️", cx, tombe(ey + fw * 0.06), fw * 1.15, 0, presence(Math.max(k, 0.5)));
        break;
      case "couronne":
        emoji(ctx, "👑", cx, tombe(ey - fw * 1.05), fw * 0.95, Math.sin(s * 3) * 0.06, presence(Math.max(k, 0.5)));
        break;
      case "nuage":
        emoji(ctx, "🌧️", cx + Math.sin(s * 2.2) * fw * 0.25, ey - fw * 1.65, fw * 1.5, 0, p);
        break;
      case "boum": {
        const t = Math.min(1, k / 0.08);
        emoji(ctx, "💥", cx - fw * 1.3, ey - fw * 0.1, fw * 1.6 * t, 0, p);
        ctx.save();
        ctx.globalAlpha *= p;
        ctx.translate(cx - fw * 1.3, ey - fw * 0.1);
        ctx.rotate(-0.25);
        ctx.scale(t, t);
        ctx.font = `900 ${Math.round(fw * 0.62)}px "Arial Black", Impact, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = fw * 0.07;
        ctx.strokeStyle = "#1b0a17";
        ctx.strokeText("BOUM !", 0, 0);
        ctx.fillStyle = "#FFC23D";
        ctx.fillText("BOUM !", 0, 0);
        ctx.restore();
        break;
      }
      case "coeurs":
        for (let i = 0; i < 9; i++) {
          const v = (s * 0.5 + hasard(debut, i)) % 1;
          emoji(ctx, "❤️", cx + (hasard(debut, i + 20) - 0.5) * fw * 3.4, r.bas - v * (r.bas - r.haut + fw), fw * (0.35 + hasard(debut, i + 40) * 0.3), 0, p * (1 - v));
        }
        break;
      case "flammes":
        for (let i = -2; i <= 2; i++) emoji(ctx, "🔥", cx + i * fw * 0.7, r.bas - fw * 0.35, fw * (0.75 + 0.15 * Math.sin(s * 11 + i)), 0, p);
        break;
      // (les sons : une petite bulle, le temps du bruitage)
      case "badum":
        bulle(ctx, "🥁 Ba-dum-tss !", cx, ey - fw * 1.4, fw * 0.3, p);
        break;
      case "criquets":
        bulle(ctx, "🦗 cri… cri…", cx, ey - fw * 1.4, fw * 0.3, p);
        break;
      case "fanfare":
        emoji(ctx, "📯", cx + fw * 1.3, ey - fw * 0.9, fw * 0.8, -0.3, p * pop);
        break;
      case "sirene":
        emoji(ctx, "🚨", cx, ey - fw * 1.4, fw * 0.8, 0, p * (Math.sin(s * 18) > 0 ? 1 : 0.4));
        break;
      case "pouet":
        bulle(ctx, "💨 pouet !", cx, ey - fw * 1.4, fw * 0.3, p);
        break;
      case "klaxon":
        emoji(ctx, "📣", cx + fw * 1.3, ey - fw * 0.6, fw * 0.8, 0, p * pop);
        break;
      case "violon":
        emoji(ctx, "🎻", cx + fw * 1.2, ey + fw * 0.6, fw * 0.9, 0.4, p * pop);
        break;
      case "ding":
        emoji(ctx, "🔔", cx + fw * 1.1, ey - fw * 1.1, fw * 0.7, Math.sin(s * 20) * 0.3 * (1 - k), p);
        break;
      case "tada":
        bulle(ctx, "🥳 Ta-da !", cx, ey - fw * 1.4, fw * 0.32, p);
        break;
      case "vent":
        emoji(ctx, "🌬️", cx - fw * 1.6, ey - fw * 0.4, fw * 0.9, 0, p);
        break;
      // (les accessoires : dans sa main, ou sur sa tête)
      case "casquette":
        emoji(ctx, "🧢", cx, ey - fw * 0.95, fw * 1.2 * pop, -0.1, p);
        break;
      case "ballon":
        ctx.save();
        ctx.globalAlpha *= p;
        ctx.strokeStyle = "rgba(255,255,255,.8)";
        ctx.lineWidth = Math.max(1, fw * 0.02);
        ctx.beginPath();
        ctx.moveTo(cx + fw * 0.9, ey + fw * 1.3);
        ctx.lineTo(cx + fw * 1.4 + Math.sin(s * 1.5) * fw * 0.1, ey - fw * 1.2);
        ctx.stroke();
        ctx.restore();
        emoji(ctx, "🎈", cx + fw * 1.4 + Math.sin(s * 1.5) * fw * 0.1, ey - fw * 1.6, fw * 0.9 * pop, Math.sin(s * 1.5) * 0.1, p);
        break;
      case "guitare":
        emoji(ctx, "🎸", cx, ey + fw * 2.1, fw * 1.7 * pop, -0.5 + Math.sin(s * 8) * 0.05, p);
        break;
      case "selfie":
        emoji(ctx, "📱", cx + fw * 1.15, ey + fw * 0.3, fw * 0.8 * pop, -0.2, p);
        break;
      default:
        // (micro, café, pop-corn, rose, pizza, papier : dans sa main)
        if (gag.rayon === "accessoires") emoji(ctx, gag.e, cx + fw * 0.95, ey + fw * 1.25 + Math.sin(s * 2) * fw * 0.05, fw * 0.85 * pop, 0, p);
    }
  }
}

/** La police des bulles : celle des BD sur iPhone (Chalkboard), sinon une ronde. */
export const POLICE_BULLE = `"Chalkboard SE","Comic Sans MS","Marker Felt","Comic Neue",system-ui,sans-serif`;

/** Les lignes d'un texte, coupées aux espaces pour tenir dans `l` (au plus `max`, la dernière finie par « … »). */
function lignesDe(ctx: CanvasRenderingContext2D, texte: string, l: number, max: number): string[] {
  const out: string[] = [];
  let ici = "";
  for (const m of texte.split(" ")) {
    const essai = ici ? `${ici} ${m}` : m;
    if (ctx.measureText(essai).width > l && ici) {
      out.push(ici);
      ici = m;
    } else ici = essai;
  }
  if (ici) out.push(ici);
  if (out.length > max) {
    const l2 = out.slice(0, max);
    l2[max - 1] = `${l2[max - 1]}…`;
    return l2;
  }
  return out;
}

/**
 * 💭 (8 décembre 2026, le propriétaire : « plutôt une bulle BD, avec des petits ronds qui partent de la tête et arrivent sur
 * une grosse bulle dans laquelle il y aura le texte ; plus joli que cette pancarte qui n'est tenue par rien », et « la
 * pancarte cache toute la vidéo ») SA BULLE DE PENSÉE : un nuage à bords ronds au-dessus de sa tête, du côté où il y a de la
 * place (vers le milieu de l'image), et trois petits ronds qui montent de sa tête jusqu'à lui. Dessinée dans le repère de
 * l'écran (`r` : ses yeux et la largeur de son visage à l'écran) : elle ne sort jamais de l'image et ne tourne pas avec elle.
 */
export function penseeSurLaFigurine(ctx: CanvasRenderingContext2D, texte: string, r: Repere, maintenant: number, W: number, H: number) {
  if (!texte) return;
  const { cx, ey, fw } = r;
  const marge = Math.max(10, W * 0.03);
  const taille = Math.max(17, Math.min(W * 0.06, fw * 0.3));
  ctx.save();
  ctx.font = `800 ${Math.round(taille)}px ${POLICE_BULLE}`;
  const lMax = Math.min(W * 0.62, Math.max(fw * 2.6, taille * 7));
  const lignes = lignesDe(ctx, texte, lMax - taille * 1.2, 4);
  const lTexte = Math.max(...lignes.map((x) => ctx.measureText(x).width));
  const bw = Math.max(taille * 4, lTexte + taille * 1.6);
  const bh = lignes.length * taille * 1.22 + taille * 1.3;
  // (du côté où il y a de la place : vers le milieu de l'image)
  const dir = cx < W / 2 ? 1 : -1;
  let bx = cx + dir * fw * 0.75 + (dir > 0 ? 0 : -bw);
  bx = Math.max(marge, Math.min(W - marge - bw, bx));
  let by = ey - fw * 1.85 - bh;
  by = Math.max(marge + taille * 0.4, Math.min(H * 0.6, by));
  // (elle flotte doucement)
  const flotte = Math.sin(maintenant / 650) * fw * 0.04;
  by += flotte;
  // (les petits ronds : de sa tempe, vers le bas de la bulle)
  const [x0, y0] = [cx + dir * fw * 0.5, ey - fw * 0.95];
  const [x1, y1] = [Math.max(bx + bw * 0.2, Math.min(bx + bw * 0.8, cx + dir * fw * 0.9)), by + bh];
  const ronds = [0.12, 0.42, 0.72].map((k, i) => ({ x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k - Math.sin(Math.PI * k) * fw * 0.12, r: fw * (0.06 + i * 0.045) + taille * 0.08 * i }));
  // (le nuage : des ronds tout autour d'un ovale — d'abord leur contour, épais, puis leur blanc par-dessus)
  const [ox, oy, rx, ry] = [bx + bw / 2, by + bh / 2, bw / 2, bh / 2];
  const bosses: { x: number; y: number; r: number }[] = [];
  const n = Math.max(9, Math.round((bw + bh) / (taille * 1.15)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    bosses.push({ x: ox + Math.cos(a) * rx * 0.92, y: oy + Math.sin(a) * ry * 0.86, r: taille * (0.62 + 0.18 * Math.abs(Math.sin(i * 1.7))) });
  }
  const trait = Math.max(2.5, taille * 0.13);
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = taille * 0.6;
  ctx.shadowOffsetY = taille * 0.15;
  ctx.fillStyle = "#1b0a17";
  ctx.beginPath();
  for (const b of [...bosses, ...ronds]) {
    ctx.moveTo(b.x + b.r + trait, b.y);
    ctx.arc(b.x, b.y, b.r + trait, 0, Math.PI * 2);
  }
  ctx.moveTo(ox + rx + trait, oy);
  ctx.ellipse(ox, oy, rx + trait, ry + trait, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#fffdf7";
  ctx.beginPath();
  for (const b of [...bosses, ...ronds]) {
    ctx.moveTo(b.x + b.r, b.y);
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  }
  ctx.moveTo(ox + rx, oy);
  ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b0a17";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lignes.forEach((x, i) => ctx.fillText(x, ox, oy - ((lignes.length - 1) * taille * 1.22) / 2 + i * taille * 1.22));
  ctx.restore();
}

/** Ce qui couvre tout l'écran : confettis, éclair, vieux film. */
export function surTout(ctx: CanvasRenderingContext2D, l: readonly GagJoue[], maintenant: number, W: number, H: number) {
  for (const { gag, k, debut } of gagsEnCours(l, maintenant)) {
    const s = (k * gag.ms) / 1000;
    if (gag.cle === "confettis") {
      const couleurs = ["#FF2E9A", "#FFC23D", "#7AA2FF", "#5be3a0", "#ffffff"];
      ctx.save();
      for (let i = 0; i < 70; i++) {
        const x = hasard(debut, i) * W + Math.sin(s * 3 + i) * 20;
        const y = -30 + (s * (260 + hasard(debut, i + 99) * 260) + hasard(debut, i + 7) * 200) % (H + 60);
        ctx.fillStyle = couleurs[i % couleurs.length];
        ctx.globalAlpha = presence(k);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s * 6 + i);
        ctx.fillRect(-6, -10, 12, 20);
        ctx.restore();
      }
      ctx.restore();
    } else if (gag.cle === "eclair") {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k * 6) * 0.9;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      emoji(ctx, "⚡", W * 0.78, H * 0.18, W * 0.28, 0.2, presence(k));
    } else if (gag.cle === "vieux") {
      const p = presence(k);
      ctx.save();
      ctx.globalAlpha = 0.75 * p;
      ctx.globalCompositeOperation = "color";
      ctx.fillStyle = "#704214";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.25 * p;
      ctx.fillStyle = "#000";
      for (let i = 0; i < 160; i++) ctx.fillRect(hasard(Math.floor(maintenant / 60), i) * W, hasard(Math.floor(maintenant / 60), i + 300) * H, 2, 2);
      ctx.fillRect(hasard(Math.floor(maintenant / 120), 1) * W, 0, 2, H);
      const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,1)");
      ctx.globalAlpha = 0.6 * p;
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}

// ─── les bruitages : des notes et du bruit, jamais une voix ───
function note(ac: AudioContext, sortie: AudioNode, o: { f: number; f2?: number; a: number; d: number; type?: OscillatorType; g?: number; vibrato?: number }) {
  const t = ac.currentTime + o.a;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
  if (o.vibrato) {
    const lfo = ac.createOscillator();
    const lg = ac.createGain();
    lfo.frequency.value = 6;
    lg.gain.value = o.vibrato;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + o.d);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.g ?? 0.2, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
  osc.connect(g).connect(sortie);
  osc.start(t);
  osc.stop(t + o.d + 0.05);
}
function bruit(ac: AudioContext, sortie: AudioNode, o: { a: number; d: number; f: number; q?: number; g?: number; type?: BiquadFilterType; monte?: boolean }) {
  const t = ac.currentTime + o.a;
  const n = Math.max(1, Math.floor(ac.sampleRate * o.d));
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filtre = ac.createBiquadFilter();
  filtre.type = o.type ?? "bandpass";
  filtre.frequency.value = o.f;
  filtre.Q.value = o.q ?? 1;
  const g = ac.createGain();
  g.gain.setValueAtTime(o.monte ? 0.0001 : (o.g ?? 0.2), t);
  if (o.monte) {
    g.gain.exponentialRampToValueAtTime(o.g ?? 0.2, t + o.d * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
  } else g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
  src.connect(filtre).connect(g).connect(sortie);
  src.start(t);
}

/** Joue le bruitage d'un gag de son (rien pour les autres gags). */
export function jouerSon(ac: AudioContext, sortie: AudioNode, cle: string) {
  switch (cle) {
    case "badum":
      note(ac, sortie, { f: 150, f2: 60, a: 0, d: 0.18, g: 0.5 });
      note(ac, sortie, { f: 120, f2: 50, a: 0.2, d: 0.18, g: 0.5 });
      bruit(ac, sortie, { a: 0.42, d: 0.7, f: 7000, type: "highpass", g: 0.25 });
      break;
    case "criquets":
      for (let i = 0; i < 8; i++) note(ac, sortie, { f: 4300, a: Math.floor(i / 2) * 0.45 + (i % 2) * 0.09, d: 0.06, type: "square", g: 0.04 });
      break;
    case "fanfare":
      [523, 659, 784].forEach((f, i) => note(ac, sortie, { f, a: i * 0.14, d: 0.16, type: "sawtooth", g: 0.08 }));
      note(ac, sortie, { f: 1046, a: 0.45, d: 0.7, type: "sawtooth", g: 0.09 });
      break;
    case "sirene":
      for (let i = 0; i < 3; i++) note(ac, sortie, { f: 650, f2: 1250, a: i * 0.55, d: 0.5, type: "triangle", g: 0.12 });
      break;
    case "pouet":
      note(ac, sortie, { f: 230, f2: 85, a: 0, d: 0.5, type: "sawtooth", g: 0.14 });
      break;
    case "klaxon":
      for (let i = 0; i < 2; i++) {
        note(ac, sortie, { f: 400, a: i * 0.35, d: 0.25, type: "square", g: 0.07 });
        note(ac, sortie, { f: 505, a: i * 0.35, d: 0.25, type: "square", g: 0.07 });
      }
      break;
    case "violon":
      note(ac, sortie, { f: 660, f2: 495, a: 0, d: 1.6, type: "sawtooth", g: 0.06, vibrato: 9 });
      break;
    case "ding":
      note(ac, sortie, { f: 1568, a: 0, d: 1.3, g: 0.25 });
      note(ac, sortie, { f: 3136, a: 0, d: 0.8, g: 0.06 });
      break;
    case "tada":
      [523, 659, 784].forEach((f) => note(ac, sortie, { f, a: 0, d: 0.13, type: "triangle", g: 0.1 }));
      [523, 659, 784, 1046].forEach((f) => note(ac, sortie, { f, a: 0.18, d: 0.8, type: "triangle", g: 0.09 }));
      break;
    case "vent":
      bruit(ac, sortie, { a: 0, d: 1.8, f: 600, q: 0.7, g: 0.25, monte: true });
      break;
    case "boum":
      note(ac, sortie, { f: 110, f2: 35, a: 0, d: 0.6, g: 0.6 });
      bruit(ac, sortie, { a: 0, d: 0.5, f: 900, type: "lowpass", g: 0.4 });
      break;
  }
}
