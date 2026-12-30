/**
 * ✋ IL ATTRAPE UN VRAI MESSAGE (`docs/univers/onglet-mini-moi.md` § 4 bis) : le message quitte sa place, vole jusqu'à la carte que le
 * Mini-moi tient dans sa vidéo (`carte-attrapee.ts`), la suit sous ses doigts avec ses vrais mots, puis retourne à sa place.
 */
import { devantLui, doigtsDevant, repeindreCarte } from "@/lib/direct/carte-attrapee";

type Point = { x: number; y: number; s: number; r: number };
const VOL_MS = 420;
const RETOUR_MS = 460;
/** La carte a disparu depuis si longtemps : il l'a lâchée. */
const PERDUE_MS = 700;
/** Le plus large et le plus haut qu'il tient (en points d'écran) ; plus long, on n'en montre que le début. */
const LARGE = 236;
const HAUT = 92;
const doux = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const entre = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s + (b.s - a.s) * t, r: a.r + (b.r - a.r) * t });

/** Ce que `RushDuGeste` peint à la place de la carte rose : du papier blanc, ou le message `sur` lequel il joue. */
export class CarteEnMain {
  private etat: "papier" | "attend" | "vole" | "tient" | "revient" = "papier";
  private ecran: HTMLElement | null = null;
  private message: HTMLElement | null = null;
  private calque: HTMLElement | null = null;
  private copie: HTMLElement | null = null;
  private doigts: HTMLCanvasElement | null = null;
  private depuis = 0;
  private vue = 0;
  private ici: Point = { x: 0, y: 0, s: 1, r: 0 };
  /** le bord que ses doigts pincent, et de combien le message s'écarte du milieu de la carte pour y être (points d'écran) */
  private pince: "large" | "haut" = "haut";
  private ecart = { x: 0, y: 0 };

