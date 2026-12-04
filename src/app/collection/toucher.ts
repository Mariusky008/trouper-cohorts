/**
 * 👆 UN BOUTON RÉPOND TOUT DE SUITE (4 décembre 2026, le propriétaire, sur son iPhone : « quand on clique sur un bouton, il
 * y a toujours un grand laps de temps, si bien qu'on rappuie plusieurs fois dessus parce qu'on pense que ça n'a pas
 * marché »).
 *
 * Trois choses, pour toute l'appli, sans toucher chaque bouton :
 *   1. Safari sur iPhone n'allume `:active` (l'état « pressé ») que si la page écoute le toucher : on l'écoute, à vide.
 *   2. Dès que le doigt se pose, le bouton s'éclaire (`data-touche`), même si le geste est trop bref pour `:active`.
 *   3. Si ce toucher envoie quelque chose au serveur (un `fetch` POST parti dans la foulée), le bouton reste marqué
 *      « en cours » (`data-occupe` : il pulse doucement) jusqu'à la réponse ; un second toucher sur LE MÊME bouton
 *      pendant ce temps est ignoré (c'est lui qui faisait partir deux fois la même chose). Jamais plus de
 *      `OCCUPE_MAX_MS` : un envoi long (une vidéo) ne bloque pas le bouton indéfiniment.
 * Rien n'est envoyé ni retenu : tout se passe dans le téléphone.
 */
const ECLAIRE_MS = 380;
/** (un POST parti au plus tard ce temps-là après le toucher lui appartient) */
const LIEN_MS = 120;
const OCCUPE_MAX_MS = 6000;
const CIBLE = "button, a[href], [role=button], [role=radio], label";

let branche = false;

export function brancherLeToucher(): void {
  if (branche || typeof window === "undefined") return;
  branche = true;
  const doc = window.document;
  // 1. (Safari n'allume `:active` qu'avec un écouteur de toucher)
  doc.addEventListener("touchstart", () => undefined, { passive: true });

  let dernier: { el: Element; le: number } | null = null;
  const eteindre = new WeakMap<Element, number>();

  // 2. le bouton s'éclaire dès que le doigt se pose
  doc.addEventListener(
    "pointerdown",
    (e) => {
      const el = e.target instanceof Element ? e.target.closest(CIBLE) : null;
      if (!el || (el as HTMLButtonElement).disabled) return;
      el.setAttribute("data-touche", "");
      window.clearTimeout(eteindre.get(el));
      eteindre.set(
        el,
        window.setTimeout(() => el.removeAttribute("data-touche"), ECLAIRE_MS),
      );
    },
    { capture: true, passive: true },
  );

  // (un second toucher sur un bouton encore « en cours » : ignoré)
  doc.addEventListener(
    "click",
    (e) => {
      const el = e.target instanceof Element ? e.target.closest(CIBLE) : null;
      if (!el) return;
      if (el.hasAttribute("data-occupe")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      dernier = { el, le: performance.now() };
    },
    { capture: true },
  );

  // 3. le POST parti dans la foulée du toucher : le bouton reste « en cours » jusqu'à la réponse
  const fetchDOrigine = window.fetch.bind(window);
  window.fetch = (entree: RequestInfo | URL, init?: RequestInit) => {
    const methode = (init?.method ?? (entree instanceof Request ? entree.method : "GET")).toUpperCase();
    const p = fetchDOrigine(entree, init);
    if (methode === "GET" || !dernier || performance.now() - dernier.le > LIEN_MS) return p;
    const el = dernier.el;
    dernier = null;
    if (!el.isConnected) return p;
    el.setAttribute("data-occupe", "");
    el.setAttribute("aria-busy", "true");
    const fin = () => {
      window.clearTimeout(minuteur);
      el.removeAttribute("data-occupe");
      el.removeAttribute("aria-busy");
    };
    const minuteur = window.setTimeout(fin, OCCUPE_MAX_MS);
    p.then(fin, fin);
    return p;
  };
}

/** L'apparence : éclairé au toucher, une pulsation douce tant que le serveur n'a pas répondu. */
export const STYLES_TOUCHER = `
[data-touche]:not([disabled]){filter:brightness(1.22) saturate(1.08);transition:filter .06s}
[data-occupe]{animation:toucher-occupe .9s ease-in-out infinite;cursor:progress}
@keyframes toucher-occupe{0%,100%{opacity:1}50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){[data-occupe]{animation:none;opacity:.7}}
`;
