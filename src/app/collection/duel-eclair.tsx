"use client";
/**
 * ⚔️ LE DUEL ÉCLAIR, À L'ÉCRAN (phase 2, lots D1 et D2 — `src/lib/direct/duel-eclair.ts`, `docs/univers/suite.md`, 2.4 et
 * 2.5 ; maquette du parcours validée le 2 décembre 2026, étapes « Qui lance le duel ? » et « Le duel, sur scène »).
 *
 * - `DuelsDuCamp` : sous « ✓ Ta figurine a rejoint sa tribune », les duels sur ce moment (« ▶ Regarder ») et « ⚔️ Lancer
 *   mon propre duel » ;
 * - `PropositionDuel` : un visage contre un visage, un bouton (« ⚔️ Le défier », « Quelqu'un d'autre »), et le défi ouvert ;
 * - `SceneDuel` : la scène — la vidéo reste au-dessus (l'écran du fond), les deux figurines devant, les deux tribunes de
 *   chaque côté ; les tours joués ; à moi : 🎙 ma voix (30 s, lot D3), 🪧 une pancarte (40 signes) ou ⏪ une preuve (3 s
 *   de la vidéo). 🚶 (lot D4) La salle qui traverse : je suis dans une tribune (celle de mon camp, au départ), « 🚶 Passer
 *   chez Léa » ; la lumière penche vers la tribune la plus pleine ; « ❤️ à Léa », des visages (le nombre : à elle seule).
 */
import { useEffect, useRef, useState } from "react";
import type { CampsVus } from "@/lib/direct/camps";
import { BoutonEpisode, EpisodeDuel } from "./episode-duel";
import { ARMES_DUEL, DUEL, MENTIONS_DUEL, PHRASES_DUEL as P, type ArmeDuel, type CleMention, type CoteDuel, type DuelVu, type JoueurDuel, type SalleDuel, type SpectateurDuel, type TourDuel } from "@/lib/direct/duel-eclair";
import { PHRASES_DUEL_DIRECT as PDD } from "@/lib/direct/duel-direct";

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
function CaseAccord({ coche, onChange }: { coche: boolean; onChange: (oui: boolean) => void }) {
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
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-lancer", id: video, ...(t !== null ? { t } : {}), accord, ...corps });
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

/** 🎙 Le tour d'une voix : on l'écoute, ses sous-titres dessous. */
function TourVoix({ tour }: { tour: TourDuel }) {
  const [joue, setJoue] = useState(false);
  const a = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => a.current?.pause(), []);
  const basculer = () => {
    if (!tour.son) return;
    if (!a.current) a.current = new Audio(tour.son);
    const x = a.current;
    if (joue) {
      x.pause();
      return setJoue(false);
    }
    x.currentTime = 0;
    x.onended = () => setJoue(false);
    x.onerror = () => setJoue(false);
    setJoue(true);
    void x.play().catch(() => setJoue(false));
  };
  return (
    <span className="de-tour voix" data-tour={tour.de} data-arme-tour="voix">
      <button type="button" data-ecouter-voix disabled={!tour.son} onClick={basculer}>
        {joue ? "■" : P.voixEcoute(tour.duree ?? 0)}
      </button>
      {tour.texte && <small data-sous-titres>« {tour.texte} »</small>}
    </span>
  );
}

/** ❤️ Les visages de ceux qui ont donné un ❤️ à ce joueur (jamais leur nombre, sauf à lui, plus bas). */
function Coeurs({ l, cote }: { l?: SpectateurDuel[]; cote: CoteDuel }) {
  if (!l?.length) return null;
  return (
    <span className="de-coeurs" data-coeurs-de={cote}>
      <i aria-hidden="true">❤️</i>
      {l.map((x) => (
        <Visage key={x.q} src={x.figurine} prenom={x.prenom} taille={18} />
      ))}
    </span>
  );
}

const etatTexte = (d: DuelVu) =>
  // (⚔️ lot L2 : joué en direct, l'heure ne compte pas)
  d.etat === "fini" && d.direct ? PDD.fini : d.etat === "attend-b" ? (d.b ? P.attendB(d.b.prenom) : P.attendOuvert) : d.etat === "attend-a" ? P.attendA(d.a.prenom) : d.etat === "fini" ? P.fini : P.eteint;

function TourVu({ tour, onRejouer }: { tour?: TourDuel; onRejouer: (t: number) => void }) {
  if (!tour) return <span className="de-tour vide">…</span>;
  if (tour.arme === "voix") return <TourVoix tour={tour} />;
  if (tour.arme === "pancarte")
    return (
      <span className="de-tour pancarte" data-tour={tour.de}>
        🪧 {tour.texte}
      </span>
    );
  return (
    <button type="button" className="de-tour preuve" data-tour={tour.de} onClick={() => onRejouer(tour.t ?? 0)}>
      {P.revoir(tour.t ?? 0)}
    </button>
  );
}

