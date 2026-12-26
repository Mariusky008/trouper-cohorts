/**
 * 🏢 L'immeuble qui s'allume (maquette https://claude.ai/artifact/MehGtw2MxpWtMZVw9mA4Bm) : la nuit, son Mini-moi est à sa fenêtre ; il
 * allume celle du dessus pour un ami, on recule, et tout l'immeuble écrit avec ses fenêtres. L'ami, lui, touche la sienne. À la fin, les
 * deux sont assis sur le toit. Les fenêtres : `outils/immeuble/fenetres.py`.
 */
import * as T from "three";
import { COLONNES as C, fenetresDe } from "./lettres";
import { Sons } from "./sons";
import { PX, RECUL, cadre, enTexture, lisse, matiere, mele, plan, type Outils, type Prise, type Scene } from "./outils";

const ETAGES = 92;
/** la hauteur d'un étage, pour une fenêtre large de 1 */
const H = 1.3;
const TOIT = ETAGES * H;
const MILIEU = C / 2;
const [COL, RANG] = [Math.floor(C / 2), 17];
const ICI = RANG * C + COL;
const LA_HAUT = ICI + C;
const PRES = { h: 3.25, y: (RANG + 1) * H - 0.22 };
/** (où ses genoux se plient, du haut de son image) */
const GENOUX = 0.765;
const [L, HAUT] = [640, 832];
/** Une page de mots reste (s), et l'attente avant que sa fenêtre s'allume sans lui. */
const [PAGE, SEUL] = [4.2, 8];

