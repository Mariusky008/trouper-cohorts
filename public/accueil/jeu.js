// L'accueil de clikme.fr (docs/accueil.md).
const un = (s, r = document) => r.querySelector(s), tous = (s, r = document) => [...r.querySelectorAll(s)];
const quandVu = (el, entre, sort, seuil = .5) => new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? entre : sort)()), { threshold: seuil }).observe(el);
const joue = (v) => v.play().catch(() => {});

{ // 1. L'ouverture : les selfies reliés aux Mini-moi, et leurs messages qui sortent en bulles
  const s1 = un('.s1'), sc = un('#sc'), fl = un('#fl'), b = un('#dit');
  // têtes à 27 % et 74 % de l'image ; sur ordinateur la vidéo est entière, sur téléphone elle remplit l'écran
  const tete = (px, py) => { const W = s1.clientWidth, H = s1.clientHeight, g = innerWidth >= 900, e = g ? H / 1584 : Math.max(W / 780, H / 1584); return [(W - 780 * e) / 2 + px * 780 * e, (H - 1584 * e) * (g ? .5 : .62) + py * 1584 * e]; };
  const fleches = () => { fl.innerHTML = innerWidth < 900 ? '' : [['.pe', .27], ['.pk', .74]].map(([s, px]) => { const r = un(s).getBoundingClientRect(), o = s1.getBoundingClientRect(), g = px < .5, [hx, y] = tete(px, .46), x = hx + (g ? -60 : 60), x0 = g ? r.right - o.left + 6 : r.left - o.left - 6, y0 = r.top - o.top + r.height * .45; return `<path d="M${x0} ${y0}Q${(x0 + x) / 2} ${Math.min(y0, y) - 40} ${x} ${y}" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="6" fill="#fff"/>`; }).join(''); };
  // [de, à (secondes), qui, sa phrase] : normaux, puis Anges (3 s), puis Démons (6,7 s)
  const DIT = [[.3, 1.4, .27, 'Tu fais quoi ?'], [1.6, 2.7, .74, 'Rien.'], [3.4, 5.9, .74, 'Je pense à toi.'], [6.9, 7.9, .27, 'T’es en retard.'], [8.1, 9.2, .74, 'Oups.']];
  let la = null;
  const suit = () => { const t = sc.currentTime, d = DIT.find((x) => t >= x[0] && t < x[1]); if (d !== la) { la = d; b.classList.toggle('la', !!d); if (d) { b.textContent = d[3]; const [x, y] = tete(d[2], .362), W = s1.clientWidth, l = b.offsetWidth, c = Math.max(l / 2 + 8, Math.min(W - l / 2 - 8, x)); b.style.left = c + 'px'; b.style.bottom = s1.clientHeight - y + 12 + 'px'; b.style.setProperty('--dx', x - c + 'px'); } } requestAnimationFrame(suit); };
  addEventListener('resize', () => { fleches(); la = null; }); fleches(); suit(); quandVu(sc, () => joue(sc), () => sc.pause(), .2);
}

