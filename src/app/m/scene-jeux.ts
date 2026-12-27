/**
 * 🎬 CE QUI SE JOUE POUR CHAQUE MESSAGE (`docs/univers/album.md` § 35). Quand le geste est filmé, c'est sa vidéo ; sinon son image saute,
 * tremble ou se penche tout entière : jamais un faux geste dessiné dessus. Rien ne s'écrit et rien ne part à la place de personne.
 */
import type { ClipsDuMot, Rush } from "@/lib/direct/mini-gestes";
import { RUSH_DU_SUJET } from "@/lib/direct/mini-gestes";
import { sansAccents, type Sujet } from "@/lib/direct/mini-mots";
import { FONDS, type CleFond } from "@/lib/direct/mini-monde";
import { LIEUX_DU_VOYAGE, type EtatCiel } from "@/lib/direct/mini-scene-vivante";
import type { Effets } from "./scene-effets";

/** 0 : son Mini-moi, à gauche ; 1 : celui de l'autre. */
export type Place = 0 | 1;
export type Jeu = { id: string; quoi: Sujet | "libre" | "touche" | "boule" | "revanche"; qui: Place; texte: string; /** les gestes déjà filmés de chacun */ clips: Record<Place, ClipsDuMot>; /** ❄️ d'où elle part, et comment (en pixels de l'écran) */ boule?: { x: number; y: number; vx: number; vy: number } };
export type Ou = { x: number; haut: number; tete: number; sol: number };
/** Ce que la scène sait faire (`scene-vivante.tsx`). Tout s'arrête si la conversation se ferme. */
export type Plateau = {
  fx: Effets;
  /** l'autre est là, pour de vrai */
  deux: boolean;
  calme: boolean;
  /** dans un vrai lieu, sinon sur leur nuage */
  lieu: boolean;
  ciel: () => EtatCiel | null;
  versCiel: (c: EtatCiel | null) => void;
  versLieu: (l: CleFond) => void;
  disco: (oui: boolean) => void;
  eclair: (f: number) => void;
  ou: (k: Place) => Ou;
  /** d'un point de l'écran à la scène */
  dela: (x: number, y: number) => readonly [number, number];
  attends: (ms: number) => Promise<void>;
  cadre: (k: Place | null, z?: number) => void;
  secoue: (f?: number) => void;
  bouge: (k: Place, images: Keyframe[], ms: number, o?: { reste?: boolean; facile?: string }) => Promise<void>;
  /** il revient à sa place, visible */
  remets: (k: Place) => void;
  /** sa vidéo, jusqu'au bout ; `false` : pas filmée. `tient` : la dernière image reste */
  filme: (k: Place, r: Rush, tient?: number) => Promise<boolean>;
  /** la vidéo de `k` en est à cette seconde */
  instant: (k: Place, seconde: number) => Promise<void>;
  boum: (mot: string, x: number, y: number) => void;
  zzz: (k: Place) => void;
  /** 🙈 le temps qu'elle arrive, il peut se cacher ; `true` : il l'a fait */
  gare: (vol: Promise<void>) => Promise<boolean>;
};

