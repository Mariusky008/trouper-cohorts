/** ☕ ON SE VOIT ? (`docs/univers/album.md` § 35) : un café, un tour, ce soir. On y répond d'un geste ; « Pas cette fois » dit non. */
import { chargerMarche, type Marche } from "../marche";
import { BRUIT, type Programme } from "./lumiere";
import { doree, vapeur } from "./plaisir";
import { borne, hasard, lueur, pinceau, poser, toile, type Moment, type Point, type Scene } from "./scene";

/** La plus grande écriture qui tient dans `large`. */
function ecriture(x: CanvasRenderingContext2D, police: string, lignes: string[], depart: number, large: number) {
  let t = depart;
  do {
    t -= 2;
    x.font = `600 ${t}px ${police}`;
  } while (t > 20 && Math.max(...lignes.map((l) => x.measureText(l).width)) > large);
  return t;
}

// ─── un café ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const [TABLE_L, TABLE_H] = [860, 1720];
const N = 384;
const TASSE = `${BRUIT}
uniform sampler2D Tt,Tm;uniform vec2 R;uniform vec3 c;
void main(){
  vec2 q=u*R;float s=max(R.x/860.,R.y/1720.);vec2 o=(R-vec2(860.,1720.)*s)*.5;vec2 v=(q-o)/(vec2(860.,1720.)*s);
  vec3 b=texture2D(Tt,v).rgb;vec2 d=(q-c.xy)/c.z;float r=length(d);
  if(r<1.02){vec2 w=d*.5+.5;float px=1./384.;float m=texture2D(Tm,w).r;
    float gx=texture2D(Tm,w+vec2(px*2.,0)).r-texture2D(Tm,w-vec2(px*2.,0)).r,gy=texture2D(Tm,w+vec2(0,px*2.)).r-texture2D(Tm,w-vec2(0,px*2.)).r;
    float tex=.6*n(d*9.+3.)+.4*n(d*30.);float bu=n(d*120.);
    vec3 cr=mix(vec3(.40,.19,.07),vec3(.66,.38,.17),tex)*(.92+.14*bu);cr=mix(cr,vec3(.27,.115,.04),smoothstep(.80,1.,r));
    vec3 la=vec3(.97,.90,.79)*(.95+.07*n(d*70.));float k=smoothstep(.30,.62,m+.05*(bu-.5));
    vec3 co=mix(cr,la,k)*(1.+(gx*-.35+gy*-.35)*.8);
    float lu=.80+.34*(-d.x*.6+-d.y*.5);lu*=1.-.38*smoothstep(.74,1.,-d.x*.72-d.y*.7+.12);
    co*=lu;co+=vec3(1.,.93,.82)*.10*smoothstep(.55,0.,length(d-vec2(-.35,-.5)))*(1.-k*.6);
    b=mix(b,co,smoothstep(1.005,.975,r));}
  gl_FragColor=vec4(b,1.);}`;
/** Le lait qu'on remue : chaque passage le déplace un peu. */
const MOUSSE = `uniform sampler2D Tm;uniform vec3 cuiller;uniform vec2 v;uniform float tour;
void main(){vec2 w=vec2(u.x,1.-u.y);vec2 d=w-cuiller.xy;vec2 a=w-v*exp(-dot(d,d)/(cuiller.z*cuiller.z));vec2 e=a-.5;float g=tour*exp(-dot(e,e)*7.);float s=sin(g),k=cos(g);a=vec2(e.x*k-e.y*s,e.x*s+e.y*k)+.5;gl_FragColor=vec4(texture2D(Tm,a).rgb,1.);}`;

