/** 🌀 Un voyage sans fin : chaque monde est caché dans le précédent, et ses Mini-moi y sont. */
import * as T from "three";
import { Sons } from "./sons";
import { PX, cadre, largeur, mele, type Outils, type Scene } from "./outils";

type Monde = { image: string; /** le centre de la vue */ x: number; /** le passage vers le suivant, dans l'image, et sa taille */ porte: [number, number]; q: number; h: number; ou: [number, number]; flotte: number };
const MONDES: Monde[] = [
  { image: "lune.webp", x: 0.6, porte: [0.83, 0.33], q: 0.2, h: 0.98, ou: [-0.1, -0.34], flotte: 1 },
  { image: "ciel.jpg", x: 0.47, porte: [0.476, 0.36], q: 0.15, h: 1.06, ou: [0, -0.42], flotte: 0.4 },
  { image: "volcan.jpg", x: 0.53, porte: [0.527, 0.29], q: 0.15, h: 0.98, ou: [0, -0.42], flotte: 0 },
  { image: "theatre.jpg", x: 0.5, porte: [0.5, 0.4], q: 0.17, h: 0.98, ou: [0, -0.42], flotte: 0 },
  { image: "espace.webp", x: 0.55, porte: [0.62, 0.42], q: 0.2, h: 0.98, ou: [-0.1, -0.36], flotte: 1 },
  { image: "rue.jpg", x: 0.33, porte: [0.137, 0.185], q: 0.13, h: 1, ou: [0.1, -0.4], flotte: 0 },
];
/** (la demi-hauteur d'un décor ; plus sur un écran large, pour le remplir) */
const DEMI = 1.22;
const VS = "uniform vec2 V;uniform float S;varying vec2 u,l;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);l=w.xy;gl_Position=projectionMatrix*viewMatrix*vec4(w.xy*S+V,0.,1.);}";
const ROND = "varying vec2 u,l;uniform float R,N;float rond(){return smoothstep(R,R*N,length(l*vec2(1.25,1.)));}";

export async function voyage(o: Outils): Promise<Scene> {
  const images = await Promise.all(MONDES.map((m) => o.image(m.image)));
  const g = new T.Group();
  const mondes = MONDES.map((m, i) => {
    const demi = Math.max(DEMI, (o.a + 0.06) / (2 * largeur(images[i]) * Math.min(m.x, 1 - m.x)));
    const r = demi * largeur(images[i]);
    const lui = o.acteurs[i % o.acteurs.length];
    const un = { V: { value: new T.Vector2() }, S: { value: 1 }, R: { value: 9 }, N: { value: 0.66 } };
    const poser = (geo: T.BufferGeometry, fragmentShader: string, uniforms: Record<string, T.IUniform>) => {
      const x = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { ...un, ...uniforms }, vertexShader: VS, fragmentShader, transparent: true, depthTest: false, depthWrite: false }));
      x.frustumCulled = false;
      x.visible = false;
      g.add(x);
      return x;
    };
    const decor = poser(
      new T.PlaneGeometry(2 * r, 2 * demi),
      `${ROND}uniform sampler2D t;void main(){float d=length(l*vec2(1.25,1.));vec3 c=texture2D(t,u).rgb;c+=vec3(1.,.9,.7)*smoothstep(R*.6,R*.85,d)*(1.-smoothstep(R*.85,R,d))*step(R,8.)*.7*(1.-N)*3.;gl_FragColor=vec4(c,rond());}`,
      { t: { value: images[i] } },
    );
    decor.position.x = (0.5 - m.x) * 2 * r;
    const mini = poser(cadre(lui, m.h * 0.96), `${ROND}${PX}void main(){vec4 c=px(u);gl_FragColor=vec4(c.rgb,c.a*rond());}`, { ...lui.un, t: { value: lui.t } });
    mini.position.set(...m.ou, 0);
    return { ...m, decor, mini, un, porteEn: [(m.porte[0] - m.x) * 2 * r, demi * (1 - 2 * m.porte[1])] };
  });
  let z = 0;
  let [vite, cible] = [1, 1];
  let la = -1;
  return {
    g,
    fini: () => z > (o.msg ? 0.7 : 2.2),
    dire: (m) => void (m.mots && o.grand(m.mots)),
    touche() {
      cible = 3.2;
      Sons.plonge();
    },
    lache: () => void (cible = 1),
    anime(t, dt) {
      vite += (cible - vite) * Math.min(1, dt * 4);
      if (t > 1.1) z += dt * vite * mele(0.17, 0.36, Math.sin((z % 1) * Math.PI));
      const i = Math.floor(z) % mondes.length;
      const f = z % 1;
      if (i !== la) {
        la = i;
        Sons.plonge();
      }
      for (const m of mondes) m.decor.visible = m.mini.visible = false;
      // (celui où l'on est grandit autour de son passage ; les deux suivants sont dedans)
      const ici = mondes[i];
      let S = Math.pow(ici.q, -f);
      let V = ici.porteEn.map((c) => (c / (1 - ici.q)) * (1 - S));
      for (let n = 0; n < 3; n++) {
        const j = (i + n) % mondes.length;
        const m = mondes[j];
        if (n === 2 && S < 0.12) break;
        m.decor.visible = m.mini.visible = true;
        m.decor.renderOrder = n * 2;
        m.mini.renderOrder = n * 2 + 1;
        m.un.S.value = S;
        m.un.V.value.set(V[0], V[1]);
        m.un.R.value = n === 0 ? 9 : n === 1 ? mele(0.95, DEMI, f * f) : 0.95;
        m.un.N.value = n === 1 ? mele(0.7, 0.985, f * f * f) : 0.7;
        m.mini.position.y = m.ou[1] + Math.sin(t * 1.1 + j) * 0.03 * m.flotte;
        m.mini.rotation.z = m.flotte === 1 ? Math.sin(t * 0.8 + j) * 0.09 : 0;
        V = [V[0] + m.porteEn[0] * S, V[1] + m.porteEn[1] * S];
        S *= m.q;
      }
    },
  };
}
