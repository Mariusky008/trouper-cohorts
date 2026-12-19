"use client";

/**
 * 🏠 « MA MAISON » — LA PIÈCE DE CHACUN (`lib/direct/ma-maison.ts`, `docs/univers/ma-maison.md` ; le lot M1).
 *
 * Sa pièce du catalogue : son image, celle de la messagerie (en hauteur, depuis le 20 novembre 2026 : plus le panorama),
 * dans la lumière de l'heure, centrée comme la messagerie ; sa figurine posée à sa place, dans son fauteuil (une ombre au sol, la teinte du moment) ; ses emplacements,
 * qu'on touche (ce que chacun accueillera ; une lampe s'allume) ; ⚙️ « Changer de pièce ». Sans pièce : « Choisis ta
 * pièce » (les neuf, dans l'ordre de son âge ; un toucher la montre en grand ; « Je m'installe ici »).
 *
 * 🏠 (lot M2) CE QU'IL A GARDÉ, À SA PLACE (`placerChezMoi`) : ses photos dans les cadres, la dernière chanson sur la
 * platine (le disque tourne), la dernière vidéo à la télé (son affiche), le reste sur l'étagère ; un toucher : ce que
 * c'est, avec qui il l'a gardé, « ▶ Écouter », « 🔍 La voir en grand ». À l'arrivée, ce qu'il a gardé depuis sa dernière
 * visite : « ✨ 3 choses gardées avec Léa », et la caméra passe sur chacune (`arriveeChezMoi`) ; un toucher l'arrête.
 *
 * Rien n'est généré à l'ouverture : des images à adresse stable (gardées par le téléphone), la vignette floue d'abord ;
 * on n'anime que `transform` et `opacity` (`ma-maison.md`, section 9).
 */
import { MesMomentsForts } from "./moments-forts";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { MEMOIRE_MAISON, ecrireMemoire, lireMemoire } from "./memoire-locale";
import {
  EMPLACEMENTS_MAISON,
  MAISON_VIDE,
  PHRASES_AJOUT,
  PHRASES_BAS,
  PHRASES_MAISON,
  PHRASES_VISITE,
  arriveeChezMoi,
  ditDeLObjet,
  objetsPlaces,
  phraseAbsence,
  phraseNouveautes,
  puceDeLObjet,
  PHRASES_CADEAU,
  PHRASES_PORTE,
  bulleDuCoucou,
  PHRASES_QUESTION,
  type CadeauMaison,
  type QuestionChezLui,
  type CatalogueMaison,
  type ContenuMaison,
  type EmplacementMaison,
  type MaMaisonVue,
  type MaisonVisitee,
  type ObjetMaison,
  type PieceAuCatalogue,
} from "@/lib/direct/ma-maison";
import { createPortal } from "react-dom";
import { TaFigurineChoisit } from "./ta-figurine-choisit";
import { useDebloque, useEtatPremiersPas } from "./premiers-pas";
import { pieceDesPassions } from "@/lib/direct/premiers-pas";
import { TesEquipes } from "./tes-equipes";
import { PASSIONS_MIN } from "@/lib/direct/decouvrir";
import { AjouterChezMoi, DerniereEtapeProches, EnleverDeChezMoi, LaisserUneSurprise, PendantTonAbsence, QuestionPorte, QuiPeutEntrer, RegarderADeux, type LigneAbsence } from "./ajouter-chez-moi";
import { PHRASES_REGARDER } from "@/lib/direct/regarder-a-deux";
import { PHRASES_CARNET } from "@/lib/direct/carnet-proches";
import { CarnetDesProches } from "./carnet-proches";
import { FeuilleRevoir } from "./revoir";
import { PHRASES_REVOIR, lienRevoir } from "@/lib/direct/revoir";
import { PHRASES_DOUBLE } from "@/lib/direct/mon-double";
import { MonDouble } from "./mon-double";
import { BulleDuPortrait, usePortrait } from "./portrait-figurine";
import { PHRASES_PORTRAIT } from "@/lib/direct/portrait";
import { Pancarte } from "./pancarte";
import { Ornements } from "./ornements";
import { MesDuels } from "./mes-duels";
import { MOMENTS_DUO, type EmplacementsDuo, type Zone } from "@/lib/direct/pieces-duo";
import { lecteurYouTube, videoYouTube } from "@/lib/direct/tele";
import { useMaisonComplete } from "./maison-complete";
import { ADRESSE_CREER_RUSHES } from "./choix-creer";
import { ouvrirLaBoutique } from "./boutique/popup";
import { useVenteOuverte } from "./boutique/vente-ouverte";

const ROUTE = "/api/direct/ma-piece";
/** 📍 La tuile « Autour » de Ma maison : en pause depuis le 6 décembre 2026 (`docs/univers/suite.md`, 2.9), rien n'est effacé. */
const TUILE_AUTOUR = false as boolean;

type Lecture = { maison?: MaMaisonVue; catalogue?: CatalogueMaison; error?: string };
async function lire(url: string, corps?: unknown): Promise<Lecture & { statut: number }> {
  try {
    const r = await fetch(url, corps ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) } : { cache: "no-store" });
    return { statut: r.status, ...((await r.json().catch(() => ({}))) as Lecture) };
  } catch {
    return { statut: 0, error: "Pas de réseau : réessaie dans un instant." };
  }
}

/** Les zones qu'on touche : chaque emplacement relevé (un cadre, une lampe : chacun le sien ; le chat : un point). */
type ZoneTouchee = { cle: EmplacementMaison; k: number; z: Zone };
function zonesDe(e: EmplacementsDuo | null): ZoneTouchee[] {
  if (!e) return [];
  const une = (cle: EmplacementMaison, z: Zone | undefined, k = 0): ZoneTouchee[] => (z ? [{ cle, k, z }] : []);
  return [
    ...une("fenetre", e.fenetre),
    ...une("etagere", e.etagere),
    ...une("tele", e.tele),
    ...une("platine", e.platine),
    ...e.cadres.flatMap((z, k) => une("cadres", z, k)),
    ...une("table", e.table),
    ...(e.lampes ?? []).flatMap((z, k) => une("lampes", z, k)),
    ...(e.chat ? une("chat", [Math.max(0, e.chat.x - 0.025), Math.max(0, e.chat.y - 0.06), 0.05, 0.1]) : []),
  ];
}

