{
const $ = (i) => document.getElementById(i), scene = $('scene'), tel = $('tel'), couche = $('couche'), outils = $('outils');
const CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
const attends = (ms) => new Promise((r) => setTimeout(r, ms));
let etape = 0, tour = 0; // tour : change à chaque étape, pour qu'une suite commencée avant se taise

/* ───── le son : tout passe par Web Audio, sauf le film ───── */
let ctx, sortie, muet = false, boucle = null, voulue = '', pluie = null;
const tampons = {};
const charge = (n) => (tampons[n] ??= fetch(`son/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null));
function reveille() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    sortie = ctx.createGain(); sortie.gain.value = muet ? 0 : 1; sortie.connect(ctx.destination);
    ['pop', 'whoosh', 'zip', 'ding', 'clic', 'boum', 'stinger', 'm-calme', 'm-tristesse'].forEach(charge);
  }
  if (ctx.state !== 'running') ctx.resume();
}
async function bruit(n, vol = .5, vitesse = 1) {
  if (!ctx) return;
  const b = await charge(n); if (!b) return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = vitesse; g.gain.value = vol; s.connect(g).connect(sortie); s.start();
}
async function musique(n, vol = .32) {
  if (!ctx || voulue === n) return;
  voulue = n;
  if (boucle) { const v = boucle; boucle = null; v.g.gain.setTargetAtTime(0, ctx.currentTime, .35); v.s.stop(ctx.currentTime + 2); }
  if (!n) return;
  const b = await charge('m-' + n); if (!b || voulue !== n) return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(vol, ctx.currentTime, .5);
  s.connect(g).connect(sortie); s.start(); boucle = { s, g };
}
/* les moments à vivre jouent avec le même son */
window.SON = { reveille, charge, get ctx() { return ctx; }, get sortie() { return sortie; } };
function ilPleut(oui, fort) {
  if (!ctx) return;
  if (!pluie) {
    const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .004 ? 1 : .32);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .45; g.gain.value = 0;
    s.connect(f).connect(g).connect(sortie); s.start(); pluie = g;
  }
  pluie.gain.setTargetAtTime(oui ? (fort ? .34 : .22) : 0, ctx.currentTime, .4);
}
function tonnerre() {
  scene.querySelector('#eclair').classList.remove('go'); void $('eclair').offsetWidth; $('eclair').classList.add('go');
  if (!ctx) return;
  const t = ctx.currentTime + .25, b = ctx.createBuffer(1, ctx.sampleRate * 2.6, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / ctx.sampleRate * 1.7) * (.7 + .3 * Math.sin(i / 2600));
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = 230; g.gain.value = 1.5; s.connect(f).connect(g).connect(sortie); s.start(t);
}
$('son').onclick = () => {
  reveille(); muet = !muet; $('son').setAttribute('aria-pressed', !muet);
  sortie.gain.setTargetAtTime(muet ? 0 : 1, ctx.currentTime, .05);
  document.querySelectorAll('video.f').forEach((v) => { v.muted = muet; });
};

/* ───── le décor vivant ───── */
const nuit = 'brightness(.55) saturate(.6) hue-rotate(190deg)';
const CIELS = {
  voile: { n: 'Voilé', i: 'ange', sol: '#4c5a74', v: 'linear-gradient(#7f8ca3b8,#a9b2c2a8)', nu: 'saturate(.5) brightness(.9)', lum: 'saturate(.9)' },
  splendide: { n: 'Grand soleil', i: 'ange', sol: '#8a4630', v: 'radial-gradient(circle at 50% calc(100% - max(46cqh,42.5cqw)),#fffbe6 0 4%,#ffe39af0 6%,#ffc06ab0 14%,#ff9a5a5c 34%,#ff8a6a00 62%),linear-gradient(#2f7fdc4d,#ffa86a33 50%,#ff7f5a66)', nu: 'sepia(.25) saturate(1.5) hue-rotate(-14deg) brightness(1.04)', lum: 'sepia(.1) saturate(1.15) brightness(1.05)', fx: 'soleil' },
  soleil: { n: 'Soleil', i: 'ange', sol: '#27486f', v: 'none' },
  couchant: { n: 'Soir doux', i: 'soir', sol: '#5a2743', v: 'none', nu: 'sepia(.45) saturate(1.7) hue-rotate(-18deg)', lum: 'sepia(.22) saturate(1.2)', fx: 'lueurs' },
  tombe: { n: 'Le soleil se couche', i: 'soirtombe', sol: '#4a2547', v: 'none', nu: 'sepia(.45) saturate(1.5) hue-rotate(-18deg)', lum: 'sepia(.18) saturate(1.1)' },
  etoiles: { n: 'Étoiles', i: 'ange', sol: '#17134a', v: 'linear-gradient(#070824f2,#1d1a5ee0 60%,#3d3488c4)', nu: nuit, lum: 'brightness(.86) saturate(.85)', fx: 'etoiles' },
  neige: { n: 'Neige', i: 'ange', sol: '#3a4d6b', v: 'linear-gradient(#5a6f92c4,#a9b9d299)', lum: 'saturate(.88)', fx: 'neige' },
  pluie: { n: 'Pluie', i: 'ange', sol: '#1b2440', v: 'linear-gradient(#18213ceb,#3a4665d9)', nu: 'brightness(.62) saturate(.5)', lum: 'brightness(1.05) saturate(.9)', fx: 'pluie' },
  orage: { n: 'Orage', i: 'ange', sol: '#141a30', v: 'linear-gradient(#0b1022f2,#2a3350e0)', nu: 'brightness(.5) saturate(.4)', lum: 'brightness(1) saturate(.85)', fx: 'orage' },
  ville: { n: 'New York', i: 'heros', m: 'heros', sol: '#101528', lum: 'brightness(.92)' },
  plage: { n: 'La plage', i: 'plage', m: 'plage', sol: '#2c2a35', lum: 'brightness(.94) sepia(.12)' },
  lune: { n: 'La Lune', i: 'lune', m: 'lune', sol: '#14151b', lum: 'brightness(.94)' },
  toit: { n: 'Sur le toit', i: 'toit', m: 'toit', sol: '#16263c', lum: 'brightness(.9)' },
  pont: { n: 'Le pont', i: 'normal', m: 'normal', sol: '#4a3038', lum: 'sepia(.15)' },
  tokyo: { n: 'Tokyo', i: 'tokyo', m: 'tokyo', sol: '#1a1214', lum: 'brightness(.92) saturate(1.1)' },
  volcan: { n: 'Volcan', i: 'demon', m: 'demon', sol: '#2d0f12', lum: 'sepia(.15) brightness(.95)' },
  theatre: { n: 'Théâtre', i: 'showman', m: 'showman', sol: '#3d0a14' },
  rue: { n: 'Vieille rue', i: 'detective', m: 'detective', sol: '#21170f', lum: 'brightness(.9) sepia(.12)' },
};
// largeur, hauteur, milieu du corps et genoux de chaque Mini-moi filmé, en pixels de son image
const CORPS = { 'k-vieux': [148, 317, 72, 226], 'k-bebe': [226, 317, 111, 222], 'k-zombie': [160, 318, 75, 222], 'k-diva': [191, 319, 83, 214], 'elodie-ange': [360, 318, 180, 214], 'elodie-fatigue': [360, 318, 180, 214], 'elodie-demon': [238, 300, 116, 206], 'kilian-ange': [360, 320, 180, 222], 'kilian-demon': [250, 306, 126, 208], fabiano: [216, 361, 108, 268], 'fabiano-doux': [216, 361, 108, 268] };
// ceux des mois (envoyés par marius le 27/12) : une image plus haute qu'eux, le vide au-dessus de la tête en dernier
Object.assign(CORPS, { 'mois-fevrier': [239, 424, 117, 301, 61], 'mois-avril': [211, 374, 105, 348, 100] });
CORPS.super = [260, 342, 123, 222, 10]; // Kilian en Super : la première image de son envolée
Object.assign(CORPS, { 'jp-ange': [190, 322, 95, 236], 'jp-demon': [185, 322, 90, 236] }); // Jean-Philippe : des images, pas encore filmées
const DU_MOIS = { 'mois-fevrier': ['Février', 'Février, je t’aime.'], 'mois-avril': ['Avril', 'Avril, je danse.'], 'k-zombie': ['Octobre', 'Octobre… faim.'] };
const ASSISE = { 'elodie-ange': 16, 'kilian-ange': 8, 'elodie-demon': 8, 'k-vieux': 4 }; // en grand, sur un rebord : les mains se posent dessus
const E = .5 / 360, monde = {};
const films = {};
const film = (n) => (films[n] ??= fetch(`img/${n}.webp`).then((r) => r.blob()).catch(() => null));

function pose(cote, qui, pouf) {
  const im = $(cote);
  im.onload = null;
  if (!qui) { im.removeAttribute('src'); im.dataset.qui = ''; return; }
  const change = im.dataset.qui !== qui, [w, h, cx, genoux, vide = 0] = CORPS[qui], ge = genoux + (monde.grand ? ASSISE[qui] ?? 0 : 0), seul = monde.seul, e = E * (monde.grand === 2 ? (cote === 'g' ? 1.5 : 1.75) : monde.grand ? (cote === 'g' ? 1.8 : 1.5) : !seul ? 1 : innerWidth < 821 ? 1.25 : 1.6), x = monde.grand === 2 ? (cote === 'g' ? -.2 : .28) : monde.grand ? (cote === 'g' ? -.17 : .325) : seul ? 0 : cote === 'g' ? -.235 : .235; // (en grand : deux têtes de même taille, l’aile ne le touche pas)
  im.dataset.qui = qui;
  im.src = `img/${qui}${CALME || /^(mois|jp)/.test(qui) ? '' : '-calme'}.webp`;
  if (/^mois/.test(qui) && !CALME) { const n = new Image(); n.onload = () => { if (im.dataset.qui === qui) im.src = n.src; }; n.src = `img/${qui}-calme.webp`; }
  im.alt = /^jp/.test(qui) ? `Le Mini-moi de Jean‑Philippe, en ${qui === 'jp-ange' ? 'Ange' : 'Démon'}` : /^mois/.test(qui) ? `Le Mini-moi du mois : ${DU_MOIS[qui][0]}` : qui.startsWith('fabiano') ? 'Le Mini-moi de Fabiano' : qui.startsWith('k-') ? 'Un Mini-moi pour rire de Kilian' : qui === 'elodie-fatigue' ? 'Le Mini-moi d’Élodie, les yeux fermés de fatigue' : `Le Mini-moi ${qui.startsWith('elodie') ? 'd’Élodie' : 'de Kilian'}, en ${qui.endsWith('ange') ? 'Ange' : 'Démon'}`;
  im.style.cssText = `width:calc(var(--W)*${w * e});left:calc(50% + var(--W)*${x - cx * e});bottom:calc(22cqh - var(--W)*${(h - ge) * e});filter:${CIELS[monde.ciel]?.lum ?? ''} drop-shadow(0 4px 4px #0006)`;
  if (change && pouf) { im.classList.remove('pouf'); void im.offsetWidth; im.classList.add('pouf'); bruit('zip', .3); }
  const b = $('b' + cote);
  b.style.left = seul ? '50%' : cote === 'g' ? '34%' : '66%'; b.style.setProperty('--dx', seul ? '0px' : cote === 'g' ? '-5cqw' : '5cqw');
  b.style.bottom = `calc(23.5cqh + var(--W)*${(ge - vide) * e})`;
}
/** Il se met à parler (son geste filmé, une fois), avec sa bulle. */
async function dit(cote, texte, duree = 0) {
  const im = $(cote), qui = im.dataset.qui, b = $('b' + cote), t = tour;
  $('bg').classList.remove('la'); $('bd').classList.remove('la');
  texte = nb(texte ?? ''); const ou = im.getBoundingClientRect(); LETTRES(b, texte, ou.left + ou.width * (CORPS[qui]?.[2] / CORPS[qui]?.[0] || .5), ou.top + ou.height * (/^k-/.test(qui) ? .27 : /^(mois|jp)/.test(qui) ? .37 : .32));
  if (texte) { requestAnimationFrame(() => b.classList.add('la')); bruit('pop', .4); }
  if (!CALME && qui && !/vieux|fatigue|mois|super|^jp/.test(qui)) {
    const f = await film(qui + '-parle');
    if (t !== tour || im.dataset.qui !== qui) return;
    const u = f ? URL.createObjectURL(f) : `img/${qui}-parle.webp`; im.src = u; // (les marrants : leur geste filmé, repris au moment où la bouche s'ouvre)
    if (/^k-/.test(qui)) { if (f) setTimeout(() => URL.revokeObjectURL(u), 1000); return; }
    setTimeout(() => { if (im.src === u) im.src = `img/${qui}-calme.webp`; if (f) URL.revokeObjectURL(u); }, 2850);
  }
  if (duree) setTimeout(() => { if (t === tour && b.textContent === texte) b.classList.remove('la'); }, duree);
}
/* les décors filmés (les boucles muettes de l'appli) : l'image d'abord, la vidéo par-dessus dès qu'elle joue */
const FILMES = ['ange', 'showman', 'normal', 'demon', 'heros', 'soir', 'soirtombe'], boucles = {};
function decorFilme(n) {
  if (boucles[n]) return boucles[n];
  const v = document.createElement('video'); v.className = 'boucle'; v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.src = `v/${n}.mp4`;
  v.onplaying = () => v.classList.toggle('la', v.dataset.la === '1'); $('ciel').prepend(v); return boucles[n] = v;
}
function anime(n) {
  if (CALME) return;
  for (const k in boucles) if (k !== n) { const v = boucles[k]; v.dataset.la = ''; v.classList.remove('la'); setTimeout(() => v.dataset.la || v.pause(), 700); }
  if (!FILMES.includes(n)) return;
  const v = decorFilme(n); v.dataset.la = '1'; if (n === 'soirtombe') v.currentTime = 0; if (v.paused) v.play().catch(() => {}); else v.classList.add('la');
}
function met(m, pouf = true) {
  Object.assign(monde, m);
  const c = CIELS[monde.ciel], image = monde.photo ?? `${c.i}.jpg`, mur = monde.photo ? 'normal' : c.m;
  $('ciel').style.backgroundImage = `url(img/${image})`; anime(monde.photo ? '' : c.i);
  $('voile').style.background = monde.photo ? 'none' : (c.v ?? 'none');
  $('fond').style.backgroundImage = `url(img/${image})`;
  document.documentElement.style.setProperty('--sol', c.sol);
  $('nuage').style.filter = c.nu ?? 'none';
  scene.classList.toggle('lieu', !!mur);
  $('muret').style.backgroundImage = mur ? `url(img/${mur}-muret.webp)` : '';
  if ('g' in monde) pose('g', monde.g, pouf);
  if ('d' in monde) pose('d', monde.d, pouf);
  $('objet').innerHTML = monde.objet ? DESSINS[monde.objet] : '';
  fx = c.fx && !monde.photo ? c.fx : ''; air = monde.air ?? ''; graines();
  ilPleut(fx === 'pluie' || fx === 'orage' || (monde.ciel === 'rue' && !monde.photo), fx === 'orage');
  if ('ciel' in m && fx === 'orage') tonnerre();
}

/** Les deux anges descendent du ciel, l'un après l'autre, et s'assoient sur leur nuage : une lueur, quelques plumes, et le nuage plie. */
async function duCiel(t) {
  if (CALME) { met({ g: 'elodie-ange', d: 'kilian-ange' }, false); return t === tour; }
  const pose1 = (c, qui) => {
    met({ [c]: qui }, false); const im = $(c), l = document.createElement('i'); l.className = 'lueur ' + c;
    l.innerHTML = '<b></b>' + [...Array(7)].map((_, k) => `<u style="--x:${(k * 37) % 100}%;--t:${(k * .29).toFixed(2)}s;--r:${k % 2 ? 1 : -1}"></u>`).join('');
    im.before(l); im.classList.add('du-ciel');
    setTimeout(() => { if (t === tour) { bruit('ding', .22, c === 'g' ? 1 : 1.2); const n = $('nuage'); n.classList.remove('plie'); void n.offsetWidth; n.classList.add('plie'); } }, 2750);
    setTimeout(() => { im.classList.remove('du-ciel'); l.remove(); }, 4600);
  };
  pose1('g', 'elodie-ange'); if (!await attends(1000).then(() => t === tour)) return false;
  pose1('d', 'kilian-ange'); return attends(3600).then(() => t === tour);
}

/* ce qui tombe, ce qui brille, ce qui monte */
let fx = '', air = '', P = [];
const toile = $('fx'), g2 = toile.getContext('2d');
function graines() {
  const n = { pluie: 70, orage: 110, neige: 60, etoiles: 60, soleil: 34 }[fx] ?? 0, m = { lucioles: 16, coeurs: 12, ballons: 6 }[air] ?? 0;
  P = [...Array(n)].map(() => ({ k: fx, x: Math.random(), y: Math.random(), v: .6 + Math.random() * .6, p: Math.random() * 6 }))
    .concat([...Array(m)].map((_, i) => ({ k: air, x: (i + .5) / m, y: Math.random(), v: .5 + Math.random() * .5, p: Math.random() * 6, c: ['#ff5a6e', '#59b8ff', '#ffce45'][i % 3] })));
}
function dessine(t) {
  const W = toile.clientWidth, H = toile.clientHeight, r = Math.min(devicePixelRatio || 1, 2);
  if (!CALME) requestAnimationFrame(dessine);
  if (!P.length && !toile.dataset.plein) return;
  if (toile.width !== Math.round(W * r) || toile.height !== Math.round(H * r)) { toile.width = Math.round(W * r); toile.height = Math.round(H * r); }
  g2.setTransform(r, 0, 0, r, 0, 0); g2.clearRect(0, 0, W, H); toile.dataset.plein = P.length ? 1 : '';
  t /= 1000;
  if (fx === 'soleil' && P.length) { // les rayons tournent lentement autour du soleil
    const x = W / 2, y = H - Math.max(H * .46, W * .425), R = Math.hypot(W, H); g2.save(); g2.globalCompositeOperation = 'lighter'; const g = g2.createRadialGradient(x, y, 10, x, y, R * .8); g.addColorStop(0, '#fff0c060'); g.addColorStop(1, '#ffc08000'); g2.fillStyle = g;
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (.06 + .88 * i / 8) + Math.sin(t * .22 + i) * .09, l = .045 + .025 * Math.sin(t * .5 + i * 2.1); g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + Math.cos(a - l) * R, y + Math.sin(a - l) * R); g2.lineTo(x + Math.cos(a + l) * R, y + Math.sin(a + l) * R); g2.fill(); }
    g2.restore();
  }
  for (const p of P) {
    if (p.k === 'pluie' || p.k === 'orage') {
      const y = ((p.y + t * p.v * 1.5) % 1.1) * H, x = ((p.x + 1 - y / H * .12) % 1) * W;
      g2.strokeStyle = '#d5e2ffa0'; g2.lineWidth = 1.5; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x - 3, y + 17 * p.v); g2.stroke();
    } else if (p.k === 'neige') {
      const y = ((p.y + t * p.v * .09) % 1) * H, x = p.x * W + Math.sin(t + p.p) * 14;
      g2.fillStyle = '#ffffffe0'; g2.beginPath(); g2.arc(x, y, 1.4 + p.v * 2, 0, 7); g2.fill();
    } else if (p.k === 'soleil') { // une poussière dorée qui monte
      const y = (1 - ((p.y + t * p.v * .05) % 1)) * H, x = p.x * W + Math.sin(t * .6 + p.p) * 16; g2.fillStyle = `rgba(255,240,190,${.35 + .35 * Math.sin(t * 1.6 + p.p)})`; g2.beginPath(); g2.arc(x, y, 1 + p.v * 1.5, 0, 7); g2.fill();
    } else if (p.k === 'etoiles') {
      g2.fillStyle = `rgba(255,255,255,${.45 + .45 * Math.sin(t * 1.7 + p.p)})`; g2.beginPath(); g2.arc(p.x * W, p.y * H * .6, p.v * 1.5, 0, 7); g2.fill();
    } else if (p.k === 'lucioles') {
      const x = p.x * W + Math.sin(t * .8 + p.p) * 22, y = (.12 + p.y * .7) * H + Math.cos(t + p.p) * 16, a = .5 + .5 * Math.sin(t * 2 + p.p);
      g2.fillStyle = `rgba(255,226,110,${a * .28})`; g2.beginPath(); g2.arc(x, y, 9, 0, 7); g2.fill();
      g2.fillStyle = `rgba(255,244,190,${a})`; g2.beginPath(); g2.arc(x, y, 2.6, 0, 7); g2.fill();
    } else {
      const y = (1.1 - ((p.y + t * p.v * .13) % 1.2)) * H, x = p.x * W + Math.sin(t + p.p) * 12;
      if (p.k === 'coeurs') { g2.fillStyle = '#ff5a8f'; g2.font = `${16 + p.v * 14}px sans-serif`; g2.fillText('♥', x, y); }
      else {
        g2.strokeStyle = '#ffffffb0'; g2.lineWidth = 1; g2.beginPath(); g2.moveTo(x, y + 21); g2.quadraticCurveTo(x - 7, y + 40, x + 2, y + 58); g2.stroke();
        g2.fillStyle = p.c; g2.beginPath(); g2.ellipse(x, y, 17, 21, 0, 0, 7); g2.fill();
        g2.fillStyle = '#ffffff80'; g2.beginPath(); g2.ellipse(x - 6, y - 8, 3, 6, .5, 0, 7); g2.fill();
      }
    }
  }
}
if (CALME) setInterval(() => dessine(0), 600); else requestAnimationFrame(dessine);
setInterval(() => { if (fx === 'orage' && !document.hidden) tonnerre(); }, 7000);

