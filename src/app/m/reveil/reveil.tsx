"use client";

/**
 * ⏰ TON RÉVEIL (`docs/univers/reveil.md`) : une place sur le muret de Messages, l'heure et le Mini-moi qui réveille, puis la table de nuit
 * (l'écran presque noir, gardé allumé) jusqu'à l'heure. « Encore 5 minutes » : cinq vraies minutes, puis son pouvoir (`pouvoirs.ts`).
 *
 * UN SITE NE SONNE PAS QUAND IL EST FERMÉ : l'écran le dit. Tout reste sur le téléphone (le serveur ne garde que l'heure, pour prévenir si la page se ferme) ; quand il
 * sonne, il va chercher les mots que ses amis ont laissés (`ami.tsx`) : c'est LEUR Mini-moi qui parle, avec leur vraie voix.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { costume, estRoleMini, roleMini, type CarnetPublic, type RoleMini } from "@/lib/direct/mini-clikme";
import { FERMEE, type Bouche } from "@/lib/direct/live-bouche";
import type { VisageMini } from "@/lib/direct/mini-bouche";
import { AU_REVEIL, ENCORE_MS, REPONSES_DU_MATIN, decaler, enHeure, etatDuReveil, heureDe, prochaineFois, quelJour, reveilRecu, type MonReveil, type MotDuMatin } from "@/lib/direct/mini-reveil";
import { aLui, faconDe, lesSiensDabord, type Facon } from "../collection";
import { EcranMini, Trace, garderIci, lireIci } from "../ecrans";
import { Tete } from "../messagerie";
import { MiniQuiParle, StylesDuLive, memeImage, quiDort, sesTraits } from "../live";
import { AssisSurLeMuret } from "../[jeton]/muret";
import { carillon, arreterDeSonner, chargerVoix, direUneVoix, fermerLeSon, note, ouvrirLeSon, sirene, sonOuvert, veiller } from "./bruits";
import { jouerLePouvoir } from "./pouvoirs";

const cleDe = (jeton: string) => `clikme-reveil-${jeton}`;
const lire = (jeton: string) => reveilRecu(lireIci(cleDe(jeton)), estRoleMini);
/** La nuit est commencée, ou c'est l'heure. */
export const reveilEnRoute = (jeton: string) => ["attend", "sonne"].includes(etatDuReveil(lire(jeton), Date.now()));
/** Celui qui réveille : celui qu'il a choisi, ou son Démon, ou celui qui joue. */
const quiReveille = (c: CarnetPublic, r: MonReveil): RoleMini => (r.role && aLui(c, r.role) ? r.role : aLui(c, "demon") ? "demon" : c.role);

/** Les yeux fermés, dès que son visage a été trouvé. */
function useEndormi(image: string, essai?: unknown): string {
  const [dort, setDort] = useState({ de: "", image: "" });
  useEffect(() => {
    let parti = false;
    void quiDort(image).then(
      (x) => parti || !x || setDort({ de: image, image: x }),
      () => undefined,
    );
    return () => void (parti = true);
  }, [image, essai]);
  return dort.de === image ? dort.image : image;
}

