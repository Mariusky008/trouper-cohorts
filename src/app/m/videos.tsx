"use client";

/**
 * 📺 LES VIDÉOS DU JOUR DANS « MESSAGES » (`docs/univers/album.md` § 30, maquette https://claude.ai/artifact/QNs4Aw8yRjqncy4ZLMkpep) : ses trois
 * passions en touchant des bulles autour de son Mini-moi, trois vidéos par jour, « Là ! » à la seconde qui le fait réagir, et à qui il la
 * montre. L'ami la voit au même endroit, le Mini-moi réagit dessous.
 *
 * YouTube : rien ne passe devant le lecteur (ses boutons, sa marque et ses pubs restent à lui), jamais plus petit que 200 × 200, et
 * aucune vidéo n'est copiée. Tout ce qui est à nous est donc au-dessus ou en dessous.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import type { MesGestes } from "@/lib/direct/mini-gestes";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import {
  AVANT_LE_MOMENT,
  PASSIONS_A_CHOISIR,
  PASSIONS_MINI,
  REACTIONS_VIDEO,
  estRefusDeYouTube,
  imageVideo,
  lienVideo,
  minutesVideo,
  passionMini,
  reactionVideo,
  sansCelles,
  toursDuJour,
  troisDuJour,
  videoSuivante,
  type Moment,
  type MomentPublic,
  type MomentAEnvoyer,
  type PassionMini,
  type ReactionVideo,
  type VideoDeLui,
  type VideosPubliques,
} from "@/lib/direct/mini-videos";
import { SceneMoi, type GesteJoue, type Voisin } from "./[jeton]/moi-vivant";
import { carteDuMot } from "./carte-du-mot";
import { Trace, garderIci, lireIci } from "./ecrans";
import { Lecteur, type Telecommande } from "./lecteur";
import { Tete } from "./messagerie";
import { partagerSurMesReseaux } from "./partage";
import { LigneYoutubeurs, Youtubeurs, type DesYoutubeurs } from "./youtubeurs";

export type Lui = { role: RoleMini; image: string; vie?: ViePublique };
const VUES = "clikme-videos-vues";
const REFUSEES = "clikme-videos-refusees";
export const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Assez de passions ont une vidéo aujourd'hui : sinon, sa ligne n'est pas là. */
const assez = (v: VideosPubliques) => Object.keys(v.videos).length >= PASSIONS_A_CHOISIR;

// ─── le bouton, dans « Messages » ─────────────────────────────────────────────────────────────────────────────────────────

/** `duJour` : `undefined` tant qu'on ne sait pas. */
export function BoutonDesVideos({ duJour, ici, ouvrir }: { duJour: VideosPubliques | undefined; ici: boolean; ouvrir: () => void }) {
  if (duJour && !assez(duJour)) return null;
  const neuf = duJour && lireIci(VUES) !== duJour.jour;
  return (
    <button type="button" aria-label="Les vidéos du jour" aria-current={ici ? "true" : undefined} disabled={!duJour} onClick={ouvrir} data-videos-du-jour={duJour ? troisDuJour(duJour, 0).length : ""}>
      <Trace t="lire" taille={19} />
      Vidéos
      {neuf ? <i aria-label="Nouveau" role="img" /> : null}
    </button>
  );
}

// ─── ce que tous ces écrans partagent ────────────────────────────────────────────────────────────────────────────────────

/** Par-dessus tout, dans le ciel. */
export function CadreVideo({ nom, modal, soir, haut, retour, droite, children }: { nom: string; /** ouvert depuis une conversation : rien d’autre ne se touche */ modal?: boolean; soir?: boolean; haut?: ReactNode; retour?: () => void; droite?: ReactNode; children: ReactNode }) {
  const retourne = useRef(retour);
  useEffect(() => {
    retourne.current = retour;
  }, [retour]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && retourne.current?.();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);
  return (
    <div className={soir ? "pm-dessus pm-vj soir" : "pm-dessus pm-vj"} role="dialog" aria-modal={modal} aria-label={nom}>
      <StylesDesVideos />
      <div className="ecran">
        <div className="haut">
          {retour ? (
            <button type="button" className="rond" onClick={retour} aria-label="Retour" data-retour>
              <Trace t="retour" />
            </button>
          ) : null}
          <div className="titre">{haut}</div>
          {droite}
        </div>
        {children}
      </div>
    </div>
  );
}

