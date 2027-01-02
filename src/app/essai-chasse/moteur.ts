"use client";

/**
 * 🏃 LA CHASSE, LE MOTEUR : une partie vue d'un téléphone. Aucun serveur à nous : les téléphones se parlent par un canal du direct
 * (rien n'y est gardé), et chaque message est chiffré pour ceux qu'il concerne (`secret.ts`).
 *
 * La règle qui tient le jeu : la position de la proie ne quitte son téléphone que quand une règle la dénonce (la ville s'allume, elle
 * court, elle sort, elle ne bouge plus, la taupe est démasquée). C'est son téléphone qui mesure à quelle distance sont les autres.
 */
import * as R from "@/lib/direct/chasse";
import type { Cause, Fait, Issue, Lieu, Pas, Souvenir } from "@/lib/direct/chasse";
import { ouvrirCanal, type Canal } from "../essai-live/liaison";
import { Coffre, deB64, enB64, nouvelleCle, type Cle, type Paquet } from "./secret";

export type Joueur = { id: string; prenom: string; perso: string; cle: JsonWebKey };
export type Present = Joueur & { vu: number; gps: boolean; cache: boolean };
type Jeu = { t0: number; centre: { lat: number; lng: number }; joueurs: Joueur[]; proie: string; yATaupe: boolean; /** connue de la proie et de la taupe seulement */ taupe: string | null };
type Debut = { t: "debut"; ecoule: number } & Omit<Jeu, "t0">;
type Mot =
  | Debut
  | { t: "pos"; x: number; y: number; court: boolean }
  | { t: "vue"; x: number; y: number; cause: Cause }
  | { t: "pres"; oui: boolean }
  | { t: "pris" }
  | { t: "phrase"; texte: string }
  | { t: "voix"; id: string; son: string; bas: boolean }
  | { t: "dit"; texte: string; bas: boolean; cap?: number }
  | { t: "accuse"; qui: string }
  | { t: "verdict"; qui: string; par: string; juste: boolean }
  | { t: "fin"; issue: Issue; s: number; par?: string }
  | { t: "bilan"; trace: Pas[]; faits: Fait[]; taupe: string | null }
  | { t: "film"; id: string; son: string };
export type Recu = { de: string } & ({ k: "la"; prenom: string; perso: string; cle: JsonWebKey; gps: boolean; cache: boolean; joue: boolean } | { k: "p"; p: Paquet } | { k: "seul"; a: string[]; m: Mot });
export type Vue = Lieu & { le: number; cause: Cause };
type Garde = { id: string; cle: { publique: JsonWebKey; gardee: JsonWebKey }; prenom: string; perso: string; chef: boolean; jeu: Jeu | null; trace: Pas[]; faits: Fait[]; accusation: Partie["accusation"]; phrases: Partie["phrases"] };
export type Nouvelle = { id: number; le: number; texte: string; qui?: string; grave?: boolean };

const CLE_SOUVENIRS = "clikme-chasse";
const nomGarde = (code: string) => `clikme-chasse-${code}`;
export const souvenirs = (cle = CLE_SOUVENIRS): Souvenir[] => {
  try {
    const x = JSON.parse(localStorage.getItem(cle) ?? "[]") as unknown;
    return Array.isArray(x) ? (x as Souvenir[]) : [];
  } catch {
    return [];
  }
};
export const lireGarde = (code: string): Garde | null => {
  try {
    return JSON.parse(sessionStorage.getItem(nomGarde(code)) ?? "null") as Garde | null;
  } catch {
    return null;
  }
};
export const enPleineChasse = (g: Garde | null): boolean => Boolean(g?.jeu && Date.now() - g.jeu.t0 < R.DUREE * 1000);
export const PERDU_MS = 25_000;

