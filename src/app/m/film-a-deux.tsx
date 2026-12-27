"use client";

/**
 * 🎬 NOTRE FILM (`docs/univers/album.md` § 21) : le demander d'une phrase (ou sans rien dire), le voir en grand quand il est prêt, puis
 * sa dernière image pour décor de la conversation, pendant 24 heures.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { codeDansTexte, codeLisible } from "@/lib/direct/mini-clikme";
import type { FilPublic } from "@/lib/direct/mini-clikme";
import { ACHAT_MAX, ACHAT_MIN, DUREES, SCENE_MAX, SCENE_MIN, STYLES_SCENE, secondesDeScene, IDEES_FILM, IDEE_MAX, PACKS, achatPossible, enCredits, enEuros, type Duree, type BulleScene, type FilmPublic, type StudioPublic, type StyleScene } from "@/lib/direct/mini-film";
import { Trace } from "./ecrans";
import { partagerFichier } from "./partage";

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
  // (⚖️ CGV § 6 : sans cette case, il garderait 14 jours pour se rétracter même après un film tourné)
  const [renonce, setRenonce] = useState(false);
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
        <input className="pm-champ" value={code} placeholder="J’ai un code" aria-label="Mon code" autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => {
          // (il colle souvent tout le message reçu : on n'en garde que le code)
          const t = e.target.value;
          const dedans = t.trim().length > 9 ? codeDansTexte(t) : "";
          setCode(dedans ? codeLisible(dedans) : t.toUpperCase().slice(0, 40));
        }} data-code-credits />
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
      {code.trim() ? null : (
        <label className="pm-case">
          <input type="checkbox" checked={renonce} onChange={(e) => setRenonce(e.target.checked)} data-renonce-credits />
          <span>Je les veux tout de suite : un crédit qui a servi ne peut plus être remboursé.</span>
        </label>
      )}
      <button
        type="button"
        className="pm-pilule"
        disabled={part || (code.trim() ? !entier : !bon || !accord || !renonce)}
        onClick={() => {
          if (code.trim()) {
            setPart(true);
            return void offrir(entier).then((oui) => (oui ? retour() : setPart(false)));
          }
          if (!accord || !renonce) return;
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

/** 🎭 Un de leurs messages, à toucher pour le mettre dans la scène. */
export const MotAChoisir = ({ moi, texte, choisi, plein, toucher }: { moi: boolean; texte: string; choisi: boolean; /** il y en a déjà cinq */ plein: boolean; toucher: () => void }) => (
  <button type="button" className={`pm-mot pm-a-choisir${moi ? " moi" : ""}`} aria-pressed={choisi} disabled={plein && !choisi} onClick={toucher} data-mot-a-choisir>
    {choisi ? <Trace t="fait" taille={17} /> : null}
    {texte}
  </button>
);
/** 🎭 Transformer en scène (§ 37) : combien de messages, quel genre, son prix. */
export function TransformerEnScene({ studio, combien, prenom, fermer, demander, direAge, payer, offrir }: { studio: NonNullable<StudioPublic>; /** de messages choisis */ combien: number; prenom: string; fermer: () => void; demander: (style: StyleScene) => Promise<unknown>; direAge: () => void; payer: (credits: number, accord: "majeur" | "parent") => Promise<unknown>; offrir: (code: string) => Promise<boolean> }) {
  const [style, setStyle] = useState<StyleScene>("western");
  const [part, setPart] = useState(false);
  const [achat, setAchat] = useState(false);
  const secondes = secondesDeScene(combien);
  const assez = studio.solde >= secondes;
  const bon = combien >= SCENE_MIN && combien <= SCENE_MAX;
  const dedans: ReactNode =
    studio.droit === "non" ? (
      <p className="pm-film-dit">Ici, les scènes ne sont pas possibles.</p>
    ) : studio.droit === "age" ? (
      <div className="pm-film-demande">
        <p className="pm-film-dit">Avant votre première scène, dis ton âge. On ne le montre à personne.</p>
        <button type="button" className="pm-pilule" onClick={direAge} data-film-age>
          Dire mon âge
        </button>
      </div>
    ) : achat ? (
      <AcheterDesCredits manque={secondes - studio.solde} retour={() => setAchat(false)} payer={payer} offrir={offrir} />
    ) : (
      <div className="pm-film-demande">
        <div className="rangee idees genres" role="group" aria-label="Le genre">
          {STYLES_SCENE.map((x) => (
            <button key={x.cle} type="button" aria-pressed={style === x.cle} onClick={() => setStyle(x.cle)} data-genre={x.cle}>
              {x.nom}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="pm-pilule"
          disabled={part || !assez || !bon}
          onClick={() => {
            setPart(true);
            void demander(style).finally(() => setPart(false));
          }}
          data-transformer
        >
          {bon ? `Transformer en scène · ${enEuros(secondes)}` : "Transformer en scène"}
        </button>
        <p className="pm-film-dit" data-solde={studio.solde}>
          {!bon ? `Touche de ${SCENE_MIN} à ${SCENE_MAX} messages.` : assez ? `${secondes} secondes, ${enCredits(secondes)}. Tu en as ${studio.solde}. S’il rate, ils te sont rendus.` : `${secondes} secondes : il faut ${enCredits(secondes)}, tu en as ${studio.solde}.`}{" "}
          {studio.vente && !assez ? (
            <button type="button" className="lien" onClick={() => setAchat(true)} data-acheter>
              En acheter
            </button>
          ) : null}
        </p>
      </div>
    );
  return (
    <div className="pm-bas">
      <div className="pm-choisir pm-verre" role="group" aria-label={`Transformer vos messages avec ${prenom} en scène`} data-transformer-en-scene>
        <div className="tetes">
          <b className="combien" role="status">
            {combien > 1 ? `${combien} messages` : combien ? "1 message" : "Tes messages"}
          </b>
          <button type="button" className="ferme" aria-label="Fermer" onClick={fermer} data-fermer-scene>
            <Trace t="croix" taille={20} />
          </button>
        </div>
        {dedans}
      </div>
    </div>
  );
}

/** La boîte du film, en haut de l'écran, est plus carrée que lui : on la centre sur les deux têtes. Rend la part de la largeur laissée à gauche. */
const RATIO_SCENE = 1 / 0.78;
const cadrage = (bulles: BulleScene[], boite: number) => {
  const vu = Math.min(1, boite / (16 / 9));
  const xs = bulles.map((b) => b.x);
  const milieu = (Math.min(...xs) + Math.max(...xs)) / 2;
  return { vu, gauche: Math.min(1 - vu, Math.max(0, milieu - vu / 2)) };
};
const place = (bulles: BulleScene[]) => {
  const { vu, gauche } = cadrage(bulles, RATIO_SCENE);
  return `${vu < 1 ? (gauche / (1 - vu)) * 100 : 50}% 0`;
};
/** Les mots sortent de la bouche, lettre par lettre, jusqu'à leur place dans la bulle. */
function sortirDeLaBouche(bulle: HTMLElement, texte: string, x: number, y: number) {
  bulle.replaceChildren(
    ...texte.split(/( )/).map((m) => {
      if (m === " ") return document.createTextNode(" ");
      const mot = document.createElement("span");
      mot.append(...[...m].map((l) => Object.assign(document.createElement("i"), { textContent: l })));
      return mot;
    }),
  );
  if (window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const r = bulle.getBoundingClientRect();
  const lettres = bulle.querySelectorAll("i");
  lettres.forEach((l, i) => {
    const o = l.getBoundingClientRect();
    const [X, Y] = [x - o.left - o.width / 2, y - o.top - o.height / 2];
    if (r.width) l.animate([{ transform: `translate(${X}px,${Y}px) scale(.15)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${X * 0.45}px,${Y * 0.4 - 6}px) scale(1.35) rotate(${i % 2 ? 9 : -9}deg)`, offset: 0.6 }, { transform: "none", opacity: 1 }], { duration: 430, delay: i * Math.min(40, 850 / lettres.length), easing: "ease-out", fill: "backwards" });
  });
}
const insecables = (t: string) => t.replace(/ ([?!:;])/g, "\u00a0$1");
/** 🎭 Leur scène : le film en haut, leurs vrais messages dessous ; chacun s'allume quand il se joue, et se dit dans sa bulle. */
function SceneEnGrand({ film, bulles, fermer, retirer }: { film: FilmPublic; bulles: BulleScene[]; fermer: () => void; retirer: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const boite = useRef<HTMLDivElement>(null);
  const bulle = useRef<HTMLParagraphElement>(null);
  const fil = useRef<HTMLDivElement>(null);
  const [src] = useState(film.adresse);
  const [muet, setMuet] = useState(false);
  const [fini, setFini] = useState(false);
  /** celui qui se dit (-1 : pas encore ; tous rallumés à la fin) */
  const [la, setLa] = useState(-1);
  const [mots] = useState(bulles);
  const jouer = useCallback((son: boolean) => {
    const v = video.current;
    if (!v) return;
    v.muted = !son;
    v.play().catch((e: Error) => {
      if (e.name === "NotAllowedError" && son) {
        v.muted = true;
        void v.play().catch(() => setFini(true));
      } else if (e.name !== "AbortError") setFini(true);
    });
  }, []);
  useEffect(() => jouer(true), [jouer]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [fermer]);
  useEffect(() => {
    let dite = -1;
    let image = 0;
    const suivre = () => {
      image = requestAnimationFrame(suivre);
      const [v, b, f] = [video.current, bulle.current, boite.current];
      if (!v || !b || !f) return;
      const s = v.currentTime;
      const k = v.ended ? -1 : mots.findLastIndex((m) => s >= m.a);
      const m = mots[k];
      if (k !== dite) {
        dite = k;
        setLa(k);
        fil.current?.children[k]?.scrollIntoView({ block: "nearest" });
        b.classList.remove("la");
        if (m) {
          const r = f.getBoundingClientRect();
          const { vu, gauche } = cadrage(mots, r.width / r.height);
          const X = (x: number) => ((x - gauche) / vu) * r.width;
          const texte = insecables(m.texte);
          b.textContent = texte;
          const large = b.offsetWidth / 2;
          const [tete, c] = [X(m.x), Math.min(r.width - large - 8, Math.max(large + 8, X(m.x)))];
          b.style.left = `${c}px`;
          b.style.bottom = `${Math.min(r.height - b.offsetHeight - 5, r.height * (1 - m.y) + 9)}px`;
          b.style.setProperty("--dx", `${Math.min(large - 22, Math.max(22 - large, tete - c))}px`);
          sortirDeLaBouche(b, texte, r.left + X(m.bx), r.top + m.by * r.height);
          b.classList.add("la");
        }
      } else if (m && s > m.a + 2.3) b.classList.remove("la");
    };
    image = requestAnimationFrame(suivre);
    return () => cancelAnimationFrame(image);
  }, [mots]);
  return (
    <div className={`pm-dessus pm-scene-jouee${fini || la < 0 ? "" : " joue"}`} role="dialog" aria-modal="true" aria-label={film.titre} data-scene-jouee={fini ? "finie" : "joue"}>
      <div className="film" ref={boite}>
        <video ref={video} src={src} poster={film.affiche} playsInline onEnded={() => setFini(true)} onPlay={() => setFini(false)} onVolumeChange={(e) => setMuet(e.currentTarget.muted)} style={{ objectPosition: place(mots) }} />
        <p className="dit" ref={bulle} aria-hidden="true" />
      </div>
      <button type="button" className="pm-fermer" onClick={fermer} aria-label="Fermer" data-fermer-film>
        <Trace t="croix" />
      </button>
      <h2>{film.titre}</h2>
      <div className="mots" ref={fil}>
        {mots.map((m, k) => (
          <p key={k} className={`pm-mot${m.moi ? " moi" : ""}${k === la ? " la" : ""}`} data-mot-joue={k === la ? "dit" : ""}>
            {m.texte}
          </p>
        ))}
      </div>
      <div className="bas">
        <button type="button" className="lien" onClick={() => window.confirm("Retirer cette scène ? Elle disparaît pour vous deux.") && retirer()} data-retirer-film>
          Retirer
        </button>
        {fini ? (
          <button
            type="button"
            className="pm-pilule b pm-verre"
            onClick={() => {
              if (video.current) video.current.currentTime = 0;
              jouer(true);
            }}
            data-revoir-film
          >
            Revoir la scène
          </button>
        ) : muet ? (
          <button type="button" className="pm-pilule b pm-verre" onClick={() => jouer(true)}>
            Mettre le son
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Le film qui se joue en grand, avec ses sons. */
function EnGrand({ film, prenom, fermer, retirer, partager }: { film: FilmPublic; prenom: string; fermer: () => void; retirer: () => void; /** 📤 il veut le montrer ailleurs */ partager: () => Promise<boolean> }) {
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
        <Partager film={film} prenom={prenom} demander={partager} />
      </div>
    </div>
  );
}

/** 📤 Le montrer ailleurs : à deux, il faut deux oui (`partageDuFilm`). */
function Partager({ film, prenom, demander }: { film: FilmPublic; prenom: string; demander: () => Promise<boolean> }) {
  const [part, setPart] = useState(false);
  const [fichier, setFichier] = useState<File | null>(null);
  const [src] = useState(film.adresse);
  const la = film.partage ?? "demander";
  // (chargé avant qu'il touche : le téléphone n'ouvre sa feuille de partage que tout de suite après un geste)
  useEffect(() => {
    if (la !== "oui") return;
    const fin = new AbortController();
    fetch(src, { signal: fin.signal })
      .then(async (r) => r.ok && setFichier(new File([await r.blob()], "notre-film.mp4", { type: "video/mp4" })))
      .catch(() => undefined);
    return () => fin.abort();
  }, [la, src]);
  if (la === "refuse") return <p className="pm-film-dit">{prenom} préfère le garder pour vous deux.</p>;
  if (la === "attend") return <p className="pm-film-dit" data-partage="attend">Demande envoyée. Il manque le oui de {prenom}.</p>;
  return (
    <>
      <button
        type="button"
        className="pm-pilule b pm-verre"
        disabled={part || (la === "oui" && !fichier)}
        onClick={() => {
          setPart(true);
          void (fichier ? partagerFichier(fichier, true) : demander()).finally(() => setPart(false));
        }}
        data-partage={la}
      >
        <Trace t="partager" taille={18} /> Partager
      </button>
      {la === "oui" ? null : <p className="pm-film-dit">{la === "repondre" ? `${prenom} est d’accord.` : `Il faudra le oui de ${prenom}.`}</p>}
    </>
  );
}

const ATTENTES = ["Silence… on tourne !", "On répète notre scène.", "Et… action !", "Encore une prise.", "C’est presque prêt."];
/**
 * Le film de leur conversation. `haut` : à montrer en haut ; `dit` : ce que dit son Mini-moi pendant le tournage ; `dessus` : le film en
 * grand. Il s'ouvre tout seul la première fois qu'on peut le voir. `rate` : celui qu'on attendait n'est jamais arrivé.
 */
export function useFilm(fil: FilPublic | null, { retirer, partager }: { retirer: (message: string) => void; partager: (film: string) => Promise<boolean> }) {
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
  // (ouvert en grand, il suit ce que l'autre répond)
  const oter = (id: string) => {
    fermer();
    retirer(id);
  };
  const enGrand = ouvert && (fil?.messages.flatMap((m) => (m.quoi === "film" && m.film.id === ouvert.id ? [m.film] : []))[0] ?? ouvert);
  return {
    haut: pret?.enHaut ? pret : null,
    tourne: Boolean(tourne),
    dit: tourne ? ATTENTES[Math.min(tour, ATTENTES.length - 1)] : "",
    rate,
    voir: setOuvert,
    dessus: enGrand?.bulles?.length ? (
      <SceneEnGrand key={enGrand.id} film={enGrand} bulles={enGrand.bulles} fermer={fermer} retirer={() => oter(enGrand.id)} />
    ) : enGrand ? (
      <EnGrand
        key={enGrand.id}
        film={enGrand}
        prenom={fil?.prenom ?? ""}
        fermer={fermer}
        partager={() => partager(enGrand.id)}
        retirer={() => oter(enGrand.id)}
      />
    ) : null,
  };
}

/**
 * 🖼️ Vu, il devient leur décor : sa dernière image, en grand derrière la conversation, tous les deux comme le film les a laissés. Un toucher
 * le rejoue. (Sa première image attend dessous, et reste si la vidéo ne se lit pas ; floue, elle prolonge le lieu sur les côtés.)
 */
export function FilmEnHaut({ film, voir }: { film: FilmPublic; voir: () => void }) {
  const [src] = useState(film.adresse);
  const [la, setLa] = useState(false);
  const cote = film.bulles?.length ? { objectPosition: place(film.bulles) } : undefined;
  return (
    <>
      <div className={`pm-decor ciel pm-film-haut${cote ? " large" : ""}`} data-film-en-haut={la ? "fin" : "charge"}>
        <div className="autour">
          <Affiche src={film.affiche} />
        </div>
        <div className="image">
          <Affiche src={film.affiche} style={cote} />
          <video
            style={cote}
            src={`${src}#t=${film.secondes - 0.2}`}
            className={la ? "la" : ""}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onLoadedMetadata={({ currentTarget: v }) => void (v.currentTime = Math.max(0, Math.min(film.secondes, Number.isFinite(v.duration) ? v.duration : film.secondes) - 0.12))}
            onSeeked={({ currentTarget: v }) => v.currentTime > 0 && setLa(true)}
          />
        </div>
      </div>
      <button type="button" className="pm-voir-film" onClick={voir} aria-label={`Revoir « ${film.titre} »`} data-voir-film>
        <i>
          <Trace t="lire" taille={19} />
        </i>
      </button>
    </>
  );
}
/** Sa carte, dans la conversation (il y reste après ses 24 heures). */
export const CarteFilm = ({ film, voir }: { film: FilmPublic; voir: () => void }) => {
  return (
    <button type="button" className={`pm-piece pm-carte-film${film.moi ? " moi" : ""}${film.bulles?.length ? " large" : ""}`} onClick={voir} aria-label={`Voir « ${film.titre} »`} data-carte-film={film.id}>
      <Affiche src={film.affiche} style={film.bulles?.length ? { objectPosition: place(film.bulles) } : undefined} />
      <b>{film.titre}</b>
      <i>
        <Trace t="lire" />
      </i>
    </button>
  );
};
/** (la première adresse reste : chaque relecture en signe parfois une autre) */
function Affiche({ src, style }: { src: string; style?: { objectPosition: string } }) {
  const [la] = useState(src);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={la} alt="" style={style} />;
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
@media (max-height:700px){.pm-choisir .rangee.idees:not(.genres){display:none}}
.pm-choisir .tetes .combien{align-self:center;padding:0 10px;font:800 16px var(--pm-texte),sans-serif;color:#fff}
.pm-mot.pm-a-choisir{font:700 17px/1.4 var(--pm-texte),sans-serif;opacity:.62;transition:opacity .2s}
.pm-mot.pm-a-choisir[aria-pressed=true]{opacity:1;outline:3px solid #fff;outline-offset:2px}
.pm-mot.pm-a-choisir:disabled{opacity:.35;cursor:default}
.pm-a-choisir svg{display:inline-block;vertical-align:-3px;margin-right:7px}
.pm-dessus.pm-scene-jouee{background:#1d1426}
.pm-scene-jouee .film{position:relative;flex:none;width:100%;height:min(78vw,52dvh);overflow:hidden;background:#000}
.pm-scene-jouee video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pm-scene-jouee .dit{position:absolute;margin:0;width:max-content;max-width:min(82%,360px);padding:4px 10px;border-radius:12px;background:#fff;color:#17101f;border:2px solid #17101f;font:400 clamp(14px,4.3vw,18px)/1.1 var(--pm-bd),sans-serif;letter-spacing:.02em;text-align:center;overflow-wrap:anywhere;translate:-50% 0;visibility:hidden}
.pm-scene-jouee .dit.la{visibility:visible}
.pm-scene-jouee .dit:after,.pm-scene-jouee .dit:before{content:"";position:absolute;left:calc(50% + var(--dx,0px));top:100%;margin-left:-8px;border:8px solid #0000;border-top:12px solid #17101f;border-bottom:0}
.pm-scene-jouee .dit:before{top:calc(100% - 1px);margin-left:-5px;border-width:8px 5px 0;border-top-color:#fff;z-index:1}
.pm-scene-jouee .dit span{display:inline-block}
.pm-scene-jouee .dit i{display:inline-block;font-style:normal}
.pm-dessus.pm-scene-jouee .pm-fermer{top:calc(min(78vw,52dvh) + 6px);right:12px;background:#ffffff1f}
.pm-scene-jouee h2{margin:0;padding:18px 68px 6px;font:800 17px/1.2 var(--pm-texte),sans-serif;text-align:center;color:#ffffffd9}
.pm-scene-jouee .mots{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:9px;padding:14px 16px}
.pm-scene-jouee .mots p{flex:none;transition:opacity .3s}
.pm-scene-jouee.joue .mots p{opacity:.38}
.pm-scene-jouee.joue .mots p.la{opacity:1}
.pm-scene-jouee .bas{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;padding:6px 16px calc(14px + env(safe-area-inset-bottom))}
.pm-scene-jouee .bas .lien{min-height:44px;padding:0 6px;border:0;background:none;color:#ffffffc7;font:700 15px var(--pm-texte),sans-serif;cursor:pointer}
.pm-c.fil .pm-bord:has(.pm-film-haut){min-height:min(390px,44dvh)}
.pm-c.fil .pm-decor.pm-film-haut{position:fixed;inset:0;-webkit-mask-image:none;mask-image:none;animation:pm-se-leve 1s ease both}
.pm-c.fil .pm-film-haut .autour{position:absolute;inset:-40px;filter:blur(26px) brightness(.4)}
.pm-c.fil .pm-film-haut img,.pm-c.fil .pm-film-haut video{position:absolute;inset:0;transform:none;width:100%;height:100%;min-height:0;max-width:none;aspect-ratio:auto;object-fit:cover}
.pm-c.fil .pm-film-haut .image{position:absolute;left:0;right:0;top:min(0px,calc(44dvh - 100vw));aspect-ratio:9/16;-webkit-mask-image:linear-gradient(#000 62%,#0000);mask-image:linear-gradient(#000 62%,#0000)}
.pm-c.fil .pm-film-haut.large .image{top:0;aspect-ratio:1/.78;-webkit-mask-image:linear-gradient(#000 80%,#0000);mask-image:linear-gradient(#000 80%,#0000)}
.pm-film-haut video{opacity:0;transition:opacity .8s}
.pm-film-haut video.la{opacity:1}
.pm-film-haut .image:after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 52%,#160d1fb3 78%)}
.pm-c.fil:has(.pm-film-haut) :is(.pm-sous,.pm-jour){color:#fff;text-shadow:0 1px 6px #0b0610,0 0 3px #0b0610}
.pm-cinema .pm-pilule svg{vertical-align:-3px}
.pm-oui-non{display:flex;gap:8px;margin-top:10px}
.pm-oui-non .pm-pilule{flex:1}
.pm-voir-film{position:absolute;inset:0;z-index:4;border:0;background:none;cursor:pointer}
.pm-voir-film i{position:absolute;right:12px;bottom:-14px;width:44px;height:44px;border-radius:50%;background:#160d1f66;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;display:flex;align-items:center;justify-content:center}
.pm-cinema video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#05060c}
.pm-cinema h2{position:absolute;z-index:4;left:20px;right:20px;bottom:17%;margin:0;text-align:center;font:400 48px/1.05 var(--pm-bd),sans-serif;color:#ffe27a;-webkit-text-stroke:8px #111;paint-order:stroke fill;text-wrap:balance;pointer-events:none;animation:pm-titre 1.8s ease both}
@keyframes pm-titre{0%{opacity:0;transform:scale(.7)}14%,70%{opacity:1;transform:none}to{opacity:0;visibility:hidden}}
.pm-piece.pm-carte-film{width:172px;height:240px}
.pm-piece.pm-carte-film.large{width:236px;height:184px}
.pm-carte-film b{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:26px 12px 11px;background:linear-gradient(#0000,#0b0610d9);color:#fff;font:800 15px/1.2 var(--pm-texte),sans-serif;text-align:left}
@media (min-width:900px){.pm-dessus.pm-scene-jouee{left:50%;right:auto;width:560px;translate:-50% 0}.pm-scene-jouee .film{height:min(437px,56dvh)}.pm-dessus.pm-scene-jouee .pm-fermer{top:calc(min(437px,56dvh) + 6px)}.pm-c.fil .pm-film-haut.large .image{top:0!important}.pm-cinema video{object-fit:contain}.pm-c.tchat .pm-film-haut{left:var(--col)}.pm-c.fil .pm-film-haut .image{left:calc(var(--col)/2 + 50vw - 230px);right:auto;width:460px;top:calc(min(400px,46dvh) - 460px);-webkit-mask-image:linear-gradient(90deg,#0000,#000 14% 86%,#0000),linear-gradient(#000 62%,#0000);mask-image:linear-gradient(90deg,#0000,#000 14% 86%,#0000),linear-gradient(#000 62%,#0000);-webkit-mask-composite:source-in;mask-composite:intersect}.pm-voir-film i{right:calc(50% - 200px);bottom:8px}}
@media (prefers-reduced-motion:reduce){.pm-decor.pm-film-haut video{display:block;transition:none}.pm-cinema h2{animation-timing-function:step-end}}
`;
