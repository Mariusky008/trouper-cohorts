"use client";
/**
 * ⚔️ LE DUEL ÉCLAIR, À L'ÉCRAN (phase 2, lots D1 et D2 — `src/lib/direct/duel-eclair.ts`, `docs/univers/suite.md`, 2.4 et
 * 2.5 ; maquette du parcours validée le 2 décembre 2026, étapes « Qui lance le duel ? » et « Le duel, sur scène »).
 *
 * - `DuelsDuCamp` : sous « ✓ Ta figurine a rejoint sa tribune », les duels sur ce moment (« ▶ Regarder ») et « ⚔️ Lancer
 *   mon propre duel » ;
 * - `PropositionDuel` : un visage contre un visage, un bouton (« ⚔️ Le défier », « Quelqu'un d'autre »), et le défi ouvert ;
 * - `VoixDuel` : 🎙 ma voix pour mon tour (30 s, lot D3), réécouter ou recommencer.
 * La scène du duel elle-même est dans la salle de la vidéo depuis le 5 décembre 2026 : `duel-distance.tsx` (à distance) et
 * `duel-direct.tsx` (en direct) — elle a remplacé la feuille d'ici (`SceneDuel`).
 */
import { useEffect, useRef, useState } from "react";
import type { CampsVus } from "@/lib/direct/camps";
import { DUEL, PHRASES_DUEL as P, joueAvecDuCanape, type DuelVu, type JoueurDuel } from "@/lib/direct/duel-eclair";

const ROUTE = "/api/direct/fil-videos";
const poster = <T,>(corps: Record<string, unknown>) =>
  fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) })
    .then(async (r) => ({ ok: r.ok, j: ((await r.json().catch(() => ({}))) ?? {}) as T & { error?: string } }))
    .catch(() => ({ ok: false, j: {} as T & { error?: string } }));

function Visage({ src, prenom, taille }: { src: string | null; prenom: string; taille: number }) {
  return (
    <span className="de-visage" style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" draggable={false} /> : <b>{(prenom.trim()[0] ?? "?").toUpperCase()}</b>}
    </span>
  );
}

/** 🤝 (lot E4) La case d'accord de partage, demandée à l'acceptation du duel (jamais cochée d'avance). */
export function CaseAccord({ coche, onChange }: { coche: boolean; onChange: (oui: boolean) => void }) {
  return (
    <label className="de-accord" data-case-accord>
      <input type="checkbox" checked={coche} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {P.accordCase}
        <small>{P.accordSous}</small>
      </span>
    </label>
  );
}

/** Sous l'écran des camps : les duels sur ce moment, et lancer le sien. */
export function DuelsDuCamp({ duels, onRegarder, onLancer }: { duels: DuelVu[]; onRegarder: (id: string) => void; onLancer: () => void }) {
  const enCours = duels.filter((d) => d.etat !== "eteint");
  const premier = enCours.find((d) => d.aMoi) ?? enCours[0];
  const mienEnCours = duels.some((d) => d.a.moi && (d.etat === "attend-b" || d.etat === "attend-a"));
  return (
    <div className="de-du-camp" data-duels-du-camp>
      <style>{STYLES_DUEL}</style>
      {premier && (
        <div className="de-en-cours">
          <b>{P.enCours(enCours.length)}</b>
          <span className="de-en-cours-qui">
            <Visage src={premier.a.figurine} prenom={premier.a.prenom} taille={22} />
            {premier.b && <Visage src={premier.b.figurine} prenom={premier.b.prenom} taille={22} />}
            <small>{premier.b ? `${premier.a.prenom} contre ${premier.b.prenom}` : premier.a.prenom}</small>
          </span>
          <button type="button" data-regarder-duel={premier.id} onClick={() => onRegarder(premier.id)}>
            {premier.aMoi ? (premier.b ? P.relever : P.repondsOuvert) : P.regarder}
          </button>
        </div>
      )}
      {!mienEnCours && (
        <button type="button" className="de-lancer" data-lancer-duel onClick={onLancer}>
          {P.lancer}
        </button>
      )}
    </div>
  );
}

