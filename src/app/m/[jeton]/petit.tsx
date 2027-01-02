"use client";

/**
 * 🎭 LE PETIT CLIKME (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 15 et 44) :
 *   · Messages : ses amis, leurs surprises (`amis.tsx`), et « Créer » (§ 39) : huit idées en plein écran (`creer.tsx`), puis l'atelier
 *     (`scene.tsx`) ;
 *   · Mini-moi : le catalogue (`crees.tsx`), ses crédits, ce qu'il a à ouvrir ;
 *   · Moi : son Mini-moi, ses souvenirs, son lien, le réglage du figurant, tout effacer.
 */
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CREDITS_RIRE, estRoleRire, type IdeeMini, type RoleRire, TRIO, mouvementMini, type Cible, type MouvementMini, chezQui, estRoleMini, roleMini, type AmiPublic, type CarnetPublic, type FilPublic, type RoleMini, type SurprisePublique } from "@/lib/direct/mini-clikme";
import { nomDuGardien, quiGarde, type ChosePublique } from "@/lib/direct/mini-garde";
import { ALBUM_OUVERT } from "@/lib/direct/mini-album";
import { appelMini } from "../appel";
import { BoutonDuGardien, MonGardien } from "../garde";
import type { MomentAEnvoyer, VideosPubliques } from "@/lib/direct/mini-videos";
import { jourParis } from "@/lib/jour-paris";
import { matinDuJour, quiJoue, type Matin } from "@/lib/direct/mini-matin";
import { BoutonDuMatin, MonMatin, doitSeJouer, garderVu, saitJouer } from "../matin/matin";
import { MonImmeuble } from "../matin/mon-immeuble";
import type { ChaineSuivie } from "@/lib/direct/chaines";
import { BoutonDesVideos, VideosDuJour } from "../videos";
import { aProposer, rafraichir, useArrivee } from "../notif";
import type { Depot } from "../pieces";
import { Previens, RegleNotif } from "../previens";
import { estInstallee } from "@/lib/direct/appli-collection";
import { AVEC_MES_AMIS, enDonnees, partagerLien, type Conversation as Pour } from "../partage";
import { DEVENIR_AMIS, EcranMini, SurLeSocle, Trace, garderEnRoute, garderIci, garderSurLeTelephone, lireEnRoute, lireIci, type EnRoute } from "../ecrans";
import { Album, Raconter, type ARaconter } from "./album";
import { PlaceDuSoir } from "../trois";
import { MonQr } from "./mon-qr";
import { MonAbonnement, RegleAbonnement } from "../abonnement";
import { MonCompte } from "../compte";
import { UneDemande } from "./figurant";
import { useAJour } from "../a-jour";
import { OngletMinis } from "../crees";
import { BoutonCollection, Facade, QuiSAssoit, type Facon } from "../collection";
import { PlaceDuReveil, Reveil, reveilEnRoute } from "../reveil/reveil";
import { Conversation, LaSurprise, MesConversations, Messages, NouveauMessage, aLire, UneReponse, Preter, SurprisePartie, UnAmi } from "./amis";
import { AvoirDesCredits, Boutique, pourPrendre, useMesCredits } from "./credits";
import { enCreditsEtEuros } from "@/lib/direct/mini-film";
import { IlEstAToi, JeReviens, Payer, PourRire, jusqua } from "./ouvrir";
import { Naissance } from "./naissance";
import { PlaceAmi } from "./place-ami";
import { Inviter, MonBillet, OuvrirUnCadenas } from "./places";
import { AccueilCreer, QuiSurLaScene, Vendre, type Rappel } from "./creer";
import { Studio, UnSouvenir, type Depart } from "./scene";
import type { MesPros } from "@/lib/direct/mes-pros";
import { ListeDesPros, OngletsMessages, TableDuPro, prosALire, prosAssis } from "./mes-pros";
import { createClient } from "@/lib/supabase/client";

/** (`creer` n'est pas dans le menu : il s'ouvre depuis « Messages ») */
type Onglet = "creer" | "messages" | "minis" | "moi";
/** Ce qui est ouvert par-dessus les onglets. */
type Ouvert = { /** ⏰ son réveil (`reveil/`) */ quoi: "reveil" } | { /** 🔳 son QR code, et ceux qui viennent de le scanner */ quoi: "qr" } | { /** 🥇 la place à donner à un ami */ quoi: "place-ami" } | { /** 📅 */ quoi: "abonnement" } | { /** 🍽️ le menu d’un pro */ quoi: "pro"; id: string } | { quoi: "rire"; role: RoleRire } | { quoi: "videos" } | { quoi: "montrer"; moment?: MomentAEnvoyer; matin?: Matin; mot?: string } | { quoi: "matin" } | { quoi: "garde" } | { quoi: "previens" } | { quoi: "scene"; depart: Depart; no: number } | { quoi: "souvenir"; id: string } | { quoi: "inviter" } | { quoi: "cadenas"; role: Cible | null } | { quoi: "billet" } | { quoi: "facons" | "revenir"; role: Cible } | { quoi: "payer"; role: Cible; /** « tous ceux qui manquent » */ tous?: boolean } | { /** 🪙 avoir des crédits */ quoi: "credits"; ilFaut?: number; pour: string; apres: Ouvert } | { quoi: "ouvert"; role: RoleMini } | { quoi: "ami" | "fil" | "demande" | "reponse"; id: string; /** ce qu’il voulait lui envoyer */ brouillon?: string; /** 😄 un Mini-moi du catalogue, à envoyer tout de suite */ emoticone?: string; /** 📺 la vidéo du jour qu'il veut lui montrer */ moment?: MomentAEnvoyer; /** 🌅 la surprise du matin */ matin?: Matin } | { quoi: "preter" } | { quoi: "raconter"; de: ARaconter } | { quoi: "compte" } | { quoi: "partie"; jeton: string; pour: string[] } | { quoi: "surprise"; x: SurprisePublique } | null;
const jourEnMots = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

