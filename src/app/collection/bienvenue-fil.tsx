"use client";

/**
 * 👋 LA BIENVENUE DANS LE VRAI FIL (30 novembre 2026, le soir ; `lib/direct/bienvenue-fil.ts`, `docs/audit-ux.md`
 * section 15). Le propriétaire : « ça ne ressemble pas à la réalité qu'on a, qui est beaucoup mieux » — la démo joue
 * maintenant le vrai fil de Découvrir (`FilVideos`, en mode `demo`) : il défile tout seul jusqu'à la troisième vidéo du
 * jour, un doigt touche « 🛋️ Entrer », la vraie salle s'ouvre avec les figurines de l'essai du visage assises ; au moment
 * drôle, leurs vraies têtes rient ou sursautent ; ils se parlent, un 👋 vole ; le doigt touche une figurine, sa vraie fiche
 * s'ouvre ; puis « À toi ! ». Pablito, dans un rond, commente chaque étape dans une bulle de BD.
 *
 * Ce que le fil demande au serveur pendant la démo reçoit les réponses du scénario (`scenarioDeLaDemo`), d'ici : rien
 * n'est envoyé, rien ne s'enregistre. La vidéo est une vraie vidéo du jour, lue sans le son. Sans démo possible (pas
 * assez de figurines prêtes, pas de vidéo, le serveur muet) : `secours` (l'ancienne bienvenue, ou « Réessayer »).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { FilVideos } from "./fil-videos";
import { DEMO_BIENVENUE, PHRASES_DEMO, type DemoBienvenue } from "@/lib/direct/bienvenue-demo";
import { MINUTAGE_BIENVENUE_FIL as M, PHRASES_BIENVENUE_FIL as P, REACTIONS_GRADIN, salleDeLaDemo, scenarioDeLaDemo, type EvtDemo, type ScenarioFil } from "@/lib/direct/bienvenue-fil";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";

const jourParis = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

export function BienvenueDansLeFil({ onFini, onCreer, onDeja, secours }: { onFini: () => void; onCreer: () => void; onDeja: () => void; secours: (reessayer: () => void) => ReactNode }) {
  const [s, setS] = useState<ScenarioFil | null | false>(null);
  const [essai, setEssai] = useState(0);
  useEffect(() => {
    let fini = false;
    // (une réponse ratée se redemande une fois, comme avant)
    const lire = () =>
      fetch("/api/direct/bienvenue-demo", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { demo?: DemoBienvenue } | null) => {
          const d = j?.demo;
          return d && d.video && d.figurines.length >= DEMO_BIENVENUE.figurinesMin ? scenarioDeLaDemo(d, jourParis()) : null;
        })
        .catch(() => null);
    void lire()
      .then((x) => x ?? new Promise<ScenarioFil | null>((ok) => window.setTimeout(() => void lire().then(ok), 1500)))
      .then((x) => !fini && setS(x ?? false));
    return () => {
      fini = true;
    };
  }, [essai]);
  const reessayer = useCallback(() => {
    setS(null);
    setEssai((n) => n + 1);
  }, []);
  if (s === false) return <>{secours(reessayer)}</>;
  // (le temps de la préparer : « Passer » est déjà là)
  if (!s)
    return (
      <div className="bf bf-attente" data-bienvenue-fil="attente" aria-busy="true">
        <div className="bf-haut">
          <button type="button" className="bf-passer" onClick={onFini} data-passer-demo>
            {P.passer}
          </button>
        </div>
        <style>{STYLES}</style>
      </div>
    );
  return <Scene key={essai} s={s} onFini={onFini} onCreer={onCreer} onDeja={onDeja} onRate={() => setS(false)} />;
}

type Pablito = { phrase: string; e: ExpressionVisage | null; k: number };

function Scene({ s, onFini, onCreer, onDeja, onRate }: { s: ScenarioFil; onFini: () => void; onCreer: () => void; onDeja: () => void; onRate: () => void }) {
  const [tour, setTour] = useState(0);
  const [pablito, setPablito] = useState<Pablito>({ phrase: P.salut, e: "sourire", k: 0 });
  const [doigt, setDoigt] = useState<{ x: number; y: number; tape: number } | null>(null);
  const [fin, setFin] = useState(false);
  // (le serveur de la démo : ce que le fil demande, et ce qui se passe dans la salle)
  const etat = useRef<{ entre: boolean; direct: { le: number; evt: EvtDemo }[] }>({ entre: false, direct: [] });

  // 🔌 avant que le fil ne demande quoi que ce soit (ses effets passent après celui-ci) : ses demandes au serveur
  // reçoivent les réponses du scénario ; le reste passe, comme d'habitude
  useLayoutEffect(() => {
    etat.current = { entre: false, direct: [] };
    return installerServeur(s, etat.current);
  }, [s, tour]);

  // 🎬 la démo, toute seule
  useEffect(() => {
    let fini = false;
    const minuteurs: number[] = [];
    const attendre = (ms: number) => new Promise<void>((ok) => minuteurs.push(window.setTimeout(ok, ms)));
    const dire = (phrase: string, e: ExpressionVisage | null = "sourire") => !fini && setPablito((x) => ({ phrase, e, k: x.k + 1 }));
    const montrer = (el: Element | null | undefined, tape = false) => {
      if (!el || fini) return setDoigt(null);
      const r = el.getBoundingClientRect();
      setDoigt((d) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, tape: tape ? (d?.tape ?? 0) + 1 : (d?.tape ?? 0) }));
    };
    const carte = (id: string) => document.querySelector<HTMLElement>(`[data-fil-videos] article[data-video="${CSS.escape(id)}"]`);
    const jusqua = async (f: () => boolean, ms: number) => {
      const t = Date.now();
      while (!fini && !f() && Date.now() - t < ms) await attendre(150);
      return f();
    };
    void (async () => {
      setFin(false);
      setDoigt(null);
      dire(P.salut);
      // (le fil, à l'écran : ses trois vidéos)
      if (!(await jusqua(() => s.fil.cartes.every((c) => carte(c.id)), M.filAuPlusTard))) return !fini && onRate();
      const t0 = Date.now();
      const a = (ms: number) => attendre(Math.max(0, ms - (Date.now() - t0)));
      await a(M.deuxieme);
      carte(s.fil.cartes[1]?.id ?? s.video)?.scrollIntoView({ behavior: "smooth", block: "start" });
      dire(P.fil);
      await a(M.troisieme);
      carte(s.video)?.scrollIntoView({ behavior: "smooth", block: "start" });
      dire(P.monde, "surprise");
      await a(M.doigtEntrer);
      montrer(carte(s.video)?.querySelector("[data-entrer]"));
      await a(M.entrer);
      montrer(carte(s.video)?.querySelector("[data-entrer]"), true);
      carte(s.video)?.querySelector<HTMLElement>("[data-entrer]")?.click();
      dire(P.entre);
      await attendre(700);
      setDoigt(null);
      // (le moment drôle : leurs têtes changent à la seconde de la vidéo ; la vidéo ne joue pas : leurs réactions
      // arrivent quand même, en direct)
      const rient = () => Boolean(document.querySelector('[data-assise-vivante]:not([data-tete-salle="neutre"])'));
      if (!(await jusqua(rient, M.gagAuPlusTard)) && !fini) {
        const maintenant = Date.now();
        etat.current.direct.push(...s.presents.map((x, k) => ({ le: maintenant + k * 250, evt: { cle: x.cle, prenom: x.prenom, figurine: x.figurine, proche: x.proche, sorte: "reaction", reaction: REACTIONS_GRADIN[k % REACTIONS_GRADIN.length] } as EvtDemo })));
        await jusqua(rient, 6000);
      }
      dire(P.tetes, "rire");
      const tGag = Date.now();
      await attendre(M.parlent);
      const maintenant = Date.now();
      etat.current.direct.push(...s.direct.map((x) => ({ le: maintenant + x.apresMs, evt: x.evt })));
      dire(P.parlent);
      await attendre(Math.max(0, M.fiche - (Date.now() - tGag)));
      const q = s.presents[0]?.cle ?? "";
      const siege = () => document.querySelector(`[data-voir-fiche="${CSS.escape(q)}"]`);
      montrer(siege());
      await attendre(800);
      montrer(siege(), true);
      (siege() as HTMLElement | null)?.click();
      dire(P.fiche);
      await attendre(700);
      setDoigt(null);
      await attendre(Math.max(0, M.ficheFermee - (Date.now() - tGag)));
      document.querySelector<HTMLElement>("[data-fermer-fiche]")?.click();
      dire(P.fin);
      if (!fini) setFin(true);
    })();
    return () => {
      fini = true;
      for (const t of minuteurs) window.clearTimeout(t);
    };
  }, [s, tour, onRate]);

  const pab = s.pablito;
  const tete = (pablito.e && pab.expressions[pablito.e]) || pab.tete;
  return (
    <>
      <div className={`bf${fin ? " bf-fin" : ""}`} data-bienvenue-fil={fin ? "fin" : "joue"}>
        <FilVideos key={tour} demo />
      </div>
      {/* (pendant la démo, on regarde : un toucher ne change rien, sauf les boutons) */}
      <div className="bf-voile" aria-hidden="true" />
      <div className="bf-haut">
        {!fin && (
          <button type="button" className="bf-creer" onClick={onCreer} data-creer-demo>
            {P.creer}
          </button>
        )}
        <button type="button" className="bf-passer" onClick={onFini} data-passer-demo>
          {P.passer}
        </button>
      </div>
      <div className="bf-pablito" data-pablito>
        <p key={pablito.k} className="bf-bulle" role="status" aria-live="polite" data-bulle-pablito>
          {pablito.phrase}
        </p>
        <span className="bf-rond" data-pablito-tete={pablito.e ?? "neutre"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={tete} alt="Pablito" draggable={false} />
        </span>
      </div>
      {doigt && (
        <span key={doigt.tape} className={`bf-doigt${doigt.tape ? " tape" : ""}`} style={{ left: doigt.x, top: doigt.y }} aria-hidden="true" data-doigt-demo>
          👆
        </span>
      )}
      {fin && (
        <div className="bf-fin-boutons" data-fin-demo>
          <button type="button" className="bf-gros" onClick={onCreer} data-creer-fin>
            {P.creer}
          </button>
          <div>
            <button type="button" className="bf-clair" onClick={onDeja} data-deja-demo>
              {P.deja}
            </button>
            <button type="button" className="bf-clair" onClick={() => setTour((n) => n + 1)} data-revoir-demo>
              {P.revoir}
            </button>
          </div>
        </div>
      )}
      <style>{STYLES}</style>
    </>
  );
}

