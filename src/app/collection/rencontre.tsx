"use client";

/**
 * 🤝 LA RENCONTRE DU JOUR, À L'ÉCRAN (`lib/direct/rencontre.ts` ; `docs/univers/rencontre-du-jour.md` ; maquette validée
 * le 12 décembre 2026, https://claude.ai/artifact/EkDgeB4rr8zJ7mNnPs2FeM). En haut du fil 🎭 Figurines, une carte : vos
 * deux figurines vivantes dans un décor, une douzaine de secondes sur une vidéo du jour de votre passion commune. Le sujet,
 * sa réplique, la tienne (ou « Et toi ? » : un toucher sur un camp), ce qui vous rapproche, puis « À toi de lui
 * répondre » : une phrase, et ta vraie voix si tu veux. Les répliques ajoutées se rejouent à la suite.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { imageDecorVide } from "@/lib/direct/scene-du-jour";
import {
  PHRASES_RENCONTRE as P,
  PHRASES_REPONDRE_RENCONTRE,
  RENCONTRE,
  phraseRencontreLue,
  type QuiRencontre,
  type RencontreVue,
  type RencontresVues,
  type RepliqueRencontre,
} from "@/lib/direct/rencontre";

const ROUTE = "/api/direct/rencontre-du-jour";
const RELIRE_MS = 30_000;
async function poster(corps: Record<string, unknown>): Promise<{ rencontre?: RencontreVue; ok?: boolean; error?: string }> {
  try {
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as { rencontre?: RencontreVue; ok?: boolean; error?: string };
    return r.ok ? j : { error: j.error || "Ce n’est pas parti. Réessaie." };
  } catch {
    return { error: "Pas de réseau. Réessaie." };
  }
}
/** Où est la rencontre, pour le serveur : la sienne du jour, ou celle d'un autre (« t'a répondu »). */
const adresse = (r: RencontreVue) => (r.recue ? { de: r.lui.cle, jour: r.jour } : {});
const seconde = (t?: number) => (t === undefined ? "" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);

type Phase = "sujet" | "lui" | "moi" | "etToi" | "ensemble" | "fin" | number;

/** Une figurine dans le décor : son plan du moment (détouré), sinon son image. */
function Figurine({ q, plan, cote, eteinte }: { q: QuiRencontre; plan: "parle" | "repos" | "rire"; cote: "g" | "d"; eteinte: boolean }) {
  const r = q.rushes[plan] ?? q.rushes.repos ?? q.rushes.parle;
  return (
    <div className={`rc-fig ${cote}${eteinte ? " eteinte" : ""}`} data-rencontre-figurine={cote}>
      {r ? <RushEnBoucle key={r.video} r={r} fond="transparent" className="rc-rush" /> : <img src={q.image} alt="" className="rc-image" />}
    </div>
  );
}

function Bulle({ cote, texte, sous, voix }: { cote: "g" | "d"; texte: string; sous?: string; voix?: boolean }) {
  return (
    <p className={`rc-bulle ${cote}`} data-rencontre-bulle={cote}>
      {texte}
      {sous && (
        <small>
          {sous}
          {voix && <span className="rc-onde" aria-label={P.saVoix}><i /><i /><i /><i /></span>}
        </small>
      )}
    </p>
  );
}

const sousTitre = (x: RepliqueRencontre, moi: boolean, camps: [string, string]) =>
  [`${(moi ? P.sourceMoi : P.source)[x.source]}${x.t !== undefined && x.source !== "camp" ? ` à ${seconde(x.t)}` : ""}`, x.camp ? camps[x.camp - 1] : ""].filter(Boolean).join(" · ");