/** ⚔️ Le duel, sur scène : la vidéo au-dessus, les deux figurines, les deux tribunes, les tours ; mon tour. */
export function SceneDuel({
  duel,
  camps,
  duree,
  seconde,
  onRejouer,
  onMaj,
  onFermer,
}: {
  duel: DuelVu;
  camps?: CampsVus;
  duree: number;
  seconde: () => number;
  onRejouer: (t: number) => void;
  onMaj: (d: DuelVu) => void;
  onFermer: () => void;
}) {
  const [arme, setArme] = useState<ArmeDuel | null>(null);
  const [texte, setTexte] = useState("");
  const [debut, setDebut] = useState(() => Math.max(0, Math.floor(duel.t ?? seconde())));
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  const [voix, setVoix] = useState<VoixPrete | null>(null);
  // 🤝 (lot E4) ma case d'accord, si je relève le défi
  const [accord, setAccord] = useState(false);
  // 🚶 (lot D4) la salle : lue à l'ouverture, et après chaque geste (rien n'est relu tout seul)
  const [salle, setSalle] = useState<SalleDuel | null>(null);
  const [bouge, setBouge] = useState(false);
  // 🎬 (phase 3, E1) l'épisode, après 21 h
  const [episode, setEpisode] = useState(false);
  useEffect(() => {
    let vivant = true;
    void poster<{ salle?: SalleDuel }>({ action: "duel-salle", id: duel.video, duel: duel.id }).then((r) => vivant && r.j.salle && setSalle(r.j.salle));
    return () => {
      vivant = false;
    };
  }, [duel.video, duel.id, duel.etat]);
  const bouger = async (corps: { cote: CoteDuel } | { coeur: CoteDuel } | { mention: CleMention; pour: CoteDuel }, apres: string) => {
    if (bouge) return;
    setBouge(true);
    const r = await poster<{ salle?: SalleDuel }>({ action: "duel-bouger", id: duel.video, duel: duel.id, ...corps });
    setBouge(false);
    if (!r.ok || !r.j.salle) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    setSalle(r.j.salle);
    setNote(apres);
  };
  const prenomDe = (c: CoteDuel) => (c === "a" ? (duel.a.moi ? "toi" : duel.a.prenom) : duel.b ? (duel.b.moi ? "toi" : duel.b.prenom) : "📣");
  const tourDe = (x: "a" | "b") => duel.tours.find((y) => y.de === x);
  const tribune = (n: 1 | 2): SpectateurDuel[] => (salle ? salle.tribunes[n === duel.a.camp ? "a" : "b"] : (camps?.cotes[n - 1]?.qui.filter((x) => x.q !== duel.a.q && x.q !== duel.b?.q).slice(0, 4) ?? []));
  const campA = duel.a.camp;
  const campB: 1 | 2 = campA === 1 ? 2 : 1;
  const finPreuve = Math.max(0, Math.floor(duree - DUEL.preuveS));
  const jouer = async () => {
    if (!arme || occupe || (arme === "voix" && !voix)) return;
    setOccupe(true);
    if (arme === "voix") setNote(P.voixEnvoi);
    let corps: Record<string, unknown>;
    try {
      corps = arme === "voix" && voix ? { son: await enDataUrl(voix.blob), duree: voix.duree } : arme === "pancarte" ? { texte } : { t: debut };
    } catch {
      setOccupe(false);
      return setNote("Ça n’a pas marché. Réessaie.");
    }
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-jouer", id: duel.video, duel: duel.id, arme, ...(duel.aMoi === "b" ? { accord } : {}), ...corps });
    setOccupe(false);
    if (!r.ok || !r.j.duel) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    setArme(null);
    setVoix(null);
    setNote(duel.aMoi === "b" ? P.relevee : P.joue);
    onMaj(r.j.duel);
  };
  const monAccord = duel.a.moi ? duel.accord?.a : duel.b?.moi ? duel.accord?.b : false;
  const changerAccord = async (oui: boolean) => {
    setOccupe(true);
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-accord", id: duel.video, duel: duel.id, oui });
    setOccupe(false);
    if (!r.ok || !r.j.duel) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    onMaj(r.j.duel);
  };
  const decliner = async () => {
    await poster({ action: "duel-decliner", id: duel.video, duel: duel.id });
    setNote(P.decline);
    onMaj({ ...duel, etat: "eteint", aMoi: undefined });
  };
  return (
    <div className="de-feuille de-scene" role="dialog" aria-label={duel.question} data-scene-duel={duel.id} data-etat-duel={duel.etat}>
      <style>{STYLES_DUEL}</style>
      <p className="de-tete">
        <b>{duel.question}</b>
        {duel.t !== null && <small> · {P.passage(duel.t)}</small>}
      </p>
      <div
        className="de-plateau"
        data-penche={!salle || salle.penche === 0 ? "egal" : salle.penche < 0 ? "a" : "b"}
        style={{ "--penche": String(salle?.penche ?? 0) } as React.CSSProperties}
      >
        <div className={`de-tribune${salle?.mienne === "a" ? " mienne" : ""}`} aria-label={P.tribune(duel.camps[campA - 1].texte)} data-tribune={campA} data-cote="a">
          <span>{duel.camps[campA - 1].e}</span>
          {tribune(campA).map((x) => (
            <Visage key={x.q} src={x.figurine} prenom={x.prenom} taille={22} />
          ))}
        </div>
        <figure className="de-joueur" data-joueur="a">
          <Visage src={duel.a.figurine} prenom={duel.a.prenom} taille={66} />
          <figcaption>{duel.a.moi ? "Toi" : duel.a.prenom}</figcaption>
          <TourVu tour={tourDe("a")} onRejouer={onRejouer} />
          <Coeurs l={salle?.coeurs.a} cote="a" />
        </figure>
        <span className="de-vs">{P.vs}</span>
        <figure className="de-joueur" data-joueur="b">
          {duel.b ? <Visage src={duel.b.figurine} prenom={duel.b.prenom} taille={66} /> : <span className="de-visage de-qui">?</span>}
          <figcaption>{duel.b ? (duel.b.moi ? "Toi" : duel.b.prenom) : "📣"}</figcaption>
          <TourVu tour={tourDe("b")} onRejouer={onRejouer} />
          <Coeurs l={salle?.coeurs.b} cote="b" />
        </figure>
        <div className={`de-tribune${salle?.mienne === "b" ? " mienne" : ""}`} aria-label={P.tribune(duel.camps[campB - 1].texte)} data-tribune={campB} data-cote="b">
          <span>{duel.camps[campB - 1].e}</span>
          {tribune(campB).map((x) => (
            <Visage key={x.q} src={x.figurine} prenom={x.prenom} taille={22} />
          ))}
        </div>
      </div>
      {duel.aMoi ? (
        <div className="de-mon-tour" data-mon-tour={duel.aMoi}>
          <b>{P.tonTour}</b>
          <div className="de-armes">
            {ARMES_DUEL.map((a) => (
              <button key={a.cle} type="button" data-arme={a.cle} aria-pressed={arme === a.cle} className={arme === a.cle ? "choisie" : ""} onClick={() => setArme(a.cle)}>
                <span>{a.e}</span>
                {a.nom}
              </button>
            ))}
          </div>
          {arme === "voix" && <VoixDuel pret={voix} onPret={setVoix} />}
          {arme === "pancarte" && (
            <input className="de-saisie" data-texte-duel value={texte} maxLength={DUEL.pancarte} placeholder={P.placePancarte} aria-label={P.placePancarte} onChange={(e) => setTexte(e.target.value)} />
          )}
          {arme === "preuve" && (
            <div className="de-preuve">
              <button type="button" aria-label={P.plusTot} onClick={() => setDebut((x) => Math.max(0, x - 1))}>
                {P.plusTot}
              </button>
              <button type="button" className="de-voir" data-voir-preuve onClick={() => onRejouer(debut)}>
                {P.preuve(debut)}
              </button>
              <button type="button" aria-label={P.plusTard} onClick={() => setDebut((x) => Math.min(finPreuve, x + 1))}>
                {P.plusTard}
              </button>
            </div>
          )}
          {arme && duel.aMoi === "b" && <CaseAccord coche={accord} onChange={setAccord} />}
          {arme && (
            <button type="button" className="de-principal" data-jouer-duel disabled={occupe || (arme === "pancarte" && !texte.trim()) || (arme === "voix" && !voix)} onClick={() => void jouer()}>
              {P.jouer}
            </button>
          )}
          {duel.aMoi === "b" && duel.b?.moi && (
            <button type="button" className="de-second" data-decliner-duel onClick={() => void decliner()}>
              {P.pasAujourdhui}
            </button>
          )}
        </div>
      ) : (
        <>
        {(duel.a.moi || duel.b?.moi) && duel.etat !== "eteint" && (
          <p className="de-doux de-mon-accord" data-mon-accord={monAccord ? "oui" : "non"}>
            {monAccord ? P.accordOui : P.accordNon}
            <button type="button" data-changer-accord disabled={occupe} onClick={() => void changerAccord(!monAccord)}>
              {P.accordChanger}
            </button>
          </p>
        )}
        <p className="de-etat" data-etat-texte>
          {etatTexte(duel)}
        </p>
        </>
      )}
      {salle && duel.etat !== "eteint" && (
        <div className="de-salle" data-salle>
          {salle.passages.map((x) => (
            <p key={`${x.prenom}-${x.le}`} className="de-passage" data-passage>
              {x.moi ? P.tuPasses(prenomDe(x.vers)) : P.passe(x.prenom, prenomDe(x.vers))}
            </p>
          ))}
          {salle.resultat && (
            <div className="de-resultat" data-resultat={salle.resultat.bascule}>
              <b>{salle.resultat.bascule === "egal" ? (duel.direct ? PDD.basculeEgal : P.basculeEgal) : (duel.direct ? PDD.basculeChez : P.basculeChez)(prenomDe(salle.resultat.bascule))}</b>
              {salle.resultat.mentions.map((x) => {
                const m = MENTIONS_DUEL.find((y) => y.cle === x.cle)!;
                return (
                  <span key={x.cle} data-mention-gagnee={x.cle}>
                    {P.mentionGagnee(m.e, m.nom, x.pour.map(prenomDe).join(" et "))}
                  </span>
                );
              })}
              <BoutonEpisode duel={duel} salle={salle} onOuvrir={() => setEpisode(true)} />
            </div>
          )}
          {episode && salle.resultat && <EpisodeDuel duel={duel} salle={salle} onFermer={() => setEpisode(false)} />}
          {salle.pourMoi && (
            <div className="de-pour-moi" data-pour-moi>
              <small data-vus={salle.pourMoi.vus}>{P.vusParMoi(salle.pourMoi.vus)}</small>
              {salle.pourMoi.traverses.length > 0 && (
                <span className="de-traverses" data-traverses>
                  <small>{P.tuAsFaitTraverser}</small>
                  {salle.pourMoi.traverses.map((x) => (
                    <Visage key={x.q} src={x.figurine} prenom={x.prenom} taille={20} />
                  ))}
                </span>
              )}
            </div>
          )}
          {salle.joueur ? (
            <p className="de-doux" data-salle-joueur>
              {P.joueurSalle}
              {salle.recus ? <b data-coeurs-recus> · {P.recus(salle.recus)}</b> : null}
            </p>
          ) : !salle.ouvert ? (
            salle.resultat ? null : (
              <p className="de-doux" data-vote-fini>
                {P.voteFini}
              </p>
            )
          ) : (
            <>
              <p className="de-doux" data-ma-tribune={salle.mienne ?? ""}>
                {salle.mienne ? P.taTribune(prenomDe(salle.mienne)) : P.sansTribune}
              </p>
              <div className="de-gestes">
                {(["a", "b"] as const)
                  .filter((c) => c !== salle.mienne && (c === "a" || duel.b))
                  .map((c) => (
                    <button key={c} type="button" className="de-traverser" data-traverser={c} disabled={bouge} onClick={() => void bouger({ cote: c }, P.tuPasses(prenomDe(c)))}>
                      {salle.mienne ? P.traverser(prenomDe(c)) : P.rejoindre(prenomDe(c))}
                    </button>
                  ))}
                {(["a", "b"] as const)
                  .filter((c) => c === "a" || duel.b)
                  .map((c) => (
                    <button
                      key={`c${c}`}
                      type="button"
                      className={`de-coeur${salle.mesCoeurs.includes(c) ? " donne" : ""}`}
                      data-coeur={c}
                      aria-pressed={salle.mesCoeurs.includes(c)}
                      disabled={bouge}
                      onClick={() => void bouger({ coeur: c }, salle.mesCoeurs.includes(c) ? "" : P.coeurDonne(prenomDe(c)))}
                    >
                      {P.coeur(prenomDe(c))}
                    </button>
                  ))}
              </div>
              {duel.b && (
                <div className="de-mentions" data-mentions>
                  <small>{P.mentionsQuestion}</small>
                  {MENTIONS_DUEL.map((m) => (
                    <div key={m.cle} className="de-mention" data-mention={m.cle}>
                      <span title={m.nom}>{m.nom}</span>
                      {(["a", "b"] as const).map((c) => {
                        const donnee = salle.mesMentions[m.cle] === c;
                        return (
                          <button key={c} type="button" className={donnee ? "donne" : ""} aria-pressed={donnee} data-pour={c} disabled={bouge} onClick={() => void bouger({ mention: m.cle, pour: c }, "")}>
                            {P.mentionPour(m.e, prenomDe(c))}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
              <small className="de-doux">{P.voteJusqua}</small>
            </>
          )}
        </div>
      )}
      {note && (
        <p className="de-note" role="status" data-note-duel>
          {note}
        </p>
      )}
      <button type="button" className="de-fermer" data-fermer-duel onClick={onFermer}>
        Fermer
      </button>
    </div>
  );
}

const STYLES_DUEL = `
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