/** ⚔️ Qui lance le duel : un visage contre un visage, un bouton. */
export function PropositionDuel({ video, t, camps, moi, onFermer, onLance }: { video: string; t: number | null; camps: CampsVus; moi: { prenom: string; figurine: string | null }; onFermer: () => void; onLance: (d: DuelVu, note: string) => void }) {
  const [adv, setAdv] = useState<(JoueurDuel & { proche: boolean }) | null | undefined>(undefined);
  const [sauf, setSauf] = useState<string[]>([]);
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  const [accord, setAccord] = useState(false);
  useEffect(() => {
    let vivant = true;
    void poster<{ adversaire?: JoueurDuel & { proche: boolean } }>({ action: "duel-adversaire", id: video, sauf }).then((r) => {
      if (!vivant) return;
      if (!r.ok) setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
      setAdv(r.j.adversaire ?? null);
    });
    return () => {
      vivant = false;
    };
  }, [video, sauf]);
  const mien = camps.mien;
  const lancer = async (corps: Record<string, unknown>, apres: (d: DuelVu) => string) => {
    if (occupe) return;
    setOccupe(true);
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-lancer", id: video, ...(t !== null ? { t } : {}), accord, ...corps, ...joueAvecDuCanape() });
    setOccupe(false);
    if (!r.ok || !r.j.duel) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    onLance(r.j.duel, apres(r.j.duel));
  };
  return (
    <div className="de-feuille" role="dialog" aria-label={P.lancer} data-proposition-duel>
      <style>{STYLES_DUEL}</style>
      {adv === undefined ? (
        <p className="de-attente">…</p>
      ) : adv ? (
        <>
          <p className="de-tete" data-adversaire={adv.q}>
            {P.pense(adv.prenom)}
          </p>
          <div className="de-face">
            <figure>
              <Visage src={moi.figurine} prenom={moi.prenom} taille={84} />
              <figcaption>Toi</figcaption>
            </figure>
            <span className="de-vs">{P.vs}</span>
            <figure>
              <Visage src={adv.figurine} prenom={adv.prenom} taille={84} />
              <figcaption>{adv.prenom}</figcaption>
            </figure>
          </div>
          {mien && <p className="de-contre">{P.contre(camps.cotes[mien - 1].texte, camps.cotes[adv.camp - 1].texte)}</p>}
          <small className="de-vu">{adv.proche ? P.vuProche : P.vu}</small>
          <CaseAccord coche={accord} onChange={setAccord} />
          <button type="button" className="de-principal" data-defier disabled={occupe} onClick={() => void lancer({ contre: adv.q }, () => P.envoye(adv.prenom))}>
            {P.defier}
          </button>
          <button type="button" className="de-second" data-autre disabled={occupe} onClick={() => setSauf((l) => [...l, adv.q])}>
            {P.autre}
          </button>
        </>
      ) : (
        <p className="de-tete" data-personne-en-face>
          {P.personne}
        </p>
      )}
      <button type="button" className="de-ouvert" data-defi-ouvert disabled={occupe} onClick={() => void lancer({ ouvert: true }, () => P.ouvertEnvoye)}>
        {P.ouvert}
      </button>
      {note && (
        <p className="de-note" role="status">
          {note}
        </p>
      )}
      <button type="button" className="de-fermer" data-fermer-duel onClick={onFermer}>
        {P.fermer}
      </button>
    </div>
  );
}

const TYPES_SON = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
export const enDataUrl = (b: Blob) =>
  new Promise<string>((ok, ko) => {
    const l = new FileReader();
    l.onload = () => ok(String(l.result));
    l.onerror = () => ko(new Error(""));
    l.readAsDataURL(b);
  });
export type VoixPrete = { blob: Blob; url: string; duree: number };
type Prise = { r: MediaRecorder; flux: MediaStream; t0: number; morceaux: Blob[]; fin: number; tic: number };

