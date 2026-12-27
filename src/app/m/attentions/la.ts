/** 🌌 ÊTRE LÀ (`docs/univers/album.md` § 36) : la buée, les lucioles, « Je pense à toi », l'aurore. */
import type { Trait } from "@/lib/direct/mini-attentions";
import { BRUIT, flouter, type Programme } from "./lumiere";
import { ouvrirDictee, type Dictee } from "./micro";
import { trou } from "./plaisir";
import { borne, hasard, lueur, pinceau, poser, toile, type Moment, type Point, type Scene } from "./scene";

/** La pluie ; `trou` : là où elle ne tombe plus. */
function pleuvoir(x: CanvasRenderingContext2D, s: Scene, t: number, n: number, a: number, abri?: { x: number; y: number; r: number }) {
  x.strokeStyle = `rgba(205,222,255,${a})`;
  x.lineWidth = 1.2;
  x.beginPath();
  for (let i = 0; i < n; i++) {
    const v = 0.7 + ((i * 37) % 60) / 100;
    const Y = ((((i * 0.618) % 1) + t * v * 1.4) % 1.1) * s.H * 0.8;
    const X = (((i * 0.381) % 1) + 1 - (Y / s.H) * 0.1) % 1 * s.W;
    if (abri && Math.hypot(X - abri.x, Y - abri.y) < abri.r) continue;
    x.moveTo(X, Y);
    x.lineTo(X - 2.5, Y + 17 * v);
  }
  x.stroke();
}
const enMilliemes = (s: Scene, p: Point): [number, number] => [Math.round(borne(p.x / s.W) * 1000), Math.round(borne(p.y / s.H) * 1000)];
/** (les points d'un trait sont écartés : il reste léger) */
const loin = (t: number[], [a, b]: [number, number], d: number) => !t.length || Math.hypot(t[t.length - 2] - a, t[t.length - 1] - b) >= d;

