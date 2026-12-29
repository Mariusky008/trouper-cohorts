// 🦸 LE JEU DU SUPER MINI-MOI DANS LA PRÉSENTATION (docs/presentation.md) : `public/presentation/super.js` est tiré du vrai jeu de
// l'appli (`src/app/m/super-jeu.ts`). Seules changent la source des images (des planches déjà détourées, faites par `planches.py`,
// au lieu des vidéos sur fond vert) et la sortie du son (le bouton de la page). Lancer : node outils/presentation/super/moteur.mjs
import fs from "node:fs";
import ts from "typescript";
const racine = new URL("../../../", import.meta.url);
let s = fs.readFileSync(new URL("src/app/m/super-jeu.ts", racine), "utf8");
const M = JSON.parse(fs.readFileSync(new URL("mesures.json", import.meta.url)));
const r=(a,b)=>{if(s.split(a).length!==2)throw Error('introuvable ou double : '+a.slice(0,60));s=s.replace(a,()=>b)};
const coupe=(de,a,par='')=>{const i=s.indexOf(de),j=s.indexOf(a,i+1);if(i<0||j<0)throw Error('coupe '+de);s=s.slice(0,i)+par+s.slice(j)};
coupe('import { boiteVisible','type Point');
r('type Boite = NonNullable<ReturnType<typeof boiteVisible>>;','type Boite = any; type PriseSuper = any; type Pouvoir = any; type ClipsSuper = any;');
r('v: HTMLVideoElement;','v: any;');
coupe('let son: AudioContext','function bruit(','const leSon = (): AudioContext | null => (window as any).SON.ctx ?? null;\n');
s=s.replaceAll('connect(c.destination)','connect((window as any).SON.sortie)');
coupe('/** Une note de sifflet','const secouerLeTelephone');
coupe('/** (l\'adresse signée','// ─── les messages',`
const POSES: any = { envolee: { h: 600, bas: 1213, x: 400 }, vole: { h: 743, bas: 990, x: 400 }, atterrit: { h: 702, bas: 1211, x: 405 }, porte: { h: 662, bas: 1222, x: 400 } };
const PLANCHES: any = ${JSON.stringify(M)};
/** Une planche de 24 images par seconde, qui se lit comme une vidéo. */
class Film {
  private pose = 0; private depuis = 0; private vite = 1; private va = false; readyState = 4; seeking = false;
  constructor(public im: HTMLImageElement, private n: number) {}
  get duree() { return this.n / 24; }
  get currentTime() { return Math.min(this.duree, this.va ? this.pose + ((performance.now() - this.depuis) / 1000) * this.vite : this.pose); }
  set currentTime(t: number) { this.pose = t; this.depuis = performance.now(); }
  get playbackRate() { return this.vite; }
  set playbackRate(v: number) { this.currentTime = this.currentTime; this.vite = v; }
  get ended() { return this.currentTime >= this.duree; }
  play() { if (this.ended) this.currentTime = 0; else this.currentTime = this.currentTime; this.va = true; return Promise.resolve(); }
  pause() { this.currentTime = this.currentTime; this.va = false; }
}
const images = new Map<string, HTMLImageElement>();
export const charger = async (nom: string) => { let im = images.get(nom); if (!im) { im = new Image(); im.src = "img/super-" + nom + ".webp"; images.set(nom, im); } await im.decode(); return im; };

`);
coupe('/** Les morceaux','  S = { nom: null','class Jeu {\n');
coupe('    const src = await charger(adresse);','    this.prises.set(nom, p);',`    const im = await charger(nom);
    const c = document.createElement("canvas"); c.width = 360; c.height = 640;
    const p: any = { nom, v: new Film(im, PLANCHES[nom].b.length), c, im: null, b: null, vu: -1 };
`);
coupe('    if (p.v.readyState < 2 || p.v.seeking','  /** Elle attend à cet instant',`    const m = PLANCHES[p.nom], i = Math.min(m.b.length - 1, Math.floor(p.v.currentTime * 24 + 0.01));
    if (i / 24 === p.vu) return false;
    p.vu = i / 24;
    const g = p.c.getContext("2d")!, b = m.b[i];
    g.clearRect(0, 0, 360, 640);
    g.drawImage(p.v.im, (i % 8) * m.w, Math.floor(i / 8) * m.h, m.w, m.h, m.x, m.y, m.w, m.h);
    p.b = b ? { haut: b[0], bas: b[1], g: b[2], d: b[3] } : null;
    return true;
  }
`);
coupe('    const deja = mesures.get','  prendre(nom','    return trouver(PLANCHES[nom].b.map((b: any, i: number) => ({ t: i / 24, b: b ? { haut: b[0], bas: b[1] } : null, x: null, r: 0 }))) || defaut;\n  }\n');
coupe('async function casser(','const sursaute =');
coupe('async function gnagnagna(','/** Joue ce pouvoir');
r('PRISES_DU_POUVOIR[pouvoir].map((p) =>','["envolee", "vole", "atterrit", "porte"].map((p) =>');
r('{ casser, soulever, gnagnagna }[pouvoir](j, o, m)','soulever(j, o, m)');
s=s.slice(0,s.indexOf('/** Il touche le message cassé'));
let js=ts.transpileModule(s,{compilerOptions:{target:'ES2020',module:'ESNext',removeComments:false}}).outputText.replace(/^export /gm,'').replace(/^\{\};$/gm,'');
fs.writeFileSync(new URL('public/presentation/super.js',racine),'// Fait par outils/presentation/super/moteur.mjs : ne pas modifier ici.\n(() => {\n'+js+'\nwindow.SUPER = { joue: jouerPouvoir, prepare: () => ["envolee", "vole", "atterrit", "porte"].forEach((n) => charger(n).catch(() => {})) };\n})();\n');