/* ───── le téléphone ───── */
const chez = (qui, note = '') => { $('tete').hidden = !qui; $('tete').children[0].src = `img/${{ Élodie: 'elodie-selfie', Fabiano: 't-fabiano', Papi: 't-papi' }[qui] ?? 'kilian-selfie'}.webp`; $('tete').children[1].textContent = qui; $('tete').children[2].textContent = note; };
function mots(...l) { $('msgs').replaceChildren(...l.map(([c, t]) => { const p = document.createElement('p'); p.className = c; p.textContent = t; return p; })); }
const ajoute = (c, t) => { const p = document.createElement('p'); p.className = c; p.textContent = t; $('msgs').append(p); };
const nu = () => { document.querySelectorAll('.lueur').forEach((l) => l.remove()); $('g').classList.remove('du-ciel'); $('d').classList.remove('du-ciel'); document.querySelector('.choix-msg')?.remove(); vol?.abort(); vol = null; tel.classList.remove('pm-regarde'); tel.classList.remove('scene-film', 'court'); tel.style.removeProperty('--bas'); $('voile').replaceChildren(); couche.replaceChildren(); $('libre').hidden = true; tel.classList.remove('haut', 'clips', 'fil', 'envoye', 'vit', 'deroule', 'conv', 'ouvert', 'plein', 'photo', 'seuls', 'cinema'); document.body.classList.remove('projection', 'noir'); $('barre').hidden = true; tiroir(''); $('pointeur').classList.remove('la'); monde.seul = monde.grand = false; VIVRE.ferme(); $('bg').classList.remove('la'); $('bd').classList.remove('la'); };
// le bouton jaune : caché tant qu'il ne sert à rien ; il fait « action », ou passe à la suite
let action = null;
/* la barre de message : ce qu'il tape, ce qu'il touche */
const champ = $('champ');
const vers = document.querySelector.bind(document);
function converse(qui = 'Élodie', moi = 'minimoi') { vers('.tetes img').src = `img/${moi}.webp`; champ.placeholder = nb(`Écrire à ${qui}`); tel.classList.add('fil', 'conv'); $('barre').hidden = false; champ.readOnly = true; champ.value = ''; $('barre').onsubmit = (e) => e.preventDefault(); vers('.ajout').onclick = vers('.tetes').onclick = null; chez(qui); }
function tiroir(html) { $('tiroir').innerHTML = html; $('tiroir').hidden = !html; tel.classList.toggle('ouvert', !!html); }
const ecrit = (oui) => { const s = $('tete').children[2]; s.textContent = oui ? 'écrit…' : ''; s.className = oui ? 'ecrit' : ''; };
/** Il écrit, lettre après lettre, et envoie. Rend faux si on est parti ailleurs. */
async function tape(texte, t = tour) {
  for (let i = 1; i <= texte.length; i++) { champ.value = nb(texte.slice(0, i)); await attends(CALME ? 5 : 36); if (t !== tour) return false; }
  await attends(280); if (t !== tour) return false;
  const b = vers('.envoi'); b.classList.add('touche'); await attends(170); b.classList.remove('touche'); if (t !== tour) return false;
  champ.value = ''; ajoute('moi', nb(texte)); bruit('pop', .4); return true;
}
/** Élodie écrit, puis son message arrive. */
async function recoit(texte, t = tour, ms = 1100) { ecrit(true); await attends(ms); if (t !== tour) return false; ecrit(false); ajoute('lui', nb(texte)); bruit('ding', .3); return true; }
/** La main va toucher un bouton de la conversation. */
async function touche(b, t = tour) {
  const p = $('pointeur'), a = tel.getBoundingClientRect(), r = b.getBoundingClientRect();
  if (!p.classList.contains('la')) { p.style.left = a.width / 2 + 'px'; p.style.top = a.height * .7 + 'px'; void p.offsetWidth; p.classList.add('la'); }
  p.style.left = r.left - a.left + r.width / 2 + 'px'; p.style.top = r.top - a.top + Math.min(r.height / 2, 28) + 'px';
  await attends(760); if (t !== tour) return false;
  p.classList.add('bas'); b.classList.add('touche'); bruit('clic', .4); await attends(230); p.classList.remove('bas'); b.classList.remove('touche');
  return t === tour;
}
const lache = () => $('pointeur').classList.remove('la');
const icone = (d, nom, cle) => `<button type="button" class="v" data-c="${cle}"><i><svg viewBox="0 0 24 24">${d}</svg></i>${nom}</button>`;
/** Le « + » de l'appli : ce qu'on peut ajouter à la conversation. */
const PLUS = () => '<div class="rang">' + icone('<path d="M12 20s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>', 'Une attention', 'attention') + icone('<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M4 16l5-4 4 3 3-2 4 3"/>', 'Une scène', 'scene') + icone('<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>', 'Film à deux', 'film') + '</div>';
const pret = (oui, texte = ETAPES[etape].b, f = null) => { action = f; $('aller').hidden = !oui; $('aller').textContent = nb(texte); };
const vignette = (type, cle, dedans, nom) => `<button type="button" class="v" data-t="${type}" data-c="${cle}" aria-pressed="false"><i${dedans}</i>${nom}</button>`;
const presse = (b, sel) => document.querySelectorAll(sel).forEach((x) => x.setAttribute('aria-pressed', x === b));

