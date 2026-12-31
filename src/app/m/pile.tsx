"use client";

/**
 * 👆 LES MINI-MOI UN PAR UN (`docs/univers/onglet-mini-moi.md` § 3 bis, maquette https://claude.ai/artifact/SxJNE62GEZR52AZAmrZe2Q) : la pile
 * qu'on fait glisser, « Chercher » et ses familles, l'écran du concours. Même avec 500 Mini-moi, trois cartes seulement sont dans la page.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { FAMILLES, LES_FAMILLES, PRIX_AVEC_MA_TETE, PRIX_EMOTICONE, type CataloguePublic, type CreePublic, type Famille, type PalmaresPublic } from "@/lib/direct/mini-crees";
import { enCredits } from "@/lib/direct/mini-film";
import type { Rappel } from "./[jeton]/creer";
import { AvecGeste } from "./[jeton]/moi-vivant";
import { appelMini } from "./appel";
import { CarteEnMain } from "./attraper";
import { Trace, garderIci, lireIci } from "./ecrans";
import { calme } from "./super-jeu";

/** Le décor en petit (`mondes/<nom>-petit.webp`), et le même en grand, avec son muret. */
const DECORS = [
  ["pont", "decors/normal"],
  ["rue", "decors/detective"],
  ["theatre", "decors/showman"],
  ["ville", "decors/heros"],
  ["lune", "mondes/lune"],
  ["plage", "mondes/plage"],
  ["toit", "mondes/toit"],
  ["tokyo", "mondes/tokyo"],
] as const;
/** Chacun garde toujours le même décor. */
const decorDe = (id: string) => DECORS[parseInt(id.slice(0, 6), 16) % DECORS.length];
export const decorDuMini = (id: string) => `/mini/mondes/${decorDe(id)[0]}-petit.webp`;
const sansAccents = (t: string) => t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

// ─── ce que ce téléphone retient ─────────────────────────────────────────────────────────────────────────────────────────

/** Les derniers vus d'abord ; ceux gardés de côté ; ceux passés d'une croix (ils ne reviennent plus tout seuls). */
type Liste = "vus" | "gardes" | "passes";
const cleDe = (l: Liste) => `pm-minis-${l}`;
const lire = (l: Liste) => lireIci(cleDe(l)).split(",").filter(Boolean);
const mettre = (l: Liste, id: string, dedans = true) => {
  const reste = lire(l).filter((x) => x !== id);
  garderIci(cleDe(l), (dedans ? [id, ...reste] : reste).slice(0, 1000).join(","));
};

// ─── la pile ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

type Filtre = Famille | "concours" | null;
/** `liste` : des Mini-moi, la carte du concours glissée au milieu, et la fin. Elle ne change pas pendant qu'il glisse. */
export type EtatPile = { filtre: Filtre; liste: string[]; i: number };
/** Les jamais vus d'abord, puis ceux vus il y a le plus longtemps. `depuis` : on commence par lui. */
export function nouvellePile(tout: CataloguePublic, filtre: Filtre = null, depuis = ""): EtatPile {
  const [vus, passes] = [lire("vus"), lire("passes")];
  const rang = (id: string) => (id === depuis ? -Infinity : vus.includes(id) ? vus.length - vus.indexOf(id) : 0);
  const ids = tout.minis
    .filter((x) => (filtre === "concours" ? x.concourt : filtre ? x.famille === filtre : x.id === depuis || !passes.includes(x.id)))
    .map((x) => x.id)
    .sort((a, b) => (filtre === "concours" ? 0 : rang(a) - rang(b)));
  const liste = filtre ? [...ids, "fin"] : [...ids.slice(0, 4), "concours", ...ids.slice(4), "fin"];
  return { filtre, liste, i: Math.max(0, liste.indexOf(depuis)) };
}

type Gestes = {
  /** 🏙️ l’immeuble */
  maCollection: () => void;
  creer: () => void;
  chercher: () => void;
  concours: () => void;
  /** sa page : avec sa tête, signaler, décider qui s'en sert */
  fiche: (id: string) => void;
  /** (absent : il n'a pas encore d'ami) */
  envoyer?: { mot: string; faire: (id: string) => void };
  voter: (id: string) => Promise<unknown>;
  /** 🪙 `true` : c'est fait, il est dans ses émoticônes */
  acheter: (x: CreePublic, tete: boolean) => Promise<boolean>;
};
const TEMPS = 300;