/** (un lien qu'on peut ouvrir : une page web, jamais autre chose) */
const lienSur = (l?: string) => (l && /^https?:\/\//i.test(l) ? l : "");
/** 📺 (retours du 20 novembre 2026) une vidéo YouTube : elle joue sur la télé de la pièce, on reste dans la scène */
const videoDe = (o: ObjetMaison | null) => (o && o.sorte !== "musique" && lienSur(o.lien) ? videoYouTube(lienSur(o.lien)) : null);
const place = (z: Zone) => ({ left: `${z[0] * 100}%`, top: `${z[1] * 100}%`, width: `${z[2] * 100}%`, height: `${z[3] * 100}%` });

/** 🏠 (lot M2) Ce qu'il a gardé, posé à ses emplacements : un bouton chacun (`data-objet`). */
function ObjetsDeLaMaison({
  contenu,
  e,
  vise,
  enTele,
  onToucher,
  onAppuiLong,
}: {
  contenu: ContenuMaison;
  e: EmplacementsDuo | null;
  vise: string | null;
  /** (📺 la télé joue : son ▶ s'efface) */
  enTele?: boolean;
  onToucher: (o: ObjetMaison) => void;
  onAppuiLong: (o: ObjetMaison) => void;
}) {
  // (🗑️ un appui long : « L'enlever de chez moi » — le toucher qui suit ne compte pas)
  const appui = useRef<{ t: number; long: boolean }>({ t: 0, long: false });
  if (!e) return null;
  const appuyer = (o: ObjetMaison) => {
    window.clearTimeout(appui.current.t);
    appui.current = {
      long: false,
      t: window.setTimeout(() => {
        appui.current.long = true;
        onAppuiLong(o);
      }, 550),
    };
  };
  const lacher = () => window.clearTimeout(appui.current.t);
  const bouton = (o: ObjetMaison, classe: string, style: React.CSSProperties | undefined, enfants: React.ReactNode, ou: string) => (
    <button
      key={`${ou}-${o.id}`}
      type="button"
      className={`mmc-objet ${classe}${vise === o.id ? " vise" : ""}`}
      data-objet={o.id}
      data-place={ou}
      style={style}
      aria-label={`${o.emoji} ${o.titre}`}
      onPointerDown={() => appuyer(o)}
      onPointerUp={lacher}
      onPointerLeave={lacher}
      onPointerCancel={lacher}
      onContextMenu={(ev) => ev.preventDefault()}
      onClick={(ev) => {
        ev.stopPropagation();
        if (appui.current.long) {
          appui.current.long = false;
          return;
        }
        onToucher(o);
      }}
    >
      {enfants}
    </button>
  );
  // eslint-disable-next-line @next/next/no-img-element
  const image = (o: ObjetMaison) => (o.image ? <img src={o.image.src} alt="" draggable={false} decoding="async" /> : <span className="mmc-emoji">{o.emoji}</span>);
  return (
    <>
      {contenu.cadres.map((o, k) => (o && e.cadres[k] ? bouton(o, "mmc-photo", place(e.cadres[k]), image(o), `cadre-${k}`) : null))}
      {contenu.platine &&
        e.platine &&
        bouton(
          contenu.platine,
          "mmc-platine",
          place(e.platine),
          <>
            <i className="mmc-disque" aria-hidden="true" />
            {image(contenu.platine)}
          </>,
          "platine",
        )}
      {contenu.tele &&
        e.tele &&
        bouton(
          contenu.tele,
          "mmc-tele",
          place(e.tele),
          <>
            {image(contenu.tele)}
            {!enTele && (
              <i className="mmc-play" aria-hidden="true">
                ▶
              </i>
            )}
          </>,
          "tele",
        )}
      {contenu.etagere.length > 0 && e.etagere && (
        <div className="mmc-rayon" style={place(e.etagere)}>
          {contenu.etagere.map((o) => bouton(o, `mmc-carte-objet${o.image ? " imagee" : ""}`, undefined, image(o), "etagere"))}
        </div>
      )}
    </>
  );
}

/** 🛋️ La pièce, au doigt : l'image de la pièce (celle de la messagerie), sa figurine à sa place, les emplacements. */
function Piece({
  maison,
  phrase,
  onReglages,
  onMaison,
  visite,
}: {
  maison: MaMaisonVue & { scene: NonNullable<MaMaisonVue["scene"]> };
  phrase?: string;
  onReglages: () => void;
  onMaison: (m: MaMaisonVue) => void;
  /** 🚪 (lot M4) en visite chez quelqu'un : son prénom ; frapper à sa porte (rien d'autre ne s'y fait) */
  visite?: {
    prenom: string;
    frappe: boolean;
    onFrapper: () => Promise<string | null>;
    /** 🎁✨ (lot M5) un proche peut laisser une surprise ; les siennes qui attendent ; ce qui est nouveau aujourd'hui */
    peutLaisser?: boolean;
    mesCadeaux?: number;
    nouveaux?: string[];
    cle?: string;
    /** 💬 (lot M5) sa question du jour (à ses proches) */
    question?: QuestionChezLui;
    /** 🎁 (22 novembre 2026) relire la visite : la surprise posée apparaît sur sa table */
    onRecharger?: () => Promise<unknown>;
  };
}) {
  const { scene, figurine } = maison;
  const pano = scene.panorama;
  const ratio = pano.largeur / Math.max(1, pano.hauteur);
  const cadre = useRef<HTMLDivElement>(null);
  const defile = useRef<HTMLDivElement>(null);
  const [hauteur, setHauteur] = useState(0);
  // (l'indice, « Touche les objets de ta pièce » : il s'en va au premier toucher)
  const [indice, setIndice] = useState(true);
  const [bulle, setBulle] = useState<{ cle: EmplacementMaison; k: number } | null>(null);
  const [allumees, setAllumees] = useState<number[]>([]);
  const [saute, setSaute] = useState(0);
  // (la position où l'on a fait défiler la pièce soi-même : un défilement qui y arrive n'est pas un geste de lui)
  const cible = useRef<number | null>(null);
  // 🏠 (lot M2) l'objet touché, la photo en grand ; ✨ l'arrivée (sa phrase, l'objet que la caméra regarde)
  const [objet, setObjet] = useState<ObjetMaison | null>(null);
  const [grand, setGrand] = useState<ObjetMaison | null>(null);
  // 📺 (retours du 20 novembre 2026) la vidéo qui passe sur la télé de la pièce : on reste dans la scène
  const [enTele, setEnTele] = useState<{ id: string; debut?: number; objet: string } | null>(null);
  const [arrivee, setArrivee] = useState("");
  const [vise, setVise] = useState<string | null>(null);
  const enVisite = useRef(false);
  const interrompre = useRef<() => void>(() => undefined);
  // ＋🗑️ (lot M2, deuxième partie) ajouter chez moi ; l'objet à enlever (un appui long) ; ce qui vient d'être fait
  const [ajout, setAjout] = useState(false);
  const [qui, setQui] = useState(false);
  // 👋 (lot F2 du fil) le coucou qui attend ma réponse (le plus récent) ; ce que je viens d'en faire
  const coucou = visite ? null : (maison.coucous?.[0] ?? null);
  const [coucouFait, setCoucouFait] = useState("");
  const [coucouEnCours, setCoucouEnCours] = useState(false);
  async function repondreAuCoucou(oui: boolean) {
    if (!coucou) return;
    setCoucouEnCours(true);
    const r = await lire(ROUTE, { action: "coucou", id: coucou.id, oui });
    setCoucouEnCours(false);
    if (!r.maison) return;
    if (oui) {
      setCoucouFait(PHRASES_PORTE.repondu(coucou.prenom));
      window.setTimeout(() => setCoucouFait(""), 2600);
    }
    onMaison(r.maison);
  }
  // 👯 (21 novembre 2026, section 25) le carnet de mes proches
  const [carnet, setCarnet] = useState(false);
  // 📼 (section 31 de Découvrir) mes vidéos déjà vues
  const [revoir, setRevoir] = useState(false);
  // ✨ (« Ma figurine ») l'écran de mon double du jour
  const [double, setDouble] = useState(false);
  // 🎁 (lot M5) le cadeau touché sur la table (et ouvert) ; la surprise à laisser, en visite ; les miennes qui attendent
  const [cadeau, setCadeau] = useState<CadeauMaison | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [surprise, setSurprise] = useState(false);
  // 🎬 (« Regarder à deux », section 24) la feuille, en visite chez un proche
  const [regarder, setRegarder] = useState(false);
  const [mesCadeaux, setMesCadeaux] = useState(visite?.mesCadeaux ?? 0);
  // 💬 (lot M5) la question du jour : la bulle ouverte ; en visite, sa question (mise à jour quand on y répond)
  const [questionOuverte, setQuestionOuverte] = useState(false);
  const [question, setQuestion] = useState<QuestionChezLui | undefined>(visite?.question);
  const [reponse, setReponse] = useState("");
  const [erreurQ, setErreurQ] = useState("");
  const [frappe, setFrappe] = useState(Boolean(visite?.frappe));
  // 🎨 (la maquette) « Pendant ton absence » ouvert ; en visite, la porte qui s'ouvre et « Oh, te voilà ! Entre 😊 »
  const [absenceOuverte, setAbsenceOuverte] = useState(false);
  // (🧭 lot L4 : l'humeur, « Pendant ton absence », « Mes proches » mis de côté — `?maison=complete` les remet ici)
  const complete = useMaisonComplete();
  // (🛎️ lot A4 : Activité y renvoie — `?absence=1` ouvre la feuille d'office, une fois)
  useEffect(() => {
    if (visite) return;
    const u = new URL(window.location.href);
    if (u.searchParams.get("absence") !== "1") return;
    u.searchParams.delete("absence");
    window.history.replaceState(null, "", `${u.pathname}${u.search}${u.hash}`);
    void Promise.resolve().then(() => setAbsenceOuverte(true));
  }, [visite]);
  const [accueil, setAccueil] = useState(false);
  // (la porte ouverte, on est entré : ce qu'il a mis aujourd'hui peut se montrer — juste après « Léa saura que tu as frappé »)
  const [entre, setEntre] = useState(!visite || Boolean(visite.frappe));
  const [aEnlever, setAEnlever] = useState<ObjetMaison | null>(null);
  const [fait, setFait] = useState("");
  /** (le nouvel objet : la caméra va le voir, il s'éclaire un instant) */
  /** 📺 Sa vidéo sur la télé de la pièce (la caméra y va) ; `false` : pas une vidéo YouTube, ou pas de télé ici. */
  const jouerALaTele = (o: ObjetMaison) => {
    const v = videoDe(o);
    if (!v || !scene.emplacements?.tele) return false;
    setEnTele({ ...v, objet: o.id });
    window.requestAnimationFrame(() => {
      const el = defile.current?.querySelector<HTMLElement>("[data-tele-joue]");
      if (!el) return;
      enVisite.current = true;
      el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      window.setTimeout(() => (enVisite.current = false), 1200);
    });
    return true;
  };
  const montrer = (id: string) => {
    window.requestAnimationFrame(() => {
      const el = defile.current?.querySelector<HTMLElement>(`[data-objet="${id}"]`);
      if (!el) return;
      enVisite.current = true;
      el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      setVise(id);
      window.setTimeout(() => {
        setVise(null);
        enVisite.current = false;
      }, 1800);
    });
  };
  // (la hauteur de la scène : la largeur du panorama, et la taille d'image à demander)
  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const mesurer = () => setHauteur(el.clientHeight);
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // (à l'arrivée, et quand la pièce change : la figurine au milieu de l'écran)
  // (la largeur du panorama est posée avant que l'image arrive — sans quoi, sur un téléphone, le défilement restait
  // collé à gauche, la figurine hors de l'écran ; on recentre encore à l'image suivante, tant qu'on n'a pas bougé)
  const touche = useRef(false);
  // (le cadrage, comme la messagerie : l'image au milieu de l'écran — sans jamais couper sa figurine)
  const rFig = figurine ? figurine.largeur / Math.max(1, figurine.hauteur) : 0.7;
  const cadrage = (h: number, l: number) => {
    const w = h * ratio;
    const fx = scene.centre.x * w;
    const demi = (scene.centre.hauteur * h * rFig) / 2 + 8;
    return Math.max(0, Math.min(w - l, Math.min(fx - demi, Math.max(fx + demi - l, w / 2 - l / 2))));
  };
  // (vrai : c'est fait — ou il n'y a plus rien à faire ; faux : le défilement n'a pas encore pris, on réessaiera)
  const centrer = () => {
    const d = defile.current;
    if (!d || touche.current || enVisite.current) return true;
    if (!hauteur || d.scrollWidth <= d.clientWidth) return false;
    const voulu = Math.min(d.scrollWidth - d.clientWidth, cadrage(hauteur, d.clientWidth));
    if (Math.abs(d.scrollLeft - voulu) < 1) return true;
    cible.current = voulu;
    d.scrollLeft = voulu;
    return Math.abs(d.scrollLeft - voulu) < 1;
  };
  const centrerRef = useRef(centrer);
  useEffect(() => {
    centrerRef.current = centrer;
  });
  // (sur un téléphone lent, la pièce n'est pas toujours prête à défiler tout de suite : on réessaie à chaque image,
  // une quarantaine de fois au plus, tant qu'il n'a pas touché)
  useLayoutEffect(() => {
    touche.current = false;
    let r = 0;
    let essais = 0;
    const encore = () => {
      if (centrerRef.current() || ++essais > 40) return;
      r = window.requestAnimationFrame(encore);
    };
    encore();
    return () => window.cancelAnimationFrame(r);
  }, [hauteur, ratio, scene.piece, scene.centre.x, scene.centre.hauteur, rFig]);
  // ✨ L'ARRIVÉE (lot M2) : ce qu'il a gardé depuis sa dernière visite — la phrase, puis la caméra passe sur chacun (un
  // toucher l'arrête) ; ensuite le serveur retient la visite (`vu`). Rien de nouveau : la visite est retenue tout de suite.
  const pret = hauteur > 0;
  const enVisiteChez = Boolean(visite);
  // (🚪 en visite, l'arrivée attend qu'on soit entré : on a frappé)
  const porteOuverte = entre;
  useEffect(() => {
    if (!pret || !porteOuverte) return;
    // (la réponse est lue : sans quoi la requête resterait ouverte ; en visite, rien n'est retenu — c'est chez lui)
    const dire = () => {
      if (enVisiteChez) return;
      void fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "vu" }) })
        .then((r) => r.text())
        .catch(() => undefined);
    };
    // (chez moi : 🚪 qui a frappé pendant mon absence (lot M5), puis ✨ ce que j'ai gardé ; en visite chez un proche :
    // ✨ ce qu'il a mis chez lui aujourd'hui)
    // (💬 lot M5 : qui a répondu à ma question du jour depuis ma dernière visite)
    const repondus = visite ? [] : [...new Set((maison.question?.reponses ?? []).filter((r) => (Date.parse(r.le) || 0) > (maison.vuLe ?? 0)).map((r) => r.de))];
    const annonces = visite ? [] : [complete ? phraseAbsence(maison.absence ?? []) : null, repondus.length ? PHRASES_QUESTION.arrivee(repondus) : null].filter((x): x is string => Boolean(x));
    const absence = annonces[0] ?? null;
    const neufs = visite?.nouveaux?.length ? objetsPlaces(maison.contenu ?? { cadres: [], platine: null, tele: null, etagere: [], total: 0 }).filter((o) => visite.nouveaux!.includes(o.id)) : [];
    const a = visite
      ? neufs.length
        ? { phrase: phraseNouveautes(visite.prenom, neufs) ?? "", ids: neufs.slice(0, 4).map((o) => o.id) }
        : null
      : maison.contenu
        ? arriveeChezMoi(maison.contenu, maison.vuLe ?? 0)
        : null;
    if (!a && !absence) {
      dire();
      return;
    }
    const d = defile.current;
    const reduit = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const minuteries: number[] = [];
    let fini = false;
    const aller = (left: number) => {
      if (!d) return;
      enVisite.current = true;
      d.scrollTo({ left, behavior: reduit ? "auto" : "smooth" });
    };
    const viser = (id: string) => {
      const el = d?.querySelector<HTMLElement>(`[data-objet="${id}"]`);
      if (!d || !el) return;
      const r = el.getBoundingClientRect();
      const rd = d.getBoundingClientRect();
      aller(d.scrollLeft + r.left + r.width / 2 - (rd.left + rd.width / 2));
      setVise(id);
    };
    const finir = () => {
      if (fini) return;
      fini = true;
      minuteries.forEach((t) => window.clearTimeout(t));
      enVisite.current = false;
      setVise(null);
      setArrivee("");
      dire();
    };
    interrompre.current = finir;
    let t = 0;
    if (absence) {
      void Promise.resolve().then(() => !fini && setArrivee(absence));
      t = 2800;
      for (const autre of annonces.slice(1)) {
        minuteries.push(window.setTimeout(() => setArrivee(autre), t));
        t += 2800;
      }
    }
    if (a) {
      if (absence) minuteries.push(window.setTimeout(() => setArrivee(a.phrase), t));
      else void Promise.resolve().then(() => !fini && setArrivee(a.phrase));
      t += 900;
      for (const id of a.ids) {
        minuteries.push(window.setTimeout(() => viser(id), t));
        t += 1900;
      }
      minuteries.push(
        window.setTimeout(() => {
          setVise(null);
          if (d) aller(cadrage(d.clientHeight, d.clientWidth));
        }, t),
      );
      t += 1100;
    }
    minuteries.push(window.setTimeout(finir, t));
    return () => {
      // (sans retenir la visite : l'arrivée reprendra — un nouveau rendu, le mode strict)
      fini = true;
      minuteries.forEach((x) => window.clearTimeout(x));
      enVisite.current = false;
      interrompre.current = () => undefined;
    };
    // (une fois la scène mesurée)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, enVisiteChez, porteOuverte]);
  const zones = zonesDe(scene.emplacements);
  const dit = bulle ? EMPLACEMENTS_MAISON[bulle.cle] : null;
  const moment = MOMENTS_DUO.find((m) => m.cle === scene.moment);
  const c = scene.centre;
  // (🎁 les cadeaux déjà sur la table au premier rendu : ceux qui arrivent ensuite y tombent)
  const cadeauxVus = useRef<Set<string> | null>(null);
  useEffect(() => {
    cadeauxVus.current = new Set([...(cadeauxVus.current ?? []), ...(maison.table ?? []).map((g) => g.id)]);
  });
  // 🎨 (la maquette) ce qui attend chez moi : qui a frappé, les surprises, les réponses, ce qui est arrivé — et sa pastille
  const neufsChezMoi = visite || !maison.contenu ? null : arriveeChezMoi(maison.contenu, maison.vuLe ?? 0);
  const cadeauxEnAttente = (maison.table ?? []).filter((g) => g.attente);
  const repondus = visite ? [] : [...new Set((maison.question?.reponses ?? []).filter((r) => (Date.parse(r.le) || 0) > (maison.vuLe ?? 0)).map((r) => r.de))];
  const fermerTout = () => {
    setIndice(false);
    setBulle(null);
    setObjet(null);
    setCadeau(null);
  };
  // ✨ (le portrait de la figurine, phase 4) chez moi, toucher ma figurine la fait parler ; un objet touché la fait taire
  const portrait = usePortrait();
  // 👣 (les premiers pas, lot 4 : `docs/univers/premiers-pas.md`) le premier jour, Ma maison ne montre que sa figurine dans
  // sa pièce ; « ✨ Ma figurine » au jour 2, le portrait et la question du jour au jour 3
  const jourPremiersPas = useEtatPremiersPas()?.jour;
  const maisonPremierJour = !visite && jourPremiersPas === 1;
  const voitPortrait = useDebloque("portrait");
  const voitQuestion = useDebloque("questionDuJour");
  // 🧭 (menu à 4, lot L4) mes rushes (avec « ＋ Créer », jour 3) et la boutique (quand la vente est ouverte)
  const voitRushes = useDebloque("creer");
  const vente = useVenteOuverte();
  const fermerPortrait = portrait.fermer;
  useEffect(() => {
    if (bulle || objet) fermerPortrait();
  }, [bulle, objet, fermerPortrait]);
  const teteIci = (!visite && portrait.tete) || maison.tete;
  const lignesAbsence: LigneAbsence[] = visite
    ? []
    : [
        ...(maison.absence ?? []).map((p, k) => ({ cle: `frappe-${k}`, e: "🚪", texte: PHRASES_BAS.frappe(p) })),
        ...(maison.aRevoir ?? []).map((x) => ({
          cle: `revoir-${x.id}`,
          e: "💬",
          texte: PHRASES_REVOIR.ligne(x.de, x.titre),
          action: { nom: PHRASES_REVOIR.revoir, faire: () => window.location.assign(lienRevoir(x.id)) },
        })),
        ...(maison.regarder ?? []).map((x) => ({
          cle: `regarder-${x.cle}`,
          e: "🎬",
          texte: PHRASES_REGARDER.ligne(x.prenom, x.titre),
          action: { nom: PHRASES_REGARDER.regarder, faire: () => window.location.assign(`/univers/salons?chez=${encodeURIComponent(x.cle)}`) },
        })),
        ...cadeauxEnAttente.map((g) => ({
          cle: `cadeau-${g.id}`,
          e: "🎁",
          texte: PHRASES_BAS.cadeau(g.de),
          action: {
            nom: PHRASES_BAS.ouvrir,
            faire: () => {
              setAbsenceOuverte(false);
              fermerTout();
              setOuvert(false);
              setCadeau(g);
            },
          },
        })),
        ...(maison.question?.reponses.length
          ? [
              {
                cle: "question",
                e: "💬",
                texte: PHRASES_BAS.reponses(new Set(maison.question.reponses.map((r) => r.de)).size),
                detail: `« ${maison.question.q} »`,
                action: {
                  nom: PHRASES_BAS.voir,
                  faire: () => {
                    setAbsenceOuverte(false);
                    fermerTout();
                    setQuestionOuverte(true);
                  },
                },
              },
            ]
          : []),
        ...(neufsChezMoi?.ids.length
          ? [
              {
                cle: "garde",
                e: "✨",
                texte: neufsChezMoi.phrase.replace(/^✨\s*/u, ""),
                action: {
                  nom: PHRASES_BAS.voir,
                  faire: () => {
                    setAbsenceOuverte(false);
                    fermerTout();
                    montrer(neufsChezMoi.ids[0]);
                  },
                },
              },
            ]
          : []),
      ];
  const pastille = (maison.absence?.length ?? 0) + (maison.regarder?.length ?? 0) + (maison.aRevoir?.length ?? 0) + cadeauxEnAttente.length + (repondus.length ? 1 : 0) + (neufsChezMoi?.ids.length ? 1 : 0);
  // (en visite : ce qui est nouveau chez lui aujourd'hui, en puces)
  const neufsVisite = visite?.nouveaux?.length ? objetsPlaces(maison.contenu ?? { cadres: [], platine: null, tele: null, etagere: [], total: 0 }).filter((o) => visite.nouveaux!.includes(o.id)).slice(0, 3) : [];
  const questionIci = visite ? question : voitQuestion ? maison.question : undefined;
  // 🎬🖼️❓ (22 novembre 2026, le propriétaire : « quand je visite la maison de quelqu'un, je n'ai pas comme sur la
  // maquette : clip, photos, questions » — en visite, toujours, son clip à la télé et sa dernière photo, puis ce qui est
  // nouveau aujourd'hui ; « Nouveau aujourd'hui » s'il y a du neuf, sinon « À découvrir »)
  const leClip = visite ? (maison.contenu?.tele ?? null) : null;
  const laPhoto = visite ? ((maison.contenu?.cadres ?? []).filter((x): x is ObjetMaison => Boolean(x)).sort((a, b) => b.le.localeCompare(a.le))[0] ?? null) : null;
  const pucesVisite = visite ? [leClip, laPhoto, ...neufsVisite].filter((o, k, l): o is ObjetMaison => Boolean(o) && l.findIndex((x) => x?.id === o?.id) === k).slice(0, 4) : [];
  const neufIci = pucesVisite.some((o) => visite?.nouveaux?.includes(o.id));
  const frapper = async () => {
    if (!visite) return;
    const e = await visite.onFrapper();
    if (e) {
      setFait(e);
      return;
    }
    setFrappe(true);
    setAccueil(true);
    setFait(PHRASES_VISITE.frappe(visite.prenom));
    window.setTimeout(() => {
      setFait("");
      setEntre(true);
    }, 2600);
    window.setTimeout(() => setAccueil(false), 3200);
  };
  return (
    <div className={`mmc-scene moment-${scene.moment}${visite ? " en-visite" : ""}`} data-piece={scene.piece} data-moment={scene.moment}>
      {/* 🎨 l'en-tête : sa figurine en médaillon, « Ma maison » (ou « Chez Léa »), sa pièce et son moment, son humeur */}
      <header className="mmc-entete">
        {visite && (
          <a className="mmc-rond mmc-retour" href="/collection#proches" aria-label={PHRASES_VISITE.retour}>
            ‹
          </a>
        )}
        {figurine && (
          <span className="mmc-medaillon" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {maison.tete ? <img className="du-jour" src={maison.tete.src} alt="" /> : <img src={figurine.src} alt="" />}
          </span>
        )}
        <span className="mmc-titre">
          <b className="mmc-nom">{visite ? `🏠 ${PHRASES_VISITE.chez(visite.prenom)}` : PHRASES_BAS.maMaison}</b>
          <small className="mmc-ou">
            {scene.emoji} {scene.nom}
            {moment && ` · ${moment.emoji} ${moment.nom.toLowerCase()}`}
          </small>
        </span>
        {/* (🧭 menu à 4, lot L4 : l'humeur vit dans la scène du jour — `?maison=complete` la remet) */}
        {(visite || complete) && maison.humeur && (
          <span className="mmc-humeur" data-humeur>
            {maison.humeur.emoji} {maison.humeur.nom}
          </span>
        )}
        {!visite && (
          <button type="button" className="mmc-rond" onClick={onReglages} aria-label="Changer de pièce" data-geste="reglages">
            ⚙️
          </button>
        )}
      </header>
      {/* (la pièce, en carte ; tant qu'on n'a rien touché, ce qui se touche est entouré) */}
      {/* (21 novembre 2026, le propriétaire : « il y a des rectangles blancs autour de ce qui est cliquable » — plus de
          contours : « 👆 Touche les objets » suffit) */}
      <div className="mmc-cadre" ref={cadre}>
      <div
        className="mmc-defile"
        ref={defile}
        onScroll={(e) => {
          const c = cible.current;
          if (c !== null && Math.abs(e.currentTarget.scrollLeft - c) < 2) return;
          cible.current = null;
          if (enVisite.current) return;
          touche.current = true;
          setIndice(false);
          setBulle(null);
          setObjet(null);
        }}
        onPointerDown={() => {
          interrompre.current();
          setIndice(false);
        }}
      >
        <div className="mmc-pano" style={{ backgroundImage: `url(${pano.flou})`, ...(hauteur ? { width: Math.round(hauteur * ratio) } : {}) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="mmc-fond"
            src={pano.src}
            srcSet={pano.srcset}
            sizes={hauteur ? `${Math.round(hauteur * ratio)}px` : "2400px"}
            width={pano.largeur}
            height={pano.hauteur}
            alt={scene.nom}
            draggable={false}
            decoding="async"
          />
          {zones.map(({ cle, k, z }) => (
            <button
              key={`${cle}${k}`}
              type="button"
              className={`mmc-zone${bulle?.cle === cle && bulle.k === k ? " touchee" : ""}`}
              data-zone={cle}
              style={{ left: `${z[0] * 100}%`, top: `${z[1] * 100}%`, width: `${z[2] * 100}%`, height: `${z[3] * 100}%` }}
              aria-label={`${EMPLACEMENTS_MAISON[cle].emoji} ${EMPLACEMENTS_MAISON[cle].nom}`}
              onClick={() => {
                setIndice(false);
                if (cle === "lampes") setAllumees((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]));
                setObjet(null);
                setBulle({ cle, k });
              }}
            >
              {cle === "lampes" && <span className={`mmc-lueur${allumees.includes(k) ? " allumee" : ""}`} aria-hidden="true" />}
            </button>
          ))}
          {/* 🏠 (lot M2) ce qu'il a gardé, à sa place */}
          {maison.contenu && (
            <ObjetsDeLaMaison
              contenu={maison.contenu}
              e={scene.emplacements}
              vise={vise}
              enTele={Boolean(enTele)}
              onToucher={(o) => {
                setIndice(false);
                setBulle(null);
                setObjet(o);
                // (📺 la télé touchée : sa vidéo passe sur son écran, tout de suite)
                if (o.id === maison.contenu?.tele?.id) jouerALaTele(o);
              }}
              onAppuiLong={(o) => {
                if (visite) return;
                setObjet(null);
                setAEnlever(o);
              }}
            />
          )}
          {/* 📺 la vidéo, sur l'écran de la télé de la pièce (le lecteur de YouTube tout simple, sans cookie) */}
          {enTele && scene.emplacements?.tele && (
            <div className="mmc-ecran" style={place(scene.emplacements.tele)} data-tele-joue={enTele.id}>
              <iframe key={enTele.id} title="La télé" src={lecteurYouTube(enTele.id, { debut: enTele.debut })} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            </div>
          )}
          {/* 🎁 (lot M5) sur la table basse : les cadeaux des proches — emballés tant qu'ils ne sont pas ouverts (22 novembre
              2026 : sans table relevée dans sa pièce, à ses pieds ; celui qui vient d'arriver y tombe) */}
          {maison.table && maison.table.length > 0 && (
            <div className="mmc-table" style={place(scene.emplacements?.table ?? [c.x - 0.17, c.y - 0.06, 0.34, 0.07])}>
              {maison.table.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`mmc-cadeau${g.attente ? " emballe" : ""}${cadeauxVus.current && !cadeauxVus.current.has(g.id) ? " tombe" : ""}`}
                  data-cadeau={g.id}
                  data-attente={g.attente ? "1" : undefined}
                  aria-label={g.attente ? PHRASES_CADEAU.attente(g.de) : `${g.emoji} ${g.nom}`}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setIndice(false);
                    setBulle(null);
                    setObjet(null);
                    setOuvert(false);
                    setCadeau(g);
                  }}
                >
                  {g.attente ? "🎁" : g.emoji}
                </button>
              ))}
            </div>
          )}
          {/* 🪑 sa figurine, au centre : son ombre au sol, puis elle, dans son fauteuil */}
          <span className="mmc-ombre" style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.hauteur * 0.62 * (100 / ratio)}%` }} aria-hidden="true" />
          {figurine && (
            <button
              type="button"
              className={`mmc-fig${visite ? "" : " brille"}`}
              data-saute={saute % 2}
              data-ma-figurine={visite ? undefined : "1"}
              style={{ left: `${c.x * 100}%`, bottom: `${(1 - c.y) * 100}%`, height: `${c.hauteur * 100}%` }}
              aria-label={visite ? "Son Mini-moi" : PHRASES_PORTRAIT.toucher}
              data-portrait-tete={!visite && portrait.tete ? portrait.tete.e : undefined}
              onClick={() => {
                setIndice(false);
                setBulle(null);
                setObjet(null);
                setSaute((n) => n + 1);
                // (✨ le portrait, phase 4 — décidé le 6 décembre 2026 : chez moi, la toucher la fait parler ; le gros
                // bouton « ✨ Ma figurine » ouvre toujours mon double du jour)
                if (!visite && voitPortrait) void portrait.toucher();
              }}
            >
              {/* ✨ (« Ma figurine ») elle brille doucement, chez moi ; 🪧 sa pancarte, partout */}
              {!visite && <span className="mmc-halo" aria-hidden="true" />}
              {maison.double?.pancarte && <Pancarte texte={maison.double.pancarte} taille={Math.max(10, Math.min(16, (hauteur || 400) * c.hauteur / 13))} bas={teteIci ? `${(1 - teteIci.boite[1]) * 100 + 1}%` : "93%"} />}
              {teteIci ? (
                // 🙂 (22 novembre 2026) elle fait la tête de son humeur du jour : son corps sans sa tête, puis l'expression
                <span className="mmc-fig-jour" data-tete-du-jour={teteIci.e} style={{ aspectRatio: String(teteIci.ratio) }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={teteIci.corps} alt="" draggable={false} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="mmc-fig-tete" src={teteIci.src} alt="" draggable={false} style={{ left: `${teteIci.boite[0] * 100}%`, top: `${teteIci.boite[1] * 100}%`, width: `${teteIci.boite[2] * 100}%`, height: `${teteIci.boite[3] * 100}%` }} />
                  {/* 🔥🎧❤️ (« Elle change toute seule ») ce qu'elle porte toute seule, par-dessus — chez moi comme en visite ; dans
                      le même cadre que sa tête, qui respire avec elle */}
                  <Ornements o={maison.double?.ornements ? { ...maison.double.ornements, boite: teteIci.boite } : null} taille={Math.max(9, Math.min(12, ((hauteur || 400) * c.hauteur) / 16))} />
                </span>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={figurine.src} srcSet={figurine.srcset} sizes={hauteur ? `${Math.round(hauteur * c.hauteur * (figurine.largeur / Math.max(1, figurine.hauteur)))}px` : "360px"} alt="" draggable={false} />
                  <Ornements o={maison.double?.ornements} taille={Math.max(9, Math.min(12, ((hauteur || 400) * c.hauteur) / 16))} />
                </>
              )}
            </button>
          )}
          {/* 👋 (lot F2 du fil) chez moi : la figurine de qui m'a fait coucou, à côté de la mienne */}
          {!visite && coucou?.image && (
            <span className="mmc-coucou" data-coucou-de={coucou.id} style={{ left: `${Math.min(0.9, c.x + 0.2) * 100}%`, bottom: `${(1 - c.y) * 100}%`, height: `${c.hauteur * 0.9 * 100}%` }}>
              <span className="mmc-coucou-bulle">{bulleDuCoucou(coucou)}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coucou.image} alt="" draggable={false} />
            </span>
          )}
          {/* 😊 (la maquette) en visite, la porte ouverte : sa figurine dit bonjour */}
          {accueil && (
            <span className="mmc-accueil" role="status" data-accueil style={{ left: `${c.x * 100}%`, bottom: `${(1 - c.y + c.hauteur) * 100}%` }}>
              {PHRASES_BAS.entre}
            </span>
          )}
        </div>
      </div>
      {arrivee && (
        <p className="mmc-arrivee" role="status" data-arrivee>
          {arrivee}
        </p>
      )}
      {indice && !arrivee && !objet && portrait.etat === "ferme" && !(visite && !frappe) && (
        <div className="mmc-indice">
          {phrase && <span>{phrase}</span>}
          <b aria-hidden="true">{visite ? PHRASES_BAS.indiceVisite : PHRASES_BAS.indiceMoi}</b>
        </div>
      )}
      {/* ✨ (le portrait, phase 4) ce que ma figurine dit de moi, et d'où elle le sait */}
      {!visite && <BulleDuPortrait portrait={portrait} />}
      {dit && bulle && (
        <div className="mmc-bulle" role="status" data-bulle={bulle.cle}>
          <b>
            {dit.emoji} {bulle.cle === "lampes" ? (allumees.includes(bulle.k) ? "Lampe allumée" : "Lampe éteinte") : dit.nom}
          </b>
          <span>{bulle.cle === "fenetre" && moment ? `${dit.dit} Là, c’est ${moment.nom.toLowerCase()}.` : dit.dit}</span>
          <button type="button" onClick={() => setBulle(null)} aria-label="Fermer">
            ✕
          </button>
        </div>
      )}
      {objet && (
        <div className="mmc-bulle" role="status" data-bulle="objet" data-objet-bulle={objet.id}>
          <b>
            {objet.emoji} {objet.titre}
          </b>
          <span>{ditDeLObjet(objet, visite?.prenom)}</span>
          {(lienSur(objet.lien) || (objet.sorte === "photo" && objet.image)) && (
            <span className="mmc-actions">
              {videoDe(objet) && scene.emplacements?.tele ? (
                // (📺 une vidéo YouTube : elle passe sur la télé de la pièce — jamais un départ vers YouTube)
                <button type="button" className="mmc-action" data-tele={enTele?.objet === objet.id ? "joue" : "eteinte"} onClick={() => (enTele?.objet === objet.id ? setEnTele(null) : jouerALaTele(objet))}>
                  {enTele?.objet === objet.id ? PHRASES_MAISON.eteindre : PHRASES_MAISON.regarder}
                </button>
              ) : (
                lienSur(objet.lien) && (
                  <a className="mmc-action" href={lienSur(objet.lien)} target="_blank" rel="noopener noreferrer" data-ouvrir>
                    {objet.sorte === "musique" ? PHRASES_MAISON.ecouter : PHRASES_MAISON.regarder}
                  </a>
                )
              )}
              {objet.sorte === "photo" && objet.image && (
                <a
                  className="mmc-action"
                  href="#"
                  role="button"
                  data-grand
                  onClick={(ev) => {
                    ev.preventDefault();
                    setGrand(objet);
                  }}
                >
                  {PHRASES_MAISON.voir}
                </a>
              )}
            </span>
          )}
          <button type="button" onClick={() => setObjet(null)} aria-label="Fermer">
            ✕
          </button>
        </div>
      )}
      {questionOuverte && (visite ? question : maison.question) && (
        <div className="mmc-bulle" role="status" data-bulle="question">
          <b>{(visite ? question : maison.question)!.q}</b>
          {!visite ? (
            <span className="mmc-reponses">
              {maison.question!.reponses.map((r, i) => (
                <span key={i} data-reponse>
                  <strong>{r.de}</strong> : {r.texte}
                </span>
              ))}
            </span>
          ) : question?.maReponse ? (
            <span className="mmc-reponses">
              <span data-ma-reponse>
                <strong>{PHRASES_QUESTION.toi}</strong> : {question.maReponse}
              </span>
              {question.saReponse ? (
                <span data-sa-reponse>
                  <strong>{visite.prenom}</strong> : {question.saReponse}
                </span>
              ) : (
                <small data-pas-encore>{PHRASES_QUESTION.pasEncore(visite.prenom)}</small>
              )}
            </span>
          ) : (
            <span className="mmc-repondre">
              <small>{PHRASES_QUESTION.avant(visite.prenom)}</small>
              {question?.choix ? (
                <span className="mmc-actions">
                  {question.choix.map((c) => (
                    <a
                      key={c}
                      className="mmc-action"
                      href="#"
                      role="button"
                      data-choix={c}
                      onClick={(ev) => {
                        ev.preventDefault();
                        setReponse(c);
                      }}
                      aria-pressed={reponse === c}
                    >
                      {c}
                    </a>
                  ))}
                </span>
              ) : (
                <input className="mmc-champ-reponse" data-champ="reponse" maxLength={120} placeholder={PHRASES_QUESTION.indice} value={reponse} onChange={(e) => setReponse(e.target.value)} />
              )}
              {erreurQ && <small className="mmc-erreur-q">{erreurQ}</small>}
              <a
                className="mmc-action"
                href="#"
                role="button"
                data-repondre
                onClick={async (ev) => {
                  ev.preventDefault();
                  if (!reponse.trim()) return;
                  setErreurQ("");
                  const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "repondre", chez: visite.cle, texte: reponse }) })
                    .then(async (x) => ({ ok: x.ok, j: (await x.json().catch(() => ({}))) as { visite?: MaisonVisitee; error?: string } }))
                    .catch(() => ({ ok: false, j: { error: "Pas de réseau : réessaie dans un instant." } as { visite?: MaisonVisitee; error?: string } }));
                  if (!r.ok) return setErreurQ(r.j.error || "Ça n’a pas marché : réessaie.");
                  if (r.j.visite?.etat === "ouvert" && r.j.visite.question) setQuestion(r.j.visite.question);
                }}
              >
                {PHRASES_QUESTION.repondre}
              </a>
            </span>
          )}
          <button type="button" onClick={() => setQuestionOuverte(false)} aria-label="Fermer">
            ✕
          </button>
        </div>
      )}
      {cadeau && (
        <div className="mmc-bulle" role="status" data-bulle="cadeau" data-cadeau-bulle={cadeau.id}>
          {cadeau.attente && visite ? (
            <>
              <b>{PHRASES_CADEAU.dejaLa(1)}</b>
              <span>
                {cadeau.emoji} {cadeau.nom}
                {cadeau.mot ? ` · « ${cadeau.mot} »` : ""}
              </span>
            </>
          ) : cadeau.attente && !visite && !ouvert ? (
            <>
              <b>{PHRASES_CADEAU.attente(cadeau.de)}</b>
              <span className="mmc-actions">
                <a
                  className="mmc-action"
                  href="#"
                  role="button"
                  data-ouvrir-cadeau
                  onClick={(ev) => {
                    ev.preventDefault();
                    setOuvert(true);
                  }}
                >
                  {PHRASES_CADEAU.ouvrir}
                </a>
              </span>
            </>
          ) : (
            <>
              <b>
                {cadeau.emoji} {cadeau.nom}
              </b>
              <span>
                {PHRASES_CADEAU.de(cadeau.de)}
                {cadeau.mot ? ` · « ${cadeau.mot} »` : ""}
              </span>
              {cadeau.attente && !visite && (
                <span className="mmc-actions">
                  {[true, false].map((oui) => (
                    <a
                      key={String(oui)}
                      className="mmc-action"
                      href="#"
                      role="button"
                      data-decider={oui ? "oui" : "non"}
                      onClick={async (ev) => {
                        ev.preventDefault();
                        const g = cadeau;
                        setCadeau(null);
                        await fetch("/api/direct/visites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "decider", id: g.id, oui }) })
                          .then((r) => r.text())
                          .catch(() => undefined);
                        const r = await fetch(ROUTE, { cache: "no-store" })
                          .then((x) => x.json())
                          .catch(() => null);
                        if (r?.maison) onMaison(r.maison as MaMaisonVue);
                      }}
                    >
                      {oui ? PHRASES_CADEAU.garder : PHRASES_CADEAU.nonMerci}
                    </a>
                  ))}
                </span>
              )}
            </>
          )}
          <button type="button" onClick={() => setCadeau(null)} aria-label="Fermer">
            ✕
          </button>
        </div>
      )}
      {fait && (
        <p className="mmc-fait" role="status" data-fait>
          {fait}
        </p>
      )}
      {/* 🚪 (la maquette) en visite : sa porte, d'abord — on frappe, sa figurine ouvre */}
      {visite && !frappe && (
        <div className="mmc-porte" data-porte>
          <span className="mmc-battant" aria-hidden="true">
            {figurine && (
              <span className="mmc-medaillon">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {maison.tete ? <img className="du-jour" src={maison.tete.src} alt="" /> : <img src={figurine.src} alt="" />}
              </span>
            )}
          </span>
          <p>{PHRASES_BAS.porte(visite.prenom)}</p>
          <button type="button" className="mmc-toc" data-geste="frapper" onClick={() => void frapper()}>
            {PHRASES_BAS.toctoc}
          </button>
        </div>
      )}
      </div>
      {/* 🎨 (la maquette) le bas : ce qu'on peut faire aujourd'hui, puis les trois grands boutons */}
      <div className="mmc-bas" style={visite && !frappe ? { visibility: "hidden" } : undefined}>
        {/* (✨ « Ma figurine », 25 novembre 2026 : chez moi, la page s'épure — « Aujourd'hui, si tu veux » part ; ma question
            du jour et mes vidéos à revoir sont dans « Pendant ton absence ») */}
        {visite && (pucesVisite.length > 0 || questionIci) && (
          <div className="mmc-puces">
            <span className="mmc-surtitre">{visite ? (neufIci ? PHRASES_BAS.nouveau : PHRASES_BAS.aDecouvrir) : PHRASES_BAS.aujourdhui}</span>
            {pucesVisite.map((o) => (
              <button
                key={o.id}
                type="button"
                className="mmc-puce"
                data-puce={o.id}
                data-decouvrir={o === leClip ? "clip" : o === laPhoto ? "photo" : undefined}
                onClick={() => {
                  fermerTout();
                  setQuestionOuverte(false);
                  setObjet(o);
                  montrer(o.id);
                  // (🎬 la maquette : son clip passe à la télé ; 🖼️ sa photo s'ouvre en grand)
                  if (o.sorte === "video") jouerALaTele(o);
                  else if (o.sorte === "photo" && o.image) setGrand(o);
                }}
              >
                {puceDeLObjet(o)}
              </button>
            ))}
            {questionIci && (
              <button
                type="button"
                className="mmc-puce"
                data-geste="question"
                title={visite ? PHRASES_QUESTION.chezLui(visite.prenom) : PHRASES_QUESTION.chezMoi}
                onClick={() => {
                  fermerTout();
                  setQuestionOuverte(true);
                }}
              >
                {PHRASES_BAS.question}
              </button>
            )}
          </div>
        )}
        {maisonPremierJour ? null : !visite ? (
          <>
          {/* ✨ (« Ma figurine ») LE bouton de la page : mon double du jour — sa pastille tant que je ne l'ai pas préparé */}
          <button type="button" className="mmc-double" data-geste="ma-figurine" data-pret={maison.double?.pret ? "1" : "0"} onClick={() => setDouble(true)}>
            {!maison.double?.pret && (
              <i className="mmc-double-pastille" data-pastille-double>
                ● {PHRASES_DOUBLE.aPreparer}
              </i>
            )}
            ✨ {PHRASES_DOUBLE.bouton}
          </button>
          <div className="mmc-gros mmc-tuiles">
            {/* 🧭 (menu à 4, lot L4) mes rushes et la boutique ; « Pendant ton absence » et « Mes proches » mis de côté */}
            {voitRushes && (
              <a className="mmc-gros-bouton" href={ADRESSE_CREER_RUSHES} data-geste="rushes">
                <span aria-hidden="true">🎬</span>
                {PHRASES_BAS.rushes}
              </a>
            )}
            {vente && (
              <button type="button" className="mmc-gros-bouton" data-geste="boutique" onClick={() => ouvrirLaBoutique()}>
                <span aria-hidden="true">🛍️</span>
                {PHRASES_BAS.boutique}
              </button>
            )}
            {complete && (
            <button
              type="button"
              className="mmc-gros-bouton"
              data-geste="absence"
              onClick={() => {
                fermerTout();
                setAbsenceOuverte(true);
              }}
            >
              <span aria-hidden="true">🛎️</span>
              {PHRASES_BAS.absence}
              {pastille > 0 && (
                <i className="mmc-pastille" data-pastille={pastille}>
                  {pastille}
                </i>
              )}
            </button>
            )}
            <button
              type="button"
              className="mmc-gros-bouton"
              data-geste="ajouter"
              onClick={() => {
                fermerTout();
                setAjout(true);
              }}
            >
              <span aria-hidden="true">＋</span>
              {PHRASES_BAS.ajouter}
            </button>
            {/* (👯 21 novembre 2026 : le carnet de mes proches — « Comme la voient tes proches » est dedans) */}
            {complete && (
            <button
              type="button"
              className="mmc-gros-bouton"
              data-geste="proches"
              data-visibilite={maison.visibilite ?? "proches"}
              onClick={() => {
                fermerTout();
                setCarnet(true);
              }}
            >
              <span aria-hidden="true">👯</span>
              {PHRASES_CARNET.bouton}
            </button>
            )}
            {/* (📍 26 novembre 2026, « Mes groupes » a pris sa place dans le menu : Autour est ici, l'écran ne change pas.
                ⏸️ 6 décembre 2026, `docs/univers/suite.md` 2.9 : la tuile est en pause, rien n'est effacé — l'écran et son
                adresse `#autour` restent ; `TUILE_AUTOUR = true` la remet) */}
            {TUILE_AUTOUR && (
              <a className="mmc-gros-bouton" href="#autour" data-geste="autour">
                <span aria-hidden="true">📍</span>
                Autour
              </a>
            )}
          </div>
          {/* (⚔️ 6 décembre 2026 : « Mes duels » remplace « 🎯 Mes défis » — mes duels en cours, à moi seul ; les points des
              jeux du salon se comptent toujours, `mes-defis.tsx` reste) */}
          <div id="mes-duels">
            <MesDuels />
          </div>
          {/* (⭐ lot R5 : l'étagère, les couvertures debout ; « Tout voir › » ouvre la bibliothèque — à moi seul) */}
          <div id="mes-moments-forts">
            <MesMomentsForts />
          </div>
          </>
        ) : (
          visite.peutLaisser && (
            <div className="mmc-gros mmc-actions-visite">
              <button type="button" className="mmc-gros-bouton" data-geste="surprise" onClick={() => setSurprise(true)}>
                <span aria-hidden="true">🎁</span>
                {PHRASES_BAS.surprise}
              </button>
              <button type="button" className="mmc-gros-bouton" data-geste="regarder" onClick={() => setRegarder(true)}>
                <span aria-hidden="true">🎬</span>
                {PHRASES_REGARDER.bouton}
              </button>
              {/* (💬 22 novembre 2026, le propriétaire : « je clique sur "Votre salon" et je suis amené sur la messagerie » —
                  il ouvre désormais notre conversation, directement) */}
              <a className="mmc-gros-bouton fort" href={visite.cle ? `/collection?parler=${encodeURIComponent(visite.cle)}#proches` : "/collection#proches"} data-geste="salon">
                <span aria-hidden="true">💬</span>
                {PHRASES_BAS.salon}
              </a>
            </div>
          )
        )}
        {visite && mesCadeaux > 0 && (
          <small className="mmc-mes-cadeaux" data-mes-cadeaux>
            {PHRASES_CADEAU.dejaLa(mesCadeaux)}
          </small>
        )}
      </div>
      {absenceOuverte &&
        createPortal(
          <PendantTonAbsence
            lignes={lignesAbsence}
            journee={maison.journee}
            figurine={figurine?.src}
            onFermer={() => setAbsenceOuverte(false)}
            toujours={[
              ...(maison.question
                ? [
                    {
                      cle: "question",
                      nom: PHRASES_BAS.question,
                      faire: () => {
                        setAbsenceOuverte(false);
                        fermerTout();
                        setQuestionOuverte(true);
                      },
                    },
                  ]
                : []),
              {
                cle: "revoir",
                nom: PHRASES_REVOIR.puce,
                faire: () => {
                  setAbsenceOuverte(false);
                  fermerTout();
                  setRevoir(true);
                },
              },
            ]}
          />,
          document.body,
        )}
      {/* ✨ (« Ma figurine ») mon double du jour, en plein écran ; ce que j'y change se voit aussitôt dans ma pièce */}
      {double &&
        createPortal(
          <MonDouble
            onFermer={() => setDouble(false)}
            onChange={() => {
              void lire(ROUTE).then((r) => r.maison && onMaison(r.maison));
            }}
          />,
          document.body,
        )}
      {surprise &&
        visite?.cle &&
        createPortal(
          <LaisserUneSurprise
            cle={visite.cle}
            prenom={visite.prenom}
            onFermer={() => setSurprise(false)}
            onPosee={() => {
              setSurprise(false);
              setFrappe(true);
              setMesCadeaux((n) => n + 1);
              setFait(PHRASES_CADEAU.posee(visite.prenom));
              // (🎁 22 novembre 2026 : elle apparaît sur sa table, emballée — elle y tombe)
              void visite.onRecharger?.();
              window.setTimeout(() => setFait(""), 2600);
            }}
          />,
          document.body,
        )}
      {regarder &&
        visite?.cle &&
        createPortal(<RegarderADeux cle={visite.cle} prenom={visite.prenom} onFermer={() => setRegarder(false)} onPropose={() => setFrappe(true)} />, document.body)}
      {revoir && createPortal(<FeuilleRevoir onFermer={() => setRevoir(false)} />, document.body)}
      {carnet &&
        createPortal(
          <CarnetDesProches
            onFermer={() => setCarnet(false)}
            onQui={() => {
              setCarnet(false);
              setQui(true);
            }}
          />,
          document.body,
        )}
      {/* 👋 (lot F2 du fil) qui m'a fait coucou : lui répondre, ou pas maintenant */}
      {coucou &&
        createPortal(
          <div className="mmc-coucou-carte" role="dialog" aria-label={PHRASES_PORTE.coucouDe(coucou.prenom)} data-coucou-carte>
            <b>👋 {PHRASES_PORTE.coucouDe(coucou.prenom)}</b>
            <small>{PHRASES_PORTE.coucouSous}</small>
            <span>
              <button type="button" className="mmc-coucou-oui" data-coucou-repondre disabled={coucouEnCours} onClick={() => void repondreAuCoucou(true)}>
                {PHRASES_PORTE.repondre}
              </button>
              <button type="button" className="mmc-coucou-non" data-coucou-laisser disabled={coucouEnCours} onClick={() => void repondreAuCoucou(false)}>
                {PHRASES_PORTE.pasMaintenant}
              </button>
            </span>
          </div>,
          document.body,
        )}
      {coucouFait &&
        createPortal(
          <p className="mmc-coucou-fait" role="status" data-coucou-fait>
            {coucouFait}
          </p>,
          document.body,
        )}
      {qui &&
        createPortal(
          <QuiPeutEntrer
            maison={maison}
            onFermer={() => setQui(false)}
            onChoisi={(m) => {
              setQui(false);
              onMaison(m);
            }}
          />,
          document.body,
        )}
      {/* (posées sur la page entière : par-dessus la pièce et le menu, quoi qu'il arrive) */}
      {ajout &&
        createPortal(
          <AjouterChezMoi
            onFermer={() => setAjout(false)}
            onAjoute={(r) => {
              setAjout(false);
              setIndice(false);
              onMaison(r.maison);
              setFait(PHRASES_AJOUT.fait(r.ou));
              window.setTimeout(() => setFait(""), 2600);
              montrer(r.id);
            }}
          />,
          document.body,
        )}
      {aEnlever &&
        createPortal(
          <EnleverDeChezMoi
            objet={aEnlever}
            onFermer={() => setAEnlever(null)}
            onEnleve={(m) => {
              setAEnlever(null);
              onMaison(m);
              setFait(PHRASES_AJOUT.enleve);
              window.setTimeout(() => setFait(""), 2200);
            }}
          />,
          document.body,
        )}
      {grand?.image && (
        <div className="mmc-grand" role="dialog" aria-modal="true" aria-label={grand.titre} data-photo-grand onClick={() => setGrand(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={grand.image.src} alt={grand.titre} />
          <p>{ditDeLObjet(grand, visite?.prenom)}</p>
          <button type="button" aria-label="Fermer">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

/** 📋 « Choisis ta pièce » : les pièces prêtes, dans l'ordre de son âge ; un toucher la montre en grand. */
function Choix({ catalogue, actuelle, onChoisir, onFermer }: { catalogue: CatalogueMaison | null; actuelle: string | null; onChoisir: (p: PieceAuCatalogue) => Promise<string | null>; onFermer?: () => void }) {
  const [apercu, setApercu] = useState<PieceAuCatalogue | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [dit, setDit] = useState("");
  const pretes = catalogue?.pieces.filter((p) => p.vignette) ?? [];
  return (
    <div className="mmc-choix" role="dialog" aria-label={actuelle ? "Changer de pièce" : "Choisis ta pièce"}>
      <header>
        <h2>{actuelle ? "Changer de pièce" : "Choisis ta pièce"}</h2>
        {onFermer && (
          <button type="button" className="mmc-fermer" onClick={onFermer} aria-label="Fermer">
            ✕
          </button>
        )}
      </header>
      <p className="mmc-sous">{actuelle ? "Tout ce qui est chez toi te suit, à sa place." : "Là où ton Mini-moi s’installe. Tu pourras en changer quand tu veux."}</p>
      {catalogue === null ? (
        <div className="mmc-grille">{[0, 1, 2, 3].map((k) => <span key={k} className="mmc-carte attente" aria-hidden="true" />)}</div>
      ) : pretes.length ? (
        <div className="mmc-grille">
          {pretes.map((p, i) => (
            <button key={p.cle} type="button" className={`mmc-carte${p.cle === actuelle ? " sienne" : ""}`} data-piece={p.cle} onClick={() => setApercu(p)}>
              <span className="mmc-vignette" style={{ backgroundImage: `url(${p.vignette!.flou})` }}>
                {/* (l'audit du 2/12 : « les vignettes arrivent floues » — deux colonnes, des images deux fois moins grandes ; les
                    quatre premières, tout de suite) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.vignette!.src} srcSet={p.vignette!.srcset} sizes="(max-width: 600px) 46vw, 300px" alt="" loading={i < 4 ? "eager" : "lazy"} draggable={false} />
              </span>
              <b>
                {p.emoji} {p.nom}
              </b>
              <small>{p.cle === actuelle ? "✓ Ta pièce" : p.pour}</small>
            </button>
          ))}
        </div>
      ) : (
        <p className="mmc-sous">Les pièces se préparent : reviens dans un moment.</p>
      )}
      {apercu && (
        <div className="mmc-apercu" role="dialog" aria-label={apercu.nom}>
          <div className="mmc-apercu-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={apercu.vignette!.src} srcSet={apercu.vignette!.srcset} sizes="2000px" width={apercu.vignette!.largeur} height={apercu.vignette!.hauteur} alt={apercu.nom} draggable={false} />
          </div>
          <div className="mmc-apercu-bas">
            <b>
              {apercu.emoji} {apercu.nom}
            </b>
            {dit && <small className="mmc-erreur">{dit}</small>}
            <span className="mmc-gestes">
              <button
                type="button"
                className="mmc-oui"
                data-geste="installer"
                disabled={envoi || apercu.cle === actuelle}
                onClick={async () => {
                  setEnvoi(true);
                  setDit("");
                  const erreur = await onChoisir(apercu);
                  setEnvoi(false);
                  if (erreur) setDit(erreur);
                }}
              >
                {apercu.cle === actuelle ? "✓ C’est ta pièce" : envoi ? "…" : "Je m’installe ici"}
              </button>
              <button type="button" className="mmc-non" onClick={() => setApercu(null)}>
                Voir les autres
              </button>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 🧭 (l'audit du 28 novembre 2026) LA MAISON S'INSTALLE : le choix de sa première pièce, puis « Qui peut venir voir ta
 * pièce ? ». Pendant ce temps, rien d'autre ne s'ouvre par-dessus (la feuille de l'humeur attend son tour) : avant, elle
 * s'ouvrait dès l'arrivée, le choix de la pièce se posait sur elle, et un toucher sur « Joie » partait dans une pièce
 * qu'on ne voyait pas.
 */
let installation = false;
const abonnesInstallation = new Set<() => void>();
function poserInstallation(v: boolean) {
  if (installation === v) return;
  installation = v;
  abonnesInstallation.forEach((f) => f());
}
export function useMaisonQuiSInstalle(): boolean {
  return useSyncExternalStore(
    (f) => {
      abonnesInstallation.add(f);
      return () => void abonnesInstallation.delete(f);
    },
    () => installation,
    () => false,
  );
}

/**
 * 🏠 « Ma maison » : sa pièce (ou le choix de sa pièce). `plein` : toute la hauteur de l'écran (l'adresse d'essai).
 * `onRenoncer` : sans pièce, le choix se ferme (qui garde son univers d'avant, le lot M3) ; sinon il reste ouvert.
 */
export function MaisonDuCatalogue({
  actif,
  plein = false,
  onRenoncer,
  cachee = false,
}: {
  actif: boolean;
  plein?: boolean;
  onRenoncer?: () => void;
  /** (🐞 l'audit B17 : la pièce ne se montre plus — seulement l'inscription qu'elle mène : ses passions, sa pièce choisie en silence) */
  cachee?: boolean;
}) {
  const [maison, setMaison] = useState<MaMaisonVue | null>(null);
  const [erreur, setErreur] = useState("");
  const [catalogue, setCatalogue] = useState<CatalogueMaison | null>(null);
  const [choix, setChoix] = useState(false);
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    // (⚡ 21 novembre 2026 : sa maison de la dernière fois, tout de suite ; le serveur la remplace dès qu'il répond)
    const deja = lireMemoire<MaMaisonVue>(MEMOIRE_MAISON);
    if (deja) void Promise.resolve().then(() => !fini && setMaison((x) => x ?? deja));
    // (⏳ S4, l'audit du 2 décembre 2026 : « entre Choisis ta pièce et la liste, 3 à 5 secondes d'un grand rectangle
    // vide » — la maison, puis seulement après les pièces. Sans mémoire de sa maison, c'est souvent sa première fois : les
    // pièces sont demandées en même temps)
    if (!deja?.scene) void lire(`${ROUTE}?catalogue=1`).then((r) => !fini && r.catalogue && setCatalogue((c) => c ?? r.catalogue ?? null));
    void lire(ROUTE).then((r) => {
      if (fini) return;
      if (r.maison) {
        setMaison(r.maison);
        ecrireMemoire(MEMOIRE_MAISON, r.maison);
      } else setErreur(r.error || "Ta maison ne s’est pas ouverte.");
    });
    return () => {
      fini = true;
    };
  }, [actif]);
  const sansPiece = Boolean(maison && !maison.scene);
  // ✨ (lots T2 et T3 de `choisir-ses-themes.md`, 4 décembre 2026) juste après sa figurine, avant sa pièce : sa figurine
  // choisit ses thèmes avec lui (s'il n'a pas encore ses passions), puis « Tes camps » (son sport, ses idoles, son son).
  // Pas pour qui garde son univers d'avant (`onRenoncer`) : seulement à l'inscription.
  const [themes, setThemes] = useState<"?" | "a-faire" | "equipes" | "fait">("?");
  useEffect(() => {
    if (!sansPiece || themes !== "?") return;
    let fini = false;
    if (onRenoncer) void Promise.resolve().then(() => !fini && setThemes("fait"));
    else
      fetch("/api/direct/passions", { cache: "no-store" })
        .then(async (r) => (r.ok ? ((await r.json().catch(() => ({}))) as { passions?: string[] }) : null))
        .then((j) => !fini && setThemes(j && (j.passions?.length ?? 0) < PASSIONS_MIN ? "a-faire" : "fait"))
        .catch(() => !fini && setThemes("fait"));
    return () => {
      fini = true;
    };
  }, [sansPiece, themes, onRenoncer]);
  // 👣 (les premiers pas, lot 2 : `docs/univers/premiers-pas.md`) le premier jour, une seule question après sa figurine :
  // ses passions. Ni « Tes camps » (au jour 7, avec « Mes camps »), ni « Choisis ta pièce » (choisie d'après ses passions),
  // ni « Tes proches » (« Envoie ce moment à un pote » viendra après sa première vidéo) ; puis tout droit au fil.
  const premierJour = useEtatPremiersPas()?.jour === 1 && !onRenoncer;
  const finiThemes = useCallback((choisis: boolean) => setThemes(choisis && !premierJour ? "equipes" : "fait"), [premierJour]);
  const finiEquipes = useCallback(() => setThemes("fait"), []);
  // (🐞 l'audit du 18 décembre 2026, B18 : « Choisis ta pièce » s'imposait en plein écran, sans ✕ — et sans issue quand
  // les pièces ne se chargeaient pas. On peut maintenant le fermer ; un bouton le rouvre, à la place de sa pièce.)
  const [repousse, setRepousse] = useState(false);
  const ouvert = !cachee && (choix || (sansPiece && themes === "fait" && !premierJour && !repousse));
  useEffect(() => {
    if (!ouvert || catalogue) return;
    let fini = false;
    void lire(`${ROUTE}?catalogue=1`).then((r) => !fini && setCatalogue(r.catalogue ?? { pieces: [], piece: null }));
    return () => {
      fini = true;
    };
  }, [ouvert, catalogue]);
  // 💬 (l'audit du 28/11) juste après le premier choix de sa pièce : la dernière étape de l'inscription, « Tes proches »
  const [invite, setInvite] = useState(false);
  // (✨ S4, l'audit du 2 décembre 2026 : « l'invitation recouvre la maison à la seconde où on y arrive : on n'a même pas vu
  // sa pièce » — sa figurine s'installe d'abord, l'invitation vient un instant après ; la maison reste « en train de
  // s'installer » pendant ce temps, rien d'autre ne s'ouvre)
  const [inviteVue, setInviteVue] = useState(false);
  useEffect(() => {
    if (!invite) return;
    const t = window.setTimeout(() => setInviteVue(true), 2500);
    return () => {
      window.clearTimeout(t);
      setInviteVue(false);
    };
  }, [invite]);
  async function choisir(p: Pick<PieceAuCatalogue, "cle">): Promise<string | null> {
    const premiere = !maison?.scene;
    const r = await lire(ROUTE, { action: "choisir", piece: p.cle });
    if (!r.maison) return r.error || "Ça n’a pas marché : réessaie.";
    setMaison(r.maison);
    setCatalogue(null);
    setChoix(false);
    if (premiere && !premierJour && !cachee) setInvite(true);
    return null;
  }
  // 👣 (lot 2) le premier jour : sa pièce d'après ses passions, sans la lui demander, puis le fil — sa première vidéo
  const auto = useRef(false);
  useEffect(() => {
    // (B17 : la pièce cachée, elle est choisie ainsi tous les jours, sans la montrer)
    if (!(premierJour || cachee) || !sansPiece || themes !== "fait" || auto.current) return;
    auto.current = true;
    void (async () => {
      const [cat, passions] = await Promise.all([
        lire(`${ROUTE}?catalogue=1`).then((r) => r.catalogue?.pieces.map((x) => x.cle) ?? []),
        fetch("/api/direct/passions", { cache: "no-store" })
          .then(async (r) => (r.ok ? ((await r.json().catch(() => ({}))) as { passions?: string[] }).passions ?? [] : []))
          .catch(() => [] as string[]),
      ]);
      const cle = pieceDesPassions(passions, cat);
      const erreur = cle ? await choisir({ cle: cle as PieceAuCatalogue["cle"] }) : "Pas de pièce";
      // (sans réponse du serveur : le choix d'avant, comme les autres jours ; la pièce cachée : rien)
      if (erreur) return cachee ? undefined : setChoix(true);
      if (premierJour) window.location.hash = "#decouvrir";
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [premierJour, sansPiece, themes, cachee]);
  // 🚪 (lot F2 du fil, déplacé par l'audit du 28/11) « Qui peut venir voir ta pièce ? » : plus à l'inscription (ses proches
  // seulement, d'office), mais quand sa pièce reçoit sa première chose — s'il n'a jamais répondu. C'est là qu'elle a un sens.
  const [porte, setPorte] = useState(false);
  const total = useRef(0);
  useEffect(() => {
    total.current = maison?.contenu?.total ?? 0;
  }, [maison]);
  const surMaison = useCallback((m: MaMaisonVue) => {
    if (!m.porteChoisie && total.current === 0 && (m.contenu?.total ?? 0) > 0) setPorte(true);
    total.current = m.contenu?.total ?? 0;
    setMaison(m);
  }, []);
  // 🧭 (la maison pas encore lue, sa première pièce à choisir, « Tes proches », la question de la porte : elle s'installe)
  useEffect(() => {
    poserInstallation(Boolean(actif && !erreur && (cachee ? sansPiece && themes !== "fait" : !maison || (sansPiece && !repousse) || invite || porte)));
    return () => poserInstallation(false);
  }, [actif, erreur, maison, sansPiece, repousse, invite, porte, cachee, themes]);
  return (
    <div className={`mmc${plein ? " plein" : ""}`} style={cachee ? { display: "none" } : undefined}>
      {cachee ? null : erreur ? (
        <p className="mmc-erreur-grande">{erreur}</p>
      ) : !maison ? (
        <div className="mmc-scene attente" aria-hidden="true" />
      ) : maison.scene ? (
        <>
          {/* (la phrase de l'arrivée, une maison encore vide : dans la pièce, avec « Touche les objets ») */}
          <Piece maison={{ ...maison, scene: maison.scene }} phrase={!maison.contenu?.total ? MAISON_VIDE : undefined} onReglages={() => setChoix(true)} onMaison={surMaison} />
        </>
      ) : repousse && !ouvert ? (
        <div className="mmc-sans-piece" data-sans-piece>
          <p>Ton Mini-moi n’a pas encore de pièce.</p>
          <button type="button" className="mmc-choisir" onClick={() => setChoix(true)}>
            🏠 Choisis ta pièce
          </button>
        </div>
      ) : null}
      {ouvert && maison && <Choix catalogue={catalogue} actuelle={maison.scene ? maison.piece : null} onChoisir={choisir} onFermer={maison.scene ? () => setChoix(false) : (onRenoncer ?? (() => (setChoix(false), setRepousse(true))))} />}
      {sansPiece && themes === "a-faire" && createPortal(<TaFigurineChoisit figurine={maison?.figurine?.src ?? null} onFini={finiThemes} />, document.body)}
      {sansPiece && themes === "equipes" && createPortal(<TesEquipes figurine={maison?.figurine?.src ?? null} onFini={finiEquipes} />, document.body)}
      {invite && inviteVue && createPortal(<DerniereEtapeProches cle={maison?.cle} onFini={() => setInvite(false)} />, document.body)}
      {porte &&
        createPortal(
          <QuestionPorte
            apresAjout
            onFini={(m) => {
              setPorte(false);
              if (m) setMaison(m);
            }}
          />,
          document.body,
        )}
      <style>{STYLES_MAISON_CATALOGUE}</style>
    </div>
  );
}

/**
 * 🚪 (lot M4) LA MAISON DE QUELQU'UN, EN VISITE (`/univers/chez/<clé>`) : sa pièce en plein écran, sa figurine au centre,
 * ce qu'il montre (tout pour ses proches ; pour les autres, ce qu'il a ajouté lui-même) ; « 🚪 Frapper à la porte ».
 */
export function VisiteDeLaMaison({ cle, initiale }: { cle: string; initiale?: MaisonVisitee }) {
  // (⚡ 22 novembre 2026 : servie avec la page — sinon, demandée ici)
  const [v, setV] = useState<MaisonVisitee | null>(initiale ?? null);
  const recharger = useCallback(async () => {
    const j = (await fetch(`${ROUTE}?chez=${encodeURIComponent(cle)}`, { cache: "no-store" })
      .then((r) => r.json())
      .catch(() => null)) as { visite?: MaisonVisitee } | null;
    if (j?.visite) setV(j.visite);
    return j?.visite ?? null;
  }, [cle]);
  useEffect(() => {
    if (initiale) return;
    let fini = false;
    void fetch(`${ROUTE}?chez=${encodeURIComponent(cle)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { visite?: MaisonVisitee }) => !fini && setV(j.visite ?? { etat: "absent" }))
      .catch(() => !fini && setV({ etat: "absent" }));
    return () => {
      fini = true;
    };
  }, [cle, initiale]);
  const frapper = async (): Promise<string | null> => {
    try {
      const r = await fetch("/api/direct/visites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "frapper", cle }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      return r.ok ? null : j.error || "Ça n’a pas marché : réessaie.";
    } catch {
      return "Pas de réseau : réessaie dans un instant.";
    }
  };
  return (
    <main className="mmc plein mmc-visite" data-visite={v?.etat ?? "charge"}>
      {!v ? (
        <div className="mmc-scene attente" aria-hidden="true" />
      ) : v.etat === "ouvert" && v.maison.scene ? (
        <Piece
          maison={{ ...v.maison, scene: v.maison.scene }}
          onReglages={() => undefined}
          onMaison={() => undefined}
          visite={
            v.chezSoi
              ? { prenom: v.prenom, frappe: true, onFrapper: frapper, cle }
              : { prenom: v.prenom, frappe: v.frappe, onFrapper: frapper, cle, peutLaisser: v.peutLaisser, mesCadeaux: v.mesCadeaux, nouveaux: v.nouveaux, question: v.question, onRecharger: recharger }
          }
        />
      ) : (
        <div className="mmc-ferme">
          <p>{v.etat === "reserve" ? PHRASES_VISITE.reserve(v.prenom ?? "Cette personne") : v.etat === "ferme" ? PHRASES_VISITE.ferme(v.prenom ?? "Cette personne") : PHRASES_VISITE.absent}</p>
          <a href="/collection#proches">{PHRASES_VISITE.retour}</a>
        </div>
      )}
      {v?.etat === "ouvert" && v.chezSoi && <p className="mmc-chez-soi">{PHRASES_VISITE.chezToi}</p>}
      <style>{STYLES_MAISON_CATALOGUE}</style>
    </main>
  );
}

const STYLES_MAISON_CATALOGUE = `
.mmc{position:relative;display:flex;flex-direction:column;gap:10px;color:#FFF4E6}
.mmc-scene{position:relative;display:flex;flex-direction:column;border-radius:26px;overflow:hidden;background:#17100c;color:#fbf3ea;box-shadow:0 18px 40px -20px rgba(0,0,0,.8)}
.mmc-scene.attente{height:min(68svh,620px)}
.mmc.plein .mmc-scene{height:100svh;border-radius:0;box-shadow:none}
.mmc-entete{flex:none;display:flex;align-items:center;gap:9px;padding:12px 12px 8px}
.mmc.plein .mmc-entete{padding-top:calc(12px + env(safe-area-inset-top))}
.mmc-rond{flex:none;width:36px;height:36px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.09);color:#fbf3ea;font:inherit;font-size:17px;line-height:1;text-decoration:none;cursor:pointer}
.mmc-retour{font-size:24px}
.mmc-medaillon{position:relative;flex:none;width:42px;height:42px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 35%,#e0a26a,#a8683a);box-shadow:0 0 0 2px #ffb347}
.mmc-medaillon img{position:absolute;left:50%;top:1%;width:210%;height:auto;max-width:none;transform:translateX(-50%);user-select:none;-webkit-user-drag:none}
.mmc-medaillon img.du-jour{top:4%;width:100%}
.mmc-titre{flex:1;min-width:0;display:flex;flex-direction:column}
.mmc-nom{font-weight:900;font-size:18px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmc-ou{font-weight:600;font-size:12px;line-height:1.3;color:#c9b29c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmc-humeur{flex:none;max-width:38%;padding:6px 10px;border-radius:14px;background:rgba(255,255,255,.09);font-weight:700;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmc-cadre{position:relative;flex:1;min-height:0;margin:0 10px;border-radius:24px;overflow:hidden;background:#3a2414;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04)}
.mmc:not(.plein) .mmc-cadre{flex:none;height:clamp(280px,calc(100svh - 390px),560px)}
.mmc-bas{flex:none;display:flex;flex-direction:column;gap:9px;padding:10px 12px 14px}
.mmc.plein .mmc-bas{padding-bottom:calc(14px + env(safe-area-inset-bottom))}
.mmc-puces{display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none}
.mmc-puces::-webkit-scrollbar{display:none}
.mmc-surtitre{flex:none;width:76px;font-weight:800;font-size:10px;line-height:1.15;letter-spacing:.02em;text-transform:uppercase;color:#ffd98a}
.mmc-puce{flex:none;display:flex;align-items:center;gap:5px;padding:8px 11px;border:0;border-radius:14px;background:#33241a;box-shadow:inset 0 0 0 1px rgba(255,211,110,.35);color:#fbf3ea;font:inherit;font-weight:700;font-size:12.5px;white-space:nowrap;text-decoration:none;cursor:pointer}
.mmc-puce-n{min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#ffd27a;color:#2b1b12;font-style:normal;font-weight:900;font-size:11px;line-height:18px;text-align:center}
.mmc-gros{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.mmc-gros-bouton{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:64px;padding:6px 4px;border:0;border-radius:18px;background:#33241a;box-shadow:inset 0 0 0 1px #5a4232;color:#fbf3ea;font:inherit;font-weight:800;font-size:12px;line-height:1.15;text-align:center;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mmc-gros-bouton span{font-size:22px;line-height:1}
.mmc-gros-bouton.fort{background:linear-gradient(135deg,#ff9a3c,#ff5e62);box-shadow:0 8px 20px rgba(255,94,98,.3)}
.mmc-gros-bouton:active,.mmc-puce:active,.mmc-toc:active{transform:scale(.97)}
.mmc-pastille{position:absolute;top:6px;right:7px;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#fff8ee;color:#2b1b12;font-style:normal;font-weight:900;font-size:11.5px;line-height:20px}
.mmc-porte{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;background:radial-gradient(circle at 50% 40%,#4a2f1c,#17100c 72%)}
.mmc-battant{position:relative;height:min(290px,48%);aspect-ratio:18/29;border-radius:10px;background:linear-gradient(180deg,#9a6a45,#6a4428);box-shadow:inset 0 0 0 8px #553520,0 20px 50px rgba(0,0,0,.6)}
.mmc-battant::after{content:"";position:absolute;right:11%;top:52%;width:14px;height:14px;border-radius:50%;background:#ffcf6b;box-shadow:0 0 10px #ffcf6b}
.mmc-battant .mmc-medaillon{position:absolute;left:50%;top:20%;transform:translateX(-50%);width:64px;height:64px;box-shadow:0 0 0 3px #f6e3c4}
.mmc-porte p{margin:0;max-width:270px;color:#c9b29c;font-weight:700;font-size:14px;line-height:1.4;text-align:center}
.mmc-toc{padding:12px 22px;border:0;border-radius:16px;background:#ff6b6b;color:#fff;font:inherit;font-weight:800;font-size:15.5px;white-space:nowrap;cursor:pointer;box-shadow:0 6px 16px rgba(255,107,107,.3)}
.mmc-accueil{position:absolute;z-index:4;transform:translate(-50%,-10px);width:max-content;max-width:230px;padding:8px 12px;border-radius:16px;background:#fff8ee;color:#2b1b12;font-weight:800;font-size:13px;line-height:1.3;box-shadow:0 6px 18px rgba(30,10,0,.4);pointer-events:none;animation:mmc-apparait .3s ease-out}
.mmc-accueil::after{content:"";position:absolute;left:50%;bottom:-6px;width:12px;height:12px;background:#fff8ee;transform:translateX(-50%) rotate(45deg)}
@keyframes mmc-apparait{from{opacity:0}to{opacity:1}}
.mmc-scene.attente{background:linear-gradient(110deg,#1a0f14 30%,#2a1820 50%,#1a0f14 70%);background-size:200% 100%;animation:mmc-attente 1.4s linear infinite}
@keyframes mmc-attente{to{background-position:-200% 0}}
.mmc-defile{position:absolute;inset:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch;text-align:center}
.mmc-defile::-webkit-scrollbar{display:none}
.mmc-pano{position:relative;display:inline-block;vertical-align:top;height:100%;background-size:cover;background-position:center;text-align:left}
.mmc-fond{display:block;height:100%;width:auto;max-width:none;user-select:none;-webkit-user-drag:none}
.mmc-zone{position:absolute;padding:0;border:0;border-radius:10px;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mmc-zone::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 2px rgba(255,244,230,.0);transition:box-shadow .25s ease}
.mmc-zone.touchee::after{box-shadow:0 0 0 2px rgba(255,244,230,.85),0 0 22px rgba(255,214,150,.55)}
.mmc-lueur{position:absolute;left:50%;top:40%;width:420%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,214,150,.55),rgba(255,180,90,.18) 45%,rgba(255,160,80,0) 70%);opacity:0;transition:opacity .5s ease;pointer-events:none;mix-blend-mode:screen}
.mmc-lueur.allumee{opacity:1}
.mmc-ombre{position:absolute;aspect-ratio:4/1;transform:translate(-50%,-55%);border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.5),rgba(0,0,0,0));pointer-events:none}
.mmc-coucou{position:absolute;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;animation:mmc-coucou-arrive .6s cubic-bezier(.2,1.4,.4,1)}
.mmc-coucou img{display:block;height:100%;width:auto;max-width:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}
.mmc-coucou-bulle{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);padding:6px 11px;border-radius:14px;background:#fff;color:#1A0D14;font-size:13px;font-weight:900;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.35)}
.mmc-coucou-carte{position:fixed;left:12px;right:12px;bottom:calc(100px + env(safe-area-inset-bottom));z-index:70;display:flex;flex-direction:column;gap:6px;max-width:420px;margin:0 auto;padding:14px;border-radius:20px;background:#1A0D14;color:#FFF4E6;box-shadow:0 18px 40px -12px #000,inset 0 0 0 1px rgba(255,255,255,.1)}
.mmc-coucou-carte b{font-size:16px}
.mmc-coucou-carte small{font-size:13px;opacity:.85}
.mmc-coucou-carte span{display:flex;gap:8px;margin-top:4px}
.mmc-coucou-oui,.mmc-coucou-non{flex:1;min-height:44px;border-radius:999px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
.mmc-coucou-oui{border:0;background:#FF2E9A;color:#fff}
.mmc-coucou-non{border:1px solid rgba(255,255,255,.25);background:none;color:#FFF4E6}
.mmc-coucou-fait{position:fixed;left:50%;bottom:calc(110px + env(safe-area-inset-bottom));z-index:70;transform:translateX(-50%);margin:0;padding:10px 16px;border-radius:14px;background:rgba(20,6,14,.95);color:#fff;font-size:14px}
@keyframes mmc-coucou-arrive{from{opacity:0;transform:translate(-50%,20px) scale(.7)}}
.mmc-fig{position:absolute;transform:translateX(-50%);padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mmc-halo{position:absolute;left:50%;bottom:-8%;width:170%;aspect-ratio:1;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle,rgba(246,181,75,.5) 0%,rgba(255,46,154,.2) 38%,rgba(255,46,154,0) 68%);animation:mmc-brille 3.2s ease-in-out infinite;pointer-events:none;z-index:-1}
@keyframes mmc-brille{0%,100%{opacity:.5;transform:translateX(-50%) scale(.94)}50%{opacity:1;transform:translateX(-50%) scale(1.04)}}
.mmc-fig.brille{isolation:isolate}
.mmc-double{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:62px;border:0;border-radius:999px;background:linear-gradient(135deg,#ff4fb0,#ff2e9a 60%);color:#fff;font:inherit;font-weight:800;font-size:21px;letter-spacing:-.02em;box-shadow:0 10px 28px rgba(255,46,154,.38),inset 0 1px 0 rgba(255,255,255,.3);cursor:pointer;-webkit-tap-highlight-color:transparent}
.mmc-double:active{transform:scale(.97)}
.mmc-double-pastille{position:absolute;top:-9px;right:16px;padding:3px 9px;border-radius:999px;background:#f5a23a;color:#2a1500;font-style:normal;font-weight:800;font-size:11.5px;letter-spacing:0;box-shadow:0 4px 12px rgba(245,162,58,.5);animation:mmc-pulse 1.8s ease-in-out infinite}
@keyframes mmc-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.mmc-tuiles{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}
.mmc-tuiles .mmc-gros-bouton{min-height:58px;padding:5px 3px;gap:3px;font-size:11px;font-weight:700;line-height:1.1}
.mmc-tuiles .mmc-gros-bouton span{font-size:17px;line-height:1}
@media (prefers-reduced-motion: reduce){.mmc-halo,.mmc-double-pastille{animation:none}}
.mmc-fig img{display:block;height:100%;width:auto;max-width:none;transform-origin:50% 100%;animation:mmc-souffle 4.5s ease-in-out infinite;user-select:none;-webkit-user-drag:none}
.mmc-fig[data-saute="1"] img{animation:mmc-saut .5s ease-out,mmc-souffle 4.5s ease-in-out .5s infinite}
.mmc-fig[data-saute="0"] img{animation:mmc-saut2 .5s ease-out,mmc-souffle 4.5s ease-in-out .5s infinite}
@keyframes mmc-souffle{0%,100%{transform:scale(1,1)}50%{transform:scale(1.006,1.012)}}
@keyframes mmc-saut{0%,100%{transform:translateY(0)}35%{transform:translateY(-7%) rotate(-2deg)}70%{transform:translateY(0) scale(1.02,.97)}}
@keyframes mmc-saut2{0%,100%{transform:translateY(0)}35%{transform:translateY(-7%) rotate(2deg)}70%{transform:translateY(0) scale(1.02,.97)}}
.moment-soir .mmc-fig img{filter:sepia(.12) saturate(1.06) brightness(.97)}
.moment-nuit .mmc-fig img{filter:brightness(.8) saturate(.85) sepia(.1)}
.mmc-fig-jour{position:relative;display:block;height:100%;transform-origin:50% 100%;animation:mmc-souffle 4.5s ease-in-out infinite}
.mmc-fig[data-saute="1"] .mmc-fig-jour{animation:mmc-saut .5s ease-out,mmc-souffle 4.5s ease-in-out .5s infinite}
.mmc-fig[data-saute="0"] .mmc-fig-jour{animation:mmc-saut2 .5s ease-out,mmc-souffle 4.5s ease-in-out .5s infinite}
.mmc-fig .mmc-fig-jour img{position:absolute;inset:0;width:100%;height:100%;animation:none}
.mmc-fig .mmc-fig-jour img.mmc-fig-tete{right:auto;bottom:auto}
.mmc-reponses,.mmc-repondre{grid-column:1;display:flex;flex-direction:column;gap:6px;margin-top:4px}
.mmc-reponses span{font-size:14px;color:#F3DCE6}
.mmc-reponses strong{color:#FFF4E6}
.mmc-repondre small{font-size:13px;color:#c6a6bd}
.mmc-champ-reponse{padding:10px 12px;border:1px solid #5a3352;border-radius:12px;background:#1d0a1b;color:#FFF4E6;font:inherit;font-size:16px}
.mmc-erreur-q{color:#ffb4a8!important}
.mmc-bulle .mmc-action[aria-pressed="true"]{background:#f2be6a}
.mmc-visite{min-height:100svh;background:#17100c}
.mmc-ferme{min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font-size:16px;line-height:1.5}
.mmc-ferme a{color:#f2be6a;font-weight:800;text-decoration:none}
.mmc-chez-soi{position:fixed;left:50%;top:calc(76px + env(safe-area-inset-top));transform:translateX(-50%);margin:0;padding:8px 14px;border-radius:999px;background:rgba(20,10,14,.72);font-size:13.5px;white-space:nowrap}
.mmc-mes-cadeaux{align-self:center;padding:2px 10px;color:#c9b29c;font-size:12.5px}
.mmc-table{position:absolute;display:flex;align-items:flex-end;justify-content:center;gap:6%;pointer-events:none}
.mmc-cadeau.tombe{animation:mmc-tombe .9s cubic-bezier(.3,.7,.4,1.2) both,mmc-paquet 2.6s ease-in-out .9s infinite}
@keyframes mmc-tombe{0%{transform:translateY(-220%) scale(.6) rotate(-20deg);opacity:0}55%{transform:translateY(0) scale(1.15,.85);opacity:1}75%{transform:translateY(-12%) scale(.95,1.05)}100%{transform:none}}
.mmc-cadeau{pointer-events:auto;padding:0;border:0;background:none;cursor:pointer;font-size:clamp(14px,5vh,40px);line-height:1;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45));-webkit-tap-highlight-color:transparent}
.mmc-cadeau.emballe{animation:mmc-paquet 2.6s ease-in-out infinite}
@keyframes mmc-paquet{0%,80%,100%{transform:none}86%{transform:rotate(-8deg)}92%{transform:rotate(7deg)}}
.mmc-fait{position:absolute;z-index:9;left:50%;top:12px;transform:translateX(-50%);margin:0;width:max-content;max-width:calc(100% - 32px);padding:9px 16px;border-radius:999px;background:rgba(69,212,131,.92);color:#10261a;font-weight:900;font-size:15px;text-align:center;pointer-events:none;animation:mmc-arrivee .3s ease-out}
.mmc-objet{-webkit-touch-callout:none;user-select:none}
.mmc-indice{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;width:max-content;max-width:calc(100% - 32px);padding:8px 14px;border-radius:18px;background:rgba(30,16,8,.75);text-align:center;pointer-events:none;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.mmc-indice span{font-size:14px;line-height:1.4;color:#F3DCE6}
.mmc-indice b{font-size:12.5px;font-weight:800;white-space:nowrap;animation:mmc-indice 2.4s ease-in-out infinite}
@keyframes mmc-indice{0%,100%{opacity:.75}50%{opacity:1}}
.mmc-bulle{position:absolute;z-index:9;left:10px;right:10px;bottom:10px;display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:12px 14px;border-radius:18px;background:rgba(28,16,9,.93);box-shadow:0 10px 30px rgba(0,0,0,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);line-height:1.4;animation:mmc-bulle .25s ease-out}
.mmc-bulle b{font-size:15px}
.mmc-bulle span{grid-column:1;font-size:14px;color:#F3DCE6}
.mmc-bulle button{grid-row:1/3;grid-column:2;align-self:start;width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#FFF4E6;cursor:pointer}
@keyframes mmc-bulle{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.mmc-bulle .mmc-actions{grid-column:1;display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
.mmc-bulle .mmc-action{display:inline-flex;align-items:center;padding:8px 13px;border-radius:14px;background:#fff8ee;color:#2b1b12;font-weight:900;font-size:14px;text-decoration:none}
.mmc-objet{position:absolute;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .35s ease,filter .35s ease}
.mmc-objet img{user-select:none;-webkit-user-drag:none}
.mmc-objet.vise{transform:scale(1.1);filter:drop-shadow(0 0 12px rgba(255,214,150,.95));z-index:2}
.mmc-photo img{position:absolute;left:9%;top:9%;width:82%;height:82%;object-fit:cover;border-radius:2px;box-shadow:0 1px 4px rgba(0,0,0,.5)}
.mmc-tele img{position:absolute;left:6%;top:7%;width:88%;height:86%;object-fit:cover;border-radius:3px;opacity:.93}
.mmc-ecran{position:absolute;z-index:3;background:#000;border-radius:3px;overflow:hidden;box-shadow:0 0 18px rgba(140,190,255,.35)}
.mmc-ecran iframe{width:100%;height:100%;border:0;display:block}
.mmc-tele .mmc-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:30%;aspect-ratio:1;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;display:grid;place-items:center;font-style:normal;font-size:clamp(9px,2.4vh,18px)}
.mmc-platine .mmc-disque{position:absolute;left:8%;top:6%;width:62%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#e8a33c 0 11%,#151012 12% 30%,#231a1d 31% 33%,#151012 34% 100%);box-shadow:0 2px 6px rgba(0,0,0,.5);animation:mmc-tourne 3.2s linear infinite}
.mmc-platine img,.mmc-platine .mmc-emoji{position:absolute;right:2%;bottom:4%;width:44%;aspect-ratio:1;object-fit:cover;border-radius:2px;box-shadow:0 2px 6px rgba(0,0,0,.55)}
@keyframes mmc-tourne{to{transform:rotate(360deg)}}
.mmc-rayon{position:absolute;display:flex;flex-wrap:wrap-reverse;align-content:flex-start;justify-content:center;gap:4% 3%;padding:2%;box-sizing:border-box;pointer-events:none}
.mmc-rayon .mmc-objet{position:relative;pointer-events:auto;height:42%;aspect-ratio:3/4}
.mmc-carte-objet{display:grid;place-items:center;border-radius:4px;background:rgba(255,246,234,.94);box-shadow:0 2px 5px rgba(0,0,0,.45)}
.mmc-carte-objet.imagee{background:#1a0f14}
.mmc-carte-objet img{width:100%;height:100%;object-fit:cover;border-radius:4px}
.mmc-emoji{display:grid;place-items:center;font-size:clamp(10px,3.2vh,24px);line-height:1}
.mmc-platine .mmc-emoji{background:rgba(255,246,234,.94)}
.moment-soir .mmc-objet img{filter:sepia(.14) saturate(1.04) brightness(.97)}
.moment-nuit .mmc-objet img{filter:brightness(.72) saturate(.85)}
.mmc-arrivee{position:absolute;z-index:6;left:50%;top:12px;transform:translateX(-50%);margin:0;width:max-content;max-width:calc(100% - 32px);padding:9px 16px;border-radius:999px;background:rgba(20,10,14,.78);font-weight:900;font-size:15px;text-align:center;pointer-events:none;animation:mmc-arrivee .35s ease-out;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
@keyframes mmc-arrivee{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}
.mmc-grand{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;background:rgba(10,5,8,.92);cursor:zoom-out}
.mmc-grand img{max-width:100%;max-height:78svh;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.mmc-grand p{margin:0;font-size:14px;color:#F3DCE6}
.mmc-grand button{position:absolute;top:calc(14px + env(safe-area-inset-top));right:14px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#FFF4E6;font-size:16px;cursor:pointer}
.mmc-erreur-grande{margin:24px 16px;font-size:16px;line-height:1.45}
.mmc-sans-piece{margin:24px 16px;display:grid;gap:14px;justify-items:center;text-align:center;font-size:16px}
.mmc-choisir{min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#ff2e9a;color:#fff;font:inherit;font-weight:800;cursor:pointer}
.mmc-choix{position:fixed;inset:0;z-index:60;overflow-y:auto;padding:calc(16px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));background:#140b10;color:#FFF4E6}
.mmc-choix header{display:flex;justify-content:space-between;align-items:center;gap:10px}
.mmc-choix h2{margin:0;font-size:24px}
.mmc-fermer{width:38px;height:38px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FFF4E6;font-size:16px;cursor:pointer}
.mmc-sous{margin:6px 0 14px;color:#CDB4C0;font-size:14.5px;line-height:1.45}
.mmc-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}
/* (l'audit du 2/12 : « une seule pièce par écran, 9 écrans à faire défiler » — deux colonnes sur un téléphone) */
@media (max-width:600px){.mmc-grille{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mmc-carte b{font-size:14px}.mmc-carte small{font-size:12px}}
.mmc-carte{display:flex;flex-direction:column;gap:3px;padding:0 0 10px;border:0;border-radius:18px;overflow:hidden;background:#22141b;color:#FFF4E6;text-align:left;cursor:pointer}
.mmc-carte.attente{height:200px;background:linear-gradient(110deg,#22141b 30%,#2d1a23 50%,#22141b 70%);background-size:200% 100%;animation:mmc-attente 1.4s linear infinite}
.mmc-carte.sienne{box-shadow:0 0 0 2px #FF2E9A}
.mmc-carte b{padding:0 12px;font-size:16px}
.mmc-carte small{padding:0 12px;color:#CDB4C0;font-size:13px}
.mmc-vignette{position:relative;display:block;aspect-ratio:3/4;margin-bottom:6px;background-size:cover;background-position:center}
.mmc-vignette img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mmc-apercu{position:fixed;inset:0;z-index:61;display:flex;flex-direction:column;background:#0d070a}
.mmc-apercu-image{position:relative;flex:1;min-height:0;overflow:hidden}
.mmc-apercu-image img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%;user-select:none;-webkit-user-drag:none}
.mmc-apercu-bas{display:flex;flex-direction:column;gap:6px;padding:14px 16px calc(16px + env(safe-area-inset-bottom));background:#140b10}
.mmc-apercu-bas b{font-size:18px}
.mmc-apercu-bas small{color:#CDB4C0;font-size:13.5px}
.mmc-gestes{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.mmc-oui,.mmc-non{padding:12px 18px;border-radius:999px;border:0;font-weight:900;font-size:15px;cursor:pointer}
.mmc-oui{background:#FF2E9A;color:#fff;box-shadow:0 8px 20px -8px rgba(255,46,154,.9)}
.mmc-oui:disabled{opacity:.7;cursor:default}
.mmc-non{background:rgba(255,255,255,.1);color:#FFF4E6}
.mmc-erreur{color:#FFB4A9 !important}
@media (prefers-reduced-motion: reduce){.mmc-fig img,.mmc-fig-jour,.mmc-indice,.mmc-scene.attente,.mmc-accueil,.mmc-carte.attente,.mmc-platine .mmc-disque,.mmc-arrivee,.mmc-cadeau.emballe,.mmc-cadeau.tombe{animation:none!important}.mmc-objet{transition:none}}
`;
