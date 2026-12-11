"use client";

/**
 * 🛍️ LA BOUTIQUE DE TA FIGURINE — LA VITRINE (lot B1, `docs/univers/boutique.md`, maquette validée
 * https://claude.ai/artifact/4JwfE6EgXWwVhxpxRG2Bts).
 *
 * En haut, le « 🔥 drop de la semaine » en grand (le rush du pack, détouré sur sa couleur, le prix en tampon) ; dessous,
 * les packs qui bougent tous ; la carte or « ✨ Sur mesure » (sa transformation en aperçu ; la commande vient avec B4).
 * Toucher un pack ouvre sa fiche : son rush en grand, ses 12 rushes, « JE LE VEUX · 10 € » → Stripe Checkout. Au retour
 * (`?pack=…&session=…`), le paiement est vérifié auprès de Stripe et l'achat noté.
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { PACKS_EN_VITRINE, PHRASES_BOUTIQUE as P, PRIX_PACK, PRIX_SUR_MESURE, SUR_MESURE, dropDeLaSemaine, packDe, prixEnEuros, type Pack } from "@/lib/direct/boutique";

type Etat = { vente: boolean; achetes: string[]; sansFigurine?: boolean };
const fondDe = (p: Pack) => `radial-gradient(circle at 50% 72%, ${p.couleurs[0]}, ${p.couleurs[1]} 75%)`;
const FOND_OR = "radial-gradient(circle at 50% 70%, #ffdf7a, #ffb02e 45%, #a35a00)";

async function appel(corps?: object): Promise<Record<string, unknown>> {
  try {
    const r = await fetch("/api/direct/boutique", corps ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) } : { cache: "no-store" });
    return ((await r.json().catch(() => ({}))) as Record<string, unknown>) ?? {};
  } catch {
    return { error: "Pas de réseau : réessaie dans un instant." };
  }
}

export function Vitrine({ pack: packDuRetour = "", session = "" }: { pack?: string; session?: string }) {
  const [etat, setEtat] = useState<Etat>({ vente: false, achetes: [] });
  const [fiche, setFiche] = useState<Pack | null>(() => packDe(packDuRetour));
  const [surMesure, setSurMesure] = useState(false);
  const [message, setMessage] = useState<{ texte: string; bon?: boolean } | null>(() => (packDe(packDuRetour) && session ? { texte: P.verifie } : null));
  const [envoi, setEnvoi] = useState(false);
  const drop = dropDeLaSemaine();

  useEffect(() => {
    const pack = packDe(packDuRetour);
    void appel().then((e) => setEtat({ vente: Boolean(e.vente), achetes: Array.isArray(e.achetes) ? (e.achetes as string[]) : [], sansFigurine: Boolean(e.sansFigurine) }));
    if (pack && session) {
      void appel({ action: "verifier", pack: pack.cle, session }).then((r) => {
        if (r.ok) {
          setEtat((e) => ({ ...e, achetes: Array.isArray(r.achetes) ? (r.achetes as string[]) : [...e.achetes, pack.cle] }));
          setMessage({ texte: P.merci(pack), bon: true });
        } else setMessage({ texte: r.pasPaye ? P.pasPaye : String(r.error ?? P.pasPaye) });
        window.history.replaceState(null, "", `/collection/boutique?pack=${pack.cle}`);
      });
    }
  }, [packDuRetour, session]);

  const payer = useCallback(async (p: Pack) => {
    setEnvoi(true);
    setMessage({ texte: P.enRoute });
    const r = await appel({ action: "payer", pack: p.cle });
    if (typeof r.url === "string" && /^https:\/\//.test(r.url)) {
      window.location.href = r.url;
      return;
    }
    setEnvoi(false);
    setMessage({ texte: String(r.error ?? P.venteFermee) });
  }, []);

  const ouvrir = (p: Pack) => {
    setMessage(null);
    setFiche(p);
    window.scrollTo({ top: 0 });
  };
  const aToi = (p: Pack) => etat.achetes.includes(p.cle);

  if (surMesure) return <SurMesure onRetour={() => setSurMesure(false)} />;

  if (fiche) {
    const deja = aToi(fiche);
    return (
      <main className="bq" data-fiche={fiche.cle}>
        <header className="bq-haut">
          <button type="button" className="bq-retour" onClick={() => { setFiche(null); setMessage(null); window.history.replaceState(null, "", "/collection/boutique"); }}>‹</button>
          <h1>{P.ficheTitre(fiche)}</h1>
          <span className="bq-pill">{deja ? P.aToi : `${prixEnEuros(PRIX_PACK)} · à vie`}</span>
        </header>
        <div className="bq-fiche-video" style={{ background: fondDe(fiche) }}>
          <RushEnBoucle r={{ video: fiche.apercu, vert: true }} fond="transparent" className="bq-fig" />
        </div>
        <p className="bq-note">{P.apercu}</p>
        <h2 className="bq-lab">{P.ficheListe}</h2>
        <ul className="bq-chips">
          {fiche.rushes.map((r) => (
            <li key={r.cle}>
              {r.e} {r.nom}
            </li>
          ))}
        </ul>
        {message && (
          <p className={`bq-message${message.bon ? " bon" : ""}`} role="status" data-message>
            {message.texte}
          </p>
        )}
        {deja ? (
          <SesRushes pack={fiche} />
        ) : etat.vente ? (
          <button type="button" className="bq-acheter" disabled={envoi || etat.sansFigurine} onClick={() => void payer(fiche)} data-acheter>
            {P.jeLeVeux(prixEnEuros(PRIX_PACK))}
          </button>
        ) : (
          <p className="bq-deja" data-vente-fermee>{P.venteFermee}</p>
        )}
        <p className="bq-note">{P.ficheNote}</p>
        <p className="bq-note">{P.paiement}</p>
        <style>{STYLES}</style>
      </main>
    );
  }

  return (
    <main className="bq" data-vitrine>
      <header className="bq-haut">
        <Link href="/collection#maison" className="bq-retour" aria-label="Retour">‹</Link>
        <h1>{P.titre}</h1>
        <span className="bq-pill rose">{P.drop}</span>
      </header>
      {message && (
        <p className={`bq-message${message.bon ? " bon" : ""}`} role="status">
          {message.texte}
        </p>
      )}
      <button type="button" className="bq-hero" style={{ background: fondDe(drop) }} onClick={() => ouvrir(drop)} data-drop={drop.cle}>
        <RushEnBoucle r={{ video: drop.apercu, vert: true }} fond="transparent" className="bq-fig" />
        <span className="bq-hero-titre">
          {drop.nom}
          <small>12 rushes · {drop.accroche}</small>
        </span>
        <span className="bq-tampon">
          {aToi(drop) ? "✓" : prixEnEuros(PRIX_PACK)}
          <small>{aToi(drop) ? "À TOI" : P.aVie}</small>
        </span>
      </button>

      <h2 className="bq-lab">
        <b>{P.packs}</b>
        <span>{P.douze}</span>
      </h2>
      <div className="bq-rail">
        {PACKS_EN_VITRINE.filter((p) => p.cle !== drop.cle).map((p) => (
          <button key={p.cle} type="button" className="bq-pack" style={{ background: fondDe(p) }} onClick={() => ouvrir(p)} data-pack={p.cle}>
            <RushEnBoucle r={{ video: p.apercu, vert: true }} fond="transparent" className="bq-fig" />
            <b>{p.nom}</b>
            <span className="bq-prix">{aToi(p) ? P.aToi : prixEnEuros(PRIX_PACK)}</span>
            <small>{p.accroche}</small>
          </button>
        ))}
      </div>

      <button type="button" className="bq-vip" onClick={() => setSurMesure(true)} data-sur-mesure>
        <span>
          <span className="bq-pill or">✨ SUR MESURE · {prixEnEuros(PRIX_SUR_MESURE)}</span>
          <b>{P.surMesureTitre}</b>
          <small>{P.surMesureTexte}</small>
        </span>
        <RushEnBoucle r={{ video: SUR_MESURE.apercuCarte, vert: true }} fond="transparent" className="bq-vip-fig" />
      </button>
      <p className="bq-note">{P.offerts}</p>
      <style>{STYLES}</style>
    </main>
  );
}

/**
 * 🎬 (lot B2) « Ça tourne ! » : ses 12 rushes du pack, un par un. Tant qu'il en manque, on redemande toutes les
 * 15 secondes (et la fabrique avance d'un cran à chaque fois, côté serveur).
 */