export function Pile({ tout, pile, changer, erreur, enCours, gestes, rappel, boutique }: { tout: CataloguePublic; pile: EtatPile; changer: (p: EtatPile) => void; erreur: string; /** 🎬 l'un des siens se filme */ enCours?: string; gestes: Gestes; /** ce qui l'attend */ rappel?: Rappel | null; /** 🪙 */ boutique?: () => void }) {
  const { filtre, liste, i } = pile;
  const id = liste[i];
  const x = tout.minis.find((y) => y.id === id);
  const boite = useRef<HTMLDivElement>(null);
  /** le bord où il se tient, sur la carte de devant : les flèches s'y posent */
  const [bord, setBord] = useState(0);
  const bas = useRef<HTMLDivElement>(null);
  const [taille, setTaille] = useState({ large: 0, haut: 0, ligne: 0 });
  const [dit, setDit] = useState({ mot: "", n: 0 });
  const [gardes, setGardes] = useState(() => lire("gardes"));
  const [montrer, setMontrer] = useState(false);
  /** 🪙 « Le prendre » ; `pris` : il vient de l'avoir */
  const [feuille, setFeuille] = useState<"" | "choix" | "pris">("");
  const [tour, setTour] = useState(0);
  const doigt = useRef<{ id: number; x: number; le: number; d: number } | null>(null);
  const bouge = useRef(false);

  useLayoutEffect(() => {
    const mesurer = () => {
      const [b, a] = [boite.current, bas.current];
      if (b && a) setTaille({ large: b.clientWidth, haut: b.clientHeight, ligne: a.offsetTop - 146 });
    };
    mesurer();
    window.addEventListener("resize", mesurer);
    return () => window.removeEventListener("resize", mesurer);
  }, []);

  const carte = (ou: "avant" | "ici" | "apres") => boite.current?.querySelector<HTMLElement>(`[data-place=${ou}]`) ?? null;
  const loin = () => (boite.current?.clientWidth ?? 400) * 1.35;
  const placer = (e: HTMLElement | null, de: number, doux = false) => {
    if (!e) return;
    e.style.transition = doux && !calme() ? `transform ${TEMPS}ms cubic-bezier(.2,.8,.3,1)` : "none";
    e.style.transform = de ? `translateX(${de}px) rotate(${calme() ? 0 : (de / loin()) * 12}deg)` : "none";
  };
  const reculer = (e: HTMLElement | null, part: number, doux = false) => {
    if (!e) return;
    e.style.transition = doux && !calme() ? `transform ${TEMPS}ms` : "none";
    e.style.transform = `scale(${0.94 + 0.06 * part})`;
  };
  const auRepos = (doux = false) => {
    placer(carte("ici"), 0, doux);
    placer(carte("avant"), -loin(), doux);
    reculer(carte("apres"), 0, doux);
  };
  useLayoutEffect(() => {
    auRepos();
    bouge.current = false;
    if (id !== "concours" && id !== "fin") mettre("vus", id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- (une nouvelle carte est là : elles reprennent leur place)
  }, [id, liste]);
  const aller = (de: 1 | -1) => {
    setMontrer(false);
    if (bouge.current) return;
    if (!liste[i + de]) return auRepos(true);
    bouge.current = true;
    if (de > 0) {
      placer(carte("ici"), -loin(), true);
      reculer(carte("apres"), 1, true);
    } else placer(carte("avant"), 0, true);
    window.setTimeout(() => changer({ ...pile, i: i + de }), calme() ? 0 : TEMPS);
  };

  // (la première fois seulement, la carte montre le geste)
  useEffect(() => {
    if (lireIci("pm-minis-glisse") || liste.length < 3) return;
    const t = [
      window.setTimeout(() => {
        if (doigt.current || bouge.current) return;
        setMontrer(true);
        placer(carte("ici"), -56, true);
        reculer(carte("apres"), 0.2, true);
      }, 1800),
      window.setTimeout(() => !doigt.current && !bouge.current && auRepos(true), 2500),
      window.setTimeout(() => setMontrer(false), 5000),
    ];
    return () => t.forEach((y) => window.clearTimeout(y));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- (une seule fois, à l'ouverture)
  }, []);
  useEffect(() => {
    if (!dit.mot) return;
    const t = window.setTimeout(() => setDit({ mot: "", n: 0 }), 2800);
    return () => window.clearTimeout(t);
  }, [dit]);
  const dire = (mot: string) => setDit((y) => ({ mot, n: y.n + 1 }));

  const pose = (e: PointerEvent<HTMLDivElement>) => {
    if (bouge.current || doigt.current || e.button || (e.target as Element).closest("button")) return;
    doigt.current = { id: e.pointerId, x: e.clientX, le: performance.now(), d: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setMontrer(false);
  };
  const glisse = (e: PointerEvent) => {
    const g = doigt.current;
    if (g?.id !== e.pointerId) return;
    g.d = e.clientX - g.x;
    const avant = carte("avant");
    if (g.d < 0) {
      placer(avant, -loin());
      placer(carte("ici"), liste[i + 1] ? g.d : g.d / 4);
      reculer(carte("apres"), Math.min(1, -g.d / taille.large));
    } else {
      placer(carte("ici"), avant ? 0 : g.d / 4);
      placer(avant, Math.min(0, -loin() + g.d * 1.35));
    }
  };
  const lache = (e: PointerEvent, annule = false) => {
    const g = doigt.current;
    if (g?.id !== e.pointerId) return;
    doigt.current = null;
    const loinAssez = Math.abs(g.d) > taille.large * 0.24 || (Math.abs(g.d) > 24 && Math.abs(g.d) / (performance.now() - g.le) > 0.45);
    if (!annule && loinAssez) {
      garderIci("pm-minis-glisse", "1");
      return aller(g.d < 0 ? 1 : -1);
    }
    auRepos(true);
    if (!annule && Math.abs(g.d) < 8) setTour((n) => n + 1);
  };
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFeuille("");
      else if (!feuille && e.key === "ArrowRight") aller(1);
      else if (!feuille && e.key === "ArrowLeft") aller(-1);
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  });

  const passer = () => {
    if (bouge.current) return;
    if (x) {
      if (!lire("passes").length) dire("Il ne reviendra plus tout seul. Tu le retrouves dans Chercher.");
      mettre("passes", x.id);
    }
    aller(1);
  };
  const garde = Boolean(x && gardes.includes(x.id));
  const mettreDeCote = () => {
    if (!x) return;
    mettre("gardes", x.id, !garde);
    setGardes(lire("gardes"));
    if (!garde) dire("Gardé de côté. Tu le retrouves dans Chercher.");
  };
  const enLice = tout.minis.filter((y) => y.concourt);
  const vote = enLice.some((y) => y.vote);
  const aVoter = filtre === "concours" && x && !vote && x.aMoi !== "cree";
  const envoi = gestes.envoyer;
  const [mot, faire, cle]: [string, () => void, string] =
    id === "concours"
      ? ["Voir le concours", gestes.concours, "concours"]
      : id === "fin"
        ? ["Recommencer", () => (garderIci(cleDe("passes"), ""), changer(nouvellePile(tout, filtre))), "recommencer"]
        : !x
          ? ["Le suivant", () => aller(1), "suivant"]
          : aVoter
            ? ["Voter pour lui", () => void gestes.voter(x.id).then((r) => r && dire(`Ton vote est compté. Tu peux changer jusqu’au ${tout.concours.fin}.`)), "voter"]
            : !x.aMoi
              ? ["Le prendre", () => setFeuille("choix"), "prendre"]
              : envoi
                ? [envoi.mot, () => envoi.faire(x.id), "envoyer"]
                : ["Voir sa page", () => gestes.fiche(x.id), "fiche"];

  return (
    <>
      <div className="pm-pile" ref={boite} data-pile={filtre ?? "tous"}>
        <div className="cartes" onPointerDown={pose} onPointerMove={glisse} onPointerUp={lache} onPointerCancel={(e) => lache(e, true)}>
          {([1, 0, -1] as const).map((de) => {
            const y = liste[i + de];
            if (!y) return null;
            const mini = tout.minis.find((z) => z.id === y);
            const place = de === 0 ? "ici" : de > 0 ? "apres" : "avant";
            return (
              <article key={y} className={mini ? place : `${place} special`} data-place={place} inert={de !== 0} {...(de === 0 ? { "data-carte-mini": y } : {})}>
                {mini ? <Carte x={mini} joue={de === 0 && !feuille} tour={tour} taille={taille} auBord={de === 0 ? setBord : undefined} plus={() => gestes.fiche(mini.id)} /> : <Speciale quoi={y} tout={tout} enLice={enLice} filtre={filtre} />}
              </article>
            );
          })}
        </div>
        <div className="haut">
          <button type="button" className="pil" onClick={gestes.maCollection} aria-label="Revenir à ma collection" data-a-ma-collection>
            <Trace t="retour" taille={21} />
          </button>
          <button type="button" className="pil" onClick={gestes.chercher} aria-label="Chercher un Mini-moi" data-chercher>
            <Trace t="louche" taille={21} />
            {filtre ? null : <span className={boutique ? "large" : undefined}>Chercher</span>}
          </button>
          {boutique && !filtre ? (
            <button type="button" className="pil or" onClick={boutique} aria-label={`Tu as ${enCredits(tout.credits)}, voir la boutique`} data-mon-solde={tout.credits}>
              {enCredits(tout.credits)}
              <Trace t="plus" taille={16} />
            </button>
          ) : null}
          {filtre ? (
            <button type="button" className="pil jaune" onClick={() => changer(nouvellePile(tout, null, x?.id))} aria-label={`${filtre === "concours" ? "Concours" : FAMILLES[filtre].nom} : revoir tous les Mini-moi`} data-sans-filtre>
              {filtre === "concours" ? "Concours" : FAMILLES[filtre].nom}
              <Trace t="croix" taille={18} />
            </button>
          ) : null}
          <button type="button" className="pil" onClick={gestes.creer} data-creer-le-mien>
            Créer le mien
          </button>
        </div>
        {rappel ? (
          <button type="button" className="pil encours" onClick={rappel.ouvrir} {...rappel.attributs}>
            <i className="pm-neuf" />
            {rappel.mot}
          </button>
        ) : null}
        {enCours ? (
          <button type="button" className={rappel ? "pil encours dessous" : "pil encours"} onClick={() => gestes.fiche(enCours)} data-se-filme>
            On filme le tien
            <span className="vers"><Trace t="retour" taille={18} /></span>
          </button>
        ) : null}
        <button type="button" className="fleche g" onClick={() => aller(-1)} disabled={!liste[i - 1]} style={{ top: (x && bord ? bord : taille.ligne) - 56 }} aria-label="Le précédent" data-precedent>
          <Trace t="retour" />
        </button>
        <button type="button" className="fleche d" onClick={() => aller(1)} disabled={!liste[i + 1]} style={{ top: (x && bord ? bord : taille.ligne) - 56 }} aria-label="Le suivant" data-suivant>
          <Trace t="retour" />
        </button>
        {montrer ? <p className="geste">Glisse pour voir le suivant</p> : null}
        <div className="bas" ref={bas}>
          <button type="button" className="rond" onClick={passer} disabled={!liste[i + 1]} aria-label="Pas pour moi, au suivant" data-passer>
            <Trace t="croix" />
          </button>
          <button type="button" className="pm-btn" onClick={() => !bouge.current && faire()} data-gros-bouton={cle}>
            {mot}
          </button>
          <button type="button" className="rond coeur" aria-pressed={garde} onClick={mettreDeCote} disabled={!x} aria-label="Garder de côté" data-garder-mini>
            <Trace t="bisou" />
          </button>
        </div>
        {erreur || dit.mot ? (
          <p className="dit" role={erreur ? "alert" : "status"}>
            {erreur || dit.mot}
          </p>
        ) : null}
      </div>
      {feuille && x ? (
        <div className="pm-pile-voile" onClick={(e) => e.target === e.currentTarget && setFeuille("")}>
          <div className="feuille" role="dialog" aria-modal="true" aria-label={x.nom} data-feuille={feuille}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.image} alt="" />
            {feuille === "pris" ? (
              <>
                <h2>Dans tes émoticônes</h2>
                <p>Envoie-le autant de fois que tu veux.</p>
                {envoi ? (
                  <button type="button" className="pm-btn" onClick={() => envoi.faire(x.id)} data-envoyer-mini>
                    {envoi.mot}
                  </button>
                ) : null}
                <button type="button" className="pm-lien" onClick={() => setFeuille("")} data-continuer-a-voir>
                  Continuer à regarder
                </button>
              </>
            ) : (
              <>
                <h2>{x.nom}</h2>
                <p>Tu as {enCredits(tout.credits)}</p>
                <Choix titre="En émoticône" dessous={`Avec la tête de ${x.par || "son créateur"}, tout de suite`} prix={enCredits(PRIX_EMOTICONE)} faire={() => gestes.acheter(x, false).then((oui) => oui && setFeuille("pris"))} cle="emoticone" />
                <Choix titre="Avec ma tête" dessous="On le filme avec ton visage" prix={tout.complet ? "Demain" : enCredits(PRIX_AVEC_MA_TETE)} ferme={tout.complet} faire={() => gestes.acheter(x, true)} cle="tete" />
                {erreur ? (
                  <p role="alert" style={{ color: "#ffb3cf" }}>
                    {erreur}
                  </p>
                ) : null}
                <button type="button" className="pm-lien" onClick={() => setFeuille("")}>
                  Pas maintenant
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}

function Choix({ titre, dessous, prix, ferme, faire, cle }: { titre: string; dessous: string; prix: string; ferme?: boolean; faire: () => Promise<unknown>; cle: string }) {
  const part = useRef(false);
  return (
    <button
      type="button"
      className="choix"
      disabled={ferme}
      onClick={() => {
        // (touché deux fois : une seule demande)
        if (part.current) return;
        part.current = true;
        void faire().finally(() => (part.current = false));
      }}
      data-choix={cle}
    >
      <span>
        <b>{titre}</b>
        <small>{dessous}</small>
      </span>
      <i>{prix}</i>
    </button>
  );
}

/** Il fait son geste quand il est devant, quelques fois ; le toucher le rejoue. */
function Carte({ x, joue, tour, taille, auBord, plus }: { x: CreePublic; joue: boolean; tour: number; taille: { large: number; haut: number; ligne: number }; auBord?: (ligne: number) => void; plus: () => void }) {
  const [forme, setForme] = useState(0);
  const [carte] = useState(() => (x.attrape ? new CarteEnMain() : undefined));
  const [fois, setFois] = useState(0);
  const [attend, setAttend] = useState(false);
  const fini = useCallback(() => setAttend(true), []);
  useEffect(() => {
    if (!attend || !joue || fois >= 3) return;
    const t = window.setTimeout(() => (setAttend(false), setFois((n) => n + 1)), 2200);
    return () => window.clearTimeout(t);
  }, [attend, joue, fois]);
  const d = `/mini/${decorDe(x.id)[1]}`;
  const { large, haut } = taille;
  // (un nom et un geste sur deux lignes montent plus haut : il monte avec eux, ses pieds ne touchent jamais les mots)
  const mots = useRef<HTMLDivElement>(null);
  const [libre, setLibre] = useState(0);
  useLayoutEffect(() => {
    const e = mots.current;
    if (!e) return;
    const mesurer = () => setLibre(e.offsetTop);
    mesurer();
    const o = new ResizeObserver(mesurer);
    o.observe(e);
    return () => o.disconnect();
  }, [haut]);
  const pieds = Math.min(taille.ligne, libre ? libre - 30 : Infinity);
  // (rien ne dépasse de l'écran, et sa tête reste sous les boutons du haut)
  const hauteur = Math.round(Math.max(0, Math.min(haut * 0.5, pieds - 74, forme ? (large * 0.94) / forme : Infinity)));
  // (assis, ses jambes pendent devant le muret : c'est le muret qui monte)
  const ligne = Math.round(pieds - (x.assise ? hauteur * (1 - x.assise) : 0));
  useLayoutEffect(() => auBord?.(pieds), [auBord, pieds]);
  const bouge = joue && forme > 0 && hauteur > 0 && (tour > 0 || !calme());
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ciel" src={`${d}.jpg`} alt="" draggable={false} style={{ height: ligne + 3 }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mur" src={`${d}-muret.webp`} alt="" draggable={false} style={{ top: ligne, height: haut - ligne }} />
      <div className="ombre" style={{ "--ligne": `${ligne}px` } as CSSProperties} />
      <div className="lui" style={{ top: pieds + 8 - hauteur, height: hauteur }}>
        <AvecGeste hauteur={hauteur} geste={bouge ? { cle: `${x.id}-${tour}-${fois}`, clip: x.clip, image: x.image, miroir: false, carte, place: pieds - 60, tient: 500, fini } : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.image} alt="" draggable={false} style={{ height: hauteur, display: "block", maxWidth: "none" }} onLoad={(e) => setForme(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
        </AvecGeste>
      </div>
      <div className="mots" ref={mots}>
        <h1>{x.nom}</h1>
        <p>{x.geste}</p>
        <button type="button" onClick={plus} data-sa-page={x.id}>
          {x.aMoi === "cree" ? "Il est à toi" : x.par ? `Créé par ${x.par}` : "Sa page"}
          <Trace t="points" taille={20} />
        </button>
      </div>
    </>
  );
}

function Trio({ de }: { de: { image: string }[] }) {
  return (
    <div className="trio">
      {de.slice(0, 3).map((x, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={k} src={x.image} alt="" draggable={false} />
      ))}
    </div>
  );
}
function Speciale({ quoi, tout, enLice, filtre }: { quoi: string; tout: CataloguePublic; enLice: CreePublic[]; filtre: Filtre }) {
  const { concours, gagnant } = tout;
  if (quoi === "concours")
    return (
      <div className="dedans" data-concours>
        <Trio de={enLice} />
        <h1>Concours {concours.mois}</h1>
        <p>{enLice.length ? `Vote pour ton préféré, jusqu’au ${concours.fin}. Le résultat arrive le lendemain.` : `Personne encore. Le tien peut être le premier, jusqu’au ${concours.fin}.`}</p>
        {gagnant ? (
          <p data-gagnant>
            Le Mini-moi {gagnant.mois} : <b>{gagnant.nom}</b>, créé par {gagnant.par}
          </p>
        ) : null}
      </div>
    );
  if (quoi === "fin")
    return (
      <div className="dedans" data-fin>
        <Trio de={tout.minis.slice(-3)} />
        <h1>{tout.minis.length ? "Tu les as tous vus" : "Personne d’autre pour l’instant"}</h1>
        <p>{filtre ? "Il y en a d’autres dans les autres familles." : tout.minis.length ? "Les nouveaux arriveront ici, en premier." : "Le tien peut être le premier."}</p>
      </div>
    );
  return (
    <div className="dedans">
      <h1>Il n’est plus là</h1>
      <p>Ce Mini-moi n’est plus au catalogue.</p>
    </div>
  );
}

// ─── chercher ────────────────────────────────────────────────────────────────────────────────────────────────────────────

function Tuile({ x, voir, mot }: { x: Pick<CreePublic, "id" | "nom" | "image">; voir: (id: string) => void; mot?: string }) {
  return (
    <button type="button" className="tuile" onClick={() => voir(x.id)} data-tuile-mini={x.id}>
      <span style={{ backgroundImage: `url(${decorDuMini(x.id)})` }}>
        {x.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={x.image} alt="" loading="lazy" />
        ) : null}
        {mot ? <i>{mot}</i> : null}
      </span>
      {x.nom}
    </button>
  );
}
const Rangee = ({ titre, children }: { titre: string; children: ReactNode }) => (
  <>
    <h2>{titre}</h2>
    <div className="rangee">{children}</div>
  </>
);
/** `voir` : il vient en grand ; `famille` : la pile ne montre plus qu'elle. */
export function Chercher({ tout, voir, famille, concours }: { tout: CataloguePublic; voir: (id: string) => void; famille: (f: Famille) => void; concours: () => void }) {
  const [texte, setTexte] = useState("");
  const [memoire] = useState(() => ({ vus: lire("vus"), gardes: lire("gardes") }));
  const mots = sansAccents(texte).split(/\s+/).filter(Boolean);
  const siens = new Set(tout.miens.map((x) => x.id));
  const tous = [...tout.miens, ...tout.minis.filter((x) => !siens.has(x.id))];
  const trouves = tous.filter((x) => mots.every((m) => sansAccents(`${x.nom} ${x.geste} ${x.par} ${FAMILLES[x.famille].nom}`).includes(m)));
  const ceux = (ids: string[]) => ids.flatMap((id) => tout.minis.find((x) => x.id === id) ?? []).slice(0, 20);
  const [gardes, vus] = [ceux(memoire.gardes), ceux(memoire.vus)];
  const familles = LES_FAMILLES.flatMap((f) => {
    const x = tout.minis.find((y) => y.famille === f);
    return x ? [{ f, x }] : [];
  });
  return (
    <div className="pm-ch" data-ecran-chercher>
      <input className="pm-champ" type="search" aria-label="Chercher un Mini-moi" placeholder="Chercher : diva, papi…" value={texte} onChange={(e) => setTexte(e.target.value)} autoComplete="off" data-chercher-mini />
      {mots.length ? (
        trouves.length ? (
          <>
            <h2>{trouves.length > 1 ? `${trouves.length} trouvés` : "1 trouvé"}</h2>
            <div className="grille">
              {trouves.slice(0, 60).map((x) => (
                <Tuile key={x.id} x={x} voir={voir} />
              ))}
            </div>
          </>
        ) : (
          <p className="pm-mm-vide">Aucun Mini-moi ne correspond. Essaie un autre mot.</p>
        )
      ) : (
        <>
          <button type="button" className="ligne" onClick={concours} data-vers-concours>
            <Trace t="bravo" />
            <span>
              <b>Concours {tout.concours.mois}</b>
              <small>Les candidats, les résultats</small>
            </span>
            <span className="vers"><Trace t="retour" taille={22} /></span>
          </button>
          {familles.length ? (
            <>
              <h2>Tu veux dire quoi ?</h2>
              <div className="familles">
                {familles.map(({ f, x }) => (
                  <button key={f} type="button" style={{ background: FAMILLES[f].couleur }} onClick={() => famille(f)} data-famille={f}>
                    <span>{FAMILLES[f].nom}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={x.image} alt="" />
                  </button>
                ))}
              </div>
            </>
          ) : null}
          {tout.miens.length ? (
            <Rangee titre="À toi">
              {tout.miens.map((x) => (
                <Tuile key={x.id} x={x} voir={voir} mot={x.etat === "tourne" ? "On le filme" : x.etat === "rate" ? "Pas sorti" : undefined} />
              ))}
            </Rangee>
          ) : null}
          {gardes.length ? (
            <Rangee titre="Gardés de côté">
              {gardes.map((x) => (
                <Tuile key={x.id} x={x} voir={voir} />
              ))}
            </Rangee>
          ) : null}
          {vus.length ? (
            <Rangee titre="Tu viens de les voir">
              {vus.map((x) => (
                <Tuile key={x.id} x={x} voir={voir} />
              ))}
            </Rangee>
          ) : null}
        </>
      )}
    </div>
  );
}

// ─── le concours ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Les candidats et son vote, sans aucun score ; le résultat dès le lendemain, avec les trois premiers ; les gagnants d'avant. */
export function LeConcours({ jeton, tout, voir, creer }: { jeton: string; tout: CataloguePublic; /** `candidat` : la pile ne montre que le concours */ voir: (id: string, candidat: boolean) => void; creer: () => void }) {
  const [p, setP] = useState<PalmaresPublic | null>(null);
  const [erreur, setErreur] = useState("");
  useEffect(() => {
    void appelMini<{ palmares: PalmaresPublic }>({ jeton, action: "concours" }, "/api/mini/crees").then((r) => (r.erreur !== undefined ? setErreur(r.erreur) : r.palmares && setP(r.palmares)));
  }, [jeton]);
  const { concours } = tout;
  const enLice = tout.minis.filter((x) => x.concourt);
  const vote = enLice.some((x) => x.vote);
  const r = p?.resultat;
  const premier = r?.podium[0];
  const candidats = (
    <section key="candidats" data-candidats>
      <h1>Concours {concours.mois}</h1>
      {enLice.length ? (
        <>
          <p>
            {vote ? `Tu as voté. Tu peux changer jusqu’au ${concours.fin}.` : `Un vote par personne, jusqu’au ${concours.fin}.`} Le résultat arrive ici le lendemain.
          </p>
          <div className="grille">
            {enLice.map((x) => (
              <Tuile key={x.id} x={x} voir={(id) => voir(id, true)} mot={x.vote ? "Ton vote" : undefined} />
            ))}
          </div>
        </>
      ) : (
        <>
          <p>Personne encore. Le tien peut être le premier, jusqu’au {concours.fin}.</p>
          <button type="button" className="pm-btn" onClick={creer} data-creer-pour-le-concours>
            Créer le mien
          </button>
        </>
      )}
    </section>
  );
  const resultat =
    r && premier ? (
      <section key="resultat" data-resultat={premier.id}>
        <h1>{premier.nom} a gagné</h1>
        <p>
          Concours {r.mois}
          {r.votes ? `, ${r.votes} vote${r.votes > 1 ? "s" : ""}` : ""}.
        </p>
        <button type="button" className="gagnant" onClick={() => voir(premier.id, false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={premier.image} alt="" />
          <b>Créé par {premier.par}</b>
          <span>40 crédits gagnés</span>
        </button>
        {premier.votes ? (
          <div className="barres">
            {r.podium.map((x) => (
              <button key={x.id} type="button" onClick={() => voir(x.id, false)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.image} alt="" />
                <span>{x.nom}</span>
                <em>
                  {x.votes} vote{x.votes > 1 ? "s" : ""}
                </em>
                <i style={{ width: `${(x.votes / premier.votes) * 100}%` }} />
              </button>
            ))}
          </div>
        ) : null}
      </section>
    ) : null;
  return (
    <div className="pm-ch pm-co" data-ecran-concours>
      {r?.neuf ? [resultat, candidats] : [candidats, resultat]}
      {p?.anciens.length ? (
        <Rangee titre="Les gagnants d’avant">
          {p.anciens.map((x) => (
            <Tuile key={x.mois} x={x} voir={(id) => voir(id, false)} mot={x.mois.replace(/^d(?:e |’|')/, "")} />
          ))}
        </Rangee>
      ) : null}
      {p && !r && !p.anciens.length ? <p className="attend">Le gagnant s’affichera ici, avec les votes des trois premiers.</p> : null}
      {erreur ? (
        <p className="pm-erreur" role="alert">
          {erreur}
        </p>
      ) : null}
    </div>
  );
}

export const STYLES_PILE = `
.pm-pile{position:fixed;z-index:6;top:0;left:50%;width:min(430px,100%);height:100dvh;transform:translateX(-50%);overflow:hidden;background:#160d1f;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.pm-pile .cartes{position:absolute;inset:0;touch-action:none;cursor:grab}
.pm-pile article{position:absolute;inset:0;overflow:hidden;background:#160d1f;border-radius:24px;transform-origin:50% 100%;will-change:transform}
.pm-pile article.ici{z-index:2}.pm-pile article.avant{z-index:3;transform:translateX(-135%)}
.pm-pile .ciel{position:absolute;left:0;top:0;width:100%;object-fit:cover;object-position:50% 100%}
.pm-pile .mur{position:absolute;left:0;width:100%;object-fit:cover;object-position:50% 0}
.pm-pile .ombre{position:absolute;inset:0;background:linear-gradient(#160d1fa6,#160d1f00 110px,#160d1f00 calc(var(--ligne) + 16px),#160d1fd9 calc(var(--ligne) + 70px),#160d1f 100%)}
.pm-pile .lui{position:absolute;left:0;right:0;display:flex;justify-content:center;filter:drop-shadow(0 6px 6px #0008);pointer-events:none}
.pm-pile .mots{position:absolute;left:20px;right:20px;bottom:calc(152px + env(safe-area-inset-bottom));text-align:center}
.pm-pile .mots h1{overflow-wrap:anywhere;font-size:clamp(24px,7.4vw,30px)}
.pm-pile .mots p{margin:3px 0 0;font:800 17px/1.22 var(--pm-texte),sans-serif;text-wrap:balance;overflow-wrap:anywhere}
.pm-pile .mots button{min-height:36px;border:0;background:none;color:#e6d9ee;cursor:pointer;font:700 14px var(--pm-texte),sans-serif;display:inline-flex;align-items:center;gap:6px;padding:0 14px}
.pm-pile .special{background:#7a1740}
.pm-pile .dedans{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:70px 30px calc(160px + env(safe-area-inset-bottom))}
.pm-pile .dedans p{margin:8px 0 0;padding:0 34px;font:700 18px/1.35 var(--pm-texte),sans-serif;color:#ffe3ef;text-wrap:balance}
.pm-pile .trio{display:flex;align-items:flex-end;justify-content:center;gap:6px;width:100%;height:32dvh;margin-bottom:20px}
.pm-pile .trio:empty{display:none}
.pm-pile .trio img{height:72%;flex:0 1 33%;min-width:0;object-fit:contain;object-position:50% 100%}.pm-pile .trio img:nth-child(2){height:100%;order:0}
.pm-pile .haut{position:absolute;z-index:5;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));display:flex;justify-content:space-between;align-items:center;gap:6px;pointer-events:none}
.pm-pile .haut>*{pointer-events:auto}
.pm-pile .pil{min-height:44px;border-radius:999px;border:1px solid #ffffff38;padding:0 14px;display:flex;align-items:center;gap:7px;background:#1d1229d9;color:#fff;cursor:pointer;font:800 15px var(--pm-texte),sans-serif;white-space:nowrap}
.pm-pile .pil.jaune{background:#ffe27a;color:#1c1026;border-color:#111}
.pm-pile .encours{position:absolute;z-index:5;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top))}
.pm-pile .encours.dessous{top:calc(114px + env(safe-area-inset-top))}
.pm-pile .pil.or{color:#ffe27a;border-color:#ffe6a8a6}.pm-pile .pm-neuf{width:10px;height:10px;border-radius:50%;background:#ffd23f;flex:none}
@media (max-width:899px){.pm-pile .pil .large{display:none}}
.pm-pile .fleche{position:absolute;z-index:5;width:48px;height:48px;border-radius:50%;border:1.5px solid #ffffff80;background:#160d1fb3;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
.pm-pile .fleche.g{left:12px}.pm-pile .fleche.d{right:12px}.pm-pile .fleche.d svg{transform:scaleX(-1)}
.pm-pile .fleche:disabled{visibility:hidden}
.pm-pile .geste{position:absolute;z-index:5;left:50%;top:38%;transform:translateX(-50%);margin:0;padding:11px 20px;border-radius:999px;background:#160d1fe0;font:800 17px var(--pm-texte),sans-serif;white-space:nowrap;pointer-events:none}
.pm-pile .bas{position:absolute;z-index:5;left:16px;right:16px;bottom:calc(92px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:10px}
.pm-pile .bas .pm-btn{flex:1;width:auto;min-width:0}
.pm-pile .rond{flex:none;width:56px;height:56px;border-radius:50%;border:1px solid #6b4d83;background:#2c1b3a;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
.pm-pile .rond:disabled{opacity:.35;cursor:default}
.pm-pile .coeur[aria-pressed=true]{background:#e0187c;border-color:#e0187c}.pm-pile .coeur[aria-pressed=true] svg{fill:#fff}
.pm-pile .dit{position:absolute;z-index:6;left:22px;right:22px;top:calc(66px + env(safe-area-inset-top));margin:0;padding:12px 18px;border-radius:20px;background:#fff;color:#1c1026;text-align:center;font:800 16px/1.3 var(--pm-texte),sans-serif;pointer-events:none}
.pm-pile-voile{position:fixed;inset:0;z-index:20;background:#0b0610a6;display:flex;align-items:flex-end;justify-content:center}
.pm-pile-voile .feuille{width:min(430px,100%);max-height:100%;overflow:auto;display:grid;gap:11px;text-align:center;padding:18px 18px calc(18px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:#21132d;animation:pm-pile-monte .26s ease-out}
@keyframes pm-pile-monte{from{transform:translateY(100%)}}
.pm-pile-voile img{height:110px;max-width:100%;object-fit:contain;justify-self:center}
.pm-pile-voile h2{font-size:26px;overflow-wrap:anywhere}
.pm-pile-voile p{margin:-4px 0 2px;color:#e6d9ee;font-weight:700}
.pm-pile-voile .pm-lien{margin:0;font-size:16px}
.pm-pile-voile .choix{min-height:70px;border:2px solid #6b4d83;border-radius:22px;background:#2c1b3a;color:#fff;cursor:pointer;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left;font:600 14px/1.3 var(--pm-texte),sans-serif}
.pm-pile-voile .choix:disabled{opacity:.55;cursor:default}
.pm-pile-voile .choix b{display:block;font-size:18px;font-weight:800}.pm-pile-voile .choix small{font-size:14px;color:#e6d9ee}
.pm-pile-voile .choix i{font:800 16px var(--pm-texte),sans-serif;color:#ffe27a;white-space:nowrap}
.pm-ch h2{margin:20px 0 9px}
.pm-ch .pm-champ{border-radius:999px;margin:0;padding:0 18px}
.pm-ch .ligne{width:100%;min-height:72px;margin-top:16px;border:0;border-radius:20px;background:#7a1740;color:#fff;cursor:pointer;padding:0 16px;display:flex;align-items:center;gap:12px;text-align:left}
.pm-ch .ligne>svg:first-child{color:#ffe27a}.pm-ch .ligne span:not(.vers){flex:1}.pm-pile .vers,.pm-ch .vers{display:flex;transform:scaleX(-1)}
.pm-ch .ligne b{display:block;font:800 20px/1.1 var(--pm-titre),sans-serif}.pm-ch .ligne small{font:700 14px var(--pm-texte),sans-serif;color:#ffe3ef}
.pm-ch .familles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pm-ch .familles button{position:relative;height:92px;border:0;border-radius:20px;overflow:hidden;color:#fff;cursor:pointer;text-align:left;padding:0 0 0 14px;font:800 20px/1.05 var(--pm-titre),sans-serif}
.pm-ch .familles span{display:block;width:54%}
.pm-ch .familles img{position:absolute;right:4px;top:7px;height:128px;max-width:46%;object-fit:contain;object-position:100% 0}
.pm-ch .grille{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px}
.pm-ch .rangee{display:flex;gap:10px;overflow-x:auto;margin:0 -16px;padding:0 16px 4px;scrollbar-width:none}
.pm-ch .rangee .tuile{width:98px;flex:none}
.pm-ch .tuile{min-width:0;border:0;padding:0;background:none;color:#fff;cursor:pointer;text-align:left;font:800 14px/1.2 var(--pm-texte),sans-serif;overflow-wrap:anywhere;display:block}
.pm-ch .tuile span{position:relative;display:block;height:118px;margin-bottom:5px;border-radius:18px;overflow:hidden;background:#2c1b3a center/cover}
.pm-ch .tuile img{position:absolute;left:4%;top:8px;width:92%;height:106px;object-fit:contain;filter:drop-shadow(0 3px 3px #0008)}
.pm-ch .tuile i{position:absolute;left:5px;right:5px;bottom:6px;padding:3px 4px;border-radius:99px;background:#ffe27a;color:#1c1026;text-align:center;font:800 13px/1.3 var(--pm-texte),sans-serif}
.pm-co section{margin-bottom:26px}
.pm-co section>p{margin:6px 0 14px;text-align:center;font-weight:700;color:#f0e2f5;text-wrap:balance}
.pm-co .gagnant{width:100%;border:0;border-radius:26px;background:#7a1740;color:#fff;cursor:pointer;padding:16px;display:flex;flex-direction:column;align-items:center;gap:2px}
.pm-co .gagnant img{height:220px;max-width:100%;object-fit:contain;margin-bottom:8px;filter:drop-shadow(0 6px 6px #0006)}
.pm-co .gagnant b{font:800 26px/1.1 var(--pm-titre),sans-serif}.pm-co .gagnant span{font:700 16px var(--pm-texte),sans-serif;color:#ffe3ef}
.pm-co .barres{display:grid;gap:12px;margin-top:16px}
.pm-co .barres button{border:0;padding:0;background:none;color:#fff;cursor:pointer;display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:4px 12px;align-items:center;text-align:left;font:800 16px/1.2 var(--pm-texte),sans-serif}
.pm-co .barres img{width:44px;height:52px;object-fit:contain;grid-row:span 2}.pm-co .barres em{font-style:normal;color:#ffe27a}
.pm-co .barres i{grid-column:2/4;height:10px;border-radius:9px;background:#ffe27a}
.pm-co .attend{border:2px dashed #6b4d83;border-radius:20px;padding:16px;text-align:center;font-weight:700;color:#f0e2f5;text-wrap:balance}
@media (prefers-reduced-motion:reduce){.pm-pile-voile .feuille{animation:none}}
`;
