// ⏳ (8 décembre 2026, « il faut que ce soit immédiat ») l'écran qui s'affiche dès le toucher de « 🎥 Ma vidéo », le temps
// que sa figurine et sa caméra arrivent : le même fond noir que le studio, sa silhouette qui respire.
export default function AttenteCreer() {
  return (
    <main className="att-creer" aria-busy="true" aria-label="Ta caméra s’allume">
      <span className="att-silhouette" aria-hidden="true" />
      <p>Ta caméra s’allume…</p>
      <style>{`
.att-creer{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#14121a;color:#FFF4E6;font:800 15px system-ui,-apple-system,sans-serif}
.att-silhouette{width:110px;height:210px;border-radius:55px 55px 24px 24px;background:linear-gradient(180deg,#3a2f45,#241d2c);animation:att-souffle 1.1s ease-in-out infinite alternate}
@keyframes att-souffle{from{opacity:.55;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.att-silhouette{animation:none}}
`}</style>
    </main>
  );
}
