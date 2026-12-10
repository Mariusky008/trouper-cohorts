"use client";

/**
 * 🔗 LA RÉPLIQUE EN CHAÎNE, À L'ÉCRAN (FJ2 ; `lib/direct/chaine.ts` ; la maquette validée le 10 décembre 2026,
 * https://claude.ai/artifact/VBt9qZkmZWLiJ6wEqSkNwj, onglet 1). Dans l'onglet 🎭 Figurines : « 🔗 Lancer une chaîne », et
 * chaque chaîne en carte — elle se rejoue comme un petit film (chaque réplique : son plan, sa voix, son sous-titre), puis
 * « ＋ Ajouter ma réplique » : son plan (tourné vers celui qui vient de parler), sa phrase, 3 s de sa voix (ou le
 * sous-titre seul). Rien n'est généré : les plans sont ses rushes.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import {
  CHAINE,
  PHRASES_CHAINE as P,
  PHRASES_LANCER,
  PHRASES_REPONDRE,
  PLANS_CHAINE,
  phraseChaineLue,
  planConseille,
  planDe,
  type ChaineVue,
  type ChainesVues,
  type ClePlanChaine,
} from "@/lib/direct/chaine";

const ROUTE = "/api/direct/chaine";
async function poster(corps: Record<string, unknown>): Promise<{ chaine?: ChaineVue; error?: string }> {
  try {
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as { chaine?: ChaineVue; error?: string };
    return r.ok ? j : { error: j.error || "Ce n’est pas parti. Réessaie." };
  } catch {
    return { error: "Pas de réseau. Réessaie." };
  }
}

/** ▶ Le petit film : les répliques l'une après l'autre (son plan, sa voix, son sous-titre). Au repos : la dernière, muette. */
function Lecteur({ c }: { c: ChaineVue }) {
  const [i, setI] = useState<number | null>(null);
  const son = useRef<HTMLAudioElement | null>(null);
  const r = c.repliques[i ?? c.repliques.length - 1];
  useEffect(() => {
    if (i === null) return;
    const x = c.repliques[i];
    if (!x) return setI(null);
    if (x.voix) {
      son.current ??= new Audio();
      son.current.src = x.voix.src;
      void son.current.play().catch(() => undefined);
    }
    const t = window.setTimeout(() => setI((k) => (k === null || k + 1 >= c.repliques.length ? null : k + 1)), ((x.voix?.duree ?? CHAINE.sansVoixS) + 0.35) * 1000);
    return () => window.clearTimeout(t);
  }, [i, c.repliques]);
  useEffect(() => () => son.current?.pause(), []);
  if (!r) return null;
  // (champ / contre-champ : une réplique sur deux arrive de l'autre côté)
  const cote = (i ?? c.repliques.length - 1) % 2 === 0 ? "g" : "d";
  return (
    <div className={`ch-film ${cote}`} data-chaine-film={i ?? "repos"}>
      <RushEnBoucle key={`${c.id}-${i ?? "r"}`} r={r} className="ch-plan" />
      <p className="ch-st" key={`st-${i ?? "r"}`}>
        <b>{r.moi ? "Toi" : r.de.prenom}</b> « {r.phrase} »{r.voix && i !== null ? " 🔊" : ""}
      </p>
      {i === null && (
        <button type="button" className="ch-rejouer" onClick={() => setI(0)} data-chaine-rejouer>
          {P.rejouer}
        </button>
      )}
    </div>
  );
}