let photo = 'burger', parleur = 'd', phrase = '';
const REPLIQUES = {
  burger: { d: 'C’est une salade. Y a une feuille.', g: 'On partage, au moins ?' },
  cafe: { d: 'Le croissant est tombé tout seul.', g: 'Encore… un… café…' },
  parc: { d: 'Personne ne compte les fraises.', g: 'On garde une place pour Élodie.' },
  rooftop: { d: 'On ne rentre pas. Jamais.', g: 'À mon âge, on prend l’ascenseur.' },
  rue: { d: 'Regarde comme elle est belle, ma rue.', g: 'Regarde comme elle est belle, ma rue.' },
};
const RETOURS = { burger: 'Garde-moi la feuille.', cafe: 'Tout seul, bien sûr.', parc: 'Je compte. Il en manque six.', rooftop: 'Je monte !', rue: 'Ne bouge pas, je descends.' };
const DEMANDES = { burger: 'Tu manges quoi ?', cafe: 'Il est bien, ce café ?', parc: 'Vous êtes où ?', rooftop: 'Tu rentres quand ?', rue: 'Tu fais quoi ?' };
/* les deux Mini-moi assis au bord de chaque photo */
const DUOS = { burger: { g: 'kilian-demon', d: 'k-diva' }, cafe: { g: 'k-zombie', d: 'k-bebe' }, parc: { g: 'kilian-ange', d: 'k-vieux' }, rooftop: { g: 'k-vieux', d: 'kilian-demon' } };
const NOMS = { 'kilian-ange': 'Ange', 'kilian-demon': 'Démon', 'k-vieux': '80 ans', 'k-bebe': 'Bébé', 'k-zombie': 'Zombie', 'k-diva': 'Diva' };
/* un Mini-moi pour chaque situation */
const SITUATIONS = { // ce qu'Élodie écrit, ce qu'il répond avec cette tête, ce qu'elle dit
  tous: { n: 'Mini-moi', q: 'tous les jours', img: 'img/minimoi.webp', a: 'Tu fais quoi ?', b: 'Viens, je te montre ma rue.', r: 'Oh, les fleurs !' },
  ange: { n: 'Ange', q: 'pour les mots doux', qui: 'kilian-ange', ciel: 'soleil', a: 'Je rentre tard ce soir.', b: 'Tu me manques.', r: 'Toi aussi, mon ange.' },
  demon: { n: 'Démon', q: 'pour taquiner', qui: 'kilian-demon', ciel: 'volcan', a: 'Je pars dans deux minutes.', b: 'Encore en retard ?', r: 'Même pas vrai.' },
  vieux: { n: 'Moi à 80 ans', q: 'pour râler', qui: 'k-vieux', ciel: 'pont', a: 'Pardon, j’ai vu ton message hier.', b: 'De mon temps, on répondait !', r: 'Oui, papi.' },
  bebe: { n: 'Moi bébé', q: 'pour bouder', qui: 'k-bebe', ciel: 'etoiles', a: 'Je me suis endormie, désolée.', b: 'Tu m’as pas dit bonne nuit !', r: 'Pauvre petit chou.' },
  zombie: { n: 'Zombie', q: 'le lundi matin', qui: 'k-zombie', ciel: 'ville', a: 'Réunion à 8 h, tu es prêt ?', b: 'Pas… avant… le café…', r: 'Je t’en apporte un.' },
  diva: { n: 'Diva', q: 'pour se faire prier', qui: 'k-diva', ciel: 'theatre', a: 'Tu m’envoies une photo ?', b: 'Pas de photo. Enfin… si.', r: 'Quelle star.' },
};
/** Il marche dans la rue, de dos ; il se retourne, montre quelque chose, et repart. Tout est filmé, on enchaîne. */
const PLANCHES = { dos: [116, 16], recule: [136, 24], montre: [142, 36] };
const planches = {}; // gardées en mémoire, pour qu'il ne disparaisse pas d'un geste à l'autre
const planche = (q) => (planches[q] ??= Object.assign(new Image(), { src: `img/${q}.webp` })).decode().catch(() => {});
function promene(actes, parle) {
  couche.insertAdjacentHTML('beforeend', '<video class="clip" muted playsinline preload="auto" src="v/rue.mp4" poster="v/rue.jpg"></video><div class="marcheur"><i></i></div><p class="bulle dansrue"></p>');
  const t = tour, v = couche.querySelector('video'), m = couche.querySelector('.marcheur'), f = m.firstChild, b = couche.querySelector('.dansrue'), total = actes.reduce((a, x) => a + x[1], 0);
  let debut = performance.now(), la = -1; v.playbackRate = .75;
  const image = (ms) => {
    if (t !== tour || !m.isConnected) return; requestAnimationFrame(image);
    let s = (ms - debut) / 1000; if (s >= total) { debut = ms; s = 0; la = -1; v.currentTime = 0; } if (s < 0) s = 0;
    let i = 0; while (s >= actes[i][1]) s -= actes[i++][1];
    const [q, d, mot] = actes[i], [w, n] = PLANCHES[q], p = (s * 12 | 0) % n, k = q === 'montre' ? Math.min(n - 1, s * 12 | 0) : q === 'recule' ? n - 1 - p : p; // (à reculons : ses pas joués à l'envers, comme dans l'appli)
    if (i !== la) {
      la = i; f.style.backgroundImage = `url(img/${q}.webp)`; f.style.backgroundSize = `${n * 100}% 100%`; f.style.aspectRatio = `${w}/300`; m.className = 'marcheur ' + q;
      if (q === 'montre') v.pause(); else v.play().catch(() => {});
      b.classList.toggle('la', !!mot); if (mot) { const r = m.getBoundingClientRect(); LETTRES(b, nb(mot), r.left + r.width / 2, r.top + r.height * .3); bruit('pop', .4); parle?.(); parle = null; }
    }
    f.style.backgroundPositionX = k / (n - 1) * 100 + '%';
    // (un quart de tour rapide d'un geste à l'autre)
    f.style.transform = `scaleX(${(q === 'montre' ? -1 : 1) * Math.min(1, .12 + Math.min(s, d - s) * 8)})`;
  };
  Promise.all(actes.map((x) => planche(x[0]))).then(() => { debut = performance.now(); requestAnimationFrame(image); });
}
const BALADE = [['dos', 2.6, 'Viens, je te montre ma rue.'], ['recule', 2.5, 'Ici, le meilleur fleuriste.'], ['montre', 3, 'Rouges ou roses ?'], ['dos', 2.2, 'Allez, café !']];
/* les moments à toucher */
const BIENTOT = 'Ces gestes sont déjà sur clikme.fr.';
const MOMENTS = {
  fleurs: ['Des fleurs', 'img/fleurs.webp', 'Elle a eu son entretien. Passez la main sur les fleurs, elles s’ouvrent.', 'Bravo pour ton entretien !', 'Elles sont pour moi ?'],
  cafe: ['Un café', 'img/table.jpg', 'L’heure est écrite dans la mousse. Remuez avec le doigt : c’est oui.', 'Je t’ai servi quelque chose.', 'J’arrive.'],
  paume: ['Je pense à toi', 'img/ange.jpg', 'Il a laissé l’empreinte de son pouce. Posez le vôtre dessus et gardez-le.', 'Pose ton doigt là.', 'Moi aussi, je pense à toi.'],
  bougies: ['Les bougies', 'img/gateau-allume.webp', 'Elle a 26 ans aujourd’hui. Gardez le doigt appuyé pour souffler, et regardez le ciel.', 'Fais un vœu.', 'Ne me demande pas mon vœu.'],
  balade: ['Un tour', 'img/parc.webp', 'Gardez le doigt appuyé : ils marchent ensemble. Si vous lâchez, ils s’arrêtent.', 'J’ai mis mes baskets.', 'Je prends mes baskets.'],
  soiree: ['Ce soir', 'img/rooftop.webp', 'Tirez le rideau sur le côté : derrière, la soirée a déjà commencé.', 'Regarde derrière.', 'Je prends ma veste.'],
  souffle: ['Le souffle', 'img/normal.jpg', 'Ses mots sont cachés dans un pissenlit. Gardez le doigt appuyé pour souffler.', 'Souffle.', 'Pfiou. Merci.'],
  lucioles: ['Les lucioles', 'img/plage.jpg', 'Posez le doigt dans la nuit et attendez : elles écrivent ce qu’il lui dit.', 'Tu hésites encore ?', 'Alors j’ose.'],
  aurore: ['L’aurore', 'img/espace.jpg', 'Sa voix est devenue une aurore. Touchez le ciel pour l’écouter, puis caressez-la.', 'Je t’ai parlé cette nuit.', 'Encore une fois.'],
};
const rep = (...l) => { const d = document.createElement('div'); d.className = 'rep'; l.forEach(([t, f, c]) => { const b = document.createElement('button'); b.textContent = t; b.className = c ?? ''; b.onclick = () => { reveille(); bruit('clic', .4); f(b); }; d.append(b); }); $('msgs').append(d); return d; };
/** On joue le moment en haut de la conversation ; sa réponse arrive dans les messages. */
const vivre = (cle, options, reponse) => new Promise((r) => VIVRE.joue(cle, options, r, reponse));
/** Ce qu'on vient de créer se pose dans la conversation : l'image remonte, les messages arrivent dessous. */
const envoie = async (...l) => {
  const t = tour; tel.classList.remove('haut'); tel.classList.add('fil', 'envoye'); const n = l[0][0] === 'lui' ? 2 : 1; mots(...l.slice(0, n)); bruit('whoosh', .55); // (sa phrase arrive avec sa bulle)
  for (const m of l.slice(n)) { await attends(1500); if (t !== tour) return false; ajoute(...m); bruit(m[0] === 'lui' ? 'ding' : 'pop', .4); }
  return t === tour;
};

