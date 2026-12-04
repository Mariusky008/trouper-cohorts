// ⏳ L'OUVERTURE DE L'APPLI (4 décembre 2026, le propriétaire, sur son iPhone : « une page blanche pendant 4 ou 5 secondes,
// ce qui est très long ; soit raccourcir ce temps, soit une petite animation pour montrer que ce n'est pas un bug »).
//
// La page `/collection` se prépare sur le serveur (ses villes, son compte) avant d'être envoyée : tant qu'elle n'était pas
// prête, le téléphone n'avait RIEN à montrer, donc du blanc. Ceci est envoyé tout de suite, avant elle (`page.tsx`, dans
// un `Suspense` de la page — pas un `loading.tsx` : celui-là faisait revenir l'adresse d'avant, `?parler=`, `?salon=1`,
// quand la page arrivait) : le fond de l'appli, son nom, et les trois points qui battent, les mêmes que ceux de
// `ma-collection.tsx` quand elle choisit son onglet — on passe de l'un à l'autre sans saut.
export function OuvertureCollection() {
  return (
    <main className="mco" aria-busy="true" aria-label="ClikMe s’ouvre" data-ouverture-appli>
      <b className="mco-logo">
        Clik<i>Me</i>
      </b>
      <span className="mco-points" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <style>{STYLES}</style>
    </main>
  );
}

const STYLES = `
html,body{background:#12060F}
.mco{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
  background:radial-gradient(100% 38% at 50% 0%,rgba(255,46,154,.22),transparent 72%),linear-gradient(180deg,#1E0C18,#12060F 40%);color:#FFF4E6;
  font-family:var(--font-clikme),Poppins,system-ui,-apple-system,"Segoe UI",sans-serif}
.mco-logo{font-size:34px;font-weight:900;letter-spacing:-.02em;animation:mco-souffle 1.6s ease-in-out infinite}
.mco-logo i{font-style:normal;color:#FF2E9A}
.mco-points{display:flex;gap:8px}
.mco-points i{width:9px;height:9px;border-radius:50%;background:#FF2E9A;opacity:.35;animation:mco-bat 1s ease-in-out infinite}
.mco-points i:nth-child(2){animation-delay:.15s}
.mco-points i:nth-child(3){animation-delay:.3s}
@keyframes mco-bat{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:1;transform:scale(1.35)}}
@keyframes mco-souffle{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@media (prefers-reduced-motion:reduce){.mco-logo,.mco-points i{animation:none;opacity:.8}}
`;