/** 🎙 Sa réplique : son plan, sa phrase, sa voix (facultative), puis « Envoyer ». */
function Feuille({ c, plans, proposeesSeulement, onFini, onFermer }: { c: ChaineVue | null; plans: ClePlanChaine[]; proposeesSeulement: boolean; onFini: (c: ChaineVue) => void; onFermer: () => void }) {
  const n = c ? c.repliques.length : 0;
  const avant = c?.repliques[n - 1];
  const conseille = planConseille(n);
  const ordre = [...plans].sort((a, b) => Number(b === conseille) - Number(a === conseille));
  const [plan, setPlan] = useState<ClePlanChaine>(ordre[0]);
  const proposees: readonly string[] = c ? PHRASES_REPONDRE : PHRASES_LANCER;
  const [phrase, setPhrase] = useState<string>(proposees[0]);
  const [mienne, setMienne] = useState(false);
  const [micro, setMicro] = useState<{ t0: number; ecoule: number } | null>(null);
  const [voix, setVoix] = useState<{ blob: Blob; url: string; duree: number } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const prise = useRef<{ r: MediaRecorder; flux: MediaStream; morceaux: Blob[]; t0: number; fin: number; tic: number } | null>(null);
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
      const r = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48_000 });
      const t0 = performance.now();
      const p = { r, flux, morceaux: [] as Blob[], t0, fin: 0, tic: 0 };
      r.ondataavailable = (e) => e.data.size && p.morceaux.push(e.data);
      r.onstop = () => {
        window.clearTimeout(p.fin);
        window.clearInterval(p.tic);
        flux.getTracks().forEach((t) => t.stop());
        prise.current = null;
        setMicro(null);
        const duree = Math.min(CHAINE.voixMax, (performance.now() - t0) / 1000);
        if (duree < CHAINE.voixMin || !p.morceaux.length) return setErreur("Garde le micro un peu plus longtemps.");
        const blob = new Blob(p.morceaux, { type: r.mimeType || "audio/webm" });
        setVoix({ blob, url: URL.createObjectURL(blob), duree: Math.round(duree * 100) / 100 });
      };
      prise.current = p;
      r.start(250);
      setMicro({ t0, ecoule: 0 });
      p.fin = window.setTimeout(() => r.state !== "inactive" && r.stop(), CHAINE.voixMax * 1000);
      p.tic = window.setInterval(() => setMicro({ t0, ecoule: (performance.now() - t0) / 1000 }), 150);
    } catch {
      setMicro(null);
      setErreur("Le micro n’a pas pu s’allumer : autorise-le dans les réglages de ton téléphone.");
    }
  }
  const finir = () => prise.current?.r.state === "recording" && prise.current.r.stop();

  async function envoyer(avecVoix: boolean) {
    if (envoi) return;
    const t = phraseChaineLue(phrase);
    if (!t) return setErreur("Choisis ta phrase.");
    setEnvoi(true);
    setErreur("");
    const son = avecVoix && voix ? await new Promise<string>((ok) => {
      const l = new FileReader();
      l.onload = () => ok(String(l.result));
      l.onerror = () => ok("");
      l.readAsDataURL(voix.blob);
    }) : "";
    const j = await poster({ action: c ? "repondre" : "lancer", ...(c ? { cle: c.moi ? "moi" : c.de.cle, id: c.id } : {}), plan, phrase: t, ...(son && voix ? { son, duree: voix.duree } : {}) });
    setEnvoi(false);
    if (!j.chaine) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    onFini(j.chaine);
  }

  const mots = (phraseChaineLue(phrase) || proposees[0]).split(" ");
  const allumes = micro ? Math.min(mots.length, Math.floor((micro.ecoule / 3) * mots.length) + 1) : 0;
  return (
    <div className="ch-feuille" role="dialog" aria-label={c ? P.feuilleRepondre : P.feuilleLancer} data-chaine-feuille>
      <div className="ch-tete">
        <b>{c ? P.feuilleRepondre : P.feuilleLancer}</b>
        <button type="button" onClick={onFermer} aria-label="Fermer" data-chaine-fermer>
          ✕
        </button>
      </div>
      <small>{avant ? P.tonVers(avant.moi ? "toi" : avant.de.prenom) : P.ton}</small>
      <div className="ch-plans" role="group" aria-label="Ton plan">
        {ordre.map((k) => (
          <button key={k} type="button" className={plan === k ? "on" : ""} onClick={() => setPlan(k)} data-chaine-plan={k}>
            <b aria-hidden="true">{planDe(k)?.e}</b>
            {planDe(k)?.nom}
            {k === conseille && n > 0 && <i>conseillé</i>}
          </button>
        ))}
      </div>
      <small>{P.taPhrase}</small>
      <div className="ch-phrases" role="group" aria-label="Ta phrase">
        {proposees.map((x) => (
          <button
            key={x}
            type="button"
            className={!mienne && phrase === x ? "on" : ""}
            onClick={() => {
              setMienne(false);
              setPhrase(x);
            }}
            data-chaine-phrase
          >
            {x}
          </button>
        ))}
        {!proposeesSeulement && (
          <button type="button" className={mienne ? "on" : ""} onClick={() => setMienne(true)} data-chaine-mienne>
            {P.laMienne}
          </button>
        )}
        {mienne && <input value={phrase} maxLength={CHAINE.phraseMax} aria-label="Ta phrase" onChange={(e) => setPhrase(e.target.value)} onFocus={(e) => proposees.includes(phrase) && e.target.select()} data-chaine-saisie />}
      </div>
      <div className="ch-prompteur" data-chaine-prompteur>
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
        <button type="button" className="ch-gros rouge" onClick={finir} data-chaine-cest-dit>
          {P.cestDit} · {Math.max(0, Math.ceil(CHAINE.voixMax - micro.ecoule))} s
        </button>
      ) : voix ? (
        <div className="ch-apres">
          <button type="button" onClick={() => void new Audio(voix.url).play().catch(() => undefined)} data-chaine-reecouter>
            {P.reecouter}
          </button>
          <button type="button" onClick={() => void enregistrer()} data-chaine-refaire>
            {P.refaire}
          </button>
        </div>
      ) : (
        <>
          <button type="button" className="ch-gros" onClick={() => void enregistrer()} data-chaine-micro>
            {P.enregistrer}
          </button>
          <p className="ch-aide">{P.voixAide}</p>
        </>
      )}
      {voix && !micro && (
        <button type="button" className="ch-gros rose" disabled={envoi} onClick={() => void envoyer(true)} data-chaine-envoyer>
          {envoi ? "…" : P.envoyer}
        </button>
      )}
      {!voix && !micro && (
        <button type="button" className="ch-lien" disabled={envoi} onClick={() => void envoyer(false)} data-chaine-sans-voix>
          {envoi ? "…" : P.sansVoix}
        </button>
      )}
      {erreur && <p className="ch-erreur">{erreur}</p>}
    </div>
  );
}