/** La messagerie classique : son en-tête, ses messages, sa barre. */
function classique(avant = []) {
  couche.innerHTML = '<div class="wa"><div class="wt"><img src="img/elodie-selfie.webp" alt=""><p><b>Élodie</b><span>en ligne</span></p></div><div class="wf"></div><div class="wb"><p>Message</p><i><svg viewBox="0 0 24 24"><path d="M4 12l16-8-5 16-3.5-6z"/></svg></i></div></div>';
  const t = tour, d = (ms) => attends(ms).then(() => t === tour), fil = couche.querySelector('.wf'), etat = couche.querySelector('.wt span'), champ = couche.querySelector('.wb p');
  const pose = (qui, x, h) => fil.insertAdjacentHTML('beforeend', `<p${qui === 'moi' ? ' class="m"' : ''}>${nb(x)}<i>${h}${qui === 'moi' ? ' ✓✓' : ''}</i></p>`);
  avant.forEach((m) => pose(...m));
  return {
    lui: async (x, h, apres = 700) => { champ.className = 'tape'; for (let i = 1; i <= x.length; i++) { champ.textContent = x.slice(0, i); if (!await d(38)) return false; } if (!await d(350)) return false; champ.className = ''; champ.textContent = 'Message'; pose('moi', x, h); bruit('pop', .35); return d(apres); },
    elle: async (x, h, apres = 900) => { etat.textContent = 'écrit…'; fil.insertAdjacentHTML('beforeend', '<p class="pts"><u></u><u></u><u></u></p>'); if (!await d(1300)) return false; fil.lastChild.remove(); etat.textContent = 'en ligne'; pose('elle', x, h); bruit('pop', .35, .85); return d(apres); },
    part: () => couche.firstChild.classList.add('part'),
  };
}

/* ───── les questions : la question, la réponse, ce que montre le téléphone ───── */
const SA_PLACE = 'https://www.clikme.fr/m?code=SU5Y-UAMN'; // (code gratuit créé par marius, 27/12 18 h 43)
/** New York la nuit, qui vit : fenêtres, voitures, avion, vapeur. « onde » : les fenêtres s'allument de proche en proche. */
function ville(t, onde = false) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.id = 'ville'; c.width = 1114; c.height = 1029; $('voile').replaceChildren(c);
  const fond = Object.assign(document.createElement('canvas'), { width: 1114, height: 1029 }), f = fond.getContext('2d');
  const [nuit, jour, nuages] = ['ny-eteinte.jpg', 'ny-allumee.jpg', 'ny-nuages.webp'].map((n) => Object.assign(new Image(), { src: `img/${n}` }));
  const F = FENETRES, total = F.length / 4, calme = matchMedia('(prefers-reduced-motion: reduce)').matches; let vise = 0, la = 0, avant = 0, reste = 1;
  const ordre = [...Array(total).keys()], arcs = [], milieu = (k) => { const i = ordre[k] * 4; return [F[i] + F[i + 2] / 2, F[i + 1] + F[i + 3] / 2]; };
  if (onde) { const loin = (i) => Math.hypot(F[i * 4] - 640, (F[i * 4 + 1] - 560) * 1.25) * (.45 + 1.1 * (Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1)); ordre.sort((p, q) => loin(p) - loin(q)); }
  const une = (k, d) => { const i = ordre[k] * 4; f.drawImage(d ? jour : nuit, F[i], F[i + 1], F[i + 2], F[i + 3], F[i], F[i + 1], F[i + 2], F[i + 3]); };
  const halo = (X, Y, r, col, a) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); };
  const absents = []; // ceux qui éteignent un instant : la ville vit
  const RUES = [[602, 655, 574, 806, 3], [540, 850, 519, 955, 6], [980, 880, 987, 955, 5]], VAPEUR = [[196, 792, 1], [612, 808, 1.15], [858, 706, .9], [352, 655, .8], [1010, 742, 1]];
  const vit = (ms) => { // la ville, image par image
    if (t !== tour || !c.isConnected) return; requestAnimationFrame(vit);
    if (ms - avant < 30) return; avant = ms; const s = calme ? 3 : ms / 1000;
    if (onde) reste += vise > la ? .3 + la * .045 : 0; // (de un à deux, de deux à quatre : l'onde grandit avec la ville)
    for (let n = onde ? reste | 0 : Math.max(1, Math.abs(vise - la) / 14 | 0); n-- > 0 && la !== vise;) {
      if (onde) { reste--; if (la && arcs.length < 26) arcs.push([milieu(Math.random() * la | 0), milieu(la), s]); }
      vise > la ? une(la++, 1) : une(--la, 0);
    }
    if (!calme && la > 40 && Math.random() < .5) { const i = Math.random() * la | 0; une(i, 0); absents.push([i, s + .6 + Math.random() * 2.5]); }
    while (absents.length && (absents[0][1] < s || absents.length > 40)) { const [i] = absents.shift(); if (i < la) une(i, 1); }
    x.globalCompositeOperation = 'source-over'; x.drawImage(fond, 0, 0);
    const o = s * 26 % 1114; x.globalCompositeOperation = 'lighten'; x.drawImage(nuages, o, 0); x.drawImage(nuages, o - 1114, 0);
    x.globalCompositeOperation = 'lighter';
    halo(507, 300, 150, '255,196,110', .16 + .07 * Math.sin(s * 1.3)); // l'Empire State respire
    for (const [X, Y, k] of [[507, 146, 0], [770, 318, .5], [86, 354, .9], [930, 503, .3]]) if ((s + k) % 1.6 < .8) halo(X, Y, 8, '255,60,50', .9);
    const a = s * 62 % 1700 - 200, ay = 236 - a * .1; x.fillStyle = '#fff'; halo(a, ay, 7, '255,240,220', .9); if (s % 1 < .16) halo(a - 9, ay + 1, 20, '255,255,255', 1); if (s % 1 > .5 && s % 1 < .66) halo(a + 8, ay, 13, '255,50,50', 1); // l'avion
    const h = 1250 - s * 75 % 1500, hy = 415 + 14 * Math.sin(s * .5); halo(h, hy, 9, '255,244,220', 1); if (s * 1.4 % 1 < .3) halo(h + 13, hy - 3, 13, '255,45,40', 1); // l'hélicoptère, au ras des toits
    for (let i = 0; i < 6; i++) { const u = (s * .09 + i / 6) % 1; halo(1010 + 104 * u, 572 - 34 * u, 6, i % 2 ? '255,240,210' : '255,190,120', .9); } // le pont
    for (const [X, Y, X2, Y2, r] of RUES) for (let i = 0; i < 9; i++) { // les voitures : phares qui descendent, feux rouges qui remontent
      const bas = i % 2, u = (s * (.07 + i % 3 * .015) + i / 9) % 1, v = bas ? u : 1 - u, q = r * (.45 + .75 * v), e = (bas ? -.7 : .9) * r * (.5 + v);
      halo(X + (X2 - X) * v + e, Y + (Y2 - Y) * v, q * 1.6, bas ? '255,236,190' : '255,48,30', Math.min(1, 8 * u, 8 * (1 - u)));
    }
    while (arcs.length && s - arcs[0][2] > 1.1) arcs.shift();
    for (const [[X, Y], [X2, Y2], d] of arcs) { // un message part d'une fenêtre et en allume une autre
      const u = (s - d) / 1.1, haut = 40 + Math.hypot(X2 - X, Y2 - Y) * .35, p = (k) => [X + (X2 - X) * k, Y + (Y2 - Y) * k - haut * 4 * k * (1 - k)];
      for (let n = 0; n < 9; n++) { const k = Math.min(1, u * 1.35) - n * .03; if (k > 0) { const [a, b] = p(k); halo(a, b, 9 - n * .7, n ? '255,150,190' : '255,240,225', (1 - n / 9) * Math.min(1, (1.1 - u) * 5)); } }
      if (u > .7) halo(X2, Y2, 34, '255,205,130', (1 - u) * 2.4);
    }
    x.globalCompositeOperation = 'source-over';
    for (const [X, Y, k] of VAPEUR) for (let i = 0; i < 7; i++) { const u = (s * .13 + i / 7) % 1; halo(X + 46 * u * u * k + 9 * Math.sin(s * .9 + i * 2 + X) * u, Y - 125 * u * k, (9 + 36 * u) * k, '205,200,212', .3 * Math.min(1, u * 6) * (1 - u)); } // la vapeur des toits
  };
  const pret = Promise.all([nuit.decode(), jour.decode(), nuages.decode()]).catch(() => {}).then(() => { if (t === tour) { f.drawImage(nuit, 0, 0); requestAnimationFrame(vit); } });
  return { total, pret, calme, vise: (n) => { vise = n; } };
}