/** Il écrit l'heure dans la mousse ; l'autre remue, et les voilà assis tous les deux, une tasse à la main. */
export function cafe(s: Scene): Moment {
  const { W, H } = s;
  const L = s.lumiere;
  const buee = vapeur();
  const k = Math.max(W / TABLE_L, H / TABLE_H);
  const c = [W / 2, H / 2 + (780 - TABLE_H / 2) * k, 250 * k];
  let images: HTMLImageElement[] = [];
  let lait: HTMLCanvasElement | null = null;
  let tasse: Programme | null = null;
  let mousse: Programme | null = null;
  /** les deux images du lait, qui s'échangent quand on remue */
  let deux: { t: { textures: WebGLTexture[] }; f: WebGLFramebuffer }[] = [];
  let doigt: Point | null = null;
  let avant: Point = { x: 0, y: 0 };
  let remue = 0;
  let bu = 0;
  let oui = true;
  let fumee: { x: number; y: number; t: number; r: number; v: number; s: number; a: number }[] = [];

  /** Le lait versé en lettres. */
  const verser = () => {
    lait = toile(N, N);
    const x = pinceau(lait);
    x.fillStyle = "#000";
    x.fillRect(0, 0, N, N);
    x.fillStyle = x.strokeStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.lineJoin = "round";
    const mots = s.mot.trim() || "?";
    const i = mots.length > 7 ? mots.indexOf(" ", Math.min(4, Math.floor(mots.length / 3))) : -1;
    const lignes = i > 0 && i < mots.length - 2 ? [mots.slice(0, i), mots.slice(i + 1)] : [mots];
    const t = ecriture(x, s.police, lignes, 186, N * (lignes.length > 1 ? 0.68 : 0.76));
    x.lineWidth = 7;
    lignes.forEach((l, j) => {
      const y = N / 2 + (j - (lignes.length - 1) / 2) * t * 0.78;
      x.fillText(l, N / 2, y);
      x.strokeText(l, N / 2, y);
    });
    if (!L) return;
    const { gl } = L;
    if (!deux.length) deux = [0, 1].map(() => ({ t: { textures: [] }, f: gl.createFramebuffer()! }));
    for (const d of deux) {
      L.texture(d.t, 1, lait);
      gl.bindFramebuffer(gl.FRAMEBUFFER, d.f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, d.t.textures[1], 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const prendreLeLait = () => {
    if (!L) return;
    L.gl.activeTexture(L.gl.TEXTURE1);
    L.gl.bindTexture(L.gl.TEXTURE_2D, deux[0].t.textures[1]);
  };
  const passer = (cuiller: number[], v: number[], tour: number) => {
    if (!L || !mousse) return;
    prendreLeLait();
    L.gl.bindFramebuffer(L.gl.FRAMEBUFFER, deux[1].f);
    L.peindre(mousse, { Tm: 1, cuiller, v, tour }, N, N);
    L.gl.bindFramebuffer(L.gl.FRAMEBUFFER, null);
    deux.reverse();
  };
  const boire = (dit: boolean) => {
    if (bu || s.prepare) return;
    oui = dit;
    bu = 0.001;
    s.son.accord([392, 523, 659, 784]);
  };
  return {
    decor: "pont",
    async commence() {
      s.devant(true);
      images = await Promise.all(["table.jpg", "tasse.webp"].map((i) => s.image(`/mini/attentions/${i}`)));
      if (s.parti()) return;
      if (L) {
        tasse = L.programme(TASSE);
        mousse = L.programme(MOUSSE);
        L.texture(tasse, 0, images[0]);
      }
      verser();
    },
    change: verser,
    bas: (p) => void (doigt = avant = p),
    bouge: (p) => void (doigt &&= p),
    leve() {
      doigt = null;
      s.son.souffle("vitre", 700, 0);
    },
    refuse: () => boire(false),
    image(x, t, dt) {
      if (!lait) return;
      if (doigt && bu < 1) {
        const large = 2 * c[2];
        const v = [(doigt.x - avant.x) / large, (doigt.y - avant.y) / large];
        const l = Math.hypot(...v);
        if (l > 0.002) {
          const frein = Math.min(1, 0.16 / l) * 0.9;
          passer([(doigt.x - c[0]) / large + 0.5, (doigt.y - c[1]) / large + 0.5, 0.15], [v[0] * frein, v[1] * frein], 0);
          if (Math.hypot(doigt.x - c[0], doigt.y - c[1]) < c[2] * 1.1) remue += l;
          avant = doigt;
        }
        s.son.souffle("vitre", 2300, l > 0.002 ? Math.min(0.1, 0.012 + l * 0.2) : 0, 6);
        if (remue > 3.2) boire(true);
      }
      if (bu) {
        const deja = bu;
        bu += dt;
        if (bu < 1.9) passer([0, 0, 1], [0, 0], dt * 5 * Math.sin(Math.min(1, bu / 1.9) * Math.PI));
        if (deja < 2.3 && bu >= 2.3) s.fini(oui ? "J’arrive." : "Pas cette fois.", oui);
      }
      const fond = borne((bu - 1.1) / 1.2);
      s.opacite(1 - fond);
      if (fond < 1 && L && tasse) {
        prendreLeLait();
        L.peindre(tasse, { Tt: 0, Tm: 1, R: [W, H], c });
      } else if (fond < 1) {
        // (sans WebGL : la même table, et l'heure posée sur le café)
        x.globalAlpha = 1 - fond;
        s.peindre(x, images[0], (W - TABLE_L * k) / 2, (H - TABLE_H * k) / 2, TABLE_L * k, TABLE_H * k);
        x.fillStyle = "#8a4d20";
        x.beginPath();
        x.arc(c[0], c[1], c[2], 0, 7);
        x.fill();
        x.globalAlpha = (1 - fond) * borne(1 - remue / 3.2) * (bu ? 0 : 1);
        x.globalCompositeOperation = "screen";
        x.drawImage(lait, c[0] - c[2], c[1] - c[2], c[2] * 2, c[2] * 2);
        x.globalCompositeOperation = "source-over";
      }
      // la vapeur : au-dessus de la tasse, puis elle remplit l'écran et s'ouvre sur eux
      const nuage = bu > 0.1 && bu < 1.7;
      const places = [s.places.g.x + W * 0.02, s.places.d.x + W * 0.02];
      if (oui || !fond)
        if (Math.random() < dt * (nuage ? 60 : 9))
          fumee.push(
            fond >= 1
              ? { x: places[Math.floor(Math.random() * 2)] + hasard(-5, 5), y: H * 0.69, t: 0, r: W * 0.025, v: 26, s: hasard(0, 6), a: 0.3 }
              : { x: c[0] + hasard(-0.6, 0.6) * c[2] * (nuage ? 2.2 : 1), y: c[1] + hasard(-0.4, 0.5) * c[2] * (nuage ? 2.4 : 1), t: 0, r: W * (nuage ? 0.3 : 0.13), v: 38, s: hasard(0, 6), a: nuage ? 0.55 : 0.2 },
          );
      if (fond > 0 && oui) {
        x.globalAlpha = fond;
        const l = Math.min(W, H * 0.62) * 0.2;
        const h = (l * 190) / 256;
        for (const X of places) s.peindre(x, images[1], X - l / 2, H * 0.728 - h * 0.84, l, h);
      }
      for (const p of fumee) {
        p.t += dt;
        p.y -= p.v * dt;
        p.x += Math.sin(p.t * 1.7 + p.s) * 10 * dt;
        const v = p.t / 3;
        poser(x, buee, p.x, p.y, p.r * (0.6 + v * 1.4), p.a * Math.sin(borne(v) * Math.PI));
      }
      fumee = fumee.filter((p) => p.t < 3);
    },
  };
}

// ─── un tour ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** `bas` : on coupe le bas de l'image. */
const LIEUX = [
  { src: "/mini/creer/parc.webp", bas: 1 },
  { src: "/mini/mondes/plage.jpg", bas: 0.95 },
  { src: "/mini/decors/detective.jpg", bas: 1 },
];
const LIEU_S = 3.1;
/** Ses images, et le morceau qui se répète sans qu'on voie la couture : les deux instants où il est dans la même pose. */
type Marcheur = { images: Marche["images"]; de: number; a: number };
function boucler({ images }: Marche): Marcheur {
  const [l, h] = [20, 36];
  const petites = images.map((i) => {
    const g = pinceau(toile(l, h), true);
    g.drawImage(i.img, 0, 0, l, h);
    return g.getImageData(0, 0, l, h).data;
  });
  let [de, a, mieux] = [0, images.length - 1, Infinity];
  // (un pas de chaque pied dure à peu près une seconde : douze images)
  for (let i = 2; i < petites.length; i++)
    for (let j = i + 9; j < Math.min(petites.length, i + 26); j++) {
      let ecart = 0;
      for (let k = 0; k < petites[i].length; k += 3) ecart += Math.abs(petites[i][k] - petites[j][k]);
      if (ecart < mieux) [de, a, mieux] = [i, j, ecart];
    }
  return { images, de, a };
}

/** Tant qu'il garde le doigt posé, ils marchent ensemble ; pas encore filmés, on avance à leur place, et ils sont assis à l'arrivée. */
export function balade(s: Scene): Moment {
  const { W, H } = s;
  const ombre = lueur(64, [[0, "#000c"], [0.5, "#0006"], [1, "#0000"]]);
  let lieux: HTMLImageElement[] = [];
  let eux: [Marcheur, Marcheur] | null = null;
  let tient = false;
  let ou = 0;
  let pas = 0;
  let f = 0;
  let arrive = false;
  /** 1 : la promenade ; 0 : eux deux, assis */
  let voile = 0;
  const haut = Math.min(H * 0.42, W * 0.86);
  const sol = H * 0.775;
  const place = (k: "g" | "d") => (eux ? { x: W * (k === "g" ? 0.32 : 0.68), y: sol - haut - 8 } : undefined);
  const demander = () => void (s.mot.trim() && !tient && !arrive && s.dit(s.prepare ? "g" : "d", s.mot, place(s.prepare ? "g" : "d")));
  const lieu = (x: CanvasRenderingContext2D, i: number, avance: number, a: number) => {
    const im = lieux[i];
    if (!im?.naturalWidth) return;
    const h = im.naturalHeight * LIEUX[i].bas;
    const k = Math.max(W / im.naturalWidth, H / h) * (1.34 - 0.3 * borne(avance));
    x.globalAlpha = a;
    x.drawImage(im, 0, 0, im.naturalWidth, h, (W - im.naturalWidth * k) / 2, (H - h * k) * 0.75, im.naturalWidth * k, h * k);
  };
  const finir = (oui: boolean) => {
    arrive = true;
    tient = false;
    s.fini(oui ? "Je prends mes baskets." : "Pas cette fois.", oui, place("g"));
  };
  return {
    decor: "rue",
    async commence() {
      s.apres(400, demander);
      lieux = await Promise.all(LIEUX.map((l) => s.image(l.src)));
      if (!s.marche.every(Boolean)) return;
      // (découper leur marche prend un instant : il lit déjà ce qu'on lui propose)
      void Promise.all(s.marche.map((src) => chargerMarche(src, "court")))
        .then((m) => {
          if (s.parti() || arrive) return;
          eux = [boucler(m[0]), boucler(m[1])];
          demander();
        })
        .catch(() => undefined);
    },
    change: demander,
    bas() {
      if (arrive) return;
      tient = true;
      s.taire();
    },
    leve: () => void (tient = false),
    refuse() {
      s.taire();
      finir(false);
    },
    image(x, t, dt) {
      if (!lieux.length) return;
      voile += ((eux || (tient && !arrive) || (ou > 0 && !arrive) ? 1 : 0) - voile) * Math.min(1, dt * 4);
      if (tient && !arrive) {
        ou += dt / LIEU_S;
        f += dt * 12;
        if (t - pas > 0.46) {
          pas = t;
          s.son.pas();
        }
        if (ou >= 2.9) {
          s.son.accord([392, 494, 587, 784]);
          if (s.prepare) {
            // (il a vu la promenade : on revient à eux)
            tient = false;
            ou = 0;
            s.apres(600, demander);
          } else {
            arrive = true;
            s.apres(700, () => finir(true));
          }
        }
      } else f = Math.max(0, f - dt * 20);
      if (voile < 0.01) return;
      const i = Math.min(2, Math.floor(ou));
      const suite = i < 2 ? borne((ou - i - 0.8) / 0.2) : 0;
      lieu(x, i, ou - i, voile);
      if (suite) lieu(x, i + 1, ou - i - 1, suite * voile);
      x.globalAlpha = voile;
      const g = x.createLinearGradient(0, H * 0.7, 0, H);
      g.addColorStop(0, "#0000");
      g.addColorStop(1, "#000b");
      x.fillStyle = g;
      x.fillRect(0, H * 0.7, W, H * 0.3);
      if (!eux) return;
      eux.forEach((m, j) => {
        const n = Math.floor(f);
        const im = m.images[n <= m.a ? Math.min(n, m.images.length - 1) : m.de + ((n - m.de) % (m.a - m.de))];
        const h = haut * im.k;
        const l = (h * im.img.width) / im.img.height;
        const X = W * (j ? 0.68 : 0.32);
        x.globalAlpha = 0.6 * voile;
        x.drawImage(ombre, X - haut * 0.26, sol - haut * 0.07, haut * 0.52, haut * 0.13);
        x.globalAlpha = voile;
        x.drawImage(im.img, X - l * im.tete, sol - h, l, h);
      });
      // (le soir tombe aussi sur eux)
      const soir = i + suite;
      if (soir <= 0.2) return;
      x.globalCompositeOperation = "soft-light";
      x.fillStyle = `rgba(${soir < 1.3 ? "120,60,90" : "110,50,10"},${0.35 * borne(soir)})`;
      x.fillRect(0, sol - haut - 10, W, haut + 14);
    },
  };
}

// ─── ce soir ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Son idée s'éclaire sur un rideau fermé ; l'autre le tire, et derrière la soirée a déjà commencé. */
export function soiree(s: Scene): Moment {
  const { W, H } = s;
  const dore = doree();
  let rideau: HTMLImageElement | null = null;
  let doigt: Point | null = null;
  let depart = { x: 0, o: 0, sens: 1 };
  let o = 0;
  let seul = false;
  let musique: (() => void) | null = null;
  const ouvrir = (oui: boolean) => {
    if (seul) return;
    seul = true;
    s.son.souffle("vitre", 700, 0);
    s.son.accord([392, 523, 659, 784, 1047], 110);
    if (oui)
      void s.son.jouer("/collection/musiques/joie.mp3", { force: 0.3 }).then((m) => {
        if (!m) return;
        if (s.parti() || !seul) return m.arreter();
        musique = m.arreter;
        s.apres(11_000, m.arreter);
      });
    s.apres(1500, () => {
      if (!s.prepare) return s.fini(oui ? "Je prends ma veste." : "Pas cette fois.", oui);
      s.apres(1800, () => {
        seul = false;
        o = 0;
        musique?.();
        musique = null;
      });
    });
  };
  return {
    decor: "soiree",
    async commence() {
      rideau = await s.image("/mini/decors/showman.jpg");
    },
    bas(p) {
      doigt = p;
      depart = { x: p.x, o, sens: p.x < W / 2 ? -1 : 1 };
    },
    bouge(p) {
      if (!doigt || seul) return;
      doigt = p;
      o = borne(depart.o + ((p.x - depart.x) * depart.sens) / (W * 0.5), 0, 0.96);
      s.son.souffle("vitre", 900, 0.05, 1);
    },
    leve() {
      doigt = null;
      s.son.souffle("vitre", 700, 0);
      if (o > 0.3) ouvrir(true);
    },
    refuse: () => ouvrir(false),
    quitte: () => musique?.(),
    image(x, t, dt) {
      if (!rideau?.naturalWidth) {
        x.fillStyle = "#1a0408";
        x.globalAlpha = 1 - o;
        x.fillRect(0, 0, W, H);
      }
      if (seul) o += (1.06 - o) * dt * 2;
      else if (!doigt) o += (0 - o) * dt * 4;
      // les ampoules du toit respirent
      x.globalCompositeOperation = "lighter";
      for (let i = 0; i < 16; i++) poser(x, dore, ((i * 0.618) % 1) * W, H * (0.1 + 0.42 * ((i * 0.381) % 1)) + Math.sin(t * 0.5 + i) * 8, W * (0.02 + 0.03 * (i % 3)), o * (0.12 + 0.1 * Math.sin(t * 1.3 + i * 2)));
      x.globalCompositeOperation = "source-over";
      x.globalAlpha = 1;
      if (o >= 1.03) return;
      const large = (W / 2) * Math.max(0, 1 - o * 0.94);
      if (rideau?.naturalWidth) {
        // chaque pli se resserre
        const [l, h, n] = [rideau.naturalWidth, rideau.naturalHeight, 26];
        const prise = Math.min(l / 2, W / 2 / ((H / h) * 1.12));
        const bal = Math.sin(t * 0.9) * 0.5;
        const pli = (v: number) => (v + o * 0.018 * Math.sin(v * 40 + bal)) * large;
        for (const droite of [false, true])
          for (let i = 0; i < n; i++) {
            const [a, b] = [pli(i / n), pli((i + 1) / n)];
            const source = droite ? l / 2 + prise - ((i + 1) / n) * prise : l / 2 - prise + (i / n) * prise;
            const X = droite ? W - b : a;
            x.drawImage(rideau, source, h * 0.02, prise / n, h * 0.98, X - 0.6, -H * 0.06, b - a + 1.2, H * 1.1);
            x.fillStyle = `rgba(12,0,4,${0.5 * o * (0.5 + 0.5 * Math.sin((i / n) * 40 + bal))})`;
            x.fillRect(X - 0.6, 0, b - a + 1.2, H);
          }
      }
      const g = x.createLinearGradient(large - W * 0.1, 0, W - large + W * 0.1, 0);
      g.addColorStop(0, "#ffcf8a00");
      g.addColorStop(0.5, `rgba(255,222,160,${0.75 * borne(o * 9) * (1 - borne((o - 0.3) * 2)) + 0.16})`);
      g.addColorStop(1, "#ffcf8a00");
      x.globalCompositeOperation = "lighter";
      x.fillStyle = g;
      x.fillRect(large - W * 0.1, 0, W - 2 * large + W * 0.2, H);
      // les mots, projetés
      const v = borne(1 - o * 3.2);
      const mot = s.mot.trim();
      if (!v || !mot) return;
      const morceaux = mot.split(",").map((m) => m.trim()).filter(Boolean);
      const lignes = morceaux.map((m, i) => m + (i < morceaux.length - 1 ? "," : ""));
      if (!lignes.length) return;
      const taille = ecriture(x, s.police, lignes, W * 0.27, W * 0.84);
      poser(x, dore, W / 2, H * 0.4, W * 0.7, 0.34 * v);
      x.globalAlpha = v * (0.93 + 0.07 * Math.sin(t * 17));
      x.fillStyle = "#ffeec4";
      x.shadowColor = "#ffb545";
      x.shadowBlur = 26 * s.r;
      x.textAlign = "center";
      x.textBaseline = "middle";
      lignes.forEach((l, i) => x.fillText(l, W / 2, H * 0.4 + (i - (lignes.length - 1) / 2) * taille * 0.85));
      x.shadowBlur = 0;
    },
  };
}