{ // 2. La dispute (trois messages, huit secondes, comme dans l'appli : docs/univers/album.md § 37) : [qui, sa phrase, seconde du film, haut du chapeau (x, y)]
  const SCENES = {
    western: { nom: 'Western', k: .57, sol: '#1d1109', dit: [['g', 'Tu avais dit 20 h.', .5, .36, .14], ['d', 'J’étais en réunion.', 2.9, .67, .08], ['g', 'Le dîner est froid.', 5.3, .36, .05]], fin: 'Trois messages, huit secondes, un plat de pâtes.' },
    policier: { nom: 'Film policier', k: .45, sol: '#121116', dit: [['g', 'Tu as mangé mon dessert.', .3, .276, .159], ['d', 'Quel dessert ?', 3, .714, .095], ['g', 'Tu as du chocolat sur le nez.', 5.6, .246, .091]], fin: 'Trois messages, huit secondes, un coupable.' },
    telenovela: { nom: 'Telenovela', k: .58, sol: '#2a1420', dit: [['g', 'Tu as liké la photo de ton ex.', .3, .37, .26], ['d', 'C’était un accident.', 3.1, .672, .164], ['g', 'À 3 heures du matin ?', 5.9, .307, .141]], fin: 'Trois messages, huit secondes, zéro excuse.' },
  };
  const v = un('#film'), boite = v.parentNode, b = un('.bd', boite), fil = un('#fil'), genres = un('.genres'); let S, i = -1, vu = false;
  genres.innerHTML = Object.entries(SCENES).map(([q, s]) => `<button type="button" data-q="${q}">${s.nom}</button>`).join('');
  const met = (q) => {
    S = SCENES[q]; i = -1; b.classList.remove('la'); v.src = `/accueil/img/scene-${q}.mp4`; v.poster = `/accueil/img/scene-${q}.jpg`; v.style.objectPosition = S.k * 100 + '% 0';
    un('#dispute').style.background = S.sol; un('#note').textContent = S.fin; fil.className = 'fil';
    fil.replaceChildren(...S.dit.map(([de, m]) => Object.assign(document.createElement('p'), { className: de, textContent: m })));
    tous('button', genres).forEach((x) => x.setAttribute('aria-pressed', x.dataset.q === q)); if (vu) joue(v);
  };
  const place = ([, m, , x, y]) => { // la bulle au-dessus du chapeau, même quand l'image est coupée sur les côtés
    const W = v.clientWidth, H = v.clientHeight, part = Math.min(1, W / H / (16 / 9)), X = (x - (1 - part) * S.k) / part * W; b.textContent = m;
    const l = b.offsetWidth, c = Math.max(l / 2 + 8, Math.min(W - l / 2 - 8, X)); b.style.left = c + 'px'; b.style.bottom = Math.min(H - b.offsetHeight - 6, H - y * H + 10) + 'px'; b.style.setProperty('--dx', Math.max(20 - l / 2, Math.min(l / 2 - 20, X - c)) + 'px');
  };
  const suit = () => { const t = v.currentTime, n = S.dit.findLastIndex((d) => t >= d[2]); if (n !== i) { i = n; tous('p', fil).forEach((p, k) => p.classList.toggle('on', k === n)); if (n >= 0) place(S.dit[n]); } b.classList.toggle('la', n >= 0 && t < S.dit[n][2] + 2.2 && !v.ended); fil.classList.toggle('tout', v.ended); requestAnimationFrame(suit); };
  genres.onclick = (e) => { const q = e.target.dataset.q; if (q) { vu = true; met(q); } };
  v.onended = () => setTimeout(() => { if (v.ended && vu) { v.currentTime = 0; joue(v); } }, 3500);
  met('western'); suit(); quandVu(boite, () => { vu = true; joue(v); }, () => { vu = false; v.pause(); });
}

{ // 3. Les petites scènes repartent du début quand on les voit
  tous('.son').forEach((b) => b.onclick = () => { const v = un('video', b.parentNode); v.muted = !v.muted; b.textContent = v.muted ? '🔇' : '🔊'; b.setAttribute('aria-label', v.muted ? 'Mettre le son' : 'Couper le son'); joue(v); });
}

