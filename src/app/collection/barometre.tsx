"use client";

/**
 * 🌡️ TON BAROMÈTRE CLIKME, en haut de Mes groupes (lot L4 ; `docs/univers/suite.md`, section 0.1 ; maquette validée
 * https://claude.ai/artifact/Wy6hjyqGX2Hsjh5t3Qx7xz, la planche « Barometre »).
 *
 * « La chaleur révèle les visages » : ma figurine au centre, son anneau rose qui respire ; autour, la foule floue qui
 * pulse ; à côté de moi, quatre places « ? ». Une figurine qui chauffe quitte la foule (floue, un liseré orange), prend
 * une place (« Qui est-ce ? », son visage se devine), puis le flou tombe (son prénom, une flamme). Jamais de chiffre ni de
 * jauge ; jamais personne de « froid ». Quatre brûlantes : « 🔥 Ta bande ».
 *
 * 🪑 (8 décembre 2026, Mes bandes, `docs/univers/mes-bandes.md`) il devient « Tes futurs potes », une des trois grandes
 * cartes : quatre places côte à côte, de la plus loin (floue, grise) à la plus proche (nette, son prénom) ; plus de foule,
 * plus de jauge ni de mot de chaleur. Ce sont leurs propres places : ils ne prennent plus celle d'un pote IA.
 *
 * Le serveur ne donne ni le prénom ni le visage de qui est encore flou (`bande-serveur.ts`). Pour voir les quatre temps
 * sans attendre que ça chauffe : `/collection?apercu-bande=0` (à 4) `#groupes` — les figurines de la démo de la bienvenue.
 */
import { useContext, useEffect, useState } from "react";
import { OngletVisible } from "./guide";
import { PHRASES_BAROMETRE as PB, appelDuBarometre, type BandeVue, type BarometreVue, type FigurineBarometre, type Niveau } from "@/lib/direct/bande";
import { PropositionBande } from "./bande-proposition";
import { SalonBande } from "./salon-bande";
import { STYLES_CARTES } from "./table-bande";

const ROUTE = "/api/direct/mes-groupes?barometre=1";
/** l'étape de l'écran (de 0, rien encore, à 4, la bande) : elle règle le fond, la foule, la pastille */
function etapeDe(places: readonly { niveau: Niveau }[]): number {
  const n3 = places.filter((p) => p.niveau === 3).length;
  if (n3 >= 4) return 4;
  if (n3 > 0) return 3;
  if (places.some((p) => p.niveau === 2)) return 2;
  if (places.length) return 1;
  return 0;
}
/** 👀 L'aperçu des quatre temps (`?apercu-bande=0..4`), avec les figurines de la démo de la bienvenue. */
function apercu(etape: number, tetes: string[], moi: string | null): BarometreVue {
  const NIV: Niveau[][] = [[], [1], [2, 1, 1], [3, 2, 2, 1], [3, 3, 3, 3]];
  const noms = ["Fabiano", "Aurélia", "Kilian", "Teddy"];
  const places: FigurineBarometre[] = (NIV[etape] ?? []).map((n, i) => ({ k: `a${i}`, niveau: n, ...(n >= 1 ? { figurine: tetes[i] ?? null } : {}), ...(n === 3 ? { prenom: noms[i] } : {}) }));
  const EVT = ["", "😂 Une figurine a ri au même moment que toi", "⚔️ Un duel avec une figurine", "⚔️ Ton duel avec Fabiano", PB.brulantEvt];
  const SEM = [[], ["😂 Une figurine a ri au même moment que toi", "❤️ Une figurine a soutenu ton avis"], ["⚔️ Un duel avec une figurine", "🎬 Un épisode à deux"], ["⚔️ Ton duel avec Fabiano", "❤️ Aurélia a soutenu ton avis"], []];
  const maintenant = Date.now();
  return {
    moi: { prenom: PB.toi, figurine: moi },
    places,
    foule: 20,
    temperature: etape === 4 ? "brulant" : etape >= 2 ? "chauffe" : "demarre",
    ...(EVT[etape] ? { dernier: { texte: EVT[etape], quand: maintenant } } : {}),
    semaine: (SEM[etape] ?? []).map((texte, i) => ({ texte, quand: maintenant - i * 86_400_000 })),
    ...(etape === 4
      ? {
          bande: {
            id: "bapercu",
            membres: [
              ...places.slice(0, 2).map((p, i) => ({ q: `a${i}`, prenom: p.prenom ?? "", figurine: p.figurine ?? null, oui: i === 0 })),
              { q: "moi", prenom: PB.toi, figurine: moi, oui: false, moi: true as const },
              ...places.slice(2).map((p, i) => ({ q: `a${i + 2}`, prenom: p.prenom ?? "", figurine: p.figurine ?? null, oui: i === 0 })),
            ],
            passion: "humour",
            partages: ["⚔️ Ton duel avec Fabiano", "😂 Des fous rires avec Teddy", "🎬 Un épisode avec Kilian", "❤️ Aurélia a soutenu ton avis"],
            oui: false,
            ouvert: true,
          },
        }
      : {}),
  };
}

