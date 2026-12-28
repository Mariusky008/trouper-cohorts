/**
 * 👄 LA BOUCHE DE N'IMPORTE QUEL MINI-MOI (`docs/univers/live.md` § 6) : son image fixe, et rien d'autre. Son visage est trouvé une fois,
 * sur le téléphone de son propriétaire (le détecteur servi par `/mediapipe`) ; ensuite la carte graphique déforme l'image : la mâchoire
 * descend, l'intérieur de la bouche apparaît, les paupières se ferment, la tête bouge un peu. Aucune vidéo, aucune IA payante : 0 $.
 */
type P = [number, number];
/** En pixels de son image. Les yeux : coin, coin, paupière du haut, paupière du bas. */
export type Traits = { coins: [P, P]; levre: P; menton: P; /** vide : ses yeux sont derrière des lunettes noires, ou une loupe */ yeux: [P, P, P, P][] };
/** `null` : aucun visage trouvé (il bouge alors sans ouvrir la bouche). */
export type VisageMini = Traits | null;

const deux = (p: P): P => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
/** Ce que l'autre téléphone nous dit de son visage, relu avant de s'en servir. */
export function traitsRecus(v: unknown): VisageMini {
  const x = v as Traits | null;
  const point = (p: unknown): p is P => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) < 5000);
  if (!x || typeof x !== "object" || !Array.isArray(x.coins) || x.coins.length !== 2 || !Array.isArray(x.yeux) || (x.yeux.length !== 2 && x.yeux.length !== 0)) return null;
  if (![...x.coins, x.levre, x.menton].every(point) || !x.yeux.every((o) => Array.isArray(o) && o.length === 4 && o.every(point))) return null;
  return Math.hypot(x.coins[1][0] - x.coins[0][0], x.coins[1][1] - x.coins[0][1]) > 4 ? x : null;
}

/** Où est son visage (une seule fois par image ; quelques secondes la première fois, le temps de recevoir le détecteur). */
export async function trouverTraits(im: HTMLImageElement): Promise<VisageMini> {
  const { chargerLeVisage } = await import("./visage");
  const d = await chargerLeVisage();
  const [L, H] = [im.naturalWidth, im.naturalHeight];
  // (sa tête est petite dans l'image : s'il ne la trouve pas, on lui montre seulement le haut)
  for (const part of [1, 0.6, 0.45]) {
    const k = 900 / Math.max(L, H * part);
    const c = document.createElement("canvas");
    c.width = Math.round(L * k);
    c.height = Math.round(H * part * k);
    const g = c.getContext("2d");
    if (!g) return null;
    g.fillStyle = "#8a8f99";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, 0, 0, L * k, H * k);
    const f = d.detect(c).faceLandmarks?.[0];
    if (!f) continue;
    const p = (i: number): P => deux([(f[i].x * c.width) / k, (f[i].y * c.height) / k]);
    const [haut, bas] = [p(13), p(14)];
    // (la paupière se tire sur l'œil : il faut que ce soit de la peau, comme la joue)
    const couleur = (i: number, j = i) => g.getImageData(Math.round(((f[i].x + f[j].x) / 2) * c.width) - 2, Math.round(((f[i].y + f[j].y) / 2) * c.height) - 2, 5, 5).data;
    const ecart = (a: Uint8ClampedArray, b: Uint8ClampedArray) => Math.hypot(...[0, 1, 2].map((k) => a[48 + k] - b[48 + k]));
    const nus = Math.max(ecart(couleur(159, 105), couleur(50)), ecart(couleur(386, 334), couleur(280))) < 95;
    return { coins: [p(61), p(291)], levre: deux([(haut[0] + bas[0]) / 2, (haut[1] + bas[1]) / 2]), menton: p(152), yeux: nus ? [[p(33), p(133), p(159), p(145)], [p(362), p(263), p(386), p(374)]] : [] };
  }
  return null;
}