{ // 4. La buée : la même vitre que dans l'appli (vivre.js), sur la vidéo des deux Anges
  const boite = un('#vitre'), v = un('video', boite), c = un('canvas', boite), W = 480, H = 584; c.width = W; c.height = H; const g = c.getContext('webgl', { premultipliedAlpha: true });
  const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  if (g) {
    const main = toile(W, H), m = main.getContext('2d', { willReadFrequently: true }), pt = toile(16, 20), px = pt.getContext('2d', { willReadFrequently: true }), f1 = toile(14, 17), f2 = toile(120, 146);
    const mot = toile(W, H), gout = toile(W, H), q = gout.getContext('2d'); let ecrit = 0, air = 0, libre = false, der = null, tient = false, visible = false, avant = 0, fin = 0, gouttes = [];
    const noir = (x) => { x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); };
    const lettres = () => { const x = mot.getContext('2d'); x.clearRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#ff0'; x.lineCap = x.lineJoin = 'round'; x.textAlign = 'center'; x.save(); x.translate(W / 2 - 14, H * .27); x.rotate(-.05); x.font = '700 82px Caveat,cursive'; x.lineWidth = 3; x.fillText('Je pense à toi', 0, 0); x.strokeText('Je pense à toi', 0, 0); x.restore(); x.translate(W / 2, H * .43); x.lineWidth = 9; x.beginPath(); x.moveTo(0, 8); x.bezierCurveTo(-46, -24, -20, -56, 0, -26); x.bezierCurveTo(20, -56, 46, -24, 0, 8); x.stroke(); };
    const recommence = () => { ecrit = .001; air = 0; libre = false; fin = 0; gouttes = Array.from({ length: 24 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1.6 + Math.random() * 2.6, v: 0, s: Math.random() })); noir(m); boite.classList.remove('vu'); };
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); g.attachShader(P, x); }, P = g.createProgram();
    sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}');
    sh(g.FRAGMENT_SHADER, `precision highp float;varying vec2 u;uniform sampler2D Tnet,Tflou,Tmain,Tgout;uniform vec2 R;uniform float air;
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
        bu=bu*.76+vec3(.03,.045,.07);vec3 b=perles(q,5.5);if(b.z>0.)bu=mix(bu,texture2D(Tnet,u-b.xy*.05).rgb*.75+fl*.4+pow(max(0.,dot(b,normalize(vec3(-.5,-.7,.6)))),14.)*.35,.38);
        vec3 net=texture2D(Tnet,u+gm*.05).rgb;
        float bord=smoothstep(.05,.5,length(gm));
        net*=1.-.32*texture2D(Tmain,u).g*(1.-air);vec3 co=mix(bu,net+bord*.10*max(0.,-gm.y*2.),ouvert);
        float a=mix(1.,max(bord*.85,texture2D(Tmain,u).g*(1.-air)),ouvert);
        float go=smoothstep(.32,.5,g.r)*(1.-air*.0);
        vec2 nn=-gr*1.5;
        vec3 e=texture2D(Tnet,clamp(vec2(u.x,u.y)+nn*.32,0.,1.)).rgb*(.72+.6*clamp(nn.y+.5,0.,1.));
        e+=pow(max(0.,dot(normalize(vec3(nn*2.2,1.)),normalize(vec3(-.45,-.65,.62)))),26.)*.85;
        co=mix(co,e,go);a=max(a,go);
        gl_FragColor=vec4(co*a,a);}`);
    g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); const a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    const U = (n) => g.getUniformLocation(P, n), T = ['Tnet', 'Tflou', 'Tmain', 'Tgout'].map((n, k) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, t); for (const [p, w] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, p, w); g.uniform1i(U(n), k); return (src) => { g.activeTexture(g.TEXTURE0 + k); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); }; });
    const uAir = U('air'); g.uniform2f(U('R'), W, H);
    const affiche = new Image(); affiche.src = '/accueil/img/c-ciel.jpg';
    const rond = (x, X, Y, r0, r) => { const k = x.createRadialGradient(X, Y, r0, X, Y, r); k.addColorStop(0, '#f00'); k.addColorStop(1, '#f000'); x.fillStyle = k; x.fillRect(X - r, Y - r, r * 2, r * 2); };
    const image = (ms) => {
      requestAnimationFrame(image); const dt = Math.min(.05, (ms - avant) / 1000 || 0); avant = ms; if (!visible) return;
      const src = v.readyState > 1 ? v : affiche.complete && affiche.naturalWidth ? affiche : null; if (!src) return;
      if (ecrit && ecrit < 1 && !libre) { ecrit = Math.min(1, ecrit + dt / 2.2); noir(m); m.save(); m.beginPath(); m.rect(0, 0, W * ecrit, H); m.clip(); m.drawImage(mot, 0, 0); m.restore(); if (ecrit === 1) for (const [x, y] of [[96, 172], [250, 168], [238, 262]]) gouttes.push({ x, y, r: 3.6, v: 22, s: Math.random() }); }
      if (libre) { air = Math.min(1, air + dt / 1.8); if (air === 1 && (fin += dt) > 5) recommence(); }
      noir(q); q.globalCompositeOperation = 'lighter'; gouttes = gouttes.filter((o) => o.r > .6 && o.y < H + 8);
      for (const o of gouttes) { if (o.v) { o.y += o.v * dt * (.35 + 1.4 * Math.max(0, Math.sin(ms / 770 + o.s * 9))); o.x += Math.sin(o.y * .06 + o.s * 9) * .12; o.r -= dt * .05; rond(m, o.x, o.y, 0, o.r * .8 + 1.5); } rond(q, o.x, o.y, 0, o.r * 1.9); }
      f1.getContext('2d').drawImage(src, 0, 0, 14, 17); const y = f2.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(f1, 0, 0, 120, 146);
      T[0](src); T[1](f2); T[2](main); T[3](gout); g.uniform1f(uAir, air); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    };
    const ou = (e) => { const r = boite.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const passe = (e) => { // le doigt (ou la souris, sans cliquer) essuie
      if (libre || (e.pointerType !== 'mouse' && !tient)) return; const [X, Y] = ou(e), [x0, y0] = der ?? [X, Y], n = Math.max(1, Math.hypot(X - x0, Y - y0) / 14 | 0); boite.classList.add('vu'); if (ecrit < 1) { ecrit = 1; m.drawImage(mot, 0, 0); }
      for (let k = 1; k <= n; k++) { const x = x0 + (X - x0) * k / n, y = y0 + (Y - y0) * k / n; rond(m, x, y, 22, 62); gouttes = gouttes.filter((o) => Math.hypot(o.x - x, o.y - y) > 44); } der = [X, Y];
      px.drawImage(main, 0, 0, 16, 20); const d = px.getImageData(0, 0, 16, 20).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k]; if (s / 320 / 255 > .45) libre = true;
    };
    boite.onpointerdown = (e) => { tient = true; der = null; passe(e); }; boite.onpointermove = passe; boite.onpointerup = boite.onpointercancel = boite.onpointerleave = () => { tient = false; der = null; };
    document.fonts.load('700 82px Caveat').catch(() => {}).then(() => { lettres(); recommence(); requestAnimationFrame(image); });
    quandVu(boite, () => { visible = true; joue(v); if (!boite.classList.contains('vu')) recommence(); }, () => { visible = false; v.pause(); }, .3);
  } else un('.aide', boite).remove();
}