/** ▶ La scène : le sujet, sa réplique, la tienne (ou « Et toi ? »), ce qui vous rapproche, puis les répliques ajoutées. */
function LaScene({ r, tour, onFin, onCamp, envoi }: { r: RencontreVue; tour: number; onFin: () => void; onCamp: (c: 1 | 2) => void; envoi: boolean }) {
  const [phase, setPhase] = useState<Phase>("sujet");
  const son = useRef<HTMLAudioElement | null>(null);
  const boite = useRef<HTMLDivElement>(null);
  const [vue, setVue] = useState(false);
  // (la scène ne se joue qu'une fois à l'écran ; un toucher la rejoue)
  useEffect(() => {
    const b = boite.current;
    if (!b || vue) return;
    const o = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setVue(true), { threshold: 0.55 });
    o.observe(b);
    return () => o.disconnect();
  }, [vue]);
  useEffect(() => {
    if (vue) setPhase("sujet");
  }, [tour, vue]);
  const jouer = (src?: string) => {
    if (!src) return;
    son.current ??= new Audio();
    son.current.src = src;
    void son.current.play().catch(() => undefined);
  };
  useEffect(() => {
    if (!vue) return;
    const T = RENCONTRE.temps;
    let ms = 0;
    let suite: Phase | null = null;
    if (phase === "sujet") [ms, suite] = [T.sujet, "lui"];
    else if (phase === "lui") {
      jouer(r.lui.replique.voix?.src);
      [ms, suite] = [Math.max(T.lui, (r.lui.replique.voix?.duree ?? 0) * 1000 + 600), r.moi.replique ? "moi" : "etToi"];
    } else if (phase === "moi") [ms, suite] = [T.moi, r.ensemble ? "ensemble" : r.reponses.length ? 0 : "fin"];
    else if (phase === "ensemble") [ms, suite] = [T.ensemble, r.reponses.length ? 0 : "fin"];
    else if (typeof phase === "number") {
      const x = r.reponses[phase];
      if (!x) return setPhase("fin");
      jouer(x.voix?.src);
      [ms, suite] = [Math.max(2800, (x.voix?.duree ?? 0) * 1000 + 500), phase + 1 < r.reponses.length ? phase + 1 : "fin"];
    }
    if (phase === "fin") onFin();
    if (suite === null) return;
    const s = suite;
    const t = window.setTimeout(() => setPhase(s), ms);
    return () => window.clearTimeout(t);
    // (`onFin` change à chaque rendu : la phase seule décide)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, vue, r]);
  useEffect(() => () => son.current?.pause(), []);
  // (quand il vient de choisir son camp, sa réplique arrive : on la joue)
  const avait = useRef(Boolean(r.moi.replique));
  useEffect(() => {
    if (!avait.current && r.moi.replique) setPhase("moi");
    avait.current = Boolean(r.moi.replique);
  }, [r.moi.replique]);

  const rep = typeof phase === "number" ? r.reponses[phase] : null;
  const parleG = phase === "moi" || rep?.de === "moi";
  const parleD = phase === "lui" || rep?.de === "lui";
  const rire = phase === "ensemble";
  const planG = rire ? "rire" : parleG ? "parle" : "repos";
  const planD = rire ? "rire" : parleD ? "parle" : "repos";
  const etapes: Phase[] = ["sujet", "lui", "moi", "ensemble"];
  const ici = typeof phase === "number" ? 4 : phase === "etToi" ? 2 : phase === "fin" ? 4 : etapes.indexOf(phase);
  return (
    <div className="rc-scene" ref={boite} style={{ backgroundImage: `url(${imageDecorVide(r.decor)})` }} data-rencontre-phase={String(phase)}>
      <div className="rc-prog" aria-hidden="true">
        {etapes.map((e, i) => (
          <i key={String(e)} className={i < ici ? "plein" : i === ici ? "en-cours" : ""} />
        ))}
      </div>
      {phase === "sujet" && (
        <div className="rc-carton" data-rencontre-sujet>
          <small>
            {P.sujet} · {P.passion(r.video.e, r.video.passion)}
          </small>
          <b>{r.video.titre}</b>
          {r.video.question && <span>{r.video.question}</span>}
        </div>
      )}
      {phase === "lui" && <Bulle cote="d" texte={r.lui.replique.texte} sous={sousTitre(r.lui.replique, false, r.video.camps)} voix={Boolean(r.lui.replique.voix)} />}
      {phase === "moi" && r.moi.replique && <Bulle cote="g" texte={r.moi.replique.texte} sous={sousTitre(r.moi.replique, true, r.video.camps)} voix={Boolean(r.moi.replique.voix)} />}
      {rep && <Bulle cote={rep.de === "moi" ? "g" : "d"} texte={rep.phrase} sous={rep.voix ? (rep.de === "moi" ? "ta voix" : P.saVoix) : undefined} voix={Boolean(rep.voix)} />}
      {phase === "ensemble" && <p className="rc-ensemble">{r.ensemble === "meme-camp" ? P.memeCamp : P.deuxCamps}</p>}
      {phase === "etToi" && (
        <div className="rc-choix" data-rencontre-et-toi>
          <b>{P.etToi}</b>
          <div>
            {r.video.camps.map((c, i) =>
              c ? (
                <button key={c} type="button" disabled={envoi} onClick={() => onCamp((i + 1) as 1 | 2)} data-rencontre-camp={i + 1}>
                  {c}
                </button>
              ) : null,
            )}
          </div>
        </div>
      )}
      <Figurine q={r.moi} plan={planG} cote="g" eteinte={parleD} />
      <Figurine q={r.lui} plan={planD} cote="d" eteinte={parleG} />
    </div>
  );
}

/** 🎤 Sa réplique : une phrase (proposée ou la sienne), et sa vraie voix s'il veut. */
/** (exportée pour la rencontre assise, lot PC8 ; `ou` : où la retrouver, pour une rencontre continuée) */
export function Repondre({ r, onFini, onFermer, ou }: { r: RencontreVue; onFini: (r: RencontreVue) => void; onFermer: () => void; ou?: Record<string, unknown> }) {
  const [phrase, setPhrase] = useState<string>(PHRASES_REPONDRE_RENCONTRE[0]);
  const [mienne, setMienne] = useState(false);
  const [micro, setMicro] = useState<{ ecoule: number } | null>(null);
  const [voix, setVoix] = useState<{ blob: Blob; url: string; duree: number } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const prise = useRef<{ r: MediaRecorder; flux: MediaStream; fin: number; tic: number } | null>(null);
  useEffect(() => () => (voix ? URL.revokeObjectURL(voix.url) : undefined), [voix]);
  useEffect(
    () => () => {
      const p = prise.current;
      if (!p) return;
      window.clearTimeout(p.fin);
      window.clearInterval(p.tic);
      p.flux.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function enregistrer() {
    if (micro) return;
    setErreur("");
    setVoix(null);
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find((x) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(x));
      const rec = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48_000 });
      const t0 = performance.now();
      const morceaux: Blob[] = [];
      const p = { r: rec, flux, fin: 0, tic: 0 };
      rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
      rec.onstop = () => {
        window.clearTimeout(p.fin);
        window.clearInterval(p.tic);
        flux.getTracks().forEach((t) => t.stop());
        prise.current = null;
        setMicro(null);
        const duree = Math.min(RENCONTRE.voixMax, (performance.now() - t0) / 1000);
        if (duree < RENCONTRE.voixMin || !morceaux.length) return setErreur("Garde le micro un peu plus longtemps.");
        const blob = new Blob(morceaux, { type: rec.mimeType || "audio/webm" });
        setVoix({ blob, url: URL.createObjectURL(blob), duree: Math.round(duree * 100) / 100 });
      };
      prise.current = p;
      rec.start(250);
      setMicro({ ecoule: 0 });
      p.fin = window.setTimeout(() => rec.state !== "inactive" && rec.stop(), RENCONTRE.voixMax * 1000);
      p.tic = window.setInterval(() => setMicro({ ecoule: (performance.now() - t0) / 1000 }), 150);
    } catch {
      setMicro(null);
      setErreur("Le micro n’a pas pu s’allumer : autorise-le dans les réglages de ton téléphone.");
    }
  }
  const finir = () => prise.current?.r.state === "recording" && prise.current.r.stop();
  async function envoyer(avecVoix: boolean) {
    if (envoi) return;
    const t = phraseRencontreLue(phrase);
    if (!t) return setErreur("Choisis ta phrase.");
    setEnvoi(true);
    setErreur("");
    const son =
      avecVoix && voix
        ? await new Promise<string>((ok) => {
            const l = new FileReader();
            l.onload = () => ok(String(l.result));
            l.onerror = () => ok("");
            l.readAsDataURL(voix.blob);
          })
        : "";
    const j = await poster({ action: "repondre", ...(ou ?? adresse(r)), phrase: t, ...(son && voix ? { son, duree: voix.duree } : {}) });
    setEnvoi(false);
    if (!j.rencontre) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    onFini(j.rencontre);
  }
  const mots = (phraseRencontreLue(phrase) || PHRASES_REPONDRE_RENCONTRE[0]).split(" ");
  const allumes = micro ? Math.min(mots.length, Math.floor((micro.ecoule / 3) * mots.length) + 1) : 0;
  return (
    <div className="rc-feuille" role="dialog" aria-label={P.feuille} data-rencontre-feuille>
      <div className="rc-tete">
        <b>{P.feuille}</b>
        <button type="button" onClick={onFermer} aria-label="Fermer" data-rencontre-fermer>
          ✕
        </button>
      </div>
      <div className="rc-phrases" role="group" aria-label={P.feuille}>
        {PHRASES_REPONDRE_RENCONTRE.map((x) => (
          <button key={x} type="button" className={!mienne && phrase === x ? "on" : ""} onClick={() => (setMienne(false), setPhrase(x))} data-rencontre-phrase>
            {x}
          </button>
        ))}
        <button type="button" className={mienne ? "on" : ""} onClick={() => setMienne(true)} data-rencontre-mienne>
          {P.laMienne}
        </button>
        {mienne && <input value={phrase} maxLength={RENCONTRE.phraseMax} aria-label={P.feuille} onChange={(e) => setPhrase(e.target.value)} onFocus={(e) => (PHRASES_REPONDRE_RENCONTRE as readonly string[]).includes(phrase) && e.target.select()} data-rencontre-saisie />}
      </div>
      <div className="rc-prompteur">
        <small>{P.aDire}</small>
        <p>
          {mots.map((m, k) => (
            <span key={k} className={k < allumes ? "dit" : ""}>
              {m}{" "}
            </span>
          ))}
        </p>
      </div>
      {micro ? (
        <button type="button" className="rc-gros rouge" onClick={finir}>
          {P.cestDit} · {Math.max(0, Math.ceil(RENCONTRE.voixMax - micro.ecoule))} s
        </button>
      ) : voix ? (
        <div className="rc-apres">
          <button type="button" onClick={() => void new Audio(voix.url).play().catch(() => undefined)}>
            {P.reecouter}
          </button>
          <button type="button" onClick={() => void enregistrer()}>
            {P.refaire}
          </button>
        </div>
      ) : (
        <>
          <button type="button" className="rc-gros" onClick={() => void enregistrer()} data-rencontre-micro>
            {P.enregistrer}
          </button>
          <p className="rc-aide">{P.voixAide}</p>
        </>
      )}
      {voix && !micro && (
        <button type="button" className="rc-gros rose" disabled={envoi} onClick={() => void envoyer(true)} data-rencontre-envoyer>
          {envoi ? "…" : P.envoyer}
        </button>
      )}
      {!voix && !micro && (
        <button type="button" className="rc-lien" disabled={envoi} onClick={() => void envoyer(false)} data-rencontre-sans-voix>
          {envoi ? "…" : P.sansVoix}
        </button>
      )}
      {erreur && <p className="rc-erreur">{erreur}</p>}
    </div>
  );
}