const saute = (p: Plateau, k: Place, h = 9, ms = 380) => p.bouge(k, [{ translate: "0 0", scale: "1 1" }, { translate: "0 2px", scale: "1.04 .95", offset: 0.18 }, { translate: `0 ${-h}px`, scale: "1 1", offset: 0.55 }, { translate: "0 0", scale: "1.03 .97", offset: 0.88 }, { translate: "0 0", scale: "1 1" }], ms, { facile: "ease-in-out" });
const tremble = (p: Plateau, k: Place, ms = 900) => p.bouge(k, Array.from({ length: 15 }, (_, i) => ({ translate: `${i % 2 ? 1.6 : -1.6}px 0`, rotate: `${i % 2 ? 0.7 : -0.7}deg` })).concat({ translate: "0px 0", rotate: "0deg" }), ms);
const rit = (p: Plateau, k: Place) => p.bouge(k, Array.from({ length: 11 }, (_, i) => ({ translate: `0 ${i % 2 ? -4 : 0}px`, rotate: `${[0, -2.5, 0, 2.5][i % 4]}deg` })), 1100, { facile: "ease-in-out" });
const penche = (p: Plateau, k: Place, deg: number, ms: number) => p.bouge(k, [{ rotate: "0deg" }, { rotate: `${deg}deg`, offset: 0.3 }, { rotate: `${deg}deg`, offset: 0.75 }, { rotate: "0deg" }], ms, { facile: "ease-in-out" });
/** Vers l'autre : à droite pour lui (0), à gauche pour l'ami (1). */
const sens = (k: Place) => (k ? -1 : 1);
const autre = (k: Place): Place => (k ? 0 : 1);
const tombeDuCiel = async (p: Plateau, k: Place) => {
  p.remets(k);
  await p.bouge(k, [{ translate: "0 -340px" }, { translate: "0 0" }], 520, { facile: "cubic-bezier(.5,0,.9,.6)" });
  const o = p.ou(k);
  p.fx.atterrit(o.x, o.sol);
  p.secoue(0.7);
  await p.bouge(k, [{ scale: "1.12 .86" }, { scale: ".96 1.05" }, { scale: "1 1" }], 380, { facile: "ease-out" });
};
/** Elle lui arrive dessus. */
async function touche(p: Plateau, k: Place, de: number) {
  const o = p.ou(k);
  p.fx.eclate(o.x - de * 14, o.tete, de * 60);
  p.secoue(1.1);
  p.boum("PAF !", o.x, o.haut - 8);
  await p.bouge(k, [{ rotate: "0deg", translate: "0 0" }, { rotate: `${de * 13}deg`, translate: `${de * 12}px 0`, offset: 0.22 }, { rotate: `${de * -4}deg`, translate: "0 0", offset: 0.6 }, { rotate: "0deg", translate: "0 0" }], 620, { facile: "ease-out" });
}
/** ❄️ De l'un à l'autre : filmée des deux côtés, d'un seul, ou pas encore. */
async function lance(p: Plateau, k: Place) {
  const a = autre(k);
  const but = p.ou(a);
  const vole = async () => {
    const o = p.ou(k);
    await p.fx.lance([o.x + sens(k) * 26, o.tete + 8], [but.x - sens(k) * 14, but.tete], 0.45, 26);
  };
  p.cadre(k, 1.14);
  const jet = p.filme(k, "lance");
  const parti = Promise.race([p.instant(k, 1.5).then(() => true), jet.then(() => false)]);
  if (await parti) {
    p.cadre(a, 1.16);
    // (sa vidéo à lui commence juste avant que la boule entre dans l'image)
    const pris = p.filme(a, "paf");
    if (await Promise.race([p.instant(a, 0.55).then(() => true), pris.then(() => false)])) {
      p.secoue(1.1);
      p.boum("PAF !", but.x, but.haut - 8);
    } else await vole().then(() => touche(p, a, sens(k)));
    await Promise.all([jet, pris]);
    return;
  }
  await p.bouge(k, [{ rotate: "0deg" }, { rotate: `${sens(k) * -9}deg`, offset: 0.55 }, { rotate: `${sens(k) * 7}deg`, offset: 0.8 }, { rotate: "0deg" }], 620, { facile: "ease-in-out" });
  p.cadre(a, 1.12);
  await vole();
  await touche(p, a, sens(k));
}
/** ☁️ Il s'en va par le haut. */
async function decolle(p: Plateau, k: Place) {
  const o = p.ou(k);
  const file = async () => {
    p.fx.bouffee(o.x, o.sol, 0.9);
    p.secoue(0.6);
    await p.bouge(k, [{ translate: "0 0" }, { translate: "0 -420px" }], 620, { reste: true, facile: "cubic-bezier(.6,0,.9,.4)" });
  };
  p.cadre(k, 1.08);
  const vole = p.filme(k, "decolle");
  if (await Promise.race([p.instant(k, 0.85).then(() => true), vole.then(() => false)])) {
    await file();
    await vole;
  } else {
    await p.bouge(k, [{ scale: "1 1" }, { scale: "1.1 .84" }], 320, { reste: true, facile: "ease-out" });
    await file();
  }
  p.cadre(null);
}
/** Le temps d'une scène, un autre ciel ; puis celui d'avant revient. */
async function sous(p: Plateau, c: EtatCiel, f: () => Promise<void>, apres = 1200) {
  const avant = p.ciel();
  p.versCiel(c);
  await f();
  await p.attends(apres);
  p.versCiel(avant);
}
const lever = async (p: Plateau) => {
  p.cadre(null);
  p.versCiel("aube");
  await p.attends(2900);
  p.versCiel(p.lieu ? null : "jour");
};