const SOMMETS = `attribute vec2 p;varying vec2 q;void main(){q=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
// `q` : de 0 à 1 dans l'image ; `m` : en demi-largeurs de bouche, dans le repère de la bouche (x vers son coin droit, y vers le menton)
const COULEURS = `precision highp float;varying vec2 q;uniform sampler2D im;uniform vec2 taille,centre,axe;uniform float demi,creux,menton,ouvre,forme,ferme,penche,hoche,souffle,la;uniform vec4 oeil[2];uniform vec4 lid[2];
vec4 lire(vec2 px){vec2 t=px/taille;if(t.x<0.||t.y<0.||t.x>1.||t.y>1.)return vec4(0.);return texture2D(im,t);}
vec2 vers(vec2 m){return centre+demi*(m.x*axe+m.y*vec2(-axe.y,axe.x));}
void main(){
 vec2 px=q*taille;
 px.y=taille.y-(taille.y-px.y)/(1.+souffle);
 if(la<.5){gl_FragColor=lire(px);return;}
 vec2 cou=centre+vec2(0.,demi*menton*1.15);
 float t=1.-smoothstep(demi*3.6,demi*6.5,length((px-centre+vec2(0.,demi*1.3))*vec2(1.,.92)));
 t*=1.-smoothstep(-demi*.6,demi*1.5,px.y-cou.y);
 vec2 r=px-cou;float a=penche*t;px=cou+vec2(r.x*cos(a)+r.y*sin(a),r.y*cos(a)-r.x*sin(a));px.y-=hoche*demi*t;
 for(int i=0;i<2;i++){
  vec4 o=oeil[i];vec4 l=lid[i];vec2 e=(px-o.xy);vec2 ex=o.zw;float w=length(ex);ex/=w;vec2 k=vec2(dot(e,ex),dot(e,vec2(-ex.y,ex.x)))/w;
  if(abs(k.x)<1.12&&ferme>.01){float b=max(0.,1.-k.x*k.x/1.2);float ht=l.x*b-.06,ba=l.y*b+.04,bord=mix(ht,ba,ferme),front=ht-.62;
   if(k.y<bord&&k.y>front){float s=mix(k.y,front+(k.y-front)*(ht-.05-front)/(bord-front),smoothstep(1.12,.85,abs(k.x)));px=o.xy+w*(k.x*ex+s*vec2(-ex.y,ex.x));}
   else if(k.y>=bord&&k.y<bord+.09*ferme&&k.y<ba+.1&&abs(k.x)<.95){vec4 cil=lire(px);gl_FragColor=vec4(cil.rgb*mix(1.,.35,ferme),cil.a);return;}}
 }
 vec2 d=px-centre;vec2 m=vec2(dot(d,axe),dot(d,vec2(-axe.y,axe.x)))/demi;
 float pres=(1.-smoothstep(.7,1.9,abs(m.x)))*(1.-smoothstep(.1,.62,-m.y))*(1.-smoothstep(.75,1.7,m.y));
 float larg=1.+(forme>0.?.09*forme:.27*forme)*min(1.,ouvre*2.5);
 vec2 s=vec2(mix(m.x,m.x/larg,pres),m.y);
 float dans=max(0.,1.-s.x*s.x*1.12);
 float trou=ouvre*(forme<0.?.92:.8)*pow(dans,.55);
 float ligne=creux*(1.-s.x*s.x);
 float haut=ligne-trou*.16,bas=ligne+trou*.84;
 if(trou>.02&&m.y>haut&&m.y<bas){
  float f=(m.y-haut)/max(.02,trou);
  vec3 c=mix(vec3(.17,.035,.045),vec3(.33,.07,.08),f);
  float langue=smoothstep(.0,.12,m.y-(bas-.36*trou*(1.-s.x*s.x*1.5)));c=mix(c,vec3(.72,.27,.28)*(.75+.35*f),langue*step(.12,trou));
  float dent=min(.2,trou*.5)*(1.-.35*s.x*s.x);float dd=1.-smoothstep(dent-.035,dent+.02,m.y-haut);
  dd*=smoothstep(.9,.74,abs(s.x));c=mix(c,vec3(.90,.86,.80)*(.72+.28*smoothstep(0.,.14,m.y-haut))*(1.-.28*s.x*s.x),dd*smoothstep(.1,.22,trou));
  c*=.55+.45*smoothstep(0.,.10,m.y-haut);
  float bord=min(m.y-haut,bas-m.y);
  vec4 peau=lire(vers(vec2(s.x,ligne+(m.y-haut<bas-m.y?-.02:.02))));
  gl_FragColor=mix(peau,vec4(c,1.),smoothstep(0.,.05,bord));return;
 }
 float jaw=ouvre*.62*(1.-smoothstep(1.,2.3,abs(m.x)));
 if(m.y>=bas){float y=m.y-ligne;float D=mix(trou*.84,jaw,smoothstep(.05,menton*.75,y));D*=1.-smoothstep(menton*.95,menton*1.75,y-D*.5);s.y=m.y-D;}
 else s.y=m.y+trou*.16*(1.-smoothstep(0.,.75,ligne-m.y));
 gl_FragColor=lire(vers(s));
}`;

export type Pose = { ouverture: number; /** -1 : ronde ; 1 : étirée */ forme: number; /** 1 : yeux fermés */ paupieres: number; penche: number; hoche: number; souffle: number };
/** Le peintre d'une image ; `null` : ce téléphone n'a pas de carte graphique disponible. */
export function peindreMini(toile: HTMLCanvasElement, im: HTMLImageElement, t: VisageMini): { peindre: (p: Pose) => void; fermer: () => void } | null {
  toile.width = im.naturalWidth * 2;
  toile.height = im.naturalHeight * 2;
  const g = toile.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!g) return null;
  const prog = g.createProgram();
  for (const [sorte, code] of [[g.VERTEX_SHADER, SOMMETS], [g.FRAGMENT_SHADER, COULEURS]] as const) {
    const s = g.createShader(sorte);
    if (!s) return null;
    g.shaderSource(s, code);
    g.compileShader(s);
    g.attachShader(prog, s);
  }
  g.bindAttribLocation(prog, 0, "p");
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) {
    if (!g.isContextLost()) console.warn("[live] bouche", g.getProgramInfoLog(prog));
    return null;
  }
  g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
  for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
  const u = (n: string) => g.getUniformLocation(prog, n);
  g.uniform2f(u("taille"), im.naturalWidth, im.naturalHeight);
  g.uniform1f(u("la"), t ? 1 : 0);
  if (t) {
    const [a, b] = t.coins;
    const demi = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    const axe: P = [(b[0] - a[0]) / 2 / demi, (b[1] - a[1]) / 2 / demi];
    const centre: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const bas = (p: P) => (-axe[1] * (p[0] - centre[0]) + axe[0] * (p[1] - centre[1])) / demi;
    g.uniform2f(u("centre"), ...centre);
    g.uniform2f(u("axe"), ...axe);
    g.uniform1f(u("demi"), demi);
    g.uniform1f(u("creux"), bas(t.levre));
    g.uniform1f(u("menton"), Math.max(0.9, bas(t.menton)));
    const yeux = t.yeux.map(([c, d, haut, sous]) => {
      const w = Math.hypot(d[0] - c[0], d[1] - c[1]) / 2;
      const [ex, ey] = [(d[0] - c[0]) / 2 / w, (d[1] - c[1]) / 2 / w];
      const [mx, my] = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
      const h = (p: P) => (-ey * (p[0] - mx) + ex * (p[1] - my)) / w;
      return { o: [mx, my, ex * w, ey * w], l: [h(haut), h(sous), 0, 0] };
    });
    if (yeux.length) {
      g.uniform4fv(u("oeil[0]"), yeux.flatMap((y) => y.o));
      g.uniform4fv(u("lid[0]"), yeux.flatMap((y) => y.l));
    }
  }
  const ou = Object.fromEntries(["ouvre", "forme", "ferme", "penche", "hoche", "souffle"].map((n) => [n, u(n)]));
  g.viewport(0, 0, toile.width, toile.height);
  return {
    peindre: (p) => {
      g.uniform1f(ou.ouvre, p.ouverture);
      g.uniform1f(ou.forme, p.forme);
      g.uniform1f(ou.ferme, t?.yeux.length ? p.paupieres : 0);
      g.uniform1f(ou.penche, p.penche);
      g.uniform1f(ou.hoche, p.hoche);
      g.uniform1f(ou.souffle, p.souffle);
      g.clear(g.COLOR_BUFFER_BIT);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    },
    fermer: () => g.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