/** `clip` : sa réaction filmée, s'il l'a (`dit` : ce qu'il dit pendant). */
type Coup = { n: number; reaction: ReactionVideo; clip?: string; dit?: string };
/** Son Mini-moi sous la vidéo, à la taille de la place qu'il reste. `coup` change : il réagit. */
export function SceneVideo({ lui, dit, voisin, coup }: { lui: Lui; dit: string; voisin?: Voisin; coup?: Coup }) {
  const boite = useRef<HTMLDivElement | null>(null);
  const [hauteur, setHauteur] = useState(0);
  useLayoutEffect(() => {
    const b = boite.current;
    if (!b) return;
    // (sa bulle au-dessus, son nuage dessous ; trop peu de place : il n'est pas là)
    const mesurer = () => setHauteur(b.clientHeight < 150 ? 0 : Math.round(Math.min(230, (b.clientHeight - 62) / 1.14, b.clientWidth * (voisin ? 0.5 : 0.62))));
    mesurer();
    const o = new ResizeObserver(mesurer);
    o.observe(b);
    return () => o.disconnect();
  }, [voisin]);
  const n = coup?.n ?? 0;
  const reaction = coup?.reaction;
  const clip = coup?.clip;
  const [fini, setFini] = useState(0);
  const joue: GesteJoue | undefined = clip && n && fini !== n && !calme() ? { id: `video-${n}`, clip, parleur: 0, image: lui.image, dit: coup?.dit, vers: false, fini: () => setFini(n) } : undefined;
  useEffect(() => {
    if (!n || !reaction || clip || calme()) return;
    boite.current?.querySelector(".pm-vivant")?.animate(REAGIR[reaction].map((x) => ({ ...x })), { duration: REACTION_MS, easing: "ease-in-out" });
  }, [n, reaction, clip]);
  return (
    <div className="scene" ref={boite} style={{ ["--h" as string]: `${hauteur}px` }}>
      {hauteur ? <SceneMoi {...lui} fond={<></>} monde={{ fond: "soleil" }} dit={dit} hauteur={hauteur} voisin={voisin} parleur={voisin ? 0 : undefined} geste={joue} /> : null}
      {/* (prête d'avance : à la seconde, elle part tout de suite) */}
      {clip ? <video src={clip} preload="auto" muted playsInline crossOrigin="anonymous" aria-hidden="true" hidden /> : null}
    </div>
  );
}
const REACTION_MS = 1500;
/** En secours, sans geste filmé : ce que fait son image, le temps d'une réaction (0 $). */
const REAGIR: Record<ReactionVideo, Keyframe[]> = {
  rire: Array.from({ length: 13 }, (_, k) => ({ transform: k % 12 ? `translateY(${k % 2 ? -9 : 2}px) rotate(${[-5, 4, 5, -4][k % 4]}deg) scale(1.03,${k % 2 ? 1.05 : 0.97})` : "none", transformOrigin: "50% 80%" })),
  quoi: [{ transform: "none" }, { transform: "scale(1.08,.88)", offset: 0.1 }, { transform: "translateY(-34px) scale(.94,1.12)", offset: 0.28 }, { transform: "translateY(0) scale(1.1,.92)", offset: 0.45 }, { transform: "translateY(-6px) scale(1.12)", offset: 0.6 }, { transform: "scale(1.12)", offset: 0.85 }, { transform: "none" }].map((x) => ({ ...x, transformOrigin: "50% 80%" })),
  honte: [{ transform: "none" }, { transform: "translateY(16px) rotate(-9deg) scale(.86)", offset: 0.25 }, { transform: "translateY(18px) rotate(-6deg) scale(.84)", offset: 0.5 }, { transform: "translateY(18px) rotate(-10deg) scale(.84)", offset: 0.8 }, { transform: "none" }].map((x) => ({ ...x, transformOrigin: "50% 80%" })),
  adore: [{ transform: "none" }, { transform: "rotate(-9deg) scale(1.08)" }, { transform: "rotate(9deg) scale(1.1)" }, { transform: "rotate(-9deg) scale(1.1)" }, { transform: "rotate(9deg) scale(1.08)" }, { transform: "none" }].map((x) => ({ ...x, transformOrigin: "50% 80%" })),
};

const SousLaVideo = ({ titre, chaine }: { titre: string; chaine: string }) => (
  <p className="sous">
    <b>{titre}</b>
    <small>{chaine}</small>
  </p>
);

// ─── chez celui qui la reçoit ────────────────────────────────────────────────────────────────────────────────────────────

/** La vidéo repart trois secondes avant ; à la seconde, le Mini-moi réagit dessous. */
export function LeMoment({ m, lui, mot, voisin }: { m: MomentPublic; lui: Lui; mot: string; voisin?: Voisin }) {
  const [coup, setCoup] = useState(0);
  const [passe, setPasse] = useState(false);
  const pres = useRef(false);
  const temps = useCallback(
    (t: number) => {
      const la = t >= m.la + (m.la ? 0 : 0.1) && t < m.la + 2.5;
      if (la && !pres.current) {
        setCoup((n) => n + 1);
        setPasse(false);
      }
      pres.current = la;
    },
    [m.la],
  );
  useEffect(() => {
    if (!coup) return;
    const t = window.setTimeout(() => setPasse(true), 2600);
    return () => window.clearTimeout(t);
  }, [coup]);
  const r = reactionVideo(m.reaction);
  return (
    <>
      <Lecteur id={m.video} debut={Math.max(0, m.la - AVANT_LE_MOMENT)} temps={temps} />
      <SousLaVideo titre={m.titre} chaine={m.chaine} />
      <div className="tient" data-reagi={coup}>
        <SceneVideo lui={lui} dit={coup && !passe ? r.dit : mot || (coup ? r.dit : "Regarde ça !")} voisin={voisin} coup={{ n: coup, reaction: m.reaction, clip: m.clip, dit: r.dit }} />
      </div>
    </>
  );
}
/** 💬 Dans une conversation : sa vignette, son mot, et dès quand. */
export function CarteMoment({ m, mot, moi, voir }: { m: Moment; mot?: string; moi: boolean; voir: () => void }) {
  return (
    <button type="button" className={moi ? "pm-mot pm-vj-carte moi" : "pm-mot pm-vj-carte"} onClick={voir} aria-label={`Voir la vidéo : ${m.titre}`} data-piece="moment">
      <StylesDesVideos />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageVideo(m.video)} alt="" />
      {mot ? <span>{mot}</span> : null}
      <b>
        <Trace t="lire" taille={18} />
        Dès {minutesVideo(m.la)}
      </b>
    </button>
  );
}
/** 📎 Au-dessus du champ : la vidéo qui va partir. */
export function MomentJoint({ m, oter }: { m: Moment; oter?: () => void }) {
  return (
    <div className="pm-vj-joint pm-verre" data-joint={m.video}>
      <StylesDesVideos />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageVideo(m.video)} alt="" />
      <span>
        <b>Dès {minutesVideo(m.la)}</b>
        {m.titre}
      </span>
      {oter ? (
        <button type="button" onClick={oter} aria-label="Enlever la vidéo" data-oter-joint>
          <Trace t="croix" />
        </button>
      ) : null}
    </div>
  );
}

