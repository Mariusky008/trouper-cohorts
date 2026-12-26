/** 💥 Il casse l'écran, de l'intérieur : sa page « Messages » bombe, se fêle, puis éclate ; il est derrière. */
import * as T from "three";
import { Sons } from "./sons";
import { au, braises, fond, lisse, mele, mini, rit, type Dit, type Outils, type Scene } from "./outils";

type P2 = [number, number];
/** où il tape */
const COUP: P2 = [0.06, -0.12];
const RAYONS = [0, 0.07, 0.15, 0.26, 0.4, 0.58, 0.8, 1.08, 1.45, 1.95];
const PARTS = 17;
/** jusqu'où va la fêlure à chaque coup */
const FELURES = [0, 0, 0.34, 2.6, 3];

/** Une vitre en éclats : chacun a une épaisseur, son centre, et son hasard. */
function eclats(large: number): T.BufferGeometry {
  const points = RAYONS.map((rayon, r) =>
    Array.from({ length: PARTS }, (_, s): P2 => {
      const an = ((s + (r % 2) * 0.42 + au(-0.26, 0.26)) * Math.PI * 2) / PARTS;
      const ra = rayon * (1 + au(-0.13, 0.13));
      return [COUP[0] + Math.cos(an) * ra, COUP[1] + Math.sin(an) * ra];
    }),
  );
  const [position, centre, hasard, coin, tranche]: number[][] = [[], [], [], [], []];
  const eclat = (v: P2[]) => {
    const c: P2 = [v.reduce((x, p) => x + p[0] / v.length, 0), v.reduce((x, p) => x + p[1] / v.length, 0)];
    if (Math.abs(c[0]) > large + 0.25 || Math.abs(c[1]) > 1.25) return;
    const q = [Math.random(), Math.random(), Math.random(), Math.random()];
    const sommet = (p: P2, z: number, e: P2, bord: number) => {
      position.push(p[0], p[1], z);
      centre.push(...c);
      hasard.push(...q);
      coin.push(...e);
      tranche.push(bord);
    };
    const coins: P2[] = v.length === 4 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0.5, 1]];
    for (let i = 1; i < v.length - 1; i++) for (const j of [0, i, i + 1]) sommet(v[j], 0, coins[j], 0);
    const fin = -0.028;
    v.forEach((p, i) => {
      const n = v[(i + 1) % v.length];
      for (const [s, z] of [[p, 0], [p, fin], [n, 0], [n, 0], [p, fin], [n, fin]] as [P2, number][]) sommet(s, z, [0.5, 0.5], 1);
    });
  };
  for (let s = 0; s < PARTS; s++) {
    const n = (s + 1) % PARTS;
    eclat([points[0][s], points[1][s], points[1][n]]);
    for (let r = 1; r < RAYONS.length - 1; r++) {
      const q = [points[r][s], points[r + 1][s], points[r + 1][n], points[r][n]];
      if (Math.random() < 0.45) {
        eclat([q[0], q[1], q[2]]);
        eclat([q[0], q[2], q[3]]);
      } else eclat(q);
    }
  }
  const g = new T.BufferGeometry();
  const poser = (nom: string, d: number[], k: number) => g.setAttribute(nom, new T.BufferAttribute(new Float32Array(d), k));
  poser("position", position, 3);
  poser("c", centre, 2);
  poser("q", hasard, 4);
  poser("e", coin, 2);
  poser("f", tranche, 1);
  return g;
}

