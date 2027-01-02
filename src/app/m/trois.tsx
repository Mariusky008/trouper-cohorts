"use client";

/**
 * 🌙 3 MINUTES AVEC QUELQU'UN (`docs/univers/trois-minutes.md`, maquette https://claude.ai/artifact/Rb2Cb7iUKboNyHDwtzX4gb) : la place vide du
 * muret, éclairée par la lune ; puis, à 21 h, un mur au-dessus de la ville, quelqu'un qui s'assoit, et trois minutes pour se parler. Leurs
 * voix vont d'un téléphone à l'autre (`essai-live/telephone.ts`), leurs bouches sont peintes sur leurs images (`live.tsx`). 0 $.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTelephone } from "@/app/essai-live/telephone";
import type { Bouche } from "@/lib/direct/live-bouche";
import type { VisageMini } from "@/lib/direct/mini-bouche";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { ASSISE } from "@/lib/direct/mini-scene";
import { ATTENTE_MS, Blanc, DUREE_S, QUESTIONS_ANGE, QUESTIONS_DEMON, RAISONS, estCeSoir, etatPlace, questionNumero, type Inconnu, type Recherche, type TroisPublic, type Verdict } from "@/lib/direct/mini-trois";
import { appelMini } from "./appel";
import { DateNaissance } from "./date-naissance";
import { memeImage, sesTraits, useToileQuiParle } from "./live";

type Mini = { cle: RoleMini; image: string };
/** Où il en est, une fois assis. */
type Phase = "attend" | "arrive" | "parle" | "vote" | "choisit" | "deux" | "non" | "parti" | "moi-parti" | "raisons" | "signale" | "personne" | "rate";
const ETATS = { libre: "", gardee: "Gardée, ", heure: "" } as const;
const PEU = 20;

// ─── la place vide, sur le muret ─────────────────────────────────────────────────────────────────────────────────────────

/** `bas` : ce qui pend sous l'arête du muret (les jambes des autres). */
export function PlaceDuSoir({ jeton, trois, moi, minis, appel, amis }: { jeton: string; trois: TroisPublic; moi: Mini; minis: Mini[]; appel: (action: string, plus?: Record<string, unknown>) => Promise<unknown>; /** ils sont amis : leur conversation */ amis: (id: string) => void }) {
  const [maintenant, setMaintenant] = useState(0);
  const [feuille, setFeuille] = useState(false);
  const [assis, setAssis] = useState(false);
  useEffect(() => {
    const lire = () => setMaintenant(Date.now());
    const d = window.setTimeout(lire, 0);
    const t = window.setInterval(lire, 10_000);
    return () => {
      window.clearTimeout(d);
      window.clearInterval(t);
    };
  }, []);
  const etat = maintenant ? etatPlace(trois, maintenant) : "libre";
  const ceSoir = !maintenant || estCeSoir(trois.debut, maintenant);
  const mot = etat === "heure" ? "Assieds-toi" : etat === "gardee" ? `${ETATS.gardee}21 h` : ceSoir ? "Ce soir, 21 h" : "Demain, 21 h";
  return (
    <>
      <StylesDeTrois />
      <button type="button" className={`pm-siege tm-place ${etat}`} onClick={() => setFeuille(true)} aria-label={`3 minutes avec quelqu’un : ${mot}`} data-place-du-soir={etat}>
        <i className="tm-lumiere" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mini/trois/lune.webp" alt="" draggable={false} />
        <i className="tm-assise" />
        <b>{mot}</b>
      </button>
      {feuille ? (
        <Feuille
          trois={trois}
          etat={etat}
          ceSoir={ceSoir}
          fermer={() => setFeuille(false)}
          appel={appel}
          entrer={() => {
            setFeuille(false);
            setAssis(true);
          }}
        />
      ) : null}
      {assis ? (
        <Rencontre
          jeton={jeton}
          trois={trois}
          moi={moi}
          minis={minis}
          sortir={(ami) => {
            setAssis(false);
            void appel("etat").then(() => ami && amis(ami));
          }}
        />
      ) : null}
    </>
  );
}

/** (dans la page du petit ClikMe : ses lettres à elle) */
const auDessus = (x: ReactNode) => createPortal(x, document.querySelector(".pm") ?? document.body);