type RushVu = { cle: string; video?: string; debut?: number; fin?: number; vert?: true };
function SesRushes({ pack }: { pack: Pack }) {
  const [rushes, setRushes] = useState<RushVu[] | null>(null);
  useEffect(() => {
    let fini = false;
    let t = 0;
    const lire = async () => {
      try {
        const r = await fetch(`/api/direct/boutique?pack=${encodeURIComponent(pack.cle)}`, { cache: "no-store" });
        const j = (await r.json()) as { etat?: { rushes?: RushVu[]; faits?: number; total?: number } };
        if (fini) return;
        const l = Array.isArray(j.etat?.rushes) ? j.etat.rushes : null;
        if (l) setRushes(l);
        if (!l || l.some((x) => !x.video)) t = window.setTimeout(lire, 15_000);
      } catch {
        if (!fini) t = window.setTimeout(lire, 15_000);
      }
    };
    void lire();
    return () => {
      fini = true;
      window.clearTimeout(t);
    };
  }, [pack.cle]);
  const faits = rushes?.filter((r) => r.video).length ?? 0;
  const prets = rushes !== null && faits === pack.rushes.length;
  return (
    <section className="bq-tourne" data-ses-rushes={faits}>
      <h2 className="bq-lab">
        <b>{prets ? P.prets : P.caTourne}</b>
        <span>{P.compte(faits, pack.rushes.length)}</span>
      </h2>
      <div className="bq-barre">
        <i style={{ width: `${(faits / pack.rushes.length) * 100}%` }} />
      </div>
      <div className="bq-douze">
        {pack.rushes.map((r) => {
          const v = rushes?.find((x) => x.cle === r.cle);
          return (
            <span key={r.cle} className={v?.video ? "fait" : "attend"}>
              {v?.video && <RushEnBoucle r={{ video: v.video, debut: v.debut, fin: v.fin, vert: v.vert }} fond={fondDe(pack)} className="bq-plein" />}
              <small>
                {r.e} {r.nom}
              </small>
            </span>
          );
        })}
      </div>
      <p className="bq-note">{prets ? P.pretsNote : P.caTourneNote}</p>
    </section>
  );
}

