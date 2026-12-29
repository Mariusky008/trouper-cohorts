// Les textes de la présentation (clikme.fr/presentation/fr), lus dans son code : partagé par `traduire.mjs`.
import { parse } from "acorn";

/** Les morceaux de texte d'une chaîne : la chaîne elle-même, ou, si elle contient des balises, ce qui se lit et s'entend. */
export function morceaux(s) {
  if (!/[<>]/.test(s)) return [[0, s]];
  const r = [];
  for (const m of s.matchAll(/(?:aria-label|alt|placeholder)="([^"<>]+)"?/g)) r.push([m.index + m[0].indexOf('"') + 1, m[1]]);
  for (const m of s.matchAll(/(^|>)([^<>]+)(?=<|$)/g)) r.push([m.index + m[1].length, m[2]]);
  return r.sort((a, b) => a[0] - b[0]);
}
/** Un texte à traduire : des lettres, et l'allure d'une phrase ou d'un mot affiché (pas un nom de classe ni du code). */
export const lisible = (s) => {
  const t = s.trim();
  if (["ArrowRight", "ArrowLeft", "Caveat", "Fabiano", "Papi", "millón", "millones"].includes(t) || /^\.\w|\dpx/.test(t)) return false;
  if (!/\p{L}{2}/u.test(t) || /[{}#;=]|\.(webp|jpg|mp4|mp3|js)\b|gradient|\bpx\b|translate|brightness|uniform |rgba?\(|https?:/.test(t)) return false;
  return /[àâéèêëîïôûùçœÉÀÊŒ’«»…]/.test(t) || /^\p{Lu}/u.test(t) || /^(en )?\d[\d\s]*\s\p{L}{3}/u.test(t) || /\p{L}{2,} \p{L}/u.test(t);
};
/** Des notes de travail de `vivre.js`, jamais affichées dans la présentation : elles restent en français. */
const MUETTES = new Set(["quoi", "appli", "aideK", "recu", "invite", "champ"]);
/** Toutes les chaînes d'un script : [début, fin, texte, guillemet]. */
export function chaines(code) {
  const r = [];
  const va = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(va);
    if (n.type === "Property" && MUETTES.has(n.key.name)) return;
    if (n.type === "Literal" && typeof n.value === "string") r.push([n.start + 1, n.end - 1, code.slice(n.start + 1, n.end - 1), code[n.start]]);
    if (n.type === "TemplateElement") r.push([n.start, n.end, code.slice(n.start, n.end), "`"]);
    for (const k in n) if (k !== "type") va(n[k]);
  };
  va(parse(code, { ecmaVersion: "latest" }));
  return r;
}