export function Barometre() {
  const visible = useContext(OngletVisible);
  const [v, setV] = useState<BarometreVue | null>(null);
  const [voirBande, setVoirBande] = useState(false);
  const [estApercu, setEstApercu] = useState(false);
  const [salon, setSalon] = useState(false);
  const onSalon = () => {
    setVoirBande(false);
    setSalon(true);
  };
  const quitter = async (b: BandeVue) => {
    if (!estApercu) await fetch("/api/direct/mes-groupes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "bande", bande: b.id, reponse: "quitter" }) }).catch(() => null);
    setSalon(false);
    setV((x) => (x ? { ...x, bande: undefined, places: [], temperature: "demarre" } : x));
  };

  useEffect(() => {
    if (!visible) return;
    const ap = new URLSearchParams(window.location.search).get("apercu-bande");
    if (ap !== null) {
      const etape = Math.max(0, Math.min(4, Number(ap) || 0));
      void Promise.resolve().then(() => setEstApercu(true));
      void fetch("/api/direct/bienvenue-demo")
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { demo?: { figurines?: { tete: string; moi: boolean }[] } } | null) => {
          const f = j?.demo?.figurines ?? [];
          const autres = f.filter((x) => !x.moi).map((x) => x.tete);
          setV(apercu(etape, autres, f.find((x) => x.moi)?.tete ?? autres[4] ?? null));
        })
        .catch(() => setV(apercu(etape, [], null)));
      return;
    }
    let fini = false;
    void fetch(ROUTE, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { barometre?: BarometreVue } | null) => {
        if (fini || !j?.barometre) return;
        setV(j.barometre);
        // ↩ (retour du studio, la vidéo filmée pour la bande) `?salon-bande=1` : le salon se rouvre
        if (j.barometre.bande?.oui && new URLSearchParams(window.location.search).has("salon-bande")) setSalon(true);
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [visible]);

  if (!v) return null;

  const onBande = v.bande ? () => setVoirBande(true) : undefined;
  const e = etapeDe(v.places);
  const brulant = e === 4;
  const appel = appelDuBarometre(v.places);
  // 🪑 (Mes bandes, 8 décembre 2026, la maquette « Tes futurs potes ») quatre places, de la plus loin à la plus proche :
  // floue et grise au loin, le visage se devine à « Qui est-ce ? », nette avec son prénom tout près
  const quatre = [...v.places].sort((a, b) => a.niveau - b.niveau);
  while (quatre.length < 4) quatre.unshift({ k: `vide${quatre.length}`, niveau: 0 });

  return (
    <section className="mb-carte bmt bmt-carte" aria-label={PB.titre} data-barometre={v.temperature}>
      <div className="mb-carte-tete">
        <h2>{PB.titre}</h2>
      </div>
      <p className="mb-carte-sous">{PB.sous}</p>
      <div className="bmt-scene">
        <span className={`bmt-halo${brulant ? " chaud" : ""}`} aria-hidden="true" />
        {quatre.slice(0, 4).map((p, i) => (
          <span key={p.k} className={`bmt-fp bmt-fp-${i} n${p.niveau}`} data-niveau={p.niveau}>
            {p.figurine ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.figurine} alt={p.niveau === 3 && p.prenom ? p.prenom : PB.floue} draggable={false} />
            ) : (
              <i aria-label={PB.floue} />
            )}
            <span className="bmt-fp-n">{p.niveau === 3 ? `${p.prenom ?? ""} 🔥` : p.k.startsWith("vide") ? "?" : PB.niveaux[p.niveau]}</span>
          </span>
        ))}
        <span className="bmt-moi-pt">
          {v.moi.figurine ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.moi.figurine} alt="" />
          ) : null}
          {PB.toi}
        </span>
      </div>

      <div className="bmt-puces">
        <i>{brulant ? PB.brulantEvt : (v.dernier?.texte ?? PB.debut)}</i>
        {!brulant && (v.semaine.length ? v.semaine.map((x) => x.texte) : PB.ceQuiFaitListe).slice(0, 2).map((t) => (
          <i key={t}>{t}</i>
        ))}
      </div>

      {brulant && (
        <div className="bmt-bande" data-ta-bande>
          <span className="bmt-pile" aria-hidden="true">
            {[v.moi.figurine, ...v.places.map((p) => p.figurine ?? null)].map((src, i) =>
              src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" />
              ) : (
                <i key={i} />
              ),
            )}
          </span>
          <span className="bmt-bande-t">
            <b>{PB.bande}</b>
            <span>{v.places.map((p) => p.prenom).filter(Boolean).join(", ")}</span>
          </span>
          {onBande && (
            <button type="button" className="bmt-voir" onClick={onBande}>
              {PB.voir}
            </button>
          )}
        </div>
      )}

      {v.bande?.oui && v.bande.ouvert ? (
        <button type="button" className="bmt-cta chaud" onClick={onSalon}>
          {PB.salon}
        </button>
      ) : brulant && onBande ? (
        <button type="button" className={`bmt-cta chaud`} onClick={onBande}>
          {appel.cta}
        </button>
      ) : (
        <a className={`bmt-cta${brulant ? " chaud" : ""}`} href={PB.ctaFil}>
          {appel.cta}
        </a>
      )}
      <p className="bmt-cta-sous">{v.bande?.oui ? "" : appel.sous}</p>
      {voirBande && v.bande && (
        <PropositionBande
          bande={v.bande}
          apercu={estApercu}
          onFermer={() => setVoirBande(false)}
          onChange={(b) => {
            setV((x) => (x ? (b ? { ...x, bande: b } : { ...x, bande: undefined, places: [], temperature: "demarre" }) : x));
            if (!b) setVoirBande(false);
          }}
          onSalon={onSalon}
        />
      )}
      {salon && v.bande && <SalonBande bande={v.bande} apercu={estApercu} onFermer={() => setSalon(false)} onQuitter={() => void quitter(v.bande!)} />}
      <style>{STYLES_CARTES + STYLES_BAROMETRE + STYLES_FUTURS_POTES}</style>
    </section>
  );
}