/** ✨ Le sur mesure : son vœu qui s'écrit, puis la transformation (la commande viendra avec le lot B4). */
function SurMesure({ onRetour }: { onRetour: () => void }) {
  const voeu = "Ma figurine en Père Noël qui danse 🎅";
  const [n, setN] = useState(0);
  const [apres, setApres] = useState(false);
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    if (n >= voeu.length) {
      const t = window.setTimeout(() => {
        setFlash((f) => f + 1);
        window.setTimeout(() => setApres(true), 300);
      }, 700);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setN((x) => x + 1), 55);
    return () => window.clearTimeout(t);
  }, [n, voeu.length]);
  return (
    <main className="bq" data-sur-mesure-ecran>
      <header className="bq-haut">
        <button type="button" className="bq-retour" onClick={onRetour}>‹</button>
        <h1>Sur mesure</h1>
        <span className="bq-pill or">{prixEnEuros(PRIX_SUR_MESURE)}</span>
      </header>
      <p className="bq-voeu">
        {voeu.slice(0, n)}
        <i />
      </p>
      <ul className="bq-idees">
        {SUR_MESURE.idees.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <div className="bq-morph">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SUR_MESURE.apercuAvant} alt="" style={{ opacity: apres ? 0 : 1 }} />
        <span style={{ opacity: apres ? 1 : 0 }}>
          <RushEnBoucle r={{ video: SUR_MESURE.apercuApres, vert: true }} fond="transparent" className="bq-plein" />
        </span>
        <i key={flash} className={flash ? "bq-flash go" : "bq-flash"} />
      </div>
      <button type="button" className="bq-acheter or" onClick={() => { setApres(false); setFlash((f) => f + 1); window.setTimeout(() => setApres(true), 300); }}>
        ✨ Transformer ma figurine
      </button>
      <p className="bq-deja">{P.surMesureBientot}</p>
      <p className="bq-note">✓ Faite rien que pour toi, avec 12 rushes · ✓ Relue avant le tournage · ✓ Remboursée si on ne peut pas la faire</p>
      <style>{STYLES}</style>
    </main>
  );
}