function Feuille({ trois, etat, ceSoir, fermer, appel, entrer }: { trois: TroisPublic; etat: "libre" | "gardee" | "heure"; ceSoir: boolean; fermer: () => void; appel: (action: string, plus?: Record<string, unknown>) => Promise<unknown>; entrer: () => void }) {
  const [naissance, setNaissance] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [garde, setGarde] = useState(false);
  const boite = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    boite.current?.focus({ preventScroll: true });
    const t = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [fermer]);
  const faire = async (action: string, plus: Record<string, unknown>) => {
    setOccupe(true);
    const r = await appel(action, plus);
    setOccupe(false);
    return Boolean(r);
  };
  const quand = ceSoir ? "Ce soir" : "Demain";
  const bouton = (mot: string, f: () => void, data: string, creux = false) => (
    <button type="button" className={creux ? "tm-gros creux" : "tm-gros"} disabled={occupe} onClick={f} data-trois={data}>
      {mot}
    </button>
  );
  return auDessus(
    <div className="tm-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="tm-feuille" role="dialog" aria-modal="true" aria-labelledby="tm-titre" tabIndex={-1} ref={boite} data-feuille-trois>
        {trois.age ? (
          <>
            <h2 id="tm-titre">3 minutes avec quelqu’un</h2>
            <p>C’est pour les 18 ans et plus. On te le demande une seule fois.</p>
            <DateNaissance change={setNaissance} />
            <button type="button" className="tm-gros" disabled={occupe || !naissance} onClick={() => void faire("dire-age", { naissance })} data-trois="age">
              C’est ma date
            </button>
          </>
        ) : garde || etat === "gardee" ? (
          <>
            <h2 id="tm-titre">Ta place est gardée</h2>
            <p>On te prévient juste avant 21 h. Si tu ne viens pas, ce n’est pas grave.</p>
            {bouton("D’accord", fermer, "fermer")}
            {bouton("Rendre ma place", () => void faire("trois", { faire: "rendre" }).then((ok) => ok && fermer()), "rendre", true)}
          </>
        ) : etat === "heure" ? (
          <>
            <h2 id="tm-titre">3 minutes avec quelqu’un</h2>
            <p>Quelqu’un que tu ne connais pas s’assoit à côté de toi. Vous vous entendez pour de vrai, vous ne voyez que vos Mini-moi et vos prénoms.</p>
            {bouton("M’asseoir", entrer, "asseoir")}
            <small>{trois.essai ? "Essai : pas besoin d’attendre 21 h. Il faut un deuxième téléphone, avec un autre Mini-moi." : "On va ouvrir ton micro. Rien n’est enregistré."}</small>
          </>
        ) : (
          <>
            <h2 id="tm-titre">3 minutes avec quelqu’un</h2>
            <p>{quand} à 21 h, quelqu’un que tu ne connais pas s’assoit ici, à côté de toi. Vous vous parlez avec vos vraies voix, sans montrer vos têtes.</p>
            {bouton("Garder ma place", () => void faire("trois", { faire: "garder" }).then((ok) => ok && setGarde(true)), "garder")}
            <small>Pour se faire des amis, pas pour draguer. 18 ans et plus.</small>
          </>
        )}
      </div>
    </div>,
  );
}

// ─── les deux, sur leur mur ──────────────────────────────────────────────────────────────────────────────────────────────

/** Ses traits, trouvés sur son image par ce téléphone (rien ne vient de l'autre). */
function useTraits(image: string): VisageMini | undefined {
  const [t, setT] = useState<{ image: string; traits: VisageMini } | null>(null);
  useEffect(() => {
    if (!image) return;
    let parti = false;
    const poser = (traits: VisageMini) => parti || setT({ image, traits });
    void sesTraits(image).then(poser, () => poser(null));
    return () => void (parti = true);
  }, [image]);
  return t?.image === image ? t.traits : undefined;
}
function Assis({ image, bouche, nom, classe, style }: { image: string; bouche: () => Bouche; nom: string; classe: string; style: CSSProperties }) {
  const boite = useRef<HTMLDivElement | null>(null);
  const traits = useTraits(image);
  const plat = useToileQuiParle(boite, image, traits, bouche);
  return (
    <div ref={boite} className={`tm-gens ${classe}`} style={style} role="img" aria-label={nom} data-assis={classe || "la"} data-traits={traits ? "la" : traits === undefined ? "cherche" : "aucun"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {plat === image ? <img src={image} alt="" /> : null}
    </div>
  );
}
/** La lune : pleine à 3:00, éteinte à 0:00. */
function Lune({ reste }: { reste: number }) {
  const f = Math.max(0, Math.min(1, reste / DUREE_S));
  const x = 50 * (1 - 2 * f);
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <defs>
        <clipPath id="tm-rond">
          <circle r="48" />
        </clipPath>
      </defs>
      <image href="/mini/trois/lune.webp" x="-50" y="-50" width="100" height="100" />
      {f < 0.999 ? <path clipPath="url(#tm-rond)" fill="#070a18" fillOpacity=".93" d={`M0 -50A50 50 0 0 1 0 50A${(Math.abs(x) + 0.01).toFixed(2)} 50 0 0 ${x < 0 ? 0 : 1} 0 -50Z`} /> : null}
    </svg>
  );
}
const attendre = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms));
const auHasard = (n: number, sauf: number[]) => {
  const libres = Array.from({ length: n }, (_, k) => k).filter((k) => !sauf.includes(k));
  return libres.length ? libres[Math.floor(Math.random() * libres.length)] : Math.floor(Math.random() * n);
};