/** Ceux dont un mot l'attend. */
const quiAttend = (c: CarnetPublic) => c.amis.filter((a) => a.reveil);
const enListe = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(", ")} et ${x.at(-1)}` : x[0]);

/** 😴 Sur le muret, à côté de lui : celui qui le réveillera dort déjà. */
export function PlaceDuReveil({ c, jeton, ici, ouvrir }: { c: CarnetPublic; jeton: string; /** celui dont le muret a le décor */ ici: RoleMini; ouvrir: () => void }) {
  const [r] = useState(() => lire(jeton));
  const regle = Boolean(r.role);
  const image = useEndormi(aLui(c, quiReveille(c, r))?.image ?? "");
  const mots = quiAttend(c);
  return (
    <button type="button" className="pm-siege rv-place" onClick={ouvrir} aria-label={`Ton réveil${regle ? `, ${enHeure(r.heure)}` : ""}${mots.length ? `. Un mot de ${enListe(mots.map((a) => a.prenom))} t’attend` : ""}`} data-place-du-reveil={r.heure}>
      <Styles />
      <em>Z</em>
      <em className="deux">z</em>
      <AssisSurLeMuret role={ici} image={image} />
      {mots.length ? (
        <span className="rv-attend" data-mot-attend={mots.length}>
          <Tete image={mots[0].montre?.image} nom={mots[0].prenom} taille={38} />
        </span>
      ) : null}
      <b>{regle ? enHeure(r.heure) : "Réveil"}</b>
    </button>
  );
}

type Vue = "regle" | "nuit" | "sonne" | "pouvoir" | "fin";
const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Appel = (action: string, plus?: Record<string, unknown>) => Promise<unknown>;

export function Reveil({ c, jeton, appel, essai: aEssayer, avoir, fermer }: { c: CarnetPublic; jeton: string; appel: Appel; /** de l'onglet Mini-moi : son pouvoir, tout de suite */ essai?: RoleMini; avoir: (r: RoleMini, f: Facon) => void; fermer: () => void }) {
  const [r, setR] = useState(() => lire(jeton));
  const [vue, setVue] = useState<Vue>(() => (aEssayer ? "pouvoir" : reveilEnRoute(jeton) ? "nuit" : "regle"));
  /** le pouvoir joué pour voir, le soir */
  const [essai, setEssai] = useState(Boolean(aEssayer));
  const [maintenant, setMaintenant] = useState(() => new Date());
  const garder = useCallback(
    (x: MonReveil) => {
      // (🔔 la page se ferme pendant la nuit : le serveur a l'heure, et prévient)
      if (x.quand !== lire(jeton).quand) void appel("regler-reveil", { quand: x.quand });
      garderIci(cleDe(jeton), JSON.stringify(x));
      setR(x);
    },
    [jeton, appel],
  );

  // ── qui réveille, et son visage
  const [vu, setVu] = useState<RoleMini>(() => aEssayer ?? quiReveille(c, r));
  /** ce que ses amis lui ont laissé (il l'apprend quand ça sonne), et celui qui parle */
  const [mots, setMots] = useState<MotDuMatin[]>([]);
  const [k, setK] = useState(0);
  const attendent = quiAttend(c);
  const invite = vue === "regle" || (vue === "pouvoir" && essai) ? undefined : mots[k];
  const role = invite?.role ?? vu;
  const sien = invite ?? aLui(c, vu);
  const image = memeImage(sien?.image ?? costume(vu));
  const [traits, setTraits] = useState<Record<string, VisageMini>>({});
  const aChercher = Boolean(sien) && !(image in traits);
  useEffect(() => {
    if (!aChercher) return;
    let parti = false;
    const poser = (t: VisageMini) => parti || setTraits((x) => ({ ...x, [image]: t }));
    void sesTraits(image).then(poser, () => poser(null));
    return () => void (parti = true);
  }, [aChercher, image]);
  const sesTraitsIci = sien ? traits[image] : null;
  const endormi = useEndormi(image, sesTraitsIci);
  const perso = AU_REVEIL[vu];

  // ── ce qu'il dit : sa bouche bouge le temps de le lire (sans voix)
  const parle = useRef({ de: 0, a: 0 });
  const yeux = useRef(false);
  const [dit, setDit] = useState({ mots: "", n: 0 });
  const dire = useCallback((mots: string) => {
    const de = performance.now();
    parle.current = { de, a: mots ? de + 600 + mots.length * 45 : 0 };
    setDit((x) => ({ mots, n: x.n + 1 }));
  }, []);
  const [titre, setTitre] = useState("");
  const saVoix = useRef<(() => Bouche) | null>(null);
  const bouche = useCallback((): Bouche => {
    if (saVoix.current) return saVoix.current();
    const t = performance.now();
    const { de, a } = parle.current;
    if (t > a) return FERMEE;
    const s = (t - de) / 1000;
    return { ouverture: Math.max(0, Math.sin(s * 17) * 0.45 + Math.sin(s * 7.3) * 0.3 + 0.12), forme: Math.sin(s * 5.1) * 0.7 };
  }, []);
  const dort = useCallback(() => yeux.current, []);

  // ── la nuit : l'heure, l'écran gardé allumé, et le moment de sonner
  const [muet, setMuet] = useState(false);
  const [veille, setVeille] = useState(true);
  const deNuit = vue === "nuit";
  useEffect(() => {
    if (!deNuit) return;
    const battre = () => {
      // (relu à chaque fois : une seule vérité, même si la page est ouverte deux fois)
      const x = lire(jeton);
      const etat = etatDuReveil(x, Date.now());
      setMaintenant(new Date());
      setMuet(!sonOuvert());
      if (etat === "sonne") {
        setR(x);
        setVue("sonne");
      } else if (etat !== "attend") {
        garder({ ...x, quand: 0, encore: false });
        setVue("regle");
      }
    };
    const t0 = window.setTimeout(battre, 0);
    const t = window.setInterval(battre, 1000);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
    };
  }, [deNuit, jeton, garder]);
  const allume = deNuit || vue === "sonne" || (vue === "pouvoir" && !essai);
  useEffect(() => {
    if (!allume) return;
    let verrou: WakeLockSentinel | null = null;
    let parti = false;
    const garderAllume = async () => {
      if (document.visibilityState !== "visible" || (verrou && !verrou.released)) return;
      const v = await navigator.wakeLock?.request("screen").catch(() => null);
      if (parti) return void v?.release();
      verrou = v ?? null;
      setVeille(Boolean(v));
    };
    void garderAllume();
    document.addEventListener("visibilitychange", garderAllume);
    return () => {
      parti = true;
      document.removeEventListener("visibilitychange", garderAllume);
      void verrou?.release().catch(() => undefined);
    };
  }, [allume]);
  useEffect(() => fermerLeSon, []);

  // ── il sonne
  const deuxieme = r.encore === true;
  const demande = useRef(false);
  useEffect(() => {
    if (vue !== "sonne" || demande.current) return;
    demande.current = true;
    // (sans réseau : son propre Mini-moi le réveille)
    void appel("mes-reveils").then((x) => setMots((x as { mots?: MotDuMatin[] } | null)?.mots ?? []));
  }, [vue, appel]);
  const sesMots = vue === "sonne" && !deuxieme && mots.length > 0;
  useEffect(() => {
    if (!sesMots) return;
    let parti = false;
    let couper = () => {};
    const attendre = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms));
    const voix = mots.map((m) => (m.voix ? chargerVoix(m.voix) : null));
    void (async () => {
      // (chacun son tour, et on recommence tant que personne ne se lève)
      for (let i = 0; !parti; i = (i + 1) % mots.length) {
        setK(i);
        setMaintenant(new Date());
        dire("");
        carillon();
        await attendre(2200);
        const son = await voix[i];
        if (parti) return;
        if (son) arreterDeSonner();
        const v = son && direUneVoix(son);
        if (v) {
          couper = v.couper;
          saVoix.current = v.bouche;
          await v.fini;
          saVoix.current = null;
        } else {
          dire(mots[i].mot || "Ma voix t’attend dans Messages.");
          await attendre(3500 + mots[i].mot.length * 60);
        }
        if (!parti) await attendre(900);
      }
    })();
    const trop = window.setInterval(() => etatDuReveil(lire(jeton), Date.now()) === "passe" && setVue("nuit"), 30_000);
    return () => {
      parti = true;
      couper();
      saVoix.current = null;
      window.clearInterval(trop);
      arreterDeSonner();
    };
  }, [sesMots, mots, dire, jeton]);
  useEffect(() => {
    if (vue !== "sonne" || sesMots) return;
    if (deuxieme) sirene();
    else carillon();
    const mots = deuxieme ? ["Cinq minutes, j’ai dit.", "C’est l’heure."] : AU_REVEIL[vu].mots;
    let k = 0;
    const suivant = () => {
      dire(mots[k++ % mots.length]);
      setMaintenant(new Date());
    };
    const t0 = window.setTimeout(suivant, 500);
    const t = window.setInterval(suivant, 3200);
    // (personne n'est là : au bout d'une heure, il se tait)
    const trop = window.setInterval(() => etatDuReveil(lire(jeton), Date.now()) === "passe" && (arreterDeSonner(), setVue("nuit")), 30_000);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
      window.clearInterval(trop);
      arreterDeSonner();
    };
  }, [vue, sesMots, deuxieme, vu, dire, jeton]);

  // ── son pouvoir
  const boite = useRef<HTMLDivElement | null>(null);
  const zone = useRef<HTMLDivElement | null>(null);
  const toile = useRef<HTMLCanvasElement | null>(null);
  const actions = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (vue !== "pouvoir") return;
    const fin = new AbortController();
    void jouerLePouvoir(role, {
      boite: boite.current!,
      zone: zone.current!,
      toile: toile.current!,
      actions: actions.current!,
      lui: () => boite.current?.querySelector<HTMLElement>(".lv-tuile canvas, .lv-tuile img") ?? null,
      dire,
      titre: setTitre,
      dort: (oui) => void (yeux.current = oui),
      prenom: c.prenom,
      calme: calme(),
      fin: fin.signal,
    })
      .catch((e) => {
        if (!fin.signal.aborted) console.warn("[réveil] pouvoir", e);
      })
      .then(() => {
        if (fin.signal.aborted) return;
        yeux.current = false;
        dire("");
        setTitre("");
        setVue(essai ? "regle" : "fin");
      });
    return () => {
      fin.abort();
      yeux.current = false;
    };
    // (le prénom et l'essai ne changent pas pendant qu'il joue)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vue, role]);

  // ── la journée commence
  const sortir = useRef(fermer);
  useEffect(() => void (sortir.current = fermer), [fermer]);
  useEffect(() => {
    if (vue !== "fin") return;
    const t0 = window.setTimeout(() => dire(`Bonne journée, ${c.prenom}.`), 200);
    // (un ami l'a réveillé : il peut lui répondre)
    const t = mots.length ? 0 : window.setTimeout(() => sortir.current(), 3000);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t);
    };
  }, [vue, c.prenom, dire, mots.length]);
  const repondre = (texte: string) => {
    if (texte) void appel("mot", { ami: mots[k].ami, texte });
    if (k + 1 < mots.length) setK(k + 1);
    else fermer();
  };
  const direAMesAmis = (quoi: "encore" | "debout") => mots.forEach((m) => void appel("dire-reveil", { ami: m.ami, message: m.id, quoi }));

  const choisir = (role: RoleMini) => {
    setVu(role);
    dire("");
    if (aLui(c, role)) garder({ ...r, role });
  };
  const bonneNuit = () => {
    ouvrirLeSon();
    veiller(true);
    // (trois notes : le son marche, et il est assez fort)
    [523, 659, 784].forEach((f, i) => note(f, 0.1 + i * 0.16, 1, 0.3));
    dire("");
    garder({ ...r, role: vu, quand: prochaineFois(r.heure, new Date()).getTime(), encore: false });
    setMaintenant(new Date());
    setVue("nuit");
  };
  const debout = () => {
    arreterDeSonner();
    garder({ ...r, quand: 0, encore: false });
    direAMesAmis("debout");
    setK(0);
    setVue("fin");
  };
  const encore = () => {
    arreterDeSonner();
    dire("");
    direAMesAmis("encore");
    setK(0);
    garder({ ...r, quand: Date.now() + ENCORE_MS, encore: true });
    setVue("nuit");
  };
  const leurTour = () => {
    garder({ ...r, quand: 0, encore: false });
    setMaintenant(new Date());
    direAMesAmis("debout");
    setVue("pouvoir");
  };

  if (vue === "nuit")
    return (
      <EcranMini plein dessus={
        <div className="pm-dessus rv-nuit" role="dialog" aria-modal="true" aria-label="La nuit" data-reveil="nuit" onPointerDown={() => (ouvrirLeSon(), veiller(true), setMuet(false))}>
          <Styles />
          <time data-l-heure>{heureDe(maintenant)}</time>
          <p>{r.encore ? "Encore un peu. Cinq minutes, pas six." : `${attendent.length ? enListe(attendent.map((a) => a.prenom)) : nomIci(vu)} te ${attendent.length > 1 ? "réveillent" : "réveille"} à ${enHeure(r.heure)}`}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={endormi} alt="" />
          <div>
            <p className="rv-aide" role={muet || !veille ? "alert" : undefined}>
              {muet ? "Touche l’écran, sinon tu n’entendras rien." : veille ? "Laisse ClikMe ouvert, ton téléphone branché et le son monté." : "Ici, ton écran peut s’éteindre, et je ne sonnerai pas. Dans les réglages de ton téléphone, mets la veille sur « Jamais » pour cette nuit."}
            </p>
            <button type="button" onClick={() => (garder({ ...r, quand: 0, encore: false }), fermerLeSon(), setVue("regle"))} data-arreter-le-reveil>
              {r.encore ? "Je me lève" : "Arrêter le réveil"}
            </button>
          </div>
        </div>
      }>
        {null}
      </EcranMini>
    );
  const quand = prochaineFois(r.heure, maintenant);
  const facon = aLui(c, vu) ? null : faconDe(c, vu, true);
  return (
    <EcranMini plein decor={role} dessus={
      <div className="pm-dessus rv" role="dialog" aria-modal="true" aria-label="Ton réveil" ref={boite} data-reveil={vue} data-reveille-par={role} data-de-la-part-de={invite?.prenom}>
        <StylesDuLive />
        <Styles />
        <div className={sien ? "rv-lui" : "rv-lui pas"} key={invite?.id ?? vu}>
          <MiniQuiParle j={{ role, image, traits: sesTraitsIci }} bouche={bouche} dort={dort} nom={roleMini(role).nom} />
        </div>
        <i className="rv-ombre" />
        <div className="rv-zone" ref={zone} />
        {vue === "regle" ? (
          <>
            <button type="button" className="rv-x" onClick={fermer} aria-label="Retour" data-quitter-le-reveil>
              <Trace t="retour" />
            </button>
            <div className="rv-titre regle">
              <span>{quelJour(quand, maintenant)}, à</span>
              <div>
                <button type="button" onClick={() => garder({ ...r, heure: decaler(r.heure, -5) })} aria-label="Cinq minutes plus tôt" data-plus-tot>
                  <Trace t="moins" />
                </button>
                {/* (l'heure s'écrit comme partout ici ; dessous, la roue du téléphone) */}
                <label>
                  <b>{enHeure(r.heure)}</b>
                  <input type="time" value={r.heure} onClick={(e) => montrerLaRoue(e.currentTarget)} onChange={(e) => e.target.value && garder({ ...r, heure: e.target.value.slice(0, 5) })} aria-label="L’heure du réveil" data-heure-du-reveil />
                </label>
                <button type="button" onClick={() => garder({ ...r, heure: decaler(r.heure, 5) })} aria-label="Cinq minutes plus tard" data-plus-tard>
                  <Trace t="plus" />
                </button>
              </div>
            </div>
            <div className="rv-bas">
              {attendent.length ? <p className="rv-mot" data-mots-du-soir>{attendent.length > 1 ? `${enListe(attendent.map((a) => a.prenom))} t’ont laissé un mot. Leurs Mini-moi parleront les premiers.` : `${attendent[0].prenom} t’a laissé un mot. Son Mini-moi parlera le premier.`}</p> : null}
              <h2>{roleMini(vu).nom}</h2>
              <p>
                {perso.c} Si tu repousses, {perso.p}.
              </p>
              <div className="rv-choix" role="radiogroup" aria-label="Qui te réveille ?">
                {lesSiensDabord(c).map((x) => (
                  <button key={x} type="button" role="radio" aria-checked={x === vu} aria-label={`${roleMini(x).nom}${aLui(c, x) ? "" : ", pas encore à toi"}`} className={aLui(c, x) ? "" : "pas"} onClick={() => choisir(x)} data-reveil-en={x}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={aLui(c, x)?.image ?? costume(x)} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="rv-petit"
                onClick={() => {
                  ouvrirLeSon();
                  dire("");
                  setEssai(true);
                  setMaintenant(new Date());
                  setVue("pouvoir");
                }}
                data-essayer-son-pouvoir
              >
                Essayer son pouvoir
              </button>
              {facon ? (
                <button type="button" className="rv-gros" disabled={facon.quoi === "arrive"} onClick={() => avoir(vu, facon.quoi)} data-garder-pour-le-reveil={facon.quoi}>
                  {facon.mot}
                </button>
              ) : (
                <button type="button" className="rv-gros" onClick={() => (setEssai(false), bonneNuit())} data-bonne-nuit>
                  Bonne nuit
                </button>
              )}
              <small>Il sonne si ClikMe reste ouvert, près de ton lit. Pour un rendez-vous important, garde aussi ton réveil habituel.</small>
            </div>
          </>
        ) : (
          <div className="rv-titre" aria-live="polite">
            <b>{heureDe(maintenant)}</b>
            <span data-titre-du-reveil>{vue === "pouvoir" ? titre : invite && vue === "sonne" ? `${invite.prenom} te réveille` : ""}</span>
          </div>
        )}
        {dit.mots ? (
          <p className={dit.mots.length > 60 ? "rv-dit long" : "rv-dit"} key={dit.n} role="status" data-il-dit>
            {dit.mots}
          </p>
        ) : null}
        <canvas className="rv-toile" ref={toile} />
        <div className="rv-actions" ref={actions} hidden={vue !== "pouvoir"} />
        {vue === "fin" && invite ? (
          <div className="rv-actions" data-repondre-a={invite.ami}>
            <p>Une réponse pour {invite.prenom} ?</p>
            {REPONSES_DU_MATIN.map((t, i) => (
              <button key={t} type="button" className="rv-verre" onClick={() => repondre(t)} data-reponse-du-matin={i}>
                {t}
              </button>
            ))}
            <button type="button" className="rv-petit" onClick={() => repondre("")} data-plus-tard-la-reponse>
              Plus tard
            </button>
          </div>
        ) : null}
        {vue === "sonne" ? (
          <div className="rv-actions" onPointerDown={ouvrirLeSon}>
            {deuxieme ? (
              <button type="button" className="rv-gros" onClick={leurTour} data-c-est-bon>
                C’est bon, c’est bon…
              </button>
            ) : (
              <>
                <button type="button" className="rv-gros" onClick={debout} data-debout>
                  Je suis debout
                </button>
                <button type="button" className="rv-verre" onClick={encore} data-encore>
                  Encore 5 minutes
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>
    }>
      {null}
    </EcranMini>
  );
}
/** (sur un ordinateur, toucher l'heure n'ouvre rien sans cela) */
const montrerLaRoue = (e: HTMLInputElement) => {
  try {
    e.showPicker?.();
  } catch {
    /* (elle s'ouvre toute seule) */
  }
};
const nomIci = (r: RoleMini) => (r === "normal" ? "Ton Mini-moi" : roleMini(r).nom.replace(/^Mon /, "Ton ").replace(/^Moi /, "Toi "));

export const Styles = () => (
  <style href="clikme-reveil" precedence="default">{`
