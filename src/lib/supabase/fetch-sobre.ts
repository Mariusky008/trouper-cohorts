/**
 * 🚦 NE PLUS SATURER SUPABASE (lot S7, 2 décembre 2026 au soir). Les journaux de Vercel copiés par le propriétaire :
 * « [stockage] dépôt refusé : … Too many connections issued to the database », sur les salles du fil, les moments et
 * l'index des salons. Le Storage de Supabase range chaque fichier dans sa base : chaque lecture, chaque liste, chaque
 * dépôt y prend une connexion, et l'offre gratuite n'en a que quelques-unes. Les salles relues toutes les 4 s par chacun
 * en demandent des dizaines à la fois : les dernières arrivées sont refusées (le moment qui ne se fait pas, le salon qui
 * n'apparaît pas, la lenteur).
 *
 * En attendant le direct dans de vraies tables (lot S5), deux gardes sur chaque demande du serveur à Supabase :
 * - pas plus de `EN_MEME_TEMPS` demandes à la fois par serveur : les autres attendent leur tour (quelques millisecondes)
 *   au lieu de se faire refuser ;
 * - une demande refusée parce que Supabase est débordé (5xx, 429) est refaite deux fois, un peu plus tard — seulement
 *   une lecture, ou un fichier du Storage (le redéposer donne le même fichier) ; jamais une écriture dans une table.
 */

const EN_MEME_TEMPS = 10;
const ATTENTES_MS = [300, 900];

let enCours = 0;
const fileDAttente: (() => void)[] = [];

async function prendreUnePlace(): Promise<void> {
  if (enCours < EN_MEME_TEMPS) {
    enCours++;
    return;
  }
  await new Promise<void>((r) => fileDAttente.push(r));
}
function rendreLaPlace() {
  const suivant = fileDAttente.shift();
  if (suivant) suivant();
  else enCours--;
}

const urlDe = (entree: RequestInfo | URL) => (typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url);

/** Une demande qu'on peut refaire sans risque : une lecture, ou le Storage (avec un corps déjà en mémoire). */
function refaisable(url: string, init?: RequestInit): boolean {
  const methode = (init?.method || "GET").toUpperCase();
  if (methode === "GET" || methode === "HEAD") return true;
  if (!url.includes("/storage/v1/")) return false;
  const corps = init?.body;
  return corps == null || typeof corps === "string" || corps instanceof ArrayBuffer || ArrayBuffer.isView(corps) || (typeof Blob !== "undefined" && corps instanceof Blob) || (typeof FormData !== "undefined" && corps instanceof FormData);
}

/** (Supabase débordé : 5xx, 429 — ou, selon la version du Storage, un 400 qui dit « Too many connections ») */
async function deborde(r: Response): Promise<boolean> {
  if (r.status === 429 || r.status >= 500) return true;
  if (r.status !== 400) return false;
  const texte = await r.clone().text().catch(() => "");
  return /too many connections|timeout|temporarily unavailable/i.test(texte);
}
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms + Math.floor(Math.random() * ms * 0.3)));

export function fetchSobre(dessous: typeof fetch = fetch): typeof fetch {
  return async (entree, init) => {
    const url = urlDe(entree as RequestInfo | URL);
    const peutRefaire = refaisable(url, init);
    for (let essai = 0; ; essai++) {
      await prendreUnePlace();
      let r: Response;
      try {
        r = await dessous(entree, init);
      } catch (e) {
        if (!peutRefaire || essai >= ATTENTES_MS.length) throw e;
        r = new Response(null, { status: 599 });
      } finally {
        rendreLaPlace();
      }
      if (!peutRefaire || essai >= ATTENTES_MS.length || !(await deborde(r))) return r;
      await attendre(ATTENTES_MS[essai]);
    }
  };
}

/** (pour les essais) */
export const _etatSobre = () => ({ enCours, enAttente: fileDAttente.length });
