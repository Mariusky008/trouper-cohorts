// ⏳ (8 décembre 2026, « il faut que ce soit immédiat ») l'écran qui s'affiche dès le toucher de « 📺 Commenter une vidéo
// du jour », le temps que les vidéos du jour arrivent : le même haut de page, et la liste qui se dessine.
export default function AttenteCommenter() {
  return (
    <main className="att-cmt" aria-busy="true">
      <header>
        <span aria-hidden="true">←</span>
        <h1>📺 Commenter une vidéo du jour</h1>
      </header>
      <h2>Choisis la vidéo</h2>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="att-ligne" aria-hidden="true">
          <i />
          <span>
            <b />
            <small />
          </span>
        </div>
      ))}
      <style>{`
.att-cmt{min-height:100dvh;max-width:560px;margin:0 auto;padding:12px 14px 40px;background:#120c09;color:#FFF4E6;font-family:system-ui,-apple-system,sans-serif}
.att-cmt header{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.att-cmt header span{font-size:22px;padding:4px 8px}
.att-cmt h1{font-size:18px;margin:0}
.att-cmt h2{font-size:16px;margin:14px 0 8px}
.att-ligne{display:flex;gap:10px;align-items:center;padding:6px;margin-bottom:8px;border-radius:14px;background:#24180f}
.att-ligne i{width:112px;aspect-ratio:16/9;border-radius:10px;background:#3a2a1d;flex:none;animation:att-luit 1s ease-in-out infinite alternate}
.att-ligne span{display:grid;gap:8px;flex:1}
.att-ligne b{height:12px;width:80%;border-radius:6px;background:#3a2a1d;animation:att-luit 1s ease-in-out infinite alternate}
.att-ligne small{height:10px;width:45%;border-radius:6px;background:#30231a}
@keyframes att-luit{from{opacity:.5}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.att-ligne *{animation:none!important}}
`}</style>
    </main>
  );
}