/** Une rencontre dans le fil (la sienne du jour, ou « t'a répondu »). */
function CarteRencontre({ r, onChange, onRetirer }: { r: RencontreVue; onChange: (r: RencontreVue) => void; onRetirer: () => void }) {
  const [tour, setTour] = useState(0);
  const [fin, setFin] = useState(false);
  const [feuille, setFeuille] = useState(false);
  const [partie, setPartie] = useState(false);
  const [menu, setMenu] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const rejouer = () => (setFin(false), setTour((t) => t + 1));
  async function camp(c: 1 | 2) {
    setEnvoi(true);
    setErreur("");
    const j = await poster({ action: "camp", ...adresse(r), camp: c });
    setEnvoi(false);
    if (!j.rencontre) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    onChange(j.rencontre);
  }
  async function masquer() {
    setMenu(false);
    const j = await poster({ action: "masquer", ...adresse(r) });
    if (j.ok) onRetirer();
    else setErreur(j.error || "Ce n’est pas parti. Réessaie.");
  }
  async function couper() {
    setMenu(false);
    const j = await poster({ action: "couper" });
    if (j.ok) onRetirer();
    else setErreur(j.error || "Ce n’est pas parti. Réessaie.");
  }
  return (
    <article className="scd-carte scd-post scd-epure rc-carte" data-rencontre={r.id}>
      <header>
        <img className="scd-avatar" src={r.lui.image} alt="" />
        <b>{r.recue ? P.titreRecue(r.lui.prenom) : P.titre}</b>
        <small>{r.recue ? `${r.video.e} ${r.video.passion}` : r.lui.prenom}</small>
        <span className="scd-menu">
          <button type="button" className="scd-menu-bouton" aria-label={P.menu} aria-expanded={menu} onClick={() => setMenu((m) => !m)} data-rencontre-menu>
            ⋯
          </button>
          {menu && (
            <span className="scd-menu-liste" role="menu">
              <button type="button" role="menuitem" onClick={() => void masquer()} data-rencontre-masquer>
                {P.masquer(r.lui.prenom)}
              </button>
              <button type="button" role="menuitem" onClick={() => void couper()} data-rencontre-couper>
                {P.couper}
              </button>
            </span>
          )}
        </span>
      </header>
      <div className="rc-boite" onClick={(e) => !(e.target as HTMLElement).closest("button") && fin && rejouer()}>
        <LaScene r={r} tour={tour} envoi={envoi} onCamp={(c) => void camp(c)} onFin={() => setFin(true)} />
      </div>
      {partie && <p className="rc-partie">{P.partie(r.lui.prenom)}</p>}
      {feuille ? (
        <Repondre
          r={r}
          onFermer={() => setFeuille(false)}
          onFini={(x) => {
            setFeuille(false);
            setPartie(true);
            onChange(x);
            rejouer();
          }}
        />
      ) : (
        <div className="scd-barre rc-barre">
          {r.moi.replique && r.reponses.length < RENCONTRE.reponsesMax && (
            <button type="button" className="scd-barre-entrer" onClick={() => setFeuille(true)} data-rencontre-repondre>
              {fin ? P.aToi : P.repondre}
            </button>
          )}
          <button type="button" className="scd-barre-rond" aria-label={P.rejouer} onClick={rejouer} data-rencontre-rejouer>
            ▶
          </button>
        </div>
      )}
      {erreur && <p className="scd-erreur">{erreur}</p>}
    </article>
  );
}

