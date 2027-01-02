"use client";

/**
 * 🎭 JOUER SEUL : le jeu tient la place des amis qui manquent. Chaque Mini-moi est une vraie partie (`Partie`), avec les mêmes règles et le
 * même téléphone que n'importe qui : il ne sait que ce que son écran lui montre. Aucune IA payante, aucun réseau, aucun GPS.
 */
import * as R from "@/lib/direct/chasse";
import { capDe, CAPS, CERCLES, dansLaRue, fuir, Marcheur, ment, oppose, versLe, type Place } from "@/lib/direct/chasse-ville";
import { Partie, type Recu } from "./moteur";

/** Une seconde pour de vrai vaut cinq secondes de partie : un quart d'heure tient en trois minutes. */
export const VITESSE = 5;
export const SOUVENIRS_SEUL = "clikme-chasse-seul";
const MARCHE = 1.5;
const COURSE = 3.1;
const PHRASES = ["Attrape-moi si tu peux", "Trop tard, j’étais là", "Tu brûles", "Regarde derrière toi", "Encore raté"];
const hasard = Math.random;
const un = <T,>(l: readonly T[]): T => l[Math.floor(hasard() * l.length)];

class Robot {
  pense = 0;
  parle = 20 + hasard() * 30;
  presDepuis: number | null = null;
  accuseA: { qui: string; le: number } | null = null;
  doutes = new Map<string, number>();
  dernieres = new Map<string, { cap: number; le: number }>();
  vueTraitee = -99;
  repond: { texte: string; bas: boolean; cap?: number; le: number } | null = null;
  entendu = new Map<string, number>();
  vu: { l: R.Lieu; le: number } | null = null;
  laisse = 60 + hasard() * 60;
  /** `toi` : la personne qui joue ; les Mini-moi laissent à un vrai joueur le temps de démasquer la taupe avant eux */
  constructor(readonly p: Partie, readonly m: Marcheur, readonly toi: string) {}

