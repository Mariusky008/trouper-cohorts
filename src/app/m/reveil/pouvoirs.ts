/**
 * 💥 LES POUVOIRS DU RÉVEIL (`docs/univers/reveil.md`) : on a appuyé sur « Encore 5 minutes », et elles sont passées. Chacun rend la main quand
 * on est vraiment réveillé. Tout est dessiné par le téléphone, sur son image à lui : ni vidéo, ni IA.
 */
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { applaudit, arreterDeSonner, bruit, chante, note, pleure, reprendre, roulement, vibrer } from "./bruits";
import { R, boutonCasse, confettis, couette, ecranCasse, fissures, tomateEcrasee } from "./dessins";

/** L'écran du matin. `lui` : son Mini-moi, pour le faire bouger ; `actions` : les boutons, en bas. */
export type Scene = {
  boite: HTMLElement;
  zone: HTMLElement;
  toile: HTMLCanvasElement;
  actions: HTMLElement;
  lui: () => HTMLElement | null;
  dire: (mots: string) => void;
  titre: (mots: string) => void;
  /** il ferme les yeux */
  dort: (oui: boolean) => void;
  prenom: string;
  calme: boolean;
  fin: AbortSignal;
};
const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const doux = (u: number) => u * u * (3 - 2 * u);