/** Ce qui entoure une partie : la vraie rue et le canal du direct, ou, quand on joue seul, une ville dessinée et une montre plus rapide. */
export type Env = {
  heure: () => number;
  /** ce qu'on dit et ce qu'on entend, sans canal ni chiffrement : tous les joueurs sont dans cette page */
  salle?: { dire: (m: Recu) => void; fermer: () => void };
  /** la position sans GPS */
  ou?: () => Lieu;
  /** un Mini-moi tenu par le jeu : ni vibration, ni son, ni souvenir */
  discret?: boolean;
  cadence?: number;
  souvenirs?: string;
};
const RUE: Env = { heure: () => Date.now() };
/** Le centre de la ville dessinée : il ne désigne aucun lieu. */
const NULLE_PART = { lat: 0, lng: 0 };

export class Partie {
  version = 0;
  /** l'heure du dernier changement : les écrans comptent à partir d'elle */
  la = 0;
  presents = new Map<string, Present>();
  jeu: Jeu | null = null;
  ici: (Pas & { le: number }) | null = null;
  /** les autres chasseurs (pour un chasseur), ou tous ceux qui me cherchent (sur le téléphone de la proie, qui ne les montre pas) */
  autres = new Map<string, Lieu & { le: number; court: boolean }>();
  vueProie: Vue | null = null;
  /** la raison pour laquelle on me voit en ce moment */
  onMeVoit: Cause | null = null;
  pres = false;
  coeur = false;
  phrases: (Lieu & { texte: string; lue: string[] })[] = [];
  nouvelles: Nouvelle[] = [];
  /** ce que chacun vient d'écrire */
  bulles = new Map<string, { texte: string; bas: boolean; cap?: number; le: number }>();
  parle: { qui: string; bas: boolean } | null = null;
  accusation: { par: string; qui: string; le: number; juste?: boolean } | null = null;
  eteintsJusque = 0;
  issue: { issue: Issue; s: number; par?: string } | null = null;
  bilans = new Map<string, { trace: Pas[]; faits: Fait[] }>();
  voix = new Map<string, Uint8Array<ArrayBuffer>>();
  relie = false;
  souciGps = "";
  trace: Pas[] = [];
  faits: Fait[] = [];

  private canal: Canal<Recu> | null = null;
  private coffre: Coffre;
  private ecoutent = new Set<() => void>();
  private minuteurs: number[] = [];
  private montreJusque = 0;
  private dehorsDepuis: number | null = null;
  private dits = new Map<string, { oui: boolean; le: number }>();
  private dernier = { pos: 0, vue: 0 };
  private brute: GeolocationPosition | null = null;
  private suivi: number | null = null;
  private file: { id: string; qui: string; bas: boolean }[] = [];
  private finie = false;
  private numero = 0;
  private memorise = false;

  private constructor(readonly code: string, readonly moi: Joueur, private cle: Cle, readonly chef: boolean, readonly ctx: AudioContext, readonly env: Env = RUE) {
    this.coffre = new Coffre(moi.id, cle);
    this.la = env.heure();
  }

  static async entrer(code: string, qui: { prenom: string; perso: string }, chef: boolean, ctx: AudioContext): Promise<Partie> {
    const g = lireGarde(code);
    const cle = await nouvelleCle(g?.cle);
    const p = new Partie(code, { id: g?.id ?? crypto.randomUUID(), prenom: qui.prenom, perso: qui.perso, cle: cle.publique }, cle, g?.chef ?? chef, ctx);
    if (g && enPleineChasse(g)) Object.assign(p, { jeu: g.jeu, trace: g.trace, faits: g.faits, accusation: g.accusation, phrases: g.phrases });
    p.garder();
    p.suivre();
    const canal = await ouvrirCanal<Recu>(`essai-chasse-${code}`, (m) => void p.recevoir(m).catch(() => undefined), (ok) => {
      p.relie = ok;
      p.dit();
      if (ok) p.presence();
    });
    if (p.finie) canal.fermer();
    else {
      p.canal = canal;
      p.presence();
      p.minuteurs = [window.setInterval(() => p.presence(), 2500), window.setInterval(() => p.battre(), 500)];
      document.addEventListener("visibilitychange", p.presence);
    }
    return p;
  }