  /** dix fois par seconde environ ; `s` : la seconde de la partie */
  vivre(s: number) {
    const { p, m } = this;
    if (!p.jeu || p.issue) return;
    if (p.role === "proie") return this.fuite(s);
    const taupe = p.role === "taupe";
    // (contre une vraie personne, qui découvre la ville, ils marchent un peu moins vite)
    m.allure = p.jeu.proie === this.toi ? 1.2 : MARCHE;
    // ce que la ville vient de montrer
    const v = p.vueProie;
    if (v) {
      this.vu = { l: { x: v.x, y: v.y }, le: (v.le - p.jeu.t0) / 1000 };
      if (s - this.vueTraitee > 60) {
        this.vueTraitee = s;
        const vrai = capDe(v);
        for (const [qui, d] of this.dernieres) if (s - d.le < 170) this.doutes.set(qui, (this.doutes.get(qui) ?? 0) + (ment(d.cap, vrai) ? 1 : d.cap === vrai ? -0.5 : 0.25));
        this.dernieres.clear();
        this.pense = 0;
        if (!this.repond) this.parle = s + 12 + hasard() * 35;
      }
    }
    // ce que les autres disent
    for (const [qui, b] of p.bulles) {
      if (qui === p.moi.id || this.entendu.get(qui) === b.le) continue;
      this.entendu.set(qui, b.le);
      if (b.bas) {
        // (la taupe répond à la proie, et elle dit vrai : où sont les chasseurs)
        if (taupe && qui === p.jeu.proie) this.repond = { ...this.ouSontIls(), bas: true, le: s + 5 };
      } else if (b.cap !== undefined) {
        this.dernieres.set(qui, { cap: b.cap, le: s });
        const sur = (this.doutes.get(qui) ?? 0) < 1;
        if (!taupe && sur && (!this.vu || s - this.vu.le > 25) && hasard() < 0.7) {
          m.aller(versLe(b.cap, R.rayonA(s), hasard));
          this.pense = s + 45;
          if (hasard() < 0.5) this.repond = { texte: un(["J’y vais.", "D’accord, je te suis.", "J’arrive."]), bas: false, le: s + 6 };
        } else if (!taupe && !sur) this.repond = { texte: un(["Encore toi ? Hum.", "Je ne te crois plus."]), bas: false, le: s + 5 };
      }
    }
    if (this.repond && s >= this.repond.le) {
      p.ecrire(this.repond.texte, this.repond.bas, this.repond.cap);
      this.repond = null;
    }
    if (s < R.AVANCE) return;
    // « C'est toi ! »
    if (p.pres && !taupe) {
      this.presDepuis ??= s;
      if (v) m.aller(dansLaRue(v));
      if (s - this.presDepuis > (p.jeu.proie === this.toi ? 12 : 7)) p.attraper();
    } else this.presDepuis = null;
    // l'accusation
    if (!taupe && p.jeu.yATaupe && !p.accusation && !p.eteints) {
      const pire = [...this.doutes].filter(([q]) => q !== p.jeu?.proie).sort((a, b) => b[1] - a[1])[0];
      if (!this.accuseA && pire && pire[1] >= (pire[0] === this.toi ? 2 : 3.5)) this.accuseA = { qui: pire[0], le: s + 8 + hasard() * 25 };
      if (this.accuseA && s >= this.accuseA.le) p.accuser(this.accuseA.qui);
    }
    // parler
    if (s >= this.parle && !p.eteints) {
      this.parle = s + 70 + hasard() * 60;
      if (taupe && hasard() < 0.45) this.parle = Math.min(this.parle, s + 30);
      const c = this.vu ? capDe(this.vu.l) : null;
      if (taupe && hasard() < 0.4) this.repond = { ...this.ouSontIls(), bas: true, le: s };
      else if (c !== null && p.demasquee !== p.moi.id) {
        const dit = taupe ? (hasard() < 0.75 ? oppose(c) : (c + 1) % 4) : hasard() < 0.75 ? c : (c + (hasard() < 0.5 ? 1 : 3)) % 4;
        p.ecrire(un([`À mon avis, ${CAPS[dit]} !`, `Cherchez ${CAPS[dit]}.`, `J’ai vu bouger ${CAPS[dit]}.`]), false, dit);
      }
    }
    // marcher
    if (s < this.pense && m.suite.length) return;
    this.pense = s + 14 + hasard() * 14;
    const r = R.rayonA(s);
    if (taupe) m.aller(versLe(this.vu ? oppose(capDe(this.vu.l)) : null, r, hasard));
    else if (this.vu && s - this.vu.le < 130) {
      // (plus le temps passe, plus la proie a pu aller loin)
      const loin = Math.min(150, (s - this.vu.le) * 1.1);
      const a = hasard() * Math.PI * 2;
      const l = { x: this.vu.l.x + Math.cos(a) * loin, y: this.vu.l.y + Math.sin(a) * loin };
      const d = Math.hypot(l.x, l.y);
      const k = d > r - 10 ? (r - 10) / d : 1;
      m.aller(dansLaRue({ x: l.x * k, y: l.y * k }));
    } else m.aller(versLe(null, r, hasard));
  }

  private ouSontIls(): { texte: string; cap: number } {
    const l = [...this.p.autres.values()];
    const c = capDe(l.length ? { x: l.reduce((a, b) => a + b.x, 0) / l.length, y: l.reduce((a, b) => a + b.y, 0) / l.length } : this.m.lieu);
    return { texte: un([`Attention, ils sont ${CAPS[c]}.`, `Ils cherchent ${CAPS[c]}. Éloigne-toi.`]), cap: c };
  }

