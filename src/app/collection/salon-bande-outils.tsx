"use client";

/**
 * 🧰 LES OUTILS DU SALON DE LA BANDE (lot L5, suite ; `salon-bande.tsx`) : 🎙 le vocal, 🖼️ le mème, 🎭 la vidéo de sa
 * figurine, 📺 la télé. Ce qui se voit dans l'historique (les cartes) et ce qui s'ouvre pour les faire (les feuilles).
 *
 * Jamais de voix fabriquée (`CLAUDE.md`) : un vocal, c'est la voix enregistrée de la personne ; un mème est écrit.
 */
import { useEffect, useState } from "react";
import { PHRASES_SALON_BANDE as PS, type MessageBande, type TeleBande } from "@/lib/direct/bande";
import { TETES_MEME, emojiDeTete, memesDuSalon, teteMeme, MEME_MAX } from "@/lib/direct/meme-salon";
import { formeDeVoix, niveauxDe, tempsDit } from "@/lib/direct/vocal";
import { lecteurYouTube, vignetteYouTube, videoYouTube } from "@/lib/direct/tele";

/** 🖼️ La carte d'un mème : sa figurine au milieu, ce qu'elle dit en grosses lettres. */
export function CarteMeme({ meme, figurine, grand }: { meme: NonNullable<MessageBande["meme"]>; figurine: string | null; grand?: boolean }) {
  const tete = teteMeme(meme.tete) ?? "joie";
  return (
    <span className={`sbo-meme${grand ? " grand" : ""}`} data-meme-bande>
      <span>
        <b>{meme.texte}</b>
        {figurine ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={figurine} alt="" />
        ) : (
          <i />
        )}
        <em aria-hidden="true">{emojiDeTete(tete)}</em>
      </span>
    </span>
  );
}

/** 🎙 Un vocal : ▶, la forme de sa voix (qui se colore pendant la lecture), sa durée. */
export function BulleVocal({ voix, joue, onJouer }: { voix: NonNullable<MessageBande["voix"]>; joue: boolean; onJouer: () => void }) {
  const barres = formeDeVoix(niveauxDe(voix.niveaux), 22);
  return (
    <button type="button" className={`sbo-vocal${joue ? " joue" : ""}`} onClick={onJouer} disabled={!voix.url} data-vocal-bande>
      <i aria-hidden="true">{joue ? "❚❚" : "▶"}</i>
      <span aria-hidden="true">
        {barres.map((h, k) => (
          <b key={k} style={{ height: `${Math.max(14, Math.round(h * 100))}%`, animationDelay: `${(k * 0.05).toFixed(2)}s` }} />
        ))}
      </span>
      <small>{tempsDit(voix.duree)}</small>
    </button>
  );
}

/** 🎭 La vidéo d'une figurine : sa vignette, sa tête, ▶ ; « 🎭 sa figurine, sa voix · 0:06 ». */
export function CarteVideo({ video, figurine, onOuvrir }: { video: NonNullable<MessageBande["video"]>; figurine: string | null; onOuvrir: () => void }) {
  return (
    <button type="button" className="sbo-video" onClick={onOuvrir} data-video-bande>
      <span className="sbo-video-v" style={{ backgroundImage: `url(${JSON.stringify(video.vignette)})` }}>
        {figurine && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={figurine} alt="" />
        )}
        <i aria-hidden="true">▶</i>
      </span>
      <span>
        {video.question && <b>« {video.question} »</b>}
        <small>
          {PS.saVoix} · {tempsDit(video.duree)}
        </small>
      </span>
    </button>
  );
}

/** 📺 Ce qu'il a mis à la télé : la vignette, le titre. */
export function CarteTele({ tele, onOuvrir }: { tele: TeleBande; onOuvrir: () => void }) {
  return (
    <button type="button" className="sbo-tele-carte" onClick={onOuvrir}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={vignetteYouTube(tele.id)} alt="" referrerPolicy="no-referrer" />
      <span>
        <b>📺 {tele.titre}</b>
        <small>{PS.teleRegarder}</small>
      </span>
    </button>
  );
}

/** En grand, par-dessus le salon : la vidéo d'une figurine, ou la télé (YouTube). */
export function EnGrand({ video, tele, onFermer }: { video?: NonNullable<MessageBande["video"]>; tele?: TeleBande; onFermer: () => void }) {
  return (
    <div className="sbo-grand" role="dialog" aria-modal="true" aria-label={tele ? tele.titre : PS.saVoix}>
      <button type="button" className="sbo-x" onClick={onFermer} aria-label={PS.fermer}>
        ✕
      </button>
      {video && <video src={video.url} poster={video.vignette} controls autoPlay playsInline />}
      {tele && <iframe src={lecteurYouTube(tele.id, { auto: true })} title={tele.titre} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />}
    </div>
  );
}