/** 🪑 (Mes bandes) la scène des futurs potes, en grand : la maquette du 8 décembre 2026. */
const STYLES_FUTURS_POTES = `
.bmt-carte{margin:0 16px 16px;border-radius:26px;background:linear-gradient(160deg,#3a2540,#1b1734 65%);border-color:rgba(255,255,255,.08)}
.bmt-scene{position:relative;height:230px;margin-top:6px;overflow:hidden;background:radial-gradient(300px 160px at 50% 110%,rgba(255,179,71,.2),transparent 70%),linear-gradient(#1b1734,#211a3c)}
.bmt-halo{position:absolute;left:50%;bottom:-40px;width:150px;height:150px;margin-left:-75px;border-radius:50%;background:radial-gradient(rgba(255,179,71,.35),transparent 65%);animation:bmt-halo 3s ease-in-out infinite}
.bmt-halo.chaud{width:260px;height:260px;margin-left:-130px;bottom:-90px;background:radial-gradient(rgba(255,46,90,.45),transparent 65%)}
.bmt-fp{position:absolute;text-align:center;transition:all 1.2s cubic-bezier(.3,.8,.3,1)}
.bmt-fp img,.bmt-fp i{display:block;margin:0 auto;-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent);transition:filter 1.2s,height 1.2s}
.bmt-fp img{height:var(--h);max-width:none}
.bmt-fp i{width:calc(var(--h) * .72);height:var(--h);background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.4) 0 22%,transparent 23%),radial-gradient(ellipse at 50% 100%,rgba(255,255,255,.35) 0 45%,transparent 46%)}
.bmt-fp-n{display:block;margin-top:3px;color:#b4acd6;font-size:12px;white-space:nowrap}
.bmt-fp-0{left:6%;top:34px}.bmt-fp-1{left:27%;top:52px}.bmt-fp-2{right:27%;top:40px}.bmt-fp-3{right:4%;top:24px}
.bmt-fp.n0{--h:70px}.bmt-fp.n0 img{filter:blur(7px) grayscale(1) brightness(.7)}
.bmt-fp.n1{--h:92px}.bmt-fp.n1 img{filter:blur(4px) grayscale(.8) brightness(.8)}
.bmt-fp i{filter:blur(2.5px);animation:bmt-halo 3.4s ease-in-out infinite}
.bmt-fp-1 i{animation-delay:-.9s}.bmt-fp-2 i{animation-delay:-1.8s}.bmt-fp-3 i{animation-delay:-2.6s}
.bmt-fp.n2{--h:112px}.bmt-fp.n2 img{filter:blur(1.6px) grayscale(.3)}
.bmt-fp.n2 .bmt-fp-n{color:#ffb347;font-weight:700}
.bmt-fp.n3{--h:136px}.bmt-fp.n3 img{animation:bmt-balance 3s ease-in-out infinite}
.bmt-fp.n3 .bmt-fp-n{color:#fff;font-weight:700}
.bmt-moi-pt{position:absolute;left:50%;bottom:8px;display:flex;align-items:center;gap:6px;transform:translateX(-50%);color:#ffb347;font-size:12px;font-weight:700}
.bmt-moi-pt img{width:26px;height:26px;border-radius:50%;object-fit:cover;object-position:50% 14%;box-shadow:0 0 0 2px #ffb347,0 0 14px rgba(255,179,71,.6)}
.bmt-puces{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 4px}
.bmt-puces i{font-style:normal;font-size:12.5px;color:#b4acd6;background:rgba(255,255,255,.05);border-radius:99px;padding:4px 10px}
.bmt-carte .bmt-cta{border-radius:16px;background:rgba(255,255,255,.07);box-shadow:none;font-weight:700}
.bmt-carte .bmt-cta.chaud{background:linear-gradient(90deg,#ff2e5a,#ff8a3d)}
@keyframes bmt-halo{50%{transform:scale(1.15);opacity:.7}}
@keyframes bmt-balance{50%{transform:translateY(-5px) rotate(-2deg)}}
@media (prefers-reduced-motion:reduce){.bmt-halo,.bmt-fp img{animation:none}}
`;