/** 🎙 Ma voix, pour mon tour : « Enregistrer », 30 s au plus, « C'est dit » ; réécouter ou recommencer (rien ne part avant « Jouer mon tour »). */
export function VoixDuel({ pret, onPret }: { pret: VoixPrete | null; onPret: (v: VoixPrete | null) => void }) {
  const [micro, setMicro] = useState(false);
  const [reste, setReste] = useState<number>(DUEL.voixMax);
  const [message, setMessage] = useState("");
  const [joue, setJoue] = useState(false);
  const prise = useRef<Prise | null>(null);
  const ecoute = useRef<HTMLAudioElement | null>(null);
  const couper = () => {
    const p = prise.current;
    if (!p) return;
    window.clearTimeout(p.fin);
    window.clearInterval(p.tic);
    p.flux.getTracks().forEach((t) => t.stop());
  };
  useEffect(
    () => () => {
      couper();
      prise.current = null;
      ecoute.current?.pause();
    },
    [],
  );
  useEffect(() => () => (pret ? URL.revokeObjectURL(pret.url) : undefined), [pret]);
  const finir = () => {
    const p = prise.current;
    if (p && p.r.state !== "inactive") p.r.stop();
  };
  async function demarrer() {
    if (micro) return;
    setMessage("");
    ecoute.current?.pause();
    onPret(null);
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = TYPES_SON.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(t));
      const r = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48_000 });
      const p: Prise = { r, flux, t0: performance.now(), morceaux: [], fin: 0, tic: 0 };
      r.ondataavailable = (ev) => ev.data.size && p.morceaux.push(ev.data);
      r.onstop = () => {
        couper();
        const duree = Math.min(DUEL.voixMax, (performance.now() - p.t0) / 1000);
        prise.current = null;
        setMicro(false);
        if (duree < DUEL.voixMin || !p.morceaux.length) return setMessage(P.voixCourt);
        const blob = new Blob(p.morceaux, { type: r.mimeType || "audio/webm" });
        onPret({ blob, url: URL.createObjectURL(blob), duree: Math.round(duree * 10) / 10 });
      };
      prise.current = p;
      r.start(250);
      setReste(DUEL.voixMax);
      setMicro(true);
      p.fin = window.setTimeout(finir, DUEL.voixMax * 1000);
      p.tic = window.setInterval(() => setReste(Math.max(0, Math.ceil(DUEL.voixMax - (performance.now() - p.t0) / 1000))), 250);
    } catch {
      setMicro(false);
      setMessage(P.voixMicro);
    }
  }
  const reecouter = () => {
    if (!pret) return;
    if (!ecoute.current) ecoute.current = new Audio();
    const a = ecoute.current;
    if (joue) {
      a.pause();
      return setJoue(false);
    }
    a.src = pret.url;
    a.onended = () => setJoue(false);
    a.onerror = () => setJoue(false);
    setJoue(true);
    void a.play().catch(() => setJoue(false));
  };
  return (
    <div className="de-voix" data-voix-duel={micro ? "micro" : pret ? "prete" : "rien"}>
      {micro ? (
        <>
          <p className="de-voix-parle">
            <span className="de-voix-rond" aria-hidden="true">
              🎙
            </span>
            {P.voixParle} · <b data-voix-reste={reste}>{P.voixReste(reste)}</b>
          </p>
          <button type="button" className="de-principal" data-voix-fini onClick={finir}>
            {P.voixFini}
          </button>
        </>
      ) : pret ? (
        <div className="de-preuve">
          <button type="button" className="de-voir" data-voix-reecouter onClick={reecouter}>
            {joue ? "■" : P.voixReecouter(pret.duree)}
          </button>
          <button type="button" data-voix-recommencer onClick={() => void demarrer()}>
            {P.voixRecommencer}
          </button>
        </div>
      ) : (
        <button type="button" className="de-voir" data-voix-enregistrer onClick={() => void demarrer()}>
          {P.voixAppuie}
        </button>
      )}
      {message && (
        <p className="de-note" role="status" data-voix-message>
          {message}
        </p>
      )}
    </div>
  );
}

