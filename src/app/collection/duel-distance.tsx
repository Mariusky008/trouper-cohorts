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
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PHRASES_DUEL as P, type CoteDuel, type DuelVu, type SalleDuel, type TourDuel } from "@/lib/direct/duel-eclair";
import { PHRASES_DUEL_DIRECT as PD, motsDits } from "@/lib/direct/duel-direct";
import { DUEL_DISTANCE, PHRASES_DUEL_DISTANCE as PX, emission } from "@/lib/direct/duel-distance";
import { CaseAccord } from "./duel-eclair";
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

  // (la salle du duel : lue à l'ouverture — c'est là que je compte parmi ceux qui l'ont vu — et après chaque geste)
  useEffect(() => {
    let vivant = true;
    void poster<{ salle?: SalleDuel }>({ action: "duel-salle", id: duel.video, duel: duel.id }).then((r) => vivant && r.j.salle && setSalle(r.j.salle));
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

  const em = emission(emis.tours ?? duel.tours, t - emis.debut, emis.entree);
  const tourMontre = em.etape === "tour" ? em.tour : undefined;
  const ecoule = em.etape === "tour" ? Math.max(0, (t - emis.debut - em.debut) / 1000) : 0;
  const emissionFinie = em.etape === "fin";
  // (✨ lot L3 : un geste de la salle pendant un tour rejoué garde sa seconde — les meilleurs moments de l'épisode)
  const geste = () => (tourMontre ? { moment: { de: tourMontre.de, s: Math.round(ecoule * 10) / 10 } } : {});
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
  const jouer = async (corps: Record<string, unknown>): Promise<string | null> => {
    const r = await poster<{ duel?: DuelVu }>({ action: "duel-jouer", id: duel.video, duel: duel.id, ...(duel.aMoi === "b" ? { accord } : {}), ...corps });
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
  };

  // (le haut : où on en est)
  const tourDuBadge = (c: CoteDuel) => (c === moi ? PD.tonTour : PD.tourDe(nom(c)));
  const tourTexte =
    em.etape === "entree"
      ? ""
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
    const parle = tourMontre?.de === c;
    return (
      <JoueurDeScene
        c={c}
        j={j}
        nom={nom(c)}
        etat={parle ? "parle" : tourMontre ? "ecoute" : monTour && duel.aMoi === c ? "prepare" : null}
        onde={parle && tourMontre?.arme === "voix"}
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
    if (!tourMontre) return null;
    const qui = tourMontre.de === moi ? "Toi" : nom(tourMontre.de);
    if (tourMontre.arme === "voix") return { titre: `🎙 ${qui}`, texte: tourMontre.texte ? motsDits(tourMontre.texte, tourMontre.duree ?? 0, ecoule) : "…", ecouter: bloque && Boolean(tourMontre.son) };
    if (tourMontre.arme === "preuve") return { texte: PD.preuveDe(qui, tourMontre.t ?? 0) };
    return null;
  })();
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
        {sous && tourMontre && <SousTitre c={tourMontre.de} titre={"titre" in sous ? sous.titre : undefined} texte={sous.texte} onEcouter={"ecouter" in sous && sous.ecouter ? ecouter : undefined} />}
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
            {ouvert && b && tourMontre && <ReagirDuel onReagir={(c) => void bouger({ reaction: c, ...geste() })} />}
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
      {episode && salle?.resultat && createPortal(<EpisodeDuel duel={duel} salle={salle} partageDabord={episode === "partage"} onFermer={() => setEpisode(false)} />, document.body)}
    </section>
  );
}