export async function casse(o: Outils): Promise<Scene> {
  const [page, volcan] = await Promise.all([o.page(), o.image("volcan.jpg")]);
  const [lui] = o.acteurs;
  const g = new T.Group();
  const derriere = fond(volcan, 3);
  derriere.position.set(-0.1, 0.18, -0.8);
  const k = mini(lui, 1.56);
  k.position.x = 0.02;
  const br = braises(120, "vec3(1.,.5,.15)");
  g.add(derriere, k, br);

  // (sa page a la forme de son écran : elle le remplit pile)
  const communs = { t: { value: page }, b: { value: 0 }, i: { value: new T.Vector2(...COUP) }, e: { value: new T.Vector2(1 / (2 * o.a), 0.5) } };
  const entiere = new T.Mesh(
    new T.PlaneGeometry(2 * o.a, 2, 40, 80),
    new T.ShaderMaterial({
      uniforms: communs,
      vertexShader: "uniform float b;uniform vec2 i,e;varying vec2 u;varying float s;void main(){vec3 p=position;float d=length(p.xy-i);float z=b*exp(-d*d*14.);p.z+=z*.34;s=z*(p.x-i.x+p.y-i.y)*2.6;u=.5+position.xy*e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}",
      fragmentShader: "uniform sampler2D t;varying vec2 u;varying float s;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*(1.+s),1.);}",
      depthTest: false,
      transparent: true,
    }),
  );
  entiere.renderOrder = 10;
  const verre = new T.ShaderMaterial({
    uniforms: { ...communs, F: { value: 0 }, B: { value: -1 }, A: { value: o.a } },
    side: T.DoubleSide,
    transparent: true,
    vertexShader: `attribute vec2 c,e;attribute vec4 q;attribute float f;uniform float F,B;uniform vec2 i;varying vec2 v,ec;varying float cote,br,fel;varying vec3 no;
 mat3 rot(vec3 a,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
 void main(){v=position.xy;ec=e;cote=f;float d=length(c-i);fel=smoothstep(d-.05,d+.05,F);vec3 ax=normalize(vec3(q.xy-.5,q.z*.5-.25)+1e-3);
 float t=max(0.,B-d*.16-q.w*.06);float an=fel*(q.x-.5)*.09+t*(2.+q.y*7.);mat3 m=rot(ax,an);vec3 p=m*vec3(position.xy-c,position.z);p.xy+=c;vec2 di=normalize(c-i+1e-4);
 p.xy+=di*t*(.5+q.z*1.3)*exp(-d*.5);p.z+=t*(.35+q.w*2.3)*exp(-d*.7);p.y+=t*.35-t*t*1.9;p.z+=fel*(q.y-.5)*.02;no=m*vec3(0,0,1);br=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D t;uniform vec2 e;uniform float F,A;uniform vec2 i;varying vec2 v,ec;varying float cote,br,fel;varying vec3 no;void main(){if(abs(v.x)>A||abs(v.y)>1.)discard;vec3 c;
 if(cote>.5)c=vec3(.75,.95,1.)*(.55+.6*abs(no.x));else{c=texture2D(t,.5+v*e+no.xy*.05).rgb;float s=pow(max(0.,dot(normalize(no),normalize(vec3(.35,.5,.8)))),24.);c+=fel*(s-.42)*.22+step(.001,br)*s*.6;
 vec2 m=min(ec,1.-ec),fw=fwidth(ec)+1e-5;float l=min(m.x/fw.x,m.y/fw.y);float d=length(v-i);float vu=smoothstep(d,d+.04,F);c=mix(c,vec3(.93,.98,1.),vu*(1.-smoothstep(.4,1.9,l))*.85);c+=vu*(1.-smoothstep(1.,7.,l))*.09;}
 gl_FragColor=vec4(c,1.);}`,
  });
  const vitre = new T.Mesh(eclats(o.a), verre);
  vitre.frustumCulled = false;
  vitre.renderOrder = 11;
  vitre.visible = false;
  g.add(entiere, vitre);

  let dit: Dit | null = null;
  let coups = 0;
  /** depuis quand ça a éclaté (-1 : pas encore) */
  let depuis = -1;
  let bosse = 0;
  let suivant = 1.3;
  const taper = () => {
    coups++;
    Sons.toc();
    if (coups === 1) {
      bosse = 1;
      o.secoue(0.012);
      suivant = 1;
    } else if (coups < 4) {
      entiere.visible = false;
      vitre.visible = true;
      o.secoue(coups * 0.01);
      Sons.fele();
      suivant = 1;
    } else if (coups === 4) {
      depuis = 0;
      suivant = 99;
      Sons.casse();
      o.secoue(0.05);
      o.eclair(0.5);
      rit(lui);
    } else {
      rit(lui);
      o.secoue(0.02);
      Sons.boum(0.5);
    }
  };
  return {
    g,
    fini: () => depuis > 2.6,
    dire(m) {
      dit = m;
      rit(lui);
      if (m.mots) o.bulle(m.mots);
    },
    touche: () => void (!dit && (coups < 4 || depuis > 1.4) && taper()),
    anime(t, dt) {
      suivant -= dt;
      if (suivant < 0) taper();
      bosse *= Math.pow(0.002, dt);
      communs.b.value = bosse;
      const fel = verre.uniforms.F;
      fel.value += (FELURES[Math.min(coups, 4)] - fel.value) * Math.min(1, dt * 16);
      if (depuis >= 0) {
        depuis += dt;
        verre.uniforms.B.value = depuis;
        vitre.visible = depuis < 2.6;
        if (!o.msg) o.bulle(depuis > 0.75 && depuis < 3.4 ? "Debout !" : "");
      }
      br.material.uniforms.T.value = t;
      const z = depuis < 0 ? 0 : lisse(0, 1.1, depuis);
      k.scale.setScalar(mele(0.82, 1, z) * (1 + (o.parle() ? o.force() * 0.05 : 0)));
      k.position.y = mele(-0.3, -0.13, z);
    },
  };
}
