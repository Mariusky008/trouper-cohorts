// Fait par outils/presentation/traduire.mjs : ne pas modifier ici.
// Les moments à vivre : la buée, le café, les fleurs, les bougies, la balade, la soirée, les lucioles.
// Le moteur vient de la maquette « Attentions à vivre » ; ici on n’en joue qu’un à la fois, chez celle qui le reçoit.
const VIVRE = (() => {
// Le décor, les Mini-moi, le son. Tout est rangé dans S.
const S = { W: 0, H: 0, cote: 'E', calme: matchMedia('(prefers-reduced-motion:reduce)').matches };
const $ = (i) => document.getElementById('v-' + i);
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hasard = (a, b) => a + Math.random() * (b - a);

/* ───── les images : passées par fetch, pour que WebGL ait le droit de les lire ───── */
const lues = {};
const image = (n) => (lues[n] ??= (async () => {
  const im = new Image();
  try { im.src = URL.createObjectURL(await (await fetch('img/' + n)).blob()); } catch { im.src = 'img/' + n; }
  await im.decode().catch(() => {});
  return im;
})());

const NUIT = 'brightness(.5) saturate(.6) hue-rotate(190deg)';
const DECORS = {
  rue: { i: 'detective.jpg', m: 'detective-muret.webp', sol: '#21170f', lum: 'brightness(.92) sepia(.1)' },
  plage: { i: 'plage.jpg', m: 'plage-muret.webp', sol: '#15141b', lum: 'brightness(.95)' },
  pont: { i: 'normal.jpg', m: 'normal-muret.webp', sol: '#4a3038', lum: 'sepia(.15)' },
  pluie: { i: 'ange.jpg', sol: '#1b2440', v: 'linear-gradient(#18213ceb,#3a4665d9)', g: ['#18213ceb', '#3a4665d9'], t2: 'rgba(24,30,52,.5)', nu: 'brightness(.62) saturate(.5)', lum: 'brightness(1.05) saturate(.9)' },
  splendide: { i: 'ange.jpg', sol: '#8a4630', v: 'radial-gradient(circle at 50% calc(100% - max(46cqh,42.5cqw)),#fffbe6 0 4%,#ffe39af0 6%,#ffc06ab0 14%,#ff9a5a5c 34%,#ff8a6a00 62%),linear-gradient(#2f7fdc4d,#ffa86a33 50%,#ff7f5a66)', g: ['#2f7fdc4d', '#ff9f6a55'], soleil: 1, t2: 'rgba(255,170,90,.12)', nu: 'sepia(.25) saturate(1.5) hue-rotate(-14deg) brightness(1.04)', lum: 'sepia(.1) saturate(1.15) brightness(1.05)' },
  aube: { i: 'ange.jpg', sol: '#5a2743', v: 'linear-gradient(#3d2a7899,#e0637f8c 45%,#ffb05a66)', nu: 'sepia(.35) saturate(1.6) hue-rotate(-18deg)', lum: 'sepia(.15) saturate(1.2) brightness(1.05)' },
  toit: { i: 'toit.jpg', m: 'toit-muret.webp', sol: '#16202e', lum: 'brightness(.95)' },
  ville: { i: 'heros.jpg', m: 'heros-muret.webp', sol: '#101528', lum: 'sepia(.12)' },
  soiree: { i: 'rooftop.webp', t: [720, 1290], m: 'showman-muret.webp', sol: '#1c0a08', lum: 'brightness(1)' },
  nuit: { i: 'ange.jpg', sol: '#0d1038', v: 'linear-gradient(#04061af7,#0b1038ee 55%,#2a2f78cc)', nu: NUIT, lum: 'brightness(.8) saturate(.85)' },
};
// largeur, hauteur, milieu du corps et genoux de chaque Mini-moi filmé, en pixels de son image
const CORPS = { 'elodie-fatigue': [360, 318, 180, 214], 'elodie-ange': [360, 318, 180, 214], 'elodie-demon': [238, 300, 116, 206], 'kilian-ange': [360, 320, 180, 222], 'kilian-demon': [250, 306, 126, 208] };

function places(nom, role) {
  const { W, H } = S, c = DECORS[nom], y0 = H * .78, l = Math.min(W, H * 1.12), E = l * .5 / 360, r = { E }; S.U = Math.min(W, H * .8);
  const h = c.m ? y0 : H, [iw, ih] = c.t ?? [780, 720], z = Math.max(W / iw, h / ih); r.ciel = [(W - iw * z) / 2, (h - ih * z) * (c.t ? .42 : 1), iw * z, ih * z];
  const m = Math.max(W / 780, H * .222 / 230), n = l * 1.02; r.siege = c.m ? [(W - 780 * m) / 2, H * .778, 780 * m, 230 * m] : [(W - n) / 2, H * .97 - n * .439, n, n * .439];
  ['g', 'd'].forEach((k, i) => {
    const q = !i && S.att?.tete?.() || `${i ? 'kilian' : 'elodie'}-${role}`, [w, h, cx, ge] = CORPS[q], x = W / 2 + (i ? 1 : -1) * .235 * l;
    r[k] = { q, x, haut: y0 - ge * E, r: [x - cx * E, y0 - ge * E, w * E, h * E] };
  });
  return r;
}
const met = (el, [x, y, w, h]) => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; };
const source = async (el, n) => { el.dataset.n = n; const im = await image(n); if (el.dataset.n === n) el.src = im.src; };

function decor(nom, role) {
  S.decor = nom; S.role = role;
  const c = DECORS[nom], p = S.p = places(nom, role);
  $('tel').style.background = c.sol;
  source($('ciel'), c.i); met($('ciel'), p.ciel);
  $('voile').style.background = c.v ?? 'none';
  source($('siege'), c.m ?? 'nuage.webp'); met($('siege'), p.siege); $('siege').style.filter = c.nu ?? 'none';
  for (const k of ['g', 'd']) {
    const el = $(k); source(el, p[k].q + (S.calme ? '' : '-calme') + '.webp'); met(el, p[k].r);
    el.style.filter = `${c.lum} drop-shadow(0 4px 4px #0006)`;
    el.alt = `El Mini-moi ${p[k].q.startsWith('elodie') ? 'de Élodie' : 'de Kilian'}`;
    const b = $('b' + k); b.classList.remove('la'); b.style.left = p[k].x + 'px'; b.style.bottom = S.H - p[k].haut + 6 + 'px';
  }
}
/** Le même endroit, dans une autre lumière, posé par-dessus : il se découvre en cercle. */
function decorChaud(nom) {
  const c = DECORS[nom], p = S.p, h = $('chaud'), q = (s) => h.querySelector(s);
  source(q('.c'), c.i); met(q('.c'), p.ciel); q('.v').style.background = c.v;
  source(q('.s'), 'nuage.webp'); met(q('.s'), p.siege); q('.s').style.filter = c.nu;
  for (const k of ['g', 'd']) { const el = q('.m' + k); source(el, p[k].q + (S.calme ? '' : '-calme') + '.webp'); met(el, p[k].r); el.style.filter = `${c.lum} drop-shadow(0 4px 4px #0006)`; }
}
const cercle = (x, y, r) => { $('chaud').style.clipPath = `circle(${r}px at ${x}px ${y}px)`; };

/** Une bulle ne sort jamais du téléphone. */
const tient = (b, x) => { const l = b.offsetWidth / 2 + 10; b.style.left = borne(x, l, Math.max(l, S.W - l)) + 'px'; };
/** Un Mini-moi parle : son geste filmé, une fois, et sa bulle. */
function dit(k, texte) {
  const b = $('b' + k), q = S.p[k].q, n = q + '-parle.webp', t = S.tour;
  b.textContent = texte; tient(b, S.p[k].x); const ou = $(k).getBoundingClientRect(); LETTRES(b, texte, ou.left + ou.width / 2, ou.top + ou.height * .32); b.classList.add('la'); bruit('pop', .4);
  if (S.calme) return;
  const els = [$(k), $('chaud').querySelector('.m' + k)];
  els.forEach((el) => source(el, n));
  setTimeout(() => { if (t === S.tour) els.forEach((el) => source(el, q + '-calme.webp')); }, 2850);
}
/** La scène en une seule image (sans mouvement) : ce que la vitre déforme et floute. */
async function photo() {
  const { W, H, p } = S, c = DECORS[S.decor], t = document.createElement('canvas'), x = t.getContext('2d');
  const l = await Promise.all([c.i, c.m ?? 'nuage.webp', p.g.q + '.webp', p.d.q + '.webp'].map(image));
  t.width = W; t.height = H; x.fillStyle = c.sol; x.fillRect(0, 0, W, H); x.drawImage(l[0], ...p.ciel);
  if (c.g) { const g = x.createLinearGradient(0, 0, 0, H); c.g.forEach((v, i) => g.addColorStop(i, v)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  if (c.soleil) { const y = H - Math.max(H * .46, W * .425), g = x.createRadialGradient(W / 2, y, 0, W / 2, y, W * .7); [[0, '#fffbe6'], [.08, '#ffe39af0'], [.25, '#ffc06ab0'], [1, '#ff9a5a00']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  [p.siege, p.g.r, p.d.r].forEach((r, i) => {
    const n = document.createElement('canvas'), y = n.getContext('2d'); n.width = Math.max(1, r[2]); n.height = Math.max(1, r[3]); y.drawImage(l[i + 1], 0, 0, n.width, n.height);
    if (c.t2 && !i) { y.globalCompositeOperation = 'source-atop'; y.fillStyle = c.t2; y.fillRect(0, 0, n.width, n.height); } x.drawImage(n, r[0], r[1]);
  });
  return t;
}
/** Un flou sans « filter » (Safari ne l'a pas sur un canvas) : on rétrécit, puis on agrandit, par étapes. */
function flou(src, fois) {
  let c = src; const tailles = [];
  for (let i = 0; i <= fois; i++) tailles.push([Math.max(2, src.width >> i), Math.max(2, src.height >> i)]);
  for (const [w, h] of [...tailles.slice(1), ...tailles.slice(1, -1).reverse()]) {
    const n = document.createElement('canvas'); n.width = w; n.height = h; const x = n.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.globalAlpha = 1; x.drawImage(c, 0, 0, w, h);
    x.globalAlpha = .25; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(c, a, b, w, h);
    c = n;
  }
  return c;
}

/* ───── le son ───── */
let ctx, sortie; const souffles = {};
function reveille() {
  SON.reveille(); if (ctx) return; ctx = SON.ctx; sortie = SON.sortie;
  S.oreille = ctx.createAnalyser(); S.oreille.fftSize = 256; const g = ctx.createGain(); g.gain.value = .5; S.oreille.connect(g).connect(sortie);
  if (S.ambiance) souffle(...S.ambiance);
}
const charge = (n) => SON.charge(n);
async function bruit(n, vol) {
  if (!ctx) return; const b = await charge(n); if (!b) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(sortie); s.start();
}
/** Un bruit continu (pluie, vent, doigt sur la vitre), dont on règle la force. */
function souffle(nom, freq, force, q = .5) {
  if (!ctx) return;
  let v = souffles[nom];
  if (!v) {
    const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (nom === 'pluie' && Math.random() > .004 ? .32 : 1);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; s.loop = true; f.type = 'bandpass'; g.gain.value = 0; s.connect(f).connect(g).connect(sortie); s.start(); v = souffles[nom] = { f, g };
  }
  v.f.Q.value = q; v.f.frequency.setTargetAtTime(freq, ctx.currentTime, .08); v.g.gain.setTargetAtTime(force, ctx.currentTime, .1);
}
function note(freq, vol = .05, dure = 1.4, type = 'sine') {
  if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dure);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + dure);
}
function coeur(vol) {
  if (!ctx) return;
  for (const [d, f] of [[0, 62], [.17, 50]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d;
    o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .09);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .26);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + .3);
  }
}

/* ───── WebGL : un rectangle plein écran et un dessin par lumière ───── */
const GL = $('gl').getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
const progs = {};
function programme(nom, frag) {
  if (!GL || progs[nom]) return progs[nom];
  const p = GL.createProgram();
  for (const [t, s] of [[GL.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}'], [GL.FRAGMENT_SHADER, 'precision highp float;varying vec2 u;' + frag]]) {
    const o = GL.createShader(t); GL.shaderSource(o, s); GL.compileShader(o);
    if (!GL.getShaderParameter(o, GL.COMPILE_STATUS)) console.error(nom, GL.getShaderInfoLog(o));
    GL.attachShader(p, o);
  }
  GL.linkProgram(p);
  GL.bindBuffer(GL.ARRAY_BUFFER, GL.createBuffer()); GL.bufferData(GL.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), GL.STATIC_DRAW);
  return (progs[nom] = { p, u: {}, t: {} });
}
function texture(g, i, src) {
  if (!GL) return; GL.activeTexture(GL.TEXTURE0 + i);
  if (!g.t[i]) { g.t[i] = GL.createTexture(); }
  GL.bindTexture(GL.TEXTURE_2D, g.t[i]);
  for (const [k, v] of [[GL.TEXTURE_WRAP_S, GL.CLAMP_TO_EDGE], [GL.TEXTURE_WRAP_T, GL.CLAMP_TO_EDGE], [GL.TEXTURE_MIN_FILTER, GL.LINEAR], [GL.TEXTURE_MAG_FILTER, GL.LINEAR]]) GL.texParameteri(GL.TEXTURE_2D, k, v);
  GL.texImage2D(GL.TEXTURE_2D, 0, GL.RGBA, GL.RGBA, GL.UNSIGNED_BYTE, src);
}
function peint(g, vals, w = GL?.canvas.width, h = GL?.canvas.height) {
  if (!GL) return; GL.viewport(0, 0, w, h); GL.useProgram(g.p);
  const a = GL.getAttribLocation(g.p, 'p'); GL.enableVertexAttribArray(a); GL.vertexAttribPointer(a, 2, GL.FLOAT, false, 0, 0);
  for (const [k, v] of Object.entries(vals)) { const l = (g.u[k] ??= GL.getUniformLocation(g.p, k)); Array.isArray(v) ? GL[`uniform${v.length}f`](l, ...v) : k[0] === 'T' ? GL.uniform1i(l, v) : GL.uniform1f(l, v); }
  GL.drawArrays(GL.TRIANGLES, 0, 3);
}
const vide = () => { if (GL) { GL.clearColor(0, 0, 0, 0); GL.clear(GL.COLOR_BUFFER_BIT); } };
const toile = (w = S.W, h = S.H) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
/** Les points d'un texte manuscrit, en vrac, pour que des lucioles ou des graines l'écrivent. */
function pointsDuTexte(texte, n, cy, police = 'Caveat', taille = .3) {
  const { W, H } = S, c = toile(), x = c.getContext('2d'), mots = texte.trim().split(/\s+/); let l = [''];
  let t = W * taille; const f = () => { x.font = `700 ${t}px ${police},cursive`; };
  f(); for (const m of mots) { const e = (l[l.length - 1] + ' ' + m).trim(); x.measureText(e).width > W * .84 && l[l.length - 1] ? l.push(m) : (l[l.length - 1] = e); }
  const large = Math.max(...l.map((v) => x.measureText(v).width)); t *= Math.min(1, W * .86 / large, H * .42 / (l.length * t * .82)); f();
  x.textAlign = 'center'; x.textBaseline = 'middle'; l.forEach((v, i) => x.fillText(v, W / 2, cy + (i - (l.length - 1) / 2) * t * .82));
  const d = x.getImageData(0, 0, W, H).data, pts = [];
  for (let b = 0; b < H; b += 2) for (let a = 0; a < W; a += 2) if (d[(b * (W | 0) + a) * 4 + 3] > 128) pts.push([a, b]);
  // des points bien écartés les uns des autres : on prend le plus loin de ceux qu'on a, parmi quelques-uns
  const r = []; for (let i = 0; i < n && pts.length; i++) { let m, md = -1; for (let k = 0; k < 9; k++) { const q = pts[Math.random() * pts.length | 0]; let dm = 1e9; for (const o of r) { const e = (o[0] - q[0]) ** 2 + (o[1] - q[1]) ** 2; if (e < dm) dm = e; } if (dm > md) { md = dm; m = q; } } r.push(m); }
  return r;
}
// Les cinq attentions. Chacune : commence(), image(x, t, dt), bas/bouge/leve(p). S.cote dit chez qui on est.
const A = {};
const fini = (texte) => { if (S.fini || S.cote !== 'E') return; S.fini = true; dit('g', texte); S.apres(); };

/* ═════ La buée ═════ */
A.buee = {
  nom: 'El vaho', decor: 'pluie', role: 'ange', tete() { return this.beau ? '' : 'elodie-fatigue'; },
  quoi: 'Kilian écrit du bout du doigt sur une vitre embuée. Élodie voit une lueur, des mots qui coulent, puis elle essuie : il est là, derrière, sous la pluie.',
  appli: 'Dans l’appli, la buée revient doucement : ils peuvent se réécrire dessus toute la soirée.',
  aideK: 'Écris sur la vitre avec ton doigt', aideE: '',
  recu: 'Kilian a laissé quelque chose sur ta vitre',
  gomme: true,
  async commence() {
    this.pret = false; this.beau = 0; this.passe = 0; decor('pluie', 'ange'); $('gl').classList.add('devant'); $('gl').style.opacity = 0;
    this.g = programme('buee', `
      uniform sampler2D Tnet,Tflou,Tmain,Tgout;uniform vec2 R;uniform float air;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      vec3 perles(vec2 q,float c){vec2 i=floor(q/c),f=fract(q/c)-.5;vec2 o=(vec2(h(i),h(i+7.3))-.5)*.5;float r=.12+.3*h(i+3.1);vec2 d=(f-o)/r;float l=dot(d,d);return l<1.&&h(i+9.)>.35?vec3(d,sqrt(1.-l)):vec3(0);}
      void main(){
        vec2 px=1./R;vec2 q=u*R;
        float m=texture2D(Tmain,u).r;
        float ouvert=smoothstep(.18,.72,m+.12*(n(q*.22)-.5)+air*1.25*(.6+.8*n(q*.012)));
        vec4 g=texture2D(Tgout,u);
        vec2 gr=vec2(texture2D(Tgout,u+vec2(px.x*2.,0)).r-texture2D(Tgout,u-vec2(px.x*2.,0)).r,texture2D(Tgout,u+vec2(0,px.y*2.)).r-texture2D(Tgout,u-vec2(0,px.y*2.)).r);
        vec2 gm=vec2(texture2D(Tmain,u+vec2(px.x*3.,0)).r-texture2D(Tmain,u-vec2(px.x*3.,0)).r,texture2D(Tmain,u+vec2(0,px.y*3.)).r-texture2D(Tmain,u-vec2(0,px.y*3.)).r);
        vec3 fl=texture2D(Tflou,u+(vec2(n(q*.09),n(q*.09+40.))-.5)*.02).rgb;
        float ep=.8+.32*n(q*.015)+.16*n(q*.07);
        vec3 bu=fl*(1.02)+vec3(.30,.31,.33)*.42*ep*(.45+dot(fl,vec3(.6)))+vec3(.025,.03,.04);
        bu*=.955+.09*h(floor(q*1.4));
        vec3 b=perles(q,5.5);if(b.z>0.)bu=mix(bu,texture2D(Tnet,u-b.xy*.05).rgb*.75+fl*.4+pow(max(0.,dot(b,normalize(vec3(-.5,-.7,.6)))),14.)*.35,.38);
        vec3 net=texture2D(Tnet,u+gm*.05).rgb;
        float bord=smoothstep(.05,.5,length(gm));
        vec3 co=mix(bu,net+bord*.10*max(0.,-gm.y*2.),ouvert);
        float a=mix(1.,bord*.85,ouvert);
        float go=smoothstep(.32,.5,g.r)*(1.-air*.0);
        vec2 nn=-gr*1.5;
        vec3 e=texture2D(Tnet,clamp(vec2(u.x,u.y)+nn*.32,0.,1.)).rgb*(.72+.6*clamp(nn.y+.5,0.,1.));
        e+=pow(max(0.,dot(normalize(vec3(nn*2.2,1.)),normalize(vec3(-.45,-.65,.62)))),26.)*.85;
        co=mix(co,e,go);a=max(a,go);
        gl_FragColor=vec4(co*a,a);}`);
    const net = await photo(); if (S.att !== this) return;
    texture(this.g, 0, net); this.f0 = flou(net, 4); texture(this.g, 1, this.f0); this.pret2 = false; this.attend = 0;
    const { W, H } = S; this.main = toile(W | 0, H | 0); this.mx = this.main.getContext('2d', { willReadFrequently: true });
    this.gout = toile(W | 0, H | 0); this.gx = this.gout.getContext('2d');
    this.mx.fillStyle = '#000'; this.mx.fillRect(0, 0, W, H);
    this.gouttes = []; this.air = 0; this.essuie = false; this.part = 0; this.ecrit = 0;
    for (let i = 0; i < 26; i++) this.gouttes.push({ x: hasard(0, W), y: hasard(0, H * .95), r: hasard(1.6, 4.2), v: 0, s: hasard(0, 1) });
    this.pt = toile(16, 30); this.ptx = this.pt.getContext('2d', { willReadFrequently: true });
    if (S.cote === 'E' && this.garde && this.garde.width === this.main.width) this.mx.drawImage(this.garde, 0, 0);
    else { await document.fonts.load('700 80px Caveat').catch(() => {}); if (S.att !== this) return; this.tout = this.lettres(); this.ecrit = .001; }
    this.libre = this.garde ? 1 : 0; this.pret = true;
  },
  lettres() { // un mot, petit, et un cœur
    const { W, H } = S, c = toile(W | 0, H | 0), x = c.getContext('2d'), T = Math.min(W * .175, H * .2); x.fillStyle = x.strokeStyle = '#f00'; x.textAlign = 'center'; x.lineJoin = x.lineCap = 'round';
    x.font = `700 ${T}px Caveat,cursive`; x.lineWidth = T * .012; x.translate(W / 2 - T * .3, H * .31); x.rotate(-.05); x.fillText(this.mots ?? 'todo irá bien', 0, 0); x.strokeText(this.mots ?? 'todo irá bien', 0, 0);
    const X = x.measureText(this.mots ?? 'todo irá bien').width / 2 + T * .5, k = T * .3; x.lineWidth = T * .1; x.beginPath(); x.moveTo(X, k * .3); x.bezierCurveTo(X - k * 1.5, -k * .8, X - k * .7, -k * 1.9, X, -k * .9); x.bezierCurveTo(X + k * .7, -k * 1.9, X + k * 1.5, -k * .8, X, k * .3); x.stroke();
    return c;
  },
  /** Derrière la buée, le temps change : elle se dore. */
  async soleil() {
    const tour = S.tour, avant = this.f0; this.beau = 1; decor('splendide', 'ange'); const net = await photo(); if (tour !== S.tour) return; const f = flou(net, 4), y = f.getContext('2d'); y.globalAlpha = 1; y.fillStyle = 'rgba(150,62,58,.5)'; y.fillRect(0, 0, f.width, f.height); texture(this.g, 0, net);
    for (let i = 1; i <= 14; i++) { setTimeout(() => { if (tour !== S.tour) return; const c = toile(S.W | 0, S.H | 0), x = c.getContext('2d'); x.drawImage(avant, 0, 0, c.width, c.height); x.globalAlpha = i / 14; x.drawImage(f, 0, 0, c.width, c.height); texture(this.g, 1, c); }, i * 130); }
    this.pret2 = true;
  },
  coule(n) { // des gouttes partent du bas des traits
    const { W, H } = S, d = this.mx.getImageData(0, 0, this.main.width, this.main.height).data, w = this.main.width;
    for (let i = 0; i < n * 40 && n > 0; i++) { const x = hasard(0, w) | 0, y = hasard(H * .1, H * .45) | 0; if (d[(y * w + x) * 4] > 180 && d[((y + 7) * w + x) * 4] < 60) { this.gouttes.push({ x, y: y + 3, r: hasard(2.6, 4.6), v: hasard(4, 26), s: hasard(0, 1), pousse: 1 }); n--; } }
  },
  brosse(p, r) {
    const x = this.mx, a = this.der ?? p, d = Math.hypot(p.x - a.x, p.y - a.y), n = Math.max(1, d / (r * .22) | 0);
    for (let i = 1; i <= n; i++) {
      const X = a.x + (p.x - a.x) * i / n, Y = a.y + (p.y - a.y) * i / n, g = x.createRadialGradient(X, Y, r * .35, X, Y, r);
      g.addColorStop(0, 'rgba(255,0,0,1)'); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2);
      for (const o of this.gouttes) if (Math.hypot(o.x - X, o.y - Y) < r * .7) o.r = 0;
    }
    this.der = p; souffle('vitre', 700 + Math.min(1500, d * 60), Math.min(.09, .02 + d * .004), 3);
  },
  bas(p) { if (S.cote === 'E' || !this.pret || !this.pret2) return; if (S.cote === 'K' && !this.libre) { this.efface(); } this.der = null; this.tient = true; this.bouge(p); },
  bouge(p) { if (this.tient && !this.essuie) this.brosse(p, S.cote === 'K' ? S.W * .034 : S.W * .14); },
  leve() { if (!this.tient) return; this.tient = false; souffle('vitre', 700, 0); this.coule(S.cote === 'K' ? 1 : 2); if (S.cote === 'K') { this.garde = toile(this.main.width, this.main.height); this.garde.getContext('2d').drawImage(this.main, 0, 0); } },
  efface() { this.libre = 1; this.ecrit = 0; this.garde = null; this.mx.fillStyle = '#000'; this.mx.fillRect(0, 0, S.W, S.H); this.gouttes = this.gouttes.filter((o) => !o.pousse); },
  image(x, t, dt) {
    if (!this.pret) return; const { W, H } = S;
    if (this.passe < 1) { this.passe = Math.min(1, this.passe + dt / 1.8); $('gl').style.opacity = this.passe; pluie(x, t, 60, .5 * (1 - this.passe), null); }
    if (this.pret2 && !this.tient && !this.essuie && (this.attend += dt) > 3) { this.essuie = true; fini('Ya estoy mejor.'); }
    if (this.passe === 1 && this.ecrit > 0 && this.ecrit < 1) { // la phrase s'écrit, ligne après ligne
      this.ecrit = Math.min(1, this.ecrit + dt / 2.6); const m = this.mx; m.fillStyle = '#000'; m.fillRect(0, 0, W, H); m.save(); m.beginPath(); m.rect(0, 0, W * (.08 + .9 * this.ecrit), H); m.clip(); m.drawImage(this.tout, 0, 0); m.restore(); if (this.ecrit === 1) { this.coule(3); setTimeout(() => S.att === this && this.soleil(), 1700); }
    }
    const g = this.gx; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    this.gouttes = this.gouttes.filter((o) => o.r > .6 && o.y < H + 10);
    for (const o of this.gouttes) {
      if (o.v) { const v = o.v * (.35 + 1.4 * Math.max(0, Math.sin(t * 1.3 + o.s * 9))); o.y += v * dt; o.x += Math.sin(o.y * .06 + o.s * 9) * .12; o.r -= dt * .05;
        const m = this.mx, l = o.r * .8; const k = m.createRadialGradient(o.x, o.y, 0, o.x, o.y, l + 1.5); k.addColorStop(0, '#f00'); k.addColorStop(1, '#f000'); m.fillStyle = k; m.fillRect(o.x - l - 2, o.y - l - 2, l * 2 + 4, l * 2 + 4); }
      const R = o.r * 1.9, k = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, R); k.addColorStop(0, '#f00'); k.addColorStop(.45, 'rgba(255,0,0,.62)'); k.addColorStop(1, '#f000'); g.fillStyle = k; g.fillRect(o.x - R, o.y - R, R * 2, R * 2.2);
    }
    if (S.cote === 'E' && !this.essuie && (this.part += dt) > .3) {
      this.part = 0; this.ptx.drawImage(this.main, 0, 0, 16, 30); const d = this.ptx.getImageData(0, 0, 16, 24).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i];
      if (s / (d.length / 4) / 255 > .42) { this.essuie = true; this.tient = false; souffle('vitre', 700, 0); [523, 659, 784].forEach((f, i) => setTimeout(note, i * 110, f, .05, 2)); fini('Ya estoy mejor.'); }
    }
    if (this.essuie) this.air = Math.min(1, this.air + dt / 2.4);
    texture(this.g, 2, this.main); texture(this.g, 3, this.gout);
    peint(this.g, { Tnet: 0, Tflou: 1, Tmain: 2, Tgout: 3, R: [W, H], air: this.air });
  },
};
function pluie(x, t, n, a, trou) {
  x.strokeStyle = `rgba(205,222,255,${a})`; x.lineWidth = 1.2; x.beginPath();
  for (let i = 0; i < n; i++) { const v = .7 + (i * 37 % 60) / 100, y = ((i * .618 % 1 + t * v * 1.4) % 1.1) * S.H * .8, X = ((i * .381 + 1 - y / S.H * .1) % 1) * S.W; if (trou && Math.hypot(X - trou.x, y - trou.y) < trou.r) continue; x.moveTo(X, y); x.lineTo(X - 2.5, y + 17 * v); }
  x.stroke();
}