// ─── chez lui ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Où en est cette réaction (la première fois, elle se commande). */
type Filmer = (role: RoleMini, reaction: ReactionVideo) => Promise<{ clip: string; attend: boolean } | null>;
/** À qui la montrer. */
type AQui = { id: string; prenom: string; image?: string };
export function VideosDuJour<A extends AQui>({ duJour, moi, demon, gestes, filmer, amis, gardien, choisir, garder, montrer, nouvelAmi, refusee, youtubeurs, retour }: { duJour: VideosPubliques; moi: Lui; /** son Démon, s'il l'a : c'est lui qui adore */ demon?: Lui; /** ses gestes déjà filmés */ gestes?: MesGestes; /** ses réactions se filment quand il les choisit */ filmer?: Filmer; amis: A[]; /** la tête de celui qui garde */ gardien: string; choisir: (p: PassionMini[]) => Promise<boolean>; garder: (texte: string) => Promise<boolean>; montrer: (a: A, m: MomentAEnvoyer) => void; /** (avant 15 ans, son ami ne peut pas répondre ici) */ nouvelAmi?: (m: MomentAEnvoyer) => void; /** YouTube refuse de lire celle-ci ici */ refusee: (id: string) => void; youtubeurs: DesYoutubeurs; retour: () => void }) {
  const [vue, setVue] = useState<"passions" | "jour" | "youtubeurs">(duJour.passions.length ? "jour" : "passions");
  const [tour, setTour] = useState(0);
  const [v, setV] = useState<VideoDeLui | null>(null);
  /** 🚫 celles qui ne se lisent pas : `refusees` par YouTube, plus jamais proposées ici ; `ratees`, seulement passées, le temps de cet écran */
  const [refusees, setRefusees] = useState<string[]>(() => lireIci(REFUSEES).split(" ").filter(Boolean));
  const [ratees, setRatees] = useState<string[]>([]);
  const [neuves, setNeuves] = useState(false);
  useEffect(() => garderIci(VUES, duJour.jour), [duJour.jour]);
  const lisibles = useMemo(() => sansCelles(duJour, refusees), [duJour, refusees]);
  const trois = troisDuJour(lisibles, tour);
  const rate = (id: string, code: number) => {
    setRatees((l) => [...l, id]);
    if (!estRefusDeYouTube(code) || refusees.includes(id)) return;
    const l = [...refusees, id].slice(-100);
    setRefusees(l);
    garderIci(REFUSEES, l.join(" "));
    refusee(id);
  };
  if (vue === "passions")
    return (
      <Passions
        duJour={duJour}
        moi={moi}
        choisir={choisir}
        fini={() => {
          setNeuves(true);
          setTour(0);
          setVue("jour");
        }}
        retour={() => (duJour.passions.length ? setVue("jour") : retour())}
      />
    );
  if (vue === "youtubeurs")
    return (
      <Youtubeurs
        {...youtubeurs}
        siens={duJour.youtubeurs}
        moi={moi}
        fini={() => {
          setNeuves(true);
          setTour(0);
          setVue("jour");
        }}
        retour={() => setVue("jour")}
      />
    );
  if (v) return <Regarder key={v.id} v={v} {...{ moi, demon, gestes, filmer, amis, gardien, garder, montrer, nouvelAmi, rate }} suivante={videoSuivante(lisibles, v, ratees)} passer={setV} retour={() => setV(null)} />;
  const tours = toursDuJour(lisibles);
  return (
    <CadreVideo
      nom="Les vidéos du jour"
      haut={<b>Les vidéos du jour</b>}
      retour={retour}
      droite={
        <button type="button" className="rond" onClick={() => setVue("passions")} aria-label="Changer mes passions" data-changer-passions>
          <Trace t="regle" />
        </button>
      }
    >
      <div className={neuves ? "trois neuves" : "trois"} key={tour} data-trois={tour}>
        {trois.map((x) => (
          <button key={x.id} type="button" onClick={() => setV(x)} data-video={x.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageVideo(x.id)} alt="" />
            <b>{x.titre}</b>
            <small>{x.chaine}</small>
          </button>
        ))}
        {trois.length ? null : <p className="pm-sous">Rien de neuf aujourd’hui sur tes passions.</p>}
      </div>
      {tours > 1 ? (
        <button
          type="button"
          className="pm-lien"
          onClick={() => {
            setNeuves(false);
            setTour((tour + 1) % tours);
          }}
          data-en-voir-d-autres
        >
          {tour + 1 === tours ? "Revoir les trois premières" : "En voir d’autres"}
        </button>
      ) : null}
      <LigneYoutubeurs siens={duJour.youtubeurs} neuf={duJour.nouvelles.length > 0} ouvrir={() => setVue("youtubeurs")} />
      <SceneVideo lui={moi} dit="On regarde laquelle ?" />
    </CadreVideo>
  );
}