/** 🤝 La rencontre du jour, et celles où on lui a répondu (rien : personne aujourd'hui, ou pas entre majeurs). */
export function Rencontres({ visible }: { visible: boolean }) {
  const [etat, setEtat] = useState<RencontresVues | null>(null);
  const lu = useRef(0);
  const lire = useCallback(async () => {
    lu.current = Date.now();
    const j = (await fetch(ROUTE, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)) as RencontresVues | null;
    if (j) setEtat(j);
  }, []);
  useEffect(() => {
    if (!visible || Date.now() - lu.current < RELIRE_MS) return;
    const t = window.setTimeout(() => void lire(), 0);
    return () => window.clearTimeout(t);
  }, [visible, lire]);
  if (!etat) return null;
  if (etat.non)
    return (
      <p className="scd-aide rc-coupe" data-rencontres-coupees>
        <button
          type="button"
          className="scd-lien"
          onClick={async () => {
            const j = await poster({ action: "remettre" });
            if (j.ok) void lire();
          }}
        >
          {P.remettre}
        </button>
      </p>
    );
  const toutes = [...(etat.rencontre ? [etat.rencontre] : []), ...etat.recues];
  if (!toutes.length) return null;
  const remplacer = (x: RencontreVue) =>
    setEtat((e) => (!e ? e : x.recue ? { ...e, recues: e.recues.map((y) => (y.id === x.id && y.jour === x.jour ? x : y)) } : { ...e, rencontre: x }));
  const retirer = (x: RencontreVue) => setEtat((e) => (!e ? e : x.recue ? { ...e, recues: e.recues.filter((y) => !(y.id === x.id && y.jour === x.jour)) } : { ...e, rencontre: null }));
  return (
    <section className="rc" aria-label={P.titre} data-rencontres>
      {toutes.map((r) => (
        <CarteRencontre key={`${r.jour}-${r.id}`} r={r} onChange={remplacer} onRetirer={() => (r.recue ? retirer(r) : void lire())} />
      ))}
      <style>{STYLES_RENCONTRE}</style>
    </section>
  );
}