/* ═════ Les lucioles ═════ */
const lueur = (r, coul) => { const c = toile(r * 2, r * 2), x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r); coul.forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c; };
const HALO = lueur(32, [[0, '#ffffe6'], [.07, '#fff3a0'], [.16, '#e9e05699'], [.4, '#b8c83a2e'], [1, '#90b02000']]);
const TROU = lueur(64, [[0, '#000f'], [.4, '#0008'], [1, '#0000']]);
A.lucioles = {
  nom: 'Las luciérnagas', decor: 'plage', role: 'demon',
  quoi: 'Kilian trace un mot ou un dessin dans la nuit, les lucioles viennent s’y poser. Chez Élodie il fait noir. Elle pose le doigt, elles accourent, éclairent leurs visages, puis écrivent ce qu’il a tracé.',
  appli: 'Dans l’appli, elles restent là toute la nuit et se dispersent quand on les frôle.',
  aideK: 'Dessine dans la nuit, elles suivent ton doigt', aideE: 'Ponga el dedo y espérelas',
  recu: 'Il fait nuit. Quelqu’un t’attend.', gomme: true,
  commence() {
    const { W, H } = S; this.b = []; this.touche = 0; this.forme = S.cote === 'K'; this.der = null; this.p = null; this.sons = 0; this.age = 0;
    for (let i = 0; i < 260; i++) this.b.push({ x: hasard(0, W), y: hasard(H * .08, H * .75), vx: 0, vy: 0, a: hasard(0, 6), f: hasard(1.5, 4), s: hasard(.55, 1.15), d: Math.random() });
    const vise = () => { if (S.att === this) this.cibles(); };
    this.cibles(); document.fonts.load('700 80px Caveat').then(vise).catch(() => {});
  },
  cibles() {
    const n = this.b.length; let l;
    if (this.trait?.length > 3) { const r = this.trait; l = this.b.map((_, i) => { const p = r[(i / n * r.length) | 0]; return [p[0] * S.W + hasard(-2.5, 2.5), p[1] * S.H + hasard(-2.5, 2.5)]; }); }
    else l = pointsDuTexte('ose', n, S.H * .24, 'Caveat', Math.min(.62, .36 * S.H / S.W));
    this.b.forEach((o, i) => { o.c = l[i]; });
  },
  efface() { this.trait = []; this.b.forEach((o) => { o.c = null; }); },
  bas(p) { if (S.cote === 'K') { if (!this.libre) { this.efface(); this.libre = 1; } this.der = p; } this.p = p; },
  bouge(p) {
    if (!this.p) return; this.p = p;
    if (S.cote === 'K') { const d = Math.hypot(p.x - this.der.x, p.y - this.der.y), n = d / 3 | 0; if (n < 1) return; for (let i = 1; i <= n; i++) this.trait.push([(this.der.x + (p.x - this.der.x) * i / n) / S.W, (this.der.y + (p.y - this.der.y) * i / n) / S.H]); this.der = p; this.cibles(); }
  },
  leve() { this.p = null; },
  image(x, t, dt) {
    const { W, H } = S, p = this.p; dt = Math.min(dt, .04); this.age += dt;
    if (S.cote === 'E' && p && !this.forme) { this.touche += dt; if (this.touche > 2.4) { this.forme = true; this.depuis = this.age; [392, 494, 587, 784, 988].forEach((f, i) => setTimeout(note, i * 170, f, .045, 2.4)); setTimeout(() => S.att === this && fini(this.trait?.length > 3 ? '¿Eso es para mí?' : 'Entonces me atrevo.'), 2300); } }
    if (p && !this.forme && t - this.sons > .24) { this.sons = t; note([587, 659, 784, 880, 988, 1175][Math.random() * 6 | 0], .022, 1.2); }
    x.fillStyle = 'rgba(4,7,22,.66)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out';
    let pres = 0;
    for (let i = 0; i < this.b.length; i++) {
      const o = this.b[i], va = this.forme && o.c && (S.cote === 'K' || this.age - this.depuis > o.d * 1.3);
      let ax = Math.sin(t * .7 * o.f * .4 + o.a) * 26, ay = Math.cos(t * .6 * o.f * .4 + o.a * 2) * 22;
      if (va) { const k = 14; ax = (o.c[0] - o.x) * k + ax * .5; ay = (o.c[1] - o.y) * k + ay * .5; if (S.cote === 'E' && p) { const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) + 1; if (d < 70) { ax += dx / d * 2600; ay += dy / d * 2600; } } o.vx *= 1 - 5.5 * dt; o.vy *= 1 - 5.5 * dt; }
      else if (p && (S.cote === 'E' || !o.c)) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) + 1, l = 26 + o.d * 74, k = (d - l) * 3.2; ax += dx / d * k - dy / d * 130; ay += dy / d * k + dx / d * 130; o.vx *= 1 - 2.4 * dt; o.vy *= 1 - 2.4 * dt; if (d < 130) pres++; }
      else { if (o.x < 0) ax += 90; if (o.x > W) ax -= 90; if (o.y < H * .06) ay += 90; if (o.y > H * .78) ay -= 90; o.vx *= 1 - 1.2 * dt; o.vy *= 1 - 1.2 * dt; }
      o.vx += ax * dt; o.vy += ay * dt; o.x += o.vx * dt; o.y += o.vy * dt;
      o.l = va ? .72 + .28 * Math.sin(t * o.f + o.a) : borne(.25 + .75 * Math.sin(t * o.f * .7 + o.a), .06, 1);
      if (i % 5 === 0) { const r = W * .42; x.globalAlpha = .3 * o.l; x.drawImage(TROU, o.x - r, o.y - r, r * 2, r * 2); }
    }
    // leur lumière arrive sur les visages
    this.jour = (this.jour ?? 0) + ((this.forme ? 1 : borne(pres / 160)) - (this.jour ?? 0)) * dt * 1.5;
    for (const k of ['g', 'd']) { const q = W * .34; x.globalAlpha = .95 * this.jour; x.drawImage(TROU, S.p[k].x - q, S.p[k].haut + W * .12 - q, q * 2, q * 2); }
    x.globalCompositeOperation = 'lighter';
    for (const o of this.b) { const r = 11 * o.s * (W / 360); x.globalAlpha = o.l; x.drawImage(HALO, o.x - r, o.y - r, r * 2, r * 2); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  },
};