  /** Jouer seul : les parties de chacun tournent dans cette page, et se parlent par `env.salle`. */
  static seul(qui: { prenom: string; perso: string }, chef: boolean, ctx: AudioContext, env: Env): Partie {
    const vide: JsonWebKey = {};
    return new Partie("seul", { id: crypto.randomUUID(), ...qui, cle: vide }, { publique: vide, privee: null as unknown as CryptoKey, gardee: vide }, chef, ctx, env);
  }
  /** (une fois tout le monde dans la salle) */
  commencer() {
    this.relie = true;
    this.suivre();
    this.presence();
    this.minuteurs = [window.setInterval(() => this.presence(), 1200), window.setInterval(() => this.battre(), this.env.cadence ?? 500)];
  }
  ecouter = (m: Recu) => void this.recevoir(m);
  private vibrer(m: number | number[]) {
    if (!this.env.discret) navigator.vibrate?.(m);
  }

  abonner = (f: () => void) => {
    this.ecoutent.add(f);
    return () => void this.ecoutent.delete(f);
  };
  lireVersion = () => this.version;
  private dit() {
    this.version++;
    this.la = this.env.heure();
    this.ecoutent.forEach((f) => f());
  }
  private garder() {
    if (this.env.salle) return;
    const { id, prenom, perso } = this.moi;
    const g: Garde = { id, prenom, perso, chef: this.chef, cle: { publique: this.cle.publique, gardee: this.cle.gardee }, ...(this.issue ? { jeu: null, trace: [], faits: [], accusation: null, phrases: [] } : { jeu: this.jeu, trace: this.trace, faits: this.faits, accusation: this.accusation, phrases: this.phrases }) };
    try {
      sessionStorage.setItem(nomGarde(this.code), JSON.stringify(g));
    } catch {
      // (mémoire refusée : seul le retour après un rechargement est perdu)
    }
  }
  private annoncer(texte: string, qui?: string, grave = false) {
    this.nouvelles = [...this.nouvelles.slice(-3), { id: ++this.numero, le: this.env.heure(), texte, qui, grave }];
    if (grave) this.vibrer([80, 60, 160]);
  }

  // ─── qui je suis dans cette partie ───
  temps = () => (this.jeu ? Math.max(0, (this.env.heure() - this.jeu.t0) / 1000) : 0);
  get role(): "proie" | "taupe" | "chasseur" | null {
    if (!this.jeu) return null;
    return this.jeu.proie === this.moi.id ? "proie" : this.jeu.taupe === this.moi.id ? "taupe" : "chasseur";
  }
  nom = (id: string | null | undefined) => this.jeu?.joueurs.find((j) => j.id === id)?.prenom ?? this.presents.get(id ?? "")?.prenom ?? "";
  joueur = (id: string | null | undefined) => this.jeu?.joueurs.find((j) => j.id === id);
  get chasseurs() {
    return this.jeu?.joueurs.filter((j) => j.id !== this.jeu?.proie) ?? [];
  }
  get demasquee() {
    return this.accusation?.juste ? this.accusation.qui : null;
  }
  get eteints() {
    return this.role !== "proie" && this.temps() < this.eteintsJusque;
  }

