/**
 * ✏️ LA CORRECTION DE L'ÉCRIT — LES RÈGLES (phase 4, décidée le 6 décembre 2026 ; maquette validée le même jour,
 * https://claude.ai/artifact/56FWsN9Ag8bNdcygxkwvA7 ; le cahier : `docs/univers/suite.md`, section 3 et phase 4).
 *
 * « L'IA ne corrige que l'écrit, sur demande, et c'est l'utilisateur qui valide. » D'abord dans le salon du duo
 * seulement (la barre « Écrire… », `ecrire.tsx`) : le propriétaire, le 6 décembre.
 *
 *   · LE CRAYON « ✏️ Corriger » paraît au-dessus du champ dès deux mots tapés ; rien ne se corrige tout seul ;
 *   · LA RELECTURE ne touche QUE LES FAUTES (orthographe, accents, accords, conjugaison, ponctuation) : l'argot
 *     (« jsp », « mdr »), les émojis, les liens et les majuscules voulues restent ;
 *   · LA PROPOSITION est jetée si un mot devient un autre mot (`correctionAcceptable`) : un mot corrigé doit rester
 *     reconnaissable (les mêmes lettres à deux ou trois près), aucun mot ajouté ni retiré, jamais plus long que la limite
 *     du champ. Personne ne parle à ta place (règle 4) ;
 *   · MOT PAR MOT : un toucher sur un mot vert remet le sien (`texteChoisi`) ; « ✓ Prendre » met le texte dans le champ,
 *     il l'envoie lui-même ; « Garder mes mots » ne change rien. Aucune trace sur le message ;
 *   · TRENTE RELECTURES par personne et par jour (heure de Paris).
 *
 * FICHIER PARTAGÉ (téléphone et serveur), sans base ni réseau : vérifié par `scripts/verifier-correction.mjs`.
 */

export const CORRECTION = {
  /** Les relectures par personne et par jour. */
  parJour: 30,
  /** Le crayon paraît à partir de ce nombre de mots. */
  motsMin: 2,
  /** Les mots d'un seul passage corrigé, au plus (au-delà, c'est une phrase réécrite). */
  motsParPassage: 3,
} as const;

export const PHRASES_CORRECTION = {
  bouton: "✏️ Corriger",
  aria: "Corriger les fautes",
  relis: "Je relis…",
  titre: "✏️ Juste les fautes, tes mots restent",
  aide: "Touche un mot vert pour remettre le tien.",
  garder: "Garder mes mots",
  prendre: "✓ Prendre",
  pris: "✓ C’est dans le champ, à toi d’envoyer",
  rien: "✓ Rien à corriger",
  trop: "Je n’y touche pas : c’est toi qui sais",
  assez: "✏️ C’est tout pour aujourd’hui",
  ferme: "La correction n’est pas ouverte pour l’instant.",
  panne: "La relecture ne répond pas. Réessaie dans un moment.",
} as const;

/** Un passage du texte : `a` ses mots à lui, `b` les mots corrigés (les mêmes quand rien n'a changé). */
export type Passage = { a: string; b: string };

/** Les mots du texte, chacun avec les espaces qui le suivent (les retours à la ligne sont gardés). */
function motsAvecEspaces(t: string): { w: string; sp: string }[] {
  return [...t.trim().matchAll(/(\S+)(\s*)/g)].map((m) => ({ w: m[1], sp: m[2] }));
}

/** Le nombre de mots (le crayon paraît à partir de deux). */
export const nombreDeMots = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/**
 * Les passages du texte : ceux qui n'ont pas changé, et ceux que la relecture a corrigés (des mots qui se suivent,
 * regroupés), par la plus longue suite de mots communs.
 */
export function passages(avant: string, apres: string): Passage[] {
  const A = motsAvecEspaces(avant);
  const B = motsAvecEspaces(apres);
  const n = A.length;
  const m = B.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i].w === B[j].w ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Passage[] = [];
  let i = 0;
  let j = 0;
  let ca = "";
  let cb = "";
  const vider = () => {
    if (ca || cb) out.push({ a: ca, b: cb });
    ca = "";
    cb = "";
  };
  while (i < n || j < m) {
    if (i < n && j < m && A[i].w === B[j].w) {
      vider();
      out.push({ a: A[i].w + A[i].sp, b: B[j].w + B[j].sp });
      i++;
      j++;
    } else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) {
      cb += B[j].w + B[j].sp;
      j++;
    } else {
      ca += A[i].w + A[i].sp;
      i++;
    }
  }
  vider();
  return out;
}

/** Le texte, avec pour chaque passage corrigé le choix de la personne (`gardes` : les passages où elle garde ses mots). */
export function texteChoisi(liste: Passage[], gardes: ReadonlySet<number> = new Set()): string {
  return liste.map((p, k) => (gardes.has(k) ? p.a : p.b)).join("").trim();
}

/** Les lettres et les chiffres seulement, sans accents ni majuscules : « Ça, c’est » → « cacest ». */
const lettres = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

function distance(x: string, y: string): number {
  const a = [...x];
  const b = [...y];
  let prec = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prec[j] + 1, cur[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prec = cur;
  }
  return prec[b.length];
}

const EMOJI = /\p{Extended_Pictographic}/gu;
const emojis = (t: string) => (t.match(EMOJI) ?? []).join("");
const LIEN = /(?:https?:\/\/|www\.)\S+/gi;
const liens = (t: string) => (t.match(LIEN) ?? []).join(" ");
const mots = (t: string) => t.trim().split(/\s+/).filter(Boolean);
/** Un « mot » sans lettres ni chiffres : de la ponctuation (« ! », « … »). */
const ponctuation = (w: string) => !lettres(w);

/**
 * 🛡️ LA PROPOSITION EST-ELLE UNE CORRECTION, ET RIEN D'AUTRE ? Chaque passage corrigé : trois mots au plus, autant de
 * mots avant et après (à un près, pour une apostrophe ou une virgule), les mêmes lettres à deux près (ou 40 % du mot) ;
 * un mot ajouté ou retiré seulement s'il n'est que de la ponctuation. Les émojis et les liens à l'identique ; `max`
 * signes au plus.
 */
export function correctionAcceptable(avant: string, apres: string, max: number): boolean {
  const b = apres.trim();
  if (!b || [...b].length > max) return false;
  if (emojis(avant) !== emojis(b) || liens(avant) !== liens(b)) return false;
  for (const p of passages(avant, b)) {
    if (p.a === p.b) continue;
    const ma = mots(p.a);
    const mb = mots(p.b);
    if (!ma.length || !mb.length) {
      if (![...ma, ...mb].every(ponctuation)) return false;
      continue;
    }
    if (ma.length > CORRECTION.motsParPassage || mb.length > CORRECTION.motsParPassage + 1 || Math.abs(ma.length - mb.length) > 1) return false;
    const la = lettres(p.a);
    const lb = lettres(p.b);
    if (distance(la, lb) > Math.max(2, Math.floor(Math.max([...la].length, [...lb].length) * 0.4))) return false;
  }
  return true;
}

/** Ce que la route répond. */
export type ReponseCorrection =
  | { etat: "propose"; passages: Passage[]; reste: number }
  | { etat: "rien" | "trop"; reste: number }
  | { etat: "assez" | "ferme" | "panne" };
