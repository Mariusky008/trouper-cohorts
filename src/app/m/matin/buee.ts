/** 🌧️ La vitre est pleine de buée : des mots s'y écrivent, on l'essuie du doigt, et il est là, sous la pluie. */
import * as T from "three";
import { Sons } from "./sons";
import { HASARD, au, enLignes, fond, matiere, mini, plan, rit, type Outils, type Scene } from "./outils";

/** (la largeur de la toile où l'on essuie) */
const L = 270;

export async function buee(o: Outils): Promise<Scene> {
  const rue = await o.image("rue.jpg");
  const [lui] = o.acteurs;
  const mots = o.msg?.mots ?? "Coucou";
  // (ses mots en haut, lui dessous)
  const long = Boolean(o.msg?.mots);
  const dehors = new T.Scene();
  const bg = fond(rue, 2.16);
  bg.position.set(0.03, 0, -0.01);
  const k = mini(lui, long ? 1.2 : 1.44);
  k.position.y = long ? -0.4 : -0.23;
  dehors.add(bg, k);
  const large = Math.min(1024, o.w);
  const vue = new T.WebGLRenderTarget(large, Math.round(large / o.a), { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });

  const H = Math.round(L / o.a);
  const toile = () => Object.assign(document.createElement("canvas"), { width: L, height: H });
  const essuye = toile();
  const x = essuye.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, L, H);
  const masque = new T.CanvasTexture(essuye);
  masque.colorSpace = T.NoColorSpace;
  const ecrit = toile();
  const mx = ecrit.getContext("2d")!;
  mx.fillStyle = "#fff";
  mx.textAlign = "center";
  const { f, lignes } = enLignes(mx, mots, { police: (t) => `400 ${t}px ${o.lettres.main}`, de: L * 0.31, a: 20, large: L * 0.9, tient: (l) => l.length <= (mots.length > 12 ? 3 : 2) });
  const n = lignes.length;
  mx.translate(L / 2, H * (n > 1 ? 0.13 : 0.3));
  mx.rotate(-0.07);
  lignes.forEach((l, i) => mx.fillText(l, 0, f * 0.4 + i * f * 0.86));

  const vitre = matiere(
    `varying vec2 u;uniform sampler2D s,m;uniform float T,A;${HASARD}
 vec3 goutte(vec2 p,float n){vec2 q=p*n;vec2 i=floor(q),f=fract(q)-.5;float r=h1(i),r2=h1(i+7.7);vec2 c=(vec2(r,r2)-.5)*.6;float ra=.05+.2*r2*r2;vec2 d=(f-c)*vec2(1.,.82);float k=length(d);float on=step(.45,h1(i+3.1));return vec3(d/ra,on*smoothstep(ra,ra*.72,k));}
 vec3 file(vec2 p,float n){vec2 q=p*vec2(n,n*.16);float co=floor(q.x);float sp=.12+.3*h1(vec2(co,1.));q.y+=T*sp+h1(vec2(co,5.))*9.;vec2 i=vec2(co,floor(q.y));vec2 f=vec2(fract(q.x)-.5,fract(q.y)-.5);float r=h1(i+2.);f.x+=(r-.5)*.5+sin(p.y*22.+r*20.)*.05;vec2 d=vec2(f.x,(f.y+.25)*6.2);float ra=.15;float k=length(d);return vec3(d/ra,step(.55,r)*smoothstep(ra,ra*.7,k));}
 void main(){vec2 p=vec2(u.x*A,u.y);float cl=texture2D(m,u).r;
 vec3 g1=goutte(p,17.),g2=goutte(p+.37,31.),g3=file(p,11.);float g=max(g1.z,max(g2.z*.9,g3.z));vec2 of=g3.z>.1?g3.xy:(g1.z>.1?g1.xy:g2.xy);
 float bu=(1.-cl)*(1.-g*.92);
 vec3 net=textureLod(s,clamp(u-of*g*vec2(.12,.07),0.,1.),g*1.2).rgb;
 vec3 fl=vec3(0);for(int j=0;j<9;j++){float an=float(j)*2.4;fl+=textureLod(s,clamp(u+vec2(cos(an)/A,sin(an))*.017*sqrt(float(j)),0.,1.),4.2).rgb;}fl/=9.;
 float gr=h1(floor(u*vec2(420.*A,420.)));vec3 br=mix(fl*1.15,vec3(.62,.68,.76),.42)+(gr-.5)*.035;
 vec3 co=mix(net,br,bu);float bord=smoothstep(.05,.5,cl)*(1.-smoothstep(.5,.95,cl));co+=bord*.05;
 co+=g*(smoothstep(.35,.0,length(of-vec2(-.35,.42)))*.5+smoothstep(-.2,-1.,of.y)*.12);co*=1.-g*smoothstep(.55,1.,length(of))*.35;
 gl_FragColor=vec4(co,1.);}`,
    { s: { value: vue.texture }, m: { value: masque }, T: { value: 0 }, A: { value: o.a } },
    { transparent: false },
  );
  const g = new T.Group();
  g.add(plan(2 * o.a, 2, vitre));

  let avant: [number, number] | null = null;
  let frotte = 0;
  let son = 0;
  let ecriture = 0;
  let age = 0;
  /** (sans doigt, ou s'il s'arrête avant de l'avoir trouvé, elle s'essuie toute seule ; -1 : plus la peine) */
  let seule = 0;
  let repos = 4.2 + (n - 1) * 0.7;
  let revient = 0;
  const gouttes: { x: number; y: number; r: number; v: number }[] = [];
  const passer = (X: number, Y: number, r = 26) => {
    x.lineCap = "round";
    for (const [e, force] of [[1.35, 0.22], [1, 0.5], [0.75, 1]]) {
      x.strokeStyle = `rgba(255,255,255,${force})`;
      x.lineWidth = r * 2 * e;
      x.beginPath();
      x.moveTo(...(avant ?? ([X, Y] as const)));
      x.lineTo(X + 0.01, Y);
      x.stroke();
    }
    if (avant) frotte += Math.hypot(X - avant[0], Y - avant[1]) / L;
    avant = [X, Y];
    masque.needsUpdate = true;
    if (performance.now() - son > 90) {
      son = performance.now();
      Sons.frotte();
    }
    if (Math.random() < 0.12) gouttes.push({ x: X + au(-14, 14), y: Y + 18, r: au(1.2, 2.6), v: au(30, 95) });
  };
  return {
    g,
    // (s'il regarde sans essuyer jusqu'au bout, elle n'attend pas pour toujours)
    fini: () => frotte > 3.2 || age > 12,
    dire(m) {
      rit(lui);
      if (!m.mots) return;
      x.globalAlpha = 1;
      for (let i = 0; i < 4; i++) x.drawImage(ecrit, 0, 0);
      masque.needsUpdate = true;
    },
    touche(p) {
      avant = null;
      seule = 0;
      repos = Infinity;
      passer(p.u * L, (1 - p.v) * H);
    },
    bouge: (p) => passer(p.u * L, (1 - p.v) * H),
    lache() {
      avant = null;
      if (frotte < 3.2) repos = age + 2;
    },
    anime(t, dt) {
      age = t;
      vitre.uniforms.T.value = t;
      const e = (t - 0.7) / (1.9 + (n - 1) * 0.7);
      if (e > 0 && ecriture < 1) {
        ecriture = Math.min(1, e);
        x.save();
        x.beginPath();
        for (let q = 0; q < n; q++) {
          const z = Math.max(0, Math.min(1, ecriture * n - q));
          const [y0, h] = n > 1 ? [H * 0.1, (H * 0.4) / n] : [0, H * 0.5];
          const mord = q ? H * 0.05 : 0;
          if (z > 0) x.rect(0, y0 + q * h - mord, L * (0.03 + 0.97 * z), h + mord);
        }
        x.clip();
        x.globalAlpha = 0.5;
        x.drawImage(ecrit, 0, 0);
        x.restore();
        masque.needsUpdate = true;
      }
      if (seule >= 0 && t > repos) {
        if (!seule) rit(lui);
        seule += dt;
        const q = seule / 2.6;
        if (q < 1) passer(L * (0.5 + 0.4 * Math.sin(q * 19)), H * (0.33 + q * 0.5), 30);
        else {
          avant = null;
          seule = -1;
        }
      }
      // (la buée revient, tout doucement)
      revient += dt;
      if (revient > 0.25) {
        revient = 0;
        x.fillStyle = "rgba(0,0,0,.012)";
        x.fillRect(0, 0, L, H);
        masque.needsUpdate = true;
      }
      for (let i = gouttes.length; i--; ) {
        const d = gouttes[i];
        x.fillStyle = "rgba(255,255,255,.8)";
        x.beginPath();
        x.ellipse(d.x, d.y, d.r, d.r * 1.5, 0, 0, 7);
        x.fill();
        d.y += d.v * dt;
        d.x += au(-0.25, 0.25);
        d.v *= 1 - 0.25 * dt;
        if (d.y > H || d.v < 14) gouttes.splice(i, 1);
        masque.needsUpdate = true;
      }
      k.position.x = -0.06 + Math.sin(t * 0.7) * 0.012;
      o.rend.setRenderTarget(vue);
      o.rend.render(dehors, o.cam);
      o.rend.setRenderTarget(null);
    },
    arreter: () => vue.dispose(),
  };
}
