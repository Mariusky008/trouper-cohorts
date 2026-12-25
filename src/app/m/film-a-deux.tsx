"use client";

/**
 * 🎬 NOTRE FILM (`docs/univers/album.md` § 21) : le demander d'une phrase (ou sans rien dire), le voir en grand quand il est prêt, puis
 * en haut de la conversation pendant 24 heures.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { codeDansTexte } from "@/lib/direct/mini-clikme";
import type { FilPublic } from "@/lib/direct/mini-clikme";
import { ACHAT_MAX, ACHAT_MIN, DUREES, IDEES_FILM, IDEE_MAX, PACKS, achatPossible, enCredits, enEuros, type Duree, type FilmPublic, type StudioPublic } from "@/lib/direct/mini-film";
import { Trace } from "./ecrans";

/** Ce qu'on demande, sous les ciels. */
export function DemanderUnFilm({ studio, prenom, demander, payer, offrir, direAge }: { offrir: (code: string) => Promise<boolean>; /** 🪙 vers la page de paiement */ payer: (credits: number, accord: "majeur" | "parent") => Promise<unknown>; studio: NonNullable<StudioPublic>; prenom: string; demander: (o: { idee: string; secondes: Duree }) => Promise<unknown>; direAge: () => void }) {
  const [idee, setIdee] = useState("");
  const [secondes, setSecondes] = useState<Duree>(8);
  const [part, setPart] = useState(false);
  const [achat, setAchat] = useState(false);
  if (studio.droit === "non") return <p className="pm-film-dit">Ici, les films ne sont pas possibles.</p>;
  if (studio.droit === "age")
    return (
      <div className="pm-film-demande">
        <p className="pm-film-dit">Avant votre premier film, dis ton âge. On ne le montre à personne.</p>
        <button type="button" className="pm-pilule" onClick={direAge} data-film-age>
          Dire mon âge
        </button>
      </div>
    );
  const assez = studio.solde >= secondes;
  if (achat) return <AcheterDesCredits manque={secondes - studio.solde} retour={() => setAchat(false)} payer={payer} offrir={offrir} />;
  return (
    <div className="pm-film-demande" data-demander-film>
      <input className="pm-champ" value={idee} maxLength={IDEE_MAX} onChange={(e) => setIdee(e.target.value)} placeholder="Une idée ? Ou laisse vide." aria-label={`L’idée de votre film avec ${prenom}`} data-idee-film />
      <div className="rangee idees">
        {IDEES_FILM.map((x) => (
          <button key={x} type="button" aria-pressed={idee === x} onClick={() => setIdee(idee === x ? "" : x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="durees" role="group" aria-label="La durée">
        {DUREES.map((d) => (
          <button key={d} type="button" aria-pressed={secondes === d} onClick={() => setSecondes(d)} data-duree={d}>
            <b>{d} secondes</b>
            <small>
              {enCredits(d)} · {enEuros(d)}
            </small>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="pm-pilule"
        disabled={part || !assez}
        onClick={() => {
          setPart(true);
          void demander({ idee, secondes }).finally(() => setPart(false));
        }}
        data-tourner
      >
        {idee.trim() ? "Tourner notre film" : "Surprends-nous"}
      </button>
      <p className="pm-film-dit" data-solde={studio.solde}>
        {assez ? `Tu as ${enCredits(studio.solde)}. S’il rate, ils te sont rendus.` : `Tu as ${enCredits(studio.solde)}, il en faut ${secondes}.`}{" "}
        {studio.vente ? (
          <button type="button" className="lien" onClick={() => setAchat(true)} data-acheter>
            En acheter
          </button>
        ) : null}
      </p>
    </div>
  );
}

/** 🪙 Acheter des crédits : autant qu'il veut (`mini-credits-achat-serveur.ts`). */
function AcheterDesCredits({ manque, retour, payer, offrir }: { /** 🎁 un code du propriétaire ; `true` : ses crédits sont là */ offrir: (code: string) => Promise<boolean>; /** ce qu'il lui faut pour le film qu'il a choisi */ manque: number; retour: () => void; payer: (credits: number, accord: "majeur" | "parent") => Promise<unknown> }) {
  const [autre, setAutre] = useState("");
  const [n, setN] = useState<number>(PACKS.find((x) => x >= manque) ?? PACKS[0]);
  const [accord, setAccord] = useState<"majeur" | "parent" | null>(null);
  const [part, setPart] = useState(false);
  const [code, setCode] = useState("");
  const entier = codeDansTexte(code);
  const combien = autre ? Number(autre) : n;
  const bon = achatPossible(combien);
  return (
    <div className="pm-film-demande" data-acheter-credits>
      <div className="durees trois" role="group" aria-label="Combien de crédits">
        {PACKS.map((x) => (
          <button key={x} type="button" aria-pressed={!autre && n === x} onClick={() => (setN(x), setAutre(""))} data-pack={x}>
            <b>{enCredits(x)}</b>
            <small>{enEuros(x)}</small>
          </button>
        ))}
      </div>
      <div className="durees">
        <input className="pm-champ" inputMode="numeric" value={autre} placeholder="Un autre nombre" aria-label="Un autre nombre de crédits" onChange={(e) => setAutre(e.target.value.replace(/\D/g, "").slice(0, 3))} data-autre-nombre />
        <input className="pm-champ" value={code} placeholder="J’ai un code" aria-label="Mon code" autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 40))} data-code-credits />
      </div>
      {code.trim() ? null : (
      <div className="durees" role="group" aria-label="Ton âge">
        <button type="button" aria-pressed={accord === "majeur"} onClick={() => setAccord("majeur")} data-accord="majeur">
          J’ai 18 ans ou plus
        </button>
        <button type="button" aria-pressed={accord === "parent"} onClick={() => setAccord("parent")} data-accord="parent">
          Un parent est d’accord
        </button>
      </div>
      )}
      <button
        type="button"
        className="pm-pilule"
        disabled={part || (code.trim() ? !entier : !bon || !accord)}
        onClick={() => {
          if (code.trim()) {
            setPart(true);
            return void offrir(entier).then((oui) => (oui ? retour() : setPart(false)));
          }
          if (!accord) return;
          setPart(true);
          void payer(combien, accord).finally(() => setPart(false));
        }}
        data-payer-credits
      >
        {code.trim() ? "Utiliser mon code" : bon ? `Payer ${enEuros(combien)}` : "Payer"}
      </button>
      <p className="pm-film-dit">
        {bon ? "Sans date limite. Pas servis ? Remboursés pendant 14 jours." : `Entre ${ACHAT_MIN} et ${ACHAT_MAX} crédits.`}{" "}
        <button type="button" className="lien" onClick={retour} data-retour-film>
          Retour
        </button>
      </p>
    </div>
  );
}

/** Le film qui se joue en grand, avec ses sons. */
function EnGrand({ film, fermer, retirer }: { film: FilmPublic; fermer: () => void; retirer: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [src] = useState(film.adresse);
  const [muet, setMuet] = useState(false);
  const [fini, setFini] = useState(false);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    // (le téléphone refuse parfois le son sans un toucher : il part muet, et un bouton le rend)
    v.play().catch((e: Error) => {
      if (e.name !== "NotAllowedError") return;
      v.muted = true;
      setMuet(true);
      void v.play().catch(() => setFini(true));
    });
  }, []);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [fermer]);
  return (
    <div className="pm-dessus pm-cinema" role="dialog" aria-modal="true" aria-label={film.titre} data-cinema={fini ? "fini" : "joue"}>
      <video ref={video} src={src} poster={film.affiche} playsInline onEnded={() => setFini(true)} onPlay={() => setFini(false)} />
      <h2>{film.titre}</h2>
      <button type="button" className="pm-fermer" onClick={fermer} aria-label="Fermer" data-fermer-film>
        <Trace t="croix" />
      </button>
      <button type="button" className="pm-oter" style={{ right: "auto", left: 12 }} onClick={() => window.confirm("Retirer ce film ? Il disparaît pour vous deux.") && retirer()} data-retirer-film>
        Retirer
      </button>
      <div className="pm-fin sur">
        {muet && !fini ? (
          <button
            type="button"
            className="pm-pilule b pm-verre"
            onClick={() => {
              if (video.current) video.current.muted = false;
              setMuet(false);
            }}
          >
            Mettre le son
          </button>
        ) : null}
        {fini ? (
          <button
            type="button"
            className="pm-pilule b pm-verre"
            onClick={() => {
              const v = video.current;
              if (!v) return;
              v.muted = false;
              setMuet(false);
              v.currentTime = 0;
              void v.play().catch(() => undefined);
            }}
            data-revoir-film
          >
            Revoir
          </button>
        ) : null}
      </div>
    </div>
  );
}

const ATTENTES = ["Silence… on tourne !", "On répète notre scène.", "Et… action !", "Encore une prise.", "C’est presque prêt."];
/**
 * Le film de leur conversation. `haut` : à montrer en haut ; `dit` : ce que dit son Mini-moi pendant le tournage ; `dessus` : le film en
 * grand. Il s'ouvre tout seul la première fois qu'on peut le voir. `rate` : celui qu'on attendait n'est jamais arrivé.
 */
export function useFilm(fil: FilPublic | null, retirer: (message: string) => void) {
  const film = fil?.film ?? null;
  const [ouvert, setOuvert] = useState<FilmPublic | null>(null);
  const [vus, setVus] = useState<ReadonlySet<string>>(new Set());
  const [attendu, setAttendu] = useState("");
  const [rate, setRate] = useState(false);
  const [tour, setTour] = useState(0);
  const tourne = film?.etat === "tourne" ? film.id : "";
  if (tourne && tourne !== attendu) {
    setAttendu(tourne);
    setRate(false);
  }
  const pret = film?.etat === "pret" && film.adresse ? film : null;
  if (fil && attendu && !tourne) {
    setAttendu("");
    if (pret?.id !== attendu) setRate(true);
  }
  if (pret && !vus.has(pret.id)) {
    setVus(new Set([...vus, pret.id]));
    if (pret.neuf || pret.id === attendu) setOuvert(pret);
  }
  useEffect(() => {
    if (!tourne) return;
    const t = window.setInterval(() => setTour((x) => x + 1), 7_000);
    return () => window.clearInterval(t);
  }, [tourne]);
  const fermer = useCallback(() => setOuvert(null), []);
  return {
    haut: pret?.enHaut ? pret : null,
    tourne: Boolean(tourne),
    dit: tourne ? ATTENTES[Math.min(tour, ATTENTES.length - 1)] : "",
    rate,
    voir: setOuvert,
    dessus: ouvert ? (
      <EnGrand
        key={ouvert.id}
        film={ouvert}
        fermer={fermer}
        retirer={() => {
          fermer();
          retirer(ouvert.id);
        }}
      />
    ) : null,
  };
}

/** En haut de la conversation, à la place de leur scène : il tourne sans le son ; un toucher le montre en grand. */
export function FilmEnHaut({ film, voir }: { film: FilmPublic; voir: () => void }) {
  const [src] = useState(film.adresse);
  return (
    <>
      <div className="pm-decor ciel pm-film-haut" data-film-en-haut={film.id}>
        <video src={src} poster={film.affiche} autoPlay muted loop playsInline aria-hidden="true" />
      </div>
      <button type="button" className="pm-voir-film" onClick={voir} aria-label={`Voir « ${film.titre} » en grand`} data-voir-film>
        <i>
          <Trace t="parle" taille={19} />
        </i>
      </button>
    </>
  );
}
/** Sa carte, dans la conversation (il y reste après ses 24 heures). */
export const CarteFilm = ({ film, voir }: { film: FilmPublic; voir: () => void }) => {
  return (
    <button type="button" className={`pm-piece pm-carte-film${film.moi ? " moi" : ""}`} onClick={voir} aria-label={`Voir « ${film.titre} »`} data-carte-film={film.id}>
      <Affiche src={film.affiche} />
      <b>{film.titre}</b>
      <i>
        <Trace t="lire" />
      </i>
    </button>
  );
};
/** (la première adresse reste : chaque relecture en signe parfois une autre) */
function Affiche({ src }: { src: string }) {
  const [la] = useState(src);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={la} alt="" />;
}

export const STYLES_FILM = `
.pm-choisir .pm-film-demande{display:flex;flex-direction:column;gap:9px}
.pm-choisir .rangee.idees button{width:auto;min-height:44px;padding:0 15px;border-radius:22px;background:#ffffff1a;font-size:14px;white-space:nowrap;justify-content:center}
.pm-choisir .rangee.idees [aria-pressed=true]{background:#fff;color:#1c1026}
.pm-choisir .durees{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 12px}
.pm-choisir .durees button{min-height:58px;border:1px solid #ffffff2e;border-radius:18px;background:none;color:#fff;cursor:pointer;font:800 16px/1.2 var(--pm-texte),sans-serif}
.pm-choisir .durees small{display:block;margin-top:3px;font-weight:700;font-size:13px;color:#ffffffc7}
.pm-choisir .durees [aria-pressed=true]{background:#ffffff29;border-color:#fff}
.pm-choisir .durees .pm-champ{width:100%;min-width:0;margin:0}
.pm-choisir .durees.trois{grid-template-columns:repeat(3,1fr)}
.pm-choisir .durees button:not(:has(small)){font-size:14px;min-height:48px}
.pm .pm-film-dit .lien{min-height:44px;padding:0 6px;border:0;background:none;color:#ffe27a;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.pm .pm-film-dit{margin:0;padding:0 14px;text-align:center;font:700 14px/1.3 var(--pm-texte),sans-serif;color:#ffffffd0}
.pm-c.tchat .pm-decor.pm-film-haut video{object-position:50% 40%}
@media (max-height:700px){.pm-choisir .rangee.idees{display:none}}
.pm-film-haut video{animation:pm-se-leve 1s ease both}
.pm-voir-film{position:absolute;inset:0;z-index:4;border:0;background:none;cursor:pointer}
.pm-voir-film i{position:absolute;right:12px;bottom:-14px;width:44px;height:44px;border-radius:50%;background:#160d1f66;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;display:flex;align-items:center;justify-content:center}
.pm-cinema video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#05060c}
.pm-cinema h2{position:absolute;z-index:4;left:20px;right:20px;bottom:17%;margin:0;text-align:center;font:400 48px/1.05 var(--pm-bd),sans-serif;color:#ffe27a;-webkit-text-stroke:8px #111;paint-order:stroke fill;text-wrap:balance;pointer-events:none;animation:pm-titre 1.8s ease both}
@keyframes pm-titre{0%{opacity:0;transform:scale(.7)}14%,70%{opacity:1;transform:none}to{opacity:0;visibility:hidden}}
.pm-piece.pm-carte-film{width:172px;height:240px}
.pm-carte-film b{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:26px 12px 11px;background:linear-gradient(#0000,#0b0610d9);color:#fff;font:800 15px/1.2 var(--pm-texte),sans-serif;text-align:left}
@media (min-width:900px){.pm-cinema video{object-fit:contain}.pm-c.tchat .pm-decor.pm-film-haut{position:absolute;left:50%;right:auto;width:225px;transform:translateX(-50%);border-radius:18px;-webkit-mask-image:none;mask-image:none}.pm-voir-film i{right:calc(50% - 104px);bottom:8px}}
@media (prefers-reduced-motion:reduce){.pm-decor.pm-film-haut video{display:block}.pm-cinema h2{animation-timing-function:step-end}}
`;
