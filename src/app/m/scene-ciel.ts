/**
 * 🌅 LE CIEL VIVANT (`docs/univers/album.md` § 35) : la vraie vidéo des nuages, repeinte image par image (WebGL) pour qu'il fasse jour,
 * nuit ou orage. Le soleil et la lune se lèvent derrière l'horizon, jamais devant.
 */
import { ETATS, type EtatCiel, type Peinture } from "@/lib/direct/mini-scene-vivante";

const SOMMETS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}";
const POINTS = `precision highp float;
varying vec2 v;
uniform sampler2D image,lune;
uniform vec4 cadre,haut,bas,soleil,astre;
uniform vec3 mul,teinte;
uniform float sat,etoiles,arc,temps,eclair,large;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
float etoile(vec2 q,float g){
  vec2 i=floor(q*g),f=fract(q*g)-.5;
  float k=h(i);
  vec2 d=f-(vec2(h(i+3.),h(i+7.))-.5)*.7;
  return k>.62?smoothstep(.11*k,.0,length(d))*(.55+.45*sin(temps*(1.+k*3.)+k*40.)):0.;
}
void main(){
  vec3 c=texture2D(image,cadre.xy+v*cadre.zw).rgb;
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,sat)*mul;
  c=mix(c,haut.rgb,haut.a*(1.-smoothstep(.0,.75,v.y)));
  c=mix(c,bas.rgb,bas.a*smoothstep(.25,.62,v.y));
  vec2 q=vec2(v.x*large,v.y);
  float horizon=(.53-cadre.y)/cadre.w,dessus=1.-smoothstep(horizon-.02,horizon+.05,v.y);
  c+=etoiles*dessus*(etoile(q,16.)+etoile(q+4.,31.)*.7+etoile(q+9.,55.)*.4);
  float a=length(q-vec2(soleil.x,horizon+.02));
  vec3 bandes=clamp(abs(mod((1.-(a-.34)/.11)*4.5+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
  c=mix(c,c*.45+bandes*.75,arc*.62*smoothstep(.33,.36,a)*smoothstep(.46,.43,a)*(1.-smoothstep(horizon-.06,horizon+.06,v.y)));
  vec2 d=q-soleil.xy;
  float l=length(d),tour=atan(d.y,d.x),rayons=.55+.45*sin(tour*11.+temps*.12)*sin(tour*7.-temps*.09);
  c+=teinte*soleil.w*(.30*exp(-l*l/(soleil.z*soleil.z*6.))+.20*rayons*exp(-l/(soleil.z*3.4)));
  c=mix(c,vec3(1.,.995,.95),soleil.w*smoothstep(1.05,.55,l/soleil.z)*dessus);
  vec2 m=(q-astre.xy)/astre.z;
  float lm=length(m);
  c+=vec3(.55,.66,1.)*astre.w*.42*exp(-lm*lm/7.)+vec3(1.,.95,.8)*astre.w*.25*exp(-max(lm-1.,0.)*3.);
  if(lm<1.02){
    vec3 w=min(texture2D(lune,m*.455+.5).rgb*1.18,1.);
    float s=clamp(dot(vec3(m,sqrt(max(0.,1.-lm*lm))),normalize(vec3(-.5,-.45,.75))),0.,1.);
    w=pow(w,vec3(2.4))*vec3(1.04,.99,.88)*(.42+.72*s);
    c=mix(c,w,astre.w*dessus*smoothstep(1.,.965,lm));
  }
  gl_FragColor=vec4(c+eclair*vec3(.62,.68,.9),1.);
}`;
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const vers = (a: number, b: number, k: number) => a + (b - a) * k;
const pleine = (p: Peinture): Required<Peinture> => ({ mul: [...p.mul], haut: [...p.haut], bas: [...p.bas], sat: p.sat, etoiles: p.etoiles ?? 0, arc: p.arc ?? 0 });
const IMAGE = "/mini/decors/ange.jpg";
const LUNE = "/mini/scene/lune-astre.webp";
/** (une image toutes les 30 ms : assez pour un ciel, et le téléphone ne chauffe pas) */
const PAS_MS = 30;

export class Ciel {
  private gl: WebGLRenderingContext;
  private lieux: Record<string, WebGLUniformLocation | null> = {};
  private textures: WebGLTexture[] = [];
  private la: Required<Peinture>;
  private etat: EtatCiel;
  private astres = { soleil: 0, lune: 0, gros: 0 };
  private image = 0;
  private avant = 0;
  private vu = -1;
  private attend = 0;
  private fini = false;
  /** ce que la scène lui demande */
  eclair = 0;
  disco = 0;
  zoom = 1;
  /** où ils sont assis, en largeur (de 0 à 1) */
  milieu = 0.5;
  private z = 1;
  private d = 0;

