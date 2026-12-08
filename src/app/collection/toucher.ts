/**
 * 👆 UN BOUTON RÉPOND TOUT DE SUITE (4 décembre 2026, le propriétaire, sur son iPhone : « quand on clique sur un bouton, il
 * y a toujours un grand laps de temps, si bien qu'on rappuie plusieurs fois dessus parce qu'on pense que ça n'a pas
 * marché »).
 *
 * Trois choses, pour toute l'appli, sans toucher chaque bouton :
 *   1. Safari sur iPhone n'allume `:active` (l'état « pressé ») que si la page écoute le toucher : on l'écoute, à vide.
 *   2. Dès que le doigt se pose, le bouton s'éclaire (`data-touche`), même si le geste est trop bref pour `:active`.
 *   3. Si ce toucher envoie quelque chose au serveur (un `fetch` POST parti dans la foulée), le bouton reste marqué
 *      « en cours » (`data-occupe` : il pulse doucement) jusqu'à la réponse : on voit que ça part. Jamais plus de
 *      `OCCUPE_MAX_MS`. Un second toucher n'est pas bloqué (une réaction touchée deux fois, vite, fait ×2).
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

  // (le toucher qui vient d'avoir lieu : un envoi parti dans la foulée lui appartient. Un second toucher n'est JAMAIS
  // bloqué : certains se font exprès en rafale — une réaction touchée encore, vite, fait ×2)
  doc.addEventListener(
    "click",
    (e) => {
      const el = e.target instanceof Element ? e.target.closest(CIBLE) : null;
      if (el) dernier = { el, le: performance.now() };
    },
    { capture: true },
  );

  // 4. (8 décembre 2026, « quand j'appuie sur les boutons, c'est beaucoup trop long avant que la page s'ouvre ») un lien
  // vers une autre page de l'appli : une barre file en haut de l'écran dès le toucher, jusqu'à ce que la page change
  doc.addEventListener("click", (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || a.hasAttribute("download")) return;
    const vers = new URL(a.href, window.location.href);
    if (vers.origin !== window.location.origin || (vers.pathname === window.location.pathname && vers.search === window.location.search)) return;
    montrerLaBarre();
  });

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

let barre: { el: HTMLElement; tic: number; fin: number } | null = null;
/** La barre qui file en haut de l'écran : elle s'en va quand l'adresse change (ou au bout de `BARRE_MAX_MS`). */
function montrerLaBarre(): void {
  const doc = window.document;
  if (barre) {
    window.clearInterval(barre.tic);
    window.clearTimeout(barre.fin);
    barre.el.remove();
  }
  const el = doc.createElement("div");
  el.className = "toucher-barre";
  el.setAttribute("aria-hidden", "true");
  doc.body.appendChild(el);
  const depart = window.location.href;
  const enlever = () => {
    if (!barre || barre.el !== el) return;
    window.clearInterval(barre.tic);
    window.clearTimeout(barre.fin);
    barre = null;
    el.classList.add("finie");
    window.setTimeout(() => el.remove(), 250);
  };
  barre = { el, tic: window.setInterval(() => window.location.href !== depart && enlever(), 100), fin: window.setTimeout(enlever, BARRE_MAX_MS) };
  window.addEventListener("pagehide", enlever, { once: true });
}
const BARRE_MAX_MS = 12_000;

/** L'apparence : éclairé au toucher, une pulsation douce tant que le serveur n'a pas répondu. */
export const STYLES_TOUCHER = `
[data-touche]:not([disabled]){filter:brightness(1.22) saturate(1.08);transition:filter .06s}
[data-occupe]{animation:toucher-occupe .9s ease-in-out infinite;cursor:progress}
@keyframes toucher-occupe{0%,100%{opacity:1}50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){[data-occupe]{animation:none;opacity:.7}}
.toucher-barre{position:fixed;left:0;top:0;z-index:2147483646;height:3px;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,#FF2E9A,#FFC23D);box-shadow:0 0 8px rgba(255,46,154,.7);pointer-events:none;animation:toucher-barre 6s cubic-bezier(.1,.7,.2,1) both}
.toucher-barre.finie{transform:scaleX(1);opacity:0;transition:opacity .2s;animation:none}
@keyframes toucher-barre{from{transform:scaleX(.04)}to{transform:scaleX(.92)}}
`;