// ─── la buée ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const VITRE = `${BRUIT}
uniform sampler2D Tnet,Tflou,Tmain,Tgout;uniform vec2 R;uniform float air,monte;
vec3 perles(vec2 q,float c){vec2 i=floor(q/c),f=fract(q/c)-.5;vec2 o=(vec2(h(i),h(i+7.3))-.5)*.5;float r=.12+.3*h(i+3.1);vec2 d=(f-o)/r;float l=dot(d,d);return l<1.&&h(i+9.)>.35?vec3(d,sqrt(1.-l)):vec3(0);}
void main(){
  vec2 px=1./R;vec2 q=u*R;
  float m=texture2D(Tmain,u).r;
  float ouvert=smoothstep(.18,.72,m+.12*(n(q*.22)-.5)+air*1.25*(.6+.8*n(q*.012)));
  vec4 g=texture2D(Tgout,u);
  vec2 gr=vec2(texture2D(Tgout,u+vec2(px.x*2.,0)).r-texture2D(Tgout,u-vec2(px.x*2.,0)).r,texture2D(Tgout,u+vec2(0,px.y*2.)).r-texture2D(Tgout,u-vec2(0,px.y*2.)).r);
  vec2 gm=vec2(texture2D(Tmain,u+vec2(px.x*3.,0)).r-texture2D(Tmain,u-vec2(px.x*3.,0)).r,texture2D(Tmain,u+vec2(0,px.y*3.)).r-texture2D(Tmain,u-vec2(0,px.y*3.)).r);
  vec3 fl=texture2D(Tflou,u+(vec2(n(q*.09),n(q*.09+40.))-.5)*.02).rgb;
  float ep=.8+.32*n(q*.015)+.16*n(q*.07);
  vec3 bu=fl*(1.02)+vec3(.30,.31,.33)*.42*ep*(.45+dot(fl,vec3(.6)))+vec3(.025,.03,.04);
  bu*=mix(1.,.86,smoothstep(.6,1.2,dot(bu,vec3(.333))));
  bu*=.955+.09*h(floor(q*1.4));
  vec3 b=perles(q,5.5);if(b.z>0.)bu=mix(bu,texture2D(Tnet,u-b.xy*.05).rgb*.75+fl*.4+pow(max(0.,dot(b,normalize(vec3(-.5,-.7,.6)))),14.)*.35,.38);
  vec3 net=texture2D(Tnet,u+gm*.05).rgb;
  float bord=smoothstep(.05,.5,length(gm));
  vec3 co=mix(bu,net+bord*.10*max(0.,-gm.y*2.),ouvert);
  float a=mix(1.,bord*.85*(1.-air),ouvert);
  float go=smoothstep(.32,.5,g.r);
  vec2 nn=-gr*1.5;
  vec3 e=texture2D(Tnet,clamp(vec2(u.x,u.y)+nn*.32,0.,1.)).rgb*(.72+.6*clamp(nn.y+.5,0.,1.));
  e+=pow(max(0.,dot(normalize(vec3(nn*2.2,1.)),normalize(vec3(-.45,-.65,.62)))),26.)*.85;
  co=mix(co,e,go);a=max(a,go);
  gl_FragColor=vec4(co*a,a)*monte;}`;
type Goutte = { x: number; y: number; r: number; v: number; s: number; pousse?: true };

/** La buée monte là où ils sont, il y écrit du doigt ; l'autre l'essuie, et les revoit tous les deux, au même endroit. */
export function buee(s: Scene): Moment {
  const [W, H] = [Math.round(s.W), Math.round(s.H)];
  // (`main` : ce que le doigt a ouvert, en rouge ; `eau` : les gouttes)
  const [main, eau, petit] = [toile(W, H), toile(W, H), toile(16, 30)];
  const [m, g, p] = [pinceau(main, true), pinceau(eau), pinceau(petit, true)];
  let vitre: Programme | null = null;
  let gouttes: Goutte[] = Array.from({ length: 26 }, () => ({ x: hasard(0, W), y: hasard(0, H * 0.95), r: hasard(1.6, 4.2), v: 0, s: Math.random() }));
  let trait: Trait = s.trait.map((t) => [...t]);
  let avant: Point | null = null;
  let tient = false;
  let essuie = false;
  let air = 0;
  let mesure = 0;
  /** la buée qui monte */
  let monte = s.calme ? 1 : 0;
  const soleil = lueur(128, [[0, "#fff3c8e0"], [0.3, "#ffd98a70"], [1, "#ffb84a00"]]);
  /** (chez l'autre, il s'écrit sous ses yeux) */
  let ecrit = 0;
  const longueur = trait.reduce((n, t) => n + t.length / 2, 0);
  const DOIGT = W * 0.034;
  const noir = () => {
    m.fillStyle = "#000";
    m.fillRect(0, 0, W, H);
  };
  const frotter = (de: Point, a: Point, r: number) => {
    const n = Math.max(1, Math.floor(Math.hypot(a.x - de.x, a.y - de.y) / (r * 0.22)));
    for (let i = 1; i <= n; i++) {
      const [X, Y] = [de.x + ((a.x - de.x) * i) / n, de.y + ((a.y - de.y) * i) / n];
      const d = m.createRadialGradient(X, Y, r * 0.35, X, Y, r);
      d.addColorStop(0, "rgba(255,0,0,1)");
      d.addColorStop(1, "rgba(255,0,0,0)");
      m.fillStyle = d;
      m.fillRect(X - r, Y - r, r * 2, r * 2);
      for (const o of gouttes) if (Math.hypot(o.x - X, o.y - Y) < r * 0.7) o.r = 0;
    }
  };
  const point = (t: number[], i: number): Point => ({ x: (t[i] / 1000) * W, y: (t[i + 1] / 1000) * H });
  /** (des gouttes partent du bas des traits) */
  const couler = (combien: number) => {
    const { data } = m.getImageData(0, 0, W, H);
    for (let i = 0, n = combien; i < combien * 40 && n > 0; i++) {
      const [x, y] = [Math.floor(hasard(0, W)), Math.floor(hasard(H * 0.1, H * 0.6))];
      if (data[(y * W + x) * 4] <= 180 || data[((y + 7) * W + x) * 4] >= 60) continue;
      gouttes.push({ x, y: y + 3, r: hasard(2.6, 4.6), v: hasard(4, 26), s: Math.random(), pousse: true });
      n--;
    }
  };
  const ecrire = (points: number) => {
    let n = 0;
    for (const t of trait)
      for (let i = 0; i < t.length; i += 2, n++) {
        if (n < Math.floor(ecrit) || n >= points) continue;
        frotter(i ? point(t, i - 2) : point(t, i), point(t, i), DOIGT);
      }
    ecrit = points;
  };
  return {
    decor: "ici",
    async commence() {
      s.devant(true);
      if (s.pleut) s.son.souffle("pluie", 1900, 0.13, 0.45);
      noir();
      const net = await s.photo();
      if (s.parti() || !s.lumiere) return;
      vitre = s.lumiere.programme(VITRE);
      s.lumiere.texture(vitre, 0, net);
      s.lumiere.texture(vitre, 1, flouter(net, 4));
    },
    bas(ici) {
      if (s.prepare) {
        if (trait.length >= 60) return;
        trait.push(enMilliemes(s, ici));
      }
      tient = true;
      avant = ici;
      frotter(ici, ici, s.prepare ? DOIGT : W * 0.14);
    },
    bouge(ici) {
      if (!tient || essuie || !avant) return;
      const d = Math.hypot(ici.x - avant.x, ici.y - avant.y);
      frotter(avant, ici, s.prepare ? DOIGT : W * 0.14);
      s.son.souffle("vitre", 700 + Math.min(1500, d * 60), Math.min(0.09, 0.02 + d * 0.004), 3);
      avant = ici;
      const dernier = trait.at(-1);
      const la = enMilliemes(s, ici);
      if (s.prepare && dernier && loin(dernier, la, 14)) dernier.push(...la);
    },
    leve() {
      if (!tient) return;
      tient = false;
      s.son.souffle("vitre", 700, 0);
      couler(s.prepare ? 1 : 2);
      if (s.prepare) s.trace(trait);
    },
    efface() {
      trait = [];
      noir();
      gouttes = gouttes.filter((o) => !o.pousse);
      s.trace([]);
    },
    image(x, t, dt) {
      monte = Math.min(1, monte + dt / 1.1);
      // (d'abord la buée, puis les mots)
      if (monte === 1 && ecrit < longueur && !essuie) {
        ecrire(Math.min(longueur, s.calme || s.prepare ? longueur : ecrit + dt * Math.max(60, longueur / 2.4)));
        if (ecrit === longueur) couler(6);
      }
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#000";
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      gouttes = gouttes.filter((o) => o.r > 0.6 && o.y < H + 10);
      for (const o of gouttes) {
        if (o.v) {
          o.y += o.v * (0.35 + 1.4 * Math.max(0, Math.sin(t * 1.3 + o.s * 9))) * dt;
          o.x += Math.sin(o.y * 0.06 + o.s * 9) * 0.12;
          o.r -= dt * 0.05;
          const l = o.r * 0.8;
          const k = m.createRadialGradient(o.x, o.y, 0, o.x, o.y, l + 1.5);
          k.addColorStop(0, "#f00");
          k.addColorStop(1, "#f000");
          m.fillStyle = k;
          m.fillRect(o.x - l - 2, o.y - l - 2, l * 2 + 4, l * 2 + 4);
        }
        const R = o.r * 1.9;
        const k = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, R);
        k.addColorStop(0, "#f00");
        k.addColorStop(0.45, "rgba(255,0,0,.62)");
        k.addColorStop(1, "#f000");
        g.fillStyle = k;
        g.fillRect(o.x - R, o.y - R, R * 2, R * 2.2);
      }
      if (!s.prepare && !essuie && (mesure += dt) > 0.3) {
        mesure = 0;
        p.drawImage(main, 0, 0, 16, 30);
        const { data } = p.getImageData(0, 0, 16, 24);
        let somme = 0;
        for (let i = 0; i < data.length; i += 4) somme += data[i];
        if (somme / (data.length / 4) / 255 > 0.42) {
          essuie = true;
          tient = false;
          s.son.souffle("vitre", 700, 0);
          s.son.accord([523, 659, 784], 110, 0.05);
          s.fini("Ah, tu es là.");
        }
      }
      if (essuie) air = Math.min(1, air + dt / 2.4);
      if (vitre && s.lumiere) {
        s.lumiere.texture(vitre, 2, main);
        s.lumiere.texture(vitre, 3, eau);
        s.lumiere.peindre(vitre, { Tnet: 0, Tflou: 1, Tmain: 2, Tgout: 3, R: [s.W, s.H], air, monte });
      } else {
        // (sans WebGL : une vitre blanche, où l'on voit les traits en creux)
        x.globalAlpha = 0.8 * (1 - air) * monte;
        x.fillStyle = "#c9d3da";
        x.fillRect(0, 0, W, H);
        x.globalAlpha = 1 - air;
        x.globalCompositeOperation = "multiply";
        x.drawImage(main, 0, 0);
        x.globalCompositeOperation = "source-over";
        x.globalAlpha = 1;
      }
      if (!air) return;
      if (s.pleut) return pleuvoir(x, s, t, 46, 0.3 * air);
      // (la lumière revient avec eux)
      x.globalCompositeOperation = "lighter";
      poser(x, soleil, W * 0.78, H * 0.16, W * 0.75, air * (s.clair ? 0.75 : 0.3) * (0.94 + 0.06 * Math.sin(t)));
    },
  };
}

// ─── les lucioles ────────────────────────────────────────────────────────────────────────────────────────────────────────

const LUCIOLES = 260;
type Luciole = { x: number; y: number; vx: number; vy: number; a: number; f: number; s: number; d: number; l: number; c: [number, number] | null };

/** Il dessine dans la nuit ; chez l'autre, elles accourent sous son doigt, éclairent leurs visages, puis redessinent. */
export function lucioles(s: Scene): Moment {
  const { W, H } = s;
  const halo = lueur(32, [[0, "#ffffe6"], [0.07, "#fff3a0"], [0.16, "#e9e05699"], [0.4, "#b8c83a2e"], [1, "#90b02000"]]);
  const noirci = trou();
  const la: Luciole[] = Array.from({ length: LUCIOLES }, () => ({ x: hasard(0, W), y: hasard(H * 0.08, H * 0.75), vx: 0, vy: 0, a: hasard(0, 6), f: hasard(1.5, 4), s: hasard(0.55, 1.15), d: Math.random(), l: 0, c: null }));
  let trait: Trait = s.trait.map((t) => [...t]);
  let doigt: Point | null = null;
  let touche = 0;
  let forme = s.prepare;
  let depuis = 0;
  let age = 0;
  let tinte = 0;
  let jour = 0;
  /** Réparties le long des traits, à égale distance. */
  const viser = () => {
    const bouts = trait.flatMap((t) => {
      const l: { a: Point; b: Point; d: number }[] = [];
      for (let i = 0; i < t.length; i += 2) {
        const [a, b] = [Math.max(0, i - 2), i].map((k) => ({ x: (t[k] / 1000) * W, y: (t[k + 1] / 1000) * H }));
        l.push({ a, b, d: Math.max(0.5, Math.hypot(b.x - a.x, b.y - a.y)) });
      }
      return l;
    });
    const tout = bouts.reduce((n, x) => n + x.d, 0);
    let [k, passe] = [0, 0];
    la.forEach((o, i) => {
      if (!bouts.length) return void (o.c = null);
      const ou = (i / la.length) * tout;
      while (k < bouts.length - 1 && passe + bouts[k].d < ou) passe += bouts[k++].d;
      const { a, b, d } = bouts[k];
      const p = borne((ou - passe) / d);
      o.c = [a.x + (b.x - a.x) * p + hasard(-2.5, 2.5), a.y + (b.y - a.y) * p + hasard(-2.5, 2.5)];
    });
  };
  viser();
  return {
    decor: "ici",
    commence: () => undefined,
    bas(p) {
      doigt = p;
      if (s.prepare && trait.length < 60) {
        trait.push(enMilliemes(s, p));
        viser();
      }
    },
    bouge(p) {
      if (!doigt) return;
      doigt = p;
      const dernier = trait.at(-1);
      const ici = enMilliemes(s, p);
      if (!s.prepare || !dernier || !loin(dernier, ici, 14)) return;
      dernier.push(...ici);
      viser();
    },
    leve() {
      doigt = null;
      if (s.prepare) s.trace(trait);
    },
    efface() {
      trait = [];
      viser();
      s.trace([]);
    },
    image(x, t, dt) {
      const p = doigt;
      age += dt;
      if (!s.prepare && p && !forme) {
        touche += dt;
        if (t - tinte > 0.24) {
          tinte = t;
          s.son.note([587, 659, 784, 880, 988, 1175][Math.floor(Math.random() * 6)], 0.022, 1.2);
        }
        if (touche > 2.4) {
          forme = true;
          depuis = age;
          s.son.accord([392, 494, 587, 784, 988], 170);
          s.apres(2300, () => s.fini("C’est pour moi, ça\u00a0?"));
        }
      }
      x.fillStyle = s.clair ? "rgba(4,7,22,.84)" : "rgba(4,7,22,.66)";
      x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = "destination-out";
      let pres = 0;
      la.forEach((o, i) => {
        const vise = forme && o.c && (s.prepare || age - depuis > o.d * 1.3) ? o.c : null;
        let ax = Math.sin(t * 0.28 * o.f + o.a) * 26;
        let ay = Math.cos(t * 0.24 * o.f + o.a * 2) * 22;
        let frein = 1.2;
        const d = p ? Math.hypot(p.x - o.x, p.y - o.y) + 1 : 1e9;
        if (vise) {
          ax = (vise[0] - o.x) * 14 + ax * 0.5;
          ay = (vise[1] - o.y) * 14 + ay * 0.5;
          frein = 5.5;
          // (chez l'autre : frôlées, elles s'écartent)
          if (!s.prepare && p && d < 70) {
            ax -= ((p.x - o.x) / d) * 2600;
            ay -= ((p.y - o.y) / d) * 2600;
          }
        } else if (p && (!s.prepare || !o.c)) {
          const tire = (d - (26 + o.d * 74)) * 3.2;
          const [dx, dy] = [(p.x - o.x) / d, (p.y - o.y) / d];
          ax += dx * tire - dy * 130;
          ay += dy * tire + dx * 130;
          frein = 2.4;
          if (d < 130) pres++;
        } else {
          ax += o.x < 0 ? 90 : o.x > W ? -90 : 0;
          ay += o.y < H * 0.06 ? 90 : o.y > H * 0.78 ? -90 : 0;
        }
        o.vx = o.vx * (1 - frein * dt) + ax * dt;
        o.vy = o.vy * (1 - frein * dt) + ay * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.l = vise ? 0.72 + 0.28 * Math.sin(t * o.f + o.a) : borne(0.25 + 0.75 * Math.sin(t * o.f * 0.7 + o.a), 0.06, 1);
        if (i % 5 === 0) poser(x, noirci, o.x, o.y, W * 0.42, (s.clair ? 0.045 : 0.3) * o.l);
      });
      // (leur lumière arrive sur les visages)
      jour += ((forme ? 1 : borne(pres / 160)) - jour) * dt * 1.5;
      for (const k of ["g", "d"] as const) poser(x, noirci, s.places[k].x, s.places[k].haut + W * 0.12, W * 0.34, (s.clair ? 0.6 : 0.95) * jour);
      x.globalCompositeOperation = "lighter";
      for (const o of la) poser(x, halo, o.x, o.y, 11 * o.s * (W / 360), o.l);
    },
  };
}

// ─── « Je pense à toi » ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Les sillons d'un pouce, en lumière. */
function dessinerEmpreinte() {
  const N = 260;
  const c = toile(N, N * 1.3);
  const x = pinceau(c);
  const im = x.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++)
    for (let i = 0; i < N; i++) {
      const [a, b] = [(i / N - 0.5) * 2, (j / c.height - 0.5) * 2];
      const sillon = Math.hypot(a * 1.25 + 0.1 * Math.sin(b * 5), (b + 0.12) * 0.8 + a * a * 0.3) * 62 + Math.sin(a * 7 + b * 3) * 1.1 + Math.sin(a * 3 - b * 9) * 0.8;
      const v = borne(0.5 + 1.5 * Math.sin(sillon)) * borne((1 - (a * a + b * b)) * 2.6) * (0.62 + 0.38 * Math.sin(i * 0.5 + j * 0.9) * Math.sin(j * 0.33 - i * 0.27));
      im.data.set([255, 226, 178, 255 * v], (j * N + i) * 4);
    }
  x.putImageData(im, 0, 0);
  return c;
}

/** Il appuie son pouce, l'empreinte bat ; l'autre pose le sien dessus, la pluie s'arrête et le soleil se lève. */
export function paume(s: Scene): Moment {
  const { W, H } = s;
  const empreinte = dessinerEmpreinte();
  const braise = lueur(128, [[0, "#ffe2a8cc"], [0.25, "#ffae5c80"], [0.6, "#ff7a3d26"], [1, "#ff602000"]]);
  const [a = 500, b = 360] = s.trait[0] ?? [];
  let ou: Point = { x: (borne(a, 180, 820) / 1000) * W, y: (borne(b, 200, 600) / 1000) * H };
  let laisse = s.prepare && !s.trait.length ? 0 : 1;
  let tient = false;
  let r = 0;
  let bat = 0;
  let ouvert = false;
  let fane = 1;
  const plein = Math.hypot(W, H);
  return {
    decor: "pluie",
    async commence() {
      s.cercle(0, 0, 0);
      await s.autreLumiere("aube");
    },
    bas(p) {
      if (s.prepare) {
        ou = { x: borne(p.x, W * 0.18, W * 0.82), y: borne(p.y, H * 0.2, H * 0.6) };
        laisse = 0;
        s.trace([]);
        tient = true;
      } else if (Math.hypot(p.x - ou.x, p.y - ou.y) < W * 0.24) tient = true;
      else s.aide("Juste sur son empreinte");
    },
    leve() {
      if (s.prepare && tient) {
        if (laisse > 0.9) {
          laisse = 1;
          s.trace([enMilliemes(s, ou)]);
          s.aide("Ton empreinte est là");
        } else {
          laisse = 0;
          s.aide("Un peu plus longtemps");
        }
      }
      tient = false;
    },
    image(x, t, dt) {
      if (tient) laisse = Math.min(1, laisse + dt / 1.6);
      if (s.prepare) r += ((tient ? W * 0.34 * laisse : 0) - r) * dt * 3;
      else if (tient || ouvert) {
        r = Math.min(plein, r + (30 + r * 1.15) * dt);
        if (r === plein && !ouvert) {
          ouvert = true;
          s.son.accord([440, 554, 659, 880]);
          s.fini("Moi aussi, je pense à toi.");
        }
      } else r = Math.max(0, r - (60 + r * 1.6) * dt);
      s.cercle(ou.x, ou.y, r);
      if (t - bat > 0.95) {
        bat = t;
        if (!ouvert && laisse) [[62, 0], [50, 0.17]].forEach(([f, retard]) => s.son.coup(f * 1.6, f, tient ? 0.7 : 0.3, 0.26, retard));
      }
      const depuis = t - bat;
      const pouls = Math.exp(-depuis * 7) + 0.7 * Math.exp(-Math.abs(depuis - 0.19) * 13);
      if (!ouvert) pleuvoir(x, s, t, 80, 0.5, { ...ou, r });
      s.son.souffle("pluie", 1900, ouvert ? 0 : 0.2 * (1 - r / plein), 0.45);
      if (r > 4 && r < plein) {
        const g = x.createRadialGradient(ou.x, ou.y, Math.max(0, r - W * 0.16), ou.x, ou.y, r + W * 0.05);
        g.addColorStop(0, "#ffb86000");
        g.addColorStop(0.75, "#ffd8a0a0");
        g.addColorStop(1, "#ff905000");
        x.fillStyle = g;
        x.fillRect(0, 0, W, H);
      }
      if (ouvert) fane = Math.max(0, fane - dt * 0.5);
      const force = laisse * fane;
      if (force > 0) {
        x.globalCompositeOperation = "lighter";
        poser(x, braise, ou.x, ou.y, W * (0.27 + 0.06 * pouls) * (tient ? 1.25 : 1), force * (0.62 + 0.38 * pouls));
        const e = W * 0.2 * (1 + 0.03 * pouls);
        x.globalAlpha = force * (0.7 + 0.3 * pouls);
        x.drawImage(empreinte, ou.x - e / 2, ou.y - e * 0.65, e, e * 1.3);
      } else if (s.prepare && !tient) {
        x.setLineDash([4, 7]);
        x.strokeStyle = "#ffffff80";
        x.lineWidth = 2;
        x.beginPath();
        x.ellipse(ou.x, ou.y, W * 0.1, W * 0.13, 0, 0, 7);
        x.stroke();
        x.setLineDash([]);
      }
    },
  };
}

// ─── l'aurore ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const AURORE = `${BRUIT}
uniform vec2 R;uniform float t;uniform vec3 v,d;
void main(){
  float a=R.x/R.y;vec2 p=vec2((u.x-.5)*a,1.-u.y);vec2 k=vec2((d.x-.5)*a,1.-d.y);float pr=d.z*exp(-dot(p-k,p-k)*26.);
  p.x+=pr*.10*sin(t*3.+p.y*20.);vec3 c=vec3(0);
  for(int i=0;i<4;i++){float f=float(i);
    float x=p.x*(2.+f*.35)+f*3.7+t*(.05+.02*f);
    x+=.35*n(vec2(x*1.4,t*.16+f*5.));
    float b=.50+f*.055+(.10+.10*v.x)*sin(x*2.1+t*.33+f*1.9)+.07*(n(vec2(x*3.,t*.3+f))-.5)+pr*.09;
    float y=p.y-b;
    float ray=.14+.95*pow(n(vec2(x*20.+4.*sin(y*3.+f),t*(.5+v.z)+f*9.)),1.6);ray*=.6+.55*n(vec2(x*62.,t*.9+f));
    float ht=(.10+.26*v.y+.10*n(vec2(x*4.,t*.4+f*3.)))*(1.+pr);
    float e=smoothstep(-.022,.02,y)*exp(-max(y,0.)/ht)*ray;
    float hh=clamp(y/(ht*2.1),0.,1.);
    vec3 co=mix(vec3(.16,1.,.52),vec3(.10,.72,.95),smoothstep(0.,.45,hh));co=mix(co,vec3(.72,.24,.95),smoothstep(.35,.9,hh));
    co+=vec3(.95,.25,.55)*exp(-abs(y+.004)*90.)*.5*v.z;
    c+=co*e*(.24+.62*v.y+pr*.35)*(1.-f*.14);}
  c*=smoothstep(.22,.42,p.y);c=1.-exp(-c*1.35);
  gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*.35);}`;

/** Il parle, sa voix devient une aurore ; l'autre touche le ciel pour l'écouter, et la caresse. `dictee` : ce que son micro a pris. */
export function aurore(s: Scene): Moment {
  const { W, H } = s;
  const etoiles = Array.from({ length: 90 }, () => [Math.random() * W, Math.random() * H * 0.5, hasard(0.3, 1.1), hasard(0, 6)]);
  let programme: Programme | null = null;
  let doigt: Point | null = null;
  const suit = [0.5, 0.5, 0];
  let force = [0, 0, 0];
  let dictee: Dictee | null = null;
  let demande = false;
  let joue: Awaited<ReturnType<Scene["son"]["jouer"]>> = null;
  let charge = false;
  let analyse: AnalyserNode | null = null;
  let spectre = new Uint8Array(0);
  const ecouter = () => {
    const c = s.son.contexte();
    const sortie = s.son.sortie();
    if (!c || !sortie || charge || (joue && !joue.finie())) return;
    charge = true;
    analyse = c.createAnalyser();
    analyse.fftSize = 256;
    analyse.smoothingTimeConstant = 0.72;
    analyse.connect(sortie);
    void s.son.jouer(s.voix, { vers: analyse }).then((x) => {
      charge = false;
      if (s.parti()) return x?.arreter();
      joue = x;
      if (!x) return s.aide("Sa voix n’arrive pas. Réessaie dans un instant.");
      s.aide("Caresse le ciel du doigt");
      s.apres(Math.max(1500, x.duree * 1000 + 500), () => s.fini("Encore une fois."));
    });
  };
  return {
    decor: "nuit",
    commence() {
      programme = s.lumiere?.programme(AURORE) ?? null;
    },
    bas(p) {
      doigt = p;
      // (déjà enregistrée, il la réécoute ; « Recommencer » l'efface)
      if (!s.prepare || s.voix) return ecouter();
      if (dictee) {
        analyse = dictee.analyse;
        dictee.commencer();
        return s.aide("On t’écoute…");
      }
      if (demande) return;
      demande = true;
      void ouvrirDictee().then((d) => {
        demande = false;
        if (s.parti()) return d?.couper();
        dictee = d;
        s.aide(d ? "C’est ouvert. Garde le doigt appuyé, et parle" : "Ton micro est fermé. Ouvre-le dans les réglages.");
      });
    },
    bouge: (p) => void (doigt &&= p),
    leve() {
      doigt = null;
      if (!s.prepare || !dictee || s.voix) return;
      void dictee.finir().then((donnees) => {
        if (s.parti()) return;
        if (!donnees) return s.aide("Trop court. Garde le doigt appuyé, et parle");
        s.voix = donnees;
        s.trace([[500, 500]]);
        s.aide("Touche le ciel pour te réécouter");
      });
    },
    efface() {
      joue?.arreter();
      joue = null;
      s.voix = "";
      s.trace([]);
      s.aide("Garde le doigt appuyé, et parle");
    },
    quitte() {
      joue?.arreter();
      dictee?.couper();
    },
    image(x, t, dt) {
      const parle = joue ? !joue.finie() : Boolean(s.prepare && doigt && dictee);
      let v = s.prepare ? [0.1, 0.06, 0] : [0.15, 0.1 + 0.04 * Math.sin(t), 0];
      if (parle && analyse) {
        if (spectre.length !== analyse.frequencyBinCount) spectre = new Uint8Array(analyse.frequencyBinCount);
        analyse.getByteFrequencyData(spectre);
        const moyenne = (a: number, b: number) => spectre.slice(a, b).reduce((n, y) => n + y, 0) / (b - a) / 255;
        v = [borne(moyenne(1, 5) * 1.25), borne(moyenne(1, 24) * 2), borne(moyenne(12, 60) * 2.6)];
      }
      force = force.map((a, i) => a + (v[i] - a) * Math.min(1, dt * (v[i] > a ? 9 : 2.6)));
      if (doigt) {
        suit[0] += (doigt.x / W - suit[0]) * dt * 7;
        suit[1] += (doigt.y / H - suit[1]) * dt * 7;
      }
      suit[2] += ((doigt ? 1 : 0) - suit[2]) * dt * 3;
      if (programme) s.lumiere?.peindre(programme, { R: [W, H], t: t % 3000, v: force, d: suit });
      x.fillStyle = "#dfe6ff";
      for (const [X, Y, r, a] of etoiles) {
        x.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.6 + a));
        x.beginPath();
        x.arc(X, Y, r, 0, 7);
        x.fill();
      }
      x.globalAlpha = 1;
      // (sa lumière tombe sur eux)
      x.globalCompositeOperation = "lighter";
      const g = x.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.6, W * 0.75);
      g.addColorStop(0, `rgba(60,255,170,${(programme ? 0.12 : 0.5) * force[1]})`);
      g.addColorStop(1, "rgba(60,120,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    },
  };
}
