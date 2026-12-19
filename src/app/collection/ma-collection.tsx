"use client";

/**
 * 🎭 L'ÉCRAN DE CLIKME (`/collection`) — en ONGLETS depuis le 5 novembre 2026 ; RESSERRÉ SUR LE MÈME le 7 novembre 2026
 * (le patron : « le concept part un peu dans tous les sens » ; « la page album, on a du mal à voir à quoi elle sert » ;
 * « “où les gagner”, ce n'est pas clair du tout »). Une seule question pour chaque écran : est-ce qu'il aide à faire un
 * mème, ou donne une raison d'en envoyer un ? Le menu en bas, comme les applis de vidéos que tout le monde connaît
 * (l'étape 2, le même jour : « Découvrir » est arrivé) :
 *   🔥 DÉCOUVRIR — « Ma télé du jour » depuis le 19 novembre 2026 (`tele-du-jour.tsx`, le lot D1b de
 *      `docs/univers/decouvrir.md`) : les vidéos de ses passions, dans sa pièce ; avant, les mèmes du jour de sa ville en
 *      plein écran (`decouvrir.tsx`) et « Mon vœu » (`voeu.tsx`), retirés de l'onglet — l'appli s'ouvre là, une fois son
 *      premier mème fait ;
 *   📍 AUTOUR — les mèmes laissés dans la ville, sur une carte (`autour.tsx`) ; il a pris la place de 💬 RENCONTRES ;
 *   🎭 CRÉER, au milieu, en gros — sa figurine qui parle (`ma-figurine.tsx`) : ses looks, ses mèmes prêts, le duo ;
 *      depuis le 7 novembre 2026, « le studio et ses tiroirs » (sa figurine toujours en vue, deux onglets, son mème dans
 *      une feuille) ; « Ne perds jamais ta figurine » est un cadenas doré, ici, en haut à côté de son prénom ;
 *   📥 MES MÈMES — ce que ses mèmes deviennent : vus, les réponses en duo, ceux qu'il a reçus (`mes-memes.tsx`) ;
 *   🎙️ PROCHES — le talkie-walkie des figurines (`proches.tsx`, 8 novembre 2026) : leurs figurines, « Lui parler », la
 *      conversation en petite pièce de théâtre. Il a pris la place de « Moi » dans le menu ;
 *   🃏 MOI — sous son prénom, en haut : sa carte de personnage, la question du jour (`personnage.tsx`), sa figurine du
 *      mois, qui se mérite en 10 jours sur ClikMe (`figurine-du-mois.tsx`), ses réglages.
 * « Ce mois-ci » et l'album des commerçants sont partis de l'appli (les cartes de fidélité commencées restent sur la page
 * de chaque commerçant, `/f/<slug>`) ; ses figurines du mois sont devenues des LOOKS de son studio.
 * Chaque onglet a son adresse (`#decouvrir`, `#autour`, `#figurine`, `#memes`, `#proches`, `#personnage`), et les anciens liens
 * retombent sur le bon (`#creer` → « Créer », `#mois` → sa figurine du mois, dans « Moi », `#album` → « Mes mèmes »).
 * 📲 LE LOT 3 : l'appli sur l'écran d'accueil et ses notifications (`mon-telephone.tsx`) — `#installer` ouvre le geste
 * à faire (iPhone, après le rechargement avec son jeton) ; `#jour` (le mème du jour, parti le 23 novembre 2026) : « Créer ».
 * 📍 « AUTOUR » REMPLACE « RENCONTRES » DANS LE MENU (7 novembre 2026, à la demande du propriétaire) : les mèmes laissés
 * dans la ville, sur une carte (`autour.tsx`, `#autour`). PUIS « RENCONTRES » EST EFFACÉ (le même jour, sa réponse :
 * « effacer ») : l'épisode du jour, les personnages, les membres, les impressions, les cartes souvenirs. Ses anciennes
 * adresses (`#rencontre`, le lien d'un ami `?ami=`) ouvrent « Créer » ; sa figurine du mois est dans « Moi ».
 * Un onglet ne se charge qu'à sa première ouverture, puis il reste là. 🟢 Tant que la page est visible, elle dit au
 * serveur « il est là » toutes les minutes (« Là maintenant » chez ses proches, s'il le veut) et apprend ses messages non
 * lus (la pastille de « Proches »).
 */
import { BoutiqueEnPopup, BoutonBoutiqueRond } from "./boutique/popup";
import { useRetourFerme } from "./retour";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PHRASES_ACTIVITE } from "@/lib/direct/activite";
import { ActiviteEcran } from "./activite";
import { EVT_ANCRE, Feuille, OngletFigurine, STYLES_MA_FIGURINE } from "./ma-figurine";
import { STYLES_TROIS_RENDUS } from "./trois-rendus";
import { OngletVisible } from "./guide";
import { STYLES_PERSONNAGE } from "./personnage";
import { PageMoi, STYLES_PAGE_MOI } from "./page-moi";
import { BandeauHorsLigne } from "./hors-ligne";
import { ProtegerFigurine, RETROUVER_DEMANDE, STYLES_CONNAITRE } from "./connaitre";
import { STYLES_FIGURINE_DU_MOIS } from "./figurine-du-mois";
import { MesMemes, STYLES_MES_MEMES } from "./mes-memes";
import { TeleDuJourEcran } from "./tele-du-jour";
import { FilDecouvrir, STYLES_FIL } from "./fil-decouvrir";
import { FilVideos, useFilVideosPrecharge } from "./fil-videos-paresseux";
import { filVideosChoisi, prechargerFilVideos } from "./fil-videos-depart";
import { STYLES_FIL_VIDEOS } from "./fil-videos-styles";
import { STYLES_APERCU, useSuspendreApercus } from "./apercu-video";
import { PHRASES_FIL_VIDEOS } from "@/lib/direct/fil-videos";
import { STYLES_QUOI_DE_NEUF } from "./quoi-de-neuf";
import { STYLES_MES_REACTIONS } from "./mes-reactions";
import { STYLES_THEME_DU_JOUR } from "./theme-du-jour";
import { FeuilleInstaller, ProposerLesNotifications, STYLES_MON_TELEPHONE } from "./mon-telephone";
import { Autour, STYLES_AUTOUR } from "./autour";
import { Proches, STYLES_PROCHES } from "./proches";
import { STYLES_CHEZ_MOI } from "./chez-moi";
import { STYLES_MEME_POUR } from "./meme-pour";
import { MEMOIRE_ETAT, MEMOIRE_FIL, MEMOIRE_GROUPES, MEMOIRE_MAISON, MEMOIRE_PROCHES, MEMOIRE_SALONS, MEMOIRE_TELE, ecrireMemoire, lireMemoire, poserProprietaire, prechauffer } from "./memoire-locale";
import { HumeurDuMatin, STYLES_RITUEL, ouvrirConversation } from "./rituel";
import { useMaisonQuiSInstalle } from "./maison-catalogue";
import { STYLES_HUMEUR_REPONSE } from "./humeur-reponse";
import { STYLES_VIVANT } from "./conversation-vivante";
import { STYLES_ETAGERE } from "./etagere";
import { STYLES_TUTO, ecrireTuto, lireTuto } from "./tuto";
import { BienvenueTuto, STYLES_BIENVENUE } from "./bienvenue";
import { PremiersPas } from "./premiers-pas";
import { debloque, type EtatPremiersPas } from "@/lib/direct/premiers-pas";
import { OngletFigurines, STYLES_SCENE_DU_JOUR } from "./scene-du-jour";
import { FeuilleAmis } from "./feuille-amis";
import { MaFigurineImage, PorteFrappee, STYLES_TOC } from "./toc-toc";
import { PHRASES_AMIS } from "@/lib/direct/amis";
import { STYLES_PHOTO_COMMENTEE, PhotosPourTous } from "./photo-commentee/fil-photos";
import { STYLES_CONVERSATION_PHOTO } from "./photo-commentee/conversation-photo";
import { STYLES_MA_PHOTO_DU_MOMENT } from "./photo-commentee/ma-photo-du-moment";
import { STYLES_SANS_PHOTO } from "./photo-commentee/sans-photo";
import { STYLES_EXTRAIT } from "./photo-commentee/video-du-jour";
import { STYLES_AMI } from "./photo-commentee/ami-en-scene";
import { STYLES_RENCONTRE, STYLES_RENCONTRE_ASSISE } from "./photo-commentee/rencontre-assise";
import { BienvenueDemo, DemoPasChargee } from "./bienvenue-demo";
import { DemoPablito } from "./demo-pablito";
import { DEMO_PHOTO_A_L_ARRIVEE, type CleDemoPablito } from "@/lib/direct/demo-pablito";
import { BienvenueSelonPablito, STYLES_BIENVENUE_CHEZ } from "./bienvenue-chez";
import { BIENVENUE_CHEZ_PABLITO } from "@/lib/direct/bienvenue";
import { MaMaison, STYLES_MA_MAISON } from "./ma-maison";
import { MesGroupes, enAttenteDe, type MesGroupesVue } from "./mes-groupes";
import { ID_BANDE_AMIS, MEMOIRE_INVITATION, mesGroupesCompletIci } from "@/lib/direct/mes-bandes";
import { capterLaProposition, instantane, lierSiBesoin, lireInstantane, ouvrirInstallation } from "@/lib/direct/appli-collection";
import type { EtatMaFigurine } from "@/lib/direct/ma-figurine";