export const JEUX: Record<Exclude<Jeu["quoi"], "boule" | "revanche">, (p: Plateau, k: Place, j: Jeu) => Promise<void>> = {
  libre: async (p, k, j) => {
    p.cadre(k, 1.07);
    if (/!/.test(j.texte)) {
      p.secoue(0.3);
      await saute(p, k, 11);
    } else await p.bouge(k, [{ rotate: "0deg" }, { rotate: `${sens(k) * 2.2}deg` }, { rotate: "0deg" }, { rotate: `${sens(k) * 1.4}deg` }, { rotate: "0deg" }], 1100, { facile: "ease-in-out" });
    await p.attends(900);
  },
  touche: async (p, k) => {
    p.cadre(k, 1.12);
    if (await p.filme(k, "rire")) return;
    await rit(p, k);
  },
  rire: async (p, k) => {
    p.cadre(k, 1.16);
    if (!(await p.filme(k, "rire"))) await rit(p, k);
    if (p.deux) await saute(p, autre(k), 6);
  },
  fatigue: async (p, k) => {
    p.cadre(k, 1.14);
    await sous(p, "aube", () => endort(p, k), 600);
  },
  malade: async (p, k) => {
    const o = p.ou(k);
    const atchoum = () => {
      p.secoue(1.5);
      p.boum("ATCHOUM !", o.x + sens(k) * 20, o.haut - 8);
      p.fx.postillonne(o.x + sens(k) * 18, o.tete + 8, sens(k));
      if (p.deux) void p.bouge(autre(k), [{ rotate: "0deg" }, { rotate: `${sens(k) * 14}deg`, offset: 0.25 }, { rotate: "0deg" }], 800, { facile: "ease-out" });
    };
    p.cadre(k, 1.14);
    const film = p.filme(k, "eternue");
    if (await Promise.race([p.instant(k, 1.6).then(() => true), film.then(() => false)])) {
      atchoum();
      await film;
      return;
    }
    await tremble(p, k, 700);
    await p.bouge(k, [{ rotate: "0deg" }, { rotate: `${sens(k) * -10}deg` }], 620, { reste: true, facile: "ease-out" });
    atchoum();
    await p.bouge(k, [{ rotate: `${sens(k) * -10}deg` }, { rotate: `${sens(k) * 13}deg`, offset: 0.2 }, { rotate: "0deg" }], 800, { facile: "ease-out" });
    p.remets(k);
    await p.attends(500);
  },
  retard: async (p, k) => {
    p.cadre(k, 1.15);
    if (!(await p.filme(k, "panique"))) await tremble(p, k, 1000);
    await decolle(p, k);
    await p.attends(1600);
    await tombeDuCiel(p, k);
  },
  arrive: async (p, k) => {
    const o = p.ou(k);
    p.fx.bouffee(o.x, o.tete + 30);
    await p.bouge(k, [{ opacity: 1 }, { opacity: 0 }], 120, { reste: true });
    await p.attends(700);
    await tombeDuCiel(p, k);
    if (p.deux) await saute(p, autre(k), 8);
  },
  pars: async (p, k) => {
    await decolle(p, k);
    await p.attends(4200);
    await tombeDuCiel(p, k);
  },
  faim: async (p, k) => {
    p.cadre(k, 1.15);
    if (await p.filme(k, "faim")) return;
    await tremble(p, k, 420);
    await saute(p, k, 10);
    await saute(p, k, 7);
  },
  danse: async (p, k) => {
    const danse = async (qui: Place, n: number) => {
      for (let i = 0; i < n; i++) await p.bouge(qui, [{ rotate: "0deg", translate: "0 0" }, { rotate: `${i % 2 ? 5 : -5}deg`, translate: `${i % 2 ? 4 : -4}px -7px` }, { rotate: "0deg", translate: "0 0" }], 430, { facile: "ease-in-out" });
    };
    await sous(p, "nuit", async () => {
      p.disco(true);
      p.cadre(k, 1.1);
      const lui = p.filme(k, "danse").then((oui) => (oui ? undefined : danse(k, 8)));
      await Promise.all([lui, p.deux ? danse(autre(k), 7) : undefined]);
      p.disco(false);
    });
  },
  colere: async (p, k) => {
    await sous(p, "rouge", async () => {
      p.cadre(k, 1.16);
      p.secoue(0.7);
      if (!(await p.filme(k, "boude"))) {
        await tremble(p, k, 900);
        await penche(p, k, sens(k) * -7, 1500);
      }
    });
  },
  peur: async (p, k) => {
    await sous(p, "orage", async () => {
      p.cadre(k, 1.14);
      if (!(await p.filme(k, "panique"))) await tremble(p, k, 1600);
    });
  },
  ennui: async (p, k) => {
    p.cadre(k, 1.1);
    await endort(p, k, 1);
    // (l'autre a de quoi le réveiller)
    if (!p.deux) return;
    const [o, a] = [p.ou(k), p.ou(autre(k))];
    p.cadre(null);
    await p.fx.lance([a.x, a.tete], [o.x, o.tete], 0.6, 50);
    await touche(p, k, -sens(k));
  },
  fete: async (p, k) => {
    await sous(p, "nuit", async () => {
      p.fx.feux(8);
      p.cadre(null);
      const lui = p.filme(k, "danse").then(async (oui) => {
        for (let i = 0; !oui && i < 5; i++) await saute(p, k, 13, 420);
      });
      if (p.deux) for (let i = 0; i < 4; i++) await saute(p, autre(k), 10, 460);
      await lui;
    }, 1800);
  },
  bravo: async (p, k) => {
    const a = p.deux ? autre(k) : k;
    await sous(p, "nuit", async () => {
      p.fx.feux(6);
      p.cadre(a, 1.12);
      if (!(await p.filme(a, "adore"))) for (let i = 0; i < 4; i++) await saute(p, a, 10, 460);
    }, 1800);
  },
  bisou: async (p, k) => {
    const coeurs = () => {
      const [o, a] = [p.ou(k), p.deux ? p.ou(autre(k)) : null];
      for (let i = 0; i < 9; i++) p.fx.coeur([o.x + sens(k) * 18, o.tete], a ? [a.x + (i % 3) * 8 - 8, a.tete - (i % 4) * 9] : [o.x + 60 + i * 12, o.haut - 60], i * 0.11);
    };
    p.cadre(k, 1.12);
    const film = p.filme(k, "bisou");
    if (await Promise.race([p.instant(k, 1.3).then(() => true), film.then(() => false)])) coeurs();
    else {
      await penche(p, k, sens(k) * 7, 700);
      coeurs();
    }
    await film;
    p.cadre(null);
    await p.attends(700);
    if (p.deux) await saute(p, autre(k), 8);
    await p.attends(500);
  },
  ou: async (p, k) => {
    p.cadre(p.deux ? autre(k) : k, 1.14);
    if (!(await p.filme(k, "loupe"))) await penche(p, k, sens(k) * 8, 1500);
  },
  pousse: async (p, k) => {
    p.cadre(null);
    const va = p.bouge(k, [{ translate: "0 0", rotate: "0deg" }, { translate: `${sens(k) * -8}px 0`, rotate: `${sens(k) * -5}deg`, offset: 0.4 }, { translate: `${sens(k) * 22}px 0`, rotate: `${sens(k) * 9}deg`, offset: 0.6 }, { translate: "0 0", rotate: "0deg" }], 900, { facile: "ease-in-out" });
    await p.attends(520);
    if (p.deux) {
      p.secoue(1);
      await p.bouge(autre(k), [{ translate: "0 0", rotate: "0deg" }, { translate: `${sens(k) * 34}px -6px`, rotate: `${sens(k) * 22}deg`, offset: 0.35 }, { translate: `${sens(k) * 20}px 0`, rotate: `${sens(k) * -5}deg`, offset: 0.7 }, { translate: "0 0", rotate: "0deg" }], 1100, { facile: "ease-out" });
    }
    await va;
  },
  tomate: async (p, k) => {
    if (p.deux) await lance(p, k);
    else await tremble(p, k, 700);
  },
  honte: async (p, k) => {
    p.cadre(k, 1.16);
    if (!(await p.filme(k, "honte"))) await p.bouge(k, [{ scale: "1 1", rotate: "0deg" }, { scale: ".97 .88", rotate: `${sens(k) * -4}deg`, offset: 0.25 }, { scale: ".97 .88", rotate: `${sens(k) * -4}deg`, offset: 0.8 }, { scale: "1 1", rotate: "0deg" }], 1700, { facile: "ease-in-out" });
  },
  secret: async (p, k) => {
    p.cadre(k, 1.18);
    await Promise.all([penche(p, k, sens(k) * 9, 1900), p.deux ? p.attends(300).then(() => penche(p, autre(k), sens(k) * -7, 1600)) : undefined]);
  },
  quoi: async (p, k) => {
    p.cadre(k, 1.18);
    p.secoue(0.7);
    if (!(await p.filme(k, "quoi"))) {
      await saute(p, k, 16, 420);
      await p.attends(500);
    }
  },
  nuit: async (p, k) => {
    p.cadre(null);
    if (p.ciel() !== "nuit") {
      if (!p.lieu) {
        p.versCiel("aube");
        await p.attends(1300);
      }
      p.versCiel("nuit");
      await p.attends(2400);
    }
    p.fx.filante();
    await p.attends(500);
    p.cadre(k, 1.12);
    await endort(p, k);
  },
  matin: async (p, k) => {
    await lever(p);
    await saute(p, k, 9);
    if (p.deux) await saute(p, autre(k), 9);
  },
  soir: async (p) => {
    p.cadre(null);
    p.versCiel("aube");
    await p.attends(2600);
  },
  pluie: async (p, k) => {
    p.cadre(null);
    p.versCiel("pluie");
    await p.attends(1500);
    await tremble(p, k, 700);
  },
  orage: async (p, k) => {
    p.cadre(null);
    p.versCiel("orage");
    await p.attends(1300);
    p.fx.foudre();
    p.secoue(1.2);
    await Promise.all([saute(p, k, 16), p.deux ? saute(p, autre(k), 14) : undefined]);
  },
  arc: async (p) => {
    p.cadre(null);
    p.versCiel("arc");
    await p.attends(2600);
  },
  froid: async (p, k) => {
    p.cadre(null);
    p.versCiel("neige");
    await p.attends(1100);
    if (p.deux) await lance(p, k);
    else if (!(await p.filme(k, "lance"))) await tremble(p, k, 900);
  },
  chaud: async (p, k) => {
    p.cadre(null);
    p.versCiel("chaud");
    await p.attends(1300);
    await p.bouge(k, [{ scale: "1 1" }, { scale: "1.06 .9", offset: 0.4 }, { scale: "1.06 .9", offset: 0.8 }, { scale: "1 1" }], 1900, { facile: "ease-in-out" });
  },
  voyage: async (p, k, j) => {
    const mot = sansAccents(j.texte);
    const la = LIEUX_DU_VOYAGE.find(([r]) => r.test(mot))![1];
    p.cadre(null);
    const lieu = new Image();
    const f = FONDS.find((x) => x.cle === la);
    if (f && "image" in f) {
      lieu.src = f.image;
      if ("muret" in f) new Image().src = f.muret;
    }
    const qui: Place[] = p.deux ? [k, autre(k)] : [k];
    await Promise.all(qui.map(async (x, i) => {
      await p.attends(i * 160);
      const o = p.ou(x);
      p.fx.bouffee(o.x, o.sol, 1.1);
      await p.bouge(x, [{ translate: "0 0", scale: "1 1" }, { translate: "0 4px", scale: "1.08 .88", offset: 0.25 }, { translate: "0 -420px", scale: "1 1" }], 900, { reste: true, facile: "ease-in" });
    }));
    // (le lieu est là avant qu'on sorte du nuage)
    await Promise.race([lieu.decode().catch(() => undefined), p.attends(2500)]);
    await p.fx.traverse();
    p.versCiel(null);
    p.versLieu(la);
    await p.attends(40);
    qui.forEach((x) => void p.bouge(x, [{ translate: "0 -420px" }, { translate: "0 -420px" }], 10, { reste: true }).catch(() => undefined));
    await p.attends(800);
    await Promise.all(qui.map((x, i) => p.attends(i * 220).then(() => tombeDuCiel(p, x))));
  },
  photo: async (p, k) => {
    p.cadre(null);
    await p.attends(500);
    p.eclair(2.2);
    await Promise.all([saute(p, k, 6), p.deux ? saute(p, autre(k), 6) : undefined]);
  },
};
async function endort(p: Plateau, k: Place, n = 3) {
  const ronfle = async () => {
    for (let i = 0; i < n; i++) {
      p.zzz(k);
      await p.attends(700);
    }
  };
  const film = p.filme(k, "dort", n * 800);
  if (await Promise.race([p.instant(k, 2.3).then(() => true), film.then(() => false)])) {
    await ronfle();
    await film;
    return;
  }
  await Promise.all([p.bouge(k, [{ rotate: "0deg", scale: "1 1" }, { rotate: `${sens(k) * -7}deg`, scale: "1 .97", offset: 0.3 }, { rotate: `${sens(k) * -7}deg`, scale: "1 .985", offset: 0.55 }, { rotate: `${sens(k) * -7}deg`, scale: "1 .97", offset: 0.8 }, { rotate: "0deg", scale: "1 1" }], 1200 + n * 800, { facile: "ease-in-out" }), p.attends(700).then(ronfle)]);
}