/**
 * 🔌 Le serveur de la démo : les demandes du fil (ses vidéos, ce qui vit dessus, la salle, les figurines vivantes, les
 * fiches) reçoivent les réponses du scénario ; ce qu'il enverrait (regarder, entrer, réagir…) ne part pas. Le reste
 * passe. Rend de quoi tout remettre comme avant.
 */
function installerServeur(s: ScenarioFil, etat: { entre: boolean; direct: { le: number; evt: EvtDemo }[] }): () => void {
  const vrai = window.fetch;
  const json = (o: unknown, statut = 200) => Promise.resolve(new Response(JSON.stringify(o), { status: statut, headers: { "content-type": "application/json" } }));
  const faux = ((entree: RequestInfo | URL, init?: RequestInit) => {
    const adresse = typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url;
    let u: URL;
    try {
      u = new URL(adresse, window.location.origin);
    } catch {
      return vrai.call(window, entree, init);
    }
    if (u.origin !== window.location.origin) return vrai.call(window, entree, init);
    const q = u.searchParams;
    if (u.pathname === "/api/direct/fil-videos") {
      const methode = String(init?.method ?? (entree instanceof Request ? entree.method : "GET")).toUpperCase();
      const salle = (id: string, depuis = 0) => salleDeLaDemo(s, id, { entre: etat.entre, depuis, maintenant: Date.now(), direct: etat.direct });
      if (methode === "POST") {
        let p: Record<string, unknown> = {};
        try {
          p = JSON.parse(typeof init?.body === "string" ? init.body : "{}") as Record<string, unknown>;
        } catch {
          p = {};
        }
        const id = String(p.id ?? "");
        if (p.action === "entrer" && id === s.video) etat.entre = true;
        if (p.action === "regarder" || p.action === "entrer") return json({ ok: true, salle: salle(id) });
        if (p.action === "dire") return json({ ok: true, ecrit: { id: `demo-${Date.now()}` } });
        return json({ ok: true, garde: true });
      }
      if (q.get("video")) return json({ ok: true, details: s.details[q.get("video") ?? ""] ?? { id: q.get("video"), avant: [], mots: [], reagi: 0, coms: 0, miennes: [] } });
      if (q.get("salle")) return json({ ok: true, salle: salle(q.get("salle") ?? "", Number(q.get("depuis")) || 0) });
      if (q.get("vivante") !== null) return json({ ok: true, vivante: s.vivantes[q.get("vivante") ?? ""] ?? null });
      if (q.get("fiche") !== null) {
        const f = s.fiches[q.get("fiche") ?? ""];
        return f ? json({ ok: true, fiche: f }) : json({ error: "Cette personne n’est plus dans la salle." }, 404);
      }
      if ([...q.keys()].length === 0) return json({ ok: true, fil: s.fil });
      return json({}, 404);
    }
    if (u.pathname === "/api/direct/tele-du-jour" && q.get("vivante") !== null) return json({ ok: true, vivante: null });
    if (u.pathname === "/api/direct/mots-video") return json({ ok: true, mots: [] });
    if (u.pathname === "/api/direct/moment") return json({ error: "La démo n’envoie rien." }, 404);
    return vrai.call(window, entree, init);
  }) as typeof fetch;
  window.fetch = faux;
  return () => {
    if (window.fetch === faux) window.fetch = vrai;
  };
}