export const STYLES_BAROMETRE = `
.bmt{position:relative;margin:0 16px;border:1px solid rgba(255,255,255,.1);border-radius:22px;background:rgba(28,16,20,.85);color:#fff;overflow:hidden;transition:border-color 1.2s}
.bmt-tete{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:14px 14px 0}
.bmt-titre{font-size:15px;font-weight:800;white-space:nowrap}
.bmt-sous{margin-top:2px;font-size:12px;color:#c9b8bd}
.bmt-petit .bmt-tete{align-items:center;padding:12px 14px}
.bmt-petit .bmt-sous{white-space:normal}
.bmt-deplier{flex:none;padding:7px 13px;border:1px solid rgba(255,255,255,.18);border-radius:16px;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:12.5px;font-weight:800}
.bmt-temp{flex:none;padding:5px 9px;border:1px solid;border-radius:16px;font-size:11.5px;font-weight:800;white-space:nowrap;transition:all 1s}
.bmt-arene{position:relative;width:100%;aspect-ratio:358/318;margin-top:6px;overflow:hidden;transition:background 1.2s}
.bmt-foule{position:absolute;inset:0;transition:opacity 1.2s}
.bmt-foule span{position:absolute;border-radius:50%;animation:bmt-pulse 3s ease-in-out infinite}
.bmt-anneau{position:absolute;left:50%;top:52.2%;width:84%;aspect-ratio:1;border:2px solid #ff2e5a;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 40px -6px rgba(255,46,90,.9),inset 0 0 40px -10px rgba(255,46,90,.6)}
.bmt-onde{position:absolute;left:50%;top:52.2%;width:61%;aspect-ratio:1;border:3px solid #ffb35a;border-radius:50%;animation:bmt-onde 1.6s ease-out infinite}
.bmt-place{position:absolute;display:grid;place-items:center;width:56px;height:56px;margin:-28px 0 0 -28px;border:2px dashed rgba(255,255,255,.28);border-radius:50%;color:rgba(255,255,255,.45);font-size:18px;font-weight:800;transition:opacity 1s}
.bmt-rayon{position:absolute;left:50%;top:52.2%;margin-top:-2px;border-radius:4px;transform-origin:0 50%;transition:width 1.4s cubic-bezier(.3,.8,.3,1),transform 1.4s,opacity 1.2s,background 1.2s}
.bmt-moi{position:absolute;left:50%;top:52.2%;width:88px;height:88px;margin:-44px 0 0 -44px;border-radius:50%;overflow:hidden;background:#3a2430;animation:bmt-glow 2.2s ease-in-out infinite}
.bmt-moi img{width:100%;height:100%;object-fit:cover;object-position:50% 14%}
.bmt-moi b{display:grid;place-items:center;height:100%;font-size:40px}
.bmt-qui{position:absolute;width:0;height:0;transition:left 1.4s cubic-bezier(.3,.8,.3,1),top 1.4s cubic-bezier(.3,.8,.3,1)}
.bmt-fig{position:absolute;left:0;top:0;transform:translate(-50%,-50%);border-radius:50%;overflow:hidden;background:#3a2430;transition:width 1.4s,height 1.4s,filter 1.4s,box-shadow 1.4s}
.bmt-fig img{width:100%;height:100%;object-fit:cover;object-position:50% 14%;transform:scale(1.14)}
.bmt-fig i{display:block;width:100%;height:100%;background:radial-gradient(circle at 50% 36%,#9a8a90 0 26%,transparent 28%),radial-gradient(circle at 50% 112%,#8a7a80 0 46%,transparent 48%),#3a2c32}
.bmt-nom{position:absolute;left:0;transform:translateX(-50%);white-space:nowrap;color:#ffb98a;font-size:12px;font-weight:800;text-shadow:0 1px 4px #000;transition:top 1.4s,color 1s}
.bmt-nom.net{color:#fff}
.bmt-flamme{position:absolute;font-size:16px;animation:bmt-flam 1.2s ease-in-out infinite}
.bmt-evt{position:absolute;left:0;right:0;top:10px;display:flex;justify-content:center;padding:0 8px}
.bmt-evt span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:7px 13px;border:1.5px solid;border-radius:18px;background:rgba(20,10,14,.82);box-shadow:0 6px 20px rgba(0,0,0,.4);font-size:12.5px;font-weight:800;animation:bmt-in .6s ease-out}
.bmt-liste{padding:10px 14px 4px}
.bmt-rub{color:#b9a6ac;font-size:11px;font-weight:800;letter-spacing:.6px;text-transform:uppercase}
.bmt-ligne{margin-top:7px;font-size:13px;font-weight:600}
.bmt-bande{display:flex;align-items:center;gap:10px;margin:10px 12px 4px;padding:10px 12px;border:2px solid #ff2e5a;border-radius:16px;background:linear-gradient(120deg,rgba(255,46,90,.22),rgba(255,140,60,.12));animation:bmt-in .7s ease-out}
.bmt-pile{display:flex;flex:none}
.bmt-pile img,.bmt-pile i{width:30px;height:30px;margin-left:-9px;border:2px solid #1c1014;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a2430}
.bmt-pile img:first-child,.bmt-pile i:first-child{margin-left:0}
.bmt-bande-t{flex:1;min-width:0}
.bmt-bande-t b{display:block;font-size:14px}
.bmt-bande-t span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e9d6db;font-size:11.5px}
.bmt-voir{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:16px;background:#ff2e5a;color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.bmt-cta{display:flex;align-items:center;justify-content:center;width:calc(100% - 24px);min-height:48px;margin:10px 12px 0;border:0;border-radius:24px;background:linear-gradient(90deg,#FF2E9A,#a142ff);box-shadow:0 8px 24px rgba(255,46,154,.3);color:#fff;font:inherit;font-size:15px;font-weight:800;text-decoration:none;cursor:pointer}
.bmt-cta.chaud{background:linear-gradient(90deg,#ff2e5a,#ff8a3d)}
.bmt-cta-sous{margin:6px 14px 12px;text-align:center;color:#c9b8bd;font-size:12px}
@keyframes bmt-pulse{0%,100%{transform:scale(1);opacity:.4}50%{transform:scale(1.15);opacity:.85}}
@keyframes bmt-onde{from{transform:translate(-50%,-50%) scale(.5);opacity:.9}to{transform:translate(-50%,-50%) scale(1.9);opacity:0}}
@keyframes bmt-glow{0%,100%{box-shadow:0 0 0 4px #FF2E9A,0 0 26px rgba(255,46,154,.55)}50%{box-shadow:0 0 0 4px #FF2E9A,0 0 46px rgba(255,46,154,.95)}}
@keyframes bmt-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes bmt-flam{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.15)}}
@media (prefers-reduced-motion:reduce){.bmt *{animation:none!important;transition:none!important}}
`;