.pm-siege.rv-place{min-width:104px}
.pm-siege.rv-place>b{color:#ffe27a}
.rv-place .pm-vivant>img:not(.pm-nuage){rotate:4deg;transform-origin:50% 80%}
.rv-place em{position:absolute;z-index:3;left:64%;top:-16px;font:400 24px/1 var(--pm-bd),sans-serif;color:#e4ebff;text-shadow:0 2px 8px #0a1030;animation:rv-z 3.2s linear infinite}
.rv-place em.deux{font-size:18px;animation-delay:-1.6s}
@keyframes rv-z{0%{transform:translate(-8px,26px) scale(.5);opacity:0}25%,60%{opacity:1}to{transform:translate(18px,-14px) scale(1.15) rotate(12deg);opacity:0}}
.rv{user-select:none;-webkit-user-select:none;touch-action:manipulation}
.rv button,.rv-nuit button{font-family:inherit;color:inherit;border:0;cursor:pointer}
.rv-lui{position:absolute;inset:0;display:flex}
.rv .lv-tuile canvas,.rv .lv-tuile img{top:auto;bottom:-7%;height:min(92%,175vw)}
.rv[data-reveil=regle] .lv-tuile canvas,.rv[data-reveil=regle] .lv-tuile img{bottom:1%}
.rv .rv-lui.pas .lv-tuile img{filter:brightness(.5) saturate(.6)}
.rv-ombre{position:absolute;inset:0;background:linear-gradient(#0b0610b0,#0b061000 30%,#0b061000 52%,#0b0610e0 84%);pointer-events:none}
.rv-zone{position:absolute;inset:0;overflow:hidden;pointer-events:none}.rv-zone>*{position:absolute}
.rv-toile{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none}.rv-toile.la{pointer-events:auto;touch-action:none;cursor:grab}
.rv-x{position:absolute;z-index:5;left:10px;top:calc(10px + env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#0000004d}
.rv-titre{position:relative;z-index:3;margin-top:calc(22px + env(safe-area-inset-top));padding:0 16px;text-align:center;text-shadow:0 2px 18px #0009;pointer-events:none}
.rv-titre b{display:block;font-size:clamp(60px,11dvh,92px);line-height:1;font-weight:800;font-variant-numeric:tabular-nums}
.rv-titre span{display:block;font-size:20px;font-weight:800;line-height:1.25;text-wrap:balance}
.rv-titre.regle{pointer-events:auto;margin-top:calc(18px + env(safe-area-inset-top))}
.rv-titre.regle>div{display:flex;align-items:center;justify-content:center;gap:10px}
.rv-titre.regle button{width:48px;height:48px;flex:none;border-radius:50%;display:grid;place-items:center;background:#1c1026a6}
.rv-titre label{position:relative;min-width:174px;cursor:pointer}
.rv-titre.regle b{font-size:clamp(46px,8dvh,68px);line-height:1.15}
.rv-titre input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
.rv-titre label:focus-within b{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:8px}
.rv-bas,.rv-actions{position:absolute;z-index:3;inset:auto 0 0;margin:0 auto;width:min(520px,100%);padding:0 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
.rv-actions{z-index:5;pointer-events:none}.rv-actions>*{pointer-events:auto}.rv-actions[hidden]{display:none}
.rv-toile.la~.rv-actions>p{pointer-events:none}
.rv-bas h2{margin:0;font-size:26px;line-height:1.1;font-weight:800}
.rv-bas p{margin:0;font-size:17px;line-height:1.3;text-wrap:balance}
.rv-bas small{font-size:14px;line-height:1.3;color:#ffffffd0;text-wrap:balance}
.rv-actions p{margin:0;font-size:20px;font-weight:800;text-shadow:0 2px 10px #000}
.rv-gros,.rv-verre{width:100%;min-height:58px;padding:8px 16px;border-radius:999px;font-weight:800;font-size:19px;line-height:1.15}
.rv .rv-gros{background:#ffe27a;color:#1c1026}.rv .rv-gros:disabled{opacity:.55}
.rv-verre{background:#3a2c46e0}
.rv-petit{min-height:44px;padding:0 20px;border-radius:999px;background:#3a2c46d9;font-weight:800;font-size:16px}
.rv-gros.plus{min-height:76px;font-size:27px}.rv-gros.enorme{min-height:112px;border-radius:38px;font-size:32px;line-height:1}
.rv-actions .deux{display:flex;gap:10px;width:100%}.rv-actions .deux>*{flex:1}
.rv-choix{display:flex;gap:9px;overflow-x:auto;align-self:stretch;margin:0 -16px;padding:5px 16px;scrollbar-width:none;scroll-snap-type:x proximity}
.rv-choix::before,.rv-choix::after{content:"";margin:auto}
.rv-choix button{flex:none;width:58px;height:58px;border-radius:50%;padding:0;overflow:hidden;background:#4a3a58;box-shadow:0 0 0 2px #ffffff45;scroll-snap-align:center}
.rv-choix img{width:100%;height:150%;object-fit:cover;object-position:50% 0;display:block}
.rv-choix .pas img{filter:brightness(.4) saturate(.5)}
.rv-choix [aria-checked=true]{box-shadow:0 0 0 4px #ffe27a}
.rv-dit{position:absolute;z-index:3;left:50%;bottom:calc(190px + env(safe-area-inset-bottom));translate:-50%;margin:0;width:max-content;max-width:min(440px,88%);background:#fff;color:#111;border:3px solid #111;border-radius:22px;padding:12px 20px 10px;font:400 28px/1.1 var(--pm-bd),sans-serif;text-align:center;text-wrap:balance;animation:rv-pop .3s cubic-bezier(.3,1.6,.5,1)}
@keyframes rv-pop{from{transform:scale(.4);opacity:0}}
.rv-dit.long{font-size:22px}
.rv[data-reveil=fin] .rv-dit{bottom:calc(330px + env(safe-area-inset-bottom))}
.rv-attend{position:absolute;z-index:3;right:0;top:8px;border-radius:50%;box-shadow:0 0 0 3px #ffe27a}
.rv-bas .rv-mot{padding:8px 16px;border-radius:18px;background:#ffe27a;color:#1c1026;font-weight:800;font-size:16px}
.rv-titre.ami h2{margin:0 44px;font-size:26px;line-height:1.15;text-wrap:balance}
.rv-ecrire .lv-tuile canvas,.rv-ecrire .lv-tuile img{bottom:4%}
.rv-barre{align-self:stretch}
.rv-carte q{flex-basis:100%;quotes:none;font:400 24px/1.15 var(--pm-bd),sans-serif;overflow-wrap:anywhere}
.rv-carte .pm-vocal small,.rv-carte .pm-vocal span{color:inherit}
.lv-carte .rv-petite{flex-basis:100%;font-size:15px}
.rv-plein,.rv-eclat,.rv-brume,.rv-projos{inset:0}.rv-eclat{background:#fff}
.rv-brume{background:radial-gradient(#0000 30%,#0c1508e6);opacity:0}
.rv-lampe{inset:-25%;background:radial-gradient(circle at 50% 42%,#ffdc9a30,#0000 18%,#05040bdb 44%);animation:rv-lampe 3.2s ease-in-out infinite alternate}
@keyframes rv-lampe{from{transform:translateX(-7%)}to{transform:translateX(7%)}}
.rv-projos i{position:absolute;top:-12%;width:58%;height:130%;background:linear-gradient(#fff6d699,#fff6d600 80%);clip-path:polygon(46% 0,54% 0,100% 100%,0 100%);transform-origin:50% 0;animation:rv-projo 1.5s ease-in-out infinite alternate}
.rv-projos i:first-child{left:-12%}.rv-projos i:last-child{right:-12%;animation-delay:-.7s}
@keyframes rv-projo{from{rotate:-20deg}to{rotate:20deg}}
.rv-compte{left:0;right:0;top:24%;text-align:center;font:400 190px/1 var(--pm-bd),sans-serif;color:#ffe27a;-webkit-text-stroke:14px #111;paint-order:stroke fill}
.rv-compte.nom{top:52%}
.rv-jauge{width:100%;height:16px;border-radius:9px;background:#000a;overflow:hidden}.rv-jauge i{display:block;height:100%;width:0;background:#ffe27a}
.pm-dessus.rv-nuit{background:#000;color:#ffffff8f;align-items:center;text-align:center;padding:calc(12dvh + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom))}
.rv-nuit time{font-size:clamp(84px,25vw,150px);line-height:1;font-weight:700;font-variant-numeric:tabular-nums}
.rv-nuit p{margin:12px 0 0;font-size:18px;text-wrap:balance}
.rv-nuit>img{flex:1;min-height:0;max-width:100%;object-fit:contain;filter:brightness(.34) saturate(.7);margin:10px 0}
.rv-nuit>div{max-width:440px;display:grid;gap:14px;justify-items:center}
.rv-nuit .rv-aide{margin:0;font-size:16px}.rv-nuit .rv-aide[role=alert]{color:#ffe27a}
.rv-nuit button{min-height:48px;padding:0 24px;border-radius:999px;background:#ffffff1a;font-weight:800;font-size:17px;color:#ffffffb0}
@media(max-height:700px){.rv-bas{gap:8px}.rv-bas h2{font-size:22px}.rv-bas p{font-size:15px}.rv-choix button{width:50px;height:50px}.rv-dit{font-size:24px;bottom:150px}.rv-gros,.rv-verre{min-height:52px}}
@media(prefers-reduced-motion:reduce){.rv *,.rv-place em{animation:none!important}.rv-place em.deux{display:none}}
`}</style>
);