export const STYLES_DUEL = `
.de-du-camp{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;max-width:420px}
.de-en-cours{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 10px;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.08);font-size:13px}
.de-en-cours-qui{display:inline-flex;align-items:center;gap:4px}
.de-en-cours button,.de-lancer{border:0;border-radius:999px;padding:9px 16px;font:inherit;font-weight:800;cursor:pointer}
.de-en-cours button{background:#FBF3EA;color:#1d1219;font-size:13px;padding:6px 12px}
.de-lancer{background:#FF2E9A;color:#fff;font-size:15px}
.de-visage{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#3a2433;color:#FBF3EA;box-shadow:0 0 0 2px rgba(255,255,255,.18)}
.de-visage img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
.de-visage b{font-size:60%}
.de-qui{font-size:28px;font-weight:900}
.de-voix{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}
.de-voix-parle{margin:0;display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700}
.de-voix-rond{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#FF2E9A;animation:de-pouls 1s ease-in-out infinite}
@keyframes de-pouls{50%{transform:scale(1.12)}}
.de-tour.voix{display:flex;flex-direction:column;align-items:center;gap:4px;max-width:150px}
.de-tour.voix button{border:0;border-radius:999px;padding:6px 12px;font:inherit;font-weight:800;font-size:13px;background:#FBF3EA;color:#1d1219;cursor:pointer}
.de-tour.voix small{font-size:12px;line-height:1.3;opacity:.9;overflow-wrap:anywhere}
.de-feuille{position:fixed;left:0;right:0;bottom:0;z-index:70;max-height:72vh;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px max(16px,env(safe-area-inset-left,0px)) calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box;background:#1d1219;color:#FBF3EA;border-radius:22px 22px 0 0;box-shadow:0 -12px 32px rgba(0,0,0,.45);text-align:center;animation:de-monte .3s ease-out}
.de-tete{margin:0;font-size:17px;font-weight:800}
.de-tete small{font-weight:600;opacity:.75;font-size:13px}
.de-face{display:flex;align-items:center;justify-content:center;gap:18px}
.de-face figure,.de-joueur{margin:0;display:flex;flex-direction:column;align-items:center;gap:4px}
.de-face figcaption,.de-joueur figcaption{font-size:13px;font-weight:800}
.de-vs{font-size:28px;font-weight:900;color:#F5B53D}
.de-contre{margin:0;font-size:16px;font-weight:800}
.de-vu{opacity:.7}
.de-principal,.de-second,.de-ouvert{width:100%;max-width:380px;border:0;border-radius:14px;padding:12px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
.de-principal{background:#FF2E9A;color:#fff}
.de-principal:disabled{opacity:.5}
.de-second{background:rgba(255,255,255,.1);color:inherit}
.de-ouvert{background:transparent;color:#F5B53D;box-shadow:inset 0 0 0 1.5px rgba(245,181,61,.6)}
.de-fermer{border:0;background:transparent;color:rgba(255,255,255,.7);font:inherit;font-size:13px;text-decoration:underline;padding:6px;cursor:pointer}
.de-note{margin:0;font-size:13.5px;font-weight:700;color:#F5B53D}
.de-attente{margin:12px;opacity:.6}
.de-plateau{display:grid;grid-template-columns:34px 1fr auto 1fr 34px;align-items:start;gap:6px;width:100%;max-width:440px}
.de-plateau .de-vs{align-self:center;font-size:22px}
.de-tribune{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px;border-radius:12px;background:rgba(255,255,255,.06);min-height:80px;transition:box-shadow .3s}
.de-tribune.mienne{box-shadow:0 0 0 2px #FFD27A}
.de-plateau{background:radial-gradient(ellipse 60% 90% at calc(50% + var(--penche,0) * 40%) 40%,rgba(255,210,122,.22),transparent 70%);border-radius:16px;transition:background .6s}
.de-coeurs{display:inline-flex;align-items:center;gap:2px;margin-top:2px}
.de-coeurs i{font-style:normal;font-size:12px}
.de-salle{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;max-width:440px}
.de-passage{margin:0;font-size:13px;font-weight:700;animation:de-monte .4s ease-out}
.de-doux{margin:0;font-size:13px;opacity:.85}
.de-gestes{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.de-traverser,.de-coeur{border:0;border-radius:999px;padding:8px 14px;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer}
.de-traverser{background:#FBF3EA;color:#1d1219}
.de-coeur{background:rgba(255,255,255,.1);color:#FBF3EA}
.de-coeur.donne{background:#FF2E9A;color:#fff}
.de-mentions{display:flex;flex-direction:column;gap:6px;width:100%;padding:8px;border-radius:14px;background:rgba(255,255,255,.05);box-sizing:border-box}
.de-mention{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:6px;font-size:12.5px;text-align:left}
.de-mention span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.de-mention button{border:0;border-radius:999px;padding:6px 10px;font:inherit;font-weight:800;font-size:12.5px;background:rgba(255,255,255,.1);color:#FBF3EA;cursor:pointer;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.de-mention button.donne{background:#FFD27A;color:#1d1219}
.de-resultat{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 12px;border-radius:14px;background:rgba(255,210,122,.14);font-size:13.5px}
.de-resultat b{font-size:15px}
.de-pour-moi{display:flex;flex-direction:column;align-items:center;gap:4px}
.de-traverses{display:inline-flex;align-items:center;gap:4px}
.de-tribune>span{font-size:16px}
.de-tour{display:block;max-width:150px;font-size:15px;font-weight:900;line-height:1.2;padding:8px 10px;border-radius:12px;background:#FBF3EA;color:#1d1219;word-break:break-word}
.de-tour.vide{background:transparent;color:rgba(255,255,255,.5)}
.de-tour.preuve{border:0;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.de-mon-tour{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}
.de-armes{display:flex;gap:8px;width:100%;max-width:380px}
.de-armes button{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;border:0;border-radius:14px;padding:10px 6px;font:inherit;font-size:13px;font-weight:800;background:rgba(255,255,255,.08);color:inherit;cursor:pointer}
.de-armes button span{font-size:22px}
.de-armes button.choisie{background:#FBF3EA;color:#1d1219}
.de-saisie{width:100%;max-width:380px;box-sizing:border-box;border:0;border-radius:12px;padding:12px;font:inherit;font-size:16px;font-weight:700}
.de-preuve{display:flex;gap:6px;align-items:center;width:100%;max-width:380px}
.de-preuve button{border:0;border-radius:12px;padding:10px;font:inherit;font-weight:800;background:rgba(255,255,255,.1);color:inherit;cursor:pointer}
.de-preuve .de-voir{flex:1;background:#FBF3EA;color:#1d1219}
.de-etat{margin:0;font-size:14px;opacity:.85}
.de-accord{display:flex;gap:10px;align-items:flex-start;width:100%;max-width:380px;box-sizing:border-box;padding:12px;border-radius:14px;background:rgba(255,255,255,.07);text-align:left;font-size:13.5px;line-height:1.4;cursor:pointer}
.de-accord input{width:22px;height:22px;margin:0;flex:none;accent-color:#FF2E9A}
.de-accord small{display:block;margin-top:4px;opacity:.75;font-size:12.5px}
.de-mon-accord{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.de-mon-accord button{min-height:36px;border:0;border-radius:999px;padding:0 12px;font:inherit;font-weight:800;font-size:12.5px;background:rgba(255,255,255,.1);color:inherit;cursor:pointer}
@keyframes de-monte{from{transform:translateY(100%)}to{transform:none}}
@media (prefers-reduced-motion:reduce){.de-feuille,.de-voix-rond,.de-passage{animation:none}}
`;