/** Ce que dit son Mini-moi tant qu'il n'a rien touché : à quoi sert le bouton (le propriétaire, 27 décembre 2026). */
const INVITE = "Un moment à montrer\u00a0? Touche\u00a0«\u00a0Là\u00a0!\u00a0»";
/** ▶️ Il la regarde ; « Là ! », il règle la seconde, choisit comment il réagit, et à qui il la montre. */
function Regarder<A extends AQui>({ v, moi, demon, gestes, filmer, amis, gardien, garder, montrer, nouvelAmi, rate, suivante, passer, retour }: { v: VideoDeLui; moi: Lui; demon?: Lui; gestes?: MesGestes; filmer?: Filmer; amis: A[]; gardien: string; garder: (texte: string) => Promise<boolean>; montrer: (a: A, m: MomentAEnvoyer) => void; nouvelAmi?: (m: MomentAEnvoyer) => void; rate: (id: string, code: number) => void; /** si celle-ci ne se lit pas */ suivante?: VideoDeLui; passer: (v: VideoDeLui) => void; retour: () => void }) {
  const main = useRef<Telecommande | null>(null);
  const [la, setLa] = useState<number | null>(null);
  /** elle se charge, elle est là, ou elle ne se lit pas : « Là ! » n'existe que s'il y a quelque chose à montrer */
  const [etat, setEtat] = useState<"charge" | "prete" | "ratee">("charge");
  const [reaction, setReaction] = useState<ReactionVideo>("rire");
  const [coup, setCoup] = useState(0);
  const [dit, setDit] = useState(INVITE);
  const [neufs, setNeufs] = useState<Record<string, string>>({});
  const lui = la !== null && reaction === "adore" && demon ? demon : moi;
  const cle = `${lui.role}-${reaction}`;
  const clip = neufs[cle] ?? gestes?.find((g) => g.role === lui.role && g.geste === reaction)?.clip;
  /** 🎬 cette réaction n'est pas encore filmée : elle se commande, et se joue dès qu'elle arrive, s'il est encore dessus */
  const aFilmer = filmer && la !== null && reaction !== "rire" && !clip ? cle : "";
  const demander = useRef(filmer);
  useEffect(() => {
    demander.current = filmer;
  }, [filmer]);
  useEffect(() => {
    if (!aFilmer) return;
    const [role, r] = aFilmer.split("-") as [RoleMini, ReactionVideo];
    let parti = false;
    let t = 0;
    const voir = async (reste: number) => {
      const x = await demander.current?.(role, r);
      if (parti) return;
      if (x?.clip) {
        setNeufs((l) => ({ ...l, [aFilmer]: x.clip }));
        setCoup((n) => n + 1);
      } else if (x?.attend && reste) t = window.setTimeout(() => void voir(reste - 1), 6_000);
    };
    // (il hésite entre deux réactions : on ne filme que celle où il s'arrête)
    t = window.setTimeout(() => void voir(25), 1_200);
    return () => {
      parti = true;
      window.clearTimeout(t);
    };
  }, [aFilmer]);
  const aller = (t: number) => {
    const s = Math.max(0, Math.min(Math.max(0, v.duree - 1), t));
    setLa(s);
    main.current?.arreter(s);
  };
  const reagir = (r: ReactionVideo, mot: string) => {
    setReaction(r);
    setDit(mot);
    setCoup((n) => n + 1);
  };
  const moment = (): MomentAEnvoyer => ({ video: v.id, titre: v.titre, chaine: v.chaine, la: la ?? 0, role: lui.role, reaction, passion: v.passion });
  /** 🌍 son image pour ses réseaux, dessinée d'avance : la feuille de partage doit s'ouvrir dans la foulée du toucher */
  const [carte, setCarte] = useState<{ de: string; fichier: File } | null>(null);
  const deLaCarte = la === null ? "" : `${lui.role} ${lui.image} ${reaction} ${la}`;
  useEffect(() => {
    if (la === null) return;
    let parti = false;
    const t = window.setTimeout(
      () =>
        void carteDuMot(lui.role, lui.image, reactionVideo(reaction).dit, undefined, { quand: minutesVideo(la), titre: v.titre })
          .then((fichier) => parti || setCarte({ de: deLaCarte, fichier }))
          .catch(() => undefined),
      300,
    );
    return () => {
      parti = true;
      window.clearTimeout(t);
    };
  }, [deLaCarte, la, lui.role, lui.image, reaction, v.titre]);
  const prete = carte && carte.de === deLaCarte ? carte.fichier : null;
  return (
    <CadreVideo
      nom={v.titre}
      haut={
        la === null ? null : (
          <div className="regle">
            <button type="button" className="pm-verre" onClick={() => aller(la - 1)} aria-label="Une seconde avant" data-seconde="-1">
              − 1 s
            </button>
            <output data-la={la}>{minutesVideo(la)}</output>
            <button type="button" className="pm-verre" onClick={() => aller(la + 1)} aria-label="Une seconde après" data-seconde="1">
              + 1 s
            </button>
          </div>
        )
      }
      retour={() => {
        if (la === null) return retour();
        setLa(null);
        setDit(INVITE);
        main.current?.repartir();
      }}
      droite={la === null ? null : <span style={{ width: 44 }} />}
    >
      <Lecteur
        id={v.id}
        auto
        mainRef={main}
        pret={() => setEtat("prete")}
        rate={(code) => {
          setEtat("ratee");
          setLa(null);
          setDit(suivante ? "Oh non… Une autre ?" : "Oh non…");
          rate(v.id, code);
        }}
        autre={suivante ? () => passer(suivante) : undefined}
      />
      {la === null ? <SousLaVideo titre={v.titre} chaine={v.chaine} /> : null}
      <SceneVideo lui={lui} dit={dit} coup={{ n: coup, reaction, dit, clip }} />
      {la === null ? null : (
        <div className="reactions" role="group" aria-label="Ta réaction">
          {REACTIONS_VIDEO.map((r) => (
            <button key={r.cle} type="button" className="pm-verre" aria-pressed={reaction === r.cle} onClick={() => reagir(r.cle, r.dit)} data-reaction={r.cle}>
              {r.dit}
            </button>
          ))}
        </div>
      )}
      {etat === "ratee" ? null : la === null ? (
        <>
          <button
            type="button"
            className="la"
            disabled={etat === "charge"}
            onClick={() => {
              // (le temps de toucher : c'était juste avant)
              aller(Math.floor(Math.max(0, (main.current?.ou() ?? 0) - 0.4)));
              reagir("rire", "Là !!");
            }}
            data-la-toucher
          >
            Là !
          </button>
          <p className="pourquoi">
            <b>Partage ce moment précis</b>
            <small>Messages, WhatsApp, réseaux</small>
          </p>
        </>
      ) : (
        <div className="aqui pm-verre">
          <h2>Tu partages ce moment avec qui ?</h2>
          <div>
            <div className="gens">
              <button type="button" onClick={() => void garder(`${lienVideo(v.id, la)} ${v.titre}`).then((ok) => setDit(ok ? "C’est gardé !" : "Ça n’a pas marché."))} data-pour-moi>
                <Tete image={gardien} taille={56} />
                Pour moi
              </button>
              {amis.map((a) => (
                <button key={a.id} type="button" onClick={() => montrer(a, moment())} data-montrer-a={a.id}>
                  <Tete image={a.image} taille={56} />
                  <span>{a.prenom}</span>
                </button>
              ))}
            </div>
            <div className="ailleurs">
              {nouvelAmi ? (
                <button type="button" onClick={() => nouvelAmi(moment())} data-montrer-a="nouveau">
                  <span className="pm-rond dehors" style={{ width: 56, height: 56 }}>
                    <Trace t="whatsapp" />
                  </span>
                  WhatsApp
                </button>
              ) : null}
              <button type="button" disabled={!prete} onClick={() => prete && void partagerSurMesReseaux(prete, `Regarde à ${minutesVideo(la)} :`, lienVideo(v.id, la))} data-mes-reseaux>
                <span className="pm-rond dehors" style={{ width: 56, height: 56 }}>
                  <Trace t="partager" />
                </span>
                Réseaux
              </button>
            </div>
          </div>
        </div>
      )}
    </CadreVideo>
  );
}