/** (revoir la démo, quand elle ne se charge pas : le dire, plutôt qu'un écran vide derrière lequel l'appli continue) */
export function DemoPasChargee({ reessayer, fermer }: { reessayer: () => void; fermer: () => void }) {
  return (
    <div className="bf bf-rien" role="dialog" aria-modal="true" data-demo-pas-chargee>
      <p>{PHRASES_DEMO.pasChargee}</p>
      <div>
        <button type="button" className="bf-gros" onClick={reessayer} data-reessayer-demo>
          {PHRASES_DEMO.reessayer}
        </button>
        <button type="button" className="bf-clair" onClick={fermer} data-fermer-demo>
          {PHRASES_DEMO.fermer}
        </button>
      </div>
      <style>{STYLES}</style>
    </div>
  );
}

const STYLES = `
.bf{position:fixed;inset:0;z-index:70;isolation:isolate;background:#0B0409;color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif}
.bf-attente::after{content:"";position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid rgba(255,46,154,.25);border-top-color:#FF2E9A;animation:bf-tourne .9s linear infinite}
@keyframes bf-tourne{to{transform:rotate(360deg)}}
.bf-voile{position:fixed;inset:0;z-index:1050}
.bf-haut{position:fixed;z-index:1100;top:calc(10px + env(safe-area-inset-top));left:12px;display:flex;gap:8px;pointer-events:none}
.bf-haut button{pointer-events:auto;min-height:40px;padding:0 16px;border:0;border-radius:999px;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.bf-creer{background:#FF2E9A;color:#fff;box-shadow:0 6px 18px rgba(255,46,154,.45)}
.bf-passer{background:rgba(11,4,9,.72);color:#FFF4E6;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22)}
.bf-pablito{position:fixed;z-index:1100;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:flex-start;gap:8px;max-width:min(340px,calc(100vw - 24px));pointer-events:none}
.bf-rond{position:relative;display:block;width:78px;height:78px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 30%,#FFD1E8,#FF2E9A 80%);border:3px solid #fff;box-shadow:0 8px 22px rgba(0,0,0,.55),0 0 0 3px #FF2E9A}
.bf-rond img{position:absolute;left:8%;top:6%;width:84%;height:auto;-webkit-user-drag:none}
.bf-bulle{position:relative;margin:0 0 6px 28px;padding:10px 14px;border:3px solid #1B0A17;border-radius:18px;background:#fff;color:#1B0A17;font-size:15px;font-weight:800;line-height:1.3;box-shadow:4px 4px 0 #1B0A17;animation:bf-bulle .32s cubic-bezier(.2,1.4,.4,1)}
.bf-bulle::after{content:"";position:absolute;left:14px;bottom:-14px;width:18px;height:14px;background:#fff;border-left:3px solid #1B0A17;border-bottom:3px solid #1B0A17;transform:skewX(-35deg);border-bottom-left-radius:4px}
@keyframes bf-bulle{0%{opacity:0;transform:scale(.6) translateY(12px)}100%{opacity:1;transform:none}}
.bf-doigt{position:fixed;z-index:1100;font-size:40px;transform:translate(-30%,-10%);transition:left .6s ease,top .6s ease;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6));pointer-events:none}
.bf-doigt.tape{animation:bf-tape .5s ease}
@keyframes bf-tape{40%{transform:translate(-30%,-10%) scale(.8)}}
.bf-fin [data-siege="toi"] .fv-assise{animation:bf-brille 1.2s ease-in-out infinite}
@keyframes bf-brille{50%{filter:drop-shadow(0 0 14px #FF2E9A) brightness(1.3)}}
/* (la fin : sur la vidéo, en haut — le gradin, sa place qui brille et la bulle de Pablito restent visibles) */
.bf-fin-boutons{position:fixed;z-index:1100;left:50%;top:calc(62px + env(safe-area-inset-top));transform:translateX(-50%);display:grid;gap:8px;width:min(360px,calc(100vw - 24px));padding:12px;border-radius:22px;background:rgba(11,4,9,.86);box-shadow:0 10px 30px rgba(0,0,0,.55);animation:bf-bulle .32s cubic-bezier(.2,1.4,.4,1)}
.bf-fin-boutons div{display:grid;grid-template-columns:1fr auto;gap:8px}
.bf-fin-boutons .bf-clair{min-height:44px;font-size:14px}
.bf-gros,.bf-clair{min-height:48px;padding:0 18px;border:0;border-radius:999px;font:inherit;font-size:16px;font-weight:800;cursor:pointer}
.bf-gros{background:#FF2E9A;color:#fff;box-shadow:0 8px 24px rgba(255,46,154,.5)}
.bf-clair{background:rgba(11,4,9,.82);color:#FFF4E6;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.25)}
.bf-rien{z-index:1100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center}
.bf-rien p{margin:0;font-size:17px;font-weight:700}
.bf-rien div{display:flex;gap:10px}
@media (prefers-reduced-motion:reduce){.bf-bulle,.bf-doigt.tape,.bf-fin [data-siege="toi"] .fv-assise{animation:none}.bf-doigt{transition:none}}
`;