/** Le menu du bas : cinq boutons, « Créer » au milieu ; « Proches » a pris la place de « Moi » (8 novembre 2026). */
const MENU = [
  { cle: "decouvrir", nom: "Découvrir" },
  { cle: "autour", nom: "Autour" },
  { cle: "figurine", nom: "Créer" },
  { cle: "memes", nom: "Mes mèmes" },
  { cle: "proches", nom: "Proches" },
] as const;
type Onglet = (typeof MENU)[number]["cle"] | "maison" | "groupes" | "figurines";
/**
 * 🏡 LE MENU DE DEMAIN (l'interrupteur « Univers pour tous » allumé, `lib/direct/univers-pour-tous.ts`), À TROIS :
 * Découvrir · CHEZ MOI au milieu · Autour (le propriétaire, le 13 novembre 2026 : « l'application devrait tourner autour
 * d'une nouvelle façon de communiquer avec son entourage proche ou inconnu, donc le bouton central devrait être “chez
 * moi” » ; la maquette validée le même jour). « Chez moi » (`chez-moi.tsx`) : mon univers en haut, mes conversations
 * dessous ; c'est l'onglet « Proches » d'avant (ses adresses, `#proches`, ses notifications), rhabillé. « Créer » a quitté
 * le menu : « ＋ Nouveau › Créer un mème » et « Moi » y mènent (`#creer`, `#figurine`) ; « Mes mèmes » est dans « Moi ».
 *
 * 🏠 PUIS À QUATRE, le 14 novembre 2026 (le propriétaire : « mon univers est difficilement accessible sur l'appli, ça
 * mérite peut-être son onglet direct ») : Découvrir · MESSAGES (l'onglet « Chez moi » d'avant, sans la fenêtre sur mon
 * univers : mes conversations, `#proches`) · MA MAISON (`ma-maison.tsx`, `#maison` : mon univers en entier, mon étagère ;
 * sa figurine sur le bouton) · Autour. L'appli s'ouvre toujours sur « Messages » (la découverte des cadeaux et des
 * visites s'y joue, en arrivant).
 */
/*
 * 👥 PUIS « MES GROUPES » À LA PLACE D'« AUTOUR » (26 novembre 2026, le lot G1 de `docs/univers/mes-groupes.md`) :
 * Découvrir · MES GROUPES · Messages · Ma maison. Découvrir, c'est rencontrer par hasard, tout de suite ; Mes groupes,
 * c'est retrouver, à une heure. « Autour » est une tuile 📍 de Ma maison : son écran et son adresse (`#autour`) restent,
 * et « Ma maison » reste allumé dans le menu quand on y est.
 * 🪑 (8 décembre 2026, `docs/univers/mes-bandes.md`) l'onglet s'appelle « Mes bandes » ; son adresse reste `#groupes`.
 */
/*
 * 🎭 PUIS À CINQ, le 9 décembre 2026 (`docs/univers/scene-du-jour.md`) : Découvrir · FIGURINES · Mes bandes · Messages ·
 * Ma maison. « Figurines » (`#figurines`) : sa scène du jour et celles de ses amis, puis les vidéos des figurines. Il se
 * montre avec l'humeur (`DEBLOCAGE.sceneDuJour`, jour 2) ; avant, le menu reste à quatre.
 */
/*
 * 🧭 PUIS À QUATRE, le 12 décembre 2026 (`docs/univers/menu-a-4.md`, maquette validée) : Découvrir · Figurines ·
 * Mes bandes · Ma maison. « Messages » quitte le menu : ses conversations (le même écran, `proches.tsx`, `#proches`,
 * `?parler=<clé>`) s'ouvrent par 💬 en haut de chaque onglet, à côté de 🛎️, avec la pastille des non-lus.
 */
const MENU_UNIVERS = [
  { cle: "decouvrir", nom: "Découvrir" },
  { cle: "figurines", nom: "Mini-moi" },
  { cle: "groupes", nom: "Mes bandes" },
  { cle: "maison", nom: "Ma maison" },
] as const;
/**
 * Les vues : les onglets du menu, et « Moi » (sous son prénom, en haut) ; 🎞️ (lot F1, 23 novembre 2026) « Tous les
 * salons » (`#salons`) : l'ancienne page de Découvrir — ma télé du jour, les salons par passion —, derrière le fil.
 */
type Vue = Onglet | "personnage" | "salons";
/** Les adresses qui mènent à une vue (et, pour certaines, à un endroit dedans). */
const ALIAS: Record<string, Vue> = {
  decouvrir: "decouvrir",
  // (🎞️ lot F1 : l'ancienne page de Découvrir, derrière « Tous les salons »)
  salons: "salons",
  "tous-les-salons": "salons",
  autour: "autour",
  "autour-de-moi": "autour",
  // (👥 lot G1, 26 novembre 2026)
  groupes: "groupes",
  "mes-groupes": "groupes",
  // (🎭 la scène du jour, 9 décembre 2026)
  figurines: "figurines",
  scene: "figurines",
  scenes: "figurines",
  moi: "personnage",
  figurine: "figurine",
  creer: "figurine",
  // (🔥 l'ancien lien du mème du jour — parti le 23 novembre 2026 — et des notifications déjà reçues : « Créer »)
  jour: "figurine",
  // (✨ « Mon vœu », sa mission et ses réponses du soir sont partis le 19 novembre 2026 : leurs anciens liens ouvrent
  // ma télé du jour — depuis le lot F1, derrière « Tous les salons »)
  voeu: "salons",
  mission: "salons",
  reponses: "salons",
  // (⚡ ses réactions, en haut de « Créer » : là où l'app installée pourra s'ouvrir)
  reactions: "figurine",
  personnage: "personnage",
  // (« Rencontres » est effacé : ses anciens liens ouvrent « Créer »)
  rencontre: "figurine",
  rencontres: "figurine",
  // (sa figurine du mois : dans « Moi », sous sa carte)
  mois: "personnage",
  edition: "personnage",
  "ou-gagner": "personnage",
  memes: "memes",
  album: "memes",
  // (🎙️ le talkie-walkie : la notification « Léa t'a parlé ! » et le lien d'un proche y mènent)
  proches: "proches",
  parler: "proches",
  // (🏠 « Ma maison », son onglet depuis le 14 novembre 2026)
  maison: "maison",
  "ma-maison": "maison",
  presence: "personnage",
};

/**
 * (`maison` : « Ma maison » du catalogue, et l'inscription « Choisis ta pièce » ; `salon` : les conversations dans le salon
 * du duo — les interrupteurs, tels que le serveur les donne, `interrupteurs-serveur.ts`)
 */

/** 🎬 (lot AM3) L'invitation d'un ami, ouverte avant d'avoir sa figurine : elle suit l'inscription dans l'adresse (la
 *  mémoire du téléphone se perd si le lien s'ouvre dans WhatsApp et l'inscription finit dans Safari). */
function versLaFigurine(): string {
  let id = "";
  try {
    id = new URL(window.location.href).searchParams.get("bande-amis") || window.localStorage.getItem(MEMOIRE_INVITATION) || "";
  } catch {
    /* rien */
  }
  return ID_BANDE_AMIS.test(id) ? `/univers/figurine?invite=${id}` : "/univers/figurine";
}

