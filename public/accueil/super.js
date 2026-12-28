// Fabriqué par super/moteur.cjs à partir du jeu de l'appli. Ne pas modifier à la main.
(() => {
const R = (a, b) => a + Math.random() * (b - a);
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const doux = (u) => u * u * (3 - 2 * u);
const vers = (a, b, k) => a + (b - a) * k;
const dors = (ms) => new Promise((ok) => setTimeout(ok, ms));
const TOUR = Math.PI * 2;
const OR = ["#fff3c4", "#ffd76a", "#ffb52e", "#ffffff"];
const JUS = ["#d3271c", "#e8412b", "#a9160f", "#f7c46a"];
const DEMI = 100;
const calme = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches;
// ─── les sons, fabriqués par le téléphone ; la voix de dessin animé, trois prises ────────────────────────────────────────
const leSon = () => window.SON.ctx ?? null;
function bruit(secondes, f0, f1, force) {
    const c = leSon();
    if (!c)
        return;
    const n = Math.ceil(c.sampleRate * secondes);
    const b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++)
        d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const [s, q, g] = [c.createBufferSource(), c.createBiquadFilter(), c.createGain()];
    s.buffer = b;
    q.type = "lowpass";
    q.frequency.setValueAtTime(f0, c.currentTime);
    q.frequency.exponentialRampToValueAtTime(f1, c.currentTime + secondes);
    g.gain.value = force * 0.5;
    s.connect(q).connect(g).connect(window.SON.sortie);
    s.start();
}
const secouerLeTelephone = (motif) => {
    if (navigator.userActivation?.hasBeenActive)
        navigator.vibrate?.(motif);
};
// ─── les vidéos ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const POSES = { envolee: { h: 600, bas: 1213, x: 400 }, vole: { h: 743, bas: 990, x: 400 }, atterrit: { h: 702, bas: 1211, x: 405 }, porte: { h: 662, bas: 1222, x: 400 } };
const PLANCHES = { "envolee": { "x": 66, "y": 0, "w": 260, "h": 638, "b": [[304, 613, 76, 279], [304, 615, 76, 279], [304, 619, 76, 279], [304, 621, 76, 279], [306, 625, 78, 279], [306, 627, 78, 281], [308, 629, 78, 281], [310, 631, 80, 281], [312, 633, 80, 281], [316, 635, 80, 283], [318, 635, 82, 283], [320, 635, 84, 283], [324, 635, 84, 285], [326, 633, 80, 285], [330, 633, 78, 285], [332, 633, 76, 287], [334, 633, 74, 287], [336, 633, 70, 287], [338, 635, 70, 287], [336, 633, 68, 289], [326, 631, 72, 289], [310, 627, 78, 287], [292, 619, 84, 285], [276, 607, 86, 283], [258, 591, 88, 283], [244, 577, 88, 281], [228, 571, 90, 279], [208, 555, 90, 277], [184, 535, 90, 279], [166, 515, 88, 283], [144, 495, 86, 285], [124, 477, 84, 291], [100, 455, 82, 299], [76, 435, 80, 305], [52, 413, 78, 311], [26, 391, 76, 317], [0, 367, 76, 319], [0, 345, 74, 321], [0, 321, 74, 321], [0, 295, 74, 323], [0, 269, 74, 323], [0, 243, 74, 323], [0, 219, 74, 321], [0, 193, 74, 319], [0, 165, 74, 317], [0, 139, 76, 315], [0, 111, 76, 311], [0, 85, 76, 307], [0, 57, 76, 303]] }, "vole": { "x": 22, "y": 94, "w": 322, "h": 444, "b": [[116, 499, 52, 303], [116, 499, 52, 303], [118, 501, 52, 303], [120, 501, 52, 303], [124, 503, 52, 305], [128, 507, 54, 305], [130, 511, 52, 305], [134, 517, 52, 307], [136, 523, 52, 309], [136, 531, 54, 309], [130, 535, 58, 311], [124, 535, 60, 309], [116, 527, 60, 307], [108, 509, 60, 307], [102, 495, 66, 303], [100, 487, 72, 299], [100, 487, 78, 299], [98, 485, 82, 297], [98, 485, 88, 295], [96, 483, 92, 291], [96, 483, 94, 287], [96, 483, 94, 287], [96, 481, 94, 287], [96, 481, 92, 287], [96, 481, 92, 289], [96, 483, 90, 291], [96, 483, 90, 293], [96, 483, 88, 297], [96, 483, 86, 299], [98, 483, 84, 301], [98, 483, 80, 305], [98, 485, 76, 311], [98, 485, 68, 317], [100, 485, 60, 323], [100, 485, 52, 331], [100, 487, 44, 335], [100, 487, 38, 339], [102, 487, 32, 341], [102, 487, 30, 341], [102, 487, 28, 341], [102, 489, 26, 337], [102, 489, 24, 335], [104, 489, 24, 333], [104, 489, 24, 329], [104, 489, 24, 325], [104, 489, 26, 319], [104, 489, 28, 315], [104, 489, 28, 313], [102, 489, 32, 309], [102, 489, 32, 307], [102, 489, 36, 303], [102, 487, 38, 301], [102, 487, 42, 299], [100, 487, 44, 297], [100, 487, 48, 297], [100, 487, 50, 295], [100, 485, 54, 295], [100, 485, 56, 295], [98, 485, 60, 295], [98, 485, 62, 295], [98, 485, 66, 297], [98, 483, 68, 299], [98, 483, 70, 299], [98, 483, 72, 301], [96, 483, 74, 303], [96, 483, 76, 305], [96, 483, 76, 307], [96, 481, 78, 307], [96, 481, 78, 311], [96, 481, 80, 311], [96, 481, 80, 313], [96, 481, 80, 315]] }, "atterrit": { "x": 0, "y": 204, "w": 360, "h": 410, "b": [[252, 611, 58, 295], [252, 611, 58, 295], [252, 611, 58, 295], [252, 611, 58, 295], [252, 611, 60, 295], [254, 611, 60, 295], [258, 609, 56, 297], [266, 607, 52, 301], [276, 603, 46, 307], [288, 605, 38, 315], [300, 609, 22, 327], [312, 609, 12, 339], [322, 609, 4, 347], [326, 609, 0, 357], [328, 609, 0, 359], [316, 609, 0, 359], [296, 609, 0, 359], [276, 609, 0, 359], [258, 609, 0, 359], [248, 609, 0, 359], [234, 609, 0, 359], [222, 609, 0, 351], [214, 609, 0, 341], [208, 609, 8, 331], [206, 609, 20, 321], [208, 609, 32, 313], [208, 609, 42, 309], [212, 609, 48, 305], [216, 609, 48, 303], [220, 609, 50, 301], [226, 609, 52, 299], [232, 609, 52, 299], [238, 609, 52, 299], [242, 609, 50, 299], [248, 609, 48, 299], [256, 609, 46, 301], [264, 609, 44, 303], [272, 609, 42, 305], [280, 609, 40, 307], [288, 609, 38, 309], [298, 609, 36, 311], [308, 609, 34, 313], [318, 609, 30, 315], [322, 609, 28, 317], [320, 609, 26, 319], [314, 609, 24, 323], [310, 609, 22, 323], [304, 609, 20, 327], [294, 609, 18, 329], [284, 609, 16, 333], [276, 609, 14, 335], [264, 609, 10, 337]] }, "porte": { "x": 0, "y": 218, "w": 360, "h": 416, "b": [[276, 617, 66, 289], [278, 617, 66, 289], [280, 617, 66, 289], [282, 617, 66, 291], [284, 619, 66, 291], [288, 619, 66, 291], [290, 619, 64, 291], [294, 619, 64, 291], [296, 621, 62, 291], [300, 621, 60, 291], [302, 621, 60, 291], [306, 621, 58, 291], [306, 621, 56, 291], [310, 623, 54, 291], [310, 623, 54, 293], [312, 625, 54, 293], [314, 625, 54, 295], [314, 627, 52, 297], [316, 627, 52, 299], [316, 627, 52, 301], [318, 629, 52, 303], [318, 629, 52, 303], [318, 629, 52, 305], [318, 629, 50, 307], [318, 629, 50, 307], [318, 629, 50, 309], [316, 629, 50, 309], [314, 629, 50, 311], [304, 631, 48, 313], [294, 631, 48, 315], [282, 627, 46, 319], [270, 625, 48, 315], [260, 615, 60, 303], [250, 607, 76, 291], [240, 601, 86, 285], [236, 597, 88, 285], [224, 593, 86, 287], [220, 591, 82, 293], [220, 591, 76, 299], [222, 591, 66, 307], [224, 593, 60, 315], [226, 597, 52, 323], [232, 601, 46, 331], [236, 605, 38, 337], [242, 605, 30, 343], [246, 605, 26, 351], [250, 605, 20, 355], [252, 605, 14, 359], [252, 605, 10, 359], [250, 605, 4, 359], [250, 605, 2, 359], [248, 605, 0, 359], [246, 605, 0, 359], [246, 605, 0, 359], [246, 605, 0, 353], [246, 605, 0, 345], [246, 605, 0, 337], [246, 605, 6, 331], [246, 605, 12, 325], [246, 605, 18, 319], [246, 605, 24, 317], [246, 605, 26, 317], [246, 605, 30, 317], [246, 605, 30, 319], [246, 605, 30, 319], [246, 605, 28, 319], [246, 605, 30, 319], [246, 605, 30, 319], [246, 605, 30, 321], [246, 605, 32, 323], [246, 605, 34, 325], [246, 605, 40, 327]] } };
/** Une planche de 24 images par seconde, qui se lit comme une vidéo. */
class Film {
    constructor(im, n) {
        this.im = im;
        this.n = n;
        this.pose = 0;
        this.depuis = 0;
        this.vite = 1;
        this.va = false;
        this.readyState = 4;
        this.seeking = false;
    }
    get duree() { return this.n / 24; }
    get currentTime() { return Math.min(this.duree, this.va ? this.pose + ((performance.now() - this.depuis) / 1000) * this.vite : this.pose); }
    set currentTime(t) { this.pose = t; this.depuis = performance.now(); }
    get playbackRate() { return this.vite; }
    set playbackRate(v) { this.currentTime = this.currentTime; this.vite = v; }
    get ended() { return this.currentTime >= this.duree; }
    play() { if (this.ended)
        this.currentTime = 0;
    else
        this.currentTime = this.currentTime; this.va = true; return Promise.resolve(); }
    pause() { this.currentTime = this.currentTime; this.va = false; }
}
const images = new Map();
const charger = async (nom) => { let im = images.get(nom); if (!im) {
    im = new Image();
    im.src = "/accueil/img/super-" + nom + ".webp";
    images.set(nom, im);
} await im.decode(); return im; };
// ─── les messages ────────────────────────────────────────────────────────────────────────────────────────────────────────
class Jeu {
    constructor(ecran) {
        this.ecran = ecran;
        this.S = { nom: null, x: 0, y: 0, sc: 1, rot: 0, mir: false, op: 0, et: 0, vet: 0, trace: false };
        /** pixels par unité */
        this.u = 1;
        this.prises = new Map();
        this.image = 0;
        this.avant = performance.now();
        this.trace = [];
        this.grains = [];
        this.ondes = [];
        this.eclats = [];
        this.sale = false;
        this.vitesse = 0;
        this.dernier = null;
        /** ses images du départ : il se rassoit avec, à l'envers */
        this.depart = [];
        this.assoit = null;
        this.fini = false;
        this.tailler = () => {
            const { clientWidth: w, clientHeight: h } = this.ecran;
            for (const [c, d] of [[this.derriere, Math.min(2, devicePixelRatio || 1)], [this.devant, Math.min(1.5, devicePixelRatio || 1)]])
                Object.assign(c, { width: Math.round(w * d), height: Math.round(h * d) });
        };
        this.tourner = (t) => {
            if (this.fini)
                return;
            this.image = requestAnimationFrame(this.tourner);
            const d = Math.min(0.04, Math.max(0, (t - this.avant) / 1000));
            this.avant = t;
            const { S } = this;
            const c = this.derriere;
            const g = c.getContext("2d");
            const k = c.width / Math.max(1, this.W);
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, c.width, c.height);
            g.setTransform(k, 0, 0, k, 0, 0);
            const [cx, cy] = this.centre();
            // (il s'étire quand il file, il s'écrase quand il se pose)
            const v = this.dernier ? Math.hypot(cx - this.dernier[0], cy - this.dernier[1]) / Math.max(d, 0.008) : 0;
            this.dernier = [cx, cy];
            this.vitesse = this.vitesse * 0.6 + v * 0.4;
            const but = S.nom === "vole" ? Math.min(0.24, this.vitesse / 9500) : 0;
            for (let i = 0; i < 3; i++) {
                S.vet += (((but - S.et) * 520 - S.vet * 20) * d) / 3;
                S.et = borne(S.et + (S.vet * d) / 3, -0.3, 0.32);
            }
            if (S.nom === "vole" && S.trace && S.op)
                this.trace.push({ x: cx, y: cy, t });
            this.trace = this.trace.filter((p) => t - p.t < 520);
            this.laTrainee(g, t);
            if (this.assoit)
                this.sAssoit(g);
            else if (S.nom && S.op > 0.01) {
                const p = this.prises.get(S.nom);
                this.lire(p);
                const pose = POSES[S.nom];
                const z = (DEMI * 2 * this.u * S.sc) / (pose.h / 2);
                const pieds = S.nom === "vole" ? 0 : DEMI * this.u * S.sc * S.et;
                g.save();
                g.globalAlpha = S.op;
                g.translate(S.x, S.y - DEMI * this.u * S.sc);
                g.rotate(S.rot);
                g.scale((S.mir ? -1 : 1) * (1 - S.et * 0.55), 1 + S.et);
                g.translate(0, DEMI * this.u * S.sc - pieds);
                g.imageSmoothingQuality = "high";
                if (p.c.width)
                    g.drawImage(p.c, (-pose.x / 2) * z, (-pose.bas / 2) * z, p.c.width * z, p.c.height * z);
                g.restore();
            }
            this.lesEclats(d);
        };
        const creer = (quoi, classe) => {
            const e = document.createElement(quoi);
            e.className = classe;
            e.setAttribute("aria-hidden", "true");
            ecran.append(e);
            return e;
        };
        this.derriere = creer("canvas", "pm-super");
        this.haut = creer("div", "pm-super haut");
        this.devant = creer("canvas", "pm-super eclats");
        this.videos = creer("div", "pm-super videos");
        this.flou = document.createElement("canvas");
        this.flou.width = this.flou.height = 64;
        const g = this.flou.getContext("2d");
        const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        [[0, "#ffffff"], [0.35, "#ffffffd0"], [1, "#ffffff00"]].forEach(([a, c]) => r.addColorStop(a, c));
        g.fillStyle = r;
        g.fillRect(0, 0, 64, 64);
        this.tailler();
        window.addEventListener("resize", this.tailler);
        this.image = requestAnimationFrame(this.tourner);
    }
    get W() {
        return this.ecran.clientWidth;
    }
    get H() {
        return this.ecran.clientHeight;
    }
    /** Là où l'on écrit. */
    get sol() {
        const bas = this.ecran.querySelector(".pm-bas");
        return bas ? this.ou(bas).y : this.H;
    }
    ou(e) {
        const [r, a] = [e.getBoundingClientRect(), this.ecran.getBoundingClientRect()];
        return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
    }
    /** Devant les messages, ou derrière eux. */
    passer(devant) {
        this.derriere.classList.toggle("derriere", !devant);
    }
    fermer() {
        if (this.fini)
            return;
        this.fini = true;
        cancelAnimationFrame(this.image);
        window.removeEventListener("resize", this.tailler);
        for (const p of this.prises.values())
            p.v.pause();
        for (const e of [this.derriere, this.devant, this.haut, this.videos])
            e.remove();
    }
    // ── ses prises
    async prete(nom, adresse) {
        const la = this.prises.get(nom);
        if (la)
            return la;
        const im = await charger(nom);
        const c = document.createElement("canvas");
        c.width = 360;
        c.height = 640;
        const p = { nom, v: new Film(im, PLANCHES[nom].b.length), c, im: null, b: null, vu: -1 };
        this.prises.set(nom, p);
        return p;
    }
    lire(p) {
        const m = PLANCHES[p.nom], i = Math.min(m.b.length - 1, Math.floor(p.v.currentTime * 24 + 0.01));
        if (i / 24 === p.vu)
            return false;
        p.vu = i / 24;
        const g = p.c.getContext("2d"), b = m.b[i];
        g.clearRect(0, 0, 360, 640);
        g.drawImage(p.v.im, (i % 8) * m.w, Math.floor(i / 8) * m.h, m.w, m.h, m.x, m.y, m.w, m.h);
        p.b = b ? { haut: b[0], bas: b[1], g: b[2], d: b[3] } : null;
        return true;
    }
    /** Elle attend à cet instant, sa première image déjà dessinée : la suivante s'enchaîne sans clignoter. */
    async armer(nom, t) {
        const p = this.prises.get(nom);
        p.v.pause();
        p.v.currentTime = t;
        for (let k = 0; k < 90 && (p.v.seeking || p.v.readyState < 2); k++)
            await dors(12);
        p.vu = -1;
        this.lire(p);
    }
    /** Lue une fois, cachée et en vitesse, pour savoir quand et où ça arrive. */
    async mesurer(nom, adresse, defaut, trouver) {
        return trouver(PLANCHES[nom].b.map((b, i) => ({ t: i / 24, b: b ? { haut: b[0], bas: b[1] } : null, x: null, r: 0 }))) || defaut;
    }
    prendre(nom, vite = 1) {
        const p = this.prises.get(nom);
        this.S.nom = nom;
        p.v.playbackRate = vite;
        void p.v.play().catch(() => undefined);
        return p;
    }
    /** Joue la prise armée jusqu'à `a` (en secondes) ; `cb` : à chaque image. */
    async jouer(nom, a, cb, vite = 1) {
        const p = this.prendre(nom, vite);
        const faits = new Set();
        const une = (cle, f) => {
            if (faits.has(cle))
                return;
            faits.add(cle);
            f();
        };
        const t0 = performance.now();
        while (!this.fini) {
            const t = p.v.currentTime;
            cb?.(t, une, p);
            if (t >= a || p.v.ended || performance.now() - t0 > 9000)
                return;
            await new Promise((ok) => requestAnimationFrame(ok));
        }
    }
    /** Le temps d'un choc, l'image s'arrête. */
    arret(p, ms) {
        p.v.pause();
        setTimeout(() => !this.fini && void p.v.play().catch(() => undefined), ms);
    }
    async tire(ms, f) {
        const t0 = performance.now();
        for (;;) {
            if (this.fini)
                return;
            const u = borne((performance.now() - t0) / ms, 0, 1);
            f(u);
            if (u >= 1)
                return;
            await new Promise((ok) => requestAnimationFrame(ok));
        }
    }
    // ── ce qui vole
    etincelles(x, y, n, v = 260) {
        for (let i = 0; i < n; i++) {
            const [a, s] = [R(0, TOUR), R(0.15, 1) * v];
            this.grain({ x: x + R(-4, 4), y: y + R(-4, 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: 520, r: R(0.8, 2.6), c: OR[i % 4], vie: R(0.35, 1) });
        }
    }
    grain(g) {
        this.grains.push({ vx: 0, vy: 0, g: 0, f: 0.6, r: 2, gr: 0, c: "#fff", flou: false, o: 1, t: 0, vie: 0.6, ...g });
    }
    poussiere(x, y, n) {
        for (let i = 0; i < n; i++) {
            const s = i % 2 ? 1 : -1;
            this.grain({ x: x + s * R(0, 26), y: y + R(-4, 4), vx: s * R(40, 330), vy: R(-90, -4), g: 60, f: 3.2, r: R(7, 22), gr: 1.6, flou: true, o: 0.34, vie: R(0.45, 1) });
        }
    }
    /** Un nuage de poussière : on ne voit pas comment il se change. */
    nuage(x, y, large, haut) {
        for (let i = 0; i < 34; i++) {
            const [a, v] = [R(0, TOUR), R(20, 190)];
            this.grain({ x: x + R(-large, large), y: y + R(-haut, haut), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -20, f: 3.4, r: R(24, 44), gr: 1.1, flou: true, o: 0.92, vie: R(0.4, 0.8) });
        }
        bruit(0.25, 300, 2200, 0.7);
    }
    coeurs(x, y) {
        for (let i = 0; i < 12; i++)
            this.grain({ x: x + R(-60, 60), y: y + R(-20, 30), vx: R(-20, 20), vy: R(-130, -50), g: -30, r: R(6, 12), c: i % 3 ? "#ff5f93" : "#ffd35a", coeur: true, vie: R(1, 1.9) });
    }
    onde(x, y, r, plat = 0.32) {
        this.ondes.push({ x, y, r, plat, t: 0 });
    }
    secoue(force) {
        this.ecran.animate([0, 1, -0.8, 0.5, -0.3, 0.12, 0].map((k, i) => ({ transform: `translate(${k * (i % 2 ? -7 : 5) * force}px,${k * 10 * force}px)` })), { duration: 380 });
    }
    /** Les messages encaissent, du plus proche au plus loin. */
    tousBougent(x, y, force = 1) {
        for (const b of this.ecran.querySelectorAll("[data-message-garde],.pm-carte")) {
            const r = this.ou(b);
            const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2];
            const d = Math.hypot(cx - x, (cy - y) * 1.2);
            const f = force * Math.exp(-d / 260);
            if (f < 0.05)
                continue;
            const s = cx < x ? -1 : 1;
            b.animate([{ transform: "none" }, { transform: `translate(${s * 7 * f}px,${-24 * f}px) rotate(${s * 3.4 * f}deg)`, offset: 0.28, easing: "ease-in" }, { transform: `translateY(${5 * f}px)`, offset: 0.6 }, { transform: `translateY(${-3 * f}px)`, offset: 0.8 }, { transform: "none" }], { duration: 620, delay: d * 0.55, easing: "ease-out" });
        }
    }
    // ── à chaque image
    centre() {
        return [this.S.x, this.S.y - DEMI * this.u * this.S.sc];
    }
    /** Un ruban d'or qui s'amincit. */
    laTrainee(g, t) {
        if (this.trace.length < 3)
            return;
        g.save();
        g.globalCompositeOperation = "lighter";
        g.lineCap = "round";
        for (const [l, c, a] of [[64, "#ff9a1e", 0.05], [34, "#ffb93e", 0.12], [13, "#ffe08a", 0.3], [4, "#fffbe6", 0.6]]) {
            g.strokeStyle = c;
            for (let i = 1; i < this.trace.length; i++) {
                const [p, q] = [this.trace[i - 1], this.trace[i]];
                const reste = 1 - (t - q.t) / 520;
                if (reste <= 0 || Math.hypot(p.x - q.x, p.y - q.y) > 260)
                    continue;
                g.globalAlpha = a * reste;
                g.lineWidth = l * reste * this.S.sc;
                g.beginPath();
                g.moveTo(p.x, p.y);
                g.lineTo(q.x, q.y);
                g.stroke();
            }
        }
        g.restore();
        if (Math.random() < 0.8) {
            const p = this.trace.at(-1);
            this.grain({ x: p.x + R(-16, 16), y: p.y + R(-16, 16), vx: R(-30, 30), vy: R(-20, 40), g: 120, r: R(0.8, 2.2), c: OR[Math.floor(Math.random() * 4)], vie: R(0.4, 0.9) });
        }
    }
    lesEclats(d) {
        const c = this.devant;
        const g = c.getContext("2d");
        const k = c.width / Math.max(1, this.W);
        if (this.sale) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, c.width, c.height);
            this.sale = false;
        }
        if (!(this.eclats.length || this.grains.length || this.ondes.length))
            return;
        this.sale = true;
        g.setTransform(k, 0, 0, k, 0, 0);
        this.ondes = this.ondes.filter((o) => {
            o.t += d;
            const u = o.t / 0.5;
            if (u >= 1)
                return false;
            const e = 1 - (1 - u) ** 3;
            g.globalAlpha = (1 - u) * 0.8;
            g.strokeStyle = "#ffe6a0";
            g.lineWidth = 7 * (1 - u) + 0.5;
            g.beginPath();
            g.ellipse(o.x, o.y, o.r * e, o.r * e * o.plat, 0, 0, TOUR);
            g.stroke();
            return true;
        });
        for (const e of this.eclats)
            this.bouger(e, d);
        for (const e of this.eclats)
            if (!e.loin)
                this.peindre(g, e, k);
        g.setTransform(k, 0, 0, k, 0, 0);
        this.grains = this.grains.filter((p) => {
            p.t += d;
            const o = 1 - p.t / p.vie;
            if (o <= 0)
                return false;
            p.vy += p.g * d;
            const f = 1 - p.f * d;
            p.vx *= f;
            p.vy *= f;
            p.x += p.vx * d;
            p.y += p.vy * d;
            g.globalAlpha = Math.min(1, o * 1.5) * p.o;
            if (p.flou) {
                const r = p.r * (1 + p.gr * p.t);
                g.drawImage(this.flou, p.x - r, p.y - r, 2 * r, 2 * r);
            }
            else if (p.coeur) {
                const r = p.r;
                g.fillStyle = p.c;
                g.beginPath();
                g.moveTo(p.x, p.y + r);
                g.bezierCurveTo(p.x - 2 * r, p.y - r * 0.3, p.x - r * 0.8, p.y - 1.6 * r, p.x, p.y - r * 0.5);
                g.bezierCurveTo(p.x + r * 0.8, p.y - 1.6 * r, p.x + 2 * r, p.y - r * 0.3, p.x, p.y + r);
                g.fill();
            }
            else {
                g.fillStyle = p.c;
                g.beginPath();
                g.arc(p.x, p.y, p.r * Math.min(1, o * 2), 0, TOUR);
                g.fill();
            }
            return true;
        });
        for (const e of this.eclats)
            if (e.loin)
                this.peindre(g, e, k);
        g.globalAlpha = 1;
    }
    bouger(e, d) {
        e.t += d;
        if (e.mode === "retour") {
            const p = e.depuis;
            const u = doux(borne((e.t - p.attente) / 0.62, 0, 1));
            e.o = Math.min(1, e.o + d * 5);
            e.x = vers(p.x, e.bx + e.dx, u) + Math.sin(u * Math.PI) * p.courbe;
            e.y = vers(p.y, e.by + e.dy, u) - Math.sin(u * Math.PI) * 70;
            [e.a, e.rx, e.ry, e.z] = [p.a * (1 - u), p.rx * (1 - u), p.ry * (1 - u), 0];
            return;
        }
        e.vy += 1700 * d;
        e.x += e.vx * d;
        e.y += e.vy * d;
        e.z = Math.max(-0.3, e.z + e.vz * d);
        e.a += e.va * d;
        e.rx += e.vrx * d;
        e.ry += e.vry * d;
        if ((e.x < 4 && e.vx < 0) || (e.x > this.W - 4 && e.vx > 0))
            e.vx *= -0.5;
        if (!e.loin && e.y > e.sol && e.vy > 0) {
            e.y = e.sol;
            if (e.vy > 150)
                [e.vy, e.vx, e.va, e.vrx, e.vry] = [e.vy * -0.34, e.vx * 0.6, e.va * 0.5, e.vrx * 0.4, e.vry * 0.4];
            else
                [e.vy, e.vx, e.va, e.vrx, e.vry, e.rx, e.ry] = [0, e.vx * 0.8, 0, 0, 0, vers(e.rx, Math.round(e.rx / TOUR) * TOUR + 1.05, 0.2), vers(e.ry, Math.round(e.ry / TOUR) * TOUR, 0.2)];
        }
        if (e.t > 1.6)
            e.o = Math.max(0, e.o - d * 1.8);
    }
    peindre(g, e, k) {
        if (e.o <= 0.01)
            return;
        const z = 1 + Math.max(-0.4, e.z);
        const [c, s, kx, ky] = [Math.cos(e.a), Math.sin(e.a), Math.cos(e.ry), Math.cos(e.rx)];
        g.globalAlpha = e.o * (e.loin ? borne(3.4 - e.z * 1.1, 0, 1) : 1);
        g.setTransform(k * c * kx * z, k * s * kx * z, -k * s * ky * z, k * c * ky * z, k * e.x, k * e.y);
        g.drawImage(e.im, -e.ox, -e.oy, e.w, e.h);
    }
    lancer(l, ix, iy, dir) {
        for (const e of l) {
            const [dx, dy] = [e.x - ix, e.y - iy];
            const d = Math.hypot(dx, dy) + 6;
            const f = R(0.7, 1.3) * (520 / (1 + d * 0.012));
            Object.assign(e, { vx: (dx / d) * f * 0.75 + dir * R(140, 560), vy: (dy / d) * f * 0.6 - R(120, 560), va: R(-9, 9), vrx: R(-11, 11), vry: R(-11, 11), vz: Math.random() < 0.16 && e.aire > 90 ? R(1.6, 3) : R(-0.2, 0.5), sol: this.sol - R(2, 10), t: 0 });
            e.loin = e.vz > 1.5;
        }
        this.eclats = l;
    }
    /** Chaque morceau rentre à sa place. */
    async recoller(l, r) {
        for (const e of l) {
            const tour = (a) => ((((a + Math.PI) % TOUR) + TOUR) % TOUR) - Math.PI;
            Object.assign(e, { bx: r.x, by: r.y, mode: "retour", loin: false, t: 0, o: 0, depuis: { x: borne(e.x, 6, this.W - 6), y: Math.min(e.y, this.sol), a: tour(e.a), rx: tour(e.rx), ry: tour(e.ry), attente: R(0, 0.3), courbe: R(-30, 30) } });
        }
        this.eclats = l;
        bruit(0.7, 300, 3000, 0.3);
        await dors(960);
        this.eclats = [];
    }
    // ── aller et venir
    courbe(pts) {
        const P = [pts[0], ...pts, pts.at(-1)];
        const n = pts.length - 1;
        return (q) => {
            const s = Math.min(n - 1e-4, q * n);
            const i = Math.floor(s);
            const t = s - i;
            const un = (k) => {
                const [a, b, c, d] = [0, 1, 2, 3].map((j) => P[i + j][k]);
                return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
            };
            return [un(0), un(1)];
        };
    }
    /** Suit une courbe qui passe par tous les points (son milieu), tourné vers où il va. */
    async voler(pts, ms, o = {}) {
        const { S } = this;
        const { ease = doux, sc, fin = 0, cb } = o;
        if (S.nom !== "vole")
            this.prendre("vole", 1.3);
        const en = this.courbe(pts);
        const faits = new Set();
        const une = (cle, f) => !faits.has(cle) && (faits.add(cle), f());
        let rot = S.rot;
        await this.tire(ms, (q) => {
            const e = ease(q);
            if (sc)
                S.sc = vers(sc[0], sc[1], e);
            const [[x, y], [x2, y2]] = [en(e), en(Math.min(1, e + 0.012))];
            S.x = x;
            S.y = y + DEMI * this.u * S.sc;
            const [dx, dy] = [x2 - x, y2 - y];
            if (Math.hypot(dx, dy) > 0.3) {
                let b = Math.atan2(dx, -dy);
                while (b - rot > Math.PI)
                    b -= TOUR;
                while (b - rot < -Math.PI)
                    b += TOUR;
                rot += (b - rot) * 0.3;
            }
            const f = fin ? borne((q - fin) / (1 - fin), 0, 1) : 0;
            S.rot = f ? vers(rot, Math.round(rot / TOUR) * TOUR, doux(f)) : rot;
            cb?.(q, une);
        });
    }
    /** Il se lève de sa place, dans la scène, et sort par le haut. `corps` : son image là-haut. */
    async quitter(corps, image) {
        const p = this.prises.get("envolee");
        await this.armer("envolee", 0);
        const r = this.ou(image);
        const b = p.b;
        const k = r.h / (b.bas - b.haut);
        const [x0, y0] = [r.x - b.g * k, r.y - b.haut * k];
        this.passer(true);
        this.assoit = { image: 0, k, x0, y0 };
        const garder = () => {
            if (!p.b)
                return;
            const c = document.createElement("canvas");
            Object.assign(c, { width: p.b.d - p.b.g + 2, height: p.b.bas - p.b.haut + 2 });
            c.getContext("2d").drawImage(p.c, -p.b.g, -p.b.haut);
            this.depart.push({ t: p.vu, c, x: p.b.g, y: p.b.haut });
            this.assoit.image = this.depart.length - 1;
        };
        garder();
        // (sa première image est à l'écran avant que l'autre s'efface)
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        corps.style.visibility = "hidden";
        void p.v.play().catch(() => undefined);
        let la = [r.x + r.w / 2, r.y + r.h / 2];
        let avant = la;
        let pousse = false;
        const t0 = performance.now();
        while (!this.fini && performance.now() - t0 < 4000) {
            if (this.lire(p)) {
                garder();
                // (sa tête sort de l'image : la suite se joue en vol)
                if (!p.b || (p.b.haut < 4 && p.v.currentTime > 0.6))
                    break;
                avant = la;
                la = [x0 + ((p.b.g + p.b.d) / 2) * k, y0 + ((p.b.haut + p.b.bas) / 2) * k];
                if (!pousse && p.v.currentTime > 0.6 && p.b.bas < b.bas - 12) {
                    pousse = true;
                    bruit(0.9, 400, 3800, 0.55);
                    this.secoue(0.7);
                    this.poussiere(r.x + r.w / 2, r.y + r.h * 0.7, 14);
                }
            }
            if (p.v.ended)
                break;
            await new Promise((ok) => requestAnimationFrame(ok));
        }
        p.v.pause();
        const { S } = this;
        Object.assign(S, { x: la[0], y: la[1] + Math.min(0, la[1] - avant[1]) + DEMI * this.u, sc: 1, rot: 0, mir: false, op: 1, trace: true });
        this.prendre("vole", 1.3);
        this.assoit = null;
    }
    sAssoit(g) {
        const { image, k, x0, y0 } = this.assoit;
        const i = this.depart[image];
        if (i)
            g.drawImage(i.c, x0 + i.x * k, y0 + i.y * k, i.c.width * k, i.c.height * k);
    }
    /** Il revient par le haut, et se rassoit : ses images du départ, à l'envers. */
    async rentrer(corps, image) {
        const { S } = this;
        this.passer(true);
        S.trace = true;
        const r = this.ou(image);
        const [x, c] = [r.x + r.w / 2, this.centre()];
        await this.armer("vole", 0.7);
        bruit(0.7, 600, 3600, 0.4);
        await this.voler([c, [c[0] + (x - c[0]) * 0.5, c[1] - 120], [x, -170 * this.u]], 620, { ease: (u) => u * u, sc: [S.sc, 1] });
        S.op = 0;
        S.trace = false;
        const premier = this.depart[0];
        const k = r.h / premier.c.height;
        const [x0, y0] = [r.x - premier.x * k, r.y - premier.y * k];
        const fin = this.depart.findLastIndex((i) => i.y > 2);
        const t1 = this.depart[Math.max(0, fin)].t;
        this.assoit = { image: Math.max(0, fin), k, x0, y0 };
        let pose = false;
        await this.tire((t1 / 1.25) * 1000, (u) => {
            const t = t1 * (1 - u);
            const i = this.depart.findLastIndex((y) => y.t <= t + 0.001);
            this.assoit.image = Math.max(0, i);
            if (!pose && this.depart[Math.max(0, i)].y + this.depart[Math.max(0, i)].c.height > premier.y + premier.c.height - 6) {
                pose = true;
                bruit(0.3, 300, 60, 0.6);
                corps.animate([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], { duration: 260 });
            }
        });
        corps.style.visibility = "";
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        this.assoit = null;
    }
    /** Il plonge, passe derrière les messages, ressort devant, et reste suspendu juste au-dessus. */
    async plonger(x, y, sc) {
        const { S, W, H, u } = this;
        const c = this.centre();
        const g = x < W / 2 ? -1 : 1;
        const hy = Math.max(110 * u, y - DEMI * u * sc - 150 * u);
        const pres = sc * 1.32;
        bruit(0.9, 2600, 500, 0.3);
        await this.voler([c, [c[0] - g * 20, c[1] - 90], [W * 0.5 - g * W * 0.2, -190]], 430, { ease: (q) => q * q * (1.6 - 0.6 * q) });
        this.passer(false);
        // (il prend de la vitesse en tombant, et la perd en remontant)
        await this.voler([[W * 0.5 - g * W * 0.42, -190], [W * 0.5 - g * W * 0.36, H * 0.3], [W * 0.5 - g * W * 0.1, H * 0.7], [W * 0.5 + g * W * 0.3, H * 0.62], [x + g * 22, hy + 60], [x, hy]], 900, {
            ease: (q) => (q < 0.5 ? 0.62 * Math.pow(q * 2, 1.45) : 0.62 + 0.38 * (1 - Math.pow(1 - (q - 0.5) * 2, 2.1))),
            sc: [S.sc * 0.8, pres],
            fin: 0.74,
            cb: (q, une) => {
                if (q > 0.66)
                    une("devant", () => this.passer(true));
                if (q > 0.3)
                    une("vent", () => {
                        bruit(0.45, 500, 3400, 0.5);
                        [...this.ecran.querySelectorAll("[data-message-garde]")].slice(-8).forEach((b, i) => b.animate([{ transform: "none" }, { transform: `translateX(${g * 13}px) rotate(${g * 2.2}deg)` }, { transform: `translateX(${-g * 4}px)` }, { transform: "none" }], { duration: 520, delay: i * 40, easing: "ease-out" }));
                    });
            },
        });
        S.rot = 0;
        const y1 = S.y;
        await this.tire(210, (q) => {
            S.y = y1 - 14 * Math.sin(q * Math.PI * 0.5);
            S.rot = -0.1 * g * Math.sin(q * Math.PI);
        });
        S.trace = false;
        const [y2, s0] = [S.y, S.sc];
        bruit(0.2, 3000, 400, 0.5);
        await this.tire(150, (q) => {
            const k = q * q * q * 0.6 + q * 0.4;
            S.rot = 0;
            S.y = vers(y2, y, k);
            S.sc = vers(s0, sc, k);
        });
        S.vet = -9;
    }
    /** Genou à terre, tout l'écran encaisse. */
    async poser(x, y, a, vite = 1.5) {
        const { S } = this;
        Object.assign(S, { x, y, rot: 0 });
        this.secoue(1);
        this.onde(x, y - 3, 170 * S.sc * this.u + 40);
        this.poussiere(x, y - 4, 22);
        this.etincelles(x, y - 6, 26, 300);
        this.tousBougent(x, y);
        bruit(0.5, 420, 45, 1);
        secouerLeTelephone([40, 30, 20]);
        await this.jouer("atterrit", a, undefined, vite);
    }
}
/** Genou à terre à 0,25 s, debout à 2 s : c'est écrit dans la consigne. */
const ATTERRI = 0.25;
const DEBOUT = 2;
const sursaute = (e) => void e?.animate([{ transform: "none" }, { transform: "translateY(-14px)", easing: "ease-in" }, { transform: "none" }], { duration: 340, easing: "ease-out" });
async function soulever(j, o, m) {
    const { S } = j;
    const b = o.message;
    const sc = 1.02;
    const r0 = j.ou(b);
    const z = (DEMI * 2 * j.u * sc) / (POSES.porte.h / 2);
    const genou = -0.2 * DEMI * 2 * j.u * sc;
    const x = borne(r0.x + r0.w / 2, 86, j.W - 86);
    const y = Math.min(r0.y + r0.h - genou - 4, j.H - 8);
    await j.quitter(o.corps, o.image);
    await j.plonger(x, y, sc);
    await j.poser(x, y, DEBOUT);
    // (une copie du message suit ses mains ; le vrai garde sa place)
    const r = j.ou(b);
    const copie = b.cloneNode(true);
    copie.className = `${b.className.replace(/\b(vise|or)\b/g, "")} porte`;
    copie.removeAttribute("data-message-garde");
    copie.style.width = `${r.w}px`;
    j.haut.append(copie);
    b.classList.add("parti");
    const M = { x: r.x + r.w / 2, y: r.y + r.h, a: 0, s: 1 };
    const mettre = () => (copie.style.transform = `translate(${M.x - r.w / 2}px,${M.y - r.h}px) rotate(${M.a}rad) scale(${M.s})`);
    mettre();
    const [dx, dy] = [M.x - x, M.y - (y + genou)];
    // (ses mains passent au-dessus de sa tête à `touche` : il l'a pris 0,6 s avant)
    const [prend, leve, haut] = [m.touche - 0.6, m.touche - 0.26, m.touche + 0.14];
    const tete = -DEMI * 2 * j.u * sc;
    /** le haut de ce qu'on voit de lui : ses mains, une fois levées */
    const mains = (p) => (p.b ? (p.b.haut - POSES.porte.bas / 2) * z : tete);
    let [va, h] = [0, tete];
    await j.jouer("porte", 2.85, (t, une, p) => {
        const k = borne((t - prend) / 0.5, 0, 1);
        if (t > m.touche)
            h = vers(h, Math.min(tete, mains(p)), 0.5);
        const main = t < leve ? genou : t < m.touche ? vers(genou, tete, ((t - leve) / 0.26) ** 1.4) : h;
        if (t > prend) {
            M.x = x + dx * (1 - k);
            M.y = y + main + dy * (1 - k);
        }
        if (t > prend && t < leve)
            M.a = Math.sin(performance.now() * 0.045) * 0.018;
        if (t >= leve) {
            une("leve", () => {
                bruit(0.5, 200, 1900, 0.6);
                j.secoue(0.6);
                j.poussiere(x, y, 14);
                j.tousBougent(x, y, 0.7);
            });
            va += (-M.a * 130 - va * 6) * 0.016 + (t < haut ? 0.05 : 0);
            M.a += va * 0.016;
            M.s = 1 + 0.12 * borne((t - leve) / 0.5, 0, 1);
        }
        if (t > haut)
            une("haut", () => {
                j.etincelles(M.x, M.y - r.h / 2, 34, 300);
                j.onde(M.x, M.y, 130, 0.4);
                copie.classList.add("or");
                bruit(0.6, 1200, 3200, 0.2);
            });
        mettre();
    }, 1.15);
    // il s'envole avec, jusqu'à son ami
    const la = o.autre ? j.ou(o.autre) : { x: j.W * 0.62, y: j.ou(o.image).y, w: 90, h: 150 * j.u };
    const chez = j.ou(o.image);
    const [ax, ay, sc0] = [S.x, S.y, S.sc];
    // (à côté de lui, entre les deux, ou au milieu de l'écran s'il est seul)
    const bx = borne(vers(la.x + la.w / 2, chez.x + chez.w / 2, 0.66), 80, j.W - 80);
    const by = la.y + la.h * 0.98;
    const porter = () => {
        M.x = S.x;
        M.y = S.y + h * (S.sc / sc);
        mettre();
    };
    bruit(1, 300, 2600, 0.45);
    await j.tire(1500, (u) => {
        const k = Math.pow(doux(u), 1.15);
        S.x = vers(ax, bx, k) + Math.sin(u * 9) * 7 * (1 - u);
        S.y = vers(ay, by, k);
        S.sc = vers(sc0, 0.8, k);
        S.rot = Math.sin(u * Math.PI) * (bx - ax) * -0.0009;
        M.a = Math.sin(u * 8) * 0.05 * (1 - u);
        if (Math.random() < 0.7)
            j.grain({ x: S.x + R(-14, 14), y: S.y + R(-6, 6), vx: R(-30, 30), vy: R(40, 160), g: 60, r: R(1, 2.8), c: OR[Math.floor(Math.random() * 4)], vie: R(0.4, 0.9) });
        porter();
    });
    // il le lui offre
    S.rot = M.a = 0;
    bruit(0.8, 900, 2600, 0.18);
    j.coeurs(la.x + la.w / 2, la.y + la.h * 0.3);
    sursaute(o.autre);
    await j.tire(1700, (u) => {
        S.y = by + Math.sin(u * 5) * 4;
        M.s = 1.16 + 0.03 * Math.sin(u * 12);
        porter();
    });
    // le message redescend à sa place, avec son liseré d'or
    const c0 = { ...M };
    const f = j.ou(b);
    const revient = j
        .tire(620, (u) => {
        const k = doux(u);
        M.x = vers(c0.x, f.x + f.w / 2, k);
        M.y = vers(c0.y, f.y + f.h, k) - Math.sin(u * Math.PI) * 30;
        M.s = vers(c0.s, 1, k);
        M.a = Math.sin(u * TOUR) * 0.12;
        mettre();
    })
        .then(() => {
        copie.remove();
        b.classList.remove("parti", "vise");
        b.classList.add("or");
        j.etincelles(f.x + f.w / 2, f.y + f.h / 2, 24, 260);
        j.tousBougent(f.x + f.w / 2, f.y + f.h, 0.45);
        bruit(0.15, 900, 200, 0.5);
    });
    await j.rentrer(o.corps, o.image);
    await revient;
}
/** Joue ce pouvoir, une fois ; finit toujours, et remet tout en place. Rend `false` s'il n'a pas pu se jouer. */
async function jouerPouvoir(pouvoir, o) {
    if (o.arret.aborted)
        return false;
    if (calme()) {
        // (moins d'animations : seulement ce que ça change)
        if (pouvoir === "casser")
            o.message.classList.add("brise");
        return true;
    }
    const j = new Jeu(o.ecran);
    const { clips } = o;
    o.arret.addEventListener("abort", () => j.fermer(), { once: true });
    const liste = o.ecran.querySelector("[data-defile]");
    const garde = setTimeout(() => j.fermer(), 30000);
    let bien = false;
    try {
        // (tout est là, et mesuré, avant qu'il parte : jamais de pause au milieu)
        await Promise.all(["envolee", "vole", "atterrit", "porte"].map((p) => j.prete(p, clips[p])));
        const quoi = pouvoir === "casser" ? "poing" : pouvoir === "soulever" ? "porte" : "splatch";
        const m = await mesurerLePouvoir(j, quoi, clips[quoi]);
        await Promise.all([j.armer("vole", 0.7), j.armer("atterrit", ATTERRI), j.armer(quoi, quoi === "splatch" ? m.touche : quoi === "poing" ? Math.max(0, Math.min(0.2, m.touche - 0.9)) : 0), ...(pouvoir === "gnagnagna" ? [j.armer("gna", 0)] : [])]);
        if (j.fini)
            return false;
        o.message.scrollIntoView({ block: "nearest" });
        o.ecran.classList.add("pm-regarde");
        o.message.classList.add("vise");
        if (liste)
            liste.style.overflowY = "hidden";
        o.part();
        j.u = j.ou(o.image).h / (DEMI * 2);
        await soulever(j, o, m);
        bien = !j.fini;
    }
    catch (e) {
        console.warn("[super]", e instanceof Error ? e.message : String(e));
    }
    finally {
        clearTimeout(garde);
        if (liste)
            liste.style.overflowY = "";
        o.ecran.classList.remove("pm-regarde");
        o.message.classList.remove("vise", "parti");
        o.corps.style.visibility = "";
        // (les derniers éclats finissent de tomber)
        if (bien)
            await dors(250);
        j.fermer();
    }
    return bien;
}
function mesurerLePouvoir(j, quoi, adresse) {
    const { h, bas, x } = POSES[quoi];
    if (quoi === "poing")
        return j.mesurer(quoi, adresse, { touche: 1.37, x: x / 2 - h * 0.24, y: (bas - h * 0.64) / 2 }, (vu) => {
            const la = vu.filter((v) => v.x && v.t > 0.6 && v.t < 2.4);
            const loin = Math.min(...la.map((v) => v.x.x));
            const t = la.find((v) => v.x.x <= loin + h * 0.015);
            return t && x / 2 - loin > h * 0.12 ? { touche: t.t, x: loin, y: t.x.y } : null;
        });
    if (quoi === "porte")
        return j.mesurer(quoi, adresse, { touche: 1.4, x: 0, y: 0 }, (vu) => {
            const tete = (bas - h) / 2;
            const k = vu.findIndex((v, i) => v.t > 0.8 && [0, 1, 2].every((d) => (vu[i + d]?.b?.haut ?? 999) < tete - h * 0.02));
            return k < 0 ? null : { touche: borne(vu[k].t, 0.9, 2.2), x: 0, y: 0 };
        });
    // (la tomate : quand elle touche son visage ; puis, dans `x`, quand il touche le sol)
    return j.mesurer(quoi, adresse, { touche: 0.55, x: 2.05, y: 0 }, (vu) => {
        const avant = vu[0].r;
        const choc = vu.find((v) => v.t > 0.1 && v.r > avant + 0.06)?.t ?? 0.55;
        const sol = vu.find((v) => v.t > choc + 0.5 && v.b && v.b.haut > (bas - h * 0.55) / 2)?.t;
        return { touche: choc, x: sol ?? Math.max(choc + 1, 2.05), y: 0 };
    });
}

window.SUPER = { joue: jouerPouvoir, prepare: () => ["envolee", "vole", "atterrit", "porte"].forEach((n) => charger(n).catch(() => {})) };
})();