  private fuite(s: number) {
    const { p, m } = this;
    if (!p.jeu) return;
    // (la proie ne voit les chasseurs que quand la ville s'allume ; sinon, elle entend seulement des pas)
    if (R.villeAllumee(s)) this.entendu.set("ville", s);
    const voit = s - (this.entendu.get("ville") ?? -999) < 60;
    const gens = [...p.autres].filter(([id, a]) => id !== p.jeu?.taupe && (voit || p.coeur) && Math.hypot(a.x - m.lieu.x, a.y - m.lieu.y) < (voit ? 999 : R.COEUR + 15)).map(([, a]) => a);
    if (s < R.AVANCE) gens.push({ x: 0, y: 0, le: 0, court: false });
    for (const [qui, b] of p.bulles)
      if (qui === p.jeu.taupe && b.bas && b.cap !== undefined && this.entendu.get(qui) !== b.le) {
        this.entendu.set(qui, b.le);
        if (!gens.length) m.aller(versLe(oppose(b.cap), R.rayonA(s), hasard));
        this.pense = s + 30;
      }
    m.allure = p.coeur && hasard() < 0.6 ? 2.2 : 1.35;
    if (s >= this.laisse && s < 800) {
      this.laisse = s + 150 + hasard() * 120;
      p.laisser(un(PHRASES));
    }
    if (s < this.pense && m.suite.length && !(p.coeur && s > this.pense - 20)) return;
    if (!m.suite.length || p.coeur || Math.hypot(m.lieu.x, m.lieu.y) > R.rayonA(s + 40) - 6) {
      m.aller(fuir(m.lieu, gens, R.rayonA(s + 60), hasard));
      this.pense = s + 35;
    }
  }
}

export class Seul {
  readonly moi: Partie;
  readonly corps = new Map<string, Marcheur>();
  private robots: Robot[] = [];
  private temps = 0;
  private dernier = 0;
  private minuteur = 0;

  constructor(perso: R.Perso, ctx: AudioContext, veut: "proie" | "taupe" | "chasseur") {
    const nomDe = (id: string) => R.PERSOS.find((p) => p.id === id)?.nom ?? "";
    const autres = [...R.PERSOS].filter((p) => p.id !== perso).sort(() => hasard() - 0.5).slice(0, 3);
    const base = Date.now();
    const heure = () => base + this.temps;
    const salle = {
      dire: (m: Recu) => window.setTimeout(() => tous.forEach((p) => p.moi.id !== m.de && p.ecouter(m)), 0),
      fermer: () => undefined,
    };
    const un = (id: string, discret: boolean) => {
      const m = new Marcheur({ a: hasard() * Math.PI * 2, r: CERCLES[0] }, MARCHE);
      const p = Partie.seul({ prenom: nomDe(id), perso: id }, !discret, ctx, { heure, salle, ou: () => m.lieu, discret, cadence: 120, souvenirs: SOUVENIRS_SEUL });
      this.corps.set(p.moi.id, m);
      return p;
    };
    this.moi = un(perso, false);
    const eux = autres.map((a) => un(a.id, true));
    const tous = [this.moi, ...eux];
    this.robots = eux.map((p) => new Robot(p, this.corps.get(p.moi.id) as Marcheur, this.moi.moi.id));
    tous.forEach((p) => p.commencer());
    window.setTimeout(() => {
      this.moi.lancer(veut);
      this.dernier = performance.now();
      this.minuteur = window.setInterval(() => this.avancer(), 40);
    }, 60);
  }
  /** La ville attend tant qu'on lit son rôle, ou quand on quitte l'écran. */
  pause = true;
  attendre(oui: boolean) {
    this.pause = oui;
  }
  private avancer() {
    const t = performance.now();
    const dt = Math.min(120, t - this.dernier);
    this.dernier = t;
    if (this.pause || this.moi.issue) return;
    // (un chasseur n'attend pas : l'avance de la proie passe en quelques secondes)
    const presse = this.moi.role !== "proie" && this.moi.temps() < R.AVANCE ? 4 : 1;
    for (let i = 0; i < presse; i++) this.pas((dt * VITESSE) / 1000);
  }
  pas(s: number) {
    this.temps += s * 1000;
    const t = this.moi.temps();
    for (const [id, m] of this.corps) {
      // (pendant l'avance, les chasseurs attendent sur la place)
      if (t < R.AVANCE && id !== this.moi.jeu?.proie) continue;
      m.avancer(s);
    }
    this.robots.forEach((r) => r.vivre(t));
  }
  get monCorps() {
    return this.corps.get(this.moi.moi.id) as Marcheur;
  }
  aller(a: Place) {
    this.monCorps.aller(a);
  }
  courir(oui: boolean) {
    this.monCorps.allure = oui ? COURSE : MARCHE;
  }
  fermer() {
    window.clearInterval(this.minuteur);
    this.moi.fermer();
    this.robots.forEach((r) => r.p.fermer());
  }
}
