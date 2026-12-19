"use client";
/**
 * ⚔️ LA SCÈNE DU DUEL À DISTANCE (lot L2, suite — `src/lib/direct/duel-distance.ts` ; maquette validée par le propriétaire
 * le 5 décembre 2026, https://claude.ai/artifact/8VBYrfRnNkq1o7ditj8z26).
 *
 * Le duel éclair, dans la salle de la vidéo (plus dans une feuille en bas) — la scène du duel en direct, sans chrono :
 * - `CarteDuelsSalle` : en haut de la salle, « ⚔️ Fabiano te défie sur ton 😐 à 1:14 · Relever le défi », ou « ⚔️ 2 « Qui a
 *   raison ? » sur ce moment · ▶ Regarder » ;
 * - `SceneDistance` : l'entrée « Fabiano ⚔️ Elodie », puis le face-à-face ; les tours joués se rejouent tout seuls, comme une
 *   petite émission (le défié d'abord) ; à mon tour, les trois armes (« Ton tour, le seul · jusqu'à 20 h ») ; sinon « Tu es
 *   avec qui ? », le ❤️, mes mentions jusqu'à 21 h, « ↻ Revoir les tours », « ↓ Duel suivant sur cette vidéo » ; à 21 h, le
 *   verdict par-dessus la scène.
 *
 * R3 (maquette validée par le propriétaire le 6 décembre 2026, https://claude.ai/artifact/NHRazBCj4k2QjP7NNHBP6u) :
 * - 👂 celui qui écoute réagit pour de vrai : un joueur a sa rangée « Réagis à son tour » pendant le tour de l'autre ; ses
 *   réactions se rejouent à leur seconde sur sa figurine (vivante : la tête de l'émotion, l'émoji qui s'envole) ;
 * - ✋ « Répondre à … » : un spectateur défie le joueur de l'autre camp sur ce moment (hors des tours, avant 20 h) ;
 * - ❓ (R3b) « Une question » : les deux tours joués, un spectateur pose sa question à un joueur ; elle s'affiche de son côté
 *   de la scène ; le joueur répond à une seule (« ❓ La salle te pose des questions »), 🎙 ou 🪧 ; l'émission la rejoue après
 *   les tours (« ❓ La question de Teddy », puis la réponse, où la salle et l'autre joueur réagissent comme à un tour).
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DUEL, PHRASES_DUEL as P, heureDeParis, joueAvecDuCanape, type CoteDuel, type DuelVu, type QuestionDuel, type SalleDuel, type TourDuel } from "@/lib/direct/duel-eclair";
import { PHRASES_DUEL_DIRECT as PD, motsDits } from "@/lib/direct/duel-direct";
import { DUEL_DISTANCE, PHRASES_DUEL_DISTANCE as PX, QUESTION_DUEL, emission, joueurARepondre, reactionDeLEcoute } from "@/lib/direct/duel-distance";
import { emojiReaction, type CleReactionDuel } from "@/lib/direct/moments-duel";
import { momentDeReaction } from "@/lib/direct/grands-moments";
import { CaseAccord, VoixDuel, enDataUrl, type VoixPrete } from "./duel-eclair";
import { ArmesDuel, BandeDuel, ChoixDuCote, JaugeVS, JoueurDeScene, LigneAccord, MentionsADonner, MentionsGagnees, ReagirDuel, Rond, STYLES_DUEL_DIRECT, SousTitre, ToastsDuel, coteDe, messagesDesReactions, useEnvols, useHorloge, useToasts, type GesteSalle } from "./duel-direct";
import { BoutonEpisode, EpisodeDuel } from "./episode-duel";
import { PotesDesJoueurs } from "./potes-duel";

const ROUTE = "/api/direct/fil-videos";
const poster = <T,>(corps: Record<string, unknown>) =>
  fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) })
    .then(async (r) => ({ ok: r.ok, j: ((await r.json().catch(() => ({}))) ?? {}) as T & { error?: string } }))
    .catch(() => ({ ok: false, j: {} as T & { error?: string } }));

/** (un duel qui se joue en ce moment en direct a sa propre scène) */
const enDirectEnCours = (d: DuelVu) => Boolean(d.direct && d.direct.etape !== "verdict");

/** Les duels à montrer en haut de la salle : pas les éteints, pas celui qui se joue en direct. */
export const duelsDeLaSalle = (l: readonly DuelVu[] | undefined) => (l ?? []).filter((d) => d.etat !== "eteint" && !enDirectEnCours(d));