  // ─── le canal ───
  private presence = () => {
    // (la partie finie, on ne compte plus parmi ceux qui attendent la suivante)
    if (this.finie || this.issue) return;
    (this.env.salle ?? this.canal)?.dire({ de: this.moi.id, k: "la", prenom: this.moi.prenom, perso: this.moi.perso, cle: this.cle.publique, gps: Boolean(this.brute && this.brute.coords.accuracy <= 50), cache: !this.env.discret && document.hidden, joue: Boolean(this.jeu) });
  };
  private async envoyer(m: Mot, a: readonly (string | null | undefined)[]) {
    const pour = a.flatMap((id) => (id && id !== this.moi.id ? (this.joueur(id) ?? this.presents.get(id) ?? []) : []));
    if (this.env.salle) return this.env.salle.dire({ de: this.moi.id, k: "seul", a: pour.map((j) => j.id), m });
    if (pour.length) this.canal?.dire({ de: this.moi.id, k: "p", p: await this.coffre.fermer(m, pour) });
  }
  private tous = () => this.jeu?.joueurs.map((j) => j.id) ?? [];
  private async recevoir(r: Recu) {
    if (this.finie || !r || r.de === this.moi.id) return;
    if (r.k === "la") {
      const nouveau = !this.presents.has(r.de);
      const connu = this.joueur(r.de);
      this.presents.set(r.de, { id: r.de, prenom: String(r.prenom).slice(0, 16), perso: r.perso, cle: connu?.cle ?? r.cle, gps: r.gps, cache: r.cache, vu: this.env.heure() });
      if (nouveau) this.presence();
      // (il a rechargé sa page, ou le départ s'est perdu : celui qui a lancé le redit)
      if (!r.joue && connu && this.secrets && !this.issue) await this.direDepart(connu.id);
      return this.dit();
    }
    if (r.k === "seul") {
      if (this.env.salle && r.a.includes(this.moi.id)) this.entendre(r.m, r.de);
      return;
    }
    const cle = this.joueur(r.de)?.cle ?? this.presents.get(r.de)?.cle;
    if (!cle) return;
    const m = await this.coffre.ouvrir<Mot>(r.p, cle);
    if (m) this.entendre(m, r.de);
  }

  private entendre(m: Mot, de: string) {
    if (m.t === "debut") {
      if (this.jeu || !m.joueurs.some((j) => j.id === this.moi.id)) return;
      this.demarrer({ ...m, t0: this.env.heure() - m.ecoule * 1000 });
      return;
    }
    const jeu = this.jeu;
    if (!jeu || !this.joueur(de)) return;
    const s = this.temps();
    const deLaProie = de === jeu.proie;
    if (m.t === "bilan") {
      this.bilans.set(de, { trace: m.trace, faits: m.faits });
      if (m.taupe && !jeu.taupe) jeu.taupe = m.taupe;
      if (!this.issue) this.finir({ issue: "temps", s: R.DUREE });
    } else if (m.t === "film") this.voix.set(m.id, deB64(m.son));
    else if (m.t === "fin") {
      if (m.issue === "arret" || deLaProie) this.finir(m);
    } else if (this.issue) return;
    else if (m.t === "pos") this.autres.set(de, { x: m.x, y: m.y, court: m.court, le: this.env.heure() });
    else if (m.t === "vue" && deLaProie) {
      const neuve = !this.vueProie || this.env.heure() - this.vueProie.le > 8000 || this.vueProie.cause !== m.cause;
      this.vueProie = { x: m.x, y: m.y, cause: m.cause, le: this.env.heure() };
      if (neuve) {
        const n = this.nom(de);
        this.annoncer({ ville: `La ville s’allume. ${n} apparaît.`, court: `${n} court !`, dehors: `${n} est hors du terrain.`, immobile: `${n} ne bouge plus.`, taupe: `La ville montre ${n} un long moment.` }[m.cause], de, true);
      }
    } else if (m.t === "pres" && deLaProie) {
      if (m.oui && !this.pres) this.vibrer(200);
      this.pres = m.oui;
    } else if (m.t === "pris" && this.role === "proie") this.verifierPrise(de);
    else if (m.t === "phrase" && deLaProie) this.annoncer(`Par terre, ${this.nom(de)} t’a laissé : « ${m.texte} »`, de, true);
    else if (m.t === "voix") {
      // (les téléphones éteints n'entendent plus les chasseurs ; une taupe démasquée ne leur parle plus)
      if (!m.bas && (this.eteints || this.demasquee === de)) return;
      this.voix.set(m.id, deB64(m.son));
      this.file.push({ id: m.id, qui: de, bas: m.bas });
      this.dire();
    } else if (m.t === "dit") {
      if (!m.bas && (this.eteints || this.demasquee === de)) return;
      this.bulles.set(de, { texte: m.texte, bas: m.bas, cap: m.cap, le: this.env.heure() });
    } else if (m.t === "accuse" && !this.accusation) {
      this.accusation = { par: de, qui: m.qui, le: s };
      this.annoncer(m.qui === this.moi.id ? `${this.nom(de)} t’accuse d’être la taupe !` : `${this.nom(de)} accuse ${this.nom(m.qui)} !`, de, true);
      if (m.qui === this.moi.id) this.juger();
      this.garder();
    } else if (m.t === "verdict" && m.qui === de) this.verdict(m);
    this.dit();
  }