/* ═════ Le souffle ═════ */
const GRAINE = (() => { // une vraie aigrette : la graine, sa tige, une couronne de filaments
  const c = toile(120, 150), x = c.getContext('2d'); x.lineCap = 'round'; x.translate(60, 146);
  x.strokeStyle = '#fff6e4b0'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(3, -40, 0, -84); x.stroke();
  x.fillStyle = '#6a4a2c'; x.beginPath(); x.ellipse(0, -5, 2.8, 8, 0, 0, 7); x.fill();
  for (let i = 0; i < 34; i++) { const a = (i / 33 - .5) * 2.5, l = 52 * (.86 + .14 * Math.sin(i * 7.1)) * (1 - .12 * Math.abs(a)); x.strokeStyle = `rgba(255,250,238,${.34 + .3 * (i * 13 % 7) / 7})`; x.lineWidth = .9; x.beginPath(); x.moveTo(0, -84); x.quadraticCurveTo(Math.sin(a) * l * .55, -84 - Math.cos(a) * l * .35, Math.sin(a) * l, -84 - Math.cos(a) * l * .92 - 6); x.stroke(); }
  const g = x.createRadialGradient(0, -108, 2, 0, -108, 46); g.addColorStop(0, '#fff8e63a'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(-60, -150, 120, 90); return c;
})();
const POUDRE = lueur(16, [[0, '#ffffff'], [.2, '#fff4d8'], [.45, '#ffd9964d'], [1, '#ffb05000']]);
A.souffle = {
  nom: 'El soplo', decor: 'pont', role: 'ange', mot: 'orgulloso de ti',
  quoi: 'Kilian cache ses mots dans un pissenlit. Élodie souffle dessus, le vent les emporte, et les graines écrivent dans le ciel ce qu’il lui a dit.',
  appli: 'Dans l’appli, elle souffle pour de vrai, le micro du téléphone l’entend. Dans cette page, garder le doigt appuyé fait le vent.',
  aideK: 'Écris les mots que les graines diront', aideE: 'Mantenga el dedo pulsado para soplar',
  recu: 'Kilian a caché des mots dedans. Souffle.', champ: true,
  commence() {
    const n = 420; this.p = null; this.vent = 0; this.etat = 'fleur'; this.t0 = 0; this.g = [];
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; this.g.push({ X: r * Math.cos(a), Y: y, Z: r * Math.sin(a), n: hasard(0, 1), l: 0, s: hasard(.85, 1.1), a: hasard(0, 6), pousse: S.calme ? 1 : 0 }); }
    this.g.sort((a, b) => a.Z - b.Z); this.partis = 0;
    document.fonts.load('700 80px Caveat').catch(() => {});
  },
  bas(p) { this.p = p; }, bouge(p) { if (this.p) this.p = p; }, leve() { this.p = null; },
  image(x, t, dt) {
    const { W, H } = S, bal = Math.sin(t * .8) * .035 + this.vent * .2, R = S.U * .24, bx = W * .5, by = H * 1.02, cx = bx + Math.sin(bal) * H * .62 + Math.sin(t * .5) * 3, cy = H * (.4 + .2 * (this.soir ?? 0)) + this.vent * 8;
    dt = Math.min(dt, .04); this.vent += ((this.p && this.etat === 'fleur' ? 1 : 0) - this.vent) * Math.min(1, dt * 3); souffle('vent', 420 + 500 * this.vent, this.vent * .3, .4);
    // le soir tombe quand les mots s'allument
    this.soir = (this.soir ?? 0) + ((this.etat === 'mot' ? 1 : 0) - (this.soir ?? 0)) * dt * 1.6;
    if (this.soir > .01) { const s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, `rgba(24,12,44,${.86 * this.soir})`); s.addColorStop(.5, `rgba(48,18,44,${.74 * this.soir})`); s.addColorStop(.72, `rgba(48,18,44,${.25 * this.soir})`); x.fillStyle = s; x.fillRect(0, 0, W, H); }
    // la tige, éclairée par le couchant
    const tg = x.createLinearGradient(bx - 4, 0, bx + 6, 0); tg.addColorStop(0, '#d9c27a'); tg.addColorStop(.45, '#8a8c4a'); tg.addColorStop(1, '#4d4f2c');
    x.strokeStyle = tg; x.lineCap = 'round'; x.lineWidth = W * .013; x.beginPath(); x.moveTo(bx - 8, by); x.quadraticCurveTo(bx - 14, H * .68, cx, cy + 4); x.stroke();
    const G = this.g, ech = R / 150; let restent = 0;
    const tete = () => { const g = x.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, S.U * .032); g.addColorStop(0, '#e6cf9c'); g.addColorStop(.6, '#a8834f'); g.addColorStop(1, '#6b4d2c'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, S.U * .03, 0, 7); x.fill(); };
    let fait = false;
    for (const o of G) {
      if (!fait && o.Z > 0) { tete(); fait = true; }
      if (o.l) continue; restent++;
      if (this.etat === 'fleur' && this.vent > .35 && Math.random() < dt * this.vent * (.5 + (1 - o.X) * .3 + (t - this.t1 > 1.2 ? 2.5 : 0))) { this.t1 ??= t; o.l = 1; o.x = cx + o.X * R * .6; o.y = cy + o.Y * R * .6; o.vx = hasard(60, 210); o.vy = hasard(-120, -10); o.r = Math.atan2(o.X, -o.Y); o.e = 1; this.partis++; continue; }
      o.pousse = Math.min(1, o.pousse + dt * (.6 + o.n)); const a = Math.atan2(o.X, -o.Y) + bal * .5 + (this.vent ? Math.sin(t * 26 + o.a) * .09 * this.vent : 0), f = Math.hypot(o.X, o.Y);
      x.save(); x.translate(cx + o.X * S.U * .02, cy + o.Y * W * .02); x.rotate(a); const s = ech * o.pousse * o.s; x.scale(s * (.72 + .28 * f), s * (.34 + .66 * f)); x.globalAlpha = .1 + .42 * (o.Z + 1) / 2; x.drawImage(GRAINE, -60, -146); x.restore();
    }
    if (!fait) tete(); x.globalAlpha = 1;
    if (this.etat === 'fleur' && this.partis > G.length * .8) { this.etat = 'vole'; this.t0 = t; for (const o of G) if (!o.l) { o.l = 1; o.x = cx + o.X * R * .6; o.y = cy + o.Y * R * .6; o.vx = hasard(60, 210); o.vy = hasard(-120, -10); o.r = 0; o.e = 1; } const l = pointsDuTexte(this.mot || 'orgulloso de ti', G.length, H * .24, 'Caveat', Math.min(.26, .2 * H / W)); G.forEach((o, i) => { o.c = l[i]; }); }
    if (this.etat === 'vole' && t - this.t0 > 1.1) { this.etat = 'mot'; [523, 659, 784, 1047].forEach((f, i) => setTimeout(note, i * 200, f, .04, 2.4)); setTimeout(() => S.att === this && fini('Uf. Gracias.'), 1700); }
    if (this.etat === 'mot' && t - this.t0 > 7.5) this.etat = 'fin';
    if (this.etat === 'fin' && t - this.t0 > 11) { this.t1 = undefined; this.commence(); return; }
    for (const o of G) {
      if (!o.l) continue;
      const m = this.etat === 'mot' && o.c && t - this.t0 > 1.1 + o.n * .9;
      let ax = 30 + Math.sin(t * 1.6 + o.a) * 60, ay = Math.cos(t * 1.3 + o.a) * 50 - 6, k = .9;
      if (m) { ax = (o.c[0] - o.x) * 20; ay = (o.c[1] - o.y) * 20; k = 7; } else if (this.etat !== 'fin') { ax += (W * .55 - o.x) * 1.3; ay += (H * .3 - o.y) * 1.3; } else { ax += 60; ay -= 40; }
      o.vx += ax * dt; o.vy += ay * dt; o.vx *= 1 - k * dt; o.vy *= 1 - k * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.e += ((m ? 0 : 1) - o.e) * Math.min(1, dt * 3); o.r += (borne(o.vx * .004, -.7, .7) + Math.sin(t * 1.4 + o.a) * .25 - o.r) * dt * 2;
      const fane = this.etat === 'fin' ? borne(1 - (t - this.t0 - 7.5) / 2.6) : 1, s = ech * .62 * o.s * (.3 + .7 * o.e);
      x.save(); x.translate(o.x, o.y); x.rotate(o.r); x.scale(s, s); x.globalAlpha = (.08 + .92 * o.e) * fane; x.drawImage(GRAINE, -60, -98); x.restore();
      const q = W * .021 * (1 - o.e * .75); x.globalAlpha = (1 - o.e) * fane; x.drawImage(POUDRE, o.x - q, o.y - q, q * 2, q * 2);
    }
    x.globalAlpha = 1;
  },
};