/** ⚔️ En haut de la salle : le défi qui m'attend, ou les duels sur ce moment. */
export function CarteDuelsSalle({ duels, onOuvrir, onFermer }: { duels: DuelVu[]; onOuvrir: (id: string) => void; onFermer: () => void }) {
  const pourMoi = duels.find((d) => d.aMoi);
  const premier = pourMoi ?? duels[0];
  if (!premier) return null;
  const e = premier.b ? premier.camps[premier.b.camp - 1]?.e : "⚡";
  return (
    <div className="dd-carte-salle" data-duels-salle={premier.id}>
      <style>{STYLES_DUEL_DIRECT}</style>
      {pourMoi?.aMoi === "b" ? (
        <>
          <Rond src={premier.a.figurine} prenom={premier.a.prenom} taille={38} />
          <span className="dd-carte-texte">
            <b>{P.invitation(premier.a.prenom, e ?? "⚡", premier.t)}</b>
            <small>{P.jusqua}</small>
          </span>
          <button type="button" className="dd-oui" data-relever-salle onClick={() => onOuvrir(premier.id)}>
            {P.relever}
          </button>
        </>
      ) : pourMoi?.aMoi === "a" && premier.b ? (
        <>
          <Rond src={premier.b.figurine} prenom={premier.b.prenom} taille={38} />
          <span className="dd-carte-texte">
            <b>{PX.releve(premier.b.prenom)}</b>
            <small>{P.aToi}</small>
          </span>
          <button type="button" className="dd-oui" data-relever-salle onClick={() => onOuvrir(premier.id)}>
            {P.jouer}
          </button>
        </>
      ) : (
        <>
          <span className="dd-duo">
            <Rond src={premier.a.figurine} prenom={premier.a.prenom} taille={32} />
            {premier.b && <Rond src={premier.b.figurine} prenom={premier.b.prenom} taille={32} />}
          </span>
          <span className="dd-carte-texte">
            <b>{P.enCours(duels.length)}</b>
            <small>
              {premier.b ? PX.contre(premier.a.prenom, premier.b.prenom) : premier.a.prenom}
              {premier.etat === "fini" ? ` · ${PX.deuxJoues}` : ""}
            </small>
          </span>
          <button type="button" className="dd-oui" data-regarder-salle onClick={() => onOuvrir(premier.id)}>
            {P.regarder}
          </button>
        </>
      )}
      <button type="button" className="dd-fermer-carte" aria-label={PX.fermer} onClick={onFermer}>
        ✕
      </button>
    </div>
  );
}

