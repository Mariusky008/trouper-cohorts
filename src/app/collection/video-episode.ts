/**
 * 🎬 LA VIDÉO VERTICALE D'UN ÉPISODE (phase 3, lot E5 — `docs/univers/suite.md`, 2.11 ; maquette validée le 4 décembre
 * 2026, https://claude.ai/artifact/4jHD4QgfBsDCP3GreZobe2, cadre « L'accord des deux, puis le partage »).
 *
 * Fabriquée **sur le téléphone**, jamais sur le serveur (le calcul de Vercel reste bas) : l'épisode est dessiné plan par
 * plan sur une toile en 720 × 1280, et enregistré en direct (`MediaRecorder`), avec les vraies voix des joueurs qui ont
 * donné leur accord. Sans accord, la figurine est une silhouette et sa voix ne part pas ; ses sous-titres restent
 * (décidé le 4 décembre 2026). Le passage est un plan sans l'image de la vidéo (les droits).
 */
import { MENTIONS_DUEL, dansLePartage, type CoteDuel, type DuelVu, type SalleDuel } from "@/lib/direct/duel-eclair";
import { PHRASES_EPISODE as P, debutDuPlan, nomDansLEpisode, ouEnEst, plansDeLEpisode, titreDeLEpisode, tribuneDuJoueur, type PlanEpisode } from "@/lib/direct/episode-duel";
import { minuteFrise } from "@/lib/direct/frise";
import { PHRASES_MOMENTS as PM, lignesDuMoment } from "@/lib/direct/moments-duel";
import { PHRASES_DUEL_DIRECT as PDD } from "@/lib/direct/duel-direct";

const L = 720;
const H = 1280;
const FOND = "#120c09";
const CREME = "#fff4e6";
const GRIS = "#cdb8a4";
const ROSE = "#ff2e9a";
const AMBRE = "#f5a23a";
const OR = "#f6b54b";
const POLICE = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

type Images = Map<string, HTMLImageElement | null>;
export type Partage = { figurine: Record<CoteDuel, boolean>; voix: Record<CoteDuel, boolean> };

/** Ce qui part de chaque joueur, pour moi qui partage. */
export function partageDe(duel: DuelVu, salle: SalleDuel): Partage {
  const moi: CoteDuel | null = duel.a.moi ? "a" : duel.b?.moi ? "b" : null;
  const x = (c: CoteDuel) => dansLePartage(duel.accord ?? { a: false, b: false }, c, moi, Boolean(salle.jeunes));
  return { figurine: { a: x("a").figurine, b: x("b").figurine }, voix: { a: x("a").voix, b: x("b").voix } };
}

/** Le meilleur format que ce téléphone sait enregistrer (mp4 sur iPhone, webm ailleurs) ; rien : pas de vidéo possible. */
export function formatVideo(): string | null {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)) return null;
  for (const t of ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]) if (MediaRecorder.isTypeSupported(t)) return t;
  return null;
}

function charger(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((ok) => {
    const i = new Image();
    // (une image d'un autre site sans CORS salirait la toile : elle n'est alors pas dessinée, une initiale la remplace)
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
}

function lignes(c: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
  const mots = texte.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let l = "";
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m;
    if (c.measureText(essai).width > largeur && l) {
      out.push(l);
      l = m;
    } else l = essai;
  }
  if (l) out.push(l);
  return out;
}

function texteCentre(c: CanvasRenderingContext2D, texte: string, y: number, o: { taille: number; poids?: number; couleur?: string; largeur?: number; haut?: boolean; italique?: boolean }): number {
  c.font = `${o.italique ? "italic " : ""}${o.poids ?? 800} ${o.taille}px ${POLICE}`;
  c.fillStyle = o.couleur ?? CREME;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const l = lignes(c, o.haut ? texte.toUpperCase() : texte, o.largeur ?? L - 120);
  const pas = o.taille * 1.08;
  const debut = y - ((l.length - 1) * pas) / 2;
  l.forEach((x, i) => c.fillText(x, L / 2, debut + i * pas));
  return l.length * pas;
}

function rond(c: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, l, h, r);
}