// « Invente un Mini-moi » : seulement si l'onglet est ouvert à tous (le témoin est posé par src/proxy.ts)
if (/(^|; )clikme_minis=1/.test(document.cookie)) un('.cree').hidden = false;

{ // 5. Le film à deux : il se joue, puis reste en haut de leur conversation
  const f = un('.ft'), v = un('video', f), lance = () => { f.classList.remove('fini', 'partage'); v.currentTime = 0; joue(v); };
  v.onended = () => f.classList.add('fini'); un('.rejoue', f).onclick = lance; un('.partage', f).onclick = () => f.classList.add('partage'); un('.feuille', f).onclick = () => f.classList.remove('partage');
  quandVu(f, lance, () => v.pause(), .6);
}

{ // 🥇 6. Les 50 premiers : leur trio est offert, tant qu'il reste des places. Sans réponse, le prix reste.
  const met = ({ total, reste }) => {
    if (!(reste > 0)) return;
    const p = un('.premiers');
    un('.prix span', p).textContent = `aux ${total} premiers, puis 2,99 €`;
    un('.places', p).innerHTML = Array.from({ length: total }, (_, i) => `<svg viewBox="0 0 24 26"${i < total - reste ? ' class="pris"' : ''}><circle cx="12" cy="8" r="6"/><path d="M2 25c0-7 4-9.5 10-9.5S22 18 22 25z"/></svg>`).join('');
    un('.compte', p).textContent = `Il reste ${reste} place${reste > 1 ? 's' : ''} sur ${total}.`;
    un('[data-offrir]').textContent = 'Et tu reçois une deuxième place, pour l’ami de ton choix.';
    un('[data-prendre]').textContent = 'Prendre ma place offerte';
    un('[data-prix]').hidden = true; p.hidden = false;
  };
  fetch('/api/mini/premiers').then((r) => r.json()).then(met).catch(() => {});
}
