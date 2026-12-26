/** 📸 Les photographes : chaque flash fait une photo ; à la dernière, on recule : l'écran n'était qu'une photo d'un mur, et ce mur est son portrait vivant. */
import * as T from "three";
import { Sons } from "./sons";
import { HASARD, LIRE, PX, RECUL, au, cadre, enLignes, fond, lisse, matiere, mele, mini, plan, rit, type Dit, type Outils, type Scene } from "./outils";

/** La planche des photos : quatre sur quatre. */
const [PL, PH, NB] = [256, 342, 16];
/** Où se place le photographe : à côté, plus haut, à quelle distance. */
const VUES = [[0, 0, 3], [0.02, 0.32, 1.15], [0, 0.1, 2], [-0.06, 0.3, 1.5], [0.05, -0.1, 2.4], [0.06, 0.36, 0.95], [0, 0.2, 1.8], [-0.1, 0.05, 2.6]];
/** Les flashs qui partent tout seuls : quand, et d'où. */
const FLASHS = [[0.8, -0.36, -0.55], [1.9, 0.34, -0.3], [2.9, -0.3, -0.62], [3.8, 0.3, -0.4]];
const NUIT = [0.34, 0.27, 0.5];
const NUIT_FOND = [0.3, 0.24, 0.42];
/** Le bord blanc d'un tirage : `q` dans la photo, `ca` : on est dedans. */
const TIRAGE = "vec2 q=(u-.5)/vec2(.913,.933)+.5;float ca=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);q=clamp(q,.004,.996);";
/** Une photo du mur, et celle d'où l'on part (la cinquième au-dessus du milieu). */
const [LARGE, HAUT, RANGS, PLUS_HAUT] = [0.0368, 0.048, 51, 5];
const DEPART = 2 / (HAUT * 0.933);

const planche = (l: number, h: number) => new T.WebGLRenderTarget(l, h, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });

/** Les mots posés sur le mur : rouge = les lettres, vert = l'ombre autour. */
function motsDuMur(mots: string, a: number, bd: string): T.Texture {
  const c = document.createElement("canvas");
  [c.width, c.height] = [640, Math.round(640 / a)];
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  x.textAlign = "center";
  x.textBaseline = "middle";
  const { f, lignes } = enLignes(x, mots.toUpperCase(), { police: (t) => `400 ${t}px ${bd}`, de: 190, a: 40, large: 575, tient: (l, t) => l.length * t <= c.height * 0.31 });
  const y = (i: number) => c.height * 0.68 + (i - (lignes.length - 1) / 2) * f;
  x.strokeStyle = x.shadowColor = "#0f0";
  x.lineJoin = "round";
  x.lineWidth = f * 0.3;
  x.shadowBlur = f * 0.25;
  lignes.forEach((l, i) => x.strokeText(l, 320, y(i)));
  x.shadowBlur = 0;
  x.fillStyle = "#ff0";
  lignes.forEach((l, i) => x.fillText(l, 320, y(i)));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.NoColorSpace;
  return t;
}