  /** Le message à attraper (`null` : il n'est plus là, ce sera du papier). */
  sur(message: HTMLElement | null) {
    this.ranger();
    this.message = message;
    this.ecran = message?.closest<HTMLElement>(".pm-c") ?? null;
    this.etat = this.ecran ? "attend" : "papier";
  }
  private couleur(): readonly [number, number, number] {
    return this.etat !== "papier" && this.message?.classList.contains("moi") ? [255, 226, 122] : [255, 255, 255];
  }
  /** Une image de la vidéo, sans son vert : la carte y est repeinte. */
  peindre(c: HTMLCanvasElement, im: ImageData) {
    const suivie = this.etat !== "papier" && this.etat !== "revient";
    const devant = suivie ? doigtsDevant(im.data, im.width, im.height) : null;
    // (la carte peut être tenue debout ou de travers : c'est le message qu'on voit, pas elle. Sauf quand elle passe devant sa
    // tête : effacée, il n'aurait plus de tête)
    const carte = repeindreCarte(im.data, im.width, im.height, this.couleur(), this.etat !== "papier" && !(this.etat === "tient" && devantLui(im.data, im.width, im.height)));
    if (carte) c.getContext("2d")!.putImageData(im, 0, 0);
    if (!suivie) return;
    const la = performance.now();
    if (!carte) {
      if (this.etat !== "attend" && la - this.vue > PERDUE_MS) this.lacher();
      return;
    }
    if (this.etat === "attend" && !this.partir()) return;
    this.vue = la;
    const [ecran, copie, doigts] = [this.ecran!.getBoundingClientRect(), this.copie!, this.doigts!];
    const r = c.getBoundingClientRect();
    const k = r.width / c.width;
    const [l, h] = [copie.offsetWidth, copie.offsetHeight];
    const s = Math.min(1, LARGE / l, HAUT / h);
    const milieu = r.top - ecran.top + ((carte.haut + carte.bas) / 2) * k;
    const centre = r.left - ecran.left + ((carte.g + carte.d) / 2) * k;
    if (devant) {
      // (ses doigts sur un côté : le message part de là ; en haut ou en bas : ils pincent ce bord. Ils ne couvrent que sa marge, pas les mots ;
      // tenu de côté, il pend un peu : on voit son visage)
      const [fx, fy] = [((devant.g + devant.l / 2) * 2 - carte.g - carte.d) / (carte.d - carte.g + 1), (devant.de + devant.a - carte.haut - carte.bas) / (carte.bas - carte.haut + 1)];
      if (Math.abs(Math.abs(fx) - Math.abs(fy)) > 0.2) this.pince = Math.abs(fx) > Math.abs(fy) ? "large" : "haut";
      const [x, y] = [r.left - ecran.left, r.top - ecran.top];
      const vers =
        this.pince === "large"
          ? { x: (fx > 0 ? x + devant.g * k + 12 * s - (l * s) / 2 : x + (devant.g + devant.l) * k - 12 * s + (l * s) / 2) - centre, y: y + ((devant.de + devant.a) / 2) * k + h * s * 0.45 - milieu }
          : { x: 0, y: (fy > 0 ? y + devant.de * k + 9 * s - (h * s) / 2 : y + devant.a * k - 9 * s + (h * s) / 2) - milieu };
      this.ecart.x += (vers.x - this.ecart.x) * 0.3;
      this.ecart.y += (vers.y - this.ecart.y) * 0.3;
    }
    const demi = (l * s) / 2 + 8;
    const main: Point = { x: Math.max(demi, Math.min(ecran.width - demi, centre + this.ecart.x)), y: milieu + this.ecart.y, s, r: -3 };
    const t = doux((la - this.depuis) / VOL_MS);
    if (this.etat === "vole") {
      const m = this.place();
      const p = entre(m, main, t);
      this.poser({ ...p, x: p.x + Math.sin(t * Math.PI) * 34, r: p.r + Math.sin(t * Math.PI) * 11 });
      if (t >= 1) this.etat = "tient";
    } else this.poser(main);
    doigts.style.opacity = devant && t > 0.85 ? "1" : "0";
    if (devant) {
      Object.assign(doigts, { width: devant.l, height: devant.h });
      doigts.getContext("2d")!.putImageData(new ImageData(devant.points, devant.l, devant.h), 0, 0);
      Object.assign(doigts.style, { width: `${devant.l * k}px`, height: `${devant.h * k}px`, transform: `translate(${r.left - ecran.left + devant.g * k}px,${r.top - ecran.top + devant.haut * k}px)` });
    }
  }
  /** Où est sa place dans la conversation, maintenant. */
  private place(): Point {
    const [e, m] = [this.ecran!.getBoundingClientRect(), this.message!.getBoundingClientRect()];
    return { x: m.left - e.left + m.width / 2, y: m.top - e.top + m.height / 2, s: 1, r: 0 };
  }
  private poser(p: Point) {
    const c = this.copie!;
    this.ici = p;
    c.style.transform = `translate(${p.x - c.offsetWidth / 2}px,${p.y - c.offsetHeight / 2}px) rotate(${p.r}deg) scale(${p.s})`;
  }
  private partir(): boolean {
    const m = this.message!;
    if (!m.isConnected || m.classList.contains("parti") || m.classList.contains("brise")) {
      this.etat = "papier";
      return false;
    }
    m.scrollIntoView({ block: "nearest" });
    const calque = document.createElement("div");
    calque.className = "pm-super haut";
    calque.dataset.attrape = m.dataset.messageGarde ?? "";
    calque.setAttribute("aria-hidden", "true");
    const copie = document.createElement("p");
    copie.className = `pm-mot attrape${m.classList.contains("moi") ? " moi" : ""}`;
    copie.textContent = m.textContent;
    copie.style.width = `${m.getBoundingClientRect().width + 0.5}px`;
    const doigts = document.createElement("canvas");
    calque.append(copie, doigts);
    this.ecran!.append(calque);
    m.classList.add("parti");
    Object.assign(this, { calque, copie, doigts, depuis: performance.now(), etat: "vole", pince: "haut", ecart: { x: 0, y: 0 } });
    this.poser(this.place());
    return true;
  }
  /** Il a fini : le message retourne à sa place, même si la scène s'en va. */
  lacher() {
    if (this.etat !== "vole" && this.etat !== "tient") return;
    this.etat = "revient";
    if (this.doigts) this.doigts.style.opacity = "0";
    const [de, debut, calque] = [this.ici, performance.now(), this.calque];
    const pas = () => {
      if (this.calque !== calque) return;
      const t = doux((performance.now() - debut) / RETOUR_MS);
      if (t >= 1 || !this.message?.isConnected) return this.ranger();
      const p = entre(de, this.place(), t);
      this.poser({ ...p, y: p.y - Math.sin(t * Math.PI) * 26 });
      requestAnimationFrame(pas);
    };
    pas();
  }
  private ranger() {
    if (this.calque) this.message?.classList.remove("parti");
    this.calque?.remove();
    this.calque = this.copie = this.doigts = null;
    if (this.etat !== "papier") this.etat = "papier";
  }
}