  // ─── le départ ───
  private secrets: { taupe: string | null } | null = null;
  /** `veut` : jouer seul, sans retomber deux fois de suite sur le même rôle. */
  lancer(veut?: "proie" | "taupe" | "chasseur") {
    const g = this.brute;
    if (!this.chef || this.jeu || !g) return;
    const joueurs: Joueur[] = [this.moi, ...this.ceuxLa()].map(({ id, prenom, perso, cle }) => ({ id, prenom, perso, cle }));
    if (joueurs.length < R.JOUEURS_MIN || joueurs.length > R.JOUEURS_MAX) return;
    const tirer = () => R.tirage(joueurs.map((j) => j.id), () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
    let t = tirer();
    for (let i = 0; veut && i < 200 && veut !== (t.proie === this.moi.id ? "proie" : t.taupe === this.moi.id ? "taupe" : "chasseur"); i++) t = tirer();
    this.secrets = { taupe: t.taupe };
    const sait = this.moi.id === t.proie || this.moi.id === t.taupe;
    this.demarrer({ t0: this.env.heure(), centre: this.env.ou ? NULLE_PART : { lat: g.coords.latitude, lng: g.coords.longitude }, joueurs, proie: t.proie, yATaupe: Boolean(t.taupe), taupe: sait ? t.taupe : null });
    joueurs.forEach((j) => void this.direDepart(j.id));
  }
  private async direDepart(a: string) {
    const j = this.jeu;
    if (!j || !this.secrets || a === this.moi.id) return;
    const sait = a === j.proie || a === this.secrets.taupe;
    await this.envoyer({ t: "debut", ecoule: this.temps(), centre: j.centre, joueurs: j.joueurs, proie: j.proie, yATaupe: j.yATaupe, taupe: sait ? this.secrets.taupe : null }, [a]);
  }
  ceuxLa = () => [...this.presents.values()].filter((p) => this.env.heure() - p.vu < 9000);
  private demarrer(j: Jeu) {
    this.jeu = { t0: j.t0, centre: j.centre, joueurs: j.joueurs, proie: j.proie, yATaupe: j.yATaupe, taupe: j.taupe };
    this.trace = [];
    if (this.brute) this.placer(this.brute);
    this.vibrer([60, 60, 200]);
    this.garder();
    this.presence();
    this.dit();
  }

  // ─── où je suis ───
  private suivre() {
    const ou = this.env.ou;
    if (ou) {
      const ici = () => {
        const l = ou();
        this.brute = { timestamp: this.env.heure(), coords: { latitude: l.y / 110_574, longitude: l.x / 111_320, accuracy: 5 } } as GeolocationPosition;
        if (this.jeu && !this.issue) this.placer(this.brute);
      };
      ici();
      this.minuteurs.push(window.setInterval(ici, 120));
      return;
    }
    if (!navigator.geolocation) {
      this.souciGps = "Ce téléphone ne donne pas sa position.";
      return;
    }
    this.suivi = navigator.geolocation.watchPosition(
      (p) => {
        this.souciGps = "";
        this.brute = p;
        if (this.jeu && !this.issue) this.placer(p);
        this.dit();
      },
      (e) => {
        this.souciGps = e.code === 1 ? "La position est refusée. Autorise-la pour ce site dans les réglages du téléphone, puis recharge la page." : "On ne trouve pas ta position. Va à ciel ouvert.";
        this.dit();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
  }
  get precision() {
    return this.brute?.coords.accuracy ?? null;
  }
  private placer(g: GeolocationPosition) {
    if (!this.jeu || g.coords.accuracy > 80) return;
    const l = R.enMetres(this.jeu.centre, { lat: g.coords.latitude, lng: g.coords.longitude });
    const pas: Pas = { ...l, t: Math.round(this.temps() * 10) / 10, p: Math.round(g.coords.accuracy) };
    this.ici = { ...pas, le: this.env.heure() };
    const d = this.trace.at(-1);
    if (!d || pas.t - d.t >= 2) this.trace.push(pas);
    if (this.trace.length % 5 === 0) this.garder();
  }

  // ─── deux fois par seconde ───
  private battre() {
    const jeu = this.jeu;
    if (!jeu || this.issue) return jeu ? undefined : this.dit();
    const s = this.temps();
    if (s >= R.DUREE) return this.finir({ issue: "temps", s: R.DUREE }, true);
    const ici = this.ici;
    const maintenant = this.env.heure();
    if (this.accusation && this.accusation.juste === undefined && s - this.accusation.le > 12) {
      this.annoncer("Le téléphone accusé ne répond pas. L’accusation est rendue.");
      this.accusation = null;
    }
    if (!ici) return this.dit();
    const jeCours = R.court(this.trace);
    if (this.role !== "proie") {
      if (maintenant - this.dernier.pos > 3000) {
        this.dernier.pos = maintenant;
        void this.envoyer({ t: "pos", x: ici.x, y: ici.y, court: jeCours }, this.tous());
      }
      const vu = jeCours ? "court" : null;
      if (vu && !this.onMeVoit) this.vibrer(200);
      this.onMeVoit = vu;
      return this.dit();
    }
    // la proie : qui la voit, et pourquoi
    const dehors = Math.hypot(ici.x, ici.y) > R.rayonA(s) + Math.min(20, ici.p ?? 0);
    this.dehorsDepuis = dehors ? (this.dehorsDepuis ?? s) : null;
    const cause: Cause | null =
      s < this.montreJusque ? "taupe" : R.villeAllumee(s) ? "ville" : s < R.AVANCE ? null : jeCours ? "court" : this.dehorsDepuis !== null && s - this.dehorsDepuis > 15 ? "dehors" : R.immobile(this.trace, R.AVANCE) ? "immobile" : null;
    if (cause && cause !== this.onMeVoit) {
      this.vibrer([80, 60, 160]);
      if (cause === "court") this.faits.push({ t: Math.round(s), genre: "course", qui: this.moi.id });
    }
    this.onMeVoit = cause;
    const ids = this.chasseurs.map((j) => j.id);
    if (cause && maintenant - this.dernier.vue > 1500) {
      this.dernier.vue = maintenant;
      void this.envoyer({ t: "vue", x: ici.x, y: ici.y, cause }, ids);
    }
    let plusPres = Infinity;
    for (const id of ids) {
      const a = this.autres.get(id);
      const d = a && maintenant - a.le < 15_000 ? R.ecart(a, ici) : Infinity;
      if (id !== jeu.taupe) plusPres = Math.min(plusPres, d);
      const oui = s >= R.AVANCE && d <= R.PORTEE;
      const dit = this.dits.get(id);
      if (oui !== (dit?.oui ?? false) || (oui && maintenant - (dit?.le ?? 0) > 4000)) {
        this.dits.set(id, { oui, le: maintenant });
        void this.envoyer({ t: "pres", oui }, [id]);
      }
      if (a)
        for (const ph of this.phrases)
          if (!ph.lue.includes(id) && R.ecart(a, ph) <= 20) {
            ph.lue.push(id);
            void this.envoyer({ t: "phrase", texte: ph.texte }, [id]);
          }
    }
    this.coeur = s >= R.AVANCE && plusPres <= R.COEUR;
    this.dit();
  }

  // ─── ce qu'on fait ───
  laisser(texte: string) {
    const propre = texte.trim().slice(0, 60);
    if (!propre || !this.ici || this.role !== "proie") return;
    this.phrases.push({ x: this.ici.x, y: this.ici.y, texte: propre, lue: [] });
    this.faits.push({ t: Math.round(this.temps()), genre: "phrase", qui: this.moi.id, texte: propre });
    this.garder();
    this.dit();
  }
  /** `bas` : entre la proie et la taupe. Sinon, entre chasseurs. */
  parler(son: Uint8Array<ArrayBuffer>, bas: boolean) {
    if (!this.jeu || this.issue || !son.length) return;
    const id = crypto.randomUUID().slice(0, 8);
    this.voix.set(id, son);
    this.faits.push({ t: Math.round(this.temps()), genre: "voix", qui: this.moi.id, voix: id, ...(bas ? { bas } : {}) });
    void this.envoyer({ t: "voix", id, son: enB64(son), bas }, bas ? [this.jeu.proie, this.jeu.taupe] : this.chasseurs.map((j) => j.id));
  }
  /** Écrire au lieu de parler. `cap` : la direction annoncée, que les Mini-moi du jeu comprennent. */
  ecrire(texte: string, bas: boolean, cap?: number) {
    if (!this.jeu || this.issue) return;
    this.bulles.set(this.moi.id, { texte, bas, cap, le: this.env.heure() });
    this.faits.push({ t: Math.round(this.temps()), genre: "dit", qui: this.moi.id, texte, ...(bas ? { bas } : {}) });
    void this.envoyer({ t: "dit", texte, bas, cap }, bas ? [this.jeu.proie, this.jeu.taupe] : this.chasseurs.map((j) => j.id));
    this.dit();
  }
  accuser(qui: string) {
    if (!this.jeu || this.accusation || this.role === "proie" || this.eteints || qui === this.moi.id) return;
    this.accusation = { par: this.moi.id, qui, le: this.temps() };
    void this.envoyer({ t: "accuse", qui }, this.tous());
    this.dit();
  }
  private juger() {
    if (!this.accusation) return;
    const v = { t: "verdict" as const, qui: this.moi.id, par: this.accusation.par, juste: this.role === "taupe" };
    void this.envoyer(v, this.tous());
    this.verdict(v);
  }
  private verdict(v: { qui: string; par: string; juste: boolean }) {
    if (this.accusation?.juste !== undefined) return;
    const s = this.temps();
    this.accusation = { par: v.par, qui: v.qui, juste: v.juste, le: s };
    if (v.par === this.moi.id) this.faits.push({ t: Math.round(s), genre: "accusation", qui: this.moi.id, texte: v.qui });
    if (v.juste) this.montreJusque = this.role === "proie" ? s + R.MONTREE : 0;
    else this.eteintsJusque = s + R.ETEINTS;
    this.annoncer(v.juste ? `C’était ${this.nom(v.qui)}, la taupe !` : `Perdu : ${this.nom(v.qui)} disait vrai. Les téléphones des chasseurs s’éteignent un moment.`, v.qui, true);
    this.garder();
    this.dit();
  }
  attraper() {
    if (this.pres && this.role === "chasseur" && this.jeu) void this.envoyer({ t: "pris" }, [this.jeu.proie]);
  }
  private verifierPrise(par: string) {
    const a = this.autres.get(par);
    const s = this.temps();
    if (!this.ici || !a || s < R.AVANCE || par === this.jeu?.taupe || R.ecart(a, this.ici) > R.PORTEE + 15) return;
    this.finir({ issue: "attrapee", s: Math.round(s), par }, true);
  }
  arreter() {
    this.finir({ issue: "arret", s: Math.round(this.temps()) }, true);
  }

  // ─── la fin ───
  private finir(f: { issue: Issue; s: number; par?: string }, dire = false) {
    if (this.issue || !this.jeu) return;
    this.issue = { issue: f.issue, s: Math.max(1, f.s), par: f.par };
    this.pres = this.coeur = false;
    this.onMeVoit = null;
    this.file = [];
    this.arreterGps();
    this.vibrer([200, 100, 200, 100, 400]);
    if (dire) for (const ms of [0, 1500, 5000]) window.setTimeout(() => void this.envoyer({ t: "fin", issue: f.issue, s: f.s, par: f.par }, this.tous()), ms);
    this.garder();
    this.dit();
    if (f.issue === "arret") return this.oublier();
    const mien = { trace: this.trace, faits: this.faits };
    this.bilans.set(this.moi.id, mien);
    const taupe = this.secrets?.taupe ?? this.jeu.taupe;
    for (const ms of [400, 4000, 9000]) window.setTimeout(() => void this.envoyer({ t: "bilan", ...mien, taupe }, this.tous()), ms);
    // (ses dernières voix repartent vers tout le monde : la proie n'avait pas entendu celles des chasseurs)
    this.faits
      .filter((x) => x.voix)
      .slice(-3)
      .forEach((x, i) => {
        const son = this.voix.get(x.voix ?? "");
        if (son) for (const ms of [900, 6000]) window.setTimeout(() => void this.envoyer({ t: "film", id: x.voix ?? "", son: enB64(son) }, this.tous()), ms + i * 500);
      });
  }
  get toutLeMonde() {
    return this.jeu !== null && this.bilans.size >= this.jeu.joueurs.length;
  }
  get taupe() {
    return this.secrets?.taupe ?? this.jeu?.taupe ?? null;
  }
  tousLesFaits = () => [...this.bilans.values()].flatMap((b) => b.faits);
  /** Écrit une fois, sur ce téléphone : des prénoms et qui a fait quoi. */
  memoriser() {
    const { jeu, issue } = this;
    if (!jeu || !issue || this.memorise) return;
    this.memorise = true;
    const a = this.accusation;
    const s: Souvenir = {
      le: new Date().toISOString(),
      moi: this.moi.prenom,
      joueurs: jeu.joueurs.map((j) => j.prenom),
      proie: this.nom(jeu.proie),
      taupe: this.taupe ? this.nom(this.taupe) : null,
      issue: issue.issue,
      ...(issue.par ? { par: this.nom(issue.par) } : {}),
      ...(a?.juste !== undefined ? { accuse: { par: this.nom(a.par), qui: this.nom(a.qui), juste: a.juste } } : {}),
    };
    try {
      localStorage.setItem(this.env.souvenirs ?? CLE_SOUVENIRS, JSON.stringify([...souvenirs(this.env.souvenirs), s].slice(-30)));
    } catch {
      // (mémoire refusée : la prochaine partie ne se souviendra pas)
    }
  }
  /** Les chemins et les voix disparaissent de ce téléphone. */
  private oublier() {
    this.trace = [];
    this.faits = [];
    this.voix.clear();
    this.bilans.clear();
    this.autres.clear();
  }
  private arreterGps() {
    if (this.suivi !== null && !this.env.ou) navigator.geolocation.clearWatch(this.suivi);
    this.suivi = null;
  }

  // ─── les voix qu'on reçoit, l'une après l'autre ───
  private source: AudioBufferSourceNode | null = null;
  jouer(id: string, vers: AudioNode = this.ctx.destination): number {
    const o = this.voix.get(id);
    if (!o?.length) return 0;
    const b = this.ctx.createBuffer(1, o.length, R.F_VOIX);
    b.copyToChannel(R.deMu(o), 0);
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.connect(vers);
    s.start();
    this.source = s;
    return b.duration;
  }
  dureeVoix = (id: string) => (this.voix.get(id)?.length ?? 0) / R.F_VOIX;
  private dire() {
    if (this.parle || this.issue) return;
    const m = this.file.shift();
    if (!m) return;
    this.parle = { qui: m.qui, bas: m.bas };
    void this.ctx.resume();
    const d = this.jouer(m.id);
    this.dit();
    window.setTimeout(() => {
      this.parle = null;
      this.dit();
      this.dire();
    }, d * 1000 + 250);
  }

  fermer() {
    this.finie = true;
    this.minuteurs.forEach((m) => window.clearInterval(m));
    document.removeEventListener("visibilitychange", this.presence);
    this.arreterGps();
    try {
      this.source?.stop();
    } catch {
      // (déjà fini)
    }
    this.canal?.fermer();
    this.oublier();
  }
}