function pilule(c: CanvasRenderingContext2D, texte: string, x: number, y: number, o: { taille?: number; fond?: string; couleur?: string; centre?: boolean } = {}) {
  const t = o.taille ?? 26;
  c.font = `700 ${t}px ${POLICE}`;
  const l = c.measureText(texte).width + t * 1.2;
  const gauche = o.centre ? x - l / 2 : x;
  c.fillStyle = o.fond ?? "#261b16";
  rond(c, gauche, y - t * 0.95, l, t * 1.9, t);
  c.fill();
  c.fillStyle = o.couleur ?? CREME;
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.fillText(texte, gauche + t * 0.6, y);
}

/** Une tête : la figurine (si son accord le permet), sinon une silhouette ; une initiale si l'image n'a pas pu venir. */
function tete(c: CanvasRenderingContext2D, x: number, y: number, d: number, o: { img: HTMLImageElement | null; prenom: string; silhouette?: boolean; anneau?: string }) {
  c.save();
  if (o.anneau) {
    c.beginPath();
    c.arc(x, y, d / 2 + 8, 0, Math.PI * 2);
    c.fillStyle = o.anneau;
    c.fill();
  }
  c.beginPath();
  c.arc(x, y, d / 2, 0, Math.PI * 2);
  c.closePath();
  if (o.silhouette) {
    c.fillStyle = "#3a2c25";
    c.fill();
    c.setLineDash([8, 8]);
    c.strokeStyle = "rgba(255,244,230,.5)";
    c.lineWidth = 3;
    c.stroke();
    c.restore();
    return;
  }
  c.fillStyle = "#3a2433";
  c.fill();
  if (o.img) {
    c.clip();
    const r = o.img.naturalWidth / Math.max(1, o.img.naturalHeight);
    const l = r >= 1 ? d * r : d;
    const h = r >= 1 ? d : d / r;
    c.drawImage(o.img, x - l / 2, y - d / 2 - (h - d) * 0.12, l, h);
  } else {
    c.fillStyle = CREME;
    c.font = `800 ${d * 0.45}px ${POLICE}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText((o.prenom.trim()[0] ?? "?").toUpperCase(), x, y + 2);
  }
  c.restore();
}

function cadre(c: CanvasRenderingContext2D, duel: DuelVu, plan: PlanEpisode | undefined, penche: number) {
  c.fillStyle = FOND;
  c.fillRect(0, 0, L, H);
  const g1 = c.createRadialGradient(0, 0, 0, 0, 0, 560);
  g1.addColorStop(0, "rgba(245,162,58,.20)");
  g1.addColorStop(1, "rgba(245,162,58,0)");
  c.fillStyle = g1;
  c.fillRect(0, 0, L, H);
  const g2 = c.createRadialGradient(L, 180, 0, L, 180, 520);
  g2.addColorStop(0, "rgba(255,46,154,.16)");
  g2.addColorStop(1, "rgba(255,46,154,0)");
  c.fillStyle = g2;
  c.fillRect(0, 0, L, H);
  if (plan?.cle === "salle") {
    const x = L / 2 + penche * L * 0.45;
    const g = c.createRadialGradient(x, H * 0.45, 0, x, H * 0.45, 520);
    g.addColorStop(0, "rgba(245,162,58,.38)");
    g.addColorStop(1, "rgba(245,162,58,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, L, H);
  }
  // (les quatre coins roses, la signature des films)
  c.strokeStyle = ROSE;
  c.lineWidth = 6;
  const m = 28;
  const k = 44;
  for (const [x, y, dx, dy] of [
    [m, m, 1, 1],
    [L - m, m, -1, 1],
    [m, H - m, 1, -1],
    [L - m, H - m, -1, -1],
  ]) {
    c.beginPath();
    c.moveTo(x, y + dy * k);
    c.lineTo(x, y);
    c.lineTo(x + dx * k, y);
    c.stroke();
  }
  c.font = `800 24px ${POLICE}`;
  c.fillStyle = CREME;
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.fillText(P.emission.toUpperCase(), 70, 66);
  if (plan?.cle !== "generique" && duel.b) {
    c.font = `500 24px ${POLICE}`;
    c.fillStyle = GRIS;
    c.textAlign = "center";
    c.fillText(`${titreDeLEpisode(duel)} · ${P.vs(nomDansLEpisode(duel.a, true), nomDansLEpisode(duel.b))}`, L / 2, 118);
  }
}

/** Dessine l'épisode à l'instant `t` (secondes). */
export function dessiner(c: CanvasRenderingContext2D, duel: DuelVu, salle: SalleDuel, plans: PlanEpisode[], t: number, images: Images, partage: Partage) {
  const { i, part } = ouEnEst(plans, t);
  const plan = plans[i];
  cadre(c, duel, plan, salle.penche);
  const b = duel.b;
  if (!plan || !b) return;
  const joueur = (x: CoteDuel) => (x === "a" ? duel.a : b);
  const sa = (x: CoteDuel, d: number, cx: number, cy: number, anneau?: string) =>
    tete(c, cx, cy, d, { img: images.get(joueur(x).figurine ?? "") ?? null, prenom: joueur(x).prenom, silhouette: !partage.figurine[x], anneau });
  const camp = (x: CoteDuel) => duel.camps[joueur(x).camp - 1];
  if (plan.cle === "generique") {
    texteCentre(c, titreDeLEpisode(duel), 440, { taille: 104, poids: 900, haut: true });
    sa("a", 150, 220, 720);
    sa("b", 150, 500, 720);
    texteCentre(c, "⚔️", 720, { taille: 64 });
    c.font = `800 30px ${POLICE}`;
    c.fillStyle = CREME;
    c.textAlign = "center";
    c.fillText(duel.a.prenom, 220, 830);
    c.fillText(b.prenom, 500, 830);
    pilule(c, `${camp("a").e} ${camp("a").texte}`, L / 2, 940, { centre: true });
    pilule(c, `${camp("b").e} ${camp("b").texte}`, L / 2, 1020, { centre: true });
  } else if (plan.cle === "passage") {
    c.fillStyle = "#2b1f19";
    rond(c, 60, 200, L - 120, 520, 30);
    c.fill();
    c.strokeStyle = "rgba(245,162,58,.55)";
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = CREME;
    c.beginPath();
    c.moveTo(L / 2 - 30, 380);
    c.lineTo(L / 2 - 30, 470);
    c.lineTo(L / 2 + 45, 425);
    c.closePath();
    c.fill();
    texteCentre(c, P.passage, 540, { taille: 34 });
    pilule(c, `⏪ ${minuteFrise(duel.t ?? 0)}`, L / 2, 620, { centre: true, fond: AMBRE, couleur: FOND, taille: 30 });
    sa("a", 130, 230, 960);
    sa("b", 130, 490, 960);
  } else if ((plan.cle === "tour" || plan.cle === "moment") && plan.de) {
    const tour = duel.tours.find((x) => x.de === plan.de);
    if (!tour) return;
    // (✨ lot L3 : un moment — sa phrase seule, et ce que la salle y a fait, sans nom ni visage hors de ClikMe)
    const phrase = plan.cle === "moment" && plan.i !== undefined ? salle.montage?.phrases[plan.i] : undefined;
    const e = tour.arme === "voix" ? "🎙" : tour.arme === "pancarte" ? "🪧" : "⏪";
    pilule(c, `${e} ${joueur(plan.de).prenom} · ${camp(plan.de).e} ${camp(plan.de).texte}`, L / 2, 200, { centre: true });
    if (phrase) {
      pilule(c, PM.moment(plan.n ?? 1, plans.filter((x) => x.cle === "moment").length), L / 2, 270, { centre: true, fond: AMBRE, couleur: FOND, taille: 28 });
      // (hors de ClikMe : ce que la salle a fait, sans nom — « 🚶 passe chez Léa », « 😂 La salle a ri »)
      const ligne = lignesDuMoment(phrase.rx.map((x) => ({ ...x, prenom: "", figurine: null })), (x) => joueur(x).prenom, plan.de).at(-1);
      if (ligne && part > 0.15) pilule(c, ligne.texte, L / 2, tour.arme === "pancarte" ? 1080 : 770, { centre: true, taille: 28 });
    }
    if (tour.arme === "pancarte") {
      c.save();
      c.translate(L / 2, 470);
      c.rotate((-3 * Math.PI) / 180);
      c.fillStyle = CREME;
      rond(c, -300, -150, 600, 300, 20);
      c.fill();
      c.restore();
      c.fillStyle = "#a87a52";
      c.fillRect(L / 2 - 9, 618, 18, 150);
      c.save();
      c.translate(L / 2, 470);
      c.rotate((-3 * Math.PI) / 180);
      c.translate(-L / 2, -470);
      texteCentre(c, tour.texte ?? "", 470, { taille: 62, poids: 900, couleur: FOND, largeur: 540, haut: true });
      c.restore();
      sa(plan.de, 180, L / 2, 900);
    } else {
      const parle = tour.arme === "voix" && Math.floor(t * 4) % 2 === 0;
      sa(plan.de, 300, L / 2, 560, parle ? "rgba(245,162,58,.65)" : undefined);
      const sous = tour.arme === "voix" ? ((phrase ? phrase.texte : tour.texte) ?? "") : P.preuve(joueur(plan.de).prenom, tour.t ?? 0);
      if (sous) {
        c.font = `600 36px ${POLICE}`;
        const l = lignes(c, sous, L - 160).slice(0, 6);
        const h = l.length * 46 + 40;
        c.fillStyle = "rgba(28,20,17,.92)";
        rond(c, 60, 1180 - h - 40, L - 120, h, 24);
        c.fill();
        c.fillStyle = CREME;
        c.textAlign = "center";
        c.textBaseline = "middle";
        l.forEach((x, k) => c.fillText(x, L / 2, 1180 - h - 40 + 20 + 23 + k * 46));
      }
    }
  } else if (plan.cle === "salle") {
    texteCentre(c, P.penche, 230, { taille: 46 });
    const colonne = (l: SalleDuel["tribunes"]["a"], cx: number) => {
      l.slice(0, 12).forEach((x, k) => tete(c, cx - 105 + (k % 3) * 105, 360 + Math.floor(k / 3) * 100, 76, { img: images.get(x.figurine ?? "") ?? null, prenom: x.prenom }));
    };
    colonne(salle.tribunes.a, 190);
    colonne(salle.tribunes.b, 530);
    c.font = `700 24px ${POLICE}`;
    c.fillStyle = GRIS;
    c.textAlign = "center";
    c.fillText(tribuneDuJoueur(duel.a), 190, 790);
    c.fillText(tribuneDuJoueur(b), 530, 790);
    const passages = [...salle.passages].reverse();
    passages.slice(0, Math.max(1, Math.ceil(part * passages.length))).forEach((x, k) => pilule(c, `🚶 ${x.prenom} passe chez ${joueur(x.vers).prenom}`, L / 2, 900 + k * 90, { centre: true, taille: 30 }));
  } else if (plan.cle === "verdict") {
    const r = salle.resultat;
    if (!r) return;
    texteCentre(c, (duel.direct ? PDD.verdictDirect : P.verdict).toUpperCase(), 300, { taille: 28, couleur: AMBRE, poids: 700 });
    texteCentre(c, r.bascule === "egal" ? P.egal : P.basculeChez(nomDansLEpisode(joueur(r.bascule))), 430, { taille: 72, poids: 900, haut: true });
    r.mentions.forEach((x, k) => {
      const m = MENTIONS_DUEL.find((y) => y.cle === x.cle)!;
      const y = 620 + k * 110;
      c.fillStyle = "#1c1411";
      rond(c, 70, y - 42, L - 140, 84, 24);
      c.fill();
      c.font = `700 30px ${POLICE}`;
      c.fillStyle = CREME;
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(`${m.e} ${m.nom}`, 100, y);
      c.textAlign = "right";
      c.font = `800 30px ${POLICE}`;
      c.fillText(x.pour.map((z) => joueur(z).prenom).join(" et "), L - 100, y);
    });
    texteCentre(c, P.tribune, 1010, { taille: 40, couleur: OR, italique: true, poids: 700 });
  }
}

/**
 * Enregistre l'épisode en vidéo verticale, en direct (sa durée). `avance` : la seconde atteinte. Rend la vidéo, ou rien
 * si ce téléphone ne sait pas l'enregistrer.
 */
export async function fabriquerLaVideo(duel: DuelVu, salle: SalleDuel, avance: (t: number, total: number) => void, signal?: AbortSignal): Promise<Blob | null> {
  const type = formatVideo();
  const plans = plansDeLEpisode(duel, salle);
  if (!type || !plans.length) return null;
  const total = plans.reduce((n, p) => n + p.duree, 0);
  const partage = partageDe(duel, salle);
  const srcs = [duel.a.figurine, duel.b?.figurine ?? null, ...salle.tribunes.a.map((x) => x.figurine), ...salle.tribunes.b.map((x) => x.figurine)].filter((x): x is string => Boolean(x));
  const images: Images = new Map(await Promise.all([...new Set(srcs)].map(async (s) => [s, await charger(s)] as const)));
  const toile = document.createElement("canvas");
  toile.width = L;
  toile.height = H;
  const c = toile.getContext("2d");
  if (!c) return null;
  dessiner(c, duel, salle, plans, 0, images, partage);
  let flux: MediaStream;
  try {
    flux = toile.captureStream(30);
  } catch {
    return null;
  }
  // 🎙 les vraies voix, seulement de ceux qui l'ont permis (jamais de voix de synthèse)
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const audio = Ctx ? new Ctx() : null;
  const sortie = audio?.createMediaStreamDestination();
  // (✨ lot L3 : la voix d'un moment, de sa fenêtre seulement — elle tombe entre deux phrases, jamais au milieu)
  const voix: { debut: number; buffer: AudioBuffer; depuis: number; duree?: number }[] = [];
  if (audio && sortie) {
    const decodees = new Map<string, Promise<AudioBuffer | null>>();
    const decoder = (url: string) => {
      if (!decodees.has(url)) decodees.set(url, fetch(url).then((r) => r.arrayBuffer()).then((o) => audio.decodeAudioData(o)).catch(() => null));
      return decodees.get(url)!;
    };
    await Promise.all(
      plans.map(async (p, i) => {
        const tour = (p.cle === "tour" || p.cle === "moment") && p.de ? duel.tours.find((x) => x.de === p.de) : undefined;
        if (!tour || tour.arme !== "voix" || !tour.son || !p.de || !partage.voix[p.de]) return;
        const phrase = p.cle === "moment" && p.i !== undefined ? salle.montage?.phrases[p.i] : undefined;
        const buffer = await decoder(tour.son);
        // (sans sa voix : ses sous-titres restent)
        if (buffer) voix.push({ debut: debutDuPlan(plans, i), buffer, depuis: phrase?.a ?? 0, ...(phrase ? { duree: Math.max(0.1, phrase.b - phrase.a) } : {}) });
      }),
    );
    for (const x of sortie.stream.getAudioTracks()) flux.addTrack(x);
  }
  const morceaux: Blob[] = [];
  const rec = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 2_500_000 });
  rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
  const fini = new Promise<void>((ok) => (rec.onstop = () => ok()));
  rec.start(1000);
  if (audio && sortie) {
    await audio.resume().catch(() => undefined);
    const t0 = audio.currentTime + 0.05;
    for (const v of voix) {
      const src = audio.createBufferSource();
      src.buffer = v.buffer;
      src.connect(sortie);
      if (v.duree !== undefined) src.start(t0 + v.debut, v.depuis, v.duree);
      else src.start(t0 + v.debut);
    }
  }
  const depart = performance.now();
  await new Promise<void>((ok) => {
    const tic = () => {
      const t = (performance.now() - depart) / 1000;
      if (signal?.aborted || t >= total) return ok();
      dessiner(c, duel, salle, plans, t, images, partage);
      avance(t, total);
      requestAnimationFrame(tic);
    };
    requestAnimationFrame(tic);
  });
  dessiner(c, duel, salle, plans, total - 0.01, images, partage);
  await new Promise((ok) => setTimeout(ok, 250));
  rec.stop();
  await fini;
  await audio?.close().catch(() => undefined);
  for (const x of flux.getTracks()) x.stop();
  if (signal?.aborted) return null;
  return new Blob(morceaux, { type: type.split(";")[0] });
}