export function MaCollection({ villes = [], qui = "", univers = false, maison = false, salon = false, photos = false, premiersPas = null, premiersPasAllume = false }: { villes?: { slug: string; nom: string }[]; qui?: string; univers?: boolean; maison?: boolean; salon?: boolean; /** 📷 (lot PC15) la photo commentée pour tous, telle que le serveur la donne */ photos?: boolean; premiersPas?: EtatPremiersPas | null; premiersPasAllume?: boolean }) {
  // ⚡ (21 novembre 2026) ce que ce téléphone garde de ses écrans, rangé sous son compte — posé avant que les onglets
  // ne lisent leur mémoire (leurs effets passent avant ceux de cette page)
  if (typeof window !== "undefined") poserProprietaire(qui);
  // ⚡ (lot FV5, « un écran vide pendant 7 ou 8 secondes ») l'appli s'ouvre sur Découvrir : son fil part dès ce premier
  // affichage, sans attendre que l'onglet se monte (une seule fois)
  if (typeof window !== "undefined" && qui && /^(#decouvrir)?$/.test(window.location.hash) && filVideosChoisi()) prechargerFilVideos();
  const [etat, setEtat] = useState<EtatMaFigurine | null>(null);
  const [charge, setCharge] = useState(false);
  const [vue, setVue] = useState<Vue>("figurine");
  // 🧭 (30 novembre 2026, le propriétaire : « quand j'arrive sur Découvrir, plusieurs écrans se superposent une seconde »)
  // tant que l'appli n'a pas choisi où elle s'ouvre (son adresse, sinon sa figurine lue), aucun onglet ne se montre : avant,
  // « Créer » passait le temps d'un éclair, puis Découvrir
  const [decide, setDecide] = useState(false);
  const [ouverts, setOuverts] = useState<Set<Vue>>(() => new Set(["figurine"]));
  // 🎞️ (lot FV4, 29 novembre 2026) le fil des vidéos du jour, pour tous ; `?fil=pieces` remet le fil « de pièce en
  // pièce » sur ce téléphone (lu après le premier rendu : rien ne s'affiche dans Découvrir d'ici là, pas même un instant
  // l'autre fil)
  const [filVideos, setFilVideos] = useState<boolean | null>(null);
  useEffect(() => {
    const oui = filVideosChoisi();
    void Promise.resolve().then(() => setFilVideos(oui));
  }, []);
  // ⚡ (audit du 18 déc. 2026) le code du fil des vidéos, téléchargé à part, dans un temps mort après le premier affichage
  useFilVideosPrecharge(filVideos === true);
  // 🔒 « NE PERDS JAMAIS TA FIGURINE » (7 novembre 2026, l'avis d'un ami) : une ligne de la page sous son prénom (le cadenas doré du haut, parti le 26 novembre 2026),
  // tant que son adresse ne la protège pas ; il ouvre une feuille (null : jamais ouverte, rien n'y est encore monté)
  const [proteger, setProteger] = useState<boolean | null>(null);
  // 🧭 (l'audit du 28/11) sa maison s'installe (sa première pièce, « Qui peut venir ») : l'humeur attend son tour
  const maisonSInstalle = useMaisonQuiSInstalle();
  // 🎙️ ses messages non lus (la pastille de « Proches »)
  const [nonLus, setNonLus] = useState(0);
  // 🎁🚪 (« Chez moi ») ses cadeaux et ses visites à découvrir, en plus de ses messages (la pastille du bouton du milieu)
  const [nouveautes, setNouveautes] = useState(0);
  // 👥 (« Mes groupes ») les invitations devant la télé d'un proche et les demandes de proche qui attendent un geste
  const [attenteGroupes, setAttenteGroupes] = useState(0);
  // 🛎️ (discussions des vidéos, lot A4) la cloche : combien de discussions ont du nouveau (un vrai nombre)
  const [cloche, setCloche] = useState(0);
  // 🪟 (30 novembre 2026) Activité, en fenêtre par-dessus l'appli
  const [activite, setActivite] = useState(false);
  // 👯 (lot AM1, 17 décembre 2026) la feuille « Amis » : inviter, ajouter, à côté de moi — en haut de chaque onglet
  const [amis, setAmis] = useState(false);
  const fermerActivite = useCallback(() => setActivite(false), []);
  // (⬅️ S4 : « Retour » ferme Activité)
  useRetourFerme(activite, fermerActivite);
  const activiteVue = useCallback(() => setCloche(0), []);
  // (stable : la fabrication rappelle le serveur dans un effet qui en dépend)
  const poserEtat = useCallback((e: EtatMaFigurine) => setEtat(e), []);
  // 👋 LA BIENVENUE (`tuto.tsx`) : ce que ce téléphone a déjà vu (lu dans le navigateur, montré une fois la page chargée)
  const [souvenir, setSouvenir] = useState(lireTuto);
  const retenir = useCallback((m: (s: ReturnType<typeof lireTuto>) => ReturnType<typeof lireTuto>) => {
    setSouvenir((s) => {
      const n = m(s);
      ecrireTuto(n);
      return n;
    });
  }, []);

  useEffect(() => {
    let fini = false;
    // 📲 (Android : la proposition d'installer arrive quand le téléphone le décide ; on la garde pour le bon moment.
    // iPhone : l'appli posée s'ouvre pour la première fois avec son jeton, qui lui rend SA figurine.)
    capterLaProposition();
    void lierSiBesoin();
    // ⚡ (15 novembre 2026, « très très long à charger ») ce qu'il voyait la dernière fois, tout de suite — la réponse
    // du serveur le remplace dès qu'elle arrive (`memoire-locale.ts`)
    let recu = false;
    const deja = lireMemoire<EtatMaFigurine>(MEMOIRE_ETAT);
    if (deja)
      void Promise.resolve().then(() => {
        if (fini || recu) return;
        setEtat(deja);
        setCharge(true);
      });
    fetch("/api/direct/ma-figurine", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { etat?: EtatMaFigurine }) => {
        recu = true;
        if (fini) return;
        setEtat(j.etat ?? null);
        setCharge(true);
        ecrireMemoire(MEMOIRE_ETAT, j.etat ?? null);
      })
      .catch(() => {
        if (fini) return;
        setCharge(true);
      });
    return () => {
      fini = true;
    };
  }, []);

  /**
   * Ouvre une vue ; `ancre` : un endroit dedans (« creer », « mois »). `pousser` : un geste de lui (le menu, un lien
   * de la page) — une page de plus dans l'historique : « Retour » le ramène à l'onglet d'avant, au lieu de quitter
   * ClikMe (9 novembre 2026 : « quand je reviens en arrière, je me retrouve sur la page d'accueil clikme.fr »).
   */
  const aller = useCallback((v: Vue, ancre?: string, garderDefilement = false, pousser = false) => {
    setVue(v);
    setDecide(true);
    setOuverts((o) => (o.has(v) ? o : new Set([...o, v])));
    try {
      const adresse = `${window.location.pathname}${window.location.search}#${ancre ?? v}`;
      if (pousser && window.location.hash !== `#${ancre ?? v}`) window.history.pushState(null, "", adresse);
      else window.history.replaceState(null, "", adresse);
    } catch {
      /* rien */
    }
    // (l'onglet suit : « #reactions » ouvre ses réactions, dans le studio)
    window.dispatchEvent(new CustomEvent<string>(EVT_ANCRE, { detail: ancre ?? v }));
    // (un endroit dedans : il peut arriver un peu après, le temps que l'onglet se charge)
    let essais = 0;
    const defiler = () => {
      const el = ancre && ancre !== v ? document.getElementById(ancre) : null;
      if (el) return el.scrollIntoView({ behavior: "smooth", block: "start" });
      if (ancre && ancre !== v && ++essais < 12) return void window.setTimeout(defiler, 250);
      if (!garderDefilement && essais === 0) window.scrollTo({ top: 0 });
    };
    window.setTimeout(defiler, 60);
  }, []);
  const allerA = useCallback((o: string) => {
    const v = ALIAS[o];
    if (v) aller(v, o, false, true);
  }, [aller]);

  // ✨ L'APPLI S'OUVRE SUR « DÉCOUVRIR » (11 novembre 2026, « Mon vœu ») : sa mission du jour, son vœu — quand aucune
  // adresse ne mène ailleurs, et qu'il a déjà fait son premier mème (avant : « Créer », pour faire sa figurine, la voir
  // apparaître, et faire ce premier mème)
  const premiereArrivee = useRef(true);
  useEffect(() => {
    if (!charge || !premiereArrivee.current) return;
    premiereArrivee.current = false;
    const sansAdresse = !window.location.hash && !new URLSearchParams(window.location.search).get("ami");
    // 🎞️ (l'interrupteur « Univers pour tous » allumé) L'APPLI S'OUVRE SUR LE FIL DE DÉCOUVRIR (décision du propriétaire,
    // 25 novembre 2026 ; avant : « Messages ») — sauf pendant que sa figurine d'aujourd'hui se fabrique (rien n'est
    // touché), l'appli tout juste posée sur l'écran d'accueil : elle s'ouvre sur « Messages », qui propose les
    // notifications de ses proches (`ProposerLesNotifications`, une fois) ; et un nouveau venu, sans figurine encore :
    // « Messages » aussi, où la bienvenue l'accueille
    if (univers && sansAdresse && etat?.etape !== "fabrication") {
      const tel = lireInstantane(instantane());
      // (👀 S4, l'audit du 2 décembre 2026 : « après Passer, on atterrit sur Messages, sans bouton pour créer » — un
      // nouveau venu arrive aussi sur Découvrir : le fil se regarde sans figurine, la bienvenue passe devant)
      return aller(etat?.compte && tel.installee && !tel.plusTard && tel.notif === "a-demander" ? "proches" : "decouvrir");
    }
    if (etat?.etape === "prete" && etat.messages.length > 0 && sansAdresse) aller("decouvrir");
    // (🧭 rien ne mène ailleurs : « Créer », qui attendait derrière, se montre)
    setDecide(true);
  }, [charge, etat, aller, univers]);
  // (🧭 au cas où le serveur se tairait : au bout de quatre secondes, l'onglet du moment se montre quand même)
  useEffect(() => {
    const t = window.setTimeout(() => setDecide(true), 4000);
    return () => window.clearTimeout(t);
  }, []);

  const finirBienvenue = useCallback(() => retenir((s) => ({ ...s, bienvenue: true })), [retenir]);
  /** ✨ Faire sa figurine : l'atelier du nouveau style (l'univers), sinon « Créer » */
  const creerFigurine = useCallback(() => {
    finirBienvenue();
    if (univers) window.location.assign(versLaFigurine());
    else allerA("creer");
  }, [finirBienvenue, univers, allerA]);
  /** 🔑 « J'ai déjà une figurine » (14/12, marius, sur un nouveau téléphone) : « Retrouve ta figurine » s'ouvre tout de
   *  suite — sur la page du selfie (l'univers), sinon sur « Créer » — l'adresse e-mail, puis le code à six chiffres */
  const dejaUneFigurine = useCallback(() => {
    try {
      window.sessionStorage.setItem(RETROUVER_DEMANDE, "1");
    } catch {}
    finirBienvenue();
    if (univers) return window.location.assign(versLaFigurine());
    allerA("creer");
    window.dispatchEvent(new Event(RETROUVER_DEMANDE));
  }, [finirBienvenue, univers, allerA]);
  // 👋 REVOIR LA DÉMO DE LA BIENVENUE (`?demo=bienvenue`, depuis la page de l'essai du visage) : qui a déjà sa figurine la
  // revoit aussi — rien n'est retenu, rien ne change. (5 décembre 2026) `?demo=longue` : la version longue, mise de côté
  // « pour autre chose » quand l'intro de 40 s l'a remplacée. (🎬 18 décembre 2026, les trois démos courtes de Pablito,
  // `demo-pablito.tsx` : `?demo=photo|ange|figurine` ; `?demo=bienvenue` est la démo de l'arrivée, donc la photo commentée ;
  // `?demo=intro` garde l'ancienne intro)
  const [revoirDemo, setRevoirDemo] = useState<false | "intro" | "longue" | CleDemoPablito>(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("demo");
    const v = q === "longue" || q === "intro" || q === "photo" || q === "ange" || q === "figurine" ? q : q === "bienvenue" ? (DEMO_PHOTO_A_L_ARRIVEE ? "photo" : "intro") : null;
    if (!v) return;
    const t = window.setTimeout(() => setRevoirDemo(v), 0);
    return () => window.clearTimeout(t);
  }, []);
  const fermerDemo = useCallback(() => {
    setRevoirDemo(false);
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("demo");
      window.history.replaceState(null, "", u.toString());
    } catch {
      /* rien */
    }
  }, []);

  // l'adresse décide de la vue (à l'arrivée, et quand un lien de la page change l'ancre)
  useEffect(() => {
    const lire = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      const v = ALIAS[h];
      // (🎞️ lot F1 : une vidéo à revoir — `?tele=<id>#decouvrir`, le lien d'une notification — s'ouvre dans ma télé du
      // jour, sur l'ancienne page de Découvrir)
      if (h === "decouvrir" && new URLSearchParams(window.location.search).get("tele")) aller("salons", "salons", false);
      else if (v) aller(v, h, false);
      // 📲 la page s'est rechargée avec son jeton, juste avant d'installer (iPhone) : le geste à faire
      else if (h === "installer") ouvrirInstallation();
      // le lien d'un ami (`?ami=<code>`, du temps de « Rencontres ») : « Créer »
      else if (new URLSearchParams(window.location.search).get("ami")) aller("figurine");
    };
    lire();
    window.addEventListener("hashchange", lire);
    return () => window.removeEventListener("hashchange", lire);
  }, [aller]);

  // 🎭 (9 décembre 2026) l'onglet « Figurines » : avec l'humeur (`DEBLOCAGE.sceneDuJour`, jour 2) ; avant, le menu est à trois
  const voitScenes = univers && debloque("sceneDuJour", premiersPas, premiersPasAllume);
  // (« Tous les salons » est dans Découvrir : son onglet reste allumé ; 📍 Autour, une tuile de Ma maison dans le menu
  // de l'univers : « Ma maison » reste allumé)
  // (🧭 menu à 4 : les conversations sont rangées avec Figurines, qui reste allumé quand on y est)
  const onglet = !decide ? null : vue === "salons" ? "decouvrir" : univers && vue === "autour" ? "maison" : univers && vue === "proches" ? (voitScenes ? "figurines" : null) : vue;
  const compte = charge ? Boolean(etat?.compte) : null;
  const prete = etat?.etape === "prete";

  // 🔥 (21 novembre 2026, « comme WhatsApp ») LES AUTRES ONGLETS SE PRÉPARENT EN DOUCE : une fois l'écran ouvert, ce que
  // montrent Découvrir, Messages et Ma maison est lu et gardé (`prechauffer`) — toucher un onglet montre tout de suite
  useEffect(() => {
    if (!compte || !prete) return;
    const t = window.setTimeout(() => {
      // (🎞️ lot FV5 : le fil de Découvrir est celui des vidéos — l'ancien ne se prépare plus que là où il est remis)
      if (!filVideosChoisi()) void prechauffer(MEMOIRE_FIL, "/api/direct/fil-decouvrir", (j) => j.fil);
      void prechauffer(MEMOIRE_TELE, "/api/direct/tele-du-jour", (j) => j.tele);
      void prechauffer(MEMOIRE_SALONS, "/api/direct/salons-ouverts?accueil=1", (j) => ({ cartes: j.cartes ?? [], vitrine: j.vitrine, age: j.age, maison: j.maison, invitations: j.invitations, demandes: j.demandes }));
      // (🐢 8 décembre 2026 : « mes-groupes 5 s » — Mes bandes ne montre plus ses groupes, demandes ni séances : on ne les
      // prépare que si le reste de Mes groupes est rallumé)
      if (univers && mesGroupesCompletIci()) void prechauffer(MEMOIRE_GROUPES, "/api/direct/mes-groupes", (j) => {
        const v = { invitations: Array.isArray(j.invitations) ? j.invitations : [], demandes: Array.isArray(j.demandes) ? j.demandes : [], seances: Array.isArray(j.seances) ? j.seances : [] } as MesGroupesVue;
        setAttenteGroupes(enAttenteDe(v));
        return v;
      });
      void prechauffer(MEMOIRE_PROCHES, "/api/direct/proches", (j) => (Array.isArray(j.proches) ? { proches: j.proches, presence: j.presence !== false, cle: j.cle ?? "" } : null));
      if (univers && maison) void prechauffer(MEMOIRE_MAISON, "/api/direct/ma-piece", (j) => j.maison);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [compte, prete, univers, maison]);

  // 🛎️ LA CLOCHE (lot A4) : en arrivant, en revenant sur la page, et toutes les cinq minutes
  useEffect(() => {
    if (!compte || !univers) return;
    let fini = false;
    const compter = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/direct/activite?compter=1", { cache: "no-store" })
        .then((r) => r.json())
        .then((j: { nouveau?: number }) => !fini && typeof j.nouveau === "number" && setCloche(j.nouveau))
        .catch(() => undefined);
    };
    compter();
    const t = window.setInterval(compter, 300_000);
    document.addEventListener("visibilitychange", compter);
    return () => {
      fini = true;
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", compter);
    };
  }, [compte, univers]);

  // 🟢 « LÀ MAINTENANT » : toutes les minutes, tant que la page est visible — et ses messages non lus
  useEffect(() => {
    if (!compte || !prete) return;
    let fini = false;
    const battre = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/direct/proches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "la" }) })
        .then((r) => r.json())
        .then((j: { nonLus?: number }) => !fini && typeof j.nonLus === "number" && setNonLus(j.nonLus))
        .catch(() => undefined);
    };
    battre();
    const t = window.setInterval(battre, 60_000);
    document.addEventListener("visibilitychange", battre);
    return () => {
      fini = true;
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", battre);
    };
  }, [compte, prete]);
  // 🎭 « Ton humeur » mène à l'onglet Figurines (la photo commentée depuis le lot PC16 : l'ancienne scène est effacée), et
  // l'ancienne feuille du matin reste fermée (`HumeurDuMatin`, `versScene`)
  const versLaScene = useMemo(() => (voitScenes ? () => aller("figurines", undefined, false, true) : undefined), [voitScenes, aller]);
  // ce qui attend dans chaque onglet (un point qui pulse)
  const pastilles: Partial<Record<Onglet, string>> = {
    ...(charge && !prete && etat?.etape !== "fabrication" ? { figurine: "!" } : {}),
    ...(attenteGroupes > 0 ? { groupes: attenteGroupes > 9 ? "9+" : String(attenteGroupes) } : {}),
    ...(nonLus + nouveautes > 0 ? { proches: nonLus + nouveautes > 9 ? "9+" : String(nonLus + nouveautes) } : {}),
  };
  // 💬 (menu à 4) la pastille des conversations, en haut : ses messages non lus, ses cadeaux et ses visites à découvrir
  const aLire = nonLus + nouveautes;

  // 👋 la bienvenue : à la toute première arrivée (pas encore de figurine, ni en fabrication), une fois sur ce téléphone
  const bienvenue = charge && Boolean(etat) && etat?.etape !== "prete" && etat?.etape !== "fabrication" && !souvenir.bienvenue;
  // (👀 S4 : Découvrir s'ouvre derrière la bienvenue — ses vidéos attendent qu'elle se ferme)
  useSuspendreApercus(bienvenue || Boolean(revoirDemo));
  // ✨ (S4) sans figurine, une bande sur chaque onglet (sauf « Créer », où l'on la fait déjà)
  const bandeCreer = compte === false && !bienvenue && decide && vue !== "figurine";
  return (
    // (👣 les premiers pas : ce que chaque écran peut montrer aujourd'hui — `premiers-pas.tsx`)
    <PremiersPas allume={premiersPasAllume} etat={premiersPas} compte={compte}>
      <MaFigurineImage.Provider value={prete ? (etat?.neutre ?? null) : null}>
      <PhotosPourTous.Provider value={photos}>
      <main className="mc" data-charge={charge ? "" : undefined}>
        {/* 📡 (l'audit du 28/11, lot 5b) pas de connexion : l'appli le dit */}
        <BandeauHorsLigne />
        <header className="mc-barre">
          {/* LE LOGO RAMÈNE AU FIL DE DÉCOUVRIR, l'accueil (26 novembre 2026 : la visite de Pablito, désuète, est partie) */}
          <button type="button" className="mc-logo" aria-label="ClikMe : l’accueil" onClick={() => aller("decouvrir", undefined, false, true)}>
            Clik<b>Me</b>
          </button>
          <span className="mc-droite">
            {/* 🛎️ ACTIVITÉ (lot A4) : la cloche, pas un cinquième onglet — elle ouvre une ligne par discussion */}
            {/* 🪟 (30 novembre 2026, le propriétaire : « je préférerais, comme pour les messages, une fenêtre ») elle s'ouvre
                par-dessus l'appli, sans changer de page ; l'ouvrir, c'est avoir vu (elle s'éteint) */}
            {/* 🛍️ (12/12) la boutique en un toucher, en pop-up — seulement quand la vente est ouverte */}
            {compte && univers && prete && <BoutonBoutiqueRond className="mc-cloche" />}
            {compte && univers && (
              <button type="button" className="mc-cloche" data-cloche aria-label={PHRASES_ACTIVITE.cloche(cloche)} aria-haspopup="dialog" onClick={() => setActivite(true)}>
                <span aria-hidden="true">🛎️</span>
                {cloche > 0 && <i data-cloche-nombre>{cloche > 9 ? "9+" : cloche}</i>}
              </button>
            )}
            {/* 👯 (lot AM1, 17 décembre 2026, le propriétaire : « il faut que partout on ait : Inviter des amis ou ajouter des
                amis ») : ma figurine propose d'inviter, d'ajouter, ou de montrer mon code à qui est à côté */}
            {compte && univers && prete && (
              <button type="button" className="mc-cloche mc-amis" data-amis aria-label={PHRASES_AMIS.boutonAria} aria-haspopup="dialog" onClick={() => setAmis(true)}>
                <span aria-hidden="true">👯</span>
              </button>
            )}
            {/* 💬 (menu à 4, 12 décembre 2026) VOS CONVERSATIONS : l'ancien onglet « Messages », à un toucher de chaque onglet */}
            {compte && univers && (
              <button
                type="button"
                className={`mc-cloche mc-bulles${vue === "proches" ? " pris" : ""}`}
                data-conversations
                aria-label={aLire > 0 ? `Vos conversations : ${aLire} nouveau${aLire > 1 ? "x" : ""}` : "Vos conversations"}
                aria-current={vue === "proches" ? "page" : undefined}
                onClick={() => aller("proches", undefined, false, true)}
              >
                <span aria-hidden="true">💬</span>
                {aLire > 0 && <i className="pulse" data-conversations-nombre>{aLire > 9 ? "9+" : aLire}</i>}
              </button>
            )}
            {/* 🃏 « MOI », SOUS SON PRÉNOM (8 novembre 2026 : « Proches » a pris sa place dans le menu) */}
            {compte ? (
              <button type="button" className={`mc-moi${vue === "personnage" ? " pris" : ""}`} aria-label="Moi : mon Mini-moi, mes réglages" aria-current={vue === "personnage" ? "page" : undefined} onClick={() => aller("personnage", undefined, false, true)}>
                {prete && etat?.neutre ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={etat.neutre} alt="" draggable={false} />
                ) : (
                  <span aria-hidden="true">🎭</span>
                )}
                {etat?.prenom || "Moi"}
              </button>
            ) : compte === false ? (
              // (👀 S4 : « 🎭 Ta figurine qui parle », qu'un visiteur ne comprenait pas, est devenu le bouton pour la faire)
              <button type="button" className="mc-moi mc-moi-creer" data-creer-haut onClick={creerFigurine}>
                {PHRASES_FIL_VIDEOS.creerFigurine}
              </button>
            ) : null}
          </span>
        </header>

        {/* ✊ (lot AM4) une figurine a frappé à ma porte : « Tope là » ou « Pas maintenant », à l'ouverture */}
        {compte && univers && prete && !bienvenue && <PorteFrappee onParler={(cle) => window.location.assign(`/collection?parler=${encodeURIComponent(cle)}#proches`)} />}
        {amis && typeof document !== "undefined" && createPortal(<FeuilleAmis figurine={etat?.neutre} onFermer={() => setAmis(false)} />, document.body)}
        {activite && typeof document !== "undefined" && createPortal(<ActiviteEcran fenetre={{ onFermer: fermerActivite, onLu: activiteVue }} />, document.body)}
        {/* (🧭 l'appli choisit où elle s'ouvre : trois points, rien d'autre) */}
        {!decide && (
          <div className="mc-ouverture" aria-hidden="true" data-ouverture>
            <i />
            <i />
            <i />
          </div>
        )}
        <div className="mc-onglets" data-indecis={decide ? undefined : ""}>
          {/* 🎭 CRÉER */}
          <section className="mc-onglet" id="o-figurine" hidden={vue !== "figurine"} aria-label="Créer">
            <OngletVisible.Provider value={vue === "figurine"}>
              <OngletFigurine etat={charge ? (etat ?? { total: 0, cadeaux: 0, etapes: [], etape: "photo", prenom: "", compte: false, commerces: [], messages: [] }) : null} villes={villes} onEtat={poserEtat} />
            </OngletVisible.Provider>
          </section>

          {/* 🎞️ DÉCOUVRIR, LE FIL DES VIDÉOS DU JOUR (lots FV1 à FV4, `fil-videos.tsx` ; pour tous depuis le 29 novembre
              2026) : on fait défiler les vidéos du jour, « Quoi de neuf ? » en haut, les séances de ses proches et un
              rendez-vous de Mes groupes entre les vidéos. Roue de secours, sur un téléphone : `?fil=pieces`, le fil « de
              pièce en pièce » (lot F1, `fil-decouvrir.tsx`). L'ancienne page des salons : seulement par les anciens liens,
              `#salons`. */}
          {ouverts.has("decouvrir") && (
            <section className="mc-onglet mc-fil" id="o-decouvrir" hidden={vue !== "decouvrir"} aria-label="Découvrir">
              <OngletVisible.Provider value={vue === "decouvrir"}>
                {filVideos === null ? null : filVideos ? (
                  <FilVideos onCreer={creerFigurine} sansCompte={!qui} />
                ) : (
                  <FilDecouvrir
                    onAutour={() => aller("autour", undefined, false, true)}
                    onConversation={(cle) => {
                      aller("proches", undefined, false, true);
                      ouvrirConversation(cle);
                    }}
                  />
                )}
              </OngletVisible.Provider>
            </section>
          )}
          {/* 🔥 TOUS LES SALONS : l'ancienne page de Découvrir (ma télé du jour, les salons par passion) */}
          {ouverts.has("salons") && (
            <section className="mc-onglet" id="o-salons" hidden={vue !== "salons"} aria-label="Tous les salons">
              <button type="button" className="mc-retour-fil" data-retour-fil onClick={() => aller("decouvrir", undefined, false, true)}>
                ‹ Le fil
              </button>
              <OngletVisible.Provider value={vue === "salons"}>
                <TeleDuJourEcran onglet />
              </OngletVisible.Provider>
            </section>
          )}

          {/* 🎭 FIGURINES : la photo commentée (`photo-commentee/fil-photos.tsx`, depuis le 17 décembre 2026) */}
          {ouverts.has("figurines") && (
            <section className="mc-onglet" id="o-figurines" hidden={vue !== "figurines"} aria-label="Mini-moi">
              <OngletVisible.Provider value={vue === "figurines"}>
                <OngletFigurines />
              </OngletVisible.Provider>
            </section>
          )}

          {/* 👥 MES GROUPES (lot G1, 26 novembre 2026) : retrouver ses proches, à une heure */}
          {ouverts.has("groupes") && (
            <section className="mc-onglet" id="o-groupes" hidden={vue !== "groupes"} aria-label="Mes bandes">
              <OngletVisible.Provider value={vue === "groupes"}>
                <MesGroupes onAttente={setAttenteGroupes} />
              </OngletVisible.Provider>
            </section>
          )}

          {/* 📍 AUTOUR DE MOI : la carte des mèmes de la ville (plein écran, sous la barre du haut et le menu) */}
          {ouverts.has("autour") && (
            <section className="mc-onglet mc-autour" id="o-autour" hidden={vue !== "autour"} aria-label="Autour de moi">
              <OngletVisible.Provider value={vue === "autour"}>
                <Autour allerA={allerA} />
              </OngletVisible.Provider>
            </section>
          )}

          {ouverts.has("personnage") && (
            <section className="mc-onglet" id="o-personnage" hidden={vue !== "personnage"} aria-label="Mon personnage">
              <OngletVisible.Provider value={vue === "personnage"}>
                {/* 🙂 LA PAGE SOUS SON PRÉNOM (refaite le 26 novembre 2026, `page-moi.tsx`) : sa figurine, ses réglages par thème */}
                <PageMoi etat={etat} univers={univers} maison={maison} onEtat={poserEtat} onProteger={() => setProteger(true)} allerA={allerA} />
              </OngletVisible.Provider>
            </section>
          )}

          {/* 🏠 MA MAISON (14 novembre 2026) : mon univers en entier, mon étagère */}
          {univers && ouverts.has("maison") && (
            <section className="mc-onglet" id="o-maison" hidden={vue !== "maison"} aria-label="Ma maison">
              <OngletVisible.Provider value={vue === "maison"}>
                <MaMaison actif={vue === "maison"} catalogue={maison} />
              </OngletVisible.Provider>
            </section>
          )}

          {/* 🎙️ PROCHES : le talkie-walkie des figurines */}
          {ouverts.has("proches") && (
            <section className="mc-onglet" id="o-proches" hidden={vue !== "proches"} aria-label="Proches">
              <OngletVisible.Provider value={vue === "proches"}>
                {/* 🔔 l'appli tout juste posée sur l'écran d'accueil : « Tes proches te parlent : je te préviens ? » (une fois) */}
                {compte && prete && <ProposerLesNotifications />}
                <Proches compte={compte} prete={prete} allerA={allerA} onNonLus={setNonLus} onNouveautes={setNouveautes} chezMoi={univers} salonPourTous={salon} />
              </OngletVisible.Provider>
            </section>
          )}

          {/* 📥 MES MÈMES */}
          {ouverts.has("memes") && (
            <section className="mc-onglet" id="o-memes" hidden={vue !== "memes"} aria-label="Mes mèmes">
              <OngletVisible.Provider value={vue === "memes"}>
                <MesMemes compte={compte} allerA={allerA} />
              </OngletVisible.Provider>
            </section>
          )}
        </div>

        {/* 🔒 son adresse protège sa figurine : un code suffit pour la retrouver sur un autre téléphone */}
        {prete && proteger !== null && (
          <Feuille ouverte={proteger} onFermer={() => setProteger(false)} titre="Ne perds jamais ton Mini-moi" className="mc-feuille-proteger">
            <ProtegerFigurine mode="proteger" protegee={etat?.protegee} onFait={(a) => setEtat((e) => (e ? { ...e, protegee: a } : e))} />
          </Feuille>
        )}

        {/* 📲 « Comment la mettre sur ton écran d'accueil » (ouverte par « Installer ») */}
        <FeuilleInstaller />

        {/* 🛍️🪟 (12/12) la boutique, par-dessus l'appli (raccourcis : ouvrirLaBoutique ; retour de Stripe : ?boutique=…) */}
        <BoutiqueEnPopup />

        {/* ☀️ LE RITUEL DU JOUR (lot R) : « Comment tu te sens aujourd'hui ? », à la première ouverture du jour — jamais
            par-dessus la bienvenue ou une autre feuille */}
        <HumeurDuMatin
          actif={Boolean(charge && compte && prete && !bienvenue && !proteger && !maisonSInstalle)}
          onRepondre={(cle) => {
            aller("proches", undefined, false, true);
            ouvrirConversation(cle);
          }}
          versScene={versLaScene}
        />
        {/* 👋 LA BIENVENUE (`bienvenue.tsx`, refaite pour l'univers le 13 novembre 2026) ; « Je crée ma figurine » : l'atelier
            du nouveau style, tout droit (l'interrupteur « Univers pour tous » allumé), sinon la page de sa figurine */}
        {/* (🏡 l'interrupteur `BIENVENUE_CHEZ_PABLITO` allumé : chez Pablito, dans l'univers adopté — sinon l'ancienne) */}
        {/* (👋 29 novembre 2026, l'audit UX lot 2 : la bienvenue est une démo muette de l'appli, `bienvenue-demo.tsx` — le fil,
            la vidéo à huit, les figurines entre elles, la fiche, l'envoi sur WhatsApp ; l'ancienne la remplace si elle ne
            peut pas se jouer. « J'ai déjà une figurine » : « Créer », « Retrouve ta figurine » ouvert) */}
        {bandeCreer && (
          <div className="mc-bande-creer">
            <button type="button" className="mc-bande-faire" data-bande-creer onClick={creerFigurine}>
              {PHRASES_FIL_VIDEOS.bandeCreer}
            </button>
            <button type="button" className="mc-bande-deja" data-bande-deja onClick={dejaUneFigurine}>
              {PHRASES_FIL_VIDEOS.dejaUneFigurine}
            </button>
          </div>
        )}
        {bienvenue &&
          (() => {
            const creer = creerFigurine;
            const deja = dejaUneFigurine;
            const ancienne = () => <BienvenueTuto onFini={finirBienvenue} onCreer={creer} catalogue={maison} />;
            if (BIENVENUE_CHEZ_PABLITO) return <BienvenueSelonPablito onFini={finirBienvenue} onCreer={creer} />;
            // (🎬 18 décembre 2026 : à l'arrivée, la démo courte de la photo commentée — `?demo=intro` et `?demo=longue`
            // gardent l'ancienne)
            const pablito = revoirDemo === "photo" || revoirDemo === "ange" || revoirDemo === "figurine" ? revoirDemo : DEMO_PHOTO_A_L_ARRIVEE && !revoirDemo ? "photo" : null;
            // (rejouée par `?demo=`, elle se ferme pour de bon : sinon celle d'après la bienvenue reprendrait aussitôt)
            const fin = (f: () => void) => () => {
              if (revoirDemo) fermerDemo();
              f();
            };
            if (pablito) return <DemoPablito demo={pablito} onFini={fin(finirBienvenue)} onCreer={fin(creer)} onDeja={fin(deja)} />;
            return <BienvenueDemo longue={revoirDemo === "longue"} onFini={finirBienvenue} onCreer={creer} onDeja={deja} secours={ancienne} />;
          })()}
        {charge && !bienvenue && (revoirDemo === "intro" || revoirDemo === "longue") && <BienvenueDemo longue={revoirDemo === "longue"} onFini={fermerDemo} onCreer={fermerDemo} onDeja={fermerDemo} secours={(reessayer) => <DemoPasChargee reessayer={reessayer} fermer={fermerDemo} />} />}
        {charge && !bienvenue && (revoirDemo === "photo" || revoirDemo === "ange" || revoirDemo === "figurine") && <DemoPablito demo={revoirDemo} onFini={fermerDemo} onCreer={fermerDemo} onDeja={fermerDemo} />}

        {/* LE MENU, EN BAS (6 novembre 2026 : « il faut qu'on voie en un coup d'œil qu'on est différent ») : un dock qui flotte ;
            au milieu, en gros bouton rond avec SA figurine dedans : « Créer » (7 novembre 2026), puis « Chez moi » (le menu à
            trois, 13 novembre 2026). 22 novembre 2026, le propriétaire : « quand je clique sur un bouton, qu'il se mette aussi
            gros que "Ma maison", et que "Ma maison" redevienne normal, pour qu'on sache où l'on est » — LE GROS BOUTON ROND EST
            L'ONGLET OÙ L'ON EST ; « Ma maison » garde sa figurine, en petit, quand on n'y est pas */}
        <nav className={`mc-nav${univers ? (voitScenes ? " quatre" : " trois") : ""}`} aria-label="ClikMe">
          {(univers ? MENU_UNIVERS.filter((o) => o.cle !== "figurines" || voitScenes) : MENU).map((o) => (
            <button
              key={o.cle}
              type="button"
              className={`mc-nav-${o.cle}${o.cle === (univers ? "maison" : "figurine") ? " mc-nav-moi" : ""}${onglet === o.cle ? " mc-nav-centre pris" : ""}`}
              aria-current={onglet === o.cle ? "page" : undefined}
              onClick={() => aller(o.cle, undefined, false, true)}
            >
              <span className="mc-nav-ico" aria-hidden="true">
                {o.cle === (univers ? "maison" : "figurine") && prete && etat?.neutre ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={etat.neutre} alt="" draggable={false} />
                ) : (
                  <IconeOnglet cle={univers && o.cle === "proches" ? "messages" : o.cle === "maison" ? "univers" : o.cle} />
                )}
                {pastilles[o.cle as Onglet] && <i className={pastilles[o.cle as Onglet] === "!" || pastilles[o.cle as Onglet] === "1" || o.cle === "proches" ? "pulse" : ""}>{pastilles[o.cle as Onglet]}</i>}
              </span>
              <small>{o.nom}</small>
            </button>
          ))}
        </nav>
        <style>{STYLES_MC + STYLES_SCENE_DU_JOUR + STYLES_PHOTO_COMMENTEE + STYLES_CONVERSATION_PHOTO + STYLES_MA_PHOTO_DU_MOMENT + STYLES_SANS_PHOTO + STYLES_EXTRAIT + STYLES_AMI + STYLES_RENCONTRE + STYLES_RENCONTRE_ASSISE + STYLES_FIL + STYLES_FIL_VIDEOS + STYLES_APERCU + STYLES_QUOI_DE_NEUF + STYLES_MA_FIGURINE + STYLES_TROIS_RENDUS + STYLES_PERSONNAGE + STYLES_CONNAITRE + STYLES_FIGURINE_DU_MOIS + STYLES_MES_MEMES + STYLES_MES_REACTIONS + STYLES_THEME_DU_JOUR + STYLES_MON_TELEPHONE + STYLES_AUTOUR + STYLES_PROCHES + STYLES_CHEZ_MOI + STYLES_MEME_POUR + STYLES_RITUEL + STYLES_HUMEUR_REPONSE + STYLES_VIVANT + STYLES_ETAGERE + STYLES_PAGE_MOI + STYLES_TUTO + STYLES_BIENVENUE + STYLES_BIENVENUE_CHEZ + STYLES_MA_MAISON + STYLES_TOC}</style>
      </main>
      </PhotosPourTous.Provider>
      </MaFigurineImage.Provider>
    </PremiersPas>
  );
}