export async function immeuble(o: Outils): Promise<Scene> {
  const [bande, ville, corniche, chateau] = await Promise.all(["fenetres.jpg", "ny.jpg", "corniche.webp", "chateau.webp"].map(o.image));
  const g = new T.Group();
  g.matrixAutoUpdate = false;
  const pose = <M extends T.Object3D>(m: M, ordre: number, x: number, y: number, z = 0) => {
    m.renderOrder = ordre;
    m.position.set(x, y, z);
    m.frustumCulled = false;
    g.add(m);
    return m;
  };

  // ── les fenêtres : lesquelles sont allumées, et quelle pièce il y a derrière
  const n = C * ETAGES;
  const etat = new Uint8Array(n * 4);
  const [lum, but, quand, force] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) {
    etat[i * 4 + 1] = (1 + Math.floor(Math.random() * 3)) * 60;
    etat[i * 4 + 3] = 255;
    force[i] = 0.8 + Math.random() * 0.2;
  }
  etat[ICI * 4 + 1] = 60;
  etat[LA_HAUT * 4 + 1] = 180;
  const S = new T.DataTexture(etat, C, ETAGES, T.RGBAFormat);
  S.minFilter = T.LinearMipmapLinearFilter;
  S.magFilter = T.LinearFilter;
  S.generateMipmaps = true;
  const c = document.createElement("canvas");
  [c.width, c.height] = [L, HAUT * 4];
  const x2 = c.getContext("2d", { willReadFrequently: true })!;
  x2.drawImage(bande.image as HTMLImageElement, 0, 0, L, HAUT * 4);
  const pieces = new T.DataArrayTexture(new Uint8Array(x2.getImageData(0, 0, L, HAUT * 4).data.buffer), L, HAUT, 4);
  [c.width, c.height] = [1, 1];
  pieces.minFilter = T.LinearMipmapLinearFilter;
  pieces.magFilter = T.LinearFilter;
  pieces.generateMipmaps = true;
  pieces.anisotropy = 8;
  pieces.needsUpdate = true;

  const loin = { value: 0 };
  pose(plan(260, 260, matiere("varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,u,1.5).rgb*vec3(.62,.66,.86),1.);}", { t: { value: ville } })), 0, MILIEU + 13, TOIT - 26, -30);
  const f = (v: number) => v.toFixed(2);
  const facade = new T.Mesh(
    new T.PlaneGeometry(C, TOIT),
    new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: `out vec2 p;void main(){p=uv*vec2(${f(C)},${f(TOIT)});gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `precision highp sampler2DArray;in vec2 p;out vec4 o;uniform sampler2DArray f;uniform sampler2D s;uniform float loin;
void main(){vec2 q=p/vec2(1.,${f(H)}),c=floor(q),k=q-c,dx=dFdx(q),dy=dFdy(q);dx.y=-dx.y;dy.y=-dy.y;k.y=1.-k.y;
 vec4 e=texelFetch(s,ivec2(clamp(c,vec2(0.),vec2(${f(C - 1)},${f(ETAGES - 1)}))),0);
 vec3 nuit=textureGrad(f,vec3(k,0.),dx,dy).rgb,jour=textureGrad(f,vec3(k,floor(e.g*4.25+.5)),dx,dy).rgb,m=vec3(1.,.8,.46);
 float vitre=smoothstep(.2,.24,k.x)*smoothstep(.8,.76,k.x)*smoothstep(.17,.2,k.y)*smoothstep(.8,.77,k.y);
 jour=mix(jour,jour*mix(vec3(1.),vec3(1.25,1.02,.7),loin)*(1.+loin*1.5)+m*loin*.3,vitre);
 vec3 r=mix(nuit*mix(1.,.72,loin),jour,e.r);
 vec2 uv=q/vec2(${f(C)},${f(ETAGES)});r+=m*(textureLod(s,uv,1.2).r*.16+textureLod(s,uv,2.8).r*.2)*(.25+loin)*(1.-vitre*e.r*.6);
 r*=1.-.45*loin*smoothstep(${f(C / 2 - 5)},${f(C / 2)},abs(p.x-${f(C / 2)}));r*=1.-.5*loin*smoothstep(38.,8.,p.y);o=vec4(r,1.);}`,
      uniforms: { f: { value: pieces }, s: { value: S }, loin },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  pose(facade, 1, MILIEU, TOIT / 2);
  const decoupe = (t: T.Texture) => {
    t.premultiplyAlpha = true;
    t.needsUpdate = true;
    return matiere("varying vec2 u;uniform sampler2D t;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(c.rgb/max(c.a,.004)*.8,c.a);}", { t: { value: t } });
  };
  corniche.wrapS = T.RepeatWrapping;
  const bord = plan(C + 2.8, 2.6, decoupe(corniche));
  const uv = bord.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 11);
  pose(bord, 3, MILIEU, TOIT + 1.1, 0.3);
  pose(plan(8.5, 12.7, decoupe(chateau)), 0.5, MILIEU + 22, TOIT + 7.4, -2);

  // ── les deux, à leur fenêtre puis sur le toit
  type Un = { m: T.Mesh; ombre: T.Mesh; k: { value: number }; a: { value: number }; y: number };
  const assis = (p: Prise, h: number, x: number, y: number, ordre: number): Un => {
    const [k, a] = [{ value: 0 }, { value: 1 }];
    const geo = () => cadre(p, h).translate(0, h * (GENOUX - 0.5), 0);
    const communs = { ...p.un, t: { value: p.t }, k, a };
    const m = new T.Mesh(geo(), matiere(`varying vec2 u;uniform float k,a;${PX}void main(){vec4 c=px(u);gl_FragColor=vec4(mix(c.rgb*vec3(.17,.21,.4)+.006,c.rgb*vec3(1.04,.98,.9),k),c.a*a);}`, communs));
    const ombre = new T.Mesh(geo(), matiere(`varying vec2 u;uniform float a;${PX}void main(){float s=0.;for(int i=0;i<9;i++)s+=px(u+(vec2(mod(float(i),3.),floor(float(i)/3.))-1.)*.012).a;gl_FragColor=vec4(.02,0.,.03,s/9.*.5*a);}`, communs));
    pose(ombre, ordre, x + h * 0.015, y - h * 0.03);
    pose(m, ordre + 1, x, y, 0.02);
    return { m, ombre, k, a, y };
  };
  const GRAND = 29;
  const lui = assis(o.acteurs[0], 0.99, COL + 0.5, RANG * H + 0.222, 4);
  let elle: Un | null = null;
  const surLeToit: { un: Un; va: number; k: number }[] = [];
  const auToit = (p: Prise, x: number) => {
    const un = assis(p, GRAND, x, TOIT + 2.1, 6);
    un.k.value = 1;
    surLeToit.push({ un, va: 1, k: 0 });
  };
  const prenomVitre = document.createElement("canvas");
  [prenomVitre.width, prenomVitre.height] = [512, 256];
  const ecriture = enTexture(prenomVitre);
  const buee = matiere("varying vec2 u;uniform sampler2D t;uniform float a;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(1.,.97,.9,c.a*a);}", { t: { value: ecriture }, a: { value: 0 } });
  pose(plan(0.56, 0.28, buee), 4, COL + 0.5, (RANG + 1) * H + 0.63);
  const surLaVitre = (nom: string) => {
    const y = prenomVitre.getContext("2d")!;
    y.clearRect(0, 0, 512, 256);
    let t = 170;
    do y.font = `400 ${(t -= 6)}px ${o.lettres.main}`;
    while (t > 30 && y.measureText(nom).width > 480);
    y.fillStyle = "#fff";
    y.textAlign = "center";
    y.textBaseline = "middle";
    y.fillText(nom, 256, 128);
    ecriture.needsUpdate = true;
  };

  // ── le temps
  let [t, zoom, cible, tic, saut] = [0, 0, 0, 0, -1];
  let suite: [number, () => void][] = [];
  const dans = (s: number, faire: () => void) => void suite.push([t + s, faire]);
  const allume = (i: number) => {
    but[i] = 1;
    quand[i] = t;
  };
  const HAUT_DES_LETTRES = ETAGES - 11;
  let ecrits = "";
  let lot = 0;
  const montre = (points: [number, number][], vite: number) => {
    const la = new Set(points.map(([x, y]) => y * C + x));
    for (let i = 0; i < n; i++) {
      if (i === ICI || i === LA_HAUT) continue;
      const a = la.has(i) ? 1 : 0;
      if (a === but[i]) continue;
      but[i] = a;
      quand[i] = t + (a ? 0.1 + (((i % C) / C) * 0.55 + ((HAUT_DES_LETTRES - Math.floor(i / C)) / 40) * 0.7) * 1.5 + Math.random() * 0.25 : Math.random() * 0.3) / vite;
    }
  };
  /** Il l'écrit ; rend le temps qu'il faut pour tout lire. */
  const ecrit = (mots: string, vite = 1): number => {
    if (mots === ecrits) return 0;
    ecrits = mots;
    const p = fenetresDe(mots, HAUT_DES_LETTRES);
    const moi = ++lot;
    const page = (k: number) => {
      if (moi !== lot) return;
      montre(p[k % Math.max(1, p.length)] ?? [], vite);
      if (p.length > 1) dans(PAGE, () => page(k + 1));
    };
    page(0);
    return Math.max(1, p.length) * PAGE;
  };
  const bulle = (mots: string, haut = false) => o.bulle(mots, false, haut ? 0.885 : 0.51);
  const recule = () => {
    bulle("");
    cible = 1;
    Sons.souffle(2.4, 0.3);
  };
  let autre: { prise: Prise | null } = { prise: null };
  /** Quelqu'un, là-haut. */
  const installe = async (q: { prenom: string; image?: string }) => {
    autre = { prise: q.image ? await o.autre(q.image).catch(() => null) : null };
    if (autre.prise) elle = assis(autre.prise, 0.99, COL + 0.5, (RANG + 1) * H + 0.222, 4);
    else surLaVitre(q.prenom);
  };
  const ensemble = () => {
    if (surLeToit.length) return;
    Sons.pof();
    auToit(o.acteurs[0], autre.prise ? MILIEU - 11.5 : MILIEU);
    if (autre.prise) auToit(autre.prise, MILIEU + 11.5);
  };
  /** Sa fenêtre s'allume, et on recule. */
  let touchee = false;
  const chezLui = () => {
    if (touchee) return;
    touchee = true;
    bulle("");
    allume(LA_HAUT);
    Sons.toc();
    if (elle) saut = 1;
  };

  const recue = Boolean(o.msg);
  if (recue && o.chez) await installe(o.chez);
  dans(0.6, () => {
    allume(ICI);
    if (!recue) Sons.toc();
  });
  if (!recue) dans(1.5, () => bulle("J’allume qui, là-haut\u00a0?"));
  else {
    const partir = () => {
      if (touchee) return;
      chezLui();
      dans(1.5, recule);
    };
    if (o.chez?.deja) dans(1.6, partir);
    else {
      dans(1.5, () => !touchee && bulle("Touche ta fenêtre\u00a0!"));
      dans(SEUL, partir);
    }
  }
  /** (le message a fini de s'écrire) */
  let ditA = Infinity;

  return {
    g,
    fini: () => (recue ? (ditA === Infinity ? zoom > 0.97 : t > ditA) : t > 2.4),
    dire(m) {
      const d = ecrit(m.mots || o.chez?.prenom || "♥", 0.75);
      ditA = t + d;
      dans(Math.max(3.4, d - 1.2), ensemble);
    },
    touche() {
      if (!recue || touchee || t < 0.6) return;
      chezLui();
      dans(1.5, recule);
    },
    async chez(q) {
      await installe(q);
      bulle("");
      dans(0.3, chezLui);
      dans(0.95, () => bulle(elle ? "Coucou toi\u00a0!" : "C’est chez toi\u00a0!", Boolean(elle)));
      dans(2.4, recule);
      dans(4, () => ecrits || ecrit(q.prenom));
      // (le temps du téléphone lent compte : son champ n'arrive qu'une fois le prénom écrit)
      await new Promise<void>((ok) => dans(5.8, ok));
    },
    ecrire: (mots) => void ecrit(mots, 1.7),
    seul(mots) {
      recule();
      dans(1.6, () => ecrit(mots));
    },
    ensemble,
    anime(maintenant, dt) {
      t = maintenant;
      const prets = suite.filter(([q]) => q <= t);
      if (prets.length) {
        suite = suite.filter(([q]) => q > t);
        for (const [, faire] of prets) faire();
      }
      const voix = o.parle() ? 0.5 + 0.5 * o.force() : 1;
      for (let i = 0; i < n; i++) {
        if (lum[i] === 0 && but[i] === 0) {
          etat[i * 4] = 0;
          continue;
        }
        if (t >= quand[i] && lum[i] !== but[i]) {
          if (but[i] && lum[i] === 0 && zoom > 0.4 && t - tic > 0.045) {
            tic = t;
            Sons.fenetre((i % C) + Math.floor(i / C));
          }
          lum[i] += (but[i] - lum[i]) * Math.min(1, dt * (but[i] ? 16 : 7));
          if (Math.abs(but[i] - lum[i]) < 0.01) lum[i] = but[i];
        }
        etat[i * 4] = Math.min(255, lum[i] * force[i] * voix * (zoom > 0.9 ? 0.93 + 0.07 * Math.sin(t * 1.7 + i * 1.3) : 1) * 235);
      }
      S.needsUpdate = true;
      zoom = Math.min(cible, zoom + dt * 0.42);
      loin.value = lisse(0.35, 0.9, zoom);
      lui.k.value = lum[ICI];
      saut = -1 + (saut + 1) * Math.pow(0.02, dt);
      if (elle) {
        elle.k.value = lum[LA_HAUT];
        elle.m.position.y = elle.y + Math.max(0, saut) * 0.12;
      }
      buee.uniforms.a.value = elle ? 0 : lum[LA_HAUT] * 0.95;
      for (const x of surLeToit) {
        x.k += (x.va - x.k) * Math.min(1, dt * 5);
        x.un.a.value = Math.min(1, x.k * 1.3);
        x.un.m.position.y = x.un.y - (1 - x.k) * 9 + Math.sin(t * 1.3 + x.un.m.position.x) * 0.2;
        x.un.ombre.position.y = x.un.m.position.y - 0.9;
      }
      // (la caméra ne bouge pas : c'est l'immeuble qui s'éloigne, de tout près à tout entier)
      const e = zoom * zoom * (3 - 2 * zoom);
      const fin = Math.max(115, 62.5 / o.cam.aspect);
      const h = PRES.h * Math.pow(fin / PRES.h, e);
      const z = (h / 2) * RECUL;
      const y = mele(PRES.y, TOIT - 0.235 * fin, (h - PRES.h) / (fin - PRES.h));
      const cote = Math.sin(e * Math.PI) * 0.22;
      oeil.position.set(MILIEU + Math.sin(cote) * z + (zoom < 0.02 ? Math.sin(t * 0.5) * 0.03 : 0), y - Math.sin(cote * 0.8) * z * 0.5, z * Math.cos(cote));
      oeil.lookAt(MILIEU, y, 0);
      oeil.rotateZ(cote * 0.12);
      oeil.updateMatrixWorld();
      g.matrix.copy(oeil.matrixWorld).invert().premultiply(reduit.makeScale(RECUL / z, RECUL / z, RECUL / z)).premultiply(recul);
      g.matrixWorldNeedsUpdate = true;
    },
    arreter() {
      S.dispose();
      pieces.dispose();
      ecriture.dispose();
    },
  };
}
const oeil = new T.PerspectiveCamera();
const reduit = new T.Matrix4();
const recul = new T.Matrix4().makeTranslation(0, 0, RECUL);