function Rencontre({ jeton, trois, moi, minis, sortir }: { jeton: string; trois: TroisPublic; moi: Mini; minis: Mini[]; /** `ami` : ils le sont devenus */ sortir: (ami?: string) => void }) {
  const [phase, setPhase] = useState<Phase>("attend");
  const [lui, setLui] = useState<Inconnu | null>(null);
  const [compte, setCompte] = useState(0);
  const [reste, setReste] = useState(DUREE_S);
  const [aide, setAide] = useState<{ ange: number; demon: number } | null>(null);
  const [dite, setDite] = useState<{ n: number; moi: boolean } | null>(null);
  const [ami, setAmi] = useState("");
  const [souci, setSouci] = useState("");
  const posees = useRef<number[]>([]);
  const phaseRef = useRef<Phase>("attend");
  const luiRef = useRef<Inconnu | null>(null);
  const la = useRef(true);
  const fin = useRef(0);
  /** dès qu'ils se sont vraiment parlé */
  const parle = useRef(false);
  const aller = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);
  const dire = useCallback(<T extends object>(faire: string, plus: Record<string, unknown> = {}) => appelMini<T>({ jeton, action: "trois", faire, ...plus }), [jeton]);

  const partiRef = useRef<() => void>(() => undefined);
  const tel = useTelephone({ parti: () => partiRef.current() });
  const { etat, etatAutre, raccrocher, boucheMoi, boucheAutre, direEtat, lecteur } = tel;
  const voter = useCallback(() => {
    setAide(null);
    setDite(null);
    aller("vote");
    raccrocher();
  }, [aller, raccrocher]);
  // (à la toute fin, il a seulement raccroché un instant avant moi)
  useEffect(
    () =>
      void (partiRef.current = () => {
        const p = phaseRef.current;
        if (p !== "arrive" && p !== "parle") return;
        if (p === "parle" && fin.current - Date.now() < 4_000) return voter();
        raccrocher();
        aller("parti");
        void dire("partir", { rencontre: luiRef.current?.rencontre });
      }),
  );

  // ── il s'assoit, et attend quelqu'un
  const ratee = useRef("");
  const asseoir = async () => {
    setSouci("");
    setLui(null);
    luiRef.current = null;
    aller("attend");
    const ok = await tel.entrer(async () => {
      const debut = trois.essai ? 0 : trois.debut;
      const butee = Math.max(Date.now(), debut) + ATTENTE_MS;
      while (la.current && phaseRef.current === "attend" && Date.now() < butee) {
        const r = await dire<{ recherche: Recherche }>("chercher", ratee.current ? { ratee: ratee.current } : {});
        if (!la.current || phaseRef.current !== "attend") return "";
        const x = r.erreur === undefined ? r.recherche : undefined;
        if (x?.etat === "trouve") {
          luiRef.current = x;
          setLui({ ...x, image: memeImage(x.image) });
          aller("arrive");
          return x.code;
        }
        if (x?.etat === "fini") {
          aller("personne");
          return "";
        }
        if (r.erreur !== undefined && r.statut === 403) {
          setSouci(r.erreur);
          aller("personne");
          return "";
        }
        // (avant 21 h, rien ne presse)
        await attendre(Date.now() < debut - 15_000 ? 10_000 : 2_500);
      }
      if (la.current && phaseRef.current === "attend") {
        await dire("partir", { personne: true });
        aller("personne");
      }
      return "";
    });
    if (!ok && la.current && phaseRef.current === "attend") aller("personne");
  };
  const commence = useRef(false);
  useEffect(() => {
    la.current = true;
    if (!commence.current) {
      commence.current = true;
      // (dans la foulée de « M'asseoir » : le son s'ouvre avec ce toucher-là)
      void asseoir();
    }
    return () => void (la.current = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // (il ferme la page, ou l'appli : sa place se libère)
  useEffect(() => {
    const part = () => {
      const p = phaseRef.current;
      if (p === "attend" || p === "arrive" || p === "parle") navigator.sendBeacon?.("/api/mini", new Blob([JSON.stringify({ jeton, action: "trois", faire: "partir", rencontre: luiRef.current?.rencontre })], { type: "application/json" }));
    };
    window.addEventListener("pagehide", part);
    return () => window.removeEventListener("pagehide", part);
  }, [jeton]);

  // ── quelqu'un arrive : reliés, 3, 2, 1, il s'éclaire
  const relie = etat === "en-direct";
  useEffect(() => {
    if (phase !== "arrive") return;
    if (!relie) {
      const t = window.setTimeout(() => {
        ratee.current = luiRef.current?.rencontre ?? "";
        raccrocher();
        aller("rate");
      }, 30_000);
      return () => window.clearTimeout(t);
    }
    const t = window.setInterval(() => setCompte((n) => (n ? n - 1 : 3)), 800);
    const f = window.setTimeout(() => {
      fin.current = Date.now() + DUREE_S * 1000;
      parle.current = true;
      setReste(DUREE_S);
      setCompte(0);
      aller("parle");
    }, 3_200);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(f);
      setCompte(0);
    };
  }, [phase, relie, raccrocher, aller]);
  // (sa voix ne s'entend qu'une fois éclairé)
  useEffect(() => {
    if (lecteur.current) lecteur.current.muted = phase !== "parle";
  }, [phase, lecteur, etat]);

  // ── leurs trois minutes, et les blancs
  const relancer = useCallback(() => setAide({ ange: auHasard(QUESTIONS_ANGE.length, posees.current), demon: auHasard(QUESTIONS_DEMON.length, posees.current.map((n) => n - QUESTIONS_ANGE.length)) }), []);
  const occupeRef = useRef(false);
  useEffect(() => void (occupeRef.current = Boolean(aide || dite) || etatAutre.cache || !relie));
  useEffect(() => {
    if (phase !== "parle") return;
    const blanc = new Blanc(performance.now());
    const t = window.setInterval(() => {
      const r = Math.max(0, Math.ceil((fin.current - Date.now()) / 1000));
      setReste(r);
      if (!r) return voter();
      const t0 = performance.now();
      if (blanc.lire(occupeRef.current ? 1 : boucheMoi().ouverture, boucheAutre().ouverture, t0) && r > 12) relancer();
    }, 120);
    return () => window.clearInterval(t);
  }, [phase, voter, relancer, boucheMoi, boucheAutre]);
  useEffect(() => {
    if (phase !== "parle" || etat !== "bloque") return;
    const t = window.setTimeout(voter, 0);
    return () => window.clearTimeout(t);
  }, [phase, etat, voter]);
  const poser = (n: number) => {
    posees.current.push(n);
    setAide(null);
    setDite({ n, moi: true });
    direEtat({ question: n });
  };
  const recue = etatAutre.question;
  const [vue, setVue] = useState<number | undefined>(undefined);
  if (recue !== vue) {
    setVue(recue);
    if (recue !== undefined && questionNumero(recue)) {
      setAide(null);
      setDite({ n: recue, moi: false });
    }
  }
  useEffect(() => {
    if (!dite) return;
    const t = window.setTimeout(() => setDite(null), 11_000);
    return () => window.clearTimeout(t);
  }, [dite]);

  // ── partir, signaler, répondre
  const rencontre = lui?.rencontre;
  const partir = () => {
    raccrocher();
    void dire("partir", { rencontre });
    if (!lui) return sortir();
    aller("moi-parti");
  };
  const signaler = async (raison: string) => {
    const r = await dire("signaler", { rencontre, raison });
    if (r.erreur !== undefined) return setSouci(r.erreur);
    aller("signale");
  };
  const repondre = async (oui: boolean) => {
    setSouci("");
    aller(oui ? "choisit" : "non");
    for (let rate = 0; la.current; ) {
      const r = await dire<{ verdict: Verdict }>("repondre", { rencontre, oui });
      if (!la.current) return;
      const v = r.erreur === undefined ? r.verdict : undefined;
      if (!v && ++rate > 3) {
        setSouci("Ta réponse n’est pas partie. Réessaie.");
        return aller("vote");
      }
      if (v?.etat === "non") return aller("non");
      if (v?.etat === "amis") {
        setAmi(v.ami);
        aller("deux");
        await attendre(3_600);
        return la.current ? sortir(v.ami) : undefined;
      }
      await attendre(1_500);
    }
  };
  // (sans réponse, c'est non : personne n'attend pour rien)
  const repondreRef = useRef(repondre);
  useEffect(() => void (repondreRef.current = repondre));
  useEffect(() => {
    if (phase !== "vote") return;
    const t = window.setTimeout(() => void repondreRef.current(false), 60_000);
    return () => window.clearTimeout(t);
  }, [phase]);

  // ── où sont le mur et les gens
  const scene = useRef<HTMLDivElement | null>(null);
  const [taille, setTaille] = useState({ l: 0, h: 0 });
  const [ratios, setRatios] = useState<Record<string, number>>({});
  useLayoutEffect(() => {
    const e = scene.current;
    if (!e) return;
    const o = new ResizeObserver(() => setTaille({ l: e.clientWidth, h: e.clientHeight }));
    o.observe(e);
    return () => o.disconnect();
  }, []);
  const ange = minis.find((m) => m.cle === "ange")?.image ?? "/mini/costumes/ange.webp";
  const demon = minis.find((m) => m.cle === "demon")?.image ?? "/mini/costumes/demon.webp";
  const mien = memeImage(moi.image);
  const avecAnge = phase === "non" || phase === "parti" || phase === "personne";
  const cote = avecAnge ? ange : (lui?.image ?? "");
  useEffect(() => {
    for (const src of [mien, cote]) {
      if (!src || ratios[src]) continue;
      const im = new Image();
      im.onload = () => setRatios((r) => ({ ...r, [src]: im.naturalWidth / im.naturalHeight }));
      im.src = src;
    }
  }, [mien, cote, ratios]);
  const mur = taille.h * 0.63;
  const [ra, rb] = [ratios[cote] || 0.62, ratios[mien] || 0.62];
  const haut = Math.min((mur - 138) / ASSISE, (taille.l * 0.94) / (ra + rb));
  const ville = Math.max(taille.l * 1.02, mur / 0.812);
  const sieges = (x: number, r: number): CSSProperties => ({ left: x, top: mur - haut * ASSISE, width: haut * r, height: haut });
  const gauche = taille.l / 2 - haut * ra - 3;
  const droite = taille.l / 2 + 3;

  const prenom = lui?.prenom ?? "";
  const eclaire = phase === "parle" || phase === "vote" || phase === "choisit" || phase === "deux" || phase === "raisons";
  const nuit = phase === "vote" || phase === "choisit" || phase === "raisons";
  const avant = !trois.essai && phase === "attend";
  const [minutes, setMinutes] = useState(0);
  useEffect(() => {
    if (!avant) return;
    const lire = () => setMinutes(Math.max(0, Math.ceil((trois.debut - Date.now()) / 60_000)));
    const d = window.setTimeout(lire, 0);
    const t = window.setInterval(lire, 1_000);
    return () => {
      window.clearTimeout(d);
      window.clearInterval(t);
    };
  }, [avant, trois.debut]);
  const dit =
    phase !== "parle" ? "" : etat === "coupe" ? "Ça coupe, on vous relie…" : etatAutre.cache ? `${prenom} a quitté l’écran` : "";
  const question = dite && phase === "parle" ? questionNumero(dite.n) : "";
  const fini = (mot: string, texte: string, autre?: ReactNode) => (
    <>
      <h2>{mot}</h2>
      {texte ? <p>{texte}</p> : null}
      {autre}
      <button type="button" className="tm-gros" onClick={() => sortir()} data-trois="retour">
        Revenir à Messages
      </button>
    </>
  );
  const erreur = souci || tel.souci;
  return auDessus(
    <div className={`tm${nuit ? " nuit" : ""}`} role="dialog" aria-modal="true" aria-label="3 minutes avec quelqu’un" data-rencontre={phase} data-liaison={etat}>
      <audio ref={tel.lecteur} autoPlay playsInline />
      <div className="tm-scene" ref={scene} style={{ "--mur": `${mur}px` } as CSSProperties}>
        <div className="tm-ville" style={{ width: ville, height: ville, top: mur - ville * 0.812 }} />
        {taille.h && cote ? (
          avecAnge ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key="ange" className="tm-gens ange" src={cote} alt="Ton Ange" style={sieges(gauche, ra)} />
          ) : phase === "moi-parti" || phase === "signale" || phase === "rate" ? null : (
            <Assis key="lui" image={cote} bouche={boucheAutre} nom={eclaire ? `Le Mini-moi de ${prenom}` : "Quelqu’un"} classe={eclaire ? "" : "ombre"} style={sieges(gauche, ra)} />
          )
        ) : null}
        {taille.h ? <Assis image={mien} bouche={boucheMoi} nom="Ton Mini-moi" classe="" style={sieges(droite, rb)} /> : null}
        {question && taille.h ? (
          <div className={dite?.moi ? "tm-bulle moi" : "tm-bulle"} style={{ bottom: taille.h - (mur - haut * ASSISE) + 10, "--q": `${((dite?.moi ? droite + (haut * rb) / 2 : gauche + (haut * ra) / 2) / taille.l) * 100}%` } as CSSProperties} role="status" data-question-dite>
            {question}
          </div>
        ) : phase === "parle" && reste > DUREE_S - 3 ? (
          <div className="tm-nom" style={{ bottom: taille.h - (mur - haut * ASSISE) + 12 }} data-prenom>
            {prenom}
          </div>
        ) : null}
      </div>
      {phase === "attend" || phase === "arrive" || phase === "parle" ? (
        <header className="tm-haut">
          <button type="button" className="tm-verre tm-partir" onClick={partir} data-trois="partir">
            Partir
          </button>
          {phase === "parle" ? (
            <>
              <div className={reste <= PEU ? "tm-lune peu" : "tm-lune"}>
                <Lune reste={reste} />
                <b role="timer" data-reste={reste}>{`${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}`}</b>
              </div>
              <button
                type="button"
                className="tm-verre tm-drapeau"
                aria-label="Signaler"
                onClick={() => {
                  raccrocher();
                  aller("raisons");
                }}
                data-trois="signaler"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 21V4h11l-2.500 4L17 12H6" />
                </svg>
              </button>
            </>
          ) : null}
        </header>
      ) : null}
      {dit ? (
        <p className="tm-dit" role="status">
          {dit}
        </p>
      ) : null}
      {phase === "parle" && tel.sonBloque ? (
        <button type="button" className="tm-entendre" onClick={tel.debloquer}>
          Touche pour entendre
        </button>
      ) : null}
      {compte ? (
        <div className="tm-compte" aria-hidden="true">
          <b key={compte}>{compte}</b>
        </div>
      ) : null}
      <section className={phase === "parle" && !aide ? "tm-bas nu" : "tm-bas"} aria-live="polite">
        {erreur && phase !== "parle" ? (
          <p className="tm-souci" role="alert">
            {erreur}
          </p>
        ) : null}
        {phase === "attend" ? (
          <>
            <h2>{avant && minutes ? `Dans ${minutes} minute${minutes > 1 ? "s" : ""}, quelqu’un s’assoit ici` : "On te trouve quelqu’un…"}</h2>
            <p>{trois.essai ? "Essai : sur un autre téléphone, avec un autre Mini-moi, assieds-toi aussi." : "Reste là, garde cette page ouverte."}</p>
          </>
        ) : phase === "arrive" ? (
          <h2>Quelqu’un arrive…</h2>
        ) : phase === "parle" ? (
          aide ? (
            <>
              <div className="tm-duo" data-blanc>
                <button type="button" onClick={() => poser(aide.ange)} data-question-de="ange">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ange} alt="Ton Ange : " />
                  <span>{QUESTIONS_ANGE[aide.ange]}</span>
                </button>
                <button type="button" className="d" onClick={() => poser(QUESTIONS_ANGE.length + aide.demon)} data-question-de="demon">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={demon} alt="Ton Démon : " />
                  <span>{QUESTIONS_DEMON[aide.demon]}</span>
                </button>
              </div>
              <button type="button" className="tm-ranger" onClick={() => setAide(null)} data-trois="ranger">
                Non merci, on continue
              </button>
            </>
          ) : question ? null : (
            <button type="button" className="tm-verre tm-question" onClick={relancer} data-trois="question">
              Une question ?
            </button>
          )
        ) : phase === "vote" ? (
          <>
            <h2>Tu veux reparler à {prenom} ?</h2>
            <button type="button" className="tm-gros" onClick={() => void repondre(true)} data-trois="oui">
              Oui, j’aimerais bien
            </button>
            <button type="button" className="tm-gros creux" onClick={() => void repondre(false)} data-trois="non">
              Non, on s’arrête là
            </button>
            <p>{prenom} répond en même temps que toi, et ne voit pas ta réponse.</p>
          </>
        ) : phase === "choisit" ? (
          <h2>{prenom} choisit aussi…</h2>
        ) : phase === "deux" ? (
          <h2 data-ami={ami}>Deux oui ! Vous avez tout votre temps.</h2>
        ) : phase === "non" ? (
          fini("Ça s’arrête là, et c’est très bien.", trois.essai ? "Trois minutes, c’est déjà une rencontre." : "Trois minutes, c’est déjà une rencontre. Demain à 21 h, ce sera quelqu’un d’autre.")
        ) : phase === "parti" ? (
          fini("La rencontre est finie.", "Vous ne retomberez plus l’un sur l’autre.")
        ) : phase === "moi-parti" ? (
          fini("Tu es parti, et c’est ton droit.", `${prenom} voit seulement que la rencontre est finie. Vous ne retomberez plus l’un sur l’autre.`)
        ) : phase === "raisons" ? (
          <>
            <h2>Qu’est-ce qui s’est passé ?</h2>
            <p>La voix est déjà coupée.</p>
            {RAISONS.map((r) => (
              <button key={r} type="button" className="tm-gros creux" onClick={() => void signaler(r)} data-raison={r}>
                {r}
              </button>
            ))}
          </>
        ) : phase === "signale" ? (
          fini("C’est signalé.", `Une vraie personne va le lire. ${prenom} ne peut plus te retrouver.`)
        ) : phase === "rate" ? (
          fini(
            "Vos deux réseaux ne se parlent pas.",
            "En wifi, ça marche souvent mieux.",
            <button type="button" className="tm-gros creux" onClick={() => void asseoir()} data-trois="encore">
              Attendre quelqu’un d’autre
            </button>,
          )
        ) : (
          fini(erreur ? "Ça n’a pas pu commencer." : "Ce soir, tout le monde parle déjà.", erreur ? "" : trois.essai ? "Personne d’autre ne s’est assis. Ton Ange te tient compagnie." : "Ton Ange te tient compagnie. Demain à 21 h, tu passes en premier.")
        )}
      </section>
    </div>,
  );
}