/**
 * Les icônes du menu, dessinées pour ClikMe (une flamme, une épingle, un « + » sur son ressort, une pile de mèmes, deux
 * personnages) ; et « Moi » (une carte de personnage).
 */
function IconeOnglet({ cle }: { cle: Vue | "univers" | "messages" }) {
  const trait = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 24 24" width="24" height="24">
      {cle === "personnage" ? (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2.5" {...trait} />
          <circle cx="12" cy="10" r="3" {...trait} />
          <path d="M8.5 17a4 4 0 0 1 7 0" {...trait} />
        </>
      ) : cle === "messages" ? (
        <>
          {/* 🏠 (« Messages ») deux bulles */}
          <path d="M4 5.5h11a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2H9l-3.5 3v-3H4a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z" {...trait} />
          <path d="M19.5 9.5h.5a2 2 0 0 1 2 2V16a2 2 0 0 1-2 2h-1v2.5L16 18h-3.5" {...trait} />
        </>
      ) : cle === "univers" ? (
        <>
          {/* une petite maison, un fauteuil dedans */}
          <path d="M3.5 11.2 12 4l8.5 7.2" {...trait} />
          <path d="M5.8 9.6V20h12.4V9.6" {...trait} />
          <path d="M9.2 18.4v-3.2a1.2 1.2 0 0 1 1.2-1.2h3.2a1.2 1.2 0 0 1 1.2 1.2v3.2M8.6 15.6v2.8M15.4 15.6v2.8" {...trait} />
        </>
      ) : cle === "figurine" ? (
        <>
          <path d="M12 4.5v9M7.5 9h9" {...trait} />
          <path d="M8.5 16.6h7M10 16.6l-1 1.3 6 1.2-6 1.2" {...trait} />
        </>
      ) : cle === "decouvrir" ? (
        <>
          <path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.6 2.6-5.4 3.6-8.8.4 1.9 1.4 3 2.6 3.6.3-2.6 1.4-5 3.3-6.6-.2 2.9 1.2 4.6 2.3 6.2 1 1.4 1.7 2.8 1.7 4.8C19 18.2 16.2 21 12 21z" {...trait} />
          <path d="M12 21c-1.7 0-2.8-1.1-2.8-2.7 0-1.8 1.6-2.6 2.1-4.3 1 .8 3.5 2.2 3.5 4.3 0 1.6-1.1 2.7-2.8 2.7z" {...trait} />
        </>
      ) : cle === "proches" ? (
        <>
          {/* deux personnages, l'un devant l'autre */}
          <circle cx="9" cy="8" r="3.4" {...trait} />
          <path d="M2.8 20a6.2 6.2 0 0 1 12.4 0" {...trait} />
          <circle cx="17" cy="9" r="2.5" {...trait} />
          <path d="M16.2 14.4a5 5 0 0 1 5.3 5.1" {...trait} />
        </>
      ) : cle === "figurines" ? (
        <>
          {/* 🎭 deux figurines sur leur ressort, l'une qui salue */}
          <circle cx="8" cy="7" r="2.8" {...trait} />
          <path d="M4.2 15.5a3.8 3.8 0 0 1 7.6 0v1.2H4.2z" {...trait} />
          <path d="M8 16.7v1.3l-1.4.9 2.8.9-1.4.9" {...trait} />
          <circle cx="16.5" cy="8.5" r="2.5" {...trait} />
          <path d="M13.2 16.4a3.3 3.3 0 0 1 6.6 0v.4h-6.6z" {...trait} />
          <path d="M19.4 12.6l1.8-2.4" {...trait} />
        </>
      ) : cle === "groupes" ? (
        <>
          {/* 👥 trois personnages autour d'une table ronde */}
          <circle cx="12" cy="5.2" r="2.3" {...trait} />
          <circle cx="4.8" cy="9.6" r="2.1" {...trait} />
          <circle cx="19.2" cy="9.6" r="2.1" {...trait} />
          <ellipse cx="12" cy="16.4" rx="8.2" ry="3.4" {...trait} />
          <path d="M8 13.2c.6-2 2.1-3.2 4-3.2s3.4 1.2 4 3.2" {...trait} />
        </>
      ) : cle === "autour" ? (
        <>
          {/* une épingle de carte, et la zone floue autour */}
          <path d="M12 21.2s-5.6-5.5-5.6-10.1a5.6 5.6 0 0 1 11.2 0c0 4.6-5.6 10.1-5.6 10.1z" {...trait} />
          <circle cx="12" cy="11" r="2.1" {...trait} />
          <path d="M5 18.6c-1.3.5-2 1-2 1.6 0 1.4 4 2.3 9 2.3s9-.9 9-2.3c0-.6-.7-1.1-2-1.6" {...trait} strokeDasharray="2 2.4" />
        </>
      ) : (
        <>
          <rect x="6.5" y="3.5" width="13" height="16" rx="3" {...trait} />
          <path d="M4.5 6.5v12a2.5 2.5 0 0 0 2.5 2.5h9" {...trait} />
          <path d="M11.5 8.7v5.6l4.5-2.8z" {...trait} />
        </>
      )}
    </svg>
  );
}