export async function photos(o: Outils): Promise<Scene> {
  const theatre = await o.image("theatre.jpg");
  const [lui] = o.acteurs;
  const g = new T.Group();

  // ── Sur la scène
  const st = new T.Scene();
  g.add(st);
  const recul = -1.1;
  const bg = fond(theatre, (2.55 * (RECUL - recul)) / RECUL);
  bg.position.set(0, -0.02, recul);
  const h = 1.56;
  const k = mini(lui, h);
  k.position.y = -0.18;
  const ombre = new T.Mesh(
    cadre(lui, h * 1.2),
    matiere(`varying vec2 u;uniform float op;${PX}void main(){float a=0.;for(int i=0;i<9;i++){vec2 d=vec2(mod(float(i),3.)-1.,floor(float(i)/3.)-1.)*.009;a+=px(u+d).a;}gl_FragColor=vec4(.05,.0,.04,a/9.*op);}`, { ...lui.un, t: { value: lui.t }, op: { value: 0 } }),
  );
  ombre.renderOrder = 1;
  const eclaire = (L: number, cote: number) => {
    const [a, b, c] = NUIT.map((v) => mele(v, 1.16, L));
    k.material.uniforms.teinte.value.set(a, b, c);
    const [d, e, f] = NUIT_FOND.map((v) => mele(v, 1.05, L));
    bg.material.uniforms.k.value.set(d, e, f);
    ombre.material.uniforms.op.value = 0.72 * Math.min(1, L);
    ombre.position.set(-cote * 0.24, -0.1, -0.5);
  };
  // (les éclairs des appareils, en bas)
  const fosse = 2.6 * Math.max(1, o.a);
  const eclairs = plan(
    fosse,
    2,
    matiere(
      `varying vec2 u;uniform vec3 f;uniform float T,r;${HASARD}float et(vec2 p,float s){float d=length(p);return s*(.0035/(d*d+.0012)+.0009/(abs(p.x)*abs(p.y)*26.+d*.09+.002));}void main(){vec2 p=(u-.5)*vec2(r,2.);float a=0.;for(int i=0;i<9;i++){float n=float(i),b=floor(T*1.1+n*.37),v=fract(T*1.1+n*.37);vec2 q=vec2((h1(vec2(n,b))-.5)*1.1,-.98+h1(vec2(b,n+3.))*.2);a+=et((p-q)*2.6,step(.35,h1(vec2(b+n,2.)))*exp(-v*16.)*.5);}a+=et(p-f.xy,f.z);gl_FragColor=vec4(vec3(.86,.93,1.)*a,1.);}`,
      { f: { value: new T.Vector3() }, T: { value: 0 }, r: { value: fosse } },
      { blending: T.AdditiveBlending },
    ),
    9,
  );
  st.add(bg, ombre, k, eclairs);

  // ── Les photos : la planche, et la dernière, en grand
  const petites = planche(PL * 4, PH * 4);
  petites.scissorTest = true;
  const grande = planche(960, 1280);
  const appareil = new T.PerspectiveCamera(36.87, 0.75, 0.05, 20);
  let prises = 0;
  const photo = (): [number, number] => {
    const [x, y, z] = VUES[prises % VUES.length];
    const [cx, cy] = [prises % 4, Math.floor(prises / 4) % 4];
    const cote = prises++ % 2 ? 1 : -1;
    eclaire(1, cote);
    eclairs.visible = false;
    appareil.position.set(x, y, z);
    petites.viewport.set(cx * PL, cy * PH, PL, PH);
    petites.scissor.set(cx * PL, cy * PH, PL, PH);
    o.rend.setRenderTarget(petites);
    o.rend.render(st, appareil);
    o.rend.setRenderTarget(null);
    eclairs.visible = true;
    return [cx / 4, cy / 4];
  };
  const tirages = Array.from({ length: 6 }, (_, i) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(0.92, 1.2, 12, 1),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { t: { value: petites.texture }, c: { value: new T.Vector2() }, b: { value: 0 } },
        vertexShader: "uniform float b;varying vec2 u;void main(){u=uv;vec3 p=position;p.z+=b*p.x*p.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}",
        fragmentShader: `uniform sampler2D t;uniform vec2 c;varying vec2 u;void main(){${TIRAGE}vec3 x=mix(vec3(.97,.96,.93),texture2D(t,c+q*.25).rgb,ca);if(!gl_FrontFacing)x=vec3(.86,.85,.83);gl_FragColor=vec4(x,1.);}`,
      }),
    );
    m.visible = false;
    m.renderOrder = 11 + i;
    g.add(m);
    return { m, age: 9, cote: 1, tour: 1 };
  });
  let envoles = 0;
  const envole = (c: [number, number]) => {
    const x = tirages[envoles++ % tirages.length];
    x.m.material.uniforms.c.value.set(...c);
    x.m.visible = true;
    x.m.renderOrder = 11 + envoles;
    Object.assign(x, { age: 0, cote: envoles % 2 ? 1 : -1, tour: au(0.7, 1.3) });
  };

  // ── Le mur
  const nx = Math.ceil((Math.max(0.56, o.a + 0.1) * 2) / LARGE / 2) * 2 + 1;
  const n = nx * RANGS;
  const une = new T.PlaneGeometry(LARGE, HAUT);
  const ge = new T.InstancedBufferGeometry();
  ge.index = une.index;
  ge.setAttribute("position", une.attributes.position);
  ge.setAttribute("uv", une.attributes.uv);
  const [ou, qui] = [new Float32Array(n * 2), new Float32Array(n * 4)];
  for (let i = 0; i < n; i++) {
    const [x, y] = [(i % nx) - (nx >> 1), Math.floor(i / nx) - (RANGS >> 1)];
    ou.set([x * LARGE, y * HAUT], i * 2);
    qui.set([Math.floor(Math.random() * 4) / 4, Math.floor(Math.random() * 4) / 4, Math.random(), !x && y === PLUS_HAUT ? 1 : 0], i * 4);
  }
  ge.setAttribute("x", new T.InstancedBufferAttribute(ou, 2));
  ge.setAttribute("r", new T.InstancedBufferAttribute(qui, 4));
  ge.instanceCount = n;
  const U = {
    ...lui.un,
    t: { value: lui.t },
    p: { value: petites.texture },
    hq: { value: grande.texture },
    th: { value: theatre },
    m: { value: new T.Texture() },
    K: { value: 0 },
    W: { value: 0 },
    T: { value: 0 },
    vo: { value: 0 },
    a: { value: o.a },
    // (son portrait : le milieu, le haut de sa tête, et l'échelle)
    v: { value: new T.Vector4(0.5, 1.05, 2.05 * lui.r, 2.05) },
    o1: { value: new T.Vector3(0, 0.2, 9) },
    o2: { value: new T.Vector3(0, 0.2, 9) },
    F: { value: new T.Vector3() },
  };
  const mur = new T.Mesh(
    ge,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: U,
      vertexShader: `attribute vec2 x;attribute vec4 r;uniform float K,T,vo;uniform vec3 o1,o2,F;varying vec2 u,w;varying vec4 R;varying float lu;varying vec2 ce;
 float an(vec3 q,vec2 x){float d=length(x-q.xy);return smoothstep(0.,.55,q.z-d*.75-r.z*.12);}
 void main(){u=uv;R=r;ce=x;w=x+position.xy;float a1=an(o1,x),a2=an(o2,x),an0=(a1+a2)*6.28318;float c=cos(an0),s=sin(an0);vec3 p=position;p=vec3(p.x*c,p.y,-p.x*s);float b=a1*(1.-a1)+a2*(1.-a2);vec2 d=x-F.xy;float f=F.z*exp(-dot(d,d)*22.);float z=b*.55+f*.42;z+=vo*.16*sin(length(x-vec2(0.,.25))*22.-T*13.)*exp(-length(x-vec2(0.,.25))*1.3);z+=.012*sin(x.x*7.+T*1.3)*sin(x.y*5.-T)*K;
 p.xy*=1.+f*.5;p.z+=z;lu=1.+b*.7+f*.3+z*.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(x,0.),1.);}`,
      fragmentShader: `uniform sampler2D t,p,hq,th,m;uniform float K,W,T,a,ve;uniform vec4 v,bo;varying vec2 u,w,ce;varying vec4 R;varying float lu;${HASARD}${LIRE}
 vec3 ci(vec2 w){vec3 f=texture2D(th,vec2(.5+w.x*.36,.52+w.y*.42)).rgb*vec3(.62,.5,.72);vec4 c=lire(t,bo,ve,vec2(v.x+w.x/v.z,v.y-(.98-w.y)/v.w));return mix(f,c.rgb,c.a);}
 void main(){${TIRAGE}vec3 ph=R.w>.5?texture2D(hq,q).rgb:texture2D(p,R.xy+q*.25).rgb;vec3 c=mix(vec3(.97,.96,.93),ph,ca);
 vec3 cb=mix(ci(ce),ci(w),.62);float l=dot(c,vec3(.35,.5,.15));vec3 mo=cb*(.62+.72*l)+c*.05;c=mix(c,mo,K);
 vec2 mu=vec2(.5+w.x/(2.*a),.5+w.y*.5);vec2 mk=(mu.x>0.&&mu.x<1.)?texture2D(m,mu).rg:vec2(0.);float on=smoothstep(R.z*.6,R.z*.6+.4,W);c=mix(c,c*.16,mk.g*on);c=mix(c,vec3(1.,.95,.8)*(.86+.2*l),mk.r*on);
 if(!gl_FrontFacing)c=mix(vec3(.97,.93,.84)*.8,texture2D(p,R.yx+vec2(1.-q.x,q.y)*.25).rgb*vec3(1.12,1.,.86),ca);
 float et=pow(max(0.,1.-fract(T*.35+R.z*37.)*5.),2.)*step(.965,h1(ce+floor(T*.35+R.z*37.)));gl_FragColor=vec4(c*lu+et*K*.7,1.);}`,
    }),
  );
  mur.frustumCulled = false;
  mur.renderOrder = 2;
  mur.visible = false;
  g.add(mur);

  let age = 0;
  /** le dernier flash : sa lumière, son côté, son éclair */
  let [lumiere, cote, eclat, dernier] = [0, 1, 0, -9];
  let prochaine = 0.6;
  let auto = 0;
  /** quand on a reculé (0 : pas encore), et depuis quand le mur est là */
  let mural = 0;
  let la = 0;
  let recule = false;
  let dit: Dit | null = null;
  let doigt = false;
  let ondes = 0;
  const flash = (x: number, y: number) => {
    if (age - dernier < 0.42 || mural) return;
    dernier = age;
    cote = x >= 0 ? 1 : -1;
    eclairs.material.uniforms.f.value.set(x, y, 0);
    eclat = lumiere = 1;
    envole(photo());
    Sons.photo();
    o.eclair(0.5);
    o.secoue(0.006);
  };
  const onde = (x: number, y: number) => {
    (ondes++ % 2 ? U.o2 : U.o1).value.set(x, y, 0);
    Sons.cartes();
  };
  const derniere = () => {
    while (prises < NB) photo();
    eclaire(1, 1);
    eclairs.visible = false;
    appareil.position.set(0, 0, RECUL);
    o.rend.setRenderTarget(grande);
    o.rend.render(st, appareil);
    o.rend.setRenderTarget(null);
    mural = age;
    st.visible = false;
    mur.visible = true;
    for (const x of tirages) {
      x.m.visible = false;
      x.age = 9;
    }
    Sons.photo();
    o.eclair(0.75);
  };
  return {
    g,
    fini: () => la > 1.1,
    dire(m) {
      dit = m;
      rit(lui);
      if (m.mots) U.m.value = motsDuMur(m.mots, o.a, o.lettres.bd);
      onde(0, -0.35);
    },
    touche(p) {
      if (!mural) return flash(p.x, p.y);
      if (la < 0.1) return;
      doigt = true;
      U.F.value.set(p.x, p.y, U.F.value.z);
      onde(p.x, p.y);
    },
    bouge(p) {
      if (!mural) return;
      U.F.value.x = p.x;
      U.F.value.y = p.y;
    },
    lache: () => void (doigt = false),
    anime(t, dt) {
      age = t;
      U.T.value = eclairs.material.uniforms.T.value = t;
      if (!mural) {
        if (t > prochaine && prises < NB) {
          prochaine = t + 0.27;
          photo();
        }
        if (auto < FLASHS.length && t > FLASHS[auto][0]) {
          const [, x, y] = FLASHS[auto++];
          if (t - dernier > 0.6) flash(x, y);
        }
        if (t > 5 && t - dernier > 0.55) derniere();
        if (t - dernier > 0.2) lumiere *= Math.pow(0.2, dt);
        eclat *= Math.pow(0.0004, dt);
        if (!mural) eclaire(lumiere, cote);
        eclairs.material.uniforms.f.value.z = eclat * 1.5;
        k.rotation.z = Math.sin(t * 0.8) * 0.012;
      }
      for (const x of tirages) {
        if (x.age > 3) continue;
        const q = (x.age += dt);
        const e = 1 - Math.exp(-q * 5);
        x.m.scale.setScalar(mele(1.35, 0.36, e));
        x.m.position.set(x.cote * (0.08 + 0.16 * e + q * 0.12), 0.1 + q * 0.62 - q * q * 0.95, 0.25 + q * 0.35);
        x.m.rotation.set(q * 0.55 * x.tour, x.cote * q * 1.5 * x.tour, -x.cote * (0.1 + q * 0.5));
        x.m.material.uniforms.b.value = 0.25 * Math.sin(q * 5);
        x.m.visible = q < 1.9 && !mural;
      }
      if (mural) {
        const q = t - mural;
        const e = lisse(0.55, 3.7, q);
        if (q > 0.45 && !recule) {
          recule = true;
          Sons.plonge();
        }
        const S = Math.pow(DEPART, 1 - e);
        mur.scale.set(S, S, 1);
        mur.position.y = -PLUS_HAUT * HAUT * (S - e);
        U.K.value = 0.88 * lisse(0.45, 0.95, e);
        if (e >= 1) {
          if (!la) {
            Sons.etoile();
            onde(0, 0.24);
          }
          la += dt;
          if (!dit && !doigt && la > 5) {
            la = 1.2;
            onde(au(-0.3, 0.3), au(-0.5, 0.6));
          }
          g.rotation.set(Math.sin(la * 0.5) * 0.05, Math.sin(la * 0.7) * 0.1, 0);
        }
      }
      U.o1.value.z += dt;
      U.o2.value.z += dt;
      U.F.value.z += ((doigt ? 1 : 0) - U.F.value.z) * Math.min(1, dt * 8);
      U.vo.value = o.parle() ? o.force() : 0;
      if (dit?.mots) U.W.value = Math.min(1, U.W.value + dt / 1.3);
    },
    arreter() {
      petites.dispose();
      grande.dispose();
    },
  };
}