/** ⚔️ Le duel à distance, sur scène : à la place des fauteuils. */
export function SceneDistance({
  duel,
  duree,
  seconde,
  onRejouer,
  onMaj,
  onFiche,
  onSuivant,
  onFermer,
}: {
  duel: DuelVu;
  duree: number;
  seconde: () => number;
  onRejouer: (t: number) => void;
  onMaj: (d: DuelVu) => void;
  onFiche: (q: string, prenom: string, figurine: string | null) => void;
  onSuivant?: () => void;
  onFermer: () => void;
}) {
  const t = useHorloge(0);
  const moi = coteDe(duel);
  const b = duel.b;
  const [salle, setSalle] = useState<SalleDuel | null>(null);
  const [note, setNote] = useState("");
  const [toasts, toast] = useToasts();
  const [episode, setEpisode] = useState<boolean | "partage">(false);
  const [bloque, setBloque] = useState(false);
  const [accord, setAccord] = useState(false);
  const [mentions, setMentions] = useState(false);
  const [mentionnee, setMentionnee] = useState(false);
  const [debutPreuve] = useState(() => Math.max(0, Math.floor(duel.t ?? seconde())));
  // (l'émission : depuis l'ouverture, ou « ↻ Revoir » ; après mon tour, le mien seul, tout de suite)
  const reduit = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [emis, setEmis] = useState<{ debut: number; tours: TourDuel[] | null; entree: number }>(() => ({ debut: Date.now(), tours: null, entree: reduit ? 0 : DUEL_DISTANCE.entreeMs }));
  const [joueJuste, setJoueJuste] = useState(false);
  // 🎭 (R3) les figurines vivantes des joueurs (lues à l'ouverture) ; 👂 mes réactions pendant le tour de l'autre, tout de suite
  const [vivantes, setVivantes] = useState<SalleDuel["vivantes"]>(undefined);
  // 🎬 (FJ5) leurs rushes (lus à l'ouverture, avec les vivantes)
  const [rushes, setRushes] = useState<SalleDuel["rushes"]>(undefined);
  const [mesEcoutes, setMesEcoutes] = useState<{ de: CoteDuel; s: number; cle: CleReactionDuel; r?: boolean }[]>([]);
  const dejaDit = useRef(false);
  const [parole, setParole] = useState(false);
  // ❓ (R3b) la feuille de ma question (spectateur), celle de ma réponse (joueur)
  const [question, setQuestion] = useState(false);
  const [repondre, setRepondre] = useState(false);

  // (la salle du duel : lue à l'ouverture — c'est là que je compte parmi ceux qui l'ont vu — et après chaque geste)
  useEffect(() => {
    let vivant = true;
    void poster<{ salle?: SalleDuel }>({ action: "duel-salle", id: duel.video, duel: duel.id, vivantes: true }).then((r) => {
      if (!vivant || !r.j.salle) return;
      setSalle(r.j.salle);
      if (r.j.salle.vivantes) setVivantes(r.j.salle.vivantes);
      if (r.j.salle.rushes) setRushes(r.j.salle.rushes);
    });
    return () => {
      vivant = false;
    };
  }, [duel.video, duel.id, duel.etat]);
  // (le passage disputé, sur l'écran du fond)
  const passageMontre = useRef<string | null>(null);
  useEffect(() => {
    if (passageMontre.current === duel.id) return;
    passageMontre.current = duel.id;
    if (duel.t !== null) onRejouer(duel.t);
  }, [duel.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // (❓ R3b : après les tours, les réponses aux questions — pas quand je viens de jouer mon tour)
  const em = emission(emis.tours ?? duel.tours, t - emis.debut, emis.entree, emis.tours ? undefined : salle?.reponses);
  const tourMontre = em.etape === "tour" ? em.tour : undefined;
  const ecoule = em.etape === "tour" ? Math.max(0, (t - emis.debut - em.debut) / 1000) : 0;
  // ❓ (R3b) la question qu'on lit, la réponse qui passe
  const segQ = em.etape === "question" || em.etape === "reponse" ? em : null;
  const repMontree = em.etape === "reponse" ? salle?.reponses?.[em.de] : undefined;
  const ecouleR = em.etape === "reponse" ? Math.max(0, (t - emis.debut - em.debut) / 1000) : 0;
  const emissionFinie = em.etape === "fin";
  // (✨ lot L3 : un geste de la salle pendant un tour rejoué garde sa seconde — les meilleurs moments de l'épisode)
  const geste = () => (tourMontre ? { moment: { de: tourMontre.de, s: Math.round(ecoule * 10) / 10 } } : em.etape === "reponse" ? { moment: { de: em.de, s: Math.round(ecouleR * 10) / 10, r: true } } : {});
  // (😂 les réactions de la salle s'envolent des têtes ; les joueurs les lisent)
  const envols = useEnvols(salle, (l) => {
    if (moi) for (const m of messagesDesReactions(l)) toast(m);
  });

  // 🎙 le tour qui passe : sa voix, la preuve rejouée sur la vidéo
  const cleTour = tourMontre ? `${tourMontre.de}-${tourMontre.le}-${emis.debut}` : "";
  const sonRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!tourMontre) return;
    if (tourMontre.arme === "preuve") {
      onRejouer(tourMontre.t ?? 0);
      return;
    }
    if (tourMontre.arme !== "voix" || !tourMontre.son) return;
    const a = new Audio(tourMontre.son);
    sonRef.current = a;
    void a.play().then(
      () => setBloque(false),
      () => setBloque(true),
    );
    return () => a.pause();
  }, [cleTour]); // eslint-disable-line react-hooks/exhaustive-deps
  // ❓ (R3b) la voix d'une réponse, quand elle passe
  const cleRep = em.etape === "reponse" && repMontree?.son ? `rep-${em.de}-${emis.debut}` : "";
  useEffect(() => {
    if (!cleRep || !repMontree?.son) return;
    const a = new Audio(repMontree.son);
    sonRef.current = a;
    void a.play().catch(() => undefined);
    return () => a.pause();
  }, [cleRep]); // eslint-disable-line react-hooks/exhaustive-deps
  const ecouter = () => {
    if (!tourMontre?.son) return;
    const a = new Audio(tourMontre.son);
    sonRef.current = a;
    a.currentTime = ecoule;
    setBloque(false);
    void a.play().catch(() => setBloque(true));
  };

  const nom = (c: CoteDuel) => (c === moi ? "Toi" : c === "a" ? duel.a.prenom : (b?.prenom ?? "📣"));
  const chez = (c: CoteDuel) => (c === moi ? "toi" : c === "a" ? duel.a.prenom : (b?.prenom ?? ""));
  const figurine = (c: CoteDuel) => (c === "a" ? duel.a.figurine : (b?.figurine ?? null));
  const resultat = salle?.resultat;
  const ouvert = Boolean(salle?.ouvert);
  const monTour = Boolean(duel.aMoi) && emissionFinie && !joueJuste;
  const live = Boolean(duel.direct);

  const bouger = async (corps: GesteSalle) => {
    const r = await poster<{ salle?: SalleDuel }>({ action: "duel-bouger", id: duel.video, duel: duel.id, ...corps });
    if (!r.ok || !r.j.salle) {
      setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
      return false;
    }
    setSalle(r.j.salle);
    return true;
  };
  // 👂 (R3) je joue ce duel et je regarde le tour de l'autre : ma réaction, à sa seconde (elle se rejoue pour la salle)
  const reagirEnEcoutant = (cle: CleReactionDuel) => {
    const de = tourMontre ? tourMontre.de : em.etape === "reponse" ? em.de : null;
    if (!de || de === moi) return;
    const r = !tourMontre;
    const x = { de, s: Math.round((r ? ecouleR : ecoule) * 10) / 10, cle, ...(r ? { r: true } : {}) };
    setMesEcoutes((l) => [...l, x]);
    if (!dejaDit.current) {
      dejaDit.current = true;
      toast(PX.tesReactions);
    }
    void bouger({ reaction: cle, moment: { de: x.de, s: x.s, ...(r ? { r: true } : {}) } });
  };
  // (ce qu'a fait celui qui écoute : ce qu'en dit la salle, et mes réactions de tout à l'heure — tours et réponses à part)
  const fusion = (de0: SalleDuel["ecoutes"], miennes: typeof mesEcoutes): SalleDuel["ecoutes"] => {
    const e: NonNullable<SalleDuel["ecoutes"]> = { ...(de0 ?? {}) };
    for (const x of miennes) {
      const l = e[x.de] ?? [];
      if (!l.some((y) => y.s === x.s && y.cle === x.cle)) e[x.de] = [...l, { s: x.s, cle: x.cle }];
    }
    return e;
  };
  const ecoutes = fusion(salle?.ecoutes, mesEcoutes.filter((x) => !x.r));
  const ecoutesRep = fusion(salle?.ecoutesReponses, mesEcoutes.filter((x) => x.r));
  const jouer = async (corps: Record<string, unknown>): Promise<string | null> => {
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-jouer", id: duel.video, duel: duel.id, ...(duel.aMoi === "b" ? { accord, ...joueAvecDuCanape() } : {}), ...corps });
    if (!r.ok || !r.j.duel) return r.j.error ?? "Ça n’a pas marché. Réessaie.";
    const neuf = r.j.duel;
    const mien = neuf.tours.find((x) => x.de === duel.aMoi);
    onMaj(neuf);
    setJoueJuste(true);
    // (mon tour passe tout de suite, devant la salle)
    if (mien) setEmis({ debut: Date.now(), tours: [mien], entree: 0 });
    toast(duel.aMoi === "b" ? PX.joueAttend(duel.a.prenom) : PX.joueFini);
    if (mien) window.setTimeout(() => toast(PX.salleVote(mien.arme)), 2700);
    return null;
  };
  const decliner = async () => {
    await poster({ action: "duel-decliner", id: duel.video, duel: duel.id });
    setNote(P.decline);
    onMaj({ ...duel, etat: "eteint", aMoi: undefined });
  };
  const changerAccord = async () => {
    const monAccord = moi ? duel.accord[moi] : false;
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-accord", id: duel.video, duel: duel.id, oui: !monAccord });
    if (!r.ok || !r.j.duel) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    onMaj(r.j.duel);
  };
  const revoir = () => {
    setJoueJuste(false);
    setEmis({ debut: Date.now(), tours: null, entree: 0 });
    // (❓ R3b : la salle relue — les questions et les réponses arrivées depuis passent dans l'émission)
    void poster<{ salle?: SalleDuel }>({ action: "duel-salle", id: duel.video, duel: duel.id }).then((r) => r.j.salle && setSalle(r.j.salle));
  };

  // (le haut : où on en est)
  const tourDuBadge = (c: CoteDuel) => (c === moi ? PD.tonTour : PD.tourDe(nom(c)));
  const tourTexte =
    em.etape === "entree"
      ? ""
      : segQ
        ? PX.laQuestionDe(salle?.reponses?.[segQ.de]?.question.prenom ?? "")
        : tourMontre
        ? joueJuste
          ? PX.tourJoue
          : PX.enDiffereTour(tourDuBadge(tourMontre.de))
        : resultat
          ? live
            ? PD.finDuDuel
            : PX.leVerdict
          : duel.etat === "eteint"
            ? P.eteint
            : monTour
              ? PX.tonTour
              : joueJuste
                ? PX.tourJoue
                : duel.etat === "fini"
                  ? ouvert
                    ? PX.voteJusqua
                    : PD.finDuDuel
                  : duel.etat === "attend-b"
                    ? b
                      ? P.attendB(b.prenom)
                      : P.attendOuvert
                    : P.attendA(duel.a.prenom);
  const delai = resultat ? (live ? "" : PX.delaiVerdict) : duel.etat === "attend-b" || duel.etat === "attend-a" ? PX.delaiTours : ouvert ? PX.delaiVote : "";
  const basculeTexte = resultat ? (resultat.bascule === "egal" ? (live ? PD.basculeEgal : P.basculeEgal) : (live ? PD.basculeChez : P.basculeChez)(chez(resultat.bascule))) : "";

  // (un tour joué, une fois l'émission finie : sa trace sous la figurine — la pancarte, « 🎙 0:04 », « ⏪ 1:12 »)
  const trace = (c: CoteDuel) => {
    const x = duel.tours.find((y) => y.de === c);
    if (!x || !emissionFinie) return undefined;
    if (x.arme === "pancarte")
      return (
        <span className="dd-trace" data-tour={c} data-arme-tour="pancarte">
          🪧 {x.texte}
        </span>
      );
    if (x.arme === "voix")
      return (
        <button
          type="button"
          className="dd-trace"
          data-tour={c}
          data-arme-tour="voix"
          data-ecouter-voix
          disabled={!x.son}
          onClick={() => {
            if (!x.son) return;
            sonRef.current?.pause();
            const a = new Audio(x.son);
            sonRef.current = a;
            void a.play().catch(() => undefined);
          }}
        >
          {P.voixEcoute(x.duree ?? 0)}
        </button>
      );
    return (
      <button type="button" className="dd-trace" data-tour={c} data-arme-tour="preuve" onClick={() => onRejouer(x.t ?? 0)}>
        {P.revoir(x.t ?? 0)}
      </button>
    );
  };

  const figure = (c: CoteDuel) => {
    const j = c === "a" ? duel.a : b;
    if (!j) return <div className="dd-joueur b" data-joueur-direct="b" />;
    const repond = em.etape === "reponse" && em.de === c;
    const parle = tourMontre?.de === c || repond;
    // 👂 (R3) celui qui écoute : sa vraie réaction, à sa seconde ; sinon il écoute, sans émotion inventée
    const r = live || parle ? null : tourMontre ? reactionDeLEcoute(ecoutes, tourMontre.de, ecoule) : em.etape === "reponse" ? reactionDeLEcoute(ecoutesRep, em.de, ecouleR) : null;
    return (
      <JoueurDeScene
        c={c}
        j={j}
        nom={nom(c)}
        vivante={vivantes?.[c] ?? null}
        rush={
          // (🎬 FJ5 : il parle → son rush tourné vers l'autre ; au verdict, le malin du côté où la salle a basculé, l'autre se cache)
          parle ? (rushes?.[c]?.parle ?? null) : resultat && resultat.bascule !== "egal" && !tourMontre && em.etape !== "reponse" ? ((resultat.bascule === c ? rushes?.[c]?.gagne : rushes?.[c]?.perd) ?? null) : null
        }
        tete={r ? (momentDeReaction(r.cle)?.tete ?? null) : null}
        envol={r ? { k: `${tourMontre?.de ?? "r"}-${r.s}-${r.cle}-${emis.debut}`, e: emojiReaction(r.cle) } : null}
        etat={parle ? "parle" : tourMontre || em.etape === "reponse" ? "ecoute" : monTour && duel.aMoi === c ? "prepare" : null}
        onde={parle && (repond ? repMontree?.arme === "voix" : tourMontre?.arme === "voix")}
        pancarte={parle && tourMontre?.arme === "pancarte" ? tourMontre.texte : undefined}
        trace={trace(c)}
        onFiche={() => j.q && onFiche(j.q, j.prenom, j.figurine)}
        coeur={
          !moi && ouvert && !resultat
            ? {
                donne: Boolean(salle?.mesCoeurs.includes(c)),
                aria: PD.coeurAria(j.prenom),
                onClick: async () => {
                  const donne = !salle?.mesCoeurs.includes(c);
                  if ((await bouger({ coeur: c, ...geste() })) && donne) toast(PD.coeurA(j.prenom));
                },
              }
            : undefined
        }
      />
    );
  };

  const sous = (() => {
    if (em.etape === "reponse" && repMontree) {
      const qui = em.de === moi ? "Toi" : nom(em.de);
      const voix = repMontree.arme === "voix";
      return { c: em.de, titre: PX.repondA(qui, repMontree.question.prenom, voix), texte: voix ? (repMontree.texte ? motsDits(repMontree.texte, repMontree.duree ?? 0, ecouleR) : "…") : (repMontree.texte ?? "") };
    }
    if (!tourMontre) return null;
    const qui = tourMontre.de === moi ? "Toi" : nom(tourMontre.de);
    if (tourMontre.arme === "voix") return { titre: `🎙 ${qui}`, texte: tourMontre.texte ? motsDits(tourMontre.texte, tourMontre.duree ?? 0, ecoule) : "…", ecouter: bloque && Boolean(tourMontre.son) };
    if (tourMontre.arme === "preuve") return { texte: PD.preuveDe(qui, tourMontre.t ?? 0) };
    return null;
  })();
  // ✋ (R3) le joueur que je défierais en voulant répondre : celui de l'autre camp ; défier, c'est avant 20 h
  const cible = b ? joueurARepondre({ a: duel.a.camp, b: b.camp }, salle?.monCamp) : null;
  const peutDefier = t < heureDeParis(new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }), DUEL.finTours);
  // ❓ (R3b) une question : les deux tours joués, une par duel
  const peutQuestionner = Boolean(b) && duel.tours.some((x) => x.de === "a") && duel.tours.some((x) => x.de === "b") && !salle?.maQuestion;
  const leSien = duel.camps[duel.a.camp - 1];
  const bulleCamp = monTour && duel.aMoi === "b" && leSien;

  return (
    <section className={`dd-scene dd-distance${em.etape === "entree" ? " entree" : ""}${resultat ? " etape-verdict" : ""}`} aria-label={PX.scene} data-scene-duel={duel.id} data-etat-duel={duel.etat} data-emission={em.etape}>
      <style>{STYLES_DUEL_DIRECT}</style>
      <div className="dd-barre">
        <span className="dd-question">⚔️ {duel.question}</span>
        {delai && (
          <span className="dd-chrono" data-delai-duel>
            {delai}
          </span>
        )}
      </div>
      <p className={`dd-tour${tourMontre?.arme === "pancarte" || !tourTexte ? " cache" : ""}`} data-etat-texte>
        {tourTexte}
      </p>
      <div className="dd-face">
        {figure("b")}
        {figure("a")}
        {sous && (tourMontre || "c" in sous) && <SousTitre c={"c" in sous && sous.c ? sous.c : tourMontre!.de} titre={"titre" in sous ? sous.titre : undefined} texte={sous.texte} onEcouter={"ecouter" in sous && sous.ecouter ? ecouter : undefined} />}
        {/* (❓ R3b : la question posée à chaque joueur, de son côté — hors des tours et des réponses) */}
        {!tourMontre && em.etape !== "reponse" && em.etape !== "entree" && !resultat && (["b", "a"] as const).map((c) => {
          const rep = salle?.reponses?.[c];
          const x = rep?.question ?? salle?.questions?.[c]?.[0];
          if (!x || (segQ && segQ.de !== c)) return null;
          return <CarteQuestion key={c} c={c} x={x} lui={nom(c)} moi={c === moi} repondu={Boolean(rep)} enAvant={Boolean(segQ)} />;
        })}
        {bulleCamp && (
          <p className="dd-bulle-camp" data-camp-adverse>
            <small>{PX.campDe(duel.a.prenom)}</small>« {leSien.texte} »
          </p>
        )}
        {em.etape === "entree" && (
          <div className="dd-entree" aria-hidden="true" data-entree-duel>
            <span>{PX.vs(duel.a.prenom, b?.prenom ?? "📣")}</span>
            <small>{PX.question}</small>
          </div>
        )}
      </div>
      <JaugeVS penche={salle?.penche ?? 0} g={nom("b")} d={nom("a")} />
      <BandeDuel salle={salle} envols={envols} />
      <ToastsDuel l={toasts} />

      {resultat ? (
        <div className="dd-verdict" data-resultat={resultat.bascule} data-verdict-direct={resultat.bascule}>
          <h4>
            {basculeTexte}
            {moi ? ` · ${PD.sesMentions}` : ""}
          </h4>
          <MentionsGagnees resultat={resultat} nom={nom} figurine={figurine} />
          {salle?.pourMoi && (
            <div className="dd-pour-moi" data-pour-moi>
              {salle.pourMoi.traverses.length > 0 && (
                <span className="dd-traverses" data-traverses>
                  {P.tuAsFaitTraverser}
                  {salle.pourMoi.traverses.map((x) => (
                    <Rond key={x.q} src={x.figurine} prenom={x.prenom} taille={22} />
                  ))}
                </span>
              )}
              <small data-vus={salle.pourMoi.vus}>{P.vusParMoi(salle.pourMoi.vus)}</small>
              {salle.recus ? <small data-coeurs-recus>{P.recus(salle.recus)}</small> : null}
            </div>
          )}
          {salle && <BoutonEpisode duel={duel} salle={salle} onOuvrir={() => setEpisode(true)} />}
          {/* (🗳️ lot L3 : « Et tes potes ? », aux deux joueurs seulement) */}
          {salle && <PotesDesJoueurs duel={duel} salle={salle} onPartager={() => setEpisode("partage")} />}
          {moi && <LigneAccord oui={duel.accord[moi]} onChanger={() => void changerAccord()} />}
          <span className="dd-liens">
            {onSuivant && (
              <button type="button" className="dd-lien" data-duel-suivant onClick={onSuivant}>
                {PX.suivant}
              </button>
            )}
            <button type="button" className="dd-retour" data-retour-salle onClick={onFermer}>
              {PD.retourSalle}
            </button>
          </span>
        </div>
      ) : mentions && b && ouvert ? (
        <div className="dd-verdict" data-mentions-distance>
          <h4>{PX.tesMentions}</h4>
          <small className="dd-doux">{PX.unToucher}</small>
          <MentionsADonner
            mes={salle?.mesMentions ?? {}}
            nom={nom}
            figurine={figurine}
            onDonner={async (m, c) => {
              if (await bouger({ mention: m, pour: c })) setMentionnee(true);
            }}
          />
          {mentionnee && (
            <p className="dd-merci" data-merci-distance>
              {PX.merci}
            </p>
          )}
          <button type="button" className="dd-retour" data-fermer-mentions onClick={() => setMentions(false)}>
            {PX.fermer}
          </button>
        </div>
      ) : null}

      {!resultat &&
        (monTour ? (
          <div data-mon-tour={duel.aMoi}>
            <ArmesDuel
              duree={duree}
              debutPreuve={debutPreuve}
              onRejouer={onRejouer}
              onJouer={jouer}
              apres={
                duel.aMoi === "b" ? (
                  <>
                    <CaseAccord coche={accord} onChange={setAccord} />
                    {b?.moi && (
                      <button type="button" className="dd-retour" data-decliner-duel onClick={() => void decliner()}>
                        {P.pasAujourdhui}
                      </button>
                    )}
                  </>
                ) : undefined
              }
            />
          </div>
        ) : moi ? (
          <div className="dd-bas dd-joueur-bas" data-salle-joueur>
            {/* (👂 R3 : pendant le tour de l'autre, « Réagis à son tour » — maquette validée le 6 décembre 2026) */}
            {ouvert && b && !live && ((tourMontre && tourMontre.de !== moi) || (em.etape === "reponse" && em.de !== moi)) && <ReagirDuel joueur titre={PX.reagisSonTour} onReagir={reagirEnEcoutant} />}
            {/* (❓ R3b : les questions de la salle — j'en choisis une, jusqu'à 21 h) */}
            {ouvert && b && !live && emissionFinie && !salle?.reponses?.[moi] && (salle?.questions?.[moi]?.length ?? 0) > 0 && (
              <button type="button" className="dd-parole dd-questions-pour-moi" data-repondre-questions onClick={() => setRepondre(true)}>
                {PX.tesQuestions}
              </button>
            )}
            {duel.etat !== "eteint" && <LigneAccord oui={duel.accord[moi]} onChanger={() => void changerAccord()} />}
            {salle?.recus ? <small data-coeurs-recus>{P.recus(salle.recus)}</small> : null}
            <span className="dd-liens">
              {emissionFinie && duel.tours.length > 0 && (
                <button type="button" className="dd-lien" data-revoir-tours onClick={revoir}>
                  {PX.revoir}
                </button>
              )}
              <button type="button" className="dd-retour" data-retour-salle onClick={onFermer}>
                {PD.retourSalle}
              </button>
            </span>
          </div>
        ) : (
          <div className="dd-bas" data-salle>
            {ouvert && b ? (
              <ChoixDuCote
                duel={duel}
                salle={salle}
                onChoisir={async (c) => {
                  const premiere = !salle?.mienne;
                  if (await bouger({ cote: c, ...geste() })) {
                    toast(PX.tuPasses(chez(c)));
                    if (premiere && duel.etat === "fini") setMentions(true);
                  }
                }}
              />
            ) : (
              <p className="dd-doux">{duel.etat === "eteint" ? P.eteint : P.voteFini}</p>
            )}
            {/* (😂 pendant un tour rejoué : « Réagis » — maquette validée le 5 décembre 2026) */}
            {ouvert && b && (tourMontre || em.etape === "reponse") && <ReagirDuel onReagir={(c) => void bouger({ reaction: c, ...geste() })} />}
            {/* (✋ R3 : hors des tours, avant 20 h, « Répondre à … » ; ❓ R3b : les deux tours joués, « Une question ») */}
            {ouvert && b && !tourMontre && !segQ && !live && (peutQuestionner || peutDefier) && (
              <div className="dd-rang-parole">
                {peutQuestionner && (
                  <button type="button" className="dd-parole" data-question-bouton onClick={() => setQuestion(true)}>
                    {PX.uneQuestion}
                  </button>
                )}
                {peutDefier && (
                  <button type="button" className="dd-parole" data-parole-duel={cible ?? ""} onClick={() => setParole(true)}>
                    {cible ? PX.repondreA(nom(cible)) : PX.jeVeuxRepondre}
                  </button>
                )}
              </div>
            )}
            <span className="dd-liens">
              {ouvert && b && (
                <button type="button" className="dd-lien" data-mes-mentions onClick={() => setMentions(true)}>
                  {PX.mesMentions}
                </button>
              )}
              {emissionFinie && duel.tours.length > 0 && (
                <button type="button" className="dd-lien" data-revoir-tours onClick={revoir}>
                  {PX.revoir}
                </button>
              )}
              {onSuivant && (
                <button type="button" className="dd-lien" data-duel-suivant onClick={onSuivant}>
                  {PX.suivant}
                </button>
              )}
              <button type="button" className="dd-retour" data-retour-salle onClick={onFermer}>
                {PD.retourSalle}
              </button>
            </span>
          </div>
        ))}
      {note && (
        <p className="dd-note" role="status" data-note-duel>
          {note}
        </p>
      )}
      {question && b && (
        <QuestionFeuille
          duel={duel}
          onFermer={() => setQuestion(false)}
          onPosee={(neuve, a) => {
            setQuestion(false);
            setSalle(neuve);
            toast(PX.questionPartie(a === "a" ? duel.a.prenom : b.prenom));
          }}
        />
      )}
      {repondre && moi && (
        <ReponseFeuille
          duel={duel}
          questions={salle?.questions?.[moi] ?? []}
          onFermer={() => setRepondre(false)}
          onRepondu={(neuve) => {
            setRepondre(false);
            setSalle(neuve);
            toast(PX.reponsePartie);
          }}
        />
      )}
      {parole && b && (
        <ParoleDuel
          duel={duel}
          monCamp={salle?.monCamp}
          onFermer={() => setParole(false)}
          onLance={(neuf, prenom) => {
            setParole(false);
            onMaj(neuf);
            toast(PX.defiParti(prenom));
          }}
          onCamp={(camp) => setSalle((x) => (x ? { ...x, monCamp: camp } : x))}
        />
      )}
      {episode && salle?.resultat && createPortal(<EpisodeDuel duel={duel} salle={salle} partageDabord={episode === "partage"} onFermer={() => setEpisode(false)} />, document.body)}
    </section>
  );
}