/** Une chaîne dans le fil. */
function CarteChaine({ c, plans, proposeesSeulement, onChange }: { c: ChaineVue; plans: ClePlanChaine[]; proposeesSeulement: boolean; onChange: (c: ChaineVue) => void }) {
  const [feuille, setFeuille] = useState(false);
  const [partie, setPartie] = useState(false);
  const qui = [...new Map(c.repliques.map((r) => [r.de.cle, r.de])).values()];
  return (
    <article className="ch-carte" data-chaine={c.id}>
      <div className="ch-entete">
        <span>
          <b>{P.titre(c.de.prenom, Boolean(c.moi))}</b>
          <small>
            {c.repliques.length} réplique{c.repliques.length > 1 ? "s" : ""} · {qui.map((q) => q.prenom).join(", ")}
          </small>
        </span>
      </div>
      <Lecteur c={c} />
      {partie && <p className="ch-partie">{P.partie}</p>}
      {c.fermee ? (
        <p className="ch-aide">{P.fermee}</p>
      ) : plans.length > 0 && !feuille ? (
        <button type="button" className="ch-gros rose" onClick={() => setFeuille(true)} data-chaine-ajouter>
          {P.ajouter}
        </button>
      ) : null}
      {feuille && (
        <Feuille
          c={c}
          plans={plans}
          proposeesSeulement={proposeesSeulement}
          onFermer={() => setFeuille(false)}
          onFini={(x) => {
            setFeuille(false);
            setPartie(true);
            onChange(x);
          }}
        />
      )}
    </article>
  );
}

/** 🔗 Les chaînes de l'onglet Figurines (rien : personne n'a encore de chaîne, et lui pas encore ses plans). */
export function Chaines({ visible }: { visible: boolean }) {
  const [etat, setEtat] = useState<ChainesVues | null>(null);
  const [lancer, setLancer] = useState(false);
  const lu = useRef(0);
  const lire = useCallback(async () => {
    lu.current = Date.now();
    const j = (await fetch(ROUTE, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)) as ChainesVues | null;
    if (j) setEtat(j);
  }, []);
  useEffect(() => {
    if (!visible || Date.now() - lu.current < 30_000) return;
    const t = window.setTimeout(() => void lire(), 0);
    return () => window.clearTimeout(t);
  }, [visible, lire]);
  if (!etat || (!etat.chaines.length && !etat.mesPlans.length)) return null;
  const plans = etat.mesPlans.filter((p) => PLANS_CHAINE.some((x) => x.cle === p));
  const remplacer = (c: ChaineVue) => setEtat((e) => (e ? { ...e, chaines: [c, ...e.chaines.filter((x) => x.id !== c.id)] } : e));
  return (
    <section className="ch" aria-label="Les chaînes" data-chaines>
      {plans.length > 0 &&
        (lancer ? (
          <Feuille
            c={null}
            plans={plans}
            proposeesSeulement={Boolean(etat.proposeesSeulement)}
            onFermer={() => setLancer(false)}
            onFini={(c) => {
              setLancer(false);
              remplacer(c);
            }}
          />
        ) : (
          <button type="button" className="ch-lancer" onClick={() => setLancer(true)} data-chaine-lancer>
            {P.lancer}
          </button>
        ))}
      {etat.chaines.map((c) => (
        <CarteChaine key={c.id} c={c} plans={plans} proposeesSeulement={Boolean(etat.proposeesSeulement)} onChange={remplacer} />
      ))}
      <style>{STYLES}</style>
    </section>
  );
}