const STYLES_MC = `
.mc{min-height:100dvh;box-sizing:border-box;padding:calc(10px + env(safe-area-inset-top)) 0 calc(118px + env(safe-area-inset-bottom));max-width:1180px;margin:0 auto;
  background:radial-gradient(100% 38% at 50% 0%,rgba(255,46,154,.22),transparent 72%),linear-gradient(180deg,#1E0C18,#12060F 40%);color:#FFF4E6;
  font-family:var(--font-clikme),Poppins,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;line-height:1.45;-webkit-font-smoothing:antialiased}
body{background:#12060F}
.mc-barre{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;margin-top:calc(-10px - env(safe-area-inset-top));
  background:rgba(18,6,15,.72);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.mc-logo{position:relative;padding:0;border:0;background:none;font:inherit;font-size:19px;font-weight:900;color:#FFF4E6;text-decoration:none;letter-spacing:-.02em;cursor:pointer}
.mc-logo b{color:#FF2E9A}
.mc-moi{min-width:0;overflow:hidden;text-overflow:ellipsis;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.08);font-size:13px;font-weight:700;color:#D9C3CB;white-space:nowrap}
button.mc-moi{position:relative;display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:3px 13px 3px 4px;border:0;font:inherit;font-size:14px;font-weight:800;color:#FFF4E6;overflow:visible;cursor:pointer;-webkit-tap-highlight-color:transparent}
button.mc-moi.pris{background:linear-gradient(135deg,rgba(255,46,154,.32),rgba(242,196,107,.22))}
button.mc-moi img,button.mc-moi > span{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;object-fit:cover;object-position:50% 16%;background:#FF2E9A;font-size:16px}
.mc-droite{display:flex;align-items:center;gap:8px;min-width:0}
/* 👯 (lot AM1) un rond de plus en haut : sur un petit téléphone, on resserre et le prénom se coupe */
@media (max-width:420px){.mc-barre{gap:8px}.mc-droite{gap:6px}button.mc-moi{max-width:118px;overflow:hidden}}
.mc-cloche{position:relative;flex:none;display:grid;place-items:center;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:inherit;font:inherit;text-decoration:none;font-size:18px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mc-bulles.pris{background:linear-gradient(135deg,rgba(255,46,154,.32),rgba(242,196,107,.22))}
.mc-bulles i.pulse{animation:mc-pastille 1.6s ease-in-out infinite}
.mc-cloche i{position:absolute;right:-3px;top:-3px;display:grid;place-items:center;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#FF2E9A;color:#fff;font-style:normal;font-size:10.5px;font-weight:900}
.mc-feuille-proteger .cn-proteger{padding:2px 0 4px;border:0;background:none}
.mc-feuille-proteger .cn-proteger > b{padding-right:40px;font-size:19px}
.mc-onglets{padding:14px 16px 0}
.mc:has(.mc-bande-creer){padding-bottom:calc(176px + env(safe-area-inset-bottom))}
/* ✨ (S4) sans Mini-moi : le bouton du haut, et la bande au-dessus du menu, sur chaque onglet */
button.mc-moi-creer{padding:3px 14px;background:linear-gradient(135deg,#FF2E9A,#FF7A59)}
/* (🐞 audit du 18 déc. 2026 : « ✨ Créer mon Mini-moi », plus long depuis le 18/12, était coupé à 118 px sur téléphone ; le visiteur n’a rien d’autre à droite) */
@media (max-width:420px){button.mc-moi-creer{max-width:none;overflow:visible}}
.mc-bande-creer{position:fixed;left:12px;right:12px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:19;display:flex;gap:8px;max-width:516px;margin:0 auto}
.mc-bande-faire{flex:1;min-height:46px;padding:10px 16px;border:0;border-radius:16px;
  background:linear-gradient(135deg,#FF2E9A,#FF7A59);color:#fff;font:inherit;font-size:15px;font-weight:800;text-align:center;cursor:pointer;box-shadow:0 12px 26px -12px rgba(255,46,154,.95);-webkit-tap-highlight-color:transparent}
/* 🔑 (14/12) « J'ai déjà un Mini-moi » : à côté, plus discret — l'adresse e-mail et le code la ramènent */
.mc-bande-deja{flex:0 0 auto;max-width:34%;min-height:46px;padding:6px 12px;border:1px solid rgba(255,244,230,.35);border-radius:16px;background:rgba(20,14,12,.92);color:#FFF4E6;font:inherit;font-size:12.5px;font-weight:700;line-height:1.2;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mc-bande-faire:focus-visible,.mc-bande-deja:focus-visible,button.mc-moi-creer:focus-visible{outline:2px solid #FFF4E6;outline-offset:3px}
.mc-onglet{animation:mc-entre .35s cubic-bezier(.2,.9,.3,1)}
.mc-onglet[hidden]{display:none}
.mc-onglets[data-indecis]>.mc-onglet{visibility:hidden}
.mc-ouverture{position:fixed;left:50%;top:45%;z-index:5;display:flex;gap:8px;transform:translate(-50%,-50%);pointer-events:none}
.mc-ouverture i{width:9px;height:9px;border-radius:50%;background:#FF2E9A;opacity:.35;animation:mc-ouvre 1s ease-in-out infinite}
.mc-ouverture i:nth-child(2){animation-delay:.15s}
.mc-ouverture i:nth-child(3){animation-delay:.3s}
@keyframes mc-ouvre{50%{opacity:1;transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.mc-ouverture i{animation:none;opacity:.7}}
/* (« Autour » est en plein écran, en position fixe : pas d'entrée animée, qui ferait bouger la carte ; 🎞️ le fil aussi) */
.mc-onglet.mc-autour,.mc-onglet.mc-fil{animation:none}
.mc-retour-fil{display:inline-flex;align-items:center;min-height:38px;margin:0 0 10px;padding:0 14px;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.mc-attente{display:grid;margin:8px 0 0}
.mc-attente i{height:420px;border-radius:30px;background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.04) 70%);background-size:200% 100%;animation:mc-reflet 1.4s linear infinite}
.mc-vide{margin:28px 0 0;padding:18px;border-radius:20px;background:rgba(255,255,255,.05);text-align:center;color:#D9C3CB}
.mc-total{display:inline-grid;place-items:center;min-width:30px;height:30px;margin-left:6px;padding:0 8px;box-sizing:border-box;border-radius:999px;background:#FF2E9A;color:#fff;font-size:15px;vertical-align:2px;-webkit-text-fill-color:#fff;box-shadow:0 8px 18px -8px rgba(255,46,154,.9)}
/* le menu, en bas : un dock qui flotte, « Créer » en gros bouton rond au milieu */
.mc-nav{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:20;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:end;max-width:540px;margin:0 auto;padding:7px 6px 6px;
  border-radius:28px;background:linear-gradient(180deg,rgba(46,16,36,.9),rgba(22,7,17,.94));-webkit-backdrop-filter:blur(20px) saturate(1.4);backdrop-filter:blur(20px) saturate(1.4);
  box-shadow:0 18px 40px -14px rgba(0,0,0,.95),inset 0 0 0 1px rgba(255,255,255,.09),inset 0 1px 0 rgba(255,200,230,.14)}
.mc-nav::before{content:"";position:absolute;left:18%;right:18%;top:-1px;height:1px;background:linear-gradient(90deg,transparent,rgba(255,46,154,.85),rgba(242,196,107,.85),transparent)}
.mc-nav.trois{grid-template-columns:1fr 1.15fr 1fr;max-width:420px}
.mc-nav.quatre{grid-template-columns:repeat(4,minmax(0,1fr));max-width:460px}
.mc-nav.cinq{grid-template-columns:repeat(5,minmax(0,1fr));max-width:520px}
.mc-nav.cinq small{font-size:10.5px}
.mc-nav button{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:4px 0 2px;border:0;background:none;color:#9C8290;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .2s}
.mc-nav button.pris{color:#FFF4E6}
.mc-nav-ico{position:relative;display:grid;place-items:center;width:44px;height:34px;border-radius:14px;transition:transform .3s cubic-bezier(.2,1.6,.4,1),background .25s,width .3s cubic-bezier(.2,1.4,.4,1),height .3s cubic-bezier(.2,1.4,.4,1),margin-top .3s cubic-bezier(.2,1.4,.4,1),border-radius .3s}
.mc-nav-ico svg{transition:width .3s,height .3s}
.mc-nav-moi:not(.mc-nav-centre) .mc-nav-ico img{width:30px;height:30px;border-radius:50%;object-fit:cover;object-position:50% 16%;background:#3a1530;box-shadow:0 0 0 2px rgba(255,244,230,.28)}
.mc-nav-ico svg{display:block;opacity:.9}
.mc-nav button.pris .mc-nav-ico{transform:translateY(-3px);background:linear-gradient(135deg,rgba(255,46,154,.32),rgba(242,196,107,.22));box-shadow:0 8px 18px -8px rgba(255,46,154,.9)}
.mc-nav button.pris .mc-nav-ico svg{color:#FFF4E6;opacity:1}
.mc-nav small{font-size:11px;font-weight:800;letter-spacing:-.01em;white-space:nowrap}
.mc-nav button.pris small{background:linear-gradient(90deg,#FFC8E6,#F2C46B);-webkit-background-clip:text;background-clip:text;color:transparent}
/* au milieu (« Créer », puis « Chez moi ») : le gros bouton rond, avec Son Mini-moi dedans */
.mc-nav-centre .mc-nav-ico{width:62px;height:62px;margin-top:-32px;border-radius:50%;color:#fff;background:conic-gradient(from 210deg,#FF2E9A,#FF7A59,#F2C46B,#FF2E9A);box-shadow:0 0 0 5px #1d0a17,0 14px 26px -8px rgba(255,46,154,.95)}
.mc-nav-centre .mc-nav-ico svg{width:30px;height:30px;color:#fff;opacity:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
.mc-nav-centre .mc-nav-ico img{width:54px;height:54px;border-radius:50%;object-fit:cover;object-position:50% 16%;background:#3a1530}
.mc-nav-centre.pris .mc-nav-ico{transform:translateY(-4px) scale(1.06);background:conic-gradient(from 210deg,#FF2E9A,#FF7A59,#F2C46B,#FF2E9A);box-shadow:0 0 0 5px #1d0a17,0 0 28px rgba(255,46,154,.85)}
.mc-nav-centre:has(i.pulse) .mc-nav-ico{animation:mc-appel 2.2s ease-in-out infinite}
.mc-nav-ico i{position:absolute;right:-4px;top:-5px;display:grid;place-items:center;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#FF2E9A;color:#fff;font-style:normal;font-size:10.5px;font-weight:900;box-shadow:0 0 0 2px #1d0a17}
.mc-nav-centre .mc-nav-ico i{right:-2px;top:-2px;background:#F2C46B;color:#2A0F1F}
.mc-nav-ico i.pulse{animation:mc-pastille 1.6s ease-in-out infinite}
/* 📱 (lot FV5, 29 novembre 2026, le propriétaire : « le menu du bas n'est pas collé au bas de l'écran ») sur un
   téléphone, le menu tient tout le bas de l'écran, la barre de l'iPhone comprise : plus rien ne passe dessous */
@media (max-width:859px){
  .mc-nav,.mc-nav.trois,.mc-nav.quatre,.mc-nav.cinq{left:0;right:0;bottom:0;max-width:none;padding:7px 8px calc(6px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;box-shadow:0 -12px 32px -14px rgba(0,0,0,.95),inset 0 1px 0 rgba(255,200,230,.14)}
}
@media (min-width:860px){
  .mc-barre{padding:calc(14px + env(safe-area-inset-top)) 32px 14px}
  .mc-onglets{padding:28px 32px 0}
  .og-tete h1,.og-tete h2{font-size:48px}
  .mc-nav{bottom:16px}
  .mc-bande-creer{bottom:96px}
}
@keyframes mc-entre{from{opacity:0;transform:translateY(10px)}}
@keyframes mc-reflet{to{background-position:-200% 0}}
@keyframes mc-pastille{0%,100%{transform:scale(1)}50%{transform:scale(1.2)}}
@keyframes mc-appel{0%,100%{box-shadow:0 0 0 5px #1d0a17,0 14px 26px -8px rgba(255,46,154,.95)}50%{box-shadow:0 0 0 5px #1d0a17,0 0 0 11px rgba(255,46,154,.28),0 14px 30px -6px rgba(255,46,154,1)}}
@media (prefers-reduced-motion:reduce){.mc *{animation:none!important}}
`;