export const STYLES_RENCONTRE = `
.rc{display:flex;flex-direction:column;gap:14px;margin:10px 0 4px}
.rc-boite{position:relative;border-radius:18px;overflow:hidden;cursor:pointer}
.rc-scene{position:relative;aspect-ratio:9/13;max-height:560px;background:#2a1f1a center 70%/cover no-repeat;overflow:hidden}
.rc-scene::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0) 55%,rgba(0,0,0,.45));pointer-events:none}
.rc-fig{position:absolute;bottom:-3%;width:58%;aspect-ratio:9/16;z-index:2;transition:filter .35s,transform .35s;filter:drop-shadow(0 12px 8px rgba(0,0,0,.45))}
.rc-fig.g{left:-8%}.rc-fig.d{right:-8%}
.rc-fig.d .rc-image{transform:scaleX(-1)}
.rc-fig.eteinte{filter:brightness(.62) drop-shadow(0 12px 8px rgba(0,0,0,.45))}
.rc-rush{width:100%;height:100%}
.rc-image{position:absolute;left:12%;bottom:6%;width:76%;height:auto;max-height:90%;object-fit:contain}
.rc-prog{position:absolute;z-index:6;left:10px;right:10px;top:8px;display:flex;gap:4px}
.rc-prog i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35)}
.rc-prog i.plein{background:#fff}
.rc-prog i.en-cours{background:linear-gradient(90deg,#fff 50%,rgba(255,255,255,.35) 50%);background-size:200% 100%;animation:rc-avance 3s linear forwards}
@keyframes rc-avance{from{background-position:100% 0}to{background-position:0 0}}
.rc-carton{position:absolute;z-index:5;left:8%;right:8%;top:12%;display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:16px;background:#fffdf8;color:#1d1512;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.4);animation:rc-entre .35s ease-out both}
.rc-carton small{font:600 12px/1.3 system-ui,sans-serif;color:#7a5b4d}
.rc-carton b{font:800 18px/1.2 system-ui,sans-serif;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.rc-carton span{font:700 13.5px system-ui,sans-serif;color:#b0306a}
.rc-bulle{position:absolute;z-index:5;top:9%;max-width:66%;margin:0;padding:13px 17px;border:3px solid #111;border-radius:50%/42%;background:#fff;color:#111;text-align:center;font:800 18px/1.15 "Chalkboard SE","Comic Sans MS","Marker Felt","Comic Neue",system-ui,sans-serif;animation:rc-entre .3s ease-out both}
.rc-bulle.g{left:4%}.rc-bulle.d{right:4%}
.rc-bulle::after{content:"";position:absolute;bottom:-15px;width:17px;height:17px;background:#fff;border:3px solid #111;border-top:0;border-left:0;transform:rotate(45deg)}
.rc-bulle.g::after{left:28%}.rc-bulle.d::after{right:28%}
.rc-bulle small{display:block;margin-top:6px;font:600 11px/1.25 system-ui,sans-serif;letter-spacing:0;color:#7a5b4d}
.rc-onde{display:inline-flex;gap:2px;margin-left:5px;vertical-align:middle}
.rc-onde i{width:3px;height:8px;background:#FF2E9A;animation:rc-onde .6s infinite alternate}
.rc-onde i:nth-child(2){animation-delay:.15s}.rc-onde i:nth-child(3){animation-delay:.3s}.rc-onde i:nth-child(4){animation-delay:.1s}
@keyframes rc-onde{to{height:15px}}
@keyframes rc-entre{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:none}}
.rc-ensemble{position:absolute;z-index:5;left:50%;top:10%;transform:translateX(-50%);margin:0;padding:8px 14px;border-radius:999px;background:#ffb547;color:#1a1208;font:800 14px system-ui,sans-serif;white-space:nowrap;animation:rc-entre .3s ease-out both}
.rc-choix{position:absolute;z-index:6;left:6%;right:6%;bottom:6%;display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:18px;background:#fffdf8;color:#1d1512;text-align:center;animation:rc-entre .3s ease-out both}
.rc-choix b{font:800 15px system-ui,sans-serif}
.rc-choix div{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.rc-choix button{min-height:44px;padding:9px 15px;border-radius:999px;border:0;background:#f3e6dd;color:#1d1512;font:700 14px system-ui,sans-serif;cursor:pointer}
.rc-choix button:first-child{background:#FF2E9A;color:#fff}
.rc-partie{margin:0;font-size:13px;color:#ffb547}
.rc-feuille{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:18px;background:#1d1713;box-shadow:inset 0 0 0 1px rgba(255,181,71,.3)}
.rc-tete{display:flex;justify-content:space-between;align-items:center}
.rc-tete button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:inherit;cursor:pointer}
.rc-phrases{display:flex;flex-wrap:wrap;gap:6px}
.rc-phrases button{min-height:36px;padding:6px 11px;border-radius:999px;border:0;background:rgba(255,255,255,.1);color:inherit;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}
.rc-phrases button.on{background:#ffb547;color:#1a1208}
.rc-phrases input{flex:1 1 100%;min-height:40px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:inherit;font:600 16px system-ui,sans-serif}
.rc-prompteur{padding:10px 12px;border-radius:14px;background:rgba(0,0,0,.3)}
.rc-prompteur small{font-size:11px;font-weight:800;color:#ffb547}
.rc-prompteur p{margin:4px 0 0;font:800 19px/1.25 system-ui,sans-serif;color:rgba(255,255,255,.55)}
.rc-prompteur span.dit{color:#fff}
.rc-gros{min-height:46px;border-radius:16px;border:0;background:#ffb547;color:#1a1208;font:800 15px system-ui,sans-serif;cursor:pointer}
.rc-gros.rose{background:#FF2E9A;color:#fff}
.rc-gros.rouge{background:#ff4b4b;color:#fff}
.rc-gros:disabled{opacity:.6}
.rc-apres{display:flex;gap:8px}
.rc-apres button{flex:1;min-height:42px;border-radius:14px;border:0;background:rgba(255,255,255,.1);color:inherit;font:700 14px system-ui,sans-serif;cursor:pointer}
.rc-aide{margin:0;font-size:12.5px;opacity:.7}
.rc-lien{align-self:center;min-height:40px;border:0;background:none;color:inherit;text-decoration:underline;font:600 13.5px system-ui,sans-serif;opacity:.8;cursor:pointer}
.rc-erreur{margin:0;color:#ff8f8f;font-size:13px}
@media (prefers-reduced-motion:reduce){.rc-carton,.rc-bulle,.rc-ensemble,.rc-choix,.rc-onde i,.rc-prog i.en-cours{animation:none}}
`;