/* ───── le Super Mini-moi : le vrai jeu de l'appli (super.js). Il vole jusqu'au message, le soulève, le porte à son amie, qui reçoit des cœurs ───── */
let vol = null;
/** Rend vrai quand il est rassis et que le message a son liseré d'or, faux si on est parti ailleurs. */
async function souleve(message, t = tour) {
  vol = new AbortController(); const corps = $('d'), [w] = CORPS.super;
  // (son corps seul, sans le vide autour de son image)
  const image = { getBoundingClientRect: () => { const r = corps.getBoundingClientRect(), s = r.width / w; return { left: r.left + 10 * s, top: r.top + 8 * s, width: 203 * s, height: 309 * s }; } };
  message.setAttribute('data-message-garde', '');
  const bien = await SUPER.joue('soulever', { ecran: tel, message, corps, image, autre: $('g'), clips: {}, arret: vol.signal, part: () => { tel.querySelector('canvas.pm-super').style.filter = CIELS[monde.ciel]?.lum ?? ''; } });
  if (t !== tour) return false; if (!bien || CALME) message.classList.add('or'); return true;
}
const CALCUL = `<div class="regle"><label for="part">Ceux qui paient<output id="o-part"></output><input id="part" type="range" min="1" max="50" value="5"></label><div class="foule" aria-hidden="true">${'<i></i>'.repeat(100)}</div><label for="panier">Ce que chacun dépense par an<output id="o-panier"></output><input id="panier" type="range" min="6" max="120" step="1" value="48"></label><p class="sous">Un Mini-moi par mois à 3 € et huit films par an à 1,50 €.</p><p class="res"><b id="o-total"></b><span>par an, hors TVA, pour un million d’utilisateurs</span></p><p class="sous">Estimation, pas un résultat. Avant les coûts d’IA et les commissions. Bougez les curseurs pour essayer la vôtre.</p></div>`;
async function chiffres() {
  nu(); mots(); outils.innerHTML = nb(CALCUL); dire('Bientôt : un nouveau Mini-moi chaque mois.', 'Répondre est gratuit. On paie pour créer.'); pret(true, 'Et maintenant ?'); scrollTo(0, 0);
  const t = ++tour, d = (ms) => attends(ms).then(() => t === tour), foule = [...document.querySelectorAll('.foule i')];
  const compte = () => {
    const p = +$('part').value, e = +$('panier').value, ht = 1e6 * p / 100 * e / 1.2;
    $('o-part').textContent = nb(`${p} sur 100`); $('o-panier').textContent = nb(euros(e)); foule.forEach((n, i) => n.classList.toggle('oui', i < p));
    $('o-total').textContent = nb(millions(ht / 1e6));
  };
  $('part').oninput = $('panier').oninput = () => { reveille(); compte(); }; compte();
  met({ ciel: 'etoiles', g: '', d: '', objet: '', air: 'lucioles', photo: null }, false); chez(''); musique('calme', .16); monde.seul = true;
  // ceux des mois suivants attendent chacun sur son nuage, en silhouette
  const file = Object.keys(DU_MOIS), ombre = (qui) => { const n = document.createElement('div'); n.className = 'attente-mois'; n.dataset.qui = qui; n.innerHTML = `<img src="img/${qui}-ombre.webp" alt=""><img src="img/nuage.webp" alt=""><b>${DU_MOIS[qui][0]}</b>`; return n; };
  const range = () => couche.querySelectorAll('.attente-mois:not(.vient)').forEach((n, i) => { n.style.setProperty('--i', i); n.dataset.i = i; });
  couche.append(...file.slice(1).map(ombre)); range();
  const arrive = (qui) => { pose('d', qui); $('d').classList.remove('descend'); void $('d').offsetWidth; $('d').classList.add('descend'); bruit('stinger', .25); };
  if (!await d(500)) return; arrive(file[0]);
  const parle = (qui) => dit('d', DU_MOIS[qui][1], 3600);
  if (!await d(1100)) return; parle(file[0]); if (CALME) return;
  for (let k = 1; ; k++) { // un mois passe : le suivant quitte l'ombre et prend la place
    if (!await d(5400)) return; const n = couche.querySelector('.attente-mois'); n.classList.add('vient'); range(); pose('d', '');
    if (!await d(650)) return; n.remove(); couche.append(ombre(file[(k + 2) % 3])); range(); arrive(file[k % 3]);
    if (!await d(1100)) return; parle(file[k % 3]);
  }
}

const DOUTES = [
  ['Et si mes amis ne l’ont pas ?', 'Kilian envoie un lien. Élodie l’ouvre, dit son prénom et son mois de naissance, et lui répond. Rien à installer, pas de compte.',
    () => { met({ ciel: 'couchant', g: '', d: 'k-diva', objet: '', air: 'lucioles', photo: null }, false); $('libre').hidden = false; $('placeb').lastElementChild.textContent = 'La place d’Élodie'; $('placeb').onclick = null; dit('d', 'Tu viens ?', 4000); }],
  ['Et si WhatsApp vous copie ?', 'Copier un effet, oui. Mais WhatsApp doit rester simple pour tout le monde. Nous, nous ne faisons que ça.<br>Vos Mini-moi, vos gestes filmés et vos souvenirs à deux s’accumulent ici. Et les commerçants font entrer leurs clients : un avis laissé, un Mini-moi offert.',
    () => { met({ ciel: 'etoiles', g: 'elodie-demon', d: 'kilian-demon', objet: '', air: '', photo: null }, false); dit('g', 'Qu’ils essaient.', 4000); }],
  ['Qui l’a essayé ?', 'Une cinquantaine de personnes. Elles ont aimé, et nous ont demandé une scène plus interactive. C’est fait : elle réagit maintenant à ce qu’on écrit.<br>« J’adore cette app, je n’ai pas forcément besoin d’écrire pour dire ce que je ressens. Top ! »<small>Jade, 21 ans</small>',
    () => { met({ ciel: 'pont', g: 'elodie-ange', d: 'k-vieux', objet: '', air: '', photo: null }, false); }],
];

/* ───── l'accueil : qui parle, son message, le décor où il prend vie, les deux Mini-moi ───── */
const VIVANT = ['On va danser ?', '21:14'], FIL = [['lui', 'T’es rentré ?', '21:10'], ['moi', 'Oui, à l’instant.', '21:12'], ['lui', 'Je m’ennuie.', '21:14']];