/** Joue le pouvoir de ce Mini-moi, jusqu'au bout (rejette si l'écran se ferme avant). */
export async function jouerLePouvoir(role: RoleMini, x: Scene): Promise<void> {
  const { boite, zone, toile, actions, dire, titre, fin } = x;
  const parti = () => new DOMException("fermé", "AbortError");
  const sur = <T>(f: (ok: (v: T) => void) => void) =>
    new Promise<T>((ok, non) => {
      if (fin.aborted) return non(parti());
      fin.addEventListener("abort", () => non(parti()), { once: true });
      f(ok);
    });
  const attendre = (ms: number) => sur<void>((ok) => window.setTimeout(ok, ms));
  /** (`f` rend `false` pour finir avant) */
  const film = (ms: number, f: (u: number) => void | boolean) =>
    sur<void>((ok) => {
      const t0 = performance.now();
      const pas = (t: number) => {
        if (fin.aborted) return;
        const u = borne((t - t0) / ms, 0, 1);
        if (f(u) === false || u >= 1) return ok();
        requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    });
  const pose = (c: string, ou: HTMLElement = zone, balise = "div") => {
    const e = document.createElement(balise);
    e.className = c;
    ou.append(e);
    return e;
  };
  const bouton = (mots: string, c: string, faire?: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = c;
    b.textContent = mots;
    b.dataset.reveilBouton = mots;
    if (faire) b.onclick = faire;
    return b;
  };
  const enBas = (...e: Node[]) => actions.replaceChildren(...e);
  const phrase = (mots: string) => {
    const p = document.createElement("p");
    p.textContent = mots;
    return p;
  };
  const unSeul = (mots: string, c = "rv-gros") => sur<void>((ok) => enBas(bouton(mots, c, () => ok())));
  const deux = (a: string, b: string) =>
    sur<string>((ok) => {
      const d = document.createElement("div");
      d.className = "deux";
      d.append(bouton(a, "rv-verre", () => ok(a)), bouton(b, "rv-verre", () => ok(b)));
      enBas(d);
    });
  const secoue = (f = 1) => {
    if (!x.calme) boite.animate([0, 1, 2, 3, 4, 5].map((i) => ({ transform: i === 5 ? "none" : `translate(${R(-9, 9) * f}px,${R(-7, 7) * f}px) scale(1.07)` })), { duration: 360 });
  };
  const eclat = () => void pose("rv-eclat").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, fill: "forwards" });
  const [W, H] = [boite.clientWidth, boite.clientHeight];
  const d = Math.min(2, window.devicePixelRatio || 1);
  toile.width = W * d;
  toile.height = H * d;
  const g = toile.getContext("2d")!;
  g.scale(d, d);
  /** son image, agrandie, tournée ou poussée (`MiniQuiParle` tient déjà son `transform`) */
  const bouge = (v: { scale?: string; rotate?: string; translate?: string }) => {
    const e = x.lui();
    if (e) Object.assign(e.style, v);
  };

  const POUVOIRS: Record<RoleMini, () => Promise<void>> = {
    // il se rendort avant toi
    normal: async () => {
      arreterDeSonner();
      titre("Il a fait comme toi");
      dire("Zzz…");
      x.dort(true);
      let n = 0;
      await sur<void>((ok) => {
        const touche = () => {
          n++;
          bruit(0.12, 500, 180, 0.5);
          bouge({ rotate: `${n % 2 ? 5 : -5}deg` });
          window.setTimeout(() => bouge({ rotate: "0deg" }), 140);
          dire(["Mmh.", "Encore un peu…", "C’est toi, le réveil ?", "D’accord, d’accord."][Math.min(3, n - 1)]);
          if (n >= 4) ok();
        };
        enBas(phrase("Secoue-le, il s’est rendormi."), bouton("Debout !", "rv-gros", touche));
      });
      x.dort(false);
      titre("Tu l’as réveillé");
      await unSeul("Je suis debout");
    },
    // le jour se lève dans la chambre
    ange: async () => {
      arreterDeSonner();
      titre("Cinq minutes. Pas six.");
      enBas();
      const n = pose("rv-plein");
      [261, 329, 392, 523, 659, 784].forEach((f, i) => note(f, i * 0.75, 2.4, 0.25));
      dire("D’accord. Je rallume doucement.");
      await film(4700, (u) => {
        n.style.background = `radial-gradient(circle at 50% ${115 - 75 * u}%,rgba(255,244,205,${u * 0.95}),rgba(255,176,92,${0.75 * u * (1.25 - u)}) ${20 + 50 * u}%,rgba(6,8,26,${0.94 * (1 - u)}) ${55 + 60 * u}%)`;
      });
      dire("Voilà. Il fait jour.");
      n.animate([{ opacity: 1 }, { opacity: 0.35 }], { duration: 900, fill: "forwards" });
      await unSeul("Je suis debout");
    },
    // une tomate sur la vitre : elle s'essuie du doigt
    demon: async () => {
      arreterDeSonner();
      titre("Tu l’as voulu.");
      dire("Ouvre la bouche.");
      enBas();
      const im = new Image();
      im.src = "/mini/super/tomate.webp";
      await Promise.all([attendre(1100), im.decode().catch(() => undefined)]);
      dire("");
      const [cx, cy] = [W / 2, H * 0.44];
      bruit(0.5, 600, 2600, 0.5);
      await film(430, (u) => {
        g.clearRect(0, 0, W, H);
        const r = 18 + Math.min(W * 0.3, 190) * u * u;
        g.save();
        g.translate(W * 0.72 + (cx - W * 0.72) * u, H * 0.55 + (cy - H * 0.55) * u - 220 * u * (1 - u));
        g.rotate(u * 7);
        if (im.naturalWidth) g.drawImage(im, -r, -r, r * 2, r * 2);
        g.restore();
      });
      g.clearRect(0, 0, W, H);
      tomateEcrasee(g, W, H, cx, cy);
      bruit(0.5, 2400, 120, 1.2);
      secoue(1.6);
      vibrer(200);
      titre("");
      enBas(phrase("Essuie ton écran pour trouver le bouton."));
      toile.classList.add("la");
      await sur<void>((ok) => {
        let avant: [number, number] | null = null;
        const vus = new Set<string>();
        const tous = Math.round(W / 46) * Math.round(H / 46);
        g.lineCap = g.lineJoin = "round";
        g.lineWidth = Math.max(84, W / 6);
        const fini = () => {
          toile.onpointerdown = toile.onpointermove = toile.onpointerup = null;
          toile.classList.remove("la");
          ok();
        };
        const passe = (e: PointerEvent) => {
          if (!avant) return;
          const r = toile.getBoundingClientRect();
          const [a, b] = [e.clientX - r.left, e.clientY - r.top];
          g.globalCompositeOperation = "destination-out";
          g.beginPath();
          g.moveTo(...avant);
          g.lineTo(a + 0.1, b);
          g.stroke();
          g.globalCompositeOperation = "source-over";
          const l = Math.hypot(a - avant[0], b - avant[1]);
          const k = g.lineWidth * 0.36;
          for (let i = 0; i <= l; i += 20) {
            const u = l ? i / l : 0;
            const [X, Y] = [avant[0] + (a - avant[0]) * u, avant[1] + (b - avant[1]) * u];
            for (const [p, q] of [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]]) vus.add(`${Math.floor((X + p) / 46)},${Math.floor((Y + q) / 46)}`);
          }
          avant = [a, b];
          if (vus.size > tous * 0.42) fini();
        };
        toile.onpointerdown = (e) => {
          toile.setPointerCapture(e.pointerId);
          const r = toile.getBoundingClientRect();
          avant = [e.clientX - r.left, e.clientY - r.top];
          passe(e);
          bruit(0.12, 2600, 1400, 0.2);
        };
        toile.onpointermove = passe;
        toile.onpointerup = () => (avant = null);
        // (personne ne reste coincé derrière une tomate)
        window.setTimeout(() => toile.onpointerdown && !fin.aborted && actions.append(bouton("Essuyer d’un coup", "rv-petit", fini)), 9000);
      });
      await toile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 }).finished;
      g.clearRect(0, 0, W, H);
      dire("Il t’en reste dans les cheveux.");
      await unSeul("Je suis debout");
    },
    // la couette, puis plus de couette
    heros: async () => {
      arreterDeSonner();
      titre("Sous la couette…");
      dire("");
      enBas(phrase("Accroche-toi."));
      const q = couette(W, H);
      const tendue = (y: number, o: number, l: number) => {
        g.clearRect(0, 0, W, H);
        for (let i = 0; i < 48; i++) g.drawImage(q, (i * q.width) / 48, 0, q.width / 48, q.height, (i * W) / 48, y + o * Math.sin(i * 0.33 + l) * (0.4 + 0.6 * Math.sin((i / 48) * 3.14)) - 60, W / 48 + 0.8, H + 150);
      };
      await film(500, (u) => tendue(-H * (1 - u) * (1 - u), 16, 0));
      await film(900, (u) => tendue(Math.sin(u * 9) * 3, 7, u * 4));
      bruit(0.3, 300, 120, 0.7);
      for (const f of [1, 1.5]) {
        await film(360, (u) => tendue(Math.sin(u * 3.14) * 34 * f, 18 * f, u * 6));
        bruit(0.2, 500, 200, 0.7);
        secoue(0.4);
      }
      enBas();
      bruit(0.7, 400, 3800, 1);
      await film(520, (u) => tendue(H * 1.25 * u * u * u + 40 * u, 46 * u, u * 5));
      g.clearRect(0, 0, W, H);
      eclat();
      secoue();
      titre("Plus de couette");
      dire("De rien.");
      await attendre(900);
      await unSeul("J’ai froid, je me lève");
    },
    detective: async () => {
      arreterDeSonner();
      titre("L’interrogatoire");
      pose("rv-lampe");
      note(110, 0, 1.4, 0.3, "triangle");
      dire("Où étais-tu, à l’instant ?");
      dire((await deux("Debout", "Au lit")) === "Debout" ? "Faux. Ton oreiller a tout dit." : "Au moins, tu avoues.");
      enBas();
      await attendre(2300);
      dire("Et en ce moment ?");
      const assis = (await deux("En position assise", "Sous la couette")) === "En position assise";
      dire(assis ? "Prouve-le." : "Flagrant délit.");
      enBas();
      await attendre(900);
      await unSeul(assis ? "Je suis debout" : "J’avoue, je me lève");
    },
    showman: async () => {
      arreterDeSonner();
      titre("La salle t’attend");
      pose("rv-projos").innerHTML = "<i></i><i></i>";
      enBas();
      dire("Dans cinq secondes…");
      roulement(4);
      const c = pose("rv-compte");
      for (let i = 5; i; i--) {
        c.textContent = String(i);
        c.animate([{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.3 }, { transform: "scale(1.15)", opacity: 0 }], { duration: 950 });
        note(220, 0, 0.3, 0.4, "triangle");
        await attendre(820);
      }
      dire("");
      c.className = "rv-compte nom";
      c.textContent = `${x.prenom}\u00a0!`;
      c.style.fontSize = `${borne((W * 1.7) / (x.prenom.length + 2), 44, 110)}px`;
      c.animate([{ transform: "scale(.2) rotate(-8deg)" }, { transform: "scale(1) rotate(-4deg)" }], { duration: 450, easing: "cubic-bezier(.3,1.6,.5,1)", fill: "forwards" });
      applaudit();
      void confettis(film, g, W, H, 3200).catch(() => undefined);
      await attendre(1100);
      await unSeul("J’entre en scène");
    },
    // il pleure tant qu'on ne le berce pas
    bebe: async () => {
      titre("Tu l’as réveillé aussi");
      dire("OUIIIN !");
      let j = 0;
      let vise = 0;
      let sens = 1;
      reprendre(() => pleure(1 - j * 0.7), 1500);
      const jauge = document.createElement("div");
      jauge.className = "rv-jauge";
      const plein = pose("", jauge, "i");
      enBas(
        phrase("Berce-le, de gauche à droite."),
        jauge,
        bouton("Bercer", "rv-gros", () => {
          j += 0.2;
          sens = -sens;
          vise = sens * 9;
        }),
      );
      let x0: number | null = null;
      const prend = (e: PointerEvent) => (x0 = e.clientX);
      const berce = (e: PointerEvent) => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        j += Math.abs(dx) / 1100;
        vise = borne(vise + dx * 0.12, -13, 13);
        x0 = e.clientX;
      };
      const lache = () => (x0 = null);
      boite.addEventListener("pointerdown", prend);
      boite.addEventListener("pointermove", berce);
      boite.addEventListener("pointerup", lache);
      let avant = performance.now();
      let k = 0;
      await film(Infinity, () => {
        const t = performance.now();
        const dt = Math.min(0.05, (t - avant) / 1000);
        avant = t;
        j = Math.max(0, j - dt * 0.03);
        vise *= 1 - dt * 1.6;
        k += (vise - k) * 0.15;
        bouge({ rotate: `${k}deg` });
        plein.style.width = `${Math.min(1, j) * 100}%`;
        return j < 1;
      });
      boite.removeEventListener("pointerdown", prend);
      boite.removeEventListener("pointermove", berce);
      boite.removeEventListener("pointerup", lache);
      arreterDeSonner();
      bouge({ rotate: "0deg" });
      x.dort(true);
      dire("");
      titre("Il s’est rendormi. Pas toi.");
      await unSeul("Je sors sans bruit");
    },
    vieux: async () => {
      arreterDeSonner();
      titre("Il n’a pas entendu");
      dire("Tu as dit quoi ?");
      for (const [mots, c, r] of [["Je suis debout", "rv-gros", "Tu vends des choux ?"], ["Je suis DEBOUT", "rv-gros plus", "PARLE PLUS FORT !"], ["JE SUIS DEBOUT !!!", "rv-gros enorme", "Pas la peine de crier."]]) {
        await unSeul(mots, c);
        secoue(c.endsWith("enorme") ? 1.6 : 0.3);
        bruit(0.25, 500, 200, 0.7);
        dire(r);
        enBas();
        await attendre(1500);
      }
      await unSeul("Pardon, pardon");
    },
    // il avance tout seul ; chaque toucher le fait reculer
    zombie: async () => {
      arreterDeSonner();
      titre("Il s’approche…");
      const brume = pose("rv-brume");
      dire("Cerveaux… euh, café.");
      let [z, s, n, pas] = [1, 1, 0, 0];
      let avant = performance.now();
      const recule = () => {
        n++;
        z = Math.max(0.9, z - 0.34);
        bruit(0.15, 400, 120, 1);
        secoue(0.5);
        dire(["Aïe.", "Grrr…", "Hé !", "Doucement…", "Bon. D’accord."][Math.min(4, n - 1)]);
      };
      enBas(phrase("Repousse-le, vite !"), bouton("Recule !", "rv-gros", recule));
      await film(Infinity, () => {
        const t = performance.now();
        const dt = Math.min(0.05, (t - avant) / 1000);
        avant = t;
        z = Math.min(1.75, z + dt * 0.3);
        if (t - pas > 900) {
          pas = t;
          note(62, 0, 0.35, 0.6);
          secoue(0.15 * z);
        }
        s += (z - s) * 0.14;
        bouge({ scale: String(s) });
        brume.style.opacity = String(borne((s - 0.9) / 0.85, 0, 1));
        return n < 5;
      });
      enBas();
      brume.remove();
      await film(500, (u) => bouge({ scale: String(s + (1 - s) * doux(u)) }));
      titre("Il va se faire un café");
      await unSeul("Moi aussi");
    },
    diva: async () => {
      arreterDeSonner();
      titre("Elle prend sa respiration");
      dire("");
      enBas();
      await attendre(900);
      for (const [k, [f, a, b, mots]] of ([[660, 0.28, 0.3, "La…"], [880, 0.74, 0.56, "Laaaa…"], [1320, 0.5, 0.42, "LAAAAAAA !"]] as const).entries()) {
        chante(f, 1.15);
        dire(mots);
        await attendre(620);
        fissures(g, a * W, b * H, k);
        bruit(0.25, 6000, 2500, 0.9);
        secoue(0.5 + k * 0.35);
        await attendre(620);
      }
      dire("");
      bruit(1.1, 7000, 900, 1.2);
      secoue(1.8);
      vibrer(200);
      await ecranCasse(film, g, W, H);
      eclat();
      titre("Ne la fais plus attendre");
      await attendre(400);
      await unSeul("Bravo. Je me lève");
    },
    // il vise le bouton, et il n'y a plus de bouton
    super: async () => {
      arreterDeSonner();
      titre("Il n’aime pas ce bouton");
      dire("");
      const cible = bouton("Encore 5 minutes", "rv-verre");
      cible.disabled = true;
      enBas(cible);
      await attendre(700);
      bruit(0.5, 120, 900, 0.6);
      await film(520, (u) => bouge({ translate: `0 ${-H * 0.07 * doux(u)}px`, scale: String(1 - 0.05 * doux(u)) }));
      await film(150, (u) => bouge({ translate: `0 ${-H * 0.07 + H * 0.19 * u * u}px`, scale: String(0.95 + 0.25 * u * u) }));
      const [r, b] = [cible.getBoundingClientRect(), boite.getBoundingClientRect()];
      enBas();
      bruit(0.9, 5200, 260, 1.2);
      secoue(1.8);
      vibrer(200);
      const tombe = boutonCasse(film, g, W, H, { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height });
      await film(420, (u) => bouge({ translate: `0 ${H * 0.12 * (1 - doux(u))}px`, scale: String(1.2 - 0.2 * doux(u)) }));
      dire("De rien.");
      titre("Plus de bouton");
      await tombe;
      await unSeul("Bon. Je suis debout");
    },
  };
  try {
    await POUVOIRS[role]();
  } finally {
    arreterDeSonner();
    zone.replaceChildren();
    actions.replaceChildren();
    bouge({ scale: "", rotate: "", translate: "" });
    g.clearRect(0, 0, W, H);
  }
}