/* ═════ La paume ═════ */
const EMPREINTE = (() => { // les sillons d'un pouce, en lumière
  const N = 260, c = toile(N, N * 1.3 | 0), x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < N; i++) {
    const a = (i / N - .5) * 2, b = (j / c.height - .5) * 2, d = a * a + b * b, w = Math.hypot(a * 1.25 + .1 * Math.sin(b * 5), (b + .12) * .8 + a * a * .3) * 62 + Math.sin(a * 7 + b * 3) * 1.1 + Math.sin(a * 3 - b * 9) * .8;
    const s = borne(.5 + 1.5 * Math.sin(w)) * borne((1 - d) * 2.6) * (.62 + .38 * Math.sin(i * .5 + j * .9) * Math.sin(j * .33 - i * .27)), k = (j * N + i) * 4;
    im.data[k] = 255; im.data[k + 1] = 226; im.data[k + 2] = 178; im.data[k + 3] = 255 * s;
  }
  x.putImageData(im, 0, 0); return c;
})();
const BRAISE = lueur(128, [[0, '#ffe2a8cc'], [.25, '#ffae5c80'], [.6, '#ff7a3d26'], [1, '#ff602000']]);
A.paume = {
  nom: 'Pienso en ti', decor: 'pluie', role: 'ange',
  quoi: 'Pour dire « je pense à toi » sans un mot. Kilian appuie son pouce sur l’écran, son empreinte y reste, lumineuse, et bat comme un cœur. Chez Élodie il pleut : elle pose son pouce au même endroit, la pluie s’arrête et le soleil se lève.',
  appli: 'Dans l’appli, s’ils ont le doigt posé en même temps, leurs deux cœurs battent ensemble.',
  aideK: 'Appuie longtemps : ton empreinte reste sur l’écran', aideE: 'Ponga el dedo sobre su huella y manténgalo',
  recu: 'Kilian pense à toi',
  commence() { this.lieu = [.5, .3]; this.r = 0; this.p = null; this.bat = 0; this.ouvert = false; this.laisse = S.cote === 'K' ? 0 : 1; decorChaud('aube'); cercle(0, 0, 0); },
  bas(p) { if (S.cote === 'K') { this.lieu = [borne(p.x / S.W, .18, .82), borne(p.y / S.H, .2, .6)]; this.laisse = 0; this.p = p; } else if (Math.hypot(p.x - this.lieu[0] * S.W, p.y - this.lieu[1] * S.H) < S.W * .24) this.p = p; else { S.aide('Justo sobre su huella'); } },
  bouge() {}, leve() { this.p = null; if (S.cote === 'K' && this.laisse > .9) S.aide('Tu huella está ahí. Puedes enviarla'); },
  image(x, t, dt) {
    const { W, H } = S, X = this.lieu[0] * W, Y = this.lieu[1] * H, plein = Math.hypot(W, H), K = S.cote === 'K';
    if (this.p) { this.laisse = Math.min(1, this.laisse + dt / 1.6); }
    if (K) this.r += ((this.p ? W * .34 * this.laisse : 0) - this.r) * dt * 3;
    else if (this.p || this.ouvert) { this.r += (30 + this.r * 1.15) * dt; if (this.r > plein) { this.r = plein; if (!this.ouvert) { this.ouvert = true; [440, 554, 659, 880].forEach((f, i) => setTimeout(note, i * 160, f, .045, 2.6)); fini('Yo también pienso en ti.'); } } }
    else this.r = Math.max(0, this.r - (60 + this.r * 1.6) * dt);
    cercle(X, Y, this.r);
    const rythme = .95; if (t - this.bat > rythme) { this.bat = t; if (!this.ouvert && this.laisse) coeur(this.p ? .7 : .3); }
    const f = t - this.bat, pouls = Math.exp(-f * 7) + .7 * Math.exp(-Math.abs(f - .19) * 13);
    if (!this.ouvert) pluie(x, t, 80, .5, { x: X, y: Y, r: this.r });
    souffle('pluie', 1900, this.ouvert ? 0 : .2 * (1 - this.r / plein), .45);
    if (this.r > 4 && this.r < plein) { const g = x.createRadialGradient(X, Y, Math.max(0, this.r - W * .16), X, Y, this.r + W * .05); g.addColorStop(0, '#ffb86000'); g.addColorStop(.75, '#ffd8a0a0'); g.addColorStop(1, '#ff905000'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    const a = this.laisse * (this.ouvert ? Math.max(0, (this.fane = (this.fane ?? 1) - dt * .5)) : 1); if (!this.ouvert) this.fane = 1;
    if (a > 0) {
      x.globalCompositeOperation = 'lighter'; const q = W * (.27 + .06 * pouls) * (this.p ? 1.25 : 1); x.globalAlpha = a * (.62 + .38 * pouls); x.drawImage(BRAISE, X - q, Y - q, q * 2, q * 2);
      const e = W * .2 * (1 + .03 * pouls); x.globalAlpha = a * (.7 + .3 * pouls); x.drawImage(EMPREINTE, X - e / 2, Y - e * .65, e, e * 1.3); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    } else if (K && !this.p) { x.setLineDash([4, 7]); x.strokeStyle = '#ffffff80'; x.lineWidth = 2; x.beginPath(); x.ellipse(X, Y, W * .1, W * .13, 0, 0, 7); x.stroke(); x.setLineDash([]); }
  },
};

/* ═════ L'aurore ═════ */
A.aurore = {
  nom: 'La aurora', decor: 'nuit', role: 'demon',
  quoi: 'Kilian parle, et sa voix devient une aurore boréale. Élodie ne reçoit pas une barre de lecture grise : elle voit sa voix onduler dans leur ciel, et la caresse du doigt.',
  appli: 'Dans l’appli, c’est sa vraie voix qui la fait danser. Cette page n’a pas droit au micro, une musique la remplace.',
  aideK: 'Garde le doigt appuyé, comme pour parler', aideE: 'Toque el cielo para escuchar',
  recu: 'Kilian t’a parlé cette nuit',
  commence() {
    $('gl').classList.remove('devant'); this.n = [0, 0, 0]; this.p = null; this.doigt = [.5, .5, 0]; this.temps = 0; this.vu = 0;
    this.etoiles = [...Array(90)].map(() => [Math.random(), Math.random() * .62, hasard(.4, 1.4), hasard(0, 6)]);
    this.g = programme('aurore', `
      uniform vec2 R;uniform float t;uniform vec3 v,d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        float a=R.x/R.y;vec2 p=vec2((u.x-.5)*a,1.-u.y);vec2 k=vec2((d.x-.5)*a,1.-d.y);float pr=d.z*exp(-dot(p-k,p-k)*26.);
        p.x+=pr*.10*sin(t*3.+p.y*20.);vec3 c=vec3(0);
        for(int i=0;i<4;i++){float f=float(i);
          float x=p.x*(2.+f*.35)+f*3.7+t*(.05+.02*f);
          x+=.35*n(vec2(x*1.4,t*.16+f*5.));
          float b=.50+f*.055+(.10+.10*v.x)*sin(x*2.1+t*.33+f*1.9)+.07*(n(vec2(x*3.,t*.3+f))-.5)+pr*.09;
          float y=p.y-b;
          float ray=.14+.95*pow(n(vec2(x*20.+4.*sin(y*3.+f),t*(.5+v.z)+f*9.)),1.6);ray*=.6+.55*n(vec2(x*62.,t*.9+f));
          float ht=(.10+.26*v.y+.10*n(vec2(x*4.,t*.4+f*3.)))*(1.+pr);
          float e=smoothstep(-.022,.02,y)*exp(-max(y,0.)/ht)*ray;
          float hh=clamp(y/(ht*2.1),0.,1.);
          vec3 co=mix(vec3(.16,1.,.52),vec3(.10,.72,.95),smoothstep(0.,.45,hh));co=mix(co,vec3(.72,.24,.95),smoothstep(.35,.9,hh));
          co+=vec3(.95,.25,.55)*exp(-abs(y+.004)*90.)*.5*v.z;
          c+=co*e*(.24+.62*v.y+pr*.35)*(1.-f*.14);}
        c*=smoothstep(.22,.42,p.y);c=1.-exp(-c*1.35);
        gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*.35);}`);
  },
  joue() { if (this.src || !ctx) return; charge('m-amour').then((b) => { if (!b || S.att !== this || this.src || !this.veut) return; const s = this.src = ctx.createBufferSource(); s.buffer = b; s.connect(S.oreille); s.start(0, this.temps % (b.duration - 1)); this.quand = ctx.currentTime; s.onended = () => { if (this.src === s) this.src = null; }; }); },
  coupe() { this.veut = false; if (this.src) { this.temps += ctx.currentTime - this.quand; try { this.src.stop(); } catch {} this.src = null; } },
  bas(p) { this.p = p; this.veut = true; this.joue(); if (S.cote === 'E' && !this.vu) { this.vu = .01; S.aide('Acaríciela con el dedo'); } },
  bouge(p) { if (this.p) this.p = p; }, leve() { this.p = null; if (S.cote === 'K') this.coupe(); }, quitte() { this.coupe(); },
  image(x, t, dt) {
    const { W, H } = S, parle = this.veut; let v = [0, 0, 0];
    if (parle) { if (this.src) { const d = this.d ??= new Uint8Array(128); S.oreille.getByteFrequencyData(d); const m = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += d[i]; return s / (b - a) / 255; }; v = [borne(m(1, 5) * 1.25), borne(m(3, 24) * 1.7), borne(m(20, 60) * 2.6)]; } else v = [.5 + .3 * Math.sin(t * 2), .45 + .35 * Math.sin(t * 3.1) * Math.sin(t * 1.3), .4]; }
    else if (S.cote === 'K') v = [.1, .06, 0]; else v = [.15, .1 + .04 * Math.sin(t), 0];
    this.n = this.n.map((a, i) => a + (v[i] - a) * Math.min(1, dt * (v[i] > a ? 9 : 2.6)));
    if (this.vu && this.vu < 9) { this.vu += dt; if (this.vu >= 6) { this.vu = 9; fini('Otra vez.'); } }
    if (this.p) { this.doigt[0] += (this.p.x / W - this.doigt[0]) * dt * 7; this.doigt[1] += (this.p.y / H - this.doigt[1]) * dt * 7; } this.doigt[2] += ((this.p ? 1 : 0) - this.doigt[2]) * dt * 3;
    peint(this.g, { R: [W, H], t: t % 3000, v: this.n, d: this.doigt });
    x.fillStyle = '#dfe6ff'; for (const e of this.etoiles) { x.globalAlpha = .25 + .5 * Math.abs(Math.sin(t * .6 + e[3])); x.beginPath(); x.arc(e[0] * W, e[1] * H * .8, e[2] * .8, 0, 7); x.fill(); } x.globalAlpha = 1;
    // sa lumière tombe sur eux
    x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(W / 2, H * .5, 0, W / 2, H * .6, W * .75); g.addColorStop(0, `rgba(60,255,170,${.12 * this.n[1]})`); g.addColorStop(1, 'rgba(60,120,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  },
};
// Les moments de la vie : des fleurs, les bougies, un café, un tour, ce soir. Mêmes règles que attentions.js.
const plus = (x, img, X, Y, r, a) => { x.globalAlpha = a; x.drawImage(img, X - r, Y - r, r * 2, r * 2); };
const accord = (fs, pas = 160, vol = .045) => fs.forEach((f, i) => setTimeout(note, i * pas, f, vol, 2.4));
/** Une bulle posée où l'on veut (quand les Mini-moi sont dessinés dans la scène). */
const bulle = (k, texte, X, bas) => { const b = $('b' + k); b.textContent = texte; b.style.left = X + 'px'; b.style.bottom = S.H - bas + 'px'; tient(b, X); const ou = $('tel').getBoundingClientRect(); LETTRES(b, texte, ou.left + X, ou.top + bas + 48); b.classList.add('la'); bruit('pop', .4); };
const DORE = lueur(48, [[0, '#fff6dcff'], [.12, '#ffdf9ad0'], [.4, '#ffa84a40'], [1, '#ff800000']]);

/* ═════ Des fleurs ═════ */
A.fleurs = {
  nom: 'Flores', decor: 'toit', role: 'ange', gomme: true,
  quoi: 'Pour dire « je tiens à toi ». Kilian trace un chemin du doigt, des fleurs y poussent. Élodie reçoit des boutons fermés : ils s’ouvrent là où elle passe la main.',
  appli: 'Dans l’appli, elles restent là plusieurs jours et se referment la nuit.',
  aideK: 'Trace un chemin, les fleurs poussent dessus', aideE: 'Pase la mano para que florezcan', recu: 'Kilian a planté quelque chose pour toi',
  async commence() {
    this.f = []; this.petales = []; this.p = null; this.tout = false; this.jour = 0; const tour = S.tour; const im = await image('fleurs.webp'); if (tour !== S.tour) return; this.im = im;
    const l = this.trait?.length ? this.trait : this.arche(); l.forEach((p, i) => this.plante(p, i, S.cote === 'K' ? i * .05 : 0));
  },
  arche() {
    const l = [], n = 23; for (let i = 0; i < n; i++) { const a = Math.PI * (1.06 - 1.12 * i / (n - 1)); l.push([.5 + .43 * Math.cos(a), .6 - .4 * Math.sin(a) + (i % 2 ? .022 : -.012), i]); }
    for (let i = 0; i < 9; i++) l.push([.06 + i * .11, .8 + (i % 2) * .014, i + 40]); return l;
  },
  plante([a, b, n], i, retard) { const h = (k) => { const v = Math.sin((n + 1) * 91.7 * k) * 4375.5; return v - Math.floor(v); }; this.f.push({ a, b, k: [0, 1, 2, 0, 2][(h(1) * 5) | 0], r: (h(2) - .5) * 1.1, t: (b > .7 ? .16 : .2) + .1 * h(3), o: 0, v: 0, d: retard, s: h(4) * 6 }); this.f.sort((p, q) => p.b - q.b); },
  efface() { this.trait = []; this.f = []; this.libre = 1; },
  bas(p) { this.p = p; if (S.cote === 'K') { if (!this.libre) this.efface(); this.der = null; } this.bouge(p); },
  bouge(p) {
    if (!this.p) return; this.p = p;
    if (S.cote === 'K') { if (this.trait.length < 60 && (!this.der || Math.hypot(p.x - this.der.x, p.y - this.der.y) > S.W * .105)) { this.der = p; const q = [p.x / S.W, p.y / S.H, this.trait.length]; this.trait.push(q); this.plante(q, 0, 0); note([523, 587, 659, 784, 880][this.trait.length % 5], .03, 1); } return; }
    for (const f of this.f) if (!f.v && Math.hypot(f.a * S.W - p.x, f.b * S.H - p.y) < S.W * .17) this.ouvre(f);
  },
  ouvre(f) { f.v = 1; note([523, 587, 659, 784, 880, 1047][Math.random() * 6 | 0], .026, 1.3); if (this.petales.length < 60) this.petales.push(this.petale(f.a * S.W, f.b * S.H, f.k)); },
  petale(X, Y, k) { return { x: X, y: Y, k, a: hasard(0, 6), s: hasard(.7, 1.25), v: hasard(16, 34) }; },
  leve() { this.p = null; },
  image(x, t, dt) {
    if (!this.im) return; const { W, H } = S, E = S.cote === 'E'; let ouvertes = 0;
    for (const f of this.f) { f.d -= dt; if (!E && f.d <= 0) f.v = 1; if (f.v) f.o = Math.min(1, f.o + dt / 1.5); if (f.v) ouvertes++; }
    if (E && !this.tout && this.f.length && ouvertes >= this.f.length * .7) { this.tout = true; this.f.filter((f) => !f.v).forEach((f, i) => setTimeout(() => { f.v = 1; }, i * 90)); accord([523, 659, 784, 1047]); setTimeout(() => S.att === this && fini('¿Son para mí?'), 1300); }
    this.jour += ((E ? ouvertes / Math.max(1, this.f.length) : 1) - this.jour) * dt * 2;
    if (this.jour < .99) { x.fillStyle = `rgba(8,10,26,${.5 * (1 - this.jour)})`; x.fillRect(0, 0, W, H); }
    for (const f of this.f) {
      const o = f.o, e = 1 - (1 - o) ** 2, i = Math.min(11, e * 11.99 | 0), g = f.t * S.U * (1.05 + .22 * e + .06 * Math.sin(Math.min(1, o * 1.1) * Math.PI)), b = Math.sin(t * .9 + f.s) * .05;
      const X = f.a * W, Y = f.b * H; x.save(); x.translate(X, Y); x.rotate(f.r + b);
      x.globalAlpha = .34; x.drawImage(OMBRE_R, -g * .45, -g * .36, g * .95, g * .95); x.globalAlpha = 1;
      x.drawImage(this.im, i * 256, f.k * 256, 256, 256, -g / 2, -g / 2, g, g); x.restore();
    }
    if (this.tout && this.petales.length < 26 && Math.random() < dt * 5) this.petales.push(this.petale(hasard(0, W), -10, Math.random() * 3 | 0));
    this.petales = this.petales.filter((p) => p.y < H * .9);
    for (const p of this.petales) { p.y += p.v * dt; p.x += Math.sin(t * 1.4 + p.a) * 26 * dt; const r = W * .021 * p.s; x.save(); x.translate(p.x, p.y); x.rotate(p.a + t * .7); x.scale(1, .35 + .65 * Math.abs(Math.sin(t * 1.7 + p.a))); const c = [['#ffc4d0', '#e0557c'], ['#ffc078', '#e0601a'], ['#f8f0ff', '#b98ae6']][p.k], g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.beginPath(); x.moveTo(0, r); x.bezierCurveTo(-r * 1.3, r * .2, -r, -r, 0, -r * .8); x.bezierCurveTo(r, -r, r * 1.3, r * .2, 0, r); x.fill(); x.restore(); }
  },
};
const OMBRE_R = lueur(64, [[0, '#000c'], [.5, '#0006'], [1, '#0000']]);

/* ═════ Les bougies ═════ */
const FLAMME = (() => { const c = toile(60, 120), x = c.getContext('2d'); const f = (l, h, y, cs) => { const g = x.createRadialGradient(30, y, 1, 30, y - h * .3, h * .8); cs.forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.beginPath(); x.moveTo(30, 112 - (112 - y) * .2 + 6); x.bezierCurveTo(30 - l * 1.5, y + 12, 30 - l * .8, y - h * .5, 30, y - h); x.bezierCurveTo(30 + l * .8, y - h * .5, 30 + l * 1.5, y + 12, 30, 112 - (112 - y) * .2 + 6); x.fill(); };
  f(15, 74, 86, [[0, '#fffbe8'], [.35, '#ffdc7af2'], [.75, '#ff9a2ecc'], [1, '#ff6a0000']]); f(8, 46, 90, [[0, '#ffffff'], [.6, '#fff4c8e0'], [1, '#ffe08000']]); const b = x.createRadialGradient(30, 106, 0, 30, 106, 11); b.addColorStop(0, '#4a7cffa0'); b.addColorStop(1, '#2050ff00'); x.fillStyle = b; x.fillRect(0, 80, 60, 40); return c; })();
const MECHES = [[.3374, .2856], [.4172, .266], [.5, .2904], [.5828, .266], [.6626, .2856]];
A.bougies = {
  nom: 'Las velas', decor: 'ville', role: 'ange',
  quoi: 'Pour un anniversaire ou une bonne nouvelle. Kilian allume les bougies une à une. Chez Élodie, il fait noir, seules les flammes éclairent leurs visages. Elle fait un vœu, souffle, et le ciel s’illumine.',
  appli: 'Dans l’appli, elle souffle pour de vrai, comme pour le pissenlit. Ici, garder le doigt appuyé fait le souffle.',
  aideK: 'Allume les bougies du bout du doigt', aideE: 'Pida un deseo y mantenga el dedo pulsado', recu: 'Ne regarde pas tout de suite. Fais un vœu.',
  async commence() { this.f = MECHES.map(() => ({ v: S.cote === 'E' ? 1 : 0, l: S.cote === 'E' ? 1 : 0, s: hasard(0, 9) })); this.vent = 0; this.p = null; this.fumee = []; this.feux = []; this.noir = 0; this.fete = 0; this.im = null; const tour = S.tour, l = await Promise.all(['gateau-allume.webp', 'gateau-nuit.webp'].map(image)); if (tour === S.tour) this.im = l; },
  boite() { const l = S.U * .5; return [S.W / 2 - l / 2, S.H * .9 - l * .92 * .8, l, l * .92]; },
  bas(p) { this.p = p; this.bouge(p); },
  bouge(p) { if (!this.p) return; this.p = p; if (S.cote === 'K') { const [a, b, l, h] = this.boite(); MECHES.forEach((m, i) => { if (!this.f[i].v && Math.hypot(a + m[0] * l - p.x, b + m[1] * h - p.y - 8) < S.W * .06) { this.f[i].v = 1; note([523, 587, 659, 784, 1047][i], .05, 1.4); if (this.f.every((f) => f.v)) S.aide('Te esperan. Puedes enviar'); } }); } },
  leve() { this.p = null; },
  feu() { const X = hasard(.14, .86) * S.W, Y = hasard(.13, .34) * S.H, c = ['#ffd27a', '#ff8fa8', '#9fd8ff', '#fff2cf', '#ffb35c'][Math.random() * 5 | 0], n = 74; bruit2(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + hasard(-.05, .05), v = hasard(.72, 1) * S.W * (i % 3 ? .42 : .25); this.feux.push({ x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: hasard(1.3, 2.1), c }); } },
  image(x, t, dt) {
    if (!this.im) return; const { W, H } = S, [a, b, l, h] = this.boite(), E = S.cote === 'E'; dt = Math.min(dt, .04);
    this.vent += ((E && this.p && !this.noir ? 1 : 0) - this.vent) * dt * 3; souffle('vent', 420 + 500 * this.vent, this.vent * .3, .4);
    if (this.vent > .55) for (let i = 0; i < 5; i++) { const f = this.f[i]; if (f.v && Math.random() < dt * 1.5) { f.v = 0; for (let k = 0; k < 9; k++) this.fumee.push({ x: a + MECHES[i][0] * l, y: b + MECHES[i][1] * h, t: -k * .11, s: hasard(0, 6) }); break; } }
    let feu = 0; for (const f of this.f) { f.l += (f.v - f.l) * dt * (f.v ? 4 : 11); feu += f.l / 5; }
    if (E && !this.noir && !this.f.some((f) => f.v)) { this.noir = t; setTimeout(() => { if (S.att !== this) return; this.fete = 1; this.feu(); accord([523, 659, 784, 1047, 1319], 120); fini('No me preguntes mi deseo.'); }, 1500); }
    if (this.fete && t - this.noir < 9 && Math.random() < dt * 1.5) this.feu();
    this.lum = (this.lum ?? 0) + ((this.fete ? 1 : 0) - (this.lum ?? 0)) * dt * 1.4;
    const vac = .93 + .07 * Math.sin(t * 11) * Math.sin(t * 7.3), Lu = feu * vac;
    x.globalAlpha = 1; x.fillStyle = `rgba(5,6,18,${.84 - .5 * this.lum})`; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'destination-out'; const cy = b + .28 * h; plus(x, TROU, W / 2, cy + W * .06, S.U * .72, Lu); plus(x, TROU, W / 2, cy, S.U * .5, .8 * Lu); x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1; x.drawImage(this.im[1], a, b, l, h); x.globalAlpha = borne(Math.max(Lu, this.lum * .55)); x.drawImage(this.im[0], a, b, l, h);
    x.globalCompositeOperation = 'lighter'; plus(x, DORE, W / 2, cy, S.U * .75, .2 * Lu);
    MECHES.forEach((m, i) => { const f = this.f[i]; if (f.l < .02) return; const X = a + m[0] * l, Y = b + m[1] * h, v = S.U * .034 * f.l, k = v * 2 * (1 + .1 * Math.sin(t * 13 + f.s)); plus(x, DORE, X, Y - k * .5, S.U * .11, .55 * f.l); x.globalAlpha = 1; x.save(); x.translate(X, Y); x.transform(1, 0, -this.vent * (.9 + .4 * Math.sin(t * 30 + f.s)) - .06 * Math.sin(t * 3 + f.s), 1 - this.vent * .35, 0, 0); x.drawImage(FLAMME, -v / 2, -k * .96, v, k); x.restore(); });
    if (!E && this.p) { const v = W * .05; x.globalAlpha = 1; plus(x, DORE, this.p.x, this.p.y - 20, W * .13, .7); x.globalAlpha = 1; x.drawImage(FLAMME, this.p.x - v / 2, this.p.y - 20 - v * 1.6, v, v * 2); }
    for (const p of this.feux) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.7 * dt; p.vy = p.vy * (1 - 1.7 * dt) + 34 * dt; const v = borne(1 - p.t / p.d); x.strokeStyle = p.c; x.lineWidth = 1.7 * v + .3; x.globalAlpha = v * (v < .5 ? .5 + .5 * Math.random() : 1); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .075, p.y - p.vy * .075); x.stroke(); }
    this.feux = this.feux.filter((p) => p.t < p.d);
    x.globalCompositeOperation = 'source-over';
    for (const p of this.fumee) { p.t += dt; if (p.t < 0) continue; const v = p.t / 2.6; p.y -= 34 * dt; p.x += Math.sin(p.t * 3 + p.s) * 9 * dt + this.vent * 40 * dt; plus(x, VAPEUR, p.x, p.y, W * (.012 + .05 * v), .3 * borne(1 - v)); } this.fumee = this.fumee.filter((p) => p.t < 2.6);
    x.globalAlpha = 1;
  },
};
const VAPEUR = lueur(48, [[0, '#ffffff70'], [.4, '#ffffff30'], [1, '#ffffff00']]);
function bruit2() { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + .3); g.gain.setValueAtTime(.28, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(sortie); o.start(t); o.stop(t + .5); }

/* ═════ Un café ═════ */
A.cafe = {
  nom: 'Un café', decor: 'pont', role: 'ange', champ: 'Quand ?', mot: '¿15 h?', max: 16, invite: 'Le café',
  quoi: 'Kilian écrit l’heure dans la mousse. Élodie voit la tasse fumer sous ses yeux, elle prend sa cuillère et remue : c’est oui. Les voilà assis tous les deux, une tasse à la main.',
  appli: 'Dans l’appli, l’heure se range dans leur conversation, et le café refume une demi-heure avant.',
  aideK: 'Écris l’heure dans la mousse', aideE: 'Remueva para decir que sí', recu: 'Kilian t’a servi un café',
  async commence() {
    const tour = S.tour; this.pret = false; this.p = null; this.der = null; this.remue = 0; this.but = 0; this.vapeur = []; $('gl').classList.add('devant'); $('gl').style.opacity = 1;
    const l = await Promise.all(['table.jpg', 'tasse.webp'].map(image)); await document.fonts.load('700 80px Caveat').catch(() => {}); if (tour !== S.tour) return; this.tasse = l[1];
    this.g = programme('cafe', `
      uniform sampler2D Tt,Tm;uniform vec2 R;uniform vec3 c;uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        vec2 q=u*R;float s=max(R.x/860.,R.y/1720.);vec2 o=(R-vec2(860.,1720.)*s)*.5;vec2 v=(q-o)/(vec2(860.,1720.)*s);
        vec3 b=texture2D(Tt,v).rgb;vec2 d=(q-c.xy)/c.z;float r=length(d);
        if(r<1.02){vec2 w=d*.5+.5;float px=1./384.;float m=texture2D(Tm,w).r;
          float gx=texture2D(Tm,w+vec2(px*2.,0)).r-texture2D(Tm,w-vec2(px*2.,0)).r,gy=texture2D(Tm,w+vec2(0,px*2.)).r-texture2D(Tm,w-vec2(0,px*2.)).r;
          float tex=.6*n(d*9.+3.)+.4*n(d*30.);float bu=n(d*120.);
          vec3 cr=mix(vec3(.40,.19,.07),vec3(.66,.38,.17),tex)*(.92+.14*bu);cr=mix(cr,vec3(.27,.115,.04),smoothstep(.80,1.,r));
          vec3 la=vec3(.97,.90,.79)*(.95+.07*n(d*70.));float k=smoothstep(.30,.62,m+.05*(bu-.5));
          vec3 co=mix(cr,la,k)*(1.+(gx*-.35+gy*-.35)*.8);
          float lu=.80+.34*(-d.x*.6+-d.y*.5);lu*=1.-.38*smoothstep(.74,1.,-d.x*.72-d.y*.7+.12);
          co*=lu;co+=vec3(1.,.93,.82)*.10*smoothstep(.55,0.,length(d-vec2(-.35,-.5)))*(1.-k*.6);
          b=mix(b,co,smoothstep(1.005,.975,r));}
        gl_FragColor=vec4(b,1.);}`);
    this.gm = programme('mousse', `uniform sampler2D Tm;uniform vec3 p;uniform vec2 v;uniform float tour;
      void main(){vec2 w=vec2(u.x,1.-u.y);vec2 d=w-p.xy;vec2 a=w-v*exp(-dot(d,d)/(p.z*p.z));vec2 e=a-.5;float g=tour*exp(-dot(e,e)*7.);float s=sin(g),k=cos(g);a=vec2(e.x*k-e.y*s,e.x*s+e.y*k)+.5;gl_FragColor=vec4(texture2D(Tm,a).rgb,1.);}`);
    texture(this.g, 0, l[0]); this.verse(); this.pret = true;
  },
  /** Le lait versé en lettres, dans deux textures qui s'échangent quand on remue. */
  verse() {
    const N = 384, c = toile(N, N), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const mots = (this.mot || '?').trim(), l = mots.length > 7 && mots.includes(' ') ? (() => { const i = mots.indexOf(' ', Math.min(4, mots.length / 3 | 0)); return i > 0 && i < mots.length - 2 ? [mots.slice(0, i), mots.slice(i + 1)] : [mots]; })() : [mots];
    let T = 190; do { T -= 6; x.font = `700 ${T}px Caveat,cursive`; } while (Math.max(...l.map((v) => x.measureText(v).width)) > N * (l.length > 1 ? .68 : .76) && T > 40); x.lineWidth = 7;
    l.forEach((v, i) => { const y = N / 2 + (i - (l.length - 1) / 2) * T * .78; x.fillText(v, N / 2, y); x.strokeText(v, N / 2, y); });
    if (!GL) return; this.tx = [0, 1].map(() => { const h = { t: [] }; texture(h, 1, c); const f = GL.createFramebuffer(); GL.bindFramebuffer(GL.FRAMEBUFFER, f); GL.framebufferTexture2D(GL.FRAMEBUFFER, GL.COLOR_ATTACHMENT0, GL.TEXTURE_2D, h.t[1], 0); GL.bindFramebuffer(GL.FRAMEBUFFER, null); return { h: h.t[1], f }; });
  },
  passe(p, v, tour) { if (!this.tx) return; const [a, b] = this.tx; GL.activeTexture(GL.TEXTURE1); GL.bindTexture(GL.TEXTURE_2D, a.h); GL.bindFramebuffer(GL.FRAMEBUFFER, b.f); peint(this.gm, { Tm: 1, p, v, tour }, 384, 384); GL.bindFramebuffer(GL.FRAMEBUFFER, null); this.tx.reverse(); },
  cercle() { const s = Math.max(S.W / 860, S.H / 1720); return [S.W / 2, S.H / 2 + (780 - 860) * s, 250 * s]; },
  change() { if (this.pret) this.verse(); },
  bas(p) { this.p = this.der = p; }, bouge(p) { if (this.p) this.p = p; }, leve() { this.p = null; souffle('vitre', 700, 0); },
  oui() { if (!this.but) { this.but = .001; accord([392, 523, 659, 784]); } }, refuse() { this.non = true; this.oui(); }, quitte() { $('gl').style.opacity = 1; this.non = false; },
  image(x, t, dt) {
    if (!this.pret) return; const { W, H } = S, c = this.cercle();
    if (this.p && this.but < 1) { const d = this.der, n = 2 * c[2], v = [(this.p.x - d.x) / n, (this.p.y - d.y) / n], l = Math.hypot(...v); if (l > .002) { const k = Math.min(1, .16 / l); this.passe([(this.p.x - c[0]) / n + .5, (this.p.y - c[1]) / n + .5, .15], [v[0] * k * .9, v[1] * k * .9], 0); if (Math.hypot(this.p.x - c[0], this.p.y - c[1]) < c[2] * 1.1) this.remue += l; souffle('vitre', 2300, .012 + l * .2, 6); this.der = this.p; } else souffle('vitre', 2300, 0, 6); }
    if (S.cote === 'E' && this.remue > 3.2) this.oui();
    if (this.but) { const a = this.but; this.but += dt; if (this.but < 1.9) this.passe([0, 0, 1], [0, 0], dt * 5 * Math.sin(Math.min(1, this.but / 1.9) * Math.PI)); if (a < 2.3 && this.but >= 2.3) fini(this.non ? 'Hoy no. ¿Mañana?' : 'Voy.'); }
    const fond = borne((this.but - 1.1) / 1.2); $('gl').style.opacity = 1 - fond;
    if (fond < 1 && this.tx) { GL.activeTexture(GL.TEXTURE1); GL.bindTexture(GL.TEXTURE_2D, this.tx[0].h); peint(this.g, { Tt: 0, Tm: 1, R: [W, H], c, t }); }
    // la vapeur : au-dessus de la tasse, puis elle remplit l'écran et s'ouvre sur eux
    if (Math.random() < dt * (this.but && this.but < 1.7 ? 60 : 9)) { const g = this.but > .1 && this.but < 1.7; this.vapeur.push(fond >= 1 ? { x: S.p[Math.random() < .5 ? 'g' : 'd'].x + S.U * .04 + hasard(-5, 5), y: H * .75, t: 0, r: W * .025, v: 26, s: hasard(0, 6), a: .3 } : { x: c[0] + hasard(-.6, .6) * c[2] * (g ? 2.2 : 1), y: c[1] + hasard(-.4, .5) * c[2] * (g ? 2.4 : 1), t: 0, r: W * (g ? .3 : .13), v: 38, s: hasard(0, 6), a: g ? .55 : .2 }); }
    if (fond > 0) { x.globalAlpha = fond; const l = S.U * .2, h = l * 190 / 256; for (const k of ['g', 'd']) x.drawImage(this.tasse, S.p[k].x + S.U * .035 - l / 2, H * .79 - h * .84, l, h); }
    for (const p of this.vapeur) { p.t += dt; p.y -= p.v * dt; p.x += Math.sin(p.t * 1.7 + p.s) * 10 * dt; const v = p.t / 3; plus(x, VAPEUR, p.x, p.y, p.r * (.6 + v * 1.4), p.a * Math.sin(borne(v) * Math.PI)); } this.vapeur = this.vapeur.filter((p) => p.t < 3); x.globalAlpha = 1;
  },
};

/* ═════ Un tour ═════ */
A.balade = {
  nom: 'Un paseo', decor: 'rue', role: 'ange', champ: 'Quand ?', mot: '¿Salimos a pasear el sábado?', max: 34, invite: 'La balade',
  quoi: 'Kilian propose d’aller marcher. Élodie garde le doigt posé et ils avancent ensemble : le parc, la plage au couchant, la vieille rue le soir. Si elle lâche, ils s’arrêtent.',
  appli: 'Leur marche est filmée, comme les gestes de l’appli. Dans l’appli, Kilian choisit les lieux de la promenade.',
  aideK: 'Garde le doigt appuyé pour voir la promenade', aideE: 'Mantenga el dedo pulsado para caminar con él', recu: 'Kilian a mis ses baskets',
  async commence() { const tour = S.tour; this.im = null; this.p = null; this.k = 0; this.f = 0; this.a = 0; this.arrive = 0; this.pas = 0; this.non = false; const l = await Promise.all(['parc.webp', 'plage.jpg', 'detective.jpg', 'elodie-marche.webp', 'kilian-marche.webp'].map(image)); if (tour !== S.tour) return; this.im = l; setTimeout(() => { if (tour === S.tour) this.demande(); }, 500); },
  demande() { this.bul(S.cote === 'E' ? 'd' : 'g', this.mot || '¿Damos un paseo?'); }, change() { this.demande(); },
  bul(k, m) { const { W, H } = S; bulle(k, m, W * (k === 'g' ? .34 : .66), H * .93 - this.ht() - 8); },
  ht() { return Math.min(S.H * .56, S.W * .86); },
  bas(p) { if (this.arrive) return; this.p = p; $('bg').classList.remove('la'); $('bd').classList.remove('la'); }, bouge() {}, leve() { this.p = null; },
  refuse() { this.non = true; this.arrive = 1; this.f = 17; S.fini || (S.fini = true, this.bul('g', 'El sábado no. ¿El domingo?'), S.apres()); },
  fond(x, i, z, a) { const { W, H } = S, m = this.im[i], b = i === 1 ? .95 : 1, h = m.height * b, s = Math.max(W / m.width, H / h) * z; x.globalAlpha = a; x.drawImage(m, 0, 0, m.width, h, (W - m.width * s) / 2, (H - h * s) * .75, m.width * s, h * s); },
  image(x, t, dt) {
    if (!this.im) return; const { W, H } = S, va = this.p && !this.arrive, D = 3.1;
    if (va) { this.k += dt / D; this.f += dt * 12; if (this.f > 17) this.f = 5; if (t - this.pas > .46) { this.pas = t; pasAuSol(); } } else if (!this.arrive) { if (this.f > 0) this.f = Math.max(0, this.f - dt * 20); }
    if (!this.arrive && this.k >= 2.9) { this.arrive = 1; this.f = 17; accord([392, 494, 587, 784]); if (S.cote === 'E') { S.fini = true; setTimeout(() => { if (S.att === this && S.cote === 'E') { this.bul('g', 'Cojo mis zapatillas.'); S.apres(); } }, 700); } else setTimeout(() => { if (S.att === this && S.cote === 'K') { this.arrive = this.k = this.f = 0; } }, 2600); }
    if (this.arrive) this.f = Math.min(30, this.f + dt * 12);
    const i = Math.min(2, this.k | 0), r = this.k - i, z = (q) => 1.34 - .3 * borne(q); this.fond(x, i, z(r), 1); const c = borne((r - .8) / .2); if (i < 2 && c > 0) this.fond(x, i + 1, z(r - 1), c);
    x.globalAlpha = 1; const g = x.createLinearGradient(0, H * .7, 0, H); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000b'); x.fillStyle = g; x.fillRect(0, H * .7, W, H * .3);
    const h = this.ht(), y = H * .93, nuit = i + c, ord = S.cote === 'E' ? [3, 4] : [4, 3];
    ord.forEach((n, j) => { const m = this.im[n], w = m.width / 36, l = h * w / 300, X = W * (j ? .68 : .32), q = this.f | 0; x.globalAlpha = .6; x.drawImage(OMBRE_R, X - l * .62, y - l * .16, l * 1.24, l * .3); x.globalAlpha = 1; x.drawImage(m, q * w, 0, w, 300, X - l / 2, y - h + (va ? Math.abs(Math.sin(this.f * .55 + j)) * -2.5 : 0), l, h); });
    if (nuit > .2) { x.globalCompositeOperation = 'soft-light'; x.fillStyle = `rgba(${nuit < 1.3 ? '120,60,90' : '110,50,10'},${.35 * borne(nuit)})`; x.fillRect(0, y - h - 10, W, h + 14); x.globalCompositeOperation = 'source-over'; }
  },
};
function pasAuSol() { if (!ctx) return; const b = ctx.createBuffer(1, ctx.sampleRate * .09, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 6); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = hasard(500, 800); g.gain.value = .3; s.connect(f).connect(g).connect(sortie); s.start(); }

/* ═════ Ce soir ═════ */
A.soiree = {
  nom: 'Esta noche', decor: 'soiree', role: 'demon', champ: 'Le programme', mot: 'Esta noche, 21 h', max: 26, invite: 'La soirée',
  quoi: 'Un ciné, un verre, un concert : Kilian écrit son idée en lumière sur un rideau fermé. Élodie tire le rideau des deux côtés. Derrière, la soirée a déjà commencé.',
  appli: 'Dans l’appli, derrière le rideau, il y a le lieu que Kilian a choisi.',
  aideK: 'Écris ton idée, elle s’éclaire sur le rideau', aideE: 'Corra la cortina', recu: 'Il se passe quelque chose derrière',
  async commence() { const tour = S.tour; this.im = null; this.p = null; this.o = 0; this.auto = 0; this.non = false; const im = await image('showman.jpg'); await document.fonts.load('700 80px Caveat').catch(() => {}); if (tour !== S.tour) return; this.im = im; },
  bas(p) { this.p = p; this.d0 = p.x; this.o0 = this.o; this.sens = p.x < S.W / 2 ? -1 : 1; }, bouge(p) { if (!this.p || this.auto) return; this.p = p; this.o = borne(this.o0 + Math.max(-this.o0, (p.x - this.d0) * this.sens / (S.W * .5)), 0, .96); souffle('vitre', 900, .05, 1); },
  leve() { this.p = null; souffle('vitre', 700, 0); if (this.o > .3 && !this.auto) this.ouvre(); }, refuse() { this.non = true; this.ouvre(); }, quitte() { this.coupe?.(); },
  ouvre() { this.auto = 1; accord([392, 523, 659, 784, 1047], 110); this.musique(); const tour = S.tour; setTimeout(() => { if (tour === S.tour) { if (S.cote === 'E') fini(this.non ? 'Esta noche no. Guárdame sitio.' : 'Cojo la chaqueta.'); else setTimeout(() => { if (tour === S.tour) { this.auto = 0; this.o = 0; this.coupe?.(); } }, 1800); } }, 1500); },
  musique() { if (!ctx) return; charge('m-calme').then((b) => { if (!b || S.att !== this) return; const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .8); g.gain.setValueAtTime(.3, t + 9); g.gain.linearRampToValueAtTime(0, t + 12); s.connect(g).connect(sortie); s.start(); s.stop(t + 12); this.coupe = () => { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, .2); s.stop(ctx.currentTime + .8); } catch {} this.coupe = null; }; }); },
  image(x, t, dt) {
    if (!this.im) { x.fillStyle = '#1a0408'; x.fillRect(0, 0, S.W, S.H); return; } const { W, H } = S, m = this.im;
    if (this.auto) this.o += (1.06 - this.o) * dt * 2; else if (!this.p) this.o += (0 - this.o) * dt * 4;
    const o = this.o;
    // les ampoules du toit respirent
    x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const X = ((i * .618) % 1) * W, Y = H * (.1 + .42 * ((i * .381) % 1)); plus(x, DORE, X, Y + Math.sin(t * .5 + i) * 8, W * (.02 + .03 * (i % 3)), o * (.12 + .1 * Math.sin(t * 1.3 + i * 2))); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    if (o < 1.03) {
      const s = H / m.height * 1.12, sw = W / 2 / s, sx = m.width / 2 - sw, n = 26, large = W / 2 * (1 - o * .94), bal = Math.sin(t * .9) * .5;
      for (const c of [0, 1]) for (let i = 0; i < n; i++) { // chaque pli se resserre
        const a = i / n, b = (i + 1) / n, pl = (v) => v + o * .018 * Math.sin(v * 40 + bal), X0 = pl(a) * large, X1 = pl(b) * large, S0 = c ? m.width / 2 + sw - b * sw : sx + a * sw, dx = c ? W - X1 : X0;
        x.drawImage(m, S0, m.height * .02, sw / n, m.height * .98, dx - .6, -H * .06, X1 - X0 + 1.2, H * 1.1);
        const om = .5 * o * (.5 + .5 * Math.sin(a * 40 + bal)); x.fillStyle = `rgba(12,0,4,${om})`; x.fillRect(dx - .6, 0, X1 - X0 + 1.2, H);
      }
      const f = large, g = x.createLinearGradient(f - W * .1, 0, W - f + W * .1, 0), q = .75 * borne(o * 9) * (1 - borne((o - .3) * 2)) + .16; g.addColorStop(0, '#ffcf8a00'); g.addColorStop(.5, `rgba(255,222,160,${q})`); g.addColorStop(1, '#ffcf8a00'); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(f - W * .1, 0, W - 2 * f + W * .2, H);
      // les mots, projetés
      const v = borne(1 - o * 3.2); if (v > 0) { const mot = this.mot || '¿Esta noche?', l = mot.includes(',') ? mot.split(',').map((k, i, z) => k.trim() + (i < z.length - 1 ? ',' : '')).filter(Boolean) : [mot]; let T = Math.min(W * .27, H * .23); do { T -= 2; x.font = `700 ${T}px Caveat,cursive`; } while (Math.max(...l.map((k) => x.measureText(k).width)) > W * .84 && T > 20); plus(x, DORE, W / 2, H * .4, W * .7, .34 * v); x.globalAlpha = v * (.93 + .07 * Math.sin(t * 17)); x.fillStyle = '#ffeec4'; x.shadowColor = '#ffb545'; x.shadowBlur = 26 * S.r; x.textAlign = 'center'; x.textBaseline = 'middle'; l.forEach((k, i) => x.fillText(k, W / 2, H * .4 + (i - (l.length - 1) / 2) * T * .85)); x.shadowBlur = 0; }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
  },
};