/** Une feuille qui monte au-dessus des outils. */
function Feuille({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: React.ReactNode }) {
  return (
    <div className="sbo-feuille" role="dialog" aria-label={titre}>
      <div className="sbo-feuille-t">
        <b>{titre}</b>
        <button type="button" onClick={onFermer} aria-label={PS.fermer}>
          ✕
        </button>
      </div>
      {children}
    </div>
  );
}

/** 🖼️ « Ton mème » : des idées (les mèmes prêts du moment), ce que dit ma figurine, sa tête. */
export function FeuilleMeme({ figurine, onFermer, onEnvoyer }: { figurine: string | null; onFermer: () => void; onEnvoyer: (m: { texte: string; tete: string }) => void }) {
  const [texte, setTexte] = useState("");
  const [tete, setTete] = useState<string>("rire");
  const [idees] = useState(() => memesDuSalon().slice(0, 6));
  return (
    <Feuille titre={PS.memeTitre} onFermer={onFermer}>
      <div className="sbo-apercu">
        <CarteMeme meme={{ texte: texte.trim() || "…", tete }} figurine={figurine} />
      </div>
      <div className="sbo-rub">{PS.memeIdee}</div>
      <div className="sbo-puces">
        {idees.map((m) => (
          <button
            key={m.cle}
            type="button"
            onClick={() => {
              setTexte(m.texte.slice(0, MEME_MAX));
              setTete(m.tete);
            }}
          >
            {emojiDeTete(m.tete)} {m.texte}
          </button>
        ))}
      </div>
      <label className="sbo-cache" htmlFor="sbo-meme">
        {PS.memeEcrire}
      </label>
      <input id="sbo-meme" className="sbo-champ" value={texte} maxLength={MEME_MAX} onChange={(e) => setTexte(e.target.value)} placeholder={PS.memeEcrire} autoComplete="off" />
      <div className="sbo-tetes">
        {TETES_MEME.map((t) => (
          <button key={t.cle} type="button" className={tete === t.cle ? "choisie" : ""} aria-pressed={tete === t.cle} aria-label={t.nom} onClick={() => setTete(t.cle)}>
            {t.e}
          </button>
        ))}
      </div>
      <button type="button" className="sbo-go" disabled={!texte.trim()} onClick={() => onEnvoyer({ texte: texte.trim(), tete })}>
        {PS.memeEnvoyer}
      </button>
    </Feuille>
  );
}

type MaVideo = { id: string; vignette: string; duree: number; question?: string; moi?: true };
/** 🎭 La vidéo de ma figurine : en filmer une pour ma bande seule (elle ne va pas dans le fil), ou une des miennes du fil. */
export function FeuilleVideo({ bande, onFermer, onEnvoyer, apercu }: { bande: string; onFermer: () => void; onEnvoyer: (id: string) => void; apercu?: boolean }) {
  const [miennes, setMiennes] = useState<MaVideo[] | null>(apercu ? [] : null);
  useEffect(() => {
    if (apercu) return;
    let fini = false;
    void fetch("/api/direct/videos-figurines", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { videos?: (MaVideo & { reponses?: MaVideo[] })[] } | null) => {
        if (fini) return;
        const toutes = (j?.videos ?? []).flatMap((v) => [v, ...(v.reponses ?? [])]);
        setMiennes(toutes.filter((v) => v.moi).slice(0, 8));
      })
      .catch(() => !fini && setMiennes([]));
    return () => {
      fini = true;
    };
  }, [apercu]);
  return (
    <Feuille titre={PS.videoTitre} onFermer={onFermer}>
      <a className="sbo-go" href={`/collection/creer-video?bande=${encodeURIComponent(bande)}`}>
        {PS.videoFilmer}
      </a>
      <p className="sbo-doux">{PS.videoPrivee}</p>
      {miennes && miennes.length > 0 && <p className="sbo-doux">{PS.videoDuFil}</p>}
      {miennes && miennes.length > 0 && (
        <div className="sbo-miennes">
          {miennes.map((v) => (
            <button key={v.id} type="button" onClick={() => onEnvoyer(v.id)} aria-label={`${PS.videoEnvoyer}${v.question ? ` : ${v.question}` : ""}`}>
              <span style={{ backgroundImage: `url(${JSON.stringify(v.vignette)})` }} />
              <small>{tempsDit(v.duree)}</small>
            </button>
          ))}
        </div>
      )}
    </Feuille>
  );
}

