/** 🌃 Un géant se lève derrière la ville, la nuit : le doigt est un projecteur, et c'est lui. */
import * as T from "three";
import { Sons } from "./sons";
import { HASARD, PX, cadre, fond, lisse, matiere, mele, plan, rit, type Dit, type Doigt, type Outils, type Scene } from "./outils";

/** les trois pas qu'on sent avant de le voir */
const PAS = [0.9, 1.9, 2.9];

export async function geant(o: Outils): Promise<Scene> {
  const [ville, immeubles] = await Promise.all([o.image("ny.jpg"), o.image("ny-front.webp")]);
  const [lui] = o.acteurs;
  const g = new T.Group();
  const H = 2.36;
  const [dx, dy] = [-0.125 * H, -0.13];
  const nuit = fond(ville, H);
  nuit.position.set(dx, dy, 0);
  const corps = matiere(
    `varying vec2 u;${PX}uniform vec2 L,L2;uniform float jo,A,on;uniform vec3 S;void main(){vec4 c0=px(u);vec3 c=c0.rgb;vec2 p=S.xy+(u-.5)*vec2(S.z*A,S.z);
  float l=smoothstep(.42,.06,length(p-L))*on+smoothstep(.34,.05,length(p-L2))*on*.75;float bas=smoothstep(.35,-.5,p.y);vec3 nu=c*vec3(.13,.17,.32)+vec3(.012,.018,.045)+c*vec3(.75,.42,.16)*bas*.5;vec3 co=mix(nu,c*1.12,clamp(l,0.,1.));co=mix(co,c*vec3(1.02,.97,.93),jo);gl_FragColor=vec4(co,c0.a);}`,
    { ...lui.un, t: { value: lui.t }, L: { value: new T.Vector2(-0.3, -0.6) }, L2: { value: new T.Vector2(0.3, -0.6) }, jo: { value: 0 }, on: { value: 0 }, A: { value: lui.r }, S: { value: new T.Vector3(0, 0, 1) } },
  );
  const k = new T.Mesh(cadre(lui, 1), corps);
  k.renderOrder = 2;
  const faisceaux = [-0.5, 0.42].map((x, i) =>
    plan(
      3,
      3,
      matiere(
        "varying vec2 u;uniform vec2 O,L;uniform float on;void main(){vec2 p=(u-.5)*3.;vec2 d=normalize(L-O);vec2 q=p-O;float a=dot(q,d),b=abs(dot(q,vec2(-d.y,d.x)));float la=.012+a*.13;float f=smoothstep(la,la*.15,b)*step(0.,a)*exp(-a*.75);gl_FragColor=vec4(vec3(.75,.86,1.),f*.42*on);}",
        { O: { value: new T.Vector2(x, -0.62) }, L: { value: new T.Vector2() }, on: { value: 0 } },
        { blending: T.AdditiveBlending },
      ),
      1 + i * 2,
    ),
  );
  // (les fenêtres clignotent à chaque pas)
  const devant = plan(
    H,
    H,
    matiere(
      `varying vec2 u;uniform sampler2D t;uniform float T,B;${HASARD}void main(){vec4 c=texture2D(t,u);float l=dot(c.rgb,vec3(.33));float im=h1(floor(u*vec2(46.,38.))+3.);float cl=step(.55,fract(im*7.+T*(6.+im*9.)));float lum=smoothstep(.28,.5,l)*step(.245,u.y);c.rgb*=1.-lum*B*cl*.85;c.rgb*=mix(1.,.55+.45*step(.015,fract(im*13.+T*.05)),lum);gl_FragColor=c;}`,
      { t: { value: immeubles }, T: { value: 0 }, B: { value: 0 } },
    ),
    4,
  );
  devant.position.set(dx, dy, 0);
  g.add(nuit, k, ...faisceaux, devant);

  let dit: Dit | null = null;
  let pas = 0;
  /** combien de fois il a ri, et depuis quand */
  let rires = 0;
  let depuis = 0;
  let [panne, saut, jour] = [0, 0, 0];
  let main = false;
  let pose = 0;
  const vise = new T.Vector2();
  const lampe = new T.Vector2(-0.3, 0.2);
  const rire = () => {
    rires++;
    depuis = 0;
    panne = saut = 1;
    rit(lui);
    o.secoue(0.035);
    Sons.boum();
  };
  const viser = (p: Doigt) => void vise.set(p.x, p.y);
  return {
    g,
    fini: () => rires > 0 && depuis > 2,
    dire(m) {
      dit = m;
      rit(lui);
      Sons.boum(0.7);
      o.secoue(0.02);
      panne = 1;
      if (m.mots) o.bulle(m.mots, true);
    },
    touche(p) {
      viser(p);
      main = true;
      pose = performance.now();
    },
    bouge: viser,
    lache: () => void (performance.now() - pose < 350 && pas > PAS.length && !dit && rire()),
    anime(t, dt) {
      while (pas < PAS.length && t > PAS[pas]) {
        panne = saut = 1;
        o.secoue(0.014 + 0.012 * pas);
        Sons.boum(0.6 + 0.2 * pas);
        pas++;
      }
      if (pas === PAS.length && t > 3.3) {
        pas++;
        Sons.souffle(2.6, 0.35);
      }
      if (!rires && t > 8.5) rire();
      depuis += dt;
      panne *= Math.pow(0.06, dt);
      saut *= Math.pow(0.02, dt);
      jour += ((rires ? 1 : 0) - jour) * Math.min(1, dt * 3);
      const on = lisse(1.2, 2, t) * (1 - jour * 0.75);
      if (!main) vise.set(Math.sin(t * 1.1) * 0.3, 0.28 + Math.sin(t * 0.83 + 1) * 0.34);
      lampe.lerp(vise, Math.min(1, dt * 7));
      const autre = corps.uniforms.L2.value.set(Math.sin(t * 0.9 + 2) * 0.36, 0.2 + Math.cos(t * 0.7) * 0.36);
      corps.uniforms.L.value.copy(lampe);
      corps.uniforms.on.value = on;
      corps.uniforms.jo.value = jour;
      faisceaux.forEach((f, i) => {
        f.material.uniforms.L.value.copy(i ? autre : lampe);
        f.material.uniforms.on.value = on;
      });
      const v = o.parle() ? o.force() : 0;
      // (il se penche un peu plus à chaque rire, deux fois)
      const h = mele(1.5, 1.62, rires ? lisse(0, 0.8, rires > 1 ? 1 : depuis) : 0) + (rires > 1 ? 0.08 * lisse(0, 0.8, depuis) : 0) + v * 0.05;
      const y = mele(-1.3, 0.95 - h * 0.5, lisse(3.2, 5.6, t)) + Math.sin(t * 1.3) * 0.008;
      k.scale.set(h, h, 1);
      k.position.set(0.02, y, 0);
      corps.uniforms.S.value.set(0.02, y, h);
      devant.position.y = dy + Math.abs(Math.sin(t * 26)) * saut * 0.012 + v * 0.006 * Math.sin(t * 60);
      devant.material.uniforms.T.value = t;
      devant.material.uniforms.B.value = Math.max(panne, v * 0.8);
      if (!o.msg) o.bulle(depuis > 0.9 && depuis < 3.6 && rires === 1 ? "Bien dormi ?" : "", true);
    },
  };
}