/* ───── les étapes ───── */
const ETAPES = [
  { // l'accueil : une conversation classique, et d'un coup la même prend vie ; l'orage et le soleil sont gardés pour l'étape 3
    t: 'Et si vos messages prenaient vie ?', p: 'Trois minutes avec Kilian et Élodie. Mettez le son.', b: 'Commencer',
    async joue() {
      const t = tour, d = (ms) => attends(ms).then(() => t === tour); converse();
      const [mot, h] = VIVANT; tel.classList.add('plein'); const c = classique(FIL);
      if (!await d(500)) return; // (le décor se pose derrière, sans se voir)
      met({ ciel: 'theatre', g: 'elodie-demon', d: 'k-diva', objet: '', air: '', photo: null }, false); mots(...FIL.slice(1).map(([q, x]) => [q, nb(x)]), ['moi', nb(mot)]);
      if (!await d(900) || !await c.lui(mot, h, 60)) return;
      c.part(); bruit('whoosh', .4); dit('d', mot); if (!await d(600)) return; tel.classList.remove('plein'); couche.replaceChildren(); // (une seule fois : la scène reste vivante)
    },
  },
  { // la conversation classique
    t: 'Une conversation, aujourd’hui.', p: 'Kilian prend des nouvelles d’Élodie, sur une messagerie classique.', b: 'La même, sur ClikMe',
    async joue() {
      const t = tour, d = (ms) => attends(ms).then(() => t === tour);
      met({ ciel: 'soleil', g: '', d: '', objet: '', air: '', photo: null }); chez(''); musique(''); pret(false); tel.classList.add('fil');
      const { lui, elle } = classique();
      if (!await d(700) || !await lui('Coucou, ça va ?', '18:04') || !await elle('Ça va super mal.', '18:05') || !await lui('Je passe te prendre dans 5 minutes et on va se boire un café, ok ?', '18:05') || !await elle('Ça va déjà mieux.', '18:06')) return;
      dire('Quatre lignes de texte.', 'Elle n’en peut plus, il trouve les mots, elle se sent mieux. Et rien de tout ça ne se voit.'); pret(true);
    },
  },
  { // la même, sur ClikMe : une phrase, puis un bouton, et on voit ce que chacun déclenche
    t: 'La même conversation, sur ClikMe.', p: 'Les mêmes mots. Regardez ce qu’ils déclenchent au-dessus.', b: 'Comment ça marche ?',
    async joue() {
      const t = tour, d = (ms) => attends(ms).then(() => t === tour);
      musique(''); pret(false); mots(); converse();
      met({ ciel: 'voile', g: '', d: '', objet: '', air: '', photo: null }, false);
      setTimeout(() => t === tour && pret(true), 43000);
      musique('calme', .14); if (!await d(500) || !await duCiel(t)) return;
      if (!await d(500) || !await tape('Coucou, ça va ?')) return;
      dit('d', 'Coucou, ça va ?', 2300); if (!await d(1700) || !await recoit('Ça va super mal.', t, 1300)) return;
      dire('Une phrase, et l’orage arrive.', '« Ça va super mal. » Le ciel se couvre, elle ferme les yeux. Cette fois, ça se voit.');
      met({ ciel: 'orage' }, false); dit('g', 'Ça va super mal.', 3200); musique('tristesse', .16); if (!await d(3000)) return;
      met({ ciel: 'pluie', g: 'elodie-fatigue' }, false); if (!await d(900)) return; if (!await tape('Je passe te prendre dans 5 minutes et on va se boire un café, ok ?')) return;
      dit('d', 'On va se boire un café ?', 2800); if (!await d(2300)) return;
      dire('Un bouton, et la buée se pose.', 'Il ouvre le « + », choisit la buée, et lui écrit un petit mot dedans.');
      if (!await touche(vers('.ajout'))) return;
      tiroir('<div class="rang">' + vignette('x', 'fleurs', ' class="i-fleurs" style="background-image:url(img/fleurs.webp)">', 'Des fleurs') + vignette('x', 'cafe', ' style="background-image:url(img/table.jpg)">', 'Un café') + vignette('x', 'buee', ' style="background:linear-gradient(#8fa0bd,#c9d2df)"><b class="mot">ça ira</b>', 'La buée') + '</div>');
      if (!await d(500) || !await touche(vers('#tiroir [data-c=buee]'))) return; lache(); tiroir(''); musique('calme', .16);
      if (!await d(850)) return;
      await vivre('buee', { mots: 'ça ira mieux' }, () => { if (t === tour) { ilPleut(false); mots(['moi', nb('Je passe te prendre dans 5 minutes et on va se boire un café, ok ?')], ['lui', 'Ça va déjà mieux.']); } }); if (t !== tour) return;
      met({ ciel: 'splendide', g: 'elodie-ange' }, false); VIVRE.ferme(); pret(true);
      dire('Et le soleil revient.', 'Quatre messages, les mêmes que tout à l’heure. Mais cette fois, on a tout vu.');
    },
  },
  { // le selfie
    t: 'Au départ, un selfie.', p: 'Kilian n’a donné qu’une photo. Touchez le bouton pour la prendre.', b: 'Prendre le selfie',
    joue() {
      met({ ciel: 'etoiles', g: '', d: '', objet: '', air: '', photo: null }); chez(''); tel.classList.add('haut'); musique('calme', .14);
      couche.innerHTML = '<button class="selfie" aria-label="Prendre le selfie"><img src="img/kilian-selfie.webp" alt="Kilian se prend en photo"><b></b></button>';
      const prend = async () => {
        const t = tour; bruit('clic', .8); pret(false); couche.firstChild.classList.add('pris'); await attends(700); if (t !== tour) return;
        couche.innerHTML = '<div class="ne"><img src="img/minimoi.webp" alt="Le Mini-moi de Kilian"></div>'; bruit('zip', .4); bruit('ding', .4);
        dire('Voici son Mini-moi.', 'Une seule photo a suffi. À partir de maintenant, c’est lui qui parle pour Kilian.'); pret(true, 'Voir ce qu’il sait faire');
      };
      couche.firstChild.onclick = prend; pret(true, 'Prendre le selfie', prend);
    },
  },
  { // un Mini-moi pour chaque situation, choisi dans la barre de la conversation
    t: 'Une tête, une réponse.', p: 'Élodie écrit. Kilian touche une tête, et ce Mini-moi répond pour lui.', b: 'Et avec un bouton ?',
    joue() {
      musique('calme', .14); converse(); let auto; const cles = Object.keys(SITUATIONS);
      met({ ciel: 'soleil', g: '', d: 'kilian-ange', seul: true, objet: '', air: '', photo: null }, false); tel.classList.add('seuls');
      const joueUn = async (k, main) => {
        const s = SITUATIONS[k], t = ++tour, d = (ms) => attends(ms).then(() => t === tour);
        $('bd').classList.remove('la'); ecrit(false); if (!main) lache(); mots(['lui', nb(s.a)]); bruit('ding', .3);
        const b = vers(`#tiroir [data-c=${k}]`); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
        if (main) { if (!await d(1000) || !await touche(b, t)) return; lache(); }
        presse(b, '#tiroir .v'); vers('.tetes img').src = s.img ?? `img/${s.qui}.webp`; dire(`${s.n}, ${s.q}.`, 'Kilian touche une tête, et ce Mini-moi répond pour lui. Essayez-les.');
        couche.replaceChildren(); tel.classList.toggle('clips', !s.qui);
        if (!s.qui) { $('fond').style.backgroundImage = 'url(v/rue.jpg)'; ilPleut(false); document.documentElement.style.setProperty('--sol', '#3a2a22'); }
        else met({ ciel: s.ciel, g: '', d: s.qui, seul: true, objet: '', air: '', photo: null });
        if (!await d(500)) return; // (sa réponse et sa bulle partent ensemble)
        if (s.qui) { ajoute('moi', nb(s.b)); dit('d', s.b); } else promene(BALADE, () => ajoute('moi', nb(s.b)));
        if (!await d(s.qui ? 1500 : 4300) || !await recoit(s.r, t, 1000)) return;
        const suite = cles[cles.indexOf(k) + 1]; if (main && suite) auto = setTimeout(() => t === tour && joueUn(suite, true), s.qui ? 2200 : 4200);
      };
      tiroir('<div class="rang">' + cles.map((k) => { const s = SITUATIONS[k]; return vignette('s', k, `><img src="${s.img ?? `img/${s.qui}.webp`}" alt="">`, s.n.replace('Moi à ', '').replace('Moi bébé', 'Bébé')); }).join('') + '</div>');
      document.querySelectorAll('#tiroir .v').forEach((b) => b.onclick = () => { reveille(); clearTimeout(auto); bruit('clic', .4); joueUn(b.dataset.c); }); joueUn('tous', true);
    },
  },
  { // les moments : un bouton de la conversation, et Élodie reçoit quelque chose à toucher
    t: 'Un bouton, et ça se vit.', p: 'Kilian touche « Des fleurs ». Élodie les reçoit, et vous faites le geste à sa place.', b: 'Et avec une photo ?',
    joue() {
      converse(); musique('calme', .14); let libre = true;
      met({ ciel: 'couchant', g: 'elodie-ange', d: 'kilian-ange', objet: '', air: '', photo: null }, false); mots(['lui', nb('J’ai eu mon entretien !')]);
      let tout = false;
      const choix = () => {
        tiroir('<div class="rang">' + Object.entries(MOMENTS).slice(0, tout ? 9 : 3).map(([k, m]) => vignette('m', k, ` class="i-${k}" style="background-image:url(${m[1]})">`, m[0])).join('') + (tout ? '' : '<button type="button" class="v plus"><i>+6</i>En voir d’autres</button>') + '</div>');
        document.querySelectorAll('#tiroir [data-c]').forEach((b) => b.onclick = () => { reveille(); lache(); bruit('clic', .4); ouvre(b.dataset.c); });
        const p = vers('#tiroir .plus'); if (p) p.onclick = () => { tour++; lache(); tout = true; bruit('pop', .3); choix(); vers('#tiroir .rang').scrollTo({ left: 190, behavior: 'smooth' }); };
      };
      const ouvre = async (k) => {
        const t = ++tour, m = MOMENTS[k]; libre = false; tiroir(''); musique(k === 'soiree' || k === 'aurore' ? '' : 'calme', .1); ilPleut(false); ecrit(false);
        tel.classList.add('vit'); $('bg').classList.remove('la'); $('bd').classList.remove('la'); dire(m[0] + '.', m[2]); mots(['moi', nb(m[3])]);
        await vivre(k, {}, () => { if (t === tour) { ajoute('lui', nb(m[4])); bruit('ding', .3); } }); if (t !== tour) return;
        await attends(1200); if (t !== tour) return; VIVRE.ferme(); tel.classList.remove('vit'); musique('calme', .14); choix();
        dire('Et la conversation continue.', 'Un bouton, un geste, une réponse. Essayez-en un autre. ' + BIENTOT);
      };
      choix(); const t = tour;
      (async () => { await attends(1700); if (t !== tour || !libre || !await touche(vers('#tiroir [data-c=fleurs]'), t)) return; lache(); ouvre('fleurs'); })();
    },
  },
  { // la scène : une photo jointe, et son Mini-moi la commente
    t: 'Une photo, et elle raconte.', p: 'Kilian joint une photo, un Mini-moi s’assoit au bord et la commente. Changez sa phrase, puis envoyez.', b: 'Et les grands jours ?',
    joue() {
      converse(); musique('calme', .14); mots(); tel.classList.add('photo');
      tiroir('<div class="rang">' + [['burger', 'Le burger'], ['cafe', 'Le café'], ['parc', 'Le parc'], ['rooftop', 'Le toit'], ['rue', 'La balade']].map(([k, n]) => vignette('photo', k, ` style="background-image:url(${k === 'rue' ? 'v/rue.jpg' : `img/${k}.webp`})">`, n)).join('')
        + '</div><div class="qui"><span>Qui parle ?</span>' + ['g', 'd'].map((k) => `<button type="button" class="q" data-t="qui" data-c="${k}"><img alt=""><b></b></button>`).join('') + '</div>');
      champ.readOnly = false; const boite = $('tiroir');
      const rue = () => { const x = nb(champ.value.trim() || REPLIQUES.rue.d); couche.replaceChildren(); promene([['dos', 1.8, ''], ['recule', 4.8, x]]); return x; };
      const lance = () => { const txt = nb(champ.value.trim() || REPLIQUES[photo][parleur]); if (photo === 'rue') rue(); else dit(parleur, txt); return txt; };
      const cadre = () => {
        couche.replaceChildren(); mots(['lui', nb(DEMANDES[photo])]);
        if (photo === 'rue') { rue(); $('fond').style.backgroundImage = 'url(v/rue.jpg)'; ilPleut(false); }
        else met({ ciel: 'pont', photo: photo + '.webp', ...DUOS[photo], objet: '', air: '' }, false);
        if (DUOS[photo]) boite.querySelectorAll('.q').forEach((b) => { const q = DUOS[photo][b.dataset.c]; b.firstChild.src = `img/${q}.webp`; b.lastChild.textContent = NOMS[q]; });
        presse(boite.querySelector(`[data-t=photo][data-c=${photo}]`), '[data-t=photo]'); presse(boite.querySelector(`[data-t=qui][data-c=${parleur}]`), '[data-t=qui]');
        boite.querySelector('.qui').hidden = photo === 'rue';
      };
      champ.value = phrase || REPLIQUES[photo][parleur]; champ.oninput = () => { phrase = champ.value; };
      boite.querySelectorAll('.v,.q').forEach((b) => b.onclick = () => {
        if (b.dataset.t === 'photo') photo = b.dataset.c; else parleur = b.dataset.c;
        if (!phrase.trim()) champ.value = REPLIQUES[photo][parleur];
        bruit(b.dataset.t === 'photo' ? 'whoosh' : 'clic', .4); cadre(); if (photo !== 'rue') lance();
      });
      const t = tour; cadre(); setTimeout(() => t === tour && photo !== 'rue' && lance(), 700);
      const envoi = async () => {
        if (champ.readOnly) return; champ.readOnly = true; champ.blur(); pret(false); tour++; const txt = lance(), mien = tour; tiroir(''); tel.classList.remove('photo'); champ.value = '';
        dire('Elle arrive dans la conversation.', 'Élodie la voit s’animer en haut, et la discussion continue juste en dessous.');
        if (!await envoie(['lui', nb(DEMANDES[photo])], ['moi', txt], ['lui', phrase.trim() ? 'Mais arrête, je suis au bureau !' : RETOURS[photo]]) || mien !== tour) return;
        pret(true);
      };
      $('barre').onsubmit = (e) => { e.preventDefault(); reveille(); envoi(); }; pret(true, 'L’envoyer à Élodie', envoi);
    },
  },
  { // le film
    t: 'Une idée, et c’est un film.', p: 'Pour les grands jours, Kilian écrit une idée. Une à deux minutes plus tard, leur film à deux est prêt.', b: 'Et quand le ton monte ?',
    joue() {
      converse(); mots(['lui', nb('Quelle journée…')]); musique('calme', .16); pret(false);
      met({ ciel: 'couchant', g: 'elodie-ange', d: 'kilian-demon', objet: '', air: '', photo: null }, false);
      (async () => {
        const t = tour; await attends(900); if (t !== tour || !await touche(vers('.ajout'))) return; tiroir(PLUS()); await attends(450); if (t !== tour || !await touche(vers('#tiroir [data-c=film]'))) return;
        lache(); tiroir(''); champ.placeholder = 'Votre idée de film'; const ok = await tape('On danse sur la Lune.', t); champ.placeholder = 'Écrire à Élodie'; if (ok) pretFilm();
      })();
      const pretFilm = () => pret(true, 'Voir leur film', async () => {
        pret(false); const t = tour; musique(''); tel.classList.add('plein');
        couche.innerHTML = '<div class="noir"></div><video class="clip f" playsinline preload="auto" src="v/film.mp4" poster="v/film.jpg" aria-label="L’Ange d’Élodie et le Démon de Kilian dansent sur la Lune"></video><div class="clap">On danse sur la Lune</div>';
        const v = couche.querySelector('video'); v.muted = muet;
        // (le lancer dans le geste, puis l'arrêter : le téléphone garde alors le droit de jouer le son)
        try { await v.play(); v.pause(); v.currentTime = 0; } catch {}
        bruit('stinger', .5); await attends(1300); if (t !== tour) return;
        couche.querySelector('.clap').remove(); v.play().catch(() => {});
        let fait = false;
        const arrive = async () => {
          if (fait || t !== tour) return; fait = true; v.muted = true; v.loop = true; v.currentTime = 0; v.play().catch(() => {}); musique('calme', .16); tel.classList.remove('plein');
          dire('Et il arrive dans leur conversation.', 'Il s’installe en haut, les messages continuent dessous. Texte, scène ou film : c’est toujours une façon de se parler. Celle-ci coûte 2 €.');
          if (!await envoie(['moi', 'On danse sur la Lune.'], ['sys', 'Votre film est arrivé'], ['lui', 'Tu m’as marché sur l’aile.'])) return;
          rep(['Revoir avec le son', () => { musique(''); v.loop = false; v.muted = muet; v.currentTime = 0; v.play().catch(() => {}); v.onended = () => { v.muted = true; v.loop = true; v.play().catch(() => {}); if (t === tour) musique('calme', .16); }; }]); pret(true);
        };
        v.onended = arrive; setTimeout(arrive, 11000);
      });
    },
  },
  { // une dispute, et l'un des deux en fait une scène : ses messages restent dans le fil, la scène se joue au-dessus
    t: 'Une dispute ? Faites‑en une scène.', p: 'Le ton monte entre Élodie et Kilian. Regardez ce qu’il fait de leurs messages.', b: 'Et au quotidien ?',
    joue() {
      // [qui, sa phrase, seconde du film, haut du chapeau (x, y), bouche (x, y)]
      const SCENES = { // (k : la part de l'image coupée à gauche)
        western: { nom: 'Le western', k: .57, sol: '#3b2318', dit: [['g', 'Tu avais dit 20 h.', .5, .36, .14, .41, .39], ['d', 'J’étais en réunion.', 3.2, .67, .08, .62, .38], ['g', 'Comme hier.', 6.3, .36, .1, .42, .37], ['d', 'Tu exagères.', 8.4, .68, .02, .64, .37], ['g', 'Le dîner est froid.', 10.55, .36, .05, .43, .37]], alt: 'Élodie et Kilian face à face dans une rue de western : elle dégaine une assiette de pâtes, il sort un mouchoir blanc', fin: ['Cinq messages, une scène.', 'La même dispute, avec un sourire à la fin. Deux autres : touchez « Le dessert » ou « Le like ».'] },
        dessert: { nom: 'Le dessert', k: .45, sol: '#1b1a1f', dit: [['g', 'Tu as mangé mon dessert.', 0.3, 0.276, 0.159, 0.302, 0.404], ['d', 'Quel dessert ?', 3.0, 0.714, 0.095, 0.665, 0.398], ['g', 'Tu as du chocolat sur le nez.', 5.6, 0.246, 0.091, 0.292, 0.429]], alt: 'Élodie interroge Kilian comme dans un vieux film policier : il a du chocolat sur le nez', fin: ['Trois messages, un polar.', 'Huit secondes, et le coupable a du chocolat sur le nez.'] },
        photo: { nom: 'Le like', k: .58, sol: '#2a1420', dit: [['g', 'Tu as liké la photo de ton ex.', 0.3, 0.37, 0.26, 0.403, 0.453], ['d', 'C’était un accident.', 3.3, 0.672, 0.164, 0.63, 0.441], ['g', 'À 3 heures du matin ?', 6.3, 0.307, 0.141, 0.369, 0.418], ['d', 'Mon pouce a glissé.', 9.3, 0.74, 0.103, 0.679, 0.433], ['g', 'Six fois ?', 12.3, 0.322, 0.137, 0.368, 0.415]], alt: 'Élodie et Kilian dans un salon de telenovela : elle lui montre le téléphone, il se défend', fin: ['Cinq messages, une telenovela.', 'Les mêmes Mini‑moi, un autre genre. Leurs mots restent les leurs.'] },
      };
      const DIT = SCENES.western.dit;
      const corps = document.body.classList, fil = () => [...$('msgs').querySelectorAll('.moi,.lui')];
      // le film prend toute la largeur et tout le haut ; le fil prend le reste, et ne monte jamais dessus
      const cale = () => {
        const bas = Math.max(tel.clientHeight - tel.clientWidth * .78, corps.contains('noir') || innerWidth > 820 ? 300 : 216); tel.style.setProperty('--bas', bas + 'px');
        while (fil().length > 1 && $('msgs').offsetHeight > bas - 76) fil()[0].remove();
      };
      const film = async (t, quoi = 'western') => { // la scène
        const S = SCENES[quoi], DIT = S.dit;
        const vivant = () => t === tour; vers('.choix-msg')?.remove(); lache(); corps.add('noir'); tel.classList.add('scene-film'); $('barre').hidden = false; pret(false);
        $('bg').classList.remove('la'); $('bd').classList.remove('la'); $('msgs').querySelectorAll('.sys,.rep').forEach((e) => e.remove()); 
        couche.innerHTML = '<div class="western"><video class="f" playsinline preload="auto" src="v/' + quoi + '.mp4" poster="v/' + quoi + '.jpg" style="object-position:' + S.k * 100 + '% 0" aria-label="' + S.alt + '"></video><p class="bulle"></p></div>';
        document.documentElement.style.setProperty('--sol', S.sol); const boite = couche.firstChild, v = boite.firstChild, bulle = boite.lastChild, l = fil(); l.forEach((p) => p.className = p.className.replace(' choisi', '') + ' attend'); cale();
        musique(''); v.muted = muet; try { await v.play(); } catch { v.muted = true; await v.play().catch(() => {}); } if (!vivant()) return;
        let i = 0, cache = Infinity; setTimeout(() => vivant() && pret(true), 9000);
        const suit = () => {
          if (!vivant()) return; const s = v.currentTime; cale();
          if (i < DIT.length && s >= DIT[i][2]) {
            const [, m, , x, y, bx, by] = DIT[i], W = v.clientWidth, H = v.clientHeight, vu = W / H / (16 / 9), X = (k) => (k - (1 - vu) * S.k) / vu * W, o = v.getBoundingClientRect();
            l.forEach((p, k) => p.classList.toggle('attend', k !== i)); i++;
            bulle.style.transition = 'none'; bulle.classList.remove('la'); bulle.textContent = nb(m); const large = bulle.offsetWidth, c = Math.max(large / 2 + 10, Math.min(W - large / 2 - 10, X(x)));
            bulle.style.left = c + 'px'; bulle.style.bottom = Math.min(boite.clientHeight - bulle.offsetHeight - 5, H - y * H + 9) + 'px'; bulle.style.setProperty('--dx', Math.max(-large / 2 + 24, Math.min(large / 2 - 24, X(x) - c)) + 'px');
            LETTRES(bulle, nb(m), o.left + X(bx), o.top + by * H); void bulle.offsetWidth; bulle.style.transition = ''; bulle.classList.add('la'); cache = s + 2;
          }
          if (s > cache) { bulle.classList.remove('la'); cache = Infinity; }
          if (!v.ended) return requestAnimationFrame(suit);
          apres();
        };
        const apres = async () => { // elle rit, et la dispute est finie
          l.forEach((p) => p.classList.remove('attend')); musique('calme', .14); for (const [m, ms] of quoi === 'western' ? [['Idiot.', 900], ['Allez, rentre.', 1300]] : []) { if (!await recoit(m, t, ms)) return; cale(); }
          await attends(1500); if (!vivant()) return; corps.remove('noir'); pret(true);
          dire(...S.fin);
          rep(...Object.entries(SCENES).sort(([a], [b]) => (a === quoi) - (b === quoi)).map(([q, x]) => [q === quoi ? 'Revoir' : x.nom, () => { fil().forEach((p) => p.remove()); x.dit.forEach(([de, m]) => ajoute(de === 'g' ? 'lui' : 'moi', nb(m))); film(++tour, q); }])); cale(); setTimeout(() => vivant() && cale(), 400);
        };
        suit();
      };
      (async () => {
        const t = ++tour, vivant = () => t === tour; converse(); musique('calme', .12); mots(); pret(false); corps.add('projection'); tel.classList.add('court');
        met({ ciel: 'tombe', g: 'elodie-demon', d: 'kilian-ange', objet: '', air: '', photo: null }, false); if (!await attends(700).then(vivant)) return;
        for (const [q, m] of DIT) {
          if (!await (q === 'g' ? recoit(m, t, 800) : tape(m, t))) return;
          $(q === 'g' ? 'bd' : 'bg').classList.remove('la'); dit(q, m); if (!await attends(1500).then(vivant)) return;
        }
        $('tete').children[2].textContent = 'en ligne'; if (!await attends(1500).then(vivant)) return; // le silence
        $('bg').classList.remove('la'); corps.add('noir'); tel.classList.remove('court'); if (!await attends(500).then(vivant)) return;
        const l = fil(); if (!await touche(l.at(-1), t)) return; $('barre').hidden = true;
        tel.insertAdjacentHTML('beforeend', '<div class="choix-msg"><span></span><button type="button"><svg viewBox="0 0 24 24"><path d="M4 10h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM4 10l-.8-3.4L18.7 2.8l.8 3.2z"/></svg>Transformer en scène</button></div>');
        const barre = vers('.choix-msg'), b = barre.lastChild; let parti = false; const go = () => { if (parti || !vivant()) return; parti = true; reveille(); bruit('clic', .5); film(++tour); }; b.onclick = go;
        for (const [n, p] of l.reverse().entries()) { p.classList.add('choisi'); barre.firstChild.textContent = nb(`${n + 1} message${n ? 's' : ''}`); bruit('pop', .25); if (!await attends(190).then(vivant)) return; }
        if (!await attends(700).then(vivant) || !await touche(b, t)) return; go();
      })();
    },
  },
  { // les mots deviennent des scènes ; et pour répondre pareil, il faut son Mini-moi : la ville s'inscrit
    t: 'Le prochain WhatsApp ne se lit pas.', p: 'Trois messages, comme on en envoie tous les jours. Regardez-les.', b: 'Vos questions',
    joue() {
      const SCENES = [ // le message, puis ce qui le remplace
        ['Pardon pour hier.', '<video loop src="v/pardon.mp4" poster="v/pardon.jpg"></video>'],
        ['Tu me manques.', '<video loop src="v/manque.mp4" poster="v/manque.jpg"></video>'],
        ['On va danser ?', '<video loop src="v/showman.mp4" poster="img/showman.jpg"></video><img src="img/k-diva-parle.webp" alt="">'],
      ];
      const histoire = async () => {
        const t = ++tour, d = (ms) => attends(ms).then(() => t === tour); nu(); outils.innerHTML = ''; pret(false); musique('calme', .16);
        met({ ciel: 'soleil', g: '', d: '', objet: '', air: '', photo: null }, false); chez(''); tel.classList.add('fil');
        classique(SCENES.map(([m], i) => ['moi', m, `21:1${i}`])); const wa = couche.firstChild, l = [...wa.querySelectorAll('.wf p')]; wa.classList.add('mue');
        if (!await d(1900)) return;
        for (const [i, p] of l.entries()) { // les mots s'en vont, la scène prend leur place
          p.classList.add('fond'); if (!await d(260)) return;
          const c = document.createElement('div'); c.className = 'jouee' + (i ? '' : ' large'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `« ${SCENES[i][0]} », joué par leurs Mini-moi`); c.innerHTML = SCENES[i][1]; p.replaceWith(c); bruit('zip', .35);
          const v = c.querySelector('video'); v.muted = v.playsInline = true; if (!CALME) v.play().catch(() => {});
          if (!i) wa.classList.add('clik'); if (!await d(1000)) return;
        }
        dire('Plus un mot. Tout est dit.', 'Les scènes jouées remplacent les messages écrits.'); pret(true); if (!await d(3600)) return;
        // de l'autre côté : Élodie reçoit une scène, et sa place est vide
        wa.classList.add('part'); converse('Kilian', 'elodie-selfie'); mots(); met({ ciel: 'couchant', g: '', d: 'kilian-ange', objet: '', air: '', photo: null }, false);
        $('libre').hidden = false; $('placeb').onclick = null; $('placeb').lastElementChild.textContent = 'Ma place'; pret(true);
        dire('Pour répondre en scène, il faut son Mini-moi.', 'Kilian invite Élodie. Sa place est vide : elle la touche, et son Mini-moi apparaît.');
        if (!await d(500)) return; couche.replaceChildren(); ajoute('lui', 'Tu viens danser ?'); dit('d', 'Tu viens danser ?'); if (!await d(1900) || !await touche($('placeb'), t)) return;
        lache(); $('libre').hidden = true; $('bd').classList.remove('la'); met({ g: 'elodie-demon' }); bruit('stinger', .3); if (!await d(700)) return; ajoute('moi', 'J’arrive !'); dit('g', 'J’arrive !'); if (!await d(2300)) return;
        nu(); chez(''); mots(); monde.grand = 2; met({ ciel: 'ville', g: 'kilian-ange', d: 'elodie-demon', objet: '', air: '', photo: null }); const v = ville(t, true); v.vise(v.total);
        dire('Chaque scène donne envie de s’inscrire.', 'WhatsApp gagnait plus d’un million d’inscrits par jour début 2014 : chacun y venait pour écrire à un proche. Ici, on vient pour lui répondre en scène.'); pret(true);
        const note = '<p class="petit">Chiffre WhatsApp : communiqué de Facebook, février 2014.</p>'; outils.innerHTML = note;
        if (!await d(1800)) return; dit('g', 'Et vous, vous venez ?', 4500); await d(6000); if (t === tour) { outils.innerHTML = note + '<p style="margin:0"><button class="lien">Revoir</button></p>'; outils.querySelector('button').onclick = () => { reveille(); histoire(); }; }
      };
      histoire();
    },
  },
  { // les questions qu'on se pose
    t: 'Vous vous demandez sûrement…', p: '', b: 'Une dernière surprise ?',
    o: () => '<div class="doutes">' + DOUTES.map(([q, r], i) => `<div><button data-i="${i}" aria-expanded="false">${q}</button><p hidden>${r}</p></div>`).join('') + '</div>',
    joue() {
      chez(''); musique('calme', .14);
      const ouvre = (i) => {
        tour++; $('bg').classList.remove('la'); $('bd').classList.remove('la'); $('libre').hidden = true;
        outils.querySelectorAll('.doutes button').forEach((b, k) => { const o = k === i && b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', o); b.nextElementSibling.hidden = !o; });
        DOUTES[i][2](); if (innerWidth < 821) outils.querySelectorAll('.doutes div')[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
      };
      outils.querySelectorAll('.doutes button').forEach((b, i) => b.onclick = () => { bruit('clic', .4); ouvre(i); }); ouvre(0);
    },
  },
  { // le Super Mini-moi soulève un message et le porte à son amie ; puis les chiffres, avec le Mini-moi du mois
    t: 'Votre message devient un cadeau.', p: 'Élodie a une grande nouvelle. Le Super Mini-moi de Kilian s’en occupe.', b: 'Et en chiffres ?',
    joue() {
      converse(); musique('calme', .14); met({ ciel: 'toit', g: 'elodie-ange', d: 'super', objet: '', air: '', photo: null }, false); mots(['lui', 'Tu es là ?'], ['moi', 'Toujours. Alors, ton exam ?']); SUPER.prepare();
      const t = tour, d = (ms) => attends(ms).then(() => t === tour); pret(true, 'Voir les chiffres', chiffres);
      (async () => {
        if (!await d(500) || !await recoit('C’est bon, j’ai eu mon exam, yesss !', t)) return; dit('g', 'C’est bon, j’ai eu mon exam, yesss !', 3000);
        const m = $('msgs').lastElementChild; m.classList.add('etroit'); if (!await d(2400) || !await touche(m, t)) return; lache();
        if (!await souleve(m, t)) return;
        dit('g', 'Je suis trop contente !', 2600); dire('Kilian n’a rien eu à écrire.', 'Il a touché le message d’Élodie, et son Super Mini-moi le lui a rapporté avec des cœurs. Le message garde son bord doré.');
      })();
    },
  },
  { // qui est derrière : son propre Mini-moi se présente
    t: 'Et derrière ClikMe ?', p: 'Jean‑Philippe Roth. Il a créé sept entreprises dans la tech.', b: 'Que demande‑t‑il ?',
    o: '<p class="ici">ClikMe est déjà en ligne : les particuliers sur clikme.fr, les commerçants sur pro.clikme.fr.</p>',
    joue() {
      const t = tour, d = (ms) => attends(ms).then(() => t === tour); chez(''); musique('calme', .16);
      met({ ciel: 'couchant', g: '', d: '', objet: '', air: 'lucioles', photo: null }, false);
      (async () => {
        if (!await d(500)) return; met({ d: 'jp-ange' }); if (!await d(700)) return; dit('d', 'Moi, c’est Jean‑Philippe.', 3200);
        if (!await d(3600)) return; met({ g: 'jp-demon' }); if (!await d(700)) return; dit('g', 'Moi aussi.', 3200);
      })();
    },
  },
  { // la demande : à quoi sert l'argent, et ce que l'investisseur reçoit
    t: '5 000 € pour le prouver.', p: '', b: 'Et après ?',
    o: '<dl class="prix"><div><dt>3 000 €</dt><dd>faire venir les premiers utilisateurs</dd></div><div><dt>1 500 €</dt><dd>IA et hébergement</dd></div><div><dt>500 €</dt><dd>imprévus</dd></div></dl><p class="but"><b>Vous choisissez ce que vous recevez :</b></p><div class="recu"><p><b>Un prêt</b>remboursé en 2 ans, à 4 % par an</p><p><b>Des actions</b>2 % de la société</p></div><p class="but">Tout est écrit et signé avant le versement.</p>',
    joue() {
      const t = tour, d = (ms) => attends(ms).then(() => t === tour); chez(''); musique('calme', .16);
      met({ ciel: 'toit', g: 'jp-demon', d: 'jp-ange', objet: '', air: '', photo: null }, false);
      (async () => { if (!await d(900)) return; dit('g', 'Un prêt à 4 % ?', 2800); if (!await d(3200)) return; dit('d', 'Ou 2 % de la société ?', 3600); })();
    },
  },
  { // la suite : qui paie chaque étape ; les fenêtres s'allument une à une
    t: 'Chaque étape débloque la suivante.', p: '', b: 'Prendre ma place',
    o: '<ol class="paliers"><li><p><b>1 000 personnes</b><small>en 1 mois</small></p><p>Vos 5 000 €. Reviennent‑elles ? Invitent‑elles ? Paient‑elles ?</p></li><li><p><b>10 000 inscrits</b><small>2 mois plus tard</small></p><p>10 000 € de plus au 3e mois, si les réponses sont bonnes.</p></li><li><p><b>1 million d’inscrits</b><small>9 mois plus tard</small></p><p>Une levée de 300 000 €, ouverte à 10 000 inscrits.</p></li></ol><p class="but">Une étape manquée, et la suivante ne s’ouvre pas. Ce sont nos objectifs, pas une garantie.</p>',
    async joue() {
      const t = tour; met({ ciel: 'ville', g: 'elodie-ange', d: 'k-vieux', grand: true, objet: '', air: '', photo: null }); chez(''); musique('calme', .16);
      const v = ville(t); if (v.calme) return v.vise(v.total); await v.pret;
      for (let n = 1; n <= v.total && t === tour; n++) { v.vise(n); await attends(n < 40 ? 170 - n * 3 : 45); }
    },
  },
  { // la fin
    t: 'Il ne manque que votre tête.', p: 'Un selfie, et la prochaine conversation est la vôtre.', b: 'Prendre ma place',
    o: '<p style="margin:0"><a class="whats" href="https://wa.me/33622129675?text=Bonjour%20Jean-Philippe%2C%20je%20viens%20de%20voir%20ClikMe." target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.2c.3-.5 1-.5 1.2 0l.6 1.3c.1.3 0 .6-.2.8l-.5.5c.5 1.1 1.4 2 2.6 2.6l.6-.6c.2-.2.5-.3.8-.2l1.3.6c.5.3.5.9.1 1.3-.6.7-1.5 1-2.4.7-2.3-.8-4.1-2.6-4.8-4.9-.2-.7.2-1.5.7-2.1z" fill="currentColor"/></svg>Parler à Jean‑Philippe</a></p><p style="margin:0"><button class="lien" id="revivre">Revivre l’histoire</button></p>' + (document.documentElement.lang === 'fr' ? '' : '<p class="petit">L’appli est en français pour l’instant.</p>') + '<p class="petit">Élodie, Kilian et leurs messages sont là pour la démonstration. Côté commerçants : <a href="https://pro.clikme.fr" target="_blank" rel="noopener">pro.clikme.fr</a></p>',
    joue() {
      const entre = () => { bruit('ding', .5); Object.assign(document.createElement('a'), { href: SA_PLACE, target: '_blank', rel: 'noopener' }).click(); };
      met({ ciel: 'couchant', g: '', d: 'kilian-ange', objet: '', air: 'lucioles', photo: null }); chez(''); musique('calme', .16); $('libre').hidden = false; $('placeb').lastElementChild.textContent = 'Votre place';
      $('placeb').onclick = entre; pret(true, 'Prendre ma place', entre); $('aller').classList.add('grand'); $('revivre').onclick = () => { reveille(); va(0); };
      const t = tour; setTimeout(() => t === tour && dit('d', 'On vous garde la place !', 3500), 900);
    },
  },
];

// les montants à la façon de chaque langue ; puis les espaces insécables du français
const LANGUE = document.documentElement.lang, euros = (n) => (LANGUE === 'en' ? `€${n}` : `${n} €`);
const millions = (n) => { const x = n.toLocaleString({ en: 'en-GB', es: 'es-ES' }[LANGUE] ?? 'fr-FR', { maximumFractionDigits: n < 1 ? 2 : 1 }); return LANGUE === 'en' ? `€${x} million` : LANGUE === 'es' ? `${x} ${x === '1' ? 'millón' : 'millones'} €` : `${x} million${n >= 2 ? 's' : ''} €`; };
const nb = (s) => s.replace(/ ([:;!?»€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
function dire(t, p) { $('titre').textContent = nb(t); $('texte').textContent = nb(p); }
function va(n) {
  etape = (n + ETAPES.length) % ETAPES.length; tour++;
  const e = ETAPES[etape]; nu(); $('placeb').lastElementChild.textContent = 'Place libre'; $('aller').classList.remove('grand');
  $('etiq').textContent = e.e ?? ''; $('etiq').hidden = !e.e; dire(e.t, e.p); outils.innerHTML = nb(typeof e.o === 'function' ? e.o() : (e.o ?? '')); mots();
  document.body.classList.toggle('accueil', etape === 0); $('avant').hidden = etape === 0; pret(true, e.b);
  const m = $('mots'); m.classList.remove('anim'); void m.offsetWidth; m.classList.add('anim');
  $('pas').querySelectorAll('button').forEach((b, k) => { b.className = k === etape ? 'la' : k < etape ? 'vu' : ''; if (k === etape) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  scrollTo(0, 0); e.joue();
}
$('pas').innerHTML = ETAPES.map((e, k) => `<button aria-label="Étape ${k + 1} : ${e.t}"></button>`).join('');
$('pas').querySelectorAll('button').forEach((b, k) => b.onclick = () => { reveille(); va(k); });
$('aller').onclick = () => { reveille(); if (action) return action(); bruit('whoosh', .3); va(etape + 1); if (etape === 0) musique('calme', .16); };
$('avant').onclick = () => { reveille(); va(etape - 1); };
addEventListener('keydown', (e) => { if (e.target.closest('input,.rang,.doutes')) return; if (e.key === 'ArrowRight' && !$('aller').hidden) $('aller').click(); if (e.key === 'ArrowLeft' && etape) $('avant').click(); });
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

// une nouvelle version de la page reprend au même endroit
const chaud = window.claude?.hot;
chaud?.snapshot?.(() => ({ etape, phrase }));
const part = (d) => { phrase = typeof d?.phrase === 'string' ? d.phrase : ''; va(Number.isInteger(d?.etape) ? d.etape : 0); };
if (chaud?.ready) chaud.ready(part); else part(chaud?.data);

// le reste se charge pendant qu'on lit l'accueil
addEventListener('load', () => setTimeout(() => {
  Object.keys(PLANCHES).forEach(planche);
  if (!CALME) FILMES.forEach(decorFilme);
  Object.keys(CORPS).filter((q) => !/^(mois|jp)/.test(q)).forEach((q) => { if (!/vieux|fatigue|super/.test(q)) film(q + '-parle'); new Image().src = `img/${q}-calme.webp`; });
  Object.values(CIELS).forEach((c) => { new Image().src = `img/${c.i}.jpg`; });
}, 400));
}
