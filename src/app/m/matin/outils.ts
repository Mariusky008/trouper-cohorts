/**
 * 🧰 Ce que les six matins partagent (`docs/univers/album.md` § 31) : ses Mini-moi posés dans la scène (leur rire filmé sur fond vert,
 * détouré par la carte graphique, ou leur image), les décors, les braises, les mots faits de points.
 */
import * as T from "three";
import { boiteVisible, detourer } from "@/lib/direct/detourage-vert";
import { chargerImage } from "@/lib/direct/mini-scene";
import type { Acteur } from "@/lib/direct/mini-matin";

/** (la caméra est à trois hauteurs d'écran ; l'écran va de -1 à 1) */
export const RECUL = 3;
/** Où est son doigt : de 0 à 1 (`u`, `v`), et dans la scène (`x`, `y`). */
export type Doigt = { u: number; v: number; x: number; y: number };
/** `mots` ou sa voix : ce qu'on dit à celui qui reçoit la surprise. */
export type Dit = { mots?: string; voix?: boolean };
export type Prise = { t: T.Texture; v: HTMLVideoElement | null; /** largeur sur hauteur, assis au repos */ r: number; un: { bo: { value: T.Vector4 }; ve: { value: number } } };
/** `image` : son Mini-moi, s'il en a un ; `deja` : c'est celui qui l'a envoyée qui la revoit (rien à toucher). */
export type Chez = { prenom: string; image?: string; deja?: boolean };
/** Ce que l'écran prête à un matin. */
export type Outils = {
  acteurs: Prise[];
  /** la surprise d'un ami : ce qui sera dit */
  msg: Dit | null;
  /** largeur sur hauteur de l'écran, et sa largeur en points */
  a: number;
  w: number;
  rend: T.WebGLRenderer;
  cam: T.PerspectiveCamera;
  image: (nom: string) => Promise<T.Texture>;
  /** sa page « Messages », pour la casser */
  page: () => Promise<T.Texture>;
  /** les lettres : la bande dessinée, l'écriture à la main */
  lettres: { bd: string; main: string };
  secoue: (force: number) => void;
  eclair: (force: number) => void;
  /** (`y` : où est sa pointe, de 0 en bas de l'écran à 1) */
  bulle: (mots: string, bas?: boolean, y?: number) => void;
  /** un autre Mini-moi que les siens, d'après son image */
  autre: (image: string) => Promise<Prise>;
  /** à qui est la fenêtre du dessus, dans celle qui se reçoit */
  chez?: Chez;
  grand: (mots: string) => void;
  /** la force de la voix qui s'écoute, et si elle dure encore */
  force: () => number;
  parle: () => boolean;
};
/** Un matin, prêt à jouer. `fini` : il a tout montré ; `dire` : le message arrive ; `arreter` : ce qu'il faut rendre. */
export type Scene = { g: T.Object3D; anime: (t: number, dt: number) => void; fini: () => boolean; dire: (m: Dit) => void; touche?: (p: Doigt) => void; bouge?: (p: Doigt) => void; lache?: () => void; arreter?: () => void } & Partial<Immeuble>;
/** Ce que son écran demande à l'immeuble (`immeuble.ts`) : allumer chez quelqu'un, écrire, les asseoir sur le toit ; `seul` : personne à qui l'envoyer. */
export type Immeuble = { chez: (q: Chez) => Promise<void>; ecrire: (mots: string) => void; seul: (mots: string) => void; ensemble: () => void };

export const lisse = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export const mele = (a: number, b: number, x: number) => a + (b - a) * x;
export const au = (a: number, b: number) => a + Math.random() * (b - a);

export const VS = "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
export const HASARD = "float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}";
/**
 * `lire(texture, sa place, vert ?, u)` : lui, sans son fond ; `u` va de 0 à 1 sur lui assis, et déborde autour. (La texture se lit avant de
 * savoir si l'on est dehors : lue après une sortie, la carte graphique choisit mal sa taille, et un fin cadre en pointillés l'entoure.)
 */
export const LIRE = `vec4 lire(sampler2D s,vec4 bo,float ve,vec2 u){vec2 q=bo.xy+u*bo.zw;vec4 c=texture2D(s,q);if(q.x<.004||q.x>.996||q.y<.004||q.y>.996)return vec4(0.);
 if(ve>.5){float m=max(c.r,c.b);c.a=1.-smoothstep(.1,.26,c.g-m);c.g=min(c.g,m+.03);}else c.rgb/=max(c.a,.004);return c;}`;