  /** Lève une erreur si ce téléphone ne sait pas peindre. */
  constructor(private toile: HTMLCanvasElement, private video: HTMLVideoElement, depart: EtatCiel, private calme: boolean, private rate: () => void) {
    const gl = toile.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) throw new Error("pas de WebGL");
    this.gl = gl;
    this.etat = depart;
    this.la = pleine(ETATS[depart].peinture);
    this.astres = this.voulus();
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, POINTS]] as const) {
      const o = gl.createShader(type)!;
      gl.shaderSource(o, source);
      gl.compileShader(o);
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("le ciel ne se peint pas");
    gl.useProgram(p);
    for (const n of ["image", "lune", "cadre", "haut", "bas", "soleil", "astre", "mul", "teinte", "sat", "etoiles", "arc", "temps", "eclair", "large"]) this.lieux[n] = gl.getUniformLocation(p, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const ou = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(ou);
    gl.vertexAttribPointer(ou, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(this.lieux.image, 0);
    gl.uniform1i(this.lieux.lune, 1);
    this.textures = [0, 1].map((k) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      return t;
    });
    toile.addEventListener("webglcontextlost", this.perdu);
    void Promise.all([IMAGE, LUNE].map((src, k) => this.charger(src, k))).then(
      () => {
        if (this.fini) return;
        toile.style.opacity = "1";
        this.image = requestAnimationFrame(this.tourner);
      },
      () => this.fini || this.rate(),
    );
  }
  private perdu = () => this.fini || this.rate();
  private async charger(src: string, k: number) {
    const i = new Image();
    i.src = src;
    await i.decode();
    if (!this.fini) this.verser(k, i);
  }
  private verser(k: number, de: TexImageSource) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + k);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[k]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, de);
  }
  private voulus = () => ({ soleil: ["jour", "aube", "chaud"].includes(this.etat) ? 1 : 0, lune: this.etat === "nuit" ? 1 : 0, gros: this.etat === "chaud" ? 1 : 0 });
  /** Il change, en douceur. Un soleil déjà haut redescend d'abord : on le voit se lever pour de vrai. */
  aller(etat: EtatCiel) {
    if (etat === this.etat) return;
    if (etat === "aube" && this.astres.soleil > 0.5) this.attend = performance.now() + 1100;
    this.etat = etat;
  }
  private tourner = (t: number) => {
    this.image = requestAnimationFrame(this.tourner);
    if (t - this.avant < PAS_MS) return;
    const s = Math.min(0.06, (t - this.avant) / 1000);
    this.avant = t;
    this.peindre(t, s);
  };
  private peindre(t: number, s: number) {
    const { gl, toile, video, la, astres } = this;
    const [l, H] = [toile.clientWidth, toile.clientHeight];
    if (!l || !H) return;
    const px = Math.min(1.5, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(l * px), Math.round(H * px)];
    if (toile.width !== w || toile.height !== h) Object.assign(toile, { width: w, height: h });
    if (video.readyState > 1 && video.currentTime !== this.vu) {
      this.vu = video.currentTime;
      this.verser(0, video);
    }
    const but = pleine(ETATS[this.etat].peinture);
    const k = this.calme ? 1 : 1 - Math.exp(-s * 2.4);
    for (const n of ["mul", "haut", "bas"] as const) la[n].forEach((x, i) => (la[n][i] = vers(x, but[n][i], k)));
    for (const n of ["sat", "etoiles", "arc"] as const) la[n] = vers(la[n], but[n], k);
    const v = this.attend > t ? { soleil: 0, lune: 0, gros: 0 } : this.voulus();
    for (const n of ["soleil", "lune", "gros"] as const) astres[n] = vers(astres[n], v[n], this.calme ? 1 : 1 - Math.exp(-s * (v[n] ? 1.15 : 2.2)));
    this.eclair *= Math.exp(-s * 7);
    this.z = vers(this.z, this.zoom, 1 - Math.exp(-s * 4));
    this.d = vers(this.d, this.disco, 1 - Math.exp(-s * 4));
    // (le ciel est loin : quand on s'approche d'eux, il bouge moins)
    const large = l / H;
    const video43 = 780 / 720;
    const z = 1 + (this.z - 1) * 0.35;
    const cw = (large > video43 ? 1 : large / video43) / z;
    const ch = (large > video43 ? video43 / large : 1) / z;
    const cx = borne(0.6 - cw / 2, 0, 1 - cw);
    const cy = borne((1 - ch) * 0.92, 0, 1 - ch);
    const horizon = (0.53 - cy) / ch;
    const taille = Math.min(H, 340) / H;
    const [rs, rl] = [0.083 * (1 + astres.gros * 0.7) * taille, 0.085 * taille];
    const doux = borne(la.bas[3] * 2, 0, 1);
    const secondes = this.calme ? 0 : t / 1000;
    const x = this.milieu * large;
    gl.viewport(0, 0, w, h);
    const { lieux: u } = this;
    gl.uniform4f(u.cadre, cx, cy, cw, ch);
    gl.uniform4fv(u.haut, la.haut);
    gl.uniform4fv(u.bas, la.bas);
    gl.uniform3fv(u.mul, la.mul.map((m, i) => m * (1 + this.d * (0.4 * Math.sin(secondes * 5 + i * 2.1) - 0.45))));
    gl.uniform3f(u.teinte, 1, vers(0.93, 0.62, doux), vers(0.7, 0.3, doux));
    gl.uniform4f(u.soleil, x, horizon + rs * 1.6 - astres.soleil * (rs * 1.6 + (this.etat === "aube" ? 0.1 : 0.15) * taille), rs, borne(astres.soleil * 3, 0, 1));
    gl.uniform4f(u.astre, x, horizon + rl * 1.6 - astres.lune * (rl * 1.6 + 0.155 * taille), rl, borne(astres.lune * 3, 0, 1));
    gl.uniform1f(u.sat, la.sat);
    gl.uniform1f(u.etoiles, la.etoiles * (1 - 0.2 * astres.lune));
    gl.uniform1f(u.arc, la.arc);
    gl.uniform1f(u.temps, secondes);
    gl.uniform1f(u.eclair, this.eclair * 0.8);
    gl.uniform1f(u.large, large);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  arreter() {
    this.fini = true;
    cancelAnimationFrame(this.image);
    this.toile.removeEventListener("webglcontextlost", this.perdu);
    this.textures.forEach((t) => this.gl.deleteTexture(t));
  }
}