type VideoDuJour = { id: string; titre: string };
/** 📺 Mettre à la télé : une des vidéos du jour, ou un lien YouTube. */
export function FeuilleTele({ onFermer, onMettre, apercu }: { onFermer: () => void; onMettre: (t: { id?: string; lien?: string; titre: string }) => void; apercu?: boolean }) {
  const [jour, setJour] = useState<VideoDuJour[]>([]);
  const [lien, setLien] = useState("");
  useEffect(() => {
    if (apercu) return;
    let fini = false;
    void fetch("/api/direct/tele-du-jour", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { tele?: { videos?: VideoDuJour[] } } | null) => {
        if (!fini) setJour((j?.tele?.videos ?? []).filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v.id)).slice(0, 6));
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [apercu]);
  const lu = videoYouTube(lien.trim());
  return (
    <Feuille titre={PS.teleTitre} onFermer={onFermer}>
      {jour.length > 0 && (
        <>
          <div className="sbo-rub">{PS.teleDuJour}</div>
          <div className="sbo-jour">
            {jour.map((v) => (
              <button key={v.id} type="button" onClick={() => onMettre({ id: v.id, titre: v.titre })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={vignetteYouTube(v.id)} alt="" referrerPolicy="no-referrer" />
                <span>{v.titre}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <label className="sbo-rub" htmlFor="sbo-lien">
        {PS.teleLien}
      </label>
      <input id="sbo-lien" className="sbo-champ" value={lien} onChange={(e) => setLien(e.target.value)} placeholder="https://youtu.be/…" inputMode="url" autoComplete="off" />
      <button type="button" className="sbo-go" disabled={!lu} onClick={() => onMettre({ lien: lien.trim(), titre: "Une vidéo" })}>
        {PS.teleMettre}
      </button>
    </Feuille>
  );
}

export const STYLES_SALON_BANDE_OUTILS = `
.sbo-meme{display:inline-block;width:132px;padding:4px;box-sizing:border-box;border-radius:10px;background:#fff;box-shadow:0 6px 16px rgba(0,0,0,.35)}
.sbo-meme > span{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:4px;min-height:92px;padding:6px 5px 8px;box-sizing:border-box;border-radius:6px;background:linear-gradient(160deg,#2f6bff,#132a6b)}
.sbo-meme b{font-family:var(--font-affiche),Impact,sans-serif;font-weight:400;font-size:14px;line-height:1.05;letter-spacing:.5px;text-align:center;text-transform:uppercase;color:#fff;-webkit-text-stroke:.6px #000;text-shadow:2px 2px 0 #000;overflow-wrap:anywhere}
.sbo-meme img,.sbo-meme i{width:40px;height:40px;border:2px solid #fff;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a2430}
.sbo-meme em{position:absolute;right:4px;bottom:3px;font-style:normal;font-size:16px}
.sbo-meme.grand{width:150px;transform:rotate(3deg)}
.sbo-meme.grand > span{min-height:130px}
.sbo-meme.grand b{font-size:17px}
.sbo-meme.grand img,.sbo-meme.grand i{width:58px;height:58px}
.sbo-vocal{display:flex;align-items:center;gap:8px;min-width:170px;min-height:44px;padding:6px 12px 6px 8px;border:0;border-radius:16px 16px 16px 4px;background:rgba(255,255,255,.09);color:#fff;font:inherit;cursor:pointer}
.sbd-msg.mien .sbo-vocal{border-radius:16px 16px 4px 16px;background:linear-gradient(135deg,#FF2E9A,#c2207a)}
.sbo-vocal i{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.18);font-style:normal;font-size:12px}
.sbo-vocal span{flex:1;display:flex;align-items:center;gap:2px;height:24px}
.sbo-vocal span b{flex:1;min-width:2px;border-radius:2px;background:rgba(255,255,255,.75)}
.sbo-vocal.joue span b{background:#ffd23d;animation:sbo-onde .7s ease-in-out infinite alternate}
.sbo-vocal small{flex:none;font-size:11px;color:rgba(255,255,255,.8);font-variant-numeric:tabular-nums}
.sbo-vocal:disabled{opacity:.6;cursor:default}
.sbo-video{display:flex;align-items:center;gap:10px;max-width:250px;padding:6px 12px 6px 6px;border:1px solid rgba(255,46,154,.45);border-radius:16px 16px 16px 4px;background:rgba(255,255,255,.08);color:#fff;font:inherit;text-align:left;cursor:pointer}
.sbo-video-v{position:relative;flex:none;width:54px;height:72px;border-radius:10px;overflow:hidden;background:#2a1a20 center/cover no-repeat}
.sbo-video-v img{position:absolute;left:9px;top:14px;width:36px;height:36px;border-radius:50%;object-fit:cover;object-position:50% 14%;box-shadow:0 0 0 2px #fff}
.sbo-video-v i{position:absolute;left:0;right:0;bottom:3px;text-align:center;font-style:normal;font-size:12px}
.sbo-video b{display:block;font-size:13px}
.sbo-video small{font-size:11px;color:#c9b8bd}
.sbo-tele-carte{display:flex;align-items:center;gap:10px;max-width:250px;padding:6px 12px 6px 6px;border:1px solid rgba(255,207,138,.4);border-radius:16px;background:rgba(255,255,255,.06);color:#fff;font:inherit;text-align:left;cursor:pointer}
.sbo-tele-carte img{flex:none;width:72px;height:44px;border-radius:8px;object-fit:cover}
.sbo-tele-carte b{display:block;font-size:12.5px;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.sbo-tele-carte small{color:#ffcf8a;font-size:11px;font-weight:700}
.sbo-grand{position:fixed;inset:0;z-index:63;display:grid;place-items:center;background:rgba(0,0,0,.92)}
.sbo-grand video{max-width:100%;max-height:100%}
.sbo-grand iframe{width:100%;aspect-ratio:16/9;border:0}
.sbo-x{position:absolute;right:12px;top:max(12px,env(safe-area-inset-top));z-index:2;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.15);color:#fff;font-size:18px;cursor:pointer}
.sbo-feuille{max-height:min(62vh,520px);overflow-y:auto;margin:0 0 8px;padding:12px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:#1c1015;animation:sbo-monte .25s ease-out}
.sbo-feuille-t{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.sbo-feuille-t b{font-size:15px}
.sbo-feuille-t button{width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:#fff;cursor:pointer}
.sbo-apercu{display:flex;justify-content:center;margin:2px 0 10px}
.sbo-rub{display:block;margin:10px 0 6px;color:#b9a6ac;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase}
.sbo-puces{display:flex;flex-wrap:wrap;gap:6px}
.sbo-puces button{min-height:36px;padding:0 12px;border:1px solid rgba(255,255,255,.18);border-radius:18px;background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer}
.sbo-champ{width:100%;height:44px;margin-top:10px;box-sizing:border-box;padding:0 14px;border:1px solid rgba(255,255,255,.15);border-radius:22px;background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:16px}
.sbo-tetes{display:flex;justify-content:space-between;gap:4px;margin-top:10px}
.sbo-tetes button{flex:1;min-height:44px;border:1.5px solid rgba(255,255,255,.14);border-radius:12px;background:rgba(255,255,255,.05);font-size:20px;cursor:pointer}
.sbo-tetes button.choisie{border-color:#FF2E9A;background:rgba(255,46,154,.2)}
.sbo-go{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:12px;border:0;border-radius:24px;background:linear-gradient(90deg,#FF2E9A,#ff8a3d);color:#fff;font:inherit;font-size:15px;font-weight:800;text-decoration:none;cursor:pointer}
.sbo-go.second{background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.2)}
.sbo-go:disabled{opacity:.5;cursor:default}
.sbo-doux{margin:4px 0;color:#c9b8bd;font-size:13px}
.sbo-miennes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.sbo-miennes button{position:relative;padding:0;border:0;border-radius:10px;overflow:hidden;background:#2a1a20;cursor:pointer}
.sbo-miennes span{display:block;aspect-ratio:3/4;background:#2a1a20 center/cover no-repeat}
.sbo-miennes small{position:absolute;right:4px;bottom:3px;padding:1px 5px;border-radius:6px;background:rgba(0,0,0,.6);color:#fff;font-size:10px}
.sbo-jour{display:flex;flex-direction:column;gap:6px}
.sbo-jour button{display:flex;align-items:center;gap:10px;min-height:48px;padding:4px;border:0;border-radius:12px;background:rgba(255,255,255,.05);color:#fff;font:inherit;font-size:12.5px;text-align:left;cursor:pointer}
.sbo-jour img{flex:none;width:72px;height:44px;border-radius:8px;object-fit:cover}
.sbo-cache{position:absolute;left:-9999px}
@keyframes sbo-onde{from{transform:scaleY(.5)}to{transform:scaleY(1)}}
@keyframes sbo-monte{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.sbo-vocal.joue span b,.sbo-feuille{animation:none}}
`;