const StylesDeTrois = () => (
  <style href="clikme-trois" precedence="default">{`
.pm-siege.tm-place{min-width:118px;align-self:stretch}
.tm-place>img{position:relative;width:38px;margin-bottom:auto;filter:drop-shadow(0 0 9px #ffe9b0);-webkit-user-drag:none}
.tm-place.heure>img{width:48px}
.tm-lumiere{position:absolute;left:8px;right:8px;top:22px;bottom:64px;background:linear-gradient(#ffeec000,#ffeec04d 30%,#ffeec08c);clip-path:polygon(38% 0,62% 0,92% 100%,8% 100%);opacity:.75}
.tm-assise{position:absolute;left:12px;right:12px;bottom:56px;height:15px;border-radius:50%;background:#fff0c6b0;filter:blur(4px)}
.pm-siege.tm-place>b{height:auto;max-width:none;margin:0 0 4px;padding:7px 12px;border-radius:99px;background:#1d1229e0;border:1px solid #ffffff3d;font-size:14px;line-height:1.1;text-shadow:none;overflow:visible}
.pm-siege.tm-place.gardee>b{border-color:#ffe27a;color:#ffe27a}
.pm-siege.tm-place.heure>b{background:#ffe27a;border-color:#ffe27a;color:#14101c}
.tm-place.heure .tm-lumiere{opacity:1;animation:tm-luit 1.4s ease-in-out infinite alternate}
@keyframes tm-luit{to{opacity:.55}}
.tm-voile{position:fixed;inset:0;z-index:80;background:#0a0612b8;display:flex;align-items:flex-end;justify-content:center}
.tm-feuille{width:min(520px,100%);max-height:100%;overflow-y:auto;display:grid;gap:12px;padding:26px 18px calc(18px + env(safe-area-inset-bottom));border-radius:30px 30px 0 0;background:#2a1b38;color:#fff;text-align:center;outline:0;animation:tm-monte .28s}
.tm-feuille h2,.tm-bas h2{margin:0;font:900 25px/1.12 var(--pm-texte),system-ui,sans-serif;text-wrap:balance}
.tm-feuille p{margin:0;font:700 17px/1.35 var(--pm-texte),system-ui,sans-serif;text-wrap:balance}
.tm-feuille small{font:700 14px/1.35 var(--pm-texte),system-ui,sans-serif;color:#ffffffd0;text-wrap:balance}
.tm-gros{min-height:54px;padding:8px 18px;border:0;border-radius:20px;background:#ffe27a;color:#14101c;font:900 17px/1.2 var(--pm-texte),system-ui,sans-serif;cursor:pointer}
.tm-gros.creux{background:#ffffff24;color:#fff;font-weight:800}
.tm-gros:disabled{opacity:.5}
.tm{position:fixed;inset:0;z-index:75;overflow:hidden;background:#15110f;color:#fff;font:700 16px/1.4 var(--pm-texte),system-ui,sans-serif}
.tm button:focus-visible,.tm-feuille button:focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
.tm-scene{position:absolute;inset:0;overflow:hidden;max-width:620px;margin:0 auto}
.tm-ville{position:absolute;left:50%;transform:translateX(-50%);background:url(/mini/trois/ville.webp) 0 0/100% 100%;transition:filter 1s}
.tm-scene::after{content:"";position:absolute;inset:calc(var(--mur) + 20px) 0 0;background:linear-gradient(#15110f00,#15110fe6 45%,#15110f 75%);pointer-events:none}
.tm-gens{position:absolute;transition:filter .9s;animation:tm-vient 1.2s cubic-bezier(.3,.9,.3,1)}
.tm-gens canvas,.tm-gens>img{position:absolute;left:50%;top:0;width:100%;height:100%;transform:translateX(-50%);transform-origin:50% 60%}
.tm-gens.ombre{filter:brightness(0) drop-shadow(0 0 9px #ffe2a070)}
.tm-gens.ange{animation:tm-pose .9s cubic-bezier(.3,1.3,.5,1)}
@keyframes tm-vient{from{transform:translateX(-60px);opacity:0}}
@keyframes tm-pose{from{transform:translateY(-260px)}}
.tm.nuit .tm-ville{filter:brightness(.45)}
.tm.nuit .tm-gens{filter:brightness(.5)}
.tm-nom{position:absolute;left:0;right:0;text-align:center;font:400 60px/1 var(--pm-bd),var(--pm-texte),sans-serif;text-shadow:0 3px 18px #000a;animation:tm-pop .4s cubic-bezier(.3,1.6,.5,1)}
@keyframes tm-pop{from{transform:scale(.5);opacity:0}}
.tm-bulle{position:absolute;left:14px;right:14px;width:fit-content;max-width:330px;margin:0 auto;padding:10px 18px 9px;background:#fff;color:#111;border:2.500px solid #111;border-radius:20px;font:400 23px/1.14 var(--pm-bd),var(--pm-texte),sans-serif;text-align:center;text-wrap:balance;animation:tm-pop .28s cubic-bezier(.3,1.6,.5,1)}
.tm-bulle.moi{background:#ffe27a;margin-right:0}
.tm-bulle:not(.moi){margin-left:0}
.tm-bulle::after{content:"";position:absolute;bottom:-11px;left:30%;width:16px;height:16px;background:inherit;border:solid #111;border-width:0 2.500px 2.500px 0;transform:translateX(-50%) rotate(45deg) skew(12deg,12deg)}
.tm-bulle.moi::after{left:70%}
.tm-verre{border:0;background:#0d1226a6;color:#fff;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);cursor:pointer;font:800 16px var(--pm-texte),system-ui,sans-serif}
.tm-haut{position:absolute;inset:calc(10px + env(safe-area-inset-top)) 12px auto;display:flex;justify-content:space-between;align-items:flex-start;z-index:5}
.tm-partir{height:44px;padding:0 18px;border-radius:99px}
.tm-drapeau{width:44px;height:44px;border-radius:50%;display:grid;place-items:center}
.tm-lune{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:9px}
.tm-lune svg{width:50px;height:50px;filter:drop-shadow(0 0 12px #ffe9b066)}
.tm-lune b{font-size:22px;font-weight:900;font-variant-numeric:tabular-nums;text-shadow:0 1px 8px #000}
.tm-lune.peu b{color:#ffb39a}
.tm-dit{position:absolute;z-index:5;left:50%;top:calc(74px + env(safe-area-inset-top));transform:translateX(-50%);margin:0;width:max-content;max-width:88%;padding:10px 18px;border-radius:99px;background:#1c1026e6}
.tm-entendre{position:absolute;z-index:6;left:50%;top:40%;transform:translateX(-50%);min-height:54px;padding:0 26px;border:0;border-radius:99px;background:#ffe27a;color:#14101c;font:900 17px var(--pm-texte),system-ui,sans-serif;white-space:nowrap;cursor:pointer}
.tm-compte{position:absolute;inset:0;display:grid;place-items:center;z-index:9;pointer-events:none;font:400 150px/1 var(--pm-bd),var(--pm-texte),sans-serif;color:#ffe27a;text-shadow:0 4px 30px #000}
.tm-compte b{font-weight:400;animation:tm-pop .35s cubic-bezier(.3,1.6,.5,1)}
.tm-bas{position:absolute;inset:auto 0 0;max-width:520px;margin:0 auto;display:grid;gap:10px;padding:38px 16px calc(18px + env(safe-area-inset-bottom));z-index:4;text-align:center;background:linear-gradient(#15110f00,#15110fd9 60px)}
.tm-bas.nu{background:none;justify-items:center}
.tm-bas p{margin:0;font-size:15px;line-height:1.35;color:#ffffffe0;text-wrap:balance}
.tm-bas .tm-souci{color:#ffb9ad;font-size:16px}
.tm-question{min-height:48px;padding:0 22px;border-radius:99px}
.tm-ranger{min-height:44px;border:0;background:none;color:#fff;font:800 15px var(--pm-texte),system-ui,sans-serif;cursor:pointer}
.tm-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-top:88px}
.tm-duo button{position:relative;min-height:128px;padding:42px 10px 13px;border:0;border-radius:22px;background:#f4f6ff;color:#14101c;display:flex;align-items:center;justify-content:center;font:800 16px/1.2 var(--pm-texte),system-ui,sans-serif;text-wrap:balance;cursor:pointer;animation:tm-tombe .6s cubic-bezier(.3,1.3,.5,1) both}
.tm-duo button.d{background:#a51c24;color:#fff;animation-delay:.18s}
.tm-duo img{position:absolute;left:50%;transform:translateX(-50%);height:126px;max-width:none;bottom:calc(100% - 42px)}
@keyframes tm-tombe{from{opacity:0;transform:translateY(-120px)}}
@keyframes tm-monte{from{opacity:0;transform:translateY(16px)}}
@media (max-height:700px){.tm-duo{padding-top:70px}.tm-duo img{height:104px}.tm-gros{min-height:48px}}
@media (prefers-reduced-motion:reduce){.tm *,.tm-feuille,.tm-place *{animation:none!important;transition:none!important}}
`}</style>
);