export const PX = `uniform sampler2D t;uniform vec4 bo;uniform float ve;${LIRE}vec4 px(vec2 u){return lire(t,bo,ve,u);}`;

type Uniformes = Record<string, T.IUniform>;
export const matiere = <U extends Uniformes>(fragmentShader: string, uniforms: U, plus: T.ShaderMaterialParameters = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, transparent: true, depthTest: false, depthWrite: false, ...plus }) as T.ShaderMaterial & { uniforms: U };
export const plan = <M extends T.Material>(l: number, h: number, m: M, ordre = 0) => {
  const x = new T.Mesh(new T.PlaneGeometry(l, h), m);
  x.renderOrder = ordre;
  return x;
};
/** Le cadre de lui : plus large que lui assis, pour ses grands gestes. */
const BORD = { cote: 0.5, haut: 0.25, bas: 0.12 };
export const cadre = (p: Prise, h: number) => {
  const b = p.v ? BORD : { cote: 0, haut: 0, bas: 0 };
  const g = new T.PlaneGeometry(h * p.r * (1 + 2 * b.cote), h * (1 + b.haut + b.bas));
  g.translate(0, ((b.haut - b.bas) * h) / 2, 0);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (1 + 2 * b.cote) - b.cote, uv.getY(i) * (1 + b.haut + b.bas) - b.bas);
  return g;
};
/** Lui, haut de `h`. */
export const mini = (p: Prise, h: number, ordre = 2) => {
  const m = new T.Mesh(cadre(p, h), matiere(`varying vec2 u;uniform vec3 teinte;${PX}void main(){vec4 c=px(u);gl_FragColor=vec4(c.rgb*teinte,c.a);}`, { ...p.un, t: { value: p.t }, teinte: { value: new T.Vector3(1, 1, 1) } }));
  m.renderOrder = ordre;
  return m;
};
export const largeur = (t: T.Texture) => {
  const i = t.image as { width: number; height: number };
  return i.width / i.height;
};
export const fond = (t: T.Texture, h = 2, ordre = 0) => plan(h * largeur(t), h, matiere("varying vec2 u;uniform sampler2D t;uniform vec3 k;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(c.rgb*k,c.a);}", { t: { value: t }, k: { value: new T.Vector3(1, 1, 1) } }), ordre);