const STYLES = `
.ch{display:flex;flex-direction:column;gap:14px;margin:10px 0 4px}
.ch-lancer{align-self:flex-start;min-height:42px;padding:9px 16px;border-radius:999px;border:0;background:linear-gradient(135deg,#FF2E9A,#ff7a3d);color:#fff;font:800 14.5px system-ui,sans-serif;cursor:pointer}
.ch-carte{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:22px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.ch-entete b{display:block;font-size:16px}
.ch-entete small{font-size:12.5px;opacity:.7}
.ch-film{position:relative;aspect-ratio:9/11;max-height:420px;border-radius:18px;overflow:hidden;background:#000}
.ch-plan{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:ch-cut .22s ease-out both}
.ch-film.d .ch-plan{animation-name:ch-cut-d}
@keyframes ch-cut{from{opacity:.2;transform:translateX(-14px)}to{opacity:1;transform:none}}
@keyframes ch-cut-d{from{opacity:.2;transform:translateX(14px)}to{opacity:1;transform:none}}
.ch-st{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:max-content;max-width:90%;margin:0;padding:6px 11px;border-radius:10px;background:rgba(0,0,0,.66);color:#fff;text-align:center;font:700 15px/1.3 system-ui,sans-serif}
.ch-st b{color:#ffb547;margin-right:4px}
.ch-rejouer{position:absolute;right:10px;top:10px;min-height:36px;padding:6px 13px;border-radius:999px;border:0;background:rgba(0,0,0,.6);color:#fff;font:700 13.5px system-ui,sans-serif;cursor:pointer}
.ch-gros{min-height:46px;border-radius:16px;border:0;background:#ffb547;color:#1a1208;font:800 15px system-ui,sans-serif;cursor:pointer}
.ch-gros.rose{background:#FF2E9A;color:#fff}
.ch-gros.rouge{background:#ff4b4b;color:#fff}
.ch-gros:disabled{opacity:.6}
.ch-lien{align-self:center;border:0;background:none;color:inherit;opacity:.75;text-decoration:underline;font:600 13px system-ui,sans-serif;cursor:pointer}
.ch-aide{margin:0;font-size:12.5px;opacity:.72}
.ch-partie{margin:0;font-weight:700;color:#7CFF6B}
.ch-erreur{margin:0;color:#ff8f8f;font-size:13px}
.ch-feuille{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:18px;background:#1d1713;box-shadow:inset 0 0 0 1px rgba(255,181,71,.3)}
.ch-feuille>small{font-size:12px;font-weight:600;opacity:.75}
.ch-tete{display:flex;justify-content:space-between;align-items:center}
.ch-tete button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:inherit;cursor:pointer}
.ch-plans,.ch-phrases{display:flex;flex-wrap:wrap;gap:6px}
.ch-plans button,.ch-phrases button{position:relative;min-height:36px;padding:6px 11px;border-radius:999px;border:0;background:rgba(255,255,255,.1);color:inherit;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}
.ch-plans button b{margin-right:4px}
.ch-plans button i{margin-left:5px;font-size:10.5px;font-style:normal;opacity:.75}
.ch-plans button.on,.ch-phrases button.on{background:#ffb547;color:#1a1208}
.ch-phrases input{flex:1 1 100%;min-height:40px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:inherit;font:600 15px system-ui,sans-serif}
.ch-prompteur{padding:10px 12px;border-radius:14px;background:rgba(0,0,0,.3)}
.ch-prompteur small{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#ffb547}
.ch-prompteur p{margin:4px 0 0;font:800 19px/1.25 system-ui,sans-serif;color:rgba(255,255,255,.55)}
.ch-prompteur span.dit{color:#fff}
.ch-apres{display:flex;gap:8px}
.ch-apres button{flex:1;min-height:40px;border-radius:14px;border:0;background:rgba(255,255,255,.12);color:inherit;font:700 14px system-ui,sans-serif;cursor:pointer}
@media (prefers-reduced-motion: reduce){.ch-plan{animation:none}}
`;