/** ❄️ La boule qu'on lance soi-même ; l'autre riposte, et l'on peut se cacher. Trop fort vers soi : on se la prend. */
export async function jouerLaBoule(p: Plateau, j: Jeu) {
  const { x, y, vx, vy } = j.boule!;
  const depart = p.dela(x, y);
  const [moi, lui] = [p.ou(0), p.ou(1)];
  if (vx < -250 && -vx > Math.abs(vy) * 0.8) {
    await p.fx.lance(depart, [moi.x, moi.tete], 0.35, 10);
    return touche(p, 0, -1);
  }
  if (vy < -900 && Math.abs(vx) < -vy * 0.22) {
    // (tout droit en l'air : elle finit par retomber)
    await p.fx.lance(depart, [depart[0], -60], 0.35, 0);
    await p.attends(1100);
    await p.fx.lance([moi.x, -60], [moi.x, moi.haut + 14], 0.4, 0);
    return touche(p, 0, 1);
  }
  const pris = p.filme(1, "paf");
  if (await Promise.race([p.instant(1, 0.22).then(() => true), pris.then(() => false)])) {
    await p.fx.lance(depart, [lui.x - 46, lui.tete], 0.32, 26);
    p.secoue(1.1);
    p.boum("PAF !", lui.x, lui.haut - 8);
    await pris;
  } else {
    await p.fx.lance(depart, [lui.x - 14, lui.tete], 0.4, 34);
    p.cadre(1, 1.12);
    await touche(p, 1, 1);
  }
  await revanche(p);
}
export async function revanche(p: Plateau) {
  p.cadre(null);
  await p.attends(350);
  const [moi, lui] = [p.ou(0), p.ou(1)];
  await p.bouge(1, [{ rotate: "0deg" }, { rotate: "9deg", offset: 0.55 }, { rotate: "-7deg", offset: 0.8 }, { rotate: "0deg" }], 620, { facile: "ease-in-out" });
  const cache = await p.gare(p.fx.lance([lui.x - 20, lui.tete], [moi.x, moi.tete], 1.35, 60));
  if (cache) {
    p.fx.eclate(moi.x - 22, moi.haut + 6, -40);
    p.boum("RATÉ !", moi.x, moi.haut - 8);
    await p.attends(600);
    p.remets(0);
    await saute(p, 0, 8);
  } else {
    p.cadre(0, 1.12);
    await touche(p, 0, -1);
    if (!(await p.filme(1, "rire"))) await rit(p, 1);
  }
}
/** Un geste neuf qui n'était pas filmé quand on l'a joué : le voilà. */
export const aRejouer = (sujet: Sujet | null, clips: ClipsDuMot): boolean => {
  const r = sujet && RUSH_DU_SUJET[sujet];
  return Boolean(r && clips[r.lui]);
};