/**
 * ✋ (R3) « Tu veux répondre ? » : défier le joueur de l'autre camp sur ce moment — un nouveau « Qui a raison ? » (les règles
 * du défi ne changent pas). Sans camp choisi sur la vidéo, on le demande d'abord.
 */
function ParoleDuel({ duel, monCamp, onFermer, onLance, onCamp }: { duel: DuelVu; monCamp?: 1 | 2; onFermer: () => void; onLance: (d: DuelVu, prenom: string) => void; onCamp: (camp: 1 | 2) => void }) {
  const [camp, setCamp] = useState<1 | 2 | undefined>(monCamp);
  const [accord, setAccord] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  const b = duel.b;
  const cible = b ? joueurARepondre({ a: duel.a.camp, b: b.camp }, camp) : null;
  const lui = cible === "a" ? duel.a : cible === "b" ? b : null;
  const choisirCamp = async (c: 1 | 2) => {
    if (occupe) return;
    setOccupe(true);
    const r = await poster<{ camps?: unknown }>({ action: "camp", id: duel.video, camp: c });
    setOccupe(false);
    if (!r.ok) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    setNote("");
    setCamp(c);
    onCamp(c);
  };
  const defier = async () => {
    if (occupe || !lui) return;
    setOccupe(true);
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-lancer", id: duel.video, contre: lui.q, ...(duel.t !== null ? { t: duel.t } : {}), accord, ...joueAvecDuCanape() });
    setOccupe(false);
    if (!r.ok || !r.j.duel) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    onLance(r.j.duel, lui.prenom);
  };
  return (
    <div className="dd-feuille-parole" role="dialog" aria-label={PX.paroleTitre} data-feuille-parole>
      <h4>{PX.paroleTitre}</h4>
      {!lui ? (
        <>
          <p>{PX.paroleCamp}</p>
          <div className="dd-camps-parole">
            {duel.camps.map((x, i) => (
              <button key={i} type="button" disabled={occupe} data-camp-parole={i + 1} onClick={() => void choisirCamp((i + 1) as 1 | 2)}>
                {x.e} {x.texte}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>{PX.paroleSous(lui.prenom)}</p>
          <CaseAccord coche={accord} onChange={setAccord} />
          <button type="button" className="dd-defier-parole" disabled={occupe} data-defier-parole onClick={() => void defier()}>
            {PX.defier(lui.prenom)}
          </button>
          <small className="dd-doux">{PX.paroleRegles(lui.prenom)}</small>
        </>
      )}
      {note && (
        <p className="dd-note" role="status">
          {note}
        </p>
      )}
      <button type="button" className="dd-retour" onClick={onFermer}>
        {PX.fermer}
      </button>
    </div>
  );
}

/** ❓ (R3b) La question posée à un joueur, de son côté de la scène (qui la pose, ce qu'elle dit ; « ✓ … a répondu »). */
function CarteQuestion({ c, x, lui, moi, repondu, enAvant }: { c: CoteDuel; x: QuestionDuel; lui: string; moi: boolean; repondu: boolean; enAvant: boolean }) {
  return (
    <p className={`dd-carte-question ${c}${enAvant ? " en-avant" : ""}`} data-question-duel={c} data-repondu={repondu ? "1" : undefined}>
      <small>
        <Rond src={x.figurine} prenom={x.prenom} taille={18} />
        {moi ? PX.teDemande(x.prenom) : PX.demandeA(x.prenom, lui)}
      </small>
      « {x.texte} »{repondu && <em>{moi ? PX.tuAsRepondu : PX.aRepondu(lui)}</em>}
    </p>
  );
}

/** ❓ (R3b) « Ta question, à qui ? » : à l'un des deux joueurs, 90 signes, la modération des salons. */
function QuestionFeuille({ duel, onFermer, onPosee }: { duel: DuelVu; onFermer: () => void; onPosee: (s: SalleDuel, a: CoteDuel) => void }) {
  const [a, setA] = useState<CoteDuel | null>(null);
  const [texte, setTexte] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  const envoyer = async () => {
    if (occupe || !a || !texte.trim()) return;
    setOccupe(true);
    const r = await poster<{ salle?: SalleDuel }>({ action: "duel-question", id: duel.video, duel: duel.id, a, texte: texte.trim() });
    setOccupe(false);
    if (!r.ok || !r.j.salle) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    onPosee(r.j.salle, a);
  };
  return (
    <div className="dd-feuille-parole" role="dialog" aria-label={PX.questionTitre} data-feuille-question>
      <h4>{PX.questionTitre}</h4>
      <p>{PX.questionSous}</p>
      <div className="dd-puces-question">
        {(["b", "a"] as const).map((c) => {
          const j = c === "a" ? duel.a : duel.b;
          if (!j) return null;
          return (
            <button key={c} type="button" aria-pressed={a === c} className={a === c ? "la" : ""} data-question-a={c} onClick={() => setA(c)}>
              <Rond src={j.figurine} prenom={j.prenom} taille={24} />
              {j.prenom}
            </button>
          );
        })}
      </div>
      <textarea className="dd-champ-question" value={texte} maxLength={QUESTION_DUEL.signes} rows={2} placeholder={PX.questionChamp} onChange={(e) => setTexte(e.target.value)} data-champ-question />
      <span className="dd-bas-question">
        <small className="dd-doux">{PX.questionSignes}</small>
        <button type="button" className="dd-defier-parole" disabled={occupe || !a || !texte.trim()} data-envoyer-question onClick={() => void envoyer()}>
          {PX.envoyer}
        </button>
      </span>
      {note && (
        <p className="dd-note" role="status">
          {note}
        </p>
      )}
      <button type="button" className="dd-retour" onClick={onFermer}>
        {PX.fermer}
      </button>
    </div>
  );
}

/** ❓ (R3b) « La salle te pose des questions » : j'en choisis une, et je réponds une fois — 🎙 ma voix ou 🪧 écrit. */
function ReponseFeuille({ duel, questions, onFermer, onRepondu }: { duel: DuelVu; questions: QuestionDuel[]; onFermer: () => void; onRepondu: (s: SalleDuel) => void }) {
  const [choisie, setChoisie] = useState<string | null>(null);
  const [arme, setArme] = useState<"voix" | "ecrit" | null>(null);
  const [texte, setTexte] = useState("");
  const [voix, setVoix] = useState<VoixPrete | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  const pret = Boolean(choisie && ((arme === "ecrit" && texte.trim()) || (arme === "voix" && voix)));
  const envoyer = async () => {
    if (occupe || !pret || !choisie) return;
    setOccupe(true);
    setNote("");
    let corps: Record<string, unknown>;
    if (arme === "voix" && voix) {
      const son = await enDataUrl(voix.blob).catch(() => "");
      if (!son) {
        setOccupe(false);
        return setNote("Ta voix n’a pas pu partir : refais-la.");
      }
      corps = { arme: "voix", son, duree: voix.duree };
    } else corps = { arme: "ecrit", texte: texte.trim() };
    const r = await poster<{ salle?: SalleDuel }>({ action: "duel-reponse", id: duel.video, duel: duel.id, question: choisie, ...corps });
    setOccupe(false);
    if (!r.ok || !r.j.salle) return setNote(r.j.error ?? "Ça n’a pas marché. Réessaie.");
    onRepondu(r.j.salle);
  };
  return (
    <div className="dd-feuille-parole" role="dialog" aria-label={PX.tesQuestions} data-feuille-reponse>
      <h4>{PX.tesQuestions}</h4>
      <p>{PX.tesQuestionsSous}</p>
      <div className="dd-liste-questions">
        {questions.map((x) => (
          <button key={x.q} type="button" aria-pressed={choisie === x.q} className={choisie === x.q ? "la" : choisie ? "pale" : ""} data-question-choix={x.q} onClick={() => setChoisie(x.q)}>
            <Rond src={x.figurine} prenom={x.prenom} taille={28} />
            <span>
              <small>{x.prenom}</small>« {x.texte} »
            </span>
          </button>
        ))}
      </div>
      {choisie && (
        <div className="dd-armes-reponse">
          <button type="button" aria-pressed={arme === "voix"} className={arme === "voix" ? "la" : ""} data-reponse-arme="voix" onClick={() => setArme("voix")}>
            {PX.maVoix}
          </button>
          <button type="button" aria-pressed={arme === "ecrit"} className={arme === "ecrit" ? "la" : ""} data-reponse-arme="ecrit" onClick={() => setArme("ecrit")}>
            {PX.ecrire}
          </button>
        </div>
      )}
      {choisie && arme === "voix" && <VoixDuel pret={voix} onPret={setVoix} />}
      {choisie && arme === "ecrit" && <textarea className="dd-champ-question" value={texte} maxLength={QUESTION_DUEL.signes} rows={2} placeholder={PX.reponseChamp} onChange={(e) => setTexte(e.target.value)} data-champ-reponse />}
      {choisie && arme && (
        <button type="button" className="dd-defier-parole" disabled={occupe || !pret} data-envoyer-reponse onClick={() => void envoyer()}>
          {PX.repondre}
        </button>
      )}
      {note && (
        <p className="dd-note" role="status">
          {note}
        </p>
      )}
      <button type="button" className="dd-retour" onClick={onFermer}>
        {PX.fermer}
      </button>
    </div>
  );
}