export function Petit({ jeton, version }: { jeton: string; /** 🔄 celle de cette page (`a-jour.ts`) */ version: string }) {
  const [c, setC] = useState<CarnetPublic | null | undefined>(undefined);
  const [onglet, setOnglet] = useState<Onglet>("messages");
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const [ouvert, setOuvert] = useState<Ouvert>(null);
  /** 🎬 « Créer » : l'idée où il est, et « Qui est sur la scène ? » ouvert */
  const [idee, setIdee] = useState<IdeeMini>("photo");
  const [quiSurScene, setQuiSurScene] = useState(false);
  /** 💬 la conversation d'où il crée : sa scène est pour cet ami (`null` : pour qui il voudra) */
  const [pour, setPour] = useState<Pour | null>(null);
  /** 💌 « Écrire à quelqu’un d’autre » */
  const [ecrire, setEcrire] = useState(false);
  /** 🪙 la boutique est ouverte */
  const [boutique, setBoutique] = useState(false);
  const { credits, setCredits, relire: relireCredits } = useMesCredits(jeton, (onglet === "minis" || onglet === "creer" || ouvert?.quoi === "payer") && Boolean(c?.vente), ouvert?.quoi === "payer" ? ouvert.role : boutique ? "boutique" : "");
  /** 🔖 ce que garde son Ange gardien ; `null` : pas encore lu */
  const [garde, setGarde] = useState<ChosePublique[] | null>(null);
  /** 📺 les vidéos du jour (`undefined` : pas encore lues) */
  const [duJour, setDuJour] = useState<VideosPubliques | undefined>(undefined);
  /** 🍽️ les pros à qui il a dit oui, et leurs menus ; « Mes pros » est ouvert */
  const [mesPros, setMesPros] = useState<MesPros | null>(null);
  const [chezLesPros, setChezLesPros] = useState(false);
  /** 🎨 le Mini-moi que montre l'onglet « Mini-moi » en s'ouvrant (`tour` : le même, une autre fois) */
  const [mini, setMini] = useState({ id: "", tour: 0 });
  /** 🎭 « Qui s’assoit ? », sur « Messages » et « Moi » */
  const [quiSAssoit, setQuiSAssoit] = useState(false);
  /** celui qu’il a essayé dans une conversation : en l’ayant, il y retourne avec lui */
  const [essaye, setEssaye] = useState<{ role: RoleMini; ami: string } | null>(null);
  /** 📒 l'histoire qu'il vient de coller */
  const [neuf, setNeuf] = useState("");

  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const r = await fetch("/api/mini", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as { carnet?: CarnetPublic; efface?: boolean; garde?: ChosePublique[]; url?: string; fil?: FilPublic; surprise?: string; depot?: Depot; lettre?: string; histoire?: string; autre?: string; vue?: SurprisePublique; duJour?: VideosPubliques; mesPros?: MesPros; error?: string };
        if (r.status === 404) {
          setC(null);
          return null;
        }
        if (j.mesPros) setMesPros(j.mesPros);
        if (!r.ok) {
          setErreur(j.error || "Ça n’a pas marché. Réessaie.");
          return null;
        }
        if (j.carnet) setC(j.carnet);
        if (j.garde) setGarde(j.garde);
        if (j.duJour) setDuJour(j.duJour);
        return j;
      } catch {
        setErreur("Pas de réseau. Réessaie.");
        return null;
      } finally {
        if (mot) setAttente("");
      }
    },
    [jeton],
  );
  /** 🔓 Il se fabrique (gagné ou payé), puis « Il est à toi ». */
  const fabriquer = useCallback(
    (role: RoleMini) =>
      appel("ouvrir", { role }, "Il enfile son costume. Une petite minute…").then((j) => {
        if (!j) return;
        setOuvert({ quoi: "ouvert", role });
        window.scrollTo(0, 0);
      }),
    [appel],
  );
  /** 🚶 Un mouvement s'ouvre : il se tourne pendant une minute ou deux, et l'attend sur son accueil. */
  const apprendre = useCallback(
    (mouvement: MouvementMini) =>
      appel("ouvrir-mouvement", { mouvement }, "Il s’échauffe. Une petite minute…").then((j) => {
        if (!j) return;
        setOuvert(null);
        setIdee("balade");
        setPour(null);
        setOnglet("creer");
        setAttendu(mouvement);
        window.scrollTo(0, 0);
      }),
    [appel],
  );
  /** 👼😈 Son Ange et son Démon se font pendant ce temps : son téléphone repasse voir. */
  const trioArrive = Boolean(c?.seFabriquent.length);
  useEffect(() => {
    if (!trioArrive) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void appel("etat"), 5_000);
    return () => window.clearInterval(t);
  }, [trioArrive, appel]);
  /** 🤡 Son numéro se filme : dès qu'il est là, il le joue. */
  const numeroTourne = Boolean(c?.rire.tourne);
  useEffect(() => {
    if (!numeroTourne) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void appel("etat"), 5_000);
    return () => window.clearInterval(t);
  }, [numeroTourne, appel]);
  /** 🤡 les numéros déjà joués (`<rôle>-<tour>`) */
  const [numeros, setNumeros] = useState<{ role: RoleMini | ""; tour: number; fini: boolean }>({ role: "", tour: 0, fini: false });
  const enTournage = Boolean(c?.mouvements.some((m) => !m.pret));
  /** 🚶 celui qui s'entraînait vient d'y arriver */
  const [attendu, setAttendu] = useState<MouvementMini | null>(null);
  const sait = attendu && c?.mouvements.find((m) => m.cle === attendu && m.pret);
  useEffect(() => {
    if (!enTournage) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void appel("suivre-mouvements"), 6_000);
    return () => window.clearInterval(t);
  }, [enTournage, appel]);
  /** 🫁 « Moi » est ouvert : celui qui joue se filme, une fois (s'il le faut), et son téléphone repasse voir. */
  const devantMoi = onglet === "moi" && Boolean(c?.album);
  const aFilmer = devantMoi && c?.aFilmer ? c.role : "";
  const demandes = useRef(new Set<string>());
  useEffect(() => {
    if (!aFilmer || demandes.current.has(aFilmer)) return;
    demandes.current.add(aFilmer);
    void fetch("/api/mini", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action: "donner-vie" }) })
      .then((r) => (r.ok ? (r.json() as Promise<{ carnet?: CarnetPublic }>) : null))
      .then((j) => j?.carnet && setC(j.carnet))
      .catch(() => undefined);
  }, [aFilmer, jeton]);
  const seFilme = devantMoi && Boolean(c?.seFilme);
  useEffect(() => {
    if (!seFilme) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void appel("suivre-vies"), 8_000);
    return () => window.clearInterval(t);
  }, [seFilme, appel]);
  /** 🌟 Son Super Mini-moi s'entraîne : chaque passage le fait avancer (pas plus d'un quart d'heure de suite). */
  const entraine = Boolean(c?.pouvoirs?.entraine);
  useEffect(() => {
    if (!entraine) return;
    let reste = 60;
    const t = window.setInterval(() => document.visibilityState === "visible" && reste-- > 0 && void appel("etat"), 15_000);
    return () => window.clearInterval(t);
  }, [entraine, appel]);
  /** 🔖 Son coin se lit quand « Messages » s'ouvre : la ligne du haut dit déjà ce qu'il y a rangé. */
  const lireGarde = onglet === "messages" && garde === null && Boolean(c?.roles.length);
  useEffect(() => {
    if (lireGarde) void appel("garde");
  }, [lireGarde, appel]);
  /** 📺 Les vidéos du jour aussi (sans elles, sa ligne n'est pas là). */
  const lireLesVideos = onglet === "messages" && !duJour && Boolean(c?.roles.length);
  useEffect(() => {
    if (lireLesVideos) void appel("videos");
  }, [lireLesVideos, appel]);
  /** 🎁 Une surprise : la regarder, c'est l'avoir vue. */
  const voirSurprise = useCallback(
    (surprise: string) =>
      appel("voir-surprise", { surprise }, "On ouvre la surprise…").then((j) => {
        if (!j?.vue) return;
        setOuvert({ quoi: "surprise", x: j.vue });
        window.scrollTo(0, 0);
      }),
    [appel],
  );
  /** 👯 Ses conversations de « Messages », proposées dès qu'il envoie quelque chose (`partage.tsx`). */
  const mesAmis = c?.amis;
  const mesReponses = c?.lettres.reponses;
  const mesRoles = c?.roles;
  const jeSuis = c?.role;
  useEffect(() => {
    if (!mesRoles?.length || !jeSuis) return;
    const ange = mesRoles.find((r) => r.cle === quiGarde(mesRoles, jeSuis)) ?? mesRoles[0];
    AVEC_MES_AMIS.current = {
      liste: [
        ...(mesAmis ?? []).map((a) => ({ quoi: "fil" as const, id: a.id, prenom: a.prenom, image: a.montre?.image ?? "" })),
        ...(mesReponses ?? []).filter((r) => r.texte !== null).map((r) => ({ quoi: "reponse" as const, id: r.id, prenom: r.prenom, image: "" })),
        { quoi: "garde" as const, id: "garde", prenom: nomDuGardien(ange.cle), image: ange.image },
      ],
      envoyer: async (a, fichier) => {
        const aQui = a.quoi === "fil" ? { ami: a.id } : { id: a.id };
        const film = fichier.type.startsWith("video/");
        if (a.quoi === "fil" && !film) {
          const r = await appelMini({ jeton, action: "envoyer-scene", ami: a.id, image: await enDonnees(fichier) });
          return r.erreur ?? "";
        }
        let piece: Record<string, unknown>;
        if (film) {
          // (le type tout court : le stockage ne connaît pas les codecs)
          const type = fichier.type.split(";")[0];
          const r = await appelMini<{ depot: Depot }>(a.quoi === "garde" ? { jeton, action: "garde-depot", type } : { jeton, action: "ou-deposer", ...aQui, type });
          if (r.erreur !== undefined || !r.depot) return r.erreur ?? "Ça n’a pas marché. Réessaie.";
          const { error } = await createClient().storage.from(r.depot.seau).uploadToSignedUrl(r.depot.chemin, r.depot.jeton, fichier, { contentType: type });
          if (error) return "Ton clip n’est pas parti. Réessaie.";
          piece = { quoi: "video", fichier: r.depot.fichier };
        } else piece = { quoi: "photo", donnees: await enDonnees(fichier) };
        const r = await appelMini(a.quoi === "garde" ? { jeton, action: "garder", piece } : { jeton, action: "piece", ...aQui, piece });
        return r.erreur ?? "";
      },
      aller: (a) => {
        setOnglet("messages");
        setEcrire(false);
        setErreur("");
        setOuvert(a.quoi === "garde" ? { quoi: "garde" } : { quoi: a.quoi, id: a.id });
        void appel(a.quoi === "garde" ? "garde" : "etat");
        window.scrollTo(0, 0);
      },
    };
    return () => {
      AVEC_MES_AMIS.current = null;
    };
  }, [mesAmis, mesReponses, mesRoles, jeSuis, appel, jeton]);
  /** 🤝 Il vient de naître depuis une conversation : il propose à cet ami d'être amis ici (`mot.tsx`). */
  const ne = Boolean(c?.roles.length);
  useEffect(() => {
    const garde = ne ? lireIci(DEVENIR_AMIS) : "";
    if (!garde) return;
    try {
      const { lettre, cle } = JSON.parse(garde) as { lettre: string; cle: string };
      // (le réseau coupe : la demande reste, elle repart à sa prochaine visite)
      void appelMini({ jeton, action: "proposer-amis", lettre, cle }).then((r) => (r.erreur === undefined || r.statut === 410) && garderIci(DEVENIR_AMIS, ""));
    } catch {
      garderIci(DEVENIR_AMIS, "");
    }
  }, [ne, jeton]);
  /** 🔗 Ses conversations commencées avant d'avoir un Mini-moi : elles l'attendent ici tant qu'ils ne sont pas amis. */
  const [enRoute, setEnRoute] = useState<EnRoute[]>([]);
  const nbAmis = c?.amis.length ?? 0;
  useEffect(() => {
    if (!ne) return;
    const t = window.setTimeout(() => {
      const la = lireEnRoute();
      setEnRoute(la);
      void Promise.all(
        la.map(async (x) => {
          const r = await appelMini<{ suite: { amis: boolean } | null }>({ action: "suite-lettre", lettre: x.lettre, cle: x.cle });
          return r.erreur === undefined ? !r.suite?.amis : r.statut !== 410;
        }),
      ).then((garder) => {
        const reste = la.filter((_, k) => garder[k]);
        if (reste.length === la.length) return;
        garderEnRoute(reste);
        setEnRoute(reste);
      });
    }, 0);
    return () => window.clearTimeout(t);
  }, [ne, nbAmis]);
  /** 🔔 Une notification touchée : la bonne conversation (`mini-notif-serveur.ts` écrit ces adresses). */
  const suivreNotif = useCallback(
    (ou: string, avec: CarnetPublic) => {
      // (🪙 `#creer-mini` : il revient d'acheter ses crédits, son idée l'attend)
      if ((ou.startsWith("#mini-") || ou === "#creer-mini") && avec.minis) {
        setMini((x) => ({ id: ou === "#creer-mini" ? "creer" : ou.slice(6) || "catalogue", tour: x.tour + 1 }));
        setOuvert(null);
        return setOnglet("minis");
      }
      setOnglet("messages");
      setEcrire(false);
      setChezLesPros(ou.startsWith("#pro-"));
      if (ou === "#amis-qr") return setOuvert({ quoi: "qr" });
      if (ou.startsWith("#pro-")) return void appel("pros").then(() => (setOuvert({ quoi: "pro", id: ou.slice(5) }), window.scrollTo(0, 0)));
      const ami = avec.amis.find((a) => ou === `#fil-${a.id}`);
      const reponse = avec.lettres.reponses.find((r) => ou === `#reponse-${r.id}`);
      if (ami?.surprise) return void voirSurprise(ami.surprise);
      setOuvert(ami ? { quoi: "fil", id: ami.id } : reponse ? { quoi: "reponse", id: reponse.id } : null);
      window.scrollTo(0, 0);
    },
    [appel, voirSurprise],
  );
  useArrivee((x) => (x.mini === "ouvrir" && x.ou.startsWith("#pro-") ? undefined : void appel("pros"), void appel("etat").then((j) => x.mini === "ouvrir" && j?.carnet?.roles.length && suivreNotif(x.ou, j.carnet))));
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    // (📒 `?album=1` : l'essai du propriétaire, avec « Donne-lui vie »)
    const essai = new URLSearchParams(window.location.search).get("album") === "1";
    // (🧪 `?gestes=1` : les Mini-moi du propriétaire, et leurs crédits offerts)
    const gestes = new URLSearchParams(window.location.search).get("gestes") === "1";
    // (🌙 `?minutes=1` : « 3 minutes avec quelqu'un », fermé au public)
    const minutes = new URLSearchParams(window.location.search).get("minutes") === "1";
    if (essai || gestes || minutes) window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    void appel("etat").then((j) => {
      if (!j?.carnet) return;
      if (essai) void appel("essayer-album").then((k) => k && setOnglet("moi"));
      if (minutes) void appel("trois", { faire: "essayer" }).then((k) => k && setOnglet("messages"));
      if (gestes) void appel("essayer-gestes").then((k) => k && setOnglet("messages"));
      garderSurLeTelephone(jeton);
      if (j.carnet.roles.length) void appel("pros");
      // (il arrive de chez le pro : ses trois places d'abord)
      if (window.location.hash === "#inviter" && !j.carnet.billet?.dort) {
        window.history.replaceState(null, "", window.location.pathname);
        setOuvert({ quoi: "inviter" });
        void appel("places");
        return;
      }
      // (il revient du comptoir avec un cadenas à ouvrir, ou du paiement avec un Mini-moi à lui)
      const suite = window.location.hash;
      if (suite) window.history.replaceState(null, "", window.location.pathname);
      // (🐣 son tout premier : `naissance.tsx` s'en occupe)
      if (!j.carnet.roles.length) return;
      // (📅 il vient de s'abonner, ou de changer de carte)
      if (suite === "#abonnement") {
        setOnglet("moi");
        setOuvert({ quoi: "abonnement" });
        return;
      }
      // (🔔 depuis une notification, ou l'e-mail « Léo t'a écrit »)
      if (/^#(messages|trois$|amis-qr|fil-|reponse-|pro-|mini-|creer-mini)/.test(suite)) suivreNotif(suite, j.carnet);
      // (🔄 elle vient de se mettre à jour : le même onglet)
      if (suite === "#onglet-minis" || suite === "#onglet-moi") setOnglet(suite === "#onglet-moi" ? "moi" : "minis");
      // (📲 posé sur l'écran d'accueil de son iPhone : c'est maintenant qu'on peut le lui demander)
      const previens = !suite && estInstallee() && aProposer(jeton, true);
      // (🌅 sa première visite du jour : la surprise d'abord, le reste après)
      if (!suite && reveilEnRoute(jeton)) {
        // (⏰ la page s'est rechargée pendant la nuit, ou l'heure est passée : son réveil d'abord)
        setOnglet("messages");
        setOuvert({ quoi: "reveil" });
      } else if (!suite && !essai && !gestes && !minutes && doitSeJouer()) {
        garderVu();
        setOnglet("messages");
        setOuvert({ quoi: "matin" });
      } else if (previens) {
        setOnglet("messages");
        setOuvert({ quoi: "previens" });
      }
      void rafraichir(jeton);
      const role = suite.startsWith("#ouvrir-") ? suite.slice(8) : "";
      const boutiqueIci = j.carnet.minis ? "minis" : "creer";
      if (role) setOnglet(boutiqueIci);
      // (🪙 il revient de la page de paiement avec ses crédits : ce qu'il allait prendre l'attend)
      const [, veut, tous] = /^#prendre-([a-z]+)(-tous)?$/.exec(suite) ?? [];
      if (veut || suite === "#boutique") setOnglet(boutiqueIci);
      if (suite === "#boutique") setBoutique(true);
      if ((estRoleMini(veut) && (!j.carnet.roles.some((r) => r.cle === veut) || j.carnet.rire.essai?.role === veut) && !j.carnet.droits.includes(veut)) || (mouvementMini(veut) && !j.carnet.mouvements.some((m) => m.cle === veut))) setOuvert({ quoi: "payer", role: veut as Cible, tous: Boolean(tous) });
      if (estRoleMini(role) && j.carnet.droits.includes(role)) void fabriquer(role);
      else if (estRoleRire(role) && j.carnet.roles.some((r) => r.cle === role)) setOuvert({ quoi: "ouvert", role });
      else if (j.carnet.droitsMouvement.some((m) => m === role)) void apprendre(role as MouvementMini);
      else if (suite.startsWith("#surprise-")) void voirSurprise(suite.slice(10));
      else if (suite === "#amis") {
        // (il vient de prendre la place d'un ami : il le voit parmi les siens)
        setOnglet("creer");
        setQuiSurScene(true);
      }
      else if (suite === "#cadenas" && j.carnet.cles > 0) setOuvert({ quoi: "cadenas", role: null });
    });
  }, [appel, fabriquer, apprendre, voirSurprise, suivreNotif, jeton]);

  // (un nouvel écran commence toujours en haut, une fois dessiné : sinon son titre reste coupé)
  const ecran = `${onglet} ${ouvert?.quoi ?? ""} ${ecrire}`;
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [ecran]);

  /** 🌅 L'appli est restée ouverte depuis hier : la surprise du jour l'attend quand il y revient (s'il n'était pas en train de faire autre chose). */
  const libre = ouvert === null && !ecrire && ne;
  useAJour(version, onglet, libre && !attente && !boutique && !quiSurScene && Boolean(c?.roles.length));
  /** ⏰ Il a touché une notification pendant la nuit : revenu dans Messages, la table de nuit reprend. */
  useEffect(() => {
    if (!libre || onglet !== "messages" || !reveilEnRoute(jeton)) return;
    const t = window.setTimeout(() => setOuvert({ quoi: "reveil" }), 0);
    return () => window.clearTimeout(t);
  }, [libre, onglet, jeton]);
  const jourOuvert = useRef("");
  useEffect(() => {
    jourOuvert.current ||= jourParis();
    const revenir = () => {
      if (document.visibilityState !== "visible" || jourParis() === jourOuvert.current) return;
      jourOuvert.current = jourParis();
      if (!libre || !doitSeJouer()) return;
      garderVu();
      setOnglet("messages");
      setOuvert({ quoi: "matin" });
    };
    document.addEventListener("visibilitychange", revenir);
    return () => document.removeEventListener("visibilitychange", revenir);
  }, [libre]);

  if (c === undefined)
    return (
      <EcranMini erreur={erreur}>
        {erreur ? (
          <button type="button" className="pm-btn b" onClick={() => void appel("etat")}>
            Réessayer
          </button>
        ) : (
          <p className="pm-sous" role="status">
            Il arrive…
          </p>
        )}
      </EcranMini>
    );
  if (c === null)
    return (
      <EcranMini>
        <h1 style={{ marginTop: 80 }}>Ce lien n’est plus valable.</h1>
        {ALBUM_OUVERT ? (
          <Link className="pm-btn b" style={{ marginTop: 24, textAlign: "center", textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center" }} href="/m/retrouver">
            Retrouver mon Mini-moi
          </Link>
        ) : null}
      </EcranMini>
    );

  if (!c.roles.length)
    return (
      <Naissance
        c={c}
        jeton={jeton}
        ne={(x) => {
          setC(x);
          setOuvert({ quoi: "ouvert", role: x.role });
          window.scrollTo(0, 0);
        }}
        effacer={() =>
          void appel("effacer", {}, "Un instant…").then((j) => {
            if (!j) return;
            garderSurLeTelephone("");
            window.location.assign("/m");
          })
        }
      />
    );
  const moi = c.roles.find((r) => r.cle === c.role) ?? c.roles[0];
  const sien = roleMini(c.role);
  const vie = c.vies.find((v) => v.role === moi.cle);
  const ouvrir = (o: Ouvert) => {
    setErreur("");
    setQuiSurScene(false);
    setQuiSAssoit(false);
    if (o?.quoi === "fil" || o?.quoi === "reponse") setPour(null);
    setOuvert(o);
    window.scrollTo(0, 0);
  };
  /** 🏙️ L’immeuble ; `id` : ce qu’il montre (`vueDuDepart`, dans `crees.tsx`). */
  const aLaCollection = (id = "") => {
    setMini((x) => ({ id, tour: x.tour + 1 }));
    setBoutique(false);
    setEcrire(false);
    setPour(null);
    setOnglet("minis");
    ouvrir(null);
  };
  /** Un Mini-moi qu’il n’a pas : ce qui le fait venir. */
  const avoir = (role: RoleMini, f: Facon) => {
    if (f === "ouvrir") void fabriquer(role);
    else if (f === "cadenas") ouvrir({ quoi: "cadenas", role });
    else if (f === "payer") ouvrir({ quoi: "payer", role });
    else if (f === "voir") ouvrir({ quoi: "facons", role });
  };
  const essayerRire = (role: RoleMini) => void appel("essayer-rire", { role }, "Il se déguise. Une petite minute…").then((j) => j && ouvrir({ quoi: "ouvert", role }));
  const inviter = () => {
    ouvrir({ quoi: "inviter" });
    void appel("places");
  };
  const toutEffacer = async () => {
    if (!window.confirm("Tout effacer, pour toujours ? Tous tes Mini-moi, tes souvenirs et ton avis.")) return;
    if (await appel("effacer", {}, "On efface…")) {
      garderSurLeTelephone("");
      setC(null);
    }
  };
  if (c.billet?.dort) return <MonBillet c={c} billet={c.billet} erreur={erreur} attente={attente} effacer={() => void toutEffacer()} />;
  if (ouvert?.quoi === "billet" && c.billet) return <MonBillet c={c} billet={c.billet} erreur={erreur} attente={attente} retour={() => ouvrir(null)} />;
  /** (en quittant « Il est à toi » ou ses places à offrir : ses conversations, ou ses Mini-moi) */
  const apresLui = (o: Onglet) => {
    setPour(null);
    setOnglet(o);
    ouvrir(null);
  };
  if (ouvert?.quoi === "inviter") return <Inviter c={c} photo={c.photo} erreur={erreur} retour={() => ouvrir(null)} messages={() => apresLui("messages")} envoyee={(place) => void appel("place-envoyee", { place })} />;
  if (ouvert?.quoi === "cadenas" && c.cles > 0)
    return (
      <OuvrirUnCadenas
        c={c}
        choisi={ouvert.role}
        erreur={erreur}
        attente={attente}
        retour={() => ouvrir(null)}
        ouvrir={(x) => void (mouvementMini(x) ? apprendre(x as MouvementMini) : fabriquer(x as RoleMini))}
      />
    );
  if (ouvert?.quoi === "facons")
    return (
      <Vendre
        key={ouvert.role}
        c={c}
        cible={ouvert.role}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(null)}
        inviter={inviter}
        fabriquer={(x) => void (mouvementMini(x) ? apprendre(x as MouvementMini) : fabriquer(x as RoleMini))}
        cadenas={(role) => ouvrir({ quoi: "cadenas", role })}
        revenir={(role) => ouvrir({ quoi: "revenir", role })}
        payer={(role) => ouvrir({ quoi: "payer", role })}
      />
    );
  if (ouvert?.quoi === "rire") {
    const { role } = ouvert;
    return (
      <PourRire
        c={c}
        role={role}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(null)}
        garder={() => ouvrir({ quoi: "payer", role })}
        essayer={() => essayerRire(role)}
      />
    );
  }
  if (ouvert?.quoi === "revenir") return <JeReviens c={c} role={ouvert.role} retour={() => ouvrir({ quoi: "facons", role: ouvert.role })} />;
  if (ouvert?.quoi === "payer")
    return (
      <Payer
        c={c}
        role={ouvert.role}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(essaye?.role === ouvert.role ? { quoi: "fil", id: essaye.ami } : onglet === "minis" && mini.id === `pres-${ouvert.role}` ? null : !estRoleRire(ouvert.role) ? { quoi: "facons", role: ouvert.role } : c.roles.some((r) => r.cle === ouvert.role) ? null : { quoi: "rire", role: ouvert.role })}
        offrir={(code) =>
          void appel("utiliser-code", { role: ouvert.role, code }, "On regarde ton code…").then((j) => {
            // (🤡 celui de son essai est déjà fait : il est à lui tout de suite)
            if (j?.carnet && estRoleRire(ouvert.role) && j.carnet.roles.some((r) => r.cle === ouvert.role)) ouvrir({ quoi: "ouvert", role: ouvert.role });
            else if (j) void (mouvementMini(ouvert.role) ? apprendre(ouvert.role as MouvementMini) : fabriquer(ouvert.role as RoleMini));
          })
        }
        acheter={(accord) =>
          void appel("acheter", { role: ouvert.role, renonce: true, accord }, "On ouvre le paiement…").then((j) => {
            if (j?.url) window.location.assign(j.url);
          })
        }
        tous={ouvert.tous}
        caisse={{
          solde: credits?.solde ?? null,
          prendre: (tous) =>
            void appel("prendre", { role: ouvert.role, tous }, "Un instant…").then((j) => {
              void relireCredits();
              if (!j?.carnet) return;
              // (🤡 celui de son essai est déjà fait : il est à lui tout de suite)
              if (estRoleRire(ouvert.role) && j.carnet.roles.some((r) => r.cle === ouvert.role)) ouvrir({ quoi: "ouvert", role: ouvert.role });
              else void (mouvementMini(ouvert.role) ? apprendre(ouvert.role as MouvementMini) : fabriquer(ouvert.role as RoleMini));
            }),
          enAvoir: (ilFaut, tous) => ouvrir({ quoi: "credits", ilFaut, pour: pourPrendre(ouvert.role, tous), apres: { quoi: "payer", role: ouvert.role, tous } }),
        }}
      />
    );
  if (ouvert?.quoi === "credits" && credits)
    return (
      <EcranMini>
        <AvoirDesCredits jeton={jeton} credits={credits} ilFaut={ouvert.ilFaut} pour={ouvert.pour} retour={() => ouvrir(ouvert.apres)} recu={setCredits} />
      </EcranMini>
    );
  if (ouvert?.quoi === "place-ami" && c.placeAmi) return <PlaceAmi c={c} fini={() => apresLui("messages")} />;
  const amiEssaye = ouvert?.quoi === "ouvert" && essaye?.role === ouvert.role ? c.amis.find((a) => a.id === essaye.ami) : undefined;
  if (ouvert?.quoi === "ouvert")
    return (
      <IlEstAToi
        c={c}
        role={ouvert.role}
        retrouver={amiEssaye ? { prenom: amiEssaye.prenom, faire: () => void appel("role", { role: ouvert.role }).then(() => (setEssaye(null), setOnglet("messages"), ouvrir({ quoi: "fil", id: amiEssaye.id }))) } : ouvert.role === "normal" && enRoute.length ? { prenom: enRoute.at(-1)!.prenom, faire: () => window.location.assign(`/m/mot/${enRoute.at(-1)!.lettre}`) } : undefined}
        ecrire={() => (ouvert.role === "normal" && c.placeAmi ? ouvrir({ quoi: "place-ami" }) : apresLui("messages"))}
        voir={() => {
          if (c.minis) return (setEssaye(null), aLaCollection(`neuf-${ouvert.role}`));
          apresLui("creer");
          setQuiSurScene(true);
        }}
      />
    );
  const x = ouvert?.quoi === "souvenir" ? c.souvenirs.find((y) => y.id === ouvert.id) : undefined;
  if (x)
    return (
      <UnSouvenir
        c={c}
        x={x}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(null)}
        refaire={() => {
          if (x.scene && x.scene.idee !== "jour") return (setPour(null), ouvrir({ quoi: "scene", depart: x.scene, no: 0 }));
          setPour(null);
          setOnglet("creer");
          ouvrir(null);
        }}
        retirer={() => void appel("retirer-souvenir", { id: x.id }, "On le retire…").then((j) => j && ouvrir(null))}
      />
    );
  /** 💬 Ce que « Créer » doit savoir d'un ami de « Messages ». */
  const pourLui = (id: string): Pour | null => {
    const a = c.amis.find((y) => y.id === id);
    if (a) return { quoi: "fil", id, prenom: a.prenom, image: a.montre?.image ?? "" };
    const r = c.lettres.reponses.find((y) => y.id === id);
    return r ? { quoi: "reponse", id, prenom: r.prenom, image: "" } : null;
  };
  /** 🎬 « Créer », pour cet ami, ou pour qui il voudra. */
  const creer = (id = "") => {
    setPour(pourLui(id));
    setEcrire(false);
    setOnglet("creer");
    ouvrir(null);
  };
  /** 😈 Faire parler un ami : dans la photo, avec ce qu'il prête (sinon, lui demander). */
  const surprendre = (id: string, role?: RoleMini) => {
    const a = c.amis.find((y) => y.id === id);
    if (a?.prets.length && !pour) setPour(pourLui(id));
    if (a?.prets.length) ouvrir({ quoi: "scene", depart: { idee: "photo", avec: [{ ami: id, role: role ?? a.prets[0].cle }] }, no: Date.now() });
    else ouvrir({ quoi: "ami", id });
  };
  const toucherMouvement = (m: MouvementMini) => {
    const x = c.mouvements.find((y) => y.cle === m);
    if (x) {
      if (x.pret) ouvrir({ quoi: "scene", depart: { idee: "balade", mouvement: m }, no: Date.now() });
    } else if (c.droitsMouvement.includes(m)) void apprendre(m);
    else ouvrir({ quoi: c.cles > 0 ? "cadenas" : "facons", role: m });
  };
  const avecUnAmi = () => {
    const a = c.amis.find((y) => y.prets.length) ?? c.amis[0];
    if (a) surprendre(a.id);
    else inviter();
  };
  const ouvrirFil = (a: AmiPublic) => void (a.surprise ? voirSurprise(a.surprise) : a.vue ? voirSurprise(a.vue).then(() => appel("fil", { ami: a.id })) : ouvrir({ quoi: "fil", id: a.id }));
  /** (en sortant d'une conversation : les pastilles à jour) */
  const versMessages = () => {
    setPour(null);
    setEcrire(false);
    setOnglet("messages");
    ouvrir(null);
    void appel("etat");
  };
  const nouveaux = aLire(c) + prosALire(mesPros) + c.veulent.length;
  const nav = (
    <nav className="pm-nav trois" aria-label="Menu">
      {(
        [
          ["messages", "Messages"],
          ...(c.minis ? ([["minis", "Mini-moi"]] as const) : []),
          ["moi", "Moi"],
        ] as const
      ).map(([cle, nom]) => (
        <button
          key={cle}
          type="button"
          aria-current={(onglet === "creer" ? "messages" : onglet) === cle ? "page" : undefined}
          onClick={() => {
            ouvrir(null);
            setOnglet(cle);
            setEssaye(null);
            setPour(null);
            setBoutique(false);
            setNeuf("");
            setEcrire(false);
            if (cle === "minis") setMini((x) => ({ id: "", tour: x.tour + 1 }));
            // (💌 une réponse a pu arriver)
            if (cle === "messages") {
              setChezLesPros(false);
              void appel("etat");
              void appel("pros");
            }
          }}
          data-onglet-mini={cle}
        >
          {cle === "moi" ? (
            <span className="pm-rond">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={moi.image} alt="" />
            </span>
          ) : (
            <Trace t={cle === "minis" ? "visage" : cle} taille={26} />
          )}
          {cle === "messages" && nouveaux ? (
            <i className="pm-pastille" aria-label={`${nouveaux} à voir`} style={{ fontStyle: "normal" }} data-pastille>
              {nouveaux}
            </i>
          ) : null}
          {/* (l'appli s'ouvre sur Messages : un cadenas à ouvrir ou un rendez-vous l'attend à côté) */}
          {cle === "minis" && onglet !== "minis" && (c.cles > 0 || (c.droits.length > 0 && !c.seFabriquent.length) || c.billet) ? <i className="pm-point" role="img" aria-label="Du nouveau" data-a-ouvrir /> : null}
          <span>{nom}</span>
        </button>
      ))}
    </nav>
  );

  const previens = () => ouvrir({ quoi: "previens" });
  const garde1 = quiGarde(c.roles, moi.cle);
  const gardien = c.roles.find((r) => r.cle === garde1) ?? moi;
  const leGardien = { role: gardien.cle, image: gardien.image, vie: c.vies.find((v) => v.role === gardien.cle) };
  /** 🌅 La surprise du jour, avec les siens (`null` : ce téléphone ne sait pas la jouer). */
  const cleMatin = matinDuJour(jourParis());
  const monMatin = saitJouer()
    ? {
        matin: cleMatin,
        acteurs: quiJoue(cleMatin, c.roles.map((r) => r.cle), moi.cle).map((role) => ({
          role,
          image: c.roles.find((r) => r.cle === role)!.image,
          clip: c.gestes?.find((g) => g.role === role && g.geste === "numero")?.clip ?? c.gestes?.find((g) => g.role === role && g.geste === "rire")?.clip,
        })),
      }
    : null;
  /** Les trois petits boutons de « Messages » : la surprise, les vidéos, son gardien. */
  const boutons = (
    <>
      {monMatin ? (
        <BoutonDuMatin
          ouvrir={() => {
            garderVu();
            setEcrire(false);
            setOnglet("messages");
            ouvrir({ quoi: "matin" });
          }}
        />
      ) : null}
      <BoutonDesVideos
        duJour={duJour}
        ici={ouvert?.quoi === "videos"}
        ouvrir={() => {
          setEcrire(false);
          setOnglet("messages");
          // (l'appli est restée ouverte depuis hier)
          if (duJour?.jour !== jourParis()) void appel("videos").then(() => ouvrir({ quoi: "videos" }));
          else ouvrir({ quoi: "videos" });
        }}
      />
      <BoutonDuGardien
        {...leGardien}
        ici={ouvert?.quoi === "garde"}
        ouvrir={() => {
          setEcrire(false);
          setOnglet("messages");
          ouvrir({ quoi: "garde" });
          // (les adresses de ses photos ne servent qu'un jour)
          void appel("garde");
        }}
      />
    </>
  );
  /** 💬 Ses conversations : la page, et le côté gauche de chacune sur un ordinateur. */
  const vers = {
    creer: () => creer(),
    ouvrir: ouvrirFil,
    voirReponse: (id: string) => ouvrir({ quoi: "reponse", id }),
    voirDemande: (id: string) => ouvrir({ quoi: "demande", id }),
    donnerSaPlace: () => ouvrir({ quoi: "place-ami" }),
    ecrire: () => {
      ouvrir(null);
      setOnglet("messages");
      setEcrire(true);
    },
  };
  const ouvrirPro = (id: string) => ouvrir({ quoi: "pro", id });
  // (sans pro qu'il connaisse, Messages reste comme avant)
  const prosIci = chezLesPros && mesPros?.pros.length ? mesPros : null;
  /** 🔳🔗 Au-dessus de ses conversations : qui veut être son ami, et celles d'avant son Mini-moi. */
  const enHaut = prosIci || (!c.veulent.length && !enRoute.length) ? null : (
    <>
      {c.veulent.length ? (
        <button type="button" className="pm-pilule" style={{ alignSelf: "stretch" }} onClick={() => ouvrir({ quoi: "qr" })} data-qui-veut={c.veulent.length}>
          {c.veulent.length > 1 ? `${c.veulent.length} personnes veulent t’ajouter` : `${c.veulent[0].prenom} veut t’ajouter`}
        </button>
      ) : null}
      {enRoute.map((x) => (
        <a key={x.lettre} className="pm-pilule b pm-verre" style={{ alignSelf: "stretch" }} href={`/m/mot/${x.lettre}`} data-en-route={x.lettre}>
          Ta conversation avec {x.prenom}
        </a>
      ))}
    </>
  );
  const onglets = mesPros?.pros.length ? <OngletsMessages pros={Boolean(prosIci)} neufs={prosALire(mesPros)} changer={(p) => (setChezLesPros(p), setEcrire(false), setOnglet("messages"), ouvrir(null))} /> : null;
  const liste = (actif: string, ici = false) => <MesConversations c={c} onglets={enHaut ? <>{onglets}{enHaut}</> : onglets} pros={prosIci ? <ListeDesPros m={prosIci} actif={actif} ouvrir={ouvrirPro} ecrire={(cle, oui) => void appel("pro-ecrire", { cle, oui })} /> : undefined} boutons={boutons} actif={actif} ici={ici} {...vers} />;
  const versCollection = c.minis ? () => aLaCollection() : null;
  const quiSAssoitIci = quiSAssoit ? (
    <QuiSAssoit
      c={c}
      fermer={() => setQuiSAssoit(false)}
      choisir={(role) => {
        setQuiSAssoit(false);
        if (!c.roles.some((r) => r.cle === role)) return c.minis ? aLaCollection(`pres-${role}`) : ouvrir({ quoi: "facons", role });
        if (role !== c.role) void appel("role", { role });
      }}
      inventer={c.minis ? () => aLaCollection("creer") : undefined}
    />
  ) : null;
  const deMessages = { collection: versCollection ? <BoutonCollection c={c} faire={versCollection} /> : undefined, collectionSerree: versCollection ? <BoutonCollection serre c={c} faire={versCollection} /> : undefined, jeton, previens, moi: { role: moi.cle, image: moi.image, vie }, appel, erreur, attente, nav, garder: async (texte: string, de?: string) => Boolean(await appel("garder", { texte, de })), cote: liste(ouvert && "id" in ouvert ? (ouvert.id ?? "") : "") };
  const payerLeReste = () => ouvrir({ quoi: "facons", role: TRIO.find((r) => !c.roles.some((x) => x.cle === r)) ?? "normal" });
  if (ouvert?.quoi === "qr")
    return (
      <MonQr
        c={c}
        jeton={jeton}
        image={moi.image}
        vie={vie}
        appel={appel}
        erreur={erreur}
        attente={attente}
        retour={() => ouvrir(null)}
        versFil={(id) => {
          setOnglet("messages");
          ouvrir({ quoi: "fil", id });
        }}
        versReponse={(id) => {
          setOnglet("messages");
          ouvrir({ quoi: "reponse", id });
        }}
        donnerSaPlace={() => ouvrir({ quoi: "place-ami" })}
      />
    );
  if (ouvert?.quoi === "previens") return <Previens {...deMessages} email={c.compte.email} fini={() => ouvrir(null)} />;
  const sesAmis = [...c.amis.map((a) => ({ id: a.id, prenom: a.prenom, image: a.prets[0]?.image, quoi: "fil" as const })), ...c.lettres.reponses.filter((r) => r.texte !== null).map((r) => ({ id: r.id, prenom: r.prenom, image: undefined, quoi: "reponse" as const }))];
  const enScene = (role: RoleMini) => {
    const r = c.roles.find((x) => x.cle === role);
    return r && { role: r.cle, image: r.image, vie: c.vies.find((v) => v.role === r.cle) };
  };
  if (ouvert?.quoi === "reveil") return <Reveil c={c} jeton={jeton} avoir={avoir} fermer={versMessages} />;
  if (ouvert?.quoi === "matin" && monMatin) {
    const apres = () => (estInstallee() && aProposer(jeton, true) ? ouvrir({ quoi: "previens" }) : versMessages());
    return (
      <EcranMini
        plein
        decor={moi.cle}
        dessus={
          cleMatin === "immeuble" ? (
            <MonImmeuble
              matin={monMatin}
              assis={gardien.image}
              prenom={c.prenom}
              amis={sesAmis}
              erreur={erreur}
              envoyer={async (a, matin, mot) => Boolean(await appel("piece", { ...(a.quoi === "fil" ? { ami: a.id } : { id: a.id }), piece: { quoi: "matin", ...matin, mot } }))}
              avecMaVoix={(a, matin) => ouvrir({ quoi: a.quoi, id: a.id, matin })}
              nouvelAmi={c.lettres.droit === "non" ? undefined : (matin, mot) => ouvrir({ quoi: "montrer", matin, mot })}
              parti={(a) => (a.quoi === "fil" ? ouvrirFil(c.amis.find((x) => x.id === a.id)!) : ouvrir({ quoi: a.quoi, id: a.id }))}
              fermer={apres}
            />
          ) : (
            <MonMatin
              matin={monMatin}
              assis={gardien.image}
              prenom={c.prenom}
              amis={sesAmis}
              envoyer={(a, matin) => ouvrir({ quoi: a.quoi, id: a.id, matin })}
              nouvelAmi={c.lettres.droit === "non" ? undefined : (matin) => ouvrir({ quoi: "montrer", matin })}
              fermer={apres}
            />
          )
        }
      >
        {null}
      </EcranMini>
    );
  }
  if (ouvert?.quoi === "videos" && duJour)
    return (
      <EcranMini
        plein
        decor={moi.cle}
        attente={attente}
        nav={nav}
        cote={deMessages.cote}
        tchat="liste videos sans-nav"
        dessus={
          <VideosDuJour
            duJour={duJour}
            moi={deMessages.moi}
            demon={enScene("demon")}
            gestes={c.gestes}
            filmer={async (role, reaction) => (await appelMini<{ clip: string; attend: boolean }>({ jeton, action: "reaction-filmee", role, reaction }).then((r) => (r.erreur === undefined ? { clip: r.clip ?? "", attend: Boolean(r.attend) } : null)))}
            amis={sesAmis}
            gardien={leGardien.image}
            youtubeurs={{
              connus: async () => {
                const r = await appelMini<{ connus: ChaineSuivie[] }>({ jeton, action: "youtubeurs" });
                return r.erreur === undefined ? (r.connus ?? []) : [];
              },
              trouver: async (lien) => {
                const r = await appelMini<{ chaine: ChaineSuivie }>({ jeton, action: "trouver-youtubeur", lien });
                return (r.erreur === undefined ? r.chaine : r.erreur) ?? "Ça n’a pas marché. Réessaie.";
              },
              garder: async (ids) => ((await appel("mes-youtubeurs", { ids })) ? "" : "Ça n’a pas marché. Réessaie."),
            }}
            refusee={(video) => void appelMini({ jeton, action: "video-refusee", video })}
            choisir={async (passions) => Boolean(await appel("passions", { passions }))}
            garder={async (texte) => Boolean(await appel("garder", { texte }))}
            montrer={(a, moment) => ouvrir({ quoi: a.quoi, id: a.id, moment })}
            nouvelAmi={c.lettres.droit === "non" ? undefined : (moment) => ouvrir({ quoi: "montrer", moment })}
            retour={versMessages}
          />
        }
      >
        {null}
      </EcranMini>
    );
  if (ouvert?.quoi === "montrer") return <NouveauMessage {...deMessages} minis={c.roles.flatMap((r) => enScene(r.cle) ?? [])} moi={(ouvert.moment && enScene(ouvert.moment.role)) ?? deMessages.moi} moment={ouvert.moment} matin={ouvert.matin} mot={ouvert.mot} droit={c.lettres.droit} email={c.compte.email} fini={versMessages} />;
  if (ouvert?.quoi === "garde")
    return (
      <MonGardien
        {...deMessages}
        gardien={leGardien}
        choses={garde}
        amis={sesAmis}
        envoyerA={(a, brouillon) => ouvrir({ quoi: a.quoi, id: a.id, brouillon })}
        retour={versMessages}
      />
    );
  const reponse = ouvert?.quoi === "reponse" ? c.lettres.reponses.find((r) => r.id === ouvert.id) : undefined;
  if (reponse)
    return (
      <UneReponse
        key={reponse.id}
        roles={c.roles}
        gestes={c.gestes}
        payer={payerLeReste}
        creer={() => creer(reponse.id)}
        {...deMessages}
        email={Boolean(c.compte.email)}
        x={reponse}
        gratuit={Boolean(c.placeAmi)}
        brouillon={ouvert?.quoi === "reponse" ? ouvert.brouillon : undefined}
        moment={ouvert?.quoi === "reponse" ? ouvert.moment : undefined}
        matin={ouvert?.quoi === "reponse" ? ouvert.matin : undefined}
        retour={versMessages}
        decider={(quoi) => void appel("reponse", { id: reponse.id, quoi }, "Un instant…").then((j) => j && quoi !== "lire" && versMessages())}
      />
    );
  const table = ouvert?.quoi === "pro" ? mesPros?.tables.find((t) => t.id === ouvert.id) : undefined;
  if (table)
    return (
      <EcranMini plein decor={moi.cle} nav={nav} cote={deMessages.cote} tchat="liste table sans-nav" dessus={<TableDuPro key={table.id} t={table} moi={moi.image} erreur={erreur} retour={() => ouvrir(null)} vu={() => void appel("pro-vu", { table: table.id })} prendre={async (heure) => Boolean(await appel("pro-heure", { table: table.id, heure }))} />}>
        {null}
      </EcranMini>
    );
  const demande = ouvert?.quoi === "demande" ? c.demandes.find((d) => d.id === ouvert.id) : undefined;
  if (demande)
    return <UneDemande d={demande} attente={attente} erreur={erreur} retour={versMessages} repondre={(oui) => void appel("repondre-pro", { demande: demande.id, oui }, "Un instant…").then((j) => j && !oui && versMessages())} />;
  if (ouvert?.quoi === "raconter") {
    const { de } = ouvert;
    const fini = (id = "") => {
      setNeuf(id);
      ouvrir(null);
    };
    return (
      <Raconter
        key={de.id ?? de.cle ?? "libre"}
        de={de}
        role={moi.cle}
        image={moi.image}
        vie={vie}
        erreur={erreur}
        attente={attente}
        retour={() => ouvrir(null)}
        coller={(x) => void appel("coller", { id: de.id, question: de.cle, ...x }, "On colle…").then((j) => j && fini(de.id ? "" : j.histoire))}
        passer={de.cle ? () => void appel("pas-envie", { question: de.cle }, "Un instant…").then((j) => j && fini()) : undefined}
        jeter={de.id ? () => void appel("jeter", { id: de.id }, "On la jette…").then((j) => j && fini()) : undefined}
      />
    );
  }
  if (ouvert?.quoi === "preter") return <Preter c={c} erreur={erreur} retour={() => ouvrir(null)} preter={(role, oui) => void appel("preter", { role, oui })} />;
  if (ouvert?.quoi === "partie") return <SurprisePartie jeton={ouvert.jeton} pour={ouvert.pour} encore={avecUnAmi} retour={versMessages} />;
  if (ouvert?.quoi === "surprise") {
    const { x: vue } = ouvert;
    return (
      <LaSurprise
        x={vue}
        attente={attente}
        erreur={erreur}
        retour={versMessages}
        meVenger={() => surprendre(vue.ami)}
        encore={avecUnAmi}
        retirer={() => window.confirm("La retirer ? Elle disparaît pour tout le monde.") && void appel("retirer-surprise", { surprise: vue.jeton }, "On la retire…").then((j) => j && versMessages())}
      />
    );
  }
  const ami = ouvert?.quoi === "ami" || ouvert?.quoi === "fil" ? c.amis.find((y) => y.id === ouvert.id) : undefined;
  if (ami && ouvert?.quoi === "ami")
    return (
      <UnAmi
        a={ami}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(null)}
        jouer={(role) => surprendre(ami.id, role)}
        demander={async (role) => Boolean(await appel("demander", { ami: ami.id, role }))}
        ecrire={() => ouvrir({ quoi: "fil", id: ami.id })}
        quitter={() => void appel("quitter-ami", { ami: ami.id }, "Un instant…").then((j) => j && ouvrir(null))}
      />
    );
  if (ami && ouvert?.quoi === "fil")
    return (
      <Conversation key={ami.id} {...deMessages} avoir={(role, f) => (setEssaye({ role, ami: ami.id }), avoir(role, f))} inventer={c.minis ? () => aLaCollection("creer") : undefined} c={c} a={ami} brouillon={ouvert.brouillon} emoticone={ouvert.emoticone} versMinis={(id) => suivreNotif(`#mini-${id}`, c)} moment={ouvert.moment} matin={ouvert.matin} quitter={() => void appel("quitter-ami", { ami: ami.id }, "Un instant…").then((j) => j && versMessages())} retour={versMessages} voir={(s) => void voirSurprise(s)} preter={(role) => void appel("preter", { role, oui: true })} creer={() => creer(ami.id)} payer={payerLeReste} signaler={() => void appel("signaler-ami", { ami: ami.id }, "Un instant…").then((j) => j && versMessages())} />
    );
  /** « Qui est sur la scène ? » : à l'accueil, et dans l'atelier. */
  const quiEstLa = quiSurScene ? (
    <QuiSurLaScene
      c={c}
      fermer={() => setQuiSurScene(false)}
      choisir={(role) => {
        setQuiSurScene(false);
        if (role !== c.role) void appel("role", { role });
        // (🤡 il fait son numéro, chaque fois qu'on le choisit)
        setNumeros((n) => ({ role, tour: n.tour + 1, fini: false }));
      }}
      ouvrir={(role) => ouvrir(estRoleRire(role) && !c.droits.includes(role) && !c.seFabriquent.includes(role) ? { quoi: "rire", role } : { quoi: "facons", role })}
      ouvrirMouvement={toucherMouvement}
      ouvrirAmi={(id) => ouvrir({ quoi: "ami", id })}
      inviter={c.commerce ? inviter : undefined}
    />
  ) : null;
  /** (sur un ordinateur, « Messages » et le menu restent à gauche) */
  const chez = { nav, cote: liste(pour?.id ?? "") };
  /** En sortant de « Créer » : la conversation d'où il vient, ou « Messages ». */
  const sortir = () => {
    if (!pour || pour.quoi === "garde") return versMessages();
    setOnglet("messages");
    ouvrir({ quoi: pour.quoi, id: pour.id });
  };
  if (ouvert?.quoi === "scene")
    return (
      <Studio
        chez={chez}
        pour={pour ?? undefined}
        key={`${ouvert.depart.idee} ${ouvert.no}`}
        c={c}
        depart={ouvert.depart}
        retour={() => (onglet === "creer" || !pour ? ouvrir(null) : sortir())}
        changer={() => setQuiSurScene(true)}
        feuille={quiEstLa}
        garder={async (scene) => Boolean(await appel("scene", scene))}
        preter={(role) => void appel("preter", { role, oui: true })}
        surprendre={async (o) => {
          const j = await appel("surprise", o);
          if (!j?.surprise) return false;
          // (💬 pour lui, et avec lui dedans : elle l'attend déjà dans leur conversation)
          if (pour && o.amis.length === 1 && o.amis[0].id === pour.id) return (sortir(), true);
          ouvrir({ quoi: "partie", jeton: j.surprise, pour: o.amis.map((a) => c.amis.find((y) => y.id === a.id)?.prenom ?? "Ton ami") });
          return true;
        }}
        encore={() => {
          setOnglet("creer");
          ouvrir(null);
        }}
        erreur={erreur}
      />
    );

  const essai = c.rire.essai?.role === moi.cle ? c.rire.essai : null;
  /** Ce qui l'attend, une chose à la fois (dans « Mini-moi » : ses surprises, elles, sont déjà dans « Messages »). */
  const rappel: Rappel | null = sait
        ? { mot: "Il sait marcher !", ouvrir: () => (setAttendu(null), toucherMouvement(sait.cle)), attributs: { "data-il-sait-marcher": sait.cle } }
      : c.cles > 0
        ? { mot: `Ouvrir ${c.cles > 1 ? `${c.cles} cadenas` : "un cadenas"}`, ouvrir: () => ouvrir({ quoi: "cadenas", role: null }), attributs: { "data-j-ouvre": "" } }
        : c.droits.length && !c.seFabriquent.length
          ? { mot: c.droits.length > 1 ? `${c.droits.length} Mini-moi à ouvrir` : "Un Mini-moi à ouvrir", ouvrir: () => ouvrir({ quoi: "facons", role: c.droits[0] }), attributs: { "data-droits": "" } }
          : essai
            ? { mot: `Jusqu’à ${jusqua(essai.fin)}${c.vente ? `. Le garder : ${enCreditsEtEuros(CREDITS_RIRE)}` : ""}`, ouvrir: () => c.vente && ouvrir({ quoi: "payer", role: moi.cle }), attributs: { "data-garder-l-essai": "" } }
            : c.billet
              ? { mot: `${c.billet.ami} t’attend : ${c.billet.commerce}`, ouvrir: () => ouvrir({ quoi: "billet" }), attributs: { "data-voir-billet": "" } }
              : null;
  const laBoutique = boutique ? (
    <Boutique
      c={c}
      credits={credits}
      fermer={() => setBoutique(false)}
      acheter={() => ouvrir({ quoi: "credits", pour: "boutique", apres: null })}
      prendre={(role, tous) => (tous || estRoleRire(role) ? ouvrir({ quoi: "payer", role, tous }) : ouvrir({ quoi: "facons", role }))}
      films={() => {
        setBoutique(false);
        versMessages();
      }}
    />
  ) : null;
  if (onglet === "minis" && c.minis)
    return (
      <OngletMinis
        key={mini.tour}
        jeton={jeton}
        moi={{ image: moi.image, vie }}
        nav={nav}
        amis={c.amis}
        depart={mini.id}
        c={c}
        chez={{
          attente,
          erreur,
          devant: (role) => setMini((x) => ({ ...x, id: role && `pres-${role}` })),
          partout: (role) => void appel("role", { role }),
          scene: (role) => void (role === c.role ? Promise.resolve(true) : appel("role", { role })).then((j) => j && creer()),
          avoir,
          autrement: (role) => ouvrir({ quoi: "facons", role }),
          essayer: essayerRire,
        }}
        rappel={rappel}
        boutique={c.vente ? () => setBoutique(true) : undefined}
        feuille={laBoutique}
        envoyer={(ami, id) => {
          setOnglet("messages");
          ouvrir({ quoi: "fil", id: ami, emoticone: id });
        }}
      />
    );
  if (onglet === "messages") return <Messages {...deMessages} places={
          <>
            <PlaceDuReveil c={c} jeton={jeton} ici={moi.cle} ouvrir={() => ouvrir({ quoi: "reveil" })} />
            {c.trois ? <PlaceDuSoir jeton={jeton} trois={c.trois} moi={{ cle: moi.cle, image: moi.image }} minis={c.roles} appel={appel} amis={(id) => ouvrir({ quoi: "fil", id })} /> : null}
          </>
        } changer={() => setQuiSAssoit(true)} feuille={quiSAssoitIci} c={c} ecrire={ecrire} fini={() => setEcrire(false)} liste={liste("", true)} vers={vers} pros={prosIci ? prosAssis(prosIci, ouvrirPro) : undefined} />;
  if (ouvert?.quoi === "abonnement") return <MonAbonnement jeton={jeton} retour={() => ouvrir({ quoi: "compte" })} />;
  if (onglet === "moi" || ouvert?.quoi === "compte") {
    const n = c.souvenirs.length;
    const vides = Math.max(0, 6 - n);
    const envoyer = async () => {
      await partagerLien("Mon Mini-moi, à garder pour moi :", `${window.location.origin}/m/${jeton}`);
    };
    const scenes = (
      <div className="pm-souvenirs">
        {c.souvenirs.map((x) => {
          const r = c.roles.find((y) => y.cle === x.role) ?? moi;
          return (
            <button key={x.id} type="button" className="pm-souvenir" onClick={() => ouvrir({ quoi: "souvenir", id: x.id })} aria-label={`${x.lieu || x.phrase}, le ${jourEnMots(x.le)}`} data-souvenir={x.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {x.photo ? <img src={x.photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null}
              {/* (une scène composée ici est déjà complète) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {x.scene ? null : <img src={r.image} alt="" style={{ position: "absolute", left: "50%", bottom: -6, height: 90, maxWidth: "none", transform: "translateX(-50%)" }} />}
            </button>
          );
        })}
        {Array.from({ length: vides }, (_, i) => (
          <div key={i} className="pm-souvenir vide" aria-hidden="true">
            ?
          </div>
        ))}
      </div>
    );
    const reglages = (
      <>
        <RegleNotif jeton={jeton} ouvrir={previens} />
        <RegleAbonnement jeton={jeton} ouvrir={() => ouvrir({ quoi: "abonnement" })} />
        <Link className="pm-lien" style={{ alignSelf: "center", display: "flex", alignItems: "center" }} href="/m/retractation" data-renoncer>
          Un achat à annuler ? Renoncer au contrat ici
        </Link>
        <button type="button" className="pm-regle" role="switch" aria-checked={c.figurant === true} onClick={() => void appel("figurant", { oui: c.figurant !== true })} data-regle-figurant style={{ marginTop: 22 }}>
          <span style={{ flex: 1 }}>
            <b>Les commerçants de {c.ville}</b>
            <small>{c.figurant ? "Peuvent me demander de jouer" : "Ne peuvent pas me demander (à partir de 18 ans)"}</small>
          </span>
          <span className="pm-inter">
            <i />
          </span>
        </button>
        <button type="button" className="pm-btn b" style={{ marginTop: 12 }} onClick={() => ouvrir({ quoi: "preter" })} data-preter-les-miens>
          Prêter mes Mini-moi
        </button>
        <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={() => void envoyer()} data-mon-lien>
          M’envoyer mon lien
        </button>
        <button
          type="button"
          className="pm-lien"
          onClick={() => void toutEffacer()}
          data-effacer-mini
        >
          Tout effacer
        </button>
      </>
    );
    if (ouvert?.quoi === "compte")
      return (
        <MonCompte
          c={c}
          erreur={erreur}
          attente={attente}
          retour={() => ouvrir(null)}
          envoyer={async (email) => Boolean(await appel("code", { email }, "Le code part…"))}
          valider={async (email, code) => {
            const j = await appel("poser-email", { email, code }, "Un instant…");
            return j && { autre: j.autre };
          }}
          garder={async (x) => Boolean(await appel("profil", x))}
        >
          {reglages}
        </MonCompte>
      );
    if (c.album) {
      const a = c.album;
      return (
        <Album
          c={c}
          a={a}
          image={moi.image}
          vie={vie}
          quiJoue={() => setQuiSAssoit(true)}
          collection={deMessages.collection}
          facade={versCollection ? <Facade c={c} ouvrir={versCollection} /> : undefined}
          feuille={quiSAssoitIci}
          donnerVie={() => void appel("donner-vie", {}, "Il se prépare…")}
          nav={nav}
          neuf={neuf}
          erreur={erreur}
          attente={attente}
          monCompte={() => ouvrir({ quoi: "compte" })}
          ajouter={() => ouvrir({ quoi: "qr" })}
          repondre={() => a.demande && ouvrir({ quoi: "raconter", de: { cle: a.demande.cle, question: a.demande.texte, dit: a.demande.dit, texte: "", public: "amis" } })}
          raconter={() => ouvrir({ quoi: "raconter", de: { question: "", dit: "Je t’écoute.", texte: "", public: "amis" } })}
          changer={(h) => ouvrir({ quoi: "raconter", de: { id: h.id, question: h.question, dit: "On change quoi ?", texte: h.texte, public: h.public } })}
        >
          <h2 style={{ marginTop: 30 }}>Mes scènes</h2>
          <p style={{ margin: "2px 0 0", fontSize: 15, color: "#d9cbe4" }}>
            <span data-nb-souvenirs>
              {n} souvenir{n > 1 ? "s" : ""}
            </span>
            , né {c.commerce ? `${chezQui(c.commerce)} ` : ""}le {jourEnMots(c.ne)}
          </p>
          {scenes}
        </Album>
      );
    }
    return (
      <EcranMini nav={nav} attente={attente} erreur={erreur}>
        <SurLeSocle src={moi.image} nom={sien.nom} dit={n > 1 ? "On en a vécu, des trucs !" : "Tout neuf, déjà culotté."} hauteur={172} boite={256} />
        <div style={{ textAlign: "center", marginTop: 16 }}>
          <div style={{ font: "800 34px/1 var(--pm-titre),sans-serif", color: "#ffd23f" }} data-nb-souvenirs>
            {n} souvenir{n > 1 ? "s" : ""}
          </div>
          <div style={{ fontSize: 15, color: "#d9cbe4", marginTop: 4 }}>
            Né {c.commerce ? `${chezQui(c.commerce)}, ` : ""}le {jourEnMots(c.ne)}
          </div>
        </div>
        {scenes}
        {reglages}
      </EcranMini>
    );
  }

  const clip = estRoleRire(moi.cle) ? (c.gestes?.find((g) => g.role === moi.cle && g.geste === "numero")?.clip ?? "") : "";
  const joue = Boolean(clip) && !(numeros.role === moi.cle && numeros.fini);
  const preteur = pour && c.pretes.length ? c.amis.find((a) => a.id === pour.id)?.prets[0] : undefined;
  return (
    <AccueilCreer
      c={c}
      depart={idee}
      pour={pour ?? undefined}
      ami={preteur?.image}
      chez={chez}
      retour={sortir}
      attente={attente}
      erreur={erreur}
      rappel={!c.minis || (rappel && ("data-il-sait-marcher" in rappel.attributs || "data-garder-l-essai" in rappel.attributs)) ? rappel : null}
      numero={joue ? { id: `numero-${moi.cle}-${numeros.tour}`, clip, image: moi.image, fini: () => setNumeros((n) => ({ role: moi.cle, tour: n.tour, fini: true })) } : undefined}
      creer={(x) => {
        setIdee(x);
        // (💬 son ami prête son Mini-moi : il est déjà dans la photo)
        ouvrir({ quoi: "scene", depart: { idee: x, avec: x === "photo" && pour && preteur ? [{ ami: pour.id, role: preteur.cle }] : undefined }, no: 0 });
      }}
      changer={() => setQuiSurScene(true)}
      ouvrirRole={(role) => ouvrir({ quoi: "facons", role })}
      ouvrirMouvement={toucherMouvement}
      feuille={laBoutique ?? quiEstLa}
    />
  );
}