const STYLES = `
.bq{min-height:100dvh;max-width:520px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 14px 40px;background:#0c0710;color:#fff;font-family:var(--font-clikme),Poppins,system-ui,sans-serif}
.bq-haut{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.bq-haut h1{flex:1;margin:0;font-size:26px;font-weight:900;letter-spacing:.01em;text-transform:uppercase}
.bq-retour{all:unset;cursor:pointer;width:44px;height:44px;display:grid;place-items:center;border-radius:14px;background:#ffffff14;font-size:24px;color:#fff;text-decoration:none}
.bq-pill{display:inline-block;font-size:11px;font-weight:800;padding:4px 9px;border-radius:20px;background:#e4ff3a;color:#111;white-space:nowrap}
.bq-pill.rose{background:#ff2d75;color:#fff}.bq-pill.or{background:#ffc93c;color:#111}
.bq-plein{position:absolute!important;inset:0}
.bq-fig{position:absolute!important;left:50%;bottom:0;height:92%;aspect-ratio:9/16;transform:translateX(-50%)}
.bq-hero{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:block;width:100%;aspect-ratio:4/5;border-radius:24px;overflow:hidden}
.bq-hero-titre{position:absolute;left:14px;top:12px;font-size:46px;line-height:.9;font-weight:900;text-transform:uppercase;text-shadow:0 3px 0 #0005}
.bq-hero-titre small{display:block;font-size:12px;font-weight:800;margin-top:8px;text-transform:none}
.bq-tampon{position:absolute;right:12px;bottom:14px;width:84px;height:84px;border-radius:50%;background:#e4ff3a;color:#111;display:grid;place-content:center;text-align:center;font-size:26px;line-height:.9;font-weight:900;transform:rotate(-12deg);box-shadow:0 6px 0 #0006;animation:bq-pulse 1.6s ease-in-out infinite}
.bq-tampon small{font-size:10px;font-weight:800}
.bq-lab{display:flex;justify-content:space-between;align-items:center;margin:18px 0 8px;font-size:12px;font-weight:800;color:#d8bfcb}
.bq-lab b{font-size:22px;color:#fff;text-transform:uppercase}
.bq-rail{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:4px}
.bq-pack{all:unset;box-sizing:border-box;cursor:pointer;flex:none;width:44%;scroll-snap-align:start;position:relative;aspect-ratio:9/14;border-radius:20px;overflow:hidden}
.bq-pack b{position:absolute;left:10px;top:8px;font-size:22px;line-height:.95;font-weight:900;text-transform:uppercase;text-shadow:0 2px 0 #0005}
.bq-prix{position:absolute;right:8px;top:9px;background:#fff;color:#111;font-size:11px;font-weight:800;padding:2px 8px;border-radius:10px}
.bq-pack small{position:absolute;left:8px;right:8px;bottom:8px;font-size:10px;font-weight:800;background:#000a;padding:3px 7px;border-radius:10px}
.bq-vip{all:unset;box-sizing:border-box;cursor:pointer;position:relative;overflow:hidden;display:grid;grid-template-columns:1fr 110px;gap:8px;width:100%;margin-top:18px;padding:14px;border-radius:24px;border:2px solid #ffc93c;background:linear-gradient(135deg,#1c1206,#3a2208 55%,#6b3d06)}
.bq-vip::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,#fff3 50%,transparent 65%);background-size:250% 100%;animation:bq-sh 2.6s linear infinite;pointer-events:none}
.bq-vip b{display:block;margin:6px 0 4px;font-size:26px;line-height:.95;font-weight:900;color:#ffc93c;text-transform:uppercase}
.bq-vip small{font-size:12px;color:#f3e2c4}
.bq-vip-fig{height:150px}
.bq-fiche-video{position:relative;aspect-ratio:1/1;border-radius:24px;overflow:hidden}
.bq-chips{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.bq-chips li{background:#ffffff14;border-radius:20px;padding:6px 11px;font-size:13px;font-weight:600}
.bq-acheter{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;margin-top:14px;border-radius:16px;background:#e4ff3a;color:#111;font-size:16px;font-weight:900}
.bq-acheter.or{background:linear-gradient(90deg,#ffc93c,#ff8a3c)}
.bq-acheter:disabled{opacity:.5;cursor:default}
.bq-acheter:focus-visible,.bq-pack:focus-visible,.bq-hero:focus-visible,.bq-vip:focus-visible{outline:3px solid #e4ff3a;outline-offset:2px}
.bq-deja{margin:14px 0 0;padding:14px;border-radius:16px;background:#ffffff10;text-align:center;font-weight:800}
.bq-message{margin:10px 0;padding:10px 12px;border-radius:14px;background:#ffffff14;font-size:14px;font-weight:700}
.bq-message.bon{background:#e4ff3a;color:#111}
.bq-note{margin:10px 0 0;font-size:12px;color:#bfa2b0;line-height:1.4}
.bq-barre{height:10px;border-radius:8px;background:#ffffff1a;overflow:hidden;margin:0 0 10px}
.bq-barre i{display:block;height:100%;background:linear-gradient(90deg,#ff2d75,#e4ff3a);transition:width .4s}
.bq-douze{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.bq-douze>span{position:relative;aspect-ratio:3/4;border-radius:12px;overflow:hidden;background:#ffffff10}
.bq-douze>span.attend::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffff30 50%,transparent 70%);background-size:200% 100%;animation:bq-sh 1.1s linear infinite}
.bq-douze small{position:absolute;left:3px;right:3px;bottom:3px;z-index:1;padding:2px 3px;border-radius:6px;background:#000b;font-size:9px;font-weight:700;line-height:1.2;text-align:center}
.bq-voeu{margin:0;min-height:56px;padding:12px;border-radius:16px;border:2px solid #ffc93c;background:#ffffff10;font-size:15px}
.bq-voeu i{display:inline-block;width:2px;height:1em;margin-left:1px;vertical-align:-2px;background:#ffc93c;animation:bq-clign .8s step-end infinite}
.bq-idees{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.bq-idees li{font-size:12px;font-weight:700;border:1px solid #ffc93c88;color:#ffc93c;border-radius:20px;padding:4px 10px}
.bq-morph{position:relative;aspect-ratio:4/5;margin-top:12px;border-radius:24px;overflow:hidden;background:${FOND_OR}}
.bq-morph img,.bq-morph>span{position:absolute;inset:6% 0 0 0;width:100%;height:94%;object-fit:contain;transition:opacity .6s}
.bq-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.bq-flash.go{animation:bq-flash .9s ease-out}
@keyframes bq-pulse{50%{transform:rotate(-12deg) scale(1.08)}}
@keyframes bq-sh{to{background-position:-250% 0}}
@keyframes bq-clign{50%{opacity:0}}
@keyframes bq-flash{30%{opacity:.95}to{opacity:0}}
@media (prefers-reduced-motion:reduce){.bq *{animation:none!important;transition:none!important}}
`;