/** Où flottent les neuf bulles, en % ; la place de son Mini-moi reste libre. */
export const OU = [
  [17, 17],
  [50, 15],
  [83, 17],
  [33, 31.5],
  [67, 31.5],
  [13.5, 52],
  [86.5, 52],
  [13.5, 68.5],
  [86.5, 68.5],
] as const;
/** 🫧 « Touche ce qui te fait réagir » : chaque bulle montre une vraie vidéo du jour ; touchée, elle le remplit de son décor. */
function Passions({ duJour, moi, choisir, fini, retour }: { duJour: VideosPubliques; moi: Lui; choisir: (p: PassionMini[]) => Promise<boolean>; fini: () => void; retour: () => void }) {
  const [pris, setPris] = useState<(PassionMini | null)[]>(() => Array.from({ length: PASSIONS_A_CHOISIR }, (_, k) => duJour.passions[k] ?? null));
  /** celles qui volent encore vers leur place */
  const [vole, setVole] = useState<PassionMini[]>([]);
  const [dit, setDit] = useState(duJour.passions.length ? "On change lequel ?" : "Choisis-en trois !");
  const [coup, setCoup] = useState<{ n: number; reaction: ReactionVideo }>({ n: 0, reaction: "rire" });
  const [fond, setFond] = useState("");
  const [fete, setFete] = useState<"" | "part" | "monte">("");
  const zone = useRef<HTMLDivElement | null>(null);
  const la = useRef(true);
  useEffect(() => {
    la.current = true;
    return () => {
      la.current = false;
    };
  }, []);
  const reagir = (reaction: ReactionVideo, mot: string) => {
    setDit(mot);
    setCoup((x) => ({ n: x.n + 1, reaction }));
  };
  const image = (p: PassionMini) => duJour.videos[p]?.[0]?.id ?? "";
  const toucher = (p: (typeof PASSIONS_MINI)[number], bulle: HTMLElement, k: number) => {
    if (fete || pris.includes(p.cle)) return;
    const libre = pris.indexOf(null);
    if (libre < 0) return reagir("quoi", "On change lequel ?");
    const suite = pris.map((x, i) => (i === libre ? p.cle : x));
    setPris(suite);
    setFond(image(p.cle));
    reagir((["quoi", "rire", "adore"] as const)[k % 3], p.dit);
    const place = zone.current?.querySelector<HTMLElement>(`[data-place="${libre}"]`);
    if (place && !calme()) {
      const [a, z] = [bulle.getBoundingClientRect(), place.getBoundingClientRect()];
      const [x, y] = [z.left + z.width / 2 - a.left - a.width / 2, z.top + z.height / 2 - a.top - a.height / 2];
      setVole((l) => [...l, p.cle]);
      bulle.animate([{ transform: "none" }, { transform: `translate(${x * 0.12}px,-22px) scale(1.22)`, offset: 0.28 }, { transform: `translate(${x}px,${y}px) scale(${z.width / a.width})` }], { duration: 620, easing: "cubic-bezier(.45,0,.3,1)" }).onfinish = () => setVole((l) => l.filter((y) => y !== p.cle));
    }
    if (suite.includes(null)) return;
    setFete("part");
    const attendre = (ms: number) => new Promise((ok) => window.setTimeout(ok, calme() ? 250 : ms));
    void Promise.all([
      choisir(suite as PassionMini[]),
      attendre(1250)
        .then(() => {
          if (!la.current) return;
          setFete("monte");
          reagir("rire", "Parfait ! On regarde ?");
        })
        .then(() => attendre(1700)),
    ]).then(([ok]) => {
      if (!la.current) return;
      if (ok) return fini();
      setFete("");
      setDit("Ça n’a pas marché. Réessaie.");
      setPris((l) => l.map((x) => (x === p.cle ? null : x)));
    });
  };
  const oter = (k: number) => {
    const p = passionMini(pris[k]);
    if (fete || !p) return;
    setPris(pris.map((x, i) => (i === k ? null : x)));
    reagir("honte", `OK, on oublie : ${p.nom.toLowerCase()}`);
  };
  return (
    <CadreVideo nom="Tes passions" soir haut={<h1>Touche ce qui te fait réagir</h1>} retour={retour}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {fond ? <img key={fond} className="plonge" src={imageVideo(fond)} alt="" /> : null}
      <div className="passions" ref={zone} data-passions={pris.filter(Boolean).length}>
        <div className="milieu">
          <SceneVideo lui={moi} dit={dit} coup={coup} />
        </div>
        {PASSIONS_MINI.map((p, k) => {
          const id = image(p.cle);
          if (!id) return null;
          const parti = pris.includes(p.cle) && !vole.includes(p.cle);
          return (
            <button key={p.cle} type="button" className={parti ? "orbe part" : "orbe"} style={{ left: `${OU[k][0]}%`, top: `${OU[k][1]}%` }} disabled={parti} onClick={(e) => toucher(p, e.currentTarget, k)} data-passion={p.cle}>
              <span style={{ animationDelay: `${k * 80}ms, ${k * 80 + 600}ms`, animationDuration: `.6s, ${3 + (k % 4) * 0.55}s` }}>
                <Images id={id} retard={k} />
                <b>{p.nom}</b>
              </span>
            </button>
          );
        })}
        <div className={fete === "monte" ? "places monte" : "places"}>
          {pris.map((x, k) => {
            const p = passionMini(x);
            const plein = p && !vole.includes(p.cle);
            return (
              <button key={k} type="button" className={plein ? "plein" : ""} disabled={!plein} onClick={() => oter(k)} aria-label={p ? `Enlever ${p.nom}` : "Place libre"} data-place={k}>
                {plein && image(p.cle) ? <Images id={image(p.cle)} retard={k} /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </CadreVideo>
  );
}
/** Trois images de la même vidéo, l'une après l'autre : la bulle bouge. */
const Images = ({ id, retard }: { id: string; retard: number }) => (
  <>
    {([1, 2, 3] as const).map((n) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img key={n} src={imageVideo(id, n)} alt="" style={{ animationDelay: `${(n - 1) * 1.6 - retard * 0.45 - 4.8}s` }} />
    ))}
  </>
);

const STYLES = `
.pm-dessus.pm-vj{background:#1d1130 url(/mini/decors/ange.jpg) 50% 100%/cover;font:700 16px/1.3 var(--pm-texte),sans-serif}
.pm-vj:before{content:"";position:absolute;inset:0;background:linear-gradient(#160d1ff2,#1d1130e0 58%,#1d113080)}
.pm-vj.soir:before{background:linear-gradient(#2b1250cc,#7a2a6e80 45%,#ff7a5c4d 75%,#2b125099)}
.pm-vj .ecran{position:relative;flex:1;min-height:0;width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.pm-vj .ecran>*{flex:none}
.pm-vj .haut{position:relative;z-index:3;min-height:56px;display:flex;align-items:center;gap:10px;padding:0 12px}
.pm-vj .titre{flex:1;min-width:0;display:flex;align-items:center;gap:10px}.pm-vj .titre>b{font-size:19px}.pm-vj .titre>span:last-child{min-width:0}.pm-vj .titre span b,.pm-vj .titre small{display:block;line-height:1.2}.pm-vj .titre span b{font-weight:800;font-size:18px}.pm-vj .titre small{font-size:14px}.pm-vj .titre h1{font-size:clamp(18px,5.6vw,22px);line-height:1.1;text-align:left;text-wrap:balance}
.pm-vj .rond{width:44px;height:44px;border:0;border-radius:50%;background:#ffffff2e;box-shadow:inset 0 0 0 1px #ffffff66;color:#fff;cursor:pointer;display:grid;place-items:center;flex:none;padding:0}
.pm-vj .lecteur{position:relative;width:100%;aspect-ratio:16/9;min-height:200px;max-height:46dvh;background:#000}
.pm-vj .lecteur>div,.pm-vj .lecteur iframe{width:100%;height:100%;border:0;display:block}.pm-vj .lecteur>[hidden]{display:none}
.pm-vj .lecteur .rate{position:absolute;inset:0;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;text-align:center}.pm-vj .lecteur .rate small{opacity:.6}
.pm-vj .sous{margin:0;padding:9px 14px 0;text-shadow:0 1px 6px #1d1229}.pm-vj .sous b,.pm-vj .sous small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pm-vj .sous b{font-weight:800}.pm-vj .sous small{font-size:14px;color:#ffffffd9}
.pm-vj .ecran>.scene,.pm-vj .ecran>.tient,.pm-vj .tient>.scene,.pm-vj .milieu>.scene{position:relative;flex:1 1 0;min-height:0;display:flex;flex-direction:column}
.pm-vj .tient,.pm-vj .milieu{display:flex;flex-direction:column}
.pm-dessus.pm-vj .pm-pose{zoom:1}
.pm-vj .scene .pm-bord{flex:1;min-height:0;margin:0;padding:0 0 calc(var(--h)*.42);overflow:visible}
.pm-vj .pm-pose .pm-bulle{margin:8px 0 14px;max-width:min(270px,70vw);width:max-content}
.pm-vj button.la:disabled{opacity:.45;cursor:default}.pm-vj button.la{position:relative;z-index:6;align-self:center;width:210px;height:clamp(64px,10dvh,84px);margin:4px 0 17px;border:0;border-radius:99px;cursor:pointer;color:#fff;background:linear-gradient(180deg,#ff4a9f,#c41468);font:400 44px/1 var(--pm-bd),sans-serif;letter-spacing:1.5px;box-shadow:0 7px 0 #7f0b45,0 14px 26px #0005;transition:transform .08s,box-shadow .08s}
.pm-vj .pourquoi{margin:0;padding:0 14px 12px;text-align:center;text-shadow:0 1px 6px #1d1229}.pm-vj .pourquoi b,.pm-vj .pourquoi small{display:block;line-height:1.25}.pm-vj .pourquoi b{font-weight:800}.pm-vj .pourquoi small{font-size:14px;color:#ffffffd9}
.pm-vj button.la:active{transform:translateY(6px);box-shadow:0 1px 0 #7f0b45}
.pm-vj .regle{flex:1;display:flex;align-items:center;justify-content:center;gap:8px}.pm-vj .regle button{min-width:60px;height:44px;border-radius:99px;color:#fff;cursor:pointer;font:800 15px var(--pm-texte),sans-serif}.pm-vj .regle output{min-width:76px;text-align:center;font:400 32px/1 var(--pm-bd),sans-serif;letter-spacing:1px;color:#ffe27a}
.pm-vj .reactions{position:relative;z-index:5;flex:none;display:flex;justify-content:center;gap:6px;padding:0 8px 10px}
.pm-vj .reactions button{min-height:46px;border-radius:99px;padding:0 12px;color:#fff;cursor:pointer;font:400 18px/1 var(--pm-bd),sans-serif;letter-spacing:.4px;white-space:nowrap}.pm-vj .reactions [aria-pressed=true]{background:#ffe27a;color:#1c1026}
.pm-vj .aqui{padding:12px 0 14px;border-radius:26px 26px 0 0;border-width:1px 0 0}.pm-vj .aqui h2{font:800 18px/1.1 var(--pm-texte),sans-serif;text-align:center;margin-bottom:9px}
.pm-vj .aqui>div{display:flex;justify-content:center;padding:0 6px}.pm-vj .aqui .gens{display:flex;min-width:0;overflow-x:auto;scrollbar-width:none}.pm-vj .aqui .ailleurs{display:flex;flex:none;margin-left:5px;padding-left:5px;border-left:1px solid #ffffff40}
.pm-vj .aqui button{flex:none;width:80px;border:0;background:none;color:#fff;cursor:pointer;padding:2px;display:flex;flex-direction:column;align-items:center;gap:5px;font:800 14px/1.15 var(--pm-texte),sans-serif}.pm-vj .aqui button>span:last-child:not(.pm-rond){max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-vj .aqui .pm-rond{border:2px solid #ffe6a8}.pm-vj .aqui .pm-rond.dehors{border-color:#ffffff59;background:#ffffff24;color:#fff}.pm-vj .aqui button:disabled{opacity:.5}
.pm-vj .pm-bas{padding-left:12px;padding-right:12px}
.pm-vj .trois{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 11px;padding:6px 14px 12px;flex:0 1 auto!important;min-height:0;overflow-y:auto;scrollbar-width:none}
.pm-vj .trois button{border:0;background:none;color:#fff;cursor:pointer;padding:0;text-align:left;font:inherit;display:flex;flex-direction:column;align-items:stretch;animation:pm-vj-monte .3s both}.pm-vj .trois button:first-child,.pm-vj .trois p{grid-column:1/3}
.pm-vj .trois img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:18px;background:#2c1b3a;box-shadow:0 8px 24px #160d1f66}
.pm-vj .trois b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:800;line-height:1.22;margin-top:7px;overflow-wrap:anywhere}.pm-vj .trois button:first-child b{font-size:19px}.pm-vj .trois small{display:block;font-size:14px;color:#ffffffd9}
.pm-vj .eux{margin:2px 14px 0;min-height:64px;border-radius:22px;display:flex;align-items:center;gap:13px;padding:8px 14px 8px 11px;text-align:left;color:#fff;cursor:pointer;font:inherit}.pm-vj .eux b{display:block;font-weight:800;font-size:17px;line-height:1.2}.pm-vj .eux small{display:block;font-size:14px;color:#ffffffde;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pm-vj .eux .mots{flex:1;min-width:0}
.pm-vj .eux .ronds{display:flex;flex:none}.pm-vj .eux .ronds span{position:relative;width:44px;height:44px;margin-left:-12px;border-radius:50%;border:2px dashed #ffffffb3;background:#3b2249;display:grid;place-items:center;font-size:19px;overflow:hidden}.pm-vj .eux .ronds span:first-child{margin-left:0}.pm-vj .eux .ronds .la1{border:2px solid #ffe27a}.pm-vj .eux img{width:100%;height:100%;object-fit:cover;display:block}
.pm-vj .trois.neuves button{animation:pm-vj-arrive .7s cubic-bezier(.3,1.4,.5,1) both}.pm-vj .trois.neuves button:nth-child(2){animation-delay:.14s}.pm-vj .trois.neuves button:nth-child(3){animation-delay:.28s}
@keyframes pm-vj-monte{from{transform:translateY(12px);opacity:0}}@keyframes pm-vj-arrive{from{opacity:0;transform:translateY(-70px) scale(.35)}}
.pm-vj .plonge{position:fixed;inset:-30px;width:calc(100% + 60px);height:calc(100% + 60px);object-fit:cover;filter:blur(14px) saturate(1.2);opacity:.62;animation:pm-vj-plonge .55s both;pointer-events:none}@keyframes pm-vj-plonge{from{opacity:0}}
.pm-vj .passions{position:absolute;inset:0;container-type:size;--o:min(24.5cqw,14.8cqh)}
.pm-vj .milieu{position:absolute;left:0;right:0;top:39%;bottom:15%;z-index:1;pointer-events:none}
.pm-vj .orbe{position:absolute;z-index:2;width:var(--o);height:var(--o);margin:calc(var(--o)/-2);border:0;padding:0;border-radius:50%;background:none;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .3s cubic-bezier(.3,1.6,.5,1)}
.pm-vj .orbe span{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:#4a1740;animation:pm-vj-nait .6s cubic-bezier(.3,1.5,.5,1) both,pm-vj-flotte 3s ease-in-out infinite;box-shadow:0 10px 26px #160d1f80,0 0 0 2px #ffffffa8,0 0 22px #ffb6e680}
.pm-vj .orbe span:after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 30% 20%,#ffffffd0 0 5%,#fff0 17%),linear-gradient(#0000 48%,#160d1fd9 88%);box-shadow:inset 0 0 14px #ffffff8c,inset -5px -7px 16px #ff8fd06b,inset 6px 4px 14px #8fe0ff80}
.pm-vj .orbe img,.pm-vj .places img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;animation:pm-vj-image 4.8s linear infinite}.pm-vj .orbe img:first-child,.pm-vj .places img:first-child{animation:none}
.pm-vj .orbe b{position:absolute;z-index:1;left:0;right:0;bottom:12%;font-weight:800;font-size:clamp(12px,calc(var(--o)*.16),19px);line-height:1;text-align:center;text-shadow:0 1px 5px #000}
@media(hover:hover){.pm-vj .orbe:hover{scale:1.06}}.pm-vj .orbe:active{scale:.94}.pm-vj .orbe.part{visibility:hidden}
@keyframes pm-vj-nait{from{opacity:0;transform:translateY(60px) scale(.2)}}@keyframes pm-vj-flotte{50%{translate:0 -8px;rotate:2.5deg}}
@keyframes pm-vj-image{0%{opacity:0;transform:scale(1)}6%,33%{opacity:1}40%,100%{opacity:0;transform:scale(1.2)}}
.pm-vj .places{position:absolute;z-index:3;left:0;right:0;bottom:2.5%;display:flex;justify-content:center;gap:18px}
.pm-vj .places button{position:relative;width:calc(var(--o)*.8);height:calc(var(--o)*.8);border-radius:50%;border:2.5px dashed #ffffffb3;background:#ffffff1f;padding:0;overflow:hidden}
.pm-vj .places .plein{border:3px solid #ffe27a;background:#4a1740;cursor:pointer;animation:pm-vj-pop .4s cubic-bezier(.3,1.6,.5,1);box-shadow:0 0 24px #ffe27a80}@keyframes pm-vj-pop{from{scale:.75}50%{scale:1.18}}
.pm-vj .places.monte .plein{animation:pm-vj-part 1.5s ease-in .2s forwards}@keyframes pm-vj-part{35%{translate:0 -26px;scale:1.2;opacity:1}to{translate:0 -62vh;scale:2.1;opacity:0}}
.pm-mot.pm-vj-carte{width:232px;padding:0;overflow:hidden;border:0;cursor:pointer;text-align:left;font-family:var(--pm-texte),sans-serif;display:block;flex:none}
.pm-vj-carte img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#2c1b3a}.pm-vj-carte span{display:block;padding:7px 13px 0}.pm-vj-carte b{display:flex;align-items:center;gap:7px;padding:7px 12px 9px;font-weight:800;font-size:15px}.pm-vj-carte svg{fill:currentColor}
.pm-vj-joint{margin-bottom:8px;display:flex;align-items:center;gap:10px;border-radius:20px;padding:7px;text-align:left}.pm-vj-joint img{width:92px;height:52px;object-fit:cover;border-radius:13px;flex:none;background:#2c1b3a}.pm-vj-joint span{flex:1;min-width:0;font:700 14px/1.25 var(--pm-texte),sans-serif;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.pm-vj-joint b{display:block;color:#ffe27a;font-weight:800;font-size:15px}
.pm-vj-joint button{width:44px;height:44px;border:0;background:none;color:#fff;cursor:pointer;display:grid;place-items:center;flex:none}
.pm-vj-oter .pm-oter{position:static;height:44px;padding:0 16px}
/* (sur un ordinateur, « Messages » et le menu restent à gauche ; contain : le fond flou, fixe, ne passe pas dessus) */
@media (min-width:900px){.pm-c.videos~.pm-dessus.pm-vj{left:404px;contain:paint}}
@media (max-height:700px){.pm-vj .aqui{padding:9px 0 10px}.pm-vj .aqui h2{margin-bottom:6px}.pm-vj button.la{margin-bottom:14px}}
@media (max-width:374px){.pm-vj .reactions button{padding:0 9px;font-size:16px}}
@media (prefers-reduced-motion:reduce){.pm-vj *,.pm-vj *:after{animation:none!important}}
`;
/** (posée une fois par écran qui s'en sert ; React n'en garde qu'une) */
const StylesDesVideos = () => (
  <style href="pm-videos" precedence="default">
    {STYLES}
  </style>
);