/** Coupe des mots en lignes, à la plus grande taille qui tient. */
export function enLignes(x: CanvasRenderingContext2D, mots: string, o: { police: (f: number) => string; de: number; a: number; large: number; tient: (lignes: string[], f: number) => boolean }): { f: number; lignes: string[] } {
  let lignes = [mots];
  let f = o.de;
  for (; f > o.a; f -= 3) {
    x.font = o.police(f);
    lignes = [""];
    for (const m of mots.split(/\s+/)) {
      const e = `${lignes.at(-1)} ${m}`.trim();
      if (lignes.at(-1) && x.measureText(e).width > o.large) lignes.push(m);
      else lignes[lignes.length - 1] = e;
    }
    if (o.tient(lignes, f) && lignes.every((l) => x.measureText(l).width <= o.large)) break;
  }
  return { f, lignes };
}
/** `n` points posés dans les lettres d'un texte, dans un cadre de `l` sur `h`. */
export function pointsDe(texte: string, n: number, l: number, h: number, bd: string): Float32Array {
  const c = document.createElement("canvas");
  [c.width, c.height] = [440, Math.round((440 * h) / l)];
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  // (une fine espace entre les lettres : les points les épaississent)
  const mots = texte
    .toUpperCase()
    .split(/\s+/)
    .map((m) => [...m].join("\u2009"))
    .join(" ");
  const { f, lignes } = enLignes(x, mots.replace(/\u2009/g, "\u200a"), { police: (t) => `400 ${t}px ${bd}`, de: 170, a: 24, large: c.width * 0.98, tient: (y, t) => y.length * t * 1.02 <= c.height });
  lignes.forEach((y, i) => x.fillText(y, c.width / 2, c.height / 2 + (i - (lignes.length - 1) / 2) * f * 1.02));
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const pleins: number[] = [];
  for (let i = 0; i < c.width * c.height; i++) if (d[i * 4 + 3] > 140) pleins.push(i);
  const o = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const k = pleins[Math.floor(Math.random() * pleins.length)] ?? 0;
    o[i * 2] = (((k % c.width) + Math.random()) / c.width - 0.5) * l;
    o[i * 2 + 1] = -((Math.floor(k / c.width) + Math.random()) / c.height - 0.5) * h;
  }
  return o;
}
/** Des braises qui montent. */
export function braises(n: number, couleur: string) {
  const g = new T.BufferGeometry();
  const [p, r] = [new Float32Array(n * 3), new Float32Array(n * 3)];
  for (let i = 0; i < n; i++) {
    p.set([au(-1.1, 1.1), au(-1, 1), au(-0.8, 0.9)], i * 3);
    r.set([Math.random(), Math.random(), Math.random()], i * 3);
  }
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setAttribute("r", new T.BufferAttribute(r, 3));
  const m = new T.ShaderMaterial({
    uniforms: { T: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute vec3 r;uniform float T,px;varying float a;void main(){vec3 p=position;p.y=mod(p.y+1.2+T*(.08+r.x*.22),2.4)-1.2;p.x+=sin(T*(.5+r.y)+r.z*6.3)*.09;a=(.4+.6*sin(T*(2.+r.z*5.)+r.y*9.))*(1.-smoothstep(.5,1.2,p.y));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=px*(1.5+r.y*4.5)*3./gl_Position.w;}`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(${couleur},a*smoothstep(.5,.0,d));}`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const x = new T.Points(g, m);
  x.frustumCulled = false;
  x.renderOrder = 5;
  return x;
}

// ─── ses Mini-moi ────────────────────────────────────────────────────────────────────────────────────────────────────────

export const enTexture = (i: HTMLImageElement | HTMLCanvasElement): T.Texture => {
  const t = new T.Texture(i);
  t.colorSpace = T.NoColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
/** Où il est dans une image (les pixels de son fond, transparents ou verts). */
function saPlace(src: HTMLImageElement | HTMLVideoElement, w: number, h: number, vert: boolean) {
  const c = document.createElement("canvas");
  const k = Math.min(1, 480 / h);
  [c.width, c.height] = [Math.round(w * k), Math.round(h * k)];
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(src, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height);
  if (vert) detourer(im.data);
  const b = boiteVisible(im.data, c.width, c.height);
  if (!b) return null;
  const [l, haut] = [b.d - b.g + 2, b.bas - b.haut + 2];
  return { r: l / haut, bo: new T.Vector4(b.g / c.width, 1 - (b.haut + haut) / c.height, l / c.width, haut / c.height) };
}
const VIDEO_MAX_MS = 5_000;
/** Son rire filmé, s'il se lit sur ce téléphone. */
async function sonClip(clip: string, chez: HTMLElement): Promise<Prise | null> {
  const v = document.createElement("video");
  Object.assign(v, { muted: true, playsInline: true, loop: true, preload: "auto", crossOrigin: "anonymous" });
  v.setAttribute("muted", "");
  v.setAttribute("playsinline", "");
  // (dans la page, mais invisible : sinon Safari ne la lit pas)
  v.style.cssText = "position:absolute;width:2px;height:2px;opacity:.01;pointer-events:none;bottom:0;left:0";
  chez.prepend(v);
  const la = await new Promise<boolean>((ok) => {
    window.setTimeout(() => ok(false), VIDEO_MAX_MS);
    v.onerror = () => ok(false);
    v.onplaying = () => ok(true);
    v.src = clip;
    v.play().catch(() => ok(false));
  });
  const place = la && v.videoWidth ? saPlace(v, v.videoWidth, v.videoHeight, true) : null;
  if (!place) {
    v.remove();
    return null;
  }
  v.pause();
  v.currentTime = 0;
  const t = new T.VideoTexture(v);
  t.colorSpace = T.NoColorSpace;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = T.LinearFilter;
  return { t, v, r: place.r, un: { bo: { value: place.bo }, ve: { value: 1 } } };
}
export async function entreEnScene(a: Acteur, chez: HTMLElement): Promise<Prise> {
  const filme = a.clip ? await sonClip(a.clip, chez) : null;
  if (filme) return filme;
  const i = await chargerImage(a.image);
  const t = enTexture(i);
  t.premultiplyAlpha = true;
  const place = saPlace(i, i.naturalWidth, i.naturalHeight, false) ?? { r: largeur(t), bo: new T.Vector4(0, 0, 1, 1) };
  return { t, v: null, r: place.r, un: { bo: { value: place.bo }, ve: { value: 0 } } };
}
/** Il rit, depuis le début (son image ne fait rien). */
export const rit = (p: Prise) => {
  if (!p.v) return;
  p.v.currentTime = 0.5;
  void p.v.play().catch(() => undefined);
};
