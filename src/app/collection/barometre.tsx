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
 * Le serveur ne donne ni le prénom ni le visage de qui est encore flou (`bande-serveur.ts`). Pour voir les quatre temps
 * sans attendre que ça chauffe : `/collection?apercu-bande=0` (à 4) `#groupes` — les figurines de la démo de la bienvenue.
 */
import { useContext, useEffect, useMemo, useState } from "react";
import { OngletVisible } from "./guide";
import { PHRASES_BAROMETRE as PB, appelDuBarometre, type BandeVue, type BarometreVue, type FigurineBarometre, type Niveau } from "@/lib/direct/bande";
import { PropositionBande } from "./bande-proposition";
import { SalonBande } from "./salon-bande";

const ROUTE = "/api/direct/mes-groupes?barometre=1";
/** l'arène de la maquette : 358 × 318, ma figurine au centre */
const L = 358;
const H = 318;
const C: readonly [number, number] = [179, 166];
/** les quatre places, et d'où chacune vient (le brouillard, puis elle s'approche, puis sa place) */
const CHEMINS: readonly (readonly [number, number])[][] = [
  [[30, 44], [92, 94], [68, 66]],
  [[326, 58], [268, 92], [290, 66]],
  [[36, 296], [92, 246], [68, 266]],
  [[322, 300], [266, 248], [290, 266]],
];
const TAILLE = [24, 36, 52, 62] as const;
const FILTRE = ["blur(3.5px) grayscale(1) brightness(.55)", "blur(2.6px) grayscale(.8) brightness(.7)", "blur(1.3px) grayscale(.3) brightness(.92)", "none"] as const;
const ANNEAU = ["0 0 0 2px rgba(255,255,255,.1)", "0 0 0 2px rgba(255,170,90,.55), 0 0 14px rgba(255,140,60,.35)", "0 0 0 3px #ff8a3d, 0 0 22px rgba(255,120,40,.65)", "0 0 0 3px #ff2e5a, 0 0 30px rgba(255,46,90,.9)"] as const;
/** l'étape de l'écran (de 0, rien encore, à 4, la bande) : elle règle le fond, la foule, la pastille */
function etapeDe(places: readonly { niveau: Niveau }[]): number {
  const n3 = places.filter((p) => p.niveau === 3).length;
  if (n3 >= 4) return 4;
  if (n3 > 0) return 3;
  if (places.some((p) => p.niveau === 2)) return 2;
  if (places.length) return 1;
  return 0;
}
const FOND_ARENE = [
  "radial-gradient(circle at 50% 50%, #2c2444 0%, #161020 72%)",
  "radial-gradient(circle at 50% 50%, #3a2340 0%, #170e1a 72%)",
  "radial-gradient(circle at 50% 50%, #5a2430 0%, #1b0d12 74%)",
  "radial-gradient(circle at 50% 50%, #7a1f30 0%, #230b11 76%)",
  "radial-gradient(circle at 50% 50%, #a3173a 0%, #3a0a16 80%)",
];
const BORD = ["rgba(255,255,255,.1)", "rgba(255,255,255,.12)", "rgba(255,138,61,.35)", "rgba(255,90,70,.5)", "rgba(255,46,90,.85)"];
const PASTILLE = [
  ["rgba(120,170,255,.12)", "rgba(140,180,255,.45)"],
  ["rgba(120,170,255,.12)", "rgba(140,180,255,.45)"],
  ["rgba(255,120,40,.18)", "#ff8a3d"],
  ["rgba(255,120,40,.22)", "#ff8a3d"],
  ["#ff2e5a", "#ff2e5a"],
];

