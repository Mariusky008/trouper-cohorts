/**
 * 👄 DE LA VOIX À LA BOUCHE, POUR L'ESSAI DU LIVE (28 décembre 2026) : soixante fois par seconde, le son qu'on entend donne
 * une ouverture (0 à 1) et une forme (-1 ronde « ou », 0 neutre, 1 étirée « i »). Aucune IA, aucun envoi : trois mesures
 * simples sur le spectre de la voix.
 *
 * - LA FORCE de la voix, comparée à ce que cette personne a de plus fort et de plus faible (chacun son micro) ;
 * - LE PREMIER FORMANT (200 à 1 000 Hz) : grave pour « i » et « ou » (bouche peu ouverte), haut pour « a » (grande ouverte) ;
 * - LE DEUXIÈME : beaucoup d'énergie entre 1 700 et 3 000 Hz pour « i » et « é » (étirée), presque rien pour « o » et « ou ».
 * - Un « s » ou un « ch » (tout au-dessus de 4 500 Hz) : les dents, bouche presque fermée.
 *
 * Module pur : rien du navigateur, il se vérifie sans téléphone (`scripts/verifier-live-bouche.mjs`).
 */
export type Bouche = { ouverture: number; forme: number };
export const FERMEE: Bouche = { ouverture: 0, forme: 0 };

const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** La puissance entre deux fréquences (le spectre est en décibels). */
function puissance(spectre: ArrayLike<number>, hzParCase: number, de: number, a: number): number {
  let s = 0;
  const fin = Math.min(spectre.length - 1, Math.floor(a / hzParCase));
  for (let i = Math.max(1, Math.ceil(de / hzParCase)); i <= fin; i++) if (spectre[i] > -200) s += 10 ** (spectre[i] / 10);
  return s;
}

export class LecteurDeBouche {
  private crete = -28;
  private plancher = -62;
  // (ce que cette voix, dans ce micro, a d'habitude : une voix grave et une voix aiguë ne se lisent pas pareil)
  private f1Habituel = 470;
  private rapportHabituel = -9;
  private avant: Bouche = { ...FERMEE };
  private dernier = 0;

  /** `onde` : le son (de -1 à 1) ; `spectre` : ses décibels ; `t` : l'heure, en millisecondes. */
  lire(onde: ArrayLike<number>, spectre: ArrayLike<number>, frequence: number, t: number): Bouche {
    const dt = this.dernier ? borne(t - this.dernier, 1, 200) : 16;
    this.dernier = t;
    let somme = 0;
    // (la fin du son seulement, les 10 dernières millisecondes : une syllabe qui commence se voit aussitôt)
    const debut = Math.max(0, onde.length - Math.round(frequence / 100));
    for (let i = debut; i < onde.length; i++) somme += onde[i] * onde[i];
    const db = 10 * Math.log10(somme / Math.max(1, onde.length - debut) + 1e-10);
    // (le plus fort redescend doucement, le bruit de fond remonte doucement : la bouche s'adapte à chaque micro)
    this.crete = db > this.crete ? this.crete + (db - this.crete) * borne(dt / 60) : Math.max(-42, this.crete - dt * 0.004);
    this.plancher = db < this.plancher ? Math.max(-75, db) : Math.min(this.crete - 22, -45, this.plancher + dt * 0.0025);
    const seuil = Math.max(this.plancher + 9, this.crete - 21);
    const force = borne((db - seuil) / Math.max(8, this.crete - 2 - seuil));

    let ouverture = 0;
    let forme = this.avant.forme;
    if (force > 0) {
      const hz = frequence / 2 / spectre.length;
      const voix = puissance(spectre, hz, 150, 4000);
      const siffle = puissance(spectre, hz, 4500, 10_000);
      if (siffle > voix * 0.8) {
        ouverture = 0.14 * Math.min(1, force * 2);
        forme = 0.6;
      } else {
        // le centre de gravité du premier formant
        let num = 0;
        let den = 0;
        for (let i = Math.ceil(200 / hz); i <= Math.floor(1000 / hz); i++) {
          const p = 10 ** (spectre[i] / 20);
          num += p * i * hz;
          den += p;
        }
        const f1 = den ? num / den : 450;
        const lent = borne(dt / 2500) * force;
        const grand = 0.45 + 0.55 * borne(0.5 + (f1 - this.f1Habituel) / 260);
        this.f1Habituel = borne(this.f1Habituel + (f1 - this.f1Habituel) * lent, 380, 620);
        ouverture = force ** 1.15 * grand;
        const rapport = 10 * Math.log10((puissance(spectre, hz, 1700, 3000) + 1e-12) / (puissance(spectre, hz, 550, 1300) + 1e-12));
        forme = borne((rapport - this.rapportHabituel) / 8, -1, 1);
        this.rapportHabituel = borne(this.rapportHabituel + (rapport - this.rapportHabituel) * lent * 2.5, -26, 6);
      }
    }
    // s'ouvrir presque tout de suite (10 ms), se refermer un peu moins vite (40 ms) : ni en retard, ni qui tremble
    const vers = (de: number, a: number, ms: number) => de + (a - de) * (1 - Math.exp(-dt / ms));
    this.avant = { ouverture: vers(this.avant.ouverture, ouverture, ouverture > this.avant.ouverture ? 10 : 40), forme: vers(this.avant.forme, forme, 45) };
    return this.avant;
  }
}

/** La case de la planche des bouches (`null` : fermée, on ne pose rien). */
export function caseDeBouche(b: Bouche, ouvertures: readonly number[]): { rang: number; colonne: number } | null {
  if (b.ouverture < ouvertures[0] * 0.6) return null;
  let colonne = 0;
  for (let i = 1; i < ouvertures.length; i++) if (Math.abs(ouvertures[i] - b.ouverture) < Math.abs(ouvertures[colonne] - b.ouverture)) colonne = i;
  return { rang: b.forme < -0.4 ? 0 : b.forme > 0.6 ? 2 : 1, colonne };
}
