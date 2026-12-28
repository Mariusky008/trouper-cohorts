// Les conversations jouées de l'accueil (docs/accueil.md) : « Elle écrit Ça va » et « Chaque proche, son décor ».
// Ce sont les Mini-moi filmés et les décors de l'appli ; le Super Mini-moi est son vrai jeu (super.js, chargé en approchant).
{
  const un = (s, r = document) => r.querySelector(s), tous = (s, r = document) => [...r.querySelectorAll(s)];
  const CALME = matchMedia('(prefers-reduced-motion:reduce)').matches, IMG = '/accueil/img/', VIE = '/presentation/v/', DEC = '/presentation/img/';
  const attends = (ms) => new Promise((ok) => setTimeout(ok, CALME ? 0 : ms));
  window.SON ??= { ctx: null }; // (super.js reste muet ici)

  // largeur, hauteur, milieu du corps et genoux de chaque Mini-moi filmé, pour une scène de 360 de large
  const CORPS = { 'elodie-ange': [360, 318, 180, 214], 'elodie-demon': [238, 300, 116, 206], 'kilian-ange': [360, 320, 180, 222], 'k-zombie': [160, 318, 75, 222], fabiano: [132, 317, 62, 226], super: [260, 342, 123, 222] };
  const DECORS = {
    jour: { i: DEC + 'ange.jpg', v: VIE + 'ange.mp4', nuage: 1, sol: '#27486f' },
    orage: { i: DEC + 'ange.jpg', voile: 'linear-gradient(#0b1022f2,#2a3350d8)', nuage: 'brightness(.5) saturate(.4)', fx: 'orage', lum: 'brightness(.96) saturate(.85)', sol: '#141a30' },
    soleil: { i: DEC + 'ange.jpg', v: VIE + 'ange.mp4', voile: 'radial-gradient(circle at 50% 25%,#fffbe6 0 5%,#ffe39af0 7%,#ffc06ab0 15%,#ff9a5a5c 34%,#ff8a6a00 62%),linear-gradient(#2f7fdc4d,#ffa86a33 50%,#ff7f5a66)', nuage: 'sepia(.25) saturate(1.5) hue-rotate(-14deg) brightness(1.04)', fx: 'lucioles', lum: 'sepia(.1) saturate(1.15) brightness(1.05)', sol: '#8a4630' },
    toit: { i: DEC + 'toit.jpg', m: DEC + 'toit-muret.webp', fx: 'lucioles', sol: '#16263c' },
    pont: { i: DEC + 'normal.jpg', v: VIE + 'normal.mp4', m: DEC + 'normal-muret.webp', sol: '#4a3038' },
    theatre: { film: IMG + 'c-theatre.mp4', i: IMG + 'c-theatre.jpg', sol: '#1d0508' },
  };
  const deja = {}, fichier = (n) => (deja[n] ??= fetch(IMG + n + '.webp').then((r) => r.blob()).catch(() => null));
  const R = (a, b) => a + Math.random() * (b - a);

  class Conversation {
    constructor(el, histoire) {
      this.el = el; this.histoire = histoire; this.tour = 0; this.part = 0; this.joue = false;
      el.insertAdjacentHTML('afterbegin', '<div class="st"><div class="ci"></div><img class="nu" alt="" hidden><div class="mu" hidden></div><img class="mi g" alt=""><img class="mi d" alt=""><canvas class="fx"></canvas><p class="bd bg"></p><p class="bd bh"></p></div>');
      this.st = un('.st', el); this.msgs = un('.ms', el); this.fx = un('.fx', el);
    }
    /** Le décor change en fondu : l'image d'abord, sa boucle filmée par-dessus dès qu'elle joue. */
    decor(nom) {
      const d = DECORS[nom], ci = un('.ci', this.st), n = document.createElement('div'); this.d = d; n.className = 'fond'; n.style.backgroundImage = `url(${d.i})`;
      const src = d.film ?? (CALME ? null : d.v);
      if (src) { const v = document.createElement('video'); v.muted = v.playsInline = true; v.loop = !d.film; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); if (d.film) v.poster = d.i; v.src = src; v.className = d.film ? 'film' : ''; n.append(v); if (!d.film) v.play().catch(() => {}); }
      if (d.voile) { const x = document.createElement('div'); x.className = 'voile'; x.style.background = d.voile; n.append(x); } // (par-dessus la boucle filmée)
      ci.append(n); const vieux = [...ci.children].slice(0, -1); setTimeout(() => vieux.forEach((x) => x.remove()), vieux.length && !CALME ? 1100 : 0);
      const nu = un('.nu', this.st), mu = un('.mu', this.st); nu.hidden = !d.nuage; if (d.nuage) { nu.src = DEC + 'nuage.webp'; nu.style.filter = d.nuage === 1 ? '' : d.nuage; }
      mu.hidden = !d.m; if (d.m) mu.style.backgroundImage = `url(${d.m})`; ci.classList.toggle('lieu', !!d.m);
      this.el.style.backgroundColor = d.sol; this.st.classList.toggle('filme', !!d.film); this.temps = d.fx ?? null; this.grains = [];
      for (const c of 'gd') if (this[c]) un('.mi.' + c, this.st).style.filter = this.filtre();
    }
    filtre() { return `${this.d.lum ?? ''} drop-shadow(0 4px 4px #0006)`; }
    pose(c, qui, pouf) {
      const im = un('.mi.' + c, this.st); this[c] = qui; im.hidden = !qui; if (!qui) return;
      const [w, h, cx, ge] = CORPS[qui], e = .5 / 360 * 1.12, x = c === 'g' ? -.235 : .235;
      im.src = `${IMG}v-${qui}-calme.webp`; im.style.cssText = `width:${w * e * 100}cqw;left:${50 + (x - cx * e) * 100}cqw;bottom:calc(22cqh - ${(h - ge) * e * 100}cqw);filter:${this.filtre()}`;
      if (pouf && !CALME) im.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.12)', offset: .6 }, { transform: 'none' }], 500);
    }
    /** Il parle : son geste filmé, une fois, avec sa bulle. */
    async dit(c, texte, duree = 2600, sage = false) {
      const t = this.tour, qui = this[c], im = un('.mi.' + c, this.st), b = un(c === 'g' ? '.bg' : '.bh', this.st), haut = qui ? (CORPS[qui][3] * .5 / 360 * 1.12 - (/ange|super/.test(qui) ? .01 : 0)) * 100 : 0;
      tous('.bd', this.st).forEach((x) => x.classList.remove('la')); b.textContent = texte;
      const W = this.st.clientWidth, cx = W * (qui ? c === 'g' ? .265 : .735 : c === 'g' ? .23 : .77), l = b.offsetWidth, x = Math.max(l / 2 + 8, Math.min(W - l / 2 - 8, cx));
      b.style.left = x + 'px'; b.style.setProperty('--dx', cx - x + 'px'); b.style.bottom = qui ? `calc(23.5cqh + ${haut}cqw)` : '62cqh'; requestAnimationFrame(() => t === this.tour && b.classList.add('la'));
      if (qui && qui !== 'super' && !sage && !CALME) { const f = await fichier(`v-${qui}-parle`); if (f && t === this.tour && this[c] === qui) { const u = URL.createObjectURL(f); im.src = u; setTimeout(() => { if (im.src === u) im.src = `${IMG}v-${qui}-calme.webp`; URL.revokeObjectURL(u); }, qui === 'k-zombie' ? 3700 : qui === 'fabiano' ? 2900 : 2700); } }
      setTimeout(() => t === this.tour && b.textContent === texte && b.classList.remove('la'), CALME ? 1e9 : duree);
    }
    mot(qui, texte) { const p = document.createElement('p'); p.className = qui; p.textContent = texte; if (qui !== 'sys') p.setAttribute('data-message-garde', ''); this.msgs.append(p); return p; }
    /** ☕ L'attention « Un café » de l'appli (docs/univers/album.md § 36), qui se joue toute seule : on remue, c'est oui. */
    cafe(la) {
      const v = this.cafes ??= (() => { const b = document.createElement('div'); b.className = 'cafe'; b.innerHTML = `<video muted playsinline preload="auto" src="${IMG}cafe.mp4" poster="${IMG}cafe.jpg"></video><p>Élodie remue le café : c’est oui.</p>`; this.el.append(b); return b; })();
      if (la && !CALME) { const f = un('video', v); f.muted = true; f.currentTime = 0; f.play().catch(() => {}); } v.classList.toggle('la', la && !CALME);
    }
    /** 🎂 Un gâteau tombe du ciel et se pose entre eux. */
    gateau(la) {
      un('.gateau', this.st)?.remove(); if (!la) return; const i = document.createElement('i'); i.className = 'gateau'; i.innerHTML = `<img src="${DEC}gateau-allume.webp" alt="">`; this.st.append(i);
    }
    /** On touche le message : un doigt qui appuie. */
    async touche(p) { const i = document.createElement('i'); i.className = 'doigt'; p.append(i); await attends(900); i.remove(); }
    confettis() { if (!CALME) for (let k = 0; k < 90; k++) this.grains.push({ x: R(.45, .95), y: R(.3, .5), vx: R(-.55, .2), vy: R(-.75, -.2), c: ['#ffd35a', '#ff5f93', '#8d6bff', '#5fd0ff', '#fff'][k % 5], r: R(0, 6), a: R(3, 9) }); this.temps = 'confettis'; }
    /** La pluie, les éclairs, les lucioles, les confettis. */
    dessine(ms) {
      const c = this.fx, W = this.st.clientWidth, H = this.temps === 'confettis' ? this.el.clientHeight : this.st.clientHeight, k = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); c.style.height = H + 'px'; }
      const g = c.getContext('2d'), dt = Math.min(.05, (ms - (this.ms ?? ms)) / 1000); this.ms = ms; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
      if (this.temps === 'orage') {
        while (this.grains.length < 90) this.grains.push({ x: R(-.1, 1.2), y: R(-1, 1), v: R(1.1, 1.9) });
        g.strokeStyle = '#cfe0ff66'; g.lineWidth = 1.3; g.beginPath(); for (const o of this.grains) { o.y += o.v * dt; o.x -= o.v * dt * .16; if (o.y > 1) { o.y = R(-.3, 0); o.x = R(0, 1.2); } g.moveTo(o.x * W, o.y * H); g.lineTo(o.x * W + 2.4, o.y * H - 15 * o.v); } g.stroke();
        const e = ms / 1000 % 4.2; if (e < .32) { const f = g.createLinearGradient(0, H * .7, 0, H), k = `rgba(214,226,255,${e < .07 ? .3 : e < .13 ? .05 : .22 * (1 - (e - .13) / .19)})`; f.addColorStop(0, k); f.addColorStop(1, 'rgba(214,226,255,0)'); g.fillStyle = f; g.fillRect(0, 0, W, H); }
      } else if (this.temps === 'lucioles') {
        while (this.grains.length < 16) this.grains.push({ x: Math.random(), y: R(.15, .85), a: R(0, 6), v: R(.4, 1) });
        for (const o of this.grains) { const s = ms / 1000 * o.v + o.a, X = (o.x + Math.sin(s * .5) * .05) * W, Y = (o.y + Math.cos(s * .7) * .05) * H, r = g.createRadialGradient(X, Y, 0, X, Y, 7); r.addColorStop(0, '#fff6c8'); r.addColorStop(.3, '#ffe07a99'); r.addColorStop(1, '#ffe07a00'); g.globalAlpha = .5 + .5 * Math.sin(s * 2); g.fillStyle = r; g.fillRect(X - 7, Y - 7, 14, 14); } g.globalAlpha = 1;
      } else if (this.temps === 'confettis') {
        this.grains = this.grains.filter((o) => o.y * W < H + 10);
        for (const o of this.grains) { o.vy = Math.min(.42, o.vy + 1.1 * dt); o.vx *= 1 - 1.4 * dt; o.x += o.vx * dt + Math.sin(ms / 300 + o.r) * .0012; o.y += o.vy * dt; o.r += o.a * dt; g.save(); g.translate(o.x * W, o.y * W); g.rotate(o.r); g.scale(1, Math.cos(o.r * 1.7)); g.fillStyle = o.c; g.fillRect(-3.5, -2.5, 7, 5); g.restore(); }
      }
    }
    vit() { if (this.anime || CALME) return; this.anime = true; const f = (ms) => { if (!this.anime) return; this.dessine(ms); requestAnimationFrame(f); }; requestAnimationFrame(f); }
    dort() { this.anime = false; }
    arrete() { this.tour++; this.joue = false; this.vol?.abort(); }
    async lance() {
      const t = ++this.tour; this.joue = true; this.msgs.replaceChildren(); tous('.bd', this.st).forEach((x) => x.classList.remove('la'));
      const d = (ms) => attends(ms).then(() => { if (t !== this.tour) throw 'parti'; });
      try { await this.histoire(this, d); await d(4500); } catch (e) { if (e !== 'parti') console.warn(e); }
      if (t === this.tour) this.joue = false;
    }
  }

  let jeu; // le Super Mini-moi : son vrai jeu, 44 Ko et ses images, seulement si on arrive jusque-là
  const leSuper = () => (jeu ??= new Promise((ok) => { const s = document.createElement('script'); s.src = '/accueil/super.js'; s.onload = () => { SUPER.prepare(); ok(true); }; s.onerror = () => ok(false); document.head.append(s); }));
  async function souleve(c, p) {
    const corps = un('.mi.d', c.st), [w] = CORPS.super; c.vol = new AbortController();
    const image = { getBoundingClientRect: () => { const r = corps.getBoundingClientRect(), s = r.width / w; return { left: r.left + 10 * s, top: r.top + 8 * s, width: 203 * s, height: 309 * s }; } };
    if (!CALME && await leSuper()) await SUPER.joue('soulever', { ecran: c.el, message: p, corps, image, autre: un('.mi.g', c.st), clips: {}, arret: c.vol.signal, part() {} });
    p.classList.add('or');
  }

  const HISTOIRES = {
    async humeur(c, d) {
      const pas = (n) => tous('.pas li').forEach((x, i) => x.classList.toggle('on', i === n));
      pas(-1); c.cafe(false); c.decor('jour'); c.pose('g', 'elodie-ange'); c.pose('d', 'kilian-ange'); await d(500);
      c.mot('moi', 'Ta journée ?'); c.dit('d', 'Ta journée ?', 1700); await d(1900);
      pas(0); c.decor('orage'); c.pose('g', 'elodie-demon', true); await d(600); c.mot('sys', 'Élodie a mis l’orage'); await d(3400);
      pas(1); c.mot('sys', 'Tu l’invites à prendre un café'); await d(1100); c.cafe(true); await d(4200); c.cafe(false); await d(700);
      pas(2); c.mot('lui', 'Ça me ferait vraiment du bien.'); c.dit('g', 'Ça me ferait vraiment du bien.', 5200, true); await d(1700);
      c.decor('soleil'); await d(700); c.pose('g', 'elodie-ange', true); await d(600);
    },
    async elodie(c, d) {
      c.decor('toit'); c.pose('g', 'elodie-ange'); c.pose('d', 'super'); c.mot('moi', 'Alors, ton exam ?'); await d(1100);
      const p = c.mot('lui', 'Je l’ai eu, yesss !'); c.dit('g', 'Je l’ai eu, yesss !', 2400); await d(2300);
      await c.touche(p); await d(0); await souleve(c, p); await d(100); c.dit('g', 'Je suis trop contente !', 3500);
    },
    async fabiano(c, d) {
      c.gateau(false); c.decor('pont'); c.pose('g', 'fabiano'); c.pose('d', 'kilian-ange'); await d(400);
      c.mot('lui', '7 h ! On va courir ?'); c.dit('g', '7 h ! On va courir ?', 1900); await d(1700);
      c.pose('d', 'k-zombie', true); await d(350); c.mot('moi', 'Courir… non…'); c.dit('d', 'Courir… non…', 2600); await d(2900);
      c.mot('lui', 'Il y a du gâteau après.'); c.dit('g', 'Il y a du gâteau après.', 2300); await d(500); c.gateau(true); await d(1900);
      c.pose('d', 'kilian-ange', true); await d(400); c.mot('moi', 'J’arrive !'); c.dit('d', 'J’arrive !', 3200);
    },
    async aurelia(c, d) {
      c.decor('theatre'); c.pose('g', ''); c.pose('d', ''); c.mot('moi', 'Alors, ces résultats ?'); await d(1000);
      c.mot('lui', 'J’ai mon diplôme !'); c.dit('g', 'J’ai mon diplôme !', 2000); await d(1500);
      const v = un('.film', c.st); if (v) { v.currentTime = 0; if (!CALME) v.play().catch(() => {}); } await d(1200);
      c.mot('moi', 'Bravo ! Je suis trop fier de toi.'); c.dit('d', 'Bravo !', 3200); c.confettis();
    },
  };

  /** Chaque conversation qu'on voit se joue et recommence ; sur ordinateur, les trois partent l'une après l'autre. */
  for (const groupe of tous('[data-conversations]')) {
    const l = tous('.conv', groupe).map((el) => new Conversation(el, HISTOIRES[el.dataset.histoire])); let pret = false;
    const suite = async (c) => { if (!pret || c.joue || c.part < .6 || (CALME && c.fait)) return; if (!c.fait) await attends(l.indexOf(c) * 900); if (c.joue || c.part < .6) return; c.fait = true; await c.lance(); setTimeout(suite, 50, c); };
    new IntersectionObserver((e, o) => { if (!e.some((x) => x.isIntersecting)) return; o.disconnect(); pret = true; // la première image de chacune, avant qu'on arrive
      for (const c of l) { const [decor, g, d] = { elodie: ['toit', 'elodie-ange', 'super'], fabiano: ['pont', 'fabiano', 'kilian-ange'], aurelia: ['theatre', '', ''], humeur: ['jour', 'elodie-ange', 'kilian-ange'] }[c.el.dataset.histoire]; if (d === 'super' && !CALME) leSuper(); c.decor(decor); c.pose('g', g); c.pose('d', d); suite(c); } }, { rootMargin: '700px 0px' }).observe(groupe);
    const vu = new IntersectionObserver((es) => { for (const e of es) { const c = l.find((x) => x.el === e.target); c.part = e.intersectionRatio; if (c.part > .15) c.vit(); else c.dort(); if (c.part < .3 && c.joue) c.arrete(); suite(c); } }, { threshold: [0, .15, .3, .5, .62, .8, 1] });
    l.forEach((c) => vu.observe(c.el));
  }
}
