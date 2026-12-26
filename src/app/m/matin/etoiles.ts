/** ✨ Des milliers d'étoiles tombent en place et font son visage ; un toucher les fait éclater, et c'est un autre de ses Mini-moi. */
import * as T from "three";
import { Sons } from "./sons";
import { LIRE, au, matiere, plan, pointsDe, rit, type Dit, type Outils, type Scene } from "./outils";

const cloche = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

export async function etoiles(o: Outils): Promise<Scene> {
  const [un] = o.acteurs;
  const deux = o.acteurs[1] ?? un;
  // (un téléphone modeste en a moins)
  const n = (navigator.hardwareConcurrency || 4) < 6 ? 50_000 : 80_000;
  const [p, r] = [new Float32Array(n * 3), new Float32Array(n * 4)];
  for (let i = 0; i < n; i++) {
    // (la moitié va sur son visage)
    p.set(i % 2 ? [0.5 + cloche() * 0.2, 0.78 + cloche() * 0.25, 1] : [Math.random(), Math.random(), 0], i * 3);
    const an = Math.random() * Math.PI * 2;
    const ra = Math.pow(Math.random(), 0.6) * 2;
    r.set([Math.cos(an) * ra, Math.sin(an) * ra, au(-1.6, 1.1), Math.random()], i * 4);
  }
  const ge = new T.BufferGeometry();
  ge.setAttribute("position", new T.BufferAttribute(p, 3));
  ge.setAttribute("r", new T.BufferAttribute(r, 4));
  const lettres = new T.BufferAttribute(new Float32Array(n * 2), 2);
  ge.setAttribute("x", lettres);
  const U = { a: { value: un.t }, b: { value: deux.t }, ba: un.un.bo, bb: deux.un.bo, va: un.un.ve, vb: deux.un.ve, ra: { value: un.r }, rb: { value: deux.r }, M: { value: 0 }, G: { value: 0 }, T: { value: 0 }, E: { value: 0 }, W: { value: 0 }, px: { value: 1 }, F: { value: new T.Vector3(9, 9, 0) } };
  const m = new T.ShaderMaterial({
    uniforms: U,
    vertexShader: `attribute vec4 r;attribute vec2 x;uniform sampler2D a,b;uniform vec4 ba,bb;uniform float va,vb,ra,rb,M,G,T,px,E,W;uniform vec3 F;varying vec3 c;varying float o;${LIRE}
 void main(){vec2 u=position.xy;float k=smoothstep(r.w*.7,r.w*.7+.3,M);vec4 q=mix(lire(a,ba,va,u),lire(b,bb,vb,u),k);vec2 t=mix((u-.5)*vec2(ra*1.42,1.42),(u-.5)*vec2(rb*1.42,1.42),k);float l=dot(q.rgb,vec3(.4,.45,.15));
 float vi=smoothstep(.35,.65,q.a);vec3 ci=vec3(t+vec2(0.,.05),(l-.4)*.15*vi);float an=T*.05+r.w*.4;vec3 er=vec3(r.x*cos(an)-r.y*sin(an),r.x*sin(an)+r.y*cos(an),r.z);
 float g=smoothstep(r.w*.45,r.w*.45+.55,G)*vi;vec3 po=mix(er,ci,g);float tw=g*(1.-g);po.xy+=vec2(-po.y,po.x)*tw*1.7;po.xyz+=normalize(er+.001)*E*(.4+r.w*1.6)*g;
 vec2 d=po.xy-F.xy;float f=F.z*exp(-dot(d,d)*16.)*g;po.xy+=normalize(d+1e-4)*f*.24;po.z+=f*(.3+r.w*.5);float w=smoothstep(r.w*.5,r.w*.5+.5,W);float tw2=w*(1.-w);po=mix(po,vec3(x,0.)+vec3(0.,.12,0.),w);po.xy+=vec2(-po.y,po.x)*tw2*1.5;po.z+=tw2*r.z;po.xy+=vec2(sin(T*2.+r.w*40.),cos(T*1.7+r.w*30.))*.0025;
 c=mix(mix(vec3(.55,.68,1.),vec3(1.,.86,.7),r.w),pow(max(q.rgb,0.),vec3(.72))*1.22+vec3(.05,.055,.09),g);c=mix(c,mix(vec3(1.,.93,.72),vec3(1.,.62,.85),r.w*r.w),w);float sc=.55+.45*sin(T*(1.+r.w*3.)+r.w*50.);o=mix(.55*sc*step(.72,r.w),1.,g);o=mix(o,(.55+.45*sin(T*3.+r.w*60.))*step(.45,r.w),w);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(po,1.);float ta=mix(1.+2.4*pow(fract(r.w*91.),6.),mix(2.6+l*.8,1.95,position.z),g);ta=mix(ta,1.7+2.*pow(fract(r.w*57.),5.),w);gl_PointSize=px*ta*3./gl_Position.w;}`,
    fragmentShader: "varying vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.18,d);gl_FragColor=vec4(c,a*o);}",
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const g = new T.Group();
  const ciel = plan(4, 4, matiere("varying vec2 u;void main(){vec2 p=u-.5;float d=length(p*vec2(1.5,1.)-vec2(0.,-.03));vec3 c=mix(vec3(.11,.07,.26),vec3(.008,.008,.03),smoothstep(.0,.33,d));c+=vec3(.16,.04,.13)*smoothstep(.2,.0,length(p-vec2(.1,.12)));gl_FragColor=vec4(c,1.);}", {}, { transparent: false }));
  ciel.position.z = -1;
  const nuee = new T.Points(ge, m);
  nuee.frustumCulled = false;
  nuee.renderOrder = 2;
  g.add(ciel, nuee);

  let dit: Dit | null = null;
  let autre = 0;
  let changes = 0;
  let depuis = 0;
  let age = 0;
  let parti = false;
  let doigt = false;
  let [pose, chemin, px, py] = [0, 0, 0, 0];
  const changer = () => {
    autre = 1 - autre;
    changes++;
    depuis = 0;
    U.E.value = 0.75;
    Sons.pof();
    Sons.etoile();
    o.secoue(0.012);
    o.eclair(0.22);
    rit(autre ? deux : un);
  };
  return {
    g,
    fini: () => (o.msg ? U.G.value > 0.99 && age > 5 : changes > 0 && depuis > 2.2),
    dire(x) {
      dit = x;
      if (!x.mots) return;
      lettres.array.set(pointsDe(x.mots, n, 1.76 * o.a, 1.15, o.lettres.bd));
      lettres.needsUpdate = true;
      Sons.etoile();
      U.E.value = 0.4;
    },
    touche(d) {
      [pose, chemin, px, py] = [performance.now(), 0, d.x, d.y];
      U.F.value.x = d.x;
      U.F.value.y = d.y;
      doigt = true;
    },
    bouge(d) {
      chemin += Math.hypot(d.x - px, d.y - py);
      [px, py] = [d.x, d.y];
      U.F.value.x = d.x;
      U.F.value.y = d.y;
    },
    lache() {
      doigt = false;
      if (performance.now() - pose < 350 && chemin < 0.08 && U.G.value > 0.9 && !o.msg) changer();
    },
    anime(t, dt) {
      age = t;
      if (t > 1 && !parti) {
        parti = true;
        Sons.souffle(2.4, 0.22);
        Sons.etoile();
      }
      if (parti) U.G.value = Math.min(1, U.G.value + dt / 2.3);
      if (!changes && t > 7 && !o.msg) changer();
      if (dit?.mots) U.W.value = Math.min(1, U.W.value + dt / 2);
      depuis += dt;
      const vers = autre - U.M.value;
      U.M.value += Math.sign(vers) * Math.min(Math.abs(vers), dt / 1.5);
      // (sa voix fait trembler les étoiles)
      U.E.value = Math.max(U.E.value * Math.pow(0.09, dt), o.parle() ? o.force() * 0.14 : 0);
      U.T.value = t;
      U.F.value.z += ((doigt ? 1 : 0) - U.F.value.z) * Math.min(1, dt * 8);
      nuee.rotation.y = Math.sin(t * 0.6) * 0.3 * (1 - U.W.value * 0.75);
      nuee.rotation.x = Math.sin(t * 0.43) * 0.07;
    },
  };
}