/* ───── on joue un seul moment, chez celle qui le reçoit ───── */
const fx = $('fx'), x = fx.getContext('2d'); let fin = null, repond = null, T0 = performance.now(), avant = 0, cle = '';
S.tour = 0; S.cote = 'E';
const GESTES = { fleurs: 'balaye', cafe: 'tourne', soiree: 'tire', aurore: 'balaye', paume: 'appuie', bougies: 'appuie', souffle: 'appuie', lucioles: 'appuie', balade: 'appuie' };
const voit = (oui) => { $('aide').classList.toggle('vu', !oui); $('doigt').classList.toggle('vu', !oui); };
S.aide = (t) => { $('aide').textContent = t; $('doigt').className = t ? 'g-' + GESTES[cle] + ' k-' + cle : ''; voit(true); };
S.apres = () => { const t = S.tour; S.aide(''); repond?.(); setTimeout(() => { if (t === S.tour && fin) { const f = fin; fin = null; f(); } }, 3400); };
function mesure() {
  S.W = $('tel').clientWidth; S.H = $('tel').clientHeight; const r = Math.min(devicePixelRatio || 1, 2);
  fx.width = S.W * r; fx.height = S.H * r; S.r = r; const q = Math.min(r, 1.6); $('gl').width = S.W * q; $('gl').height = S.H * q;
}
function lance() {
  S.att?.quitte?.(); S.tour++; S.fini = false; const a = S.att = A[cle]; a.garde = null; a.libre = 0;
  ['vitre', 'vent'].forEach((n) => souffle(n, 600, 0)); S.ambiance = ['pluie', 1900, cle === 'buee' ? .13 : 0, .45]; souffle(...S.ambiance);
  $('gl').classList.remove('devant'); $('gl').style.opacity = 1; vide(); cercle(0, 0, 0); decor(a.decor, a.role); a.commence();
  S.aide(cle === 'buee' ? '' : a.aideE); 
}
const z = $('touche'), ou = (e) => { const r = z.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
z.onpointerdown = (e) => { reveille(); try { z.setPointerCapture(e.pointerId); } catch {} voit(false); S.att?.bas(ou(e)); };
z.onpointermove = (e) => { if (e.buttons) voit(false); for (const v of e.getCoalescedEvents?.() ?? [e]) S.att?.bouge(ou(v)); };
z.onpointerup = z.onpointercancel = () => { voit(true); S.att?.leve(); };
z.oncontextmenu = (e) => e.preventDefault();
let taille = ''; new ResizeObserver(() => { const n = $('tel').clientWidth + 'x' + $('tel').clientHeight; if (!S.att || !$('tel').clientWidth || n === taille) return; taille = n; mesure(); if (!S.fini) lance(); else decor(S.att.decor, S.att.role); }).observe($('tel'));
function boucle(ms) {
  if (!S.att) return; const t = (ms - T0) / 1000, dt = Math.min(.06, Math.max(0, t - avant)); avant = t; requestAnimationFrame(boucle);
  if (!S.W) return; x.setTransform(S.r, 0, 0, S.r, 0, 0); x.clearRect(0, 0, S.W, S.H); S.att.image(x, t, dt);
}
return {
  joue(c, options, quandFini, quandRepond) {
    const dort = !S.att; cle = c; Object.assign(A[c], options); fin = quandFini; repond = quandRepond; $('tel').hidden = false; reveille();
    mesure(); taille = S.W + 'x' + S.H; lance(); if (dort) requestAnimationFrame(boucle);
  },
  ferme() {
    fin = null; S.aide('');  if (!S.att) return; S.att.leve?.(); S.att.quitte?.(); S.att = null; S.tour++;
    ['vitre', 'vent', 'pluie'].forEach((n) => souffle(n, 600, 0)); S.ambiance = null; $('tel').hidden = true;
  },
  scene: S,
};
})();