/** La foule floue : des têtes sans visage, toujours aux mêmes endroits (un hasard réglé). */
function laFoule(n: number) {
  let g = 7;
  const r = () => ((g = (g * 16807) % 2147483647), g / 2147483647);
  const l: { x: number; y: number; d: number; b: string; h: number; du: string; dl: string }[] = [];
  for (let k = 0; k < 80 && l.length < n; k++) {
    const a = r() * Math.PI * 2;
    const dist = 62 + r() * 120;
    const x = C[0] + Math.cos(a) * dist * 1.1;
    const y = C[1] + Math.sin(a) * dist;
    const d = 16 + r() * 14;
    const h = Math.round(r() * 360);
    const b = (1 + r() * 1.5).toFixed(1);
    const du = (2 + r() * 2).toFixed(2);
    const dl = (-r() * 3).toFixed(2);
    if (x < 10 || x > 348 || y < 46 || y > 304) continue;
    l.push({ x: Math.round(x - d / 2), y: Math.round(y - d / 2), d: Math.round(d), b, h, du, dl });
  }
  return l;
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
  const [deplie, setDeplie] = useState(false);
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

  const foule = useMemo(() => laFoule(Math.min(38, 16 + (v?.foule ?? 0))), [v?.foule]);
  if (!v) return null;

  // ❄️ rien encore (aucun geste avec personne, pas de bande) : le baromètre se fait petit, pour laisser voir les soirées
  // proposées tout de suite (et leur vidéo qui se lance) ; « Voir » le déplie
  if (!deplie && !v.bande && !v.foule && v.places.every((p) => p.niveau === 0)) {
    return (
      <section className="bmt bmt-petit" aria-label={PB.titre} data-barometre={v.temperature} data-barometre-petit>
        <div className="bmt-tete">
          <div>
            <div className="bmt-titre">{PB.titre}</div>
            <div className="bmt-sous">{PB.vide}</div>
          </div>
          <button type="button" className="bmt-deplier" onClick={() => setDeplie(true)}>
            {PB.voir}
          </button>
        </div>
        <style>{STYLES_BAROMETRE}</style>
      </section>
    );
  }

  const onBande = v.bande ? () => setVoirBande(true) : undefined;
  const e = etapeDe(v.places);
  const brulant = e === 4;
  const appel = appelDuBarometre(v.places);
  const figs = v.places.map((p, i) => {
    const n = p.niveau;
    const chemin = CHEMINS[i];
    const [x, y] = chemin[Math.min(n, 2)];
    const d = TAILLE[n];
    const dx = x - C[0];
    const dy = y - C[1];
    return { p, n, x, y, d, len: Math.max(0, Math.hypot(dx, dy) - 44), ang: (Math.atan2(dy, dx) * 180) / Math.PI };
  });
  const pct = (x: number, sur: number) => `${((x / sur) * 100).toFixed(2)}%`;

  return (
    <section className="bmt" aria-label={PB.titre} style={{ borderColor: BORD[e] }} data-barometre={v.temperature}>
      <div className="bmt-tete">
        <div>
          <div className="bmt-titre">{PB.titre}</div>
          <div className="bmt-sous">{PB.sous}</div>
        </div>
        <span className="bmt-temp" style={{ background: PASTILLE[e][0], borderColor: PASTILLE[e][1] }}>
          {PB.temperature[v.temperature]}
        </span>
      </div>

      <div className="bmt-arene" style={{ background: FOND_ARENE[e] }}>
        <div className="bmt-foule" style={{ opacity: [1, 0.9, 0.7, 0.45, 0.2][e] }} aria-hidden="true">
          {foule.map((p, i) => (
            <span
              key={i}
              style={{
                left: pct(p.x, L),
                top: pct(p.y, H),
                width: p.d,
                height: p.d,
                filter: `blur(${p.b}px)`,
                background: `radial-gradient(circle at 50% 36%, hsl(${p.h} 25% 62%) 0 26%, transparent 28%), radial-gradient(circle at 50% 112%, hsl(${p.h} 25% 56%) 0 46%, transparent 48%), hsl(${p.h} 22% 24%)`,
                animationDuration: `${p.du}s`,
                animationDelay: `${p.dl}s`,
              }}
            />
          ))}
        </div>

        {brulant && (
          <>
            <span className="bmt-anneau" aria-hidden="true" />
            <span className="bmt-onde" aria-hidden="true" />
          </>
        )}

        {CHEMINS.map((c, i) => (
          <span key={i} className="bmt-place" style={{ left: pct(c[2][0], L), top: pct(c[2][1], H), opacity: (figs[i]?.n ?? 0) < 2 ? 1 : 0 }} aria-hidden="true">
            ?
          </span>
        ))}

        {figs.map((f) => (
          <span
            key={`r${f.p.k}`}
            className="bmt-rayon"
            aria-hidden="true"
            style={{
              height: f.n === 3 ? 6 : 3,
              width: `${((f.len / L) * 100).toFixed(2)}%`,
              transform: `rotate(${f.ang}deg)`,
              background: f.n === 3 ? "linear-gradient(90deg,#FF2E9A,#ff2e5a 60%,#ffb35a)" : "linear-gradient(90deg,rgba(255,140,60,.9),rgba(255,140,60,.2))",
              opacity: [0, 0.3, 0.6, 1][f.n],
            }}
          />
        ))}

        <span className="bmt-moi">
          {v.moi.figurine ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.moi.figurine} alt={PB.toi} />
          ) : (
            <b aria-label={PB.toi}>🙂</b>
          )}
        </span>

        {figs.map((f) => (
          <span key={f.p.k} className="bmt-qui" style={{ left: pct(f.x, L), top: pct(f.y, H) }} data-niveau={f.n}>
            <span className="bmt-fig" style={{ width: f.d, height: f.d, filter: FILTRE[f.n], boxShadow: ANNEAU[f.n] }}>
              {f.p.figurine ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.p.figurine} alt={f.n === 3 && f.p.prenom ? f.p.prenom : PB.floue} draggable={false} />
              ) : (
                <i aria-label={PB.floue} />
              )}
            </span>
            {(f.n === 3 || f.n === 2) && (
              <span className={`bmt-nom${f.n === 3 ? " net" : ""}`} style={{ top: f.d / 2 + 4 }}>
                {f.n === 3 ? (f.p.prenom ?? "") : PB.quiEst}
              </span>
            )}
            {f.n === 3 && (
              <span className="bmt-flamme" style={{ left: f.d / 2 - 10, top: -f.d / 2 - 10 }} aria-hidden="true">
                🔥
              </span>
            )}
          </span>
        ))}

        <span className="bmt-evt">
          <span key={v.dernier?.texte ?? "debut"} style={{ borderColor: e === 0 ? "rgba(120,170,255,.5)" : brulant ? "#ff2e5a" : "#ffb35a" }}>
            {brulant ? PB.brulantEvt : (v.dernier?.texte ?? PB.debut)}
          </span>
        </span>
      </div>

      {!brulant && (
        <div className="bmt-liste">
          <div className="bmt-rub">{v.semaine.length ? PB.semaine : PB.ceQuiFait}</div>
          {(v.semaine.length ? v.semaine.map((x) => x.texte) : PB.ceQuiFaitListe).map((t) => (
            <div key={t} className="bmt-ligne">
              {t}
            </div>
          ))}
        </div>
      )}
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
      <style>{STYLES_BAROMETRE}</style>
    </section>
  );
}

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
