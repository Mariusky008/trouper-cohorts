"use client";

/**
 * 🎭 LE PETIT CLIKME (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 15 et 44) :
 *   · Jouer : « Salut Kilian, qui joue ? », ses six rôles, ceux qui sont fermés sous leur cadenas, puis la scène (`scene.tsx`) ;
 *   · Messages : ses amis, leurs surprises (`amis.tsx`) ;
 *   · Moi : son Mini-moi, ses souvenirs, son lien, le réglage du figurant, tout effacer.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PRIX_RIRE_CENTIMES, RIRE_MINI, estRoleRire, type RoleRire, TRIO, MOUVEMENTS_MINI, mouvementMini, type Cible, type MouvementMini, type VideoDuJour, ROLES_MINI, costume, chezQui, estRoleMini, roleMini, type AmiPublic, type CarnetPublic, type FilPublic, type RoleMini, type SurprisePublique } from "@/lib/direct/mini-clikme";
import { quiGarde, type ChosePublique } from "@/lib/direct/mini-garde";
import { ALBUM_OUVERT } from "@/lib/direct/mini-album";
import { appelMini } from "../appel";
import { LigneDuGardien, MonGardien } from "../garde";
import type { MomentAEnvoyer, VideosPubliques } from "@/lib/direct/mini-videos";
import { jourParis } from "@/lib/jour-paris";
import { matinDuJour, quiJoue, type Matin } from "@/lib/direct/mini-matin";
import { LigneDuMatin, MonMatin, doitSeJouer, garderVu, saitJouer } from "../matin/matin";
import { MonImmeuble } from "../matin/mon-immeuble";
import { LigneDesVideos, VideosDuJour } from "../videos";
import { aProposer, rafraichir, useArrivee } from "../notif";
import type { Depot } from "../pieces";
import { LignePrevenir, Previens, RegleNotif } from "../previens";
import { estInstallee } from "@/lib/direct/appli-collection";
import { AVEC_MES_AMIS, partagerLien } from "../partage";
import { Cadenas, DEVENIR_AMIS, EcranMini, SurLeSocle, Trace, garderIci, garderSurLeTelephone, lireIci } from "../ecrans";
import { Album, Raconter, type ARaconter } from "./album";
import { ChoisirQuiJoue, SceneMoi } from "./moi-vivant";
import { MonCompte } from "../compte";
import { UneDemande } from "./figurant";
import { Conversation, LaSurprise, MesConversations, Messages, NouveauMessage, aLire, UneReponse, Preter, RangeeAmis, SurprisePartie, UnAmi } from "./amis";
import { IlEstAToi, JeReviens, Payer, PourRire, TroisFacons, enEuros, jusqua } from "./ouvrir";
import { Naissance } from "./naissance";
import { Inviter, MonBillet, OuvrirUnCadenas } from "./places";
import { QueFaire, Studio, UnSouvenir, type Depart } from "./scene";

type Onglet = "jouer" | "messages" | "moi";
/** Ce qui est ouvert par-dessus les onglets. */
type Ouvert = { quoi: "faire" } | { quoi: "rire"; role: RoleRire } | { quoi: "videos" } | { quoi: "montrer"; moment?: MomentAEnvoyer; matin?: Matin; mot?: string } | { quoi: "matin" } | { quoi: "garde" } | { quoi: "previens" } | { quoi: "scene"; depart: Depart; no: number } | { quoi: "souvenir"; id: string } | { quoi: "inviter" } | { quoi: "cadenas"; role: Cible | null } | { quoi: "billet" } | { quoi: "facons" | "revenir" | "payer"; role: Cible } | { quoi: "ouvert"; role: RoleMini } | { quoi: "ami" | "fil" | "demande" | "reponse"; id: string; /** ce qu’il voulait lui envoyer */ brouillon?: string; /** 📺 la vidéo du jour qu'il veut lui montrer */ moment?: MomentAEnvoyer; /** 🌅 la surprise du matin */ matin?: Matin } | { quoi: "preter" } | { quoi: "raconter"; de: ARaconter } | { quoi: "compte" | "qui-joue" } | { quoi: "partie"; jeton: string; pour: string[] } | { quoi: "surprise"; x: SurprisePublique } | null;
const jourEnMots = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

export function Petit({ jeton }: { jeton: string }) {
  const [c, setC] = useState<CarnetPublic | null | undefined>(undefined);
  const [onglet, setOnglet] = useState<Onglet>("jouer");
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const [ouvert, setOuvert] = useState<Ouvert>(null);
  const [ferme, setFerme] = useState<RoleMini | null>(null);
  const [voir, setVoir] = useState<"miens" | "amis">("miens");
  /** 💌 « Écrire à quelqu’un d’autre » */
  const [ecrire, setEcrire] = useState(false);
  /** 🔖 ce que garde son Ange gardien ; `null` : pas encore lu */
  const [garde, setGarde] = useState<ChosePublique[] | null>(null);
  /** 📺 les vidéos du jour (`undefined` : pas encore lues) */
  const [duJour, setDuJour] = useState<VideosPubliques | undefined>(undefined);
  /** 📒 l'histoire qu'il vient de coller */
  const [neuf, setNeuf] = useState("");

  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const r = await fetch("/api/mini", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...plus }) });
        const j = (await r.json().catch(() => ({}))) as { carnet?: CarnetPublic; efface?: boolean; garde?: ChosePublique[]; url?: string; fil?: FilPublic; surprise?: string; depot?: Depot; lettre?: string; histoire?: string; autre?: string; vue?: SurprisePublique; videos?: VideoDuJour[]; duJour?: VideosPubliques; error?: string };
        if (r.status === 404) {
          setC(null);
          return null;
        }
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
        setFerme(null);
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
        setFerme(null);
        setOuvert(null);
        window.scrollTo(0, 0);
      }),
    [appel],
  );
  const lireVideos = useCallback(() => appel("videos-du-jour").then((j) => j?.videos ?? []), [appel]);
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
        setFerme(null);
        setOuvert({ quoi: "surprise", x: j.vue });
        window.scrollTo(0, 0);
      }),
    [appel],
  );
  /** 👯 Ses amis de « Messages », proposés quand il partage une scène (`partage.tsx`). */
  const mesAmis = c?.amis;
  useEffect(() => {
    AVEC_MES_AMIS.current = mesAmis?.length ? { liste: mesAmis.map((a) => ({ id: a.id, prenom: a.prenom, image: a.montre?.image ?? "" })), envoyer: async (ami, image) => Boolean(await appel("envoyer-scene", { ami, image })) } : null;
    return () => {
      AVEC_MES_AMIS.current = null;
    };
  }, [mesAmis, appel]);
  /** 🤝 Il vient de naître depuis une conversation : il propose à cet ami d'être amis ici (`mot.tsx`). */
  const ne = Boolean(c?.roles.length);
  useEffect(() => {
    const garde = ne ? lireIci(DEVENIR_AMIS) : "";
    if (!garde) return;
    garderIci(DEVENIR_AMIS, "");
    try {
      const { lettre, cle } = JSON.parse(garde) as { lettre: string; cle: string };
      void appelMini({ jeton, action: "proposer-amis", lettre, cle });
    } catch {
      /* (rien de lisible : tant pis) */
    }
  }, [ne, jeton]);
  /** 🔔 Une notification touchée : la bonne conversation (`mini-notif-serveur.ts` écrit ces adresses). */
  const suivreNotif = useCallback(
    (ou: string, avec: CarnetPublic) => {
      setOnglet("messages");
      setEcrire(false);
      const ami = avec.amis.find((a) => ou === `#fil-${a.id}`);
      const reponse = avec.lettres.reponses.find((r) => ou === `#reponse-${r.id}`);
      if (ami?.surprise) return void voirSurprise(ami.surprise);
      setOuvert(ami ? { quoi: "fil", id: ami.id } : reponse ? { quoi: "reponse", id: reponse.id } : null);
      window.scrollTo(0, 0);
    },
    [voirSurprise],
  );
  useArrivee((x) => void appel("etat").then((j) => x.mini === "ouvrir" && j?.carnet?.roles.length && suivreNotif(x.ou, j.carnet)));
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    // (📒 `?album=1` : l'essai du propriétaire, avec « Donne-lui vie »)
    const essai = new URLSearchParams(window.location.search).get("album") === "1";
    // (🧪 `?gestes=1` : les Mini-moi du propriétaire, et leurs crédits offerts)
    const gestes = new URLSearchParams(window.location.search).get("gestes") === "1";
    if (essai || gestes) window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    void appel("etat").then((j) => {
      if (!j?.carnet) return;
      if (essai) void appel("essayer-album").then((k) => k && setOnglet("moi"));
      if (gestes) void appel("essayer-gestes").then((k) => k && setOnglet("messages"));
      garderSurLeTelephone(jeton);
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
      // (🔔 depuis une notification, ou l'e-mail « Léo t'a écrit »)
      if (/^#(messages|fil-|reponse-)/.test(suite)) suivreNotif(suite, j.carnet);
      // (📲 posé sur l'écran d'accueil de son iPhone : c'est maintenant qu'on peut le lui demander)
      const previens = !suite && estInstallee() && aProposer(jeton, true);
      // (🌅 sa première visite du jour : la surprise d'abord, le reste après)
      if (!suite && !essai && !gestes && doitSeJouer()) {
        garderVu();
        setOnglet("messages");
        setOuvert({ quoi: "matin" });
      } else if (previens) {
        setOnglet("messages");
        setOuvert({ quoi: "previens" });
      }
      void rafraichir(jeton);
      const role = suite.startsWith("#ouvrir-") ? suite.slice(8) : "";
      if (estRoleMini(role) && j.carnet.droits.includes(role)) void fabriquer(role);
      else if (estRoleRire(role) && j.carnet.roles.some((r) => r.cle === role)) setOuvert({ quoi: "ouvert", role });
      else if (j.carnet.droitsMouvement.some((m) => m === role)) void apprendre(role as MouvementMini);
      else if (suite.startsWith("#surprise-")) void voirSurprise(suite.slice(10));
      else if (suite === "#amis") setVoir("amis");
      else if (suite === "#cadenas" && j.carnet.cles > 0) setOuvert({ quoi: "cadenas", role: null });
    });
  }, [appel, fabriquer, apprendre, voirSurprise, suivreNotif, jeton]);

  /** 🌅 L'appli est restée ouverte depuis hier : la surprise du jour l'attend quand il y revient (s'il n'était pas en train de faire autre chose). */
  const libre = ouvert === null && !ecrire && ne;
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
    setFerme(null);
    setOuvert(o);
    window.scrollTo(0, 0);
  };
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
  if (ouvert?.quoi === "inviter") return <Inviter c={c} photo={c.photo} erreur={erreur} retour={() => ouvrir(null)} envoyee={(place) => void appel("place-envoyee", { place })} />;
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
    return <TroisFacons c={c} role={ouvert.role} erreur={erreur} retour={() => ouvrir(null)} inviter={inviter} revenir={() => ouvrir({ quoi: "revenir", role: ouvert.role })} payer={() => ouvrir({ quoi: "payer", role: ouvert.role })} />;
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
        essayer={() => void appel("essayer-rire", { role }, "Il se déguise. Une petite minute…").then((j) => j && ouvrir({ quoi: "ouvert", role }))}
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
        retour={() => ouvrir(!estRoleRire(ouvert.role) ? { quoi: "facons", role: ouvert.role } : c.roles.some((r) => r.cle === ouvert.role) ? null : { quoi: "rire", role: ouvert.role })}
        offrir={(code) =>
          void appel("utiliser-code", { role: ouvert.role, code }, "On regarde ton code…").then((j) => {
            // (🤡 celui de son essai est déjà fait : il est à lui tout de suite)
            if (j?.carnet && estRoleRire(ouvert.role) && j.carnet.roles.some((r) => r.cle === ouvert.role)) ouvrir({ quoi: "ouvert", role: ouvert.role });
            else if (j) void (mouvementMini(ouvert.role) ? apprendre(ouvert.role as MouvementMini) : fabriquer(ouvert.role as RoleMini));
          })
        }
        acheter={(tous, accord) =>
          void appel("acheter", { role: ouvert.role, tous, renonce: true, accord }, "On ouvre le paiement…").then((j) => {
            if (j?.url) window.location.assign(j.url);
          })
        }
      />
    );
  if (ouvert?.quoi === "ouvert") return <IlEstAToi c={c} role={ouvert.role} jouer={() => ouvrir({ quoi: "faire" })} voir={() => ouvrir(null)} />;
  const x = ouvert?.quoi === "souvenir" ? c.souvenirs.find((y) => y.id === ouvert.id) : undefined;
  if (x)
    return (
      <UnSouvenir
        c={c}
        x={x}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(null)}
        refaire={() => ouvrir(x.scene ? { quoi: "scene", depart: x.scene, no: 0 } : { quoi: "faire" })}
        retirer={() => void appel("retirer-souvenir", { id: x.id }, "On le retire…").then((j) => j && ouvrir(null))}
      />
    );
  /** 😈 Faire parler un ami : dans la photo, avec ce qu'il prête (sinon, lui demander). */
  const surprendre = (id: string, role?: RoleMini) => {
    const a = c.amis.find((y) => y.id === id);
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
    setEcrire(false);
    setOnglet("messages");
    ouvrir(null);
    void appel("etat");
  };
  const nouveaux = aLire(c);
  const nav = (
    <nav className="pm-nav" aria-label="Menu">
      {(
        [
          ["jouer", "Jouer"],
          ["messages", "Messages"],
          ["moi", "Moi"],
        ] as const
      ).map(([cle, nom]) => (
        <button
          key={cle}
          type="button"
          aria-current={onglet === cle ? "page" : undefined}
          onClick={() => {
            ouvrir(null);
            setOnglet(cle);
            setNeuf("");
            setEcrire(false);
            // (💌 une réponse a pu arriver)
            if (cle === "messages") void appel("etat");
          }}
          data-onglet-mini={cle}
        >
          {cle === "moi" ? (
            <span className="pm-rond">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={moi.image} alt="" />
            </span>
          ) : (
            <Trace t={cle} taille={26} />
          )}
          {cle === "messages" && nouveaux ? (
            <i className="pm-pastille" aria-label={`${nouveaux} à voir`} style={{ fontStyle: "normal" }} data-pastille>
              {nouveaux}
            </i>
          ) : null}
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
  const ligneGardien = (
    <>
      {monMatin ? (
        <LigneDuMatin
          matin={monMatin}
          ouvrir={() => {
            garderVu();
            setEcrire(false);
            setOnglet("messages");
            ouvrir({ quoi: "matin" });
          }}
        />
      ) : null}
      <LigneDuGardien
        {...leGardien}
        derniere={garde?.[0]}
        ici={ouvert?.quoi === "garde"}
        ouvrir={() => {
          setEcrire(false);
          setOnglet("messages");
          ouvrir({ quoi: "garde" });
          // (les adresses de ses photos ne servent qu'un jour)
          void appel("garde");
        }}
      />
      <LigneDesVideos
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
    </>
  );
  /** 💬 Ses conversations : la page, et le côté gauche de chacune sur un ordinateur. */
  const liste = (actif: string, ici = false) => (
    <MesConversations
      c={c}
      gardien={ligneGardien}
      actif={actif}
      ici={ici}
      previens={<LignePrevenir qui={{ jeton }} mot={"Te prévenir quand on t’écrit\u00a0?"} email={Boolean(c.compte.email)} ouvrir={previens} />}
      ouvrir={ouvrirFil}
      voirReponse={(id) => ouvrir({ quoi: "reponse", id })}
      voirDemande={(id) => ouvrir({ quoi: "demande", id })}
      ecrire={() => {
        ouvrir(null);
        setOnglet("messages");
        setEcrire(true);
      }}
    />
  );
  const deMessages = { jeton, previens, moi: { role: moi.cle, image: moi.image, vie }, appel, erreur, attente, nav, gardien: ligneGardien, garder: async (texte: string, de?: string) => Boolean(await appel("garder", { texte, de })), cote: liste(ouvert && "id" in ouvert ? (ouvert.id ?? "") : "") };
  const payerLeReste = () => ouvrir({ quoi: "facons", role: TRIO.find((r) => !c.roles.some((x) => x.cle === r)) ?? "normal" });
  if (ouvert?.quoi === "previens") return <Previens {...deMessages} email={c.compte.email} fini={() => ouvrir(null)} />;
  const sesAmis = [...c.amis.map((a) => ({ id: a.id, prenom: a.prenom, image: a.prets[0]?.image, quoi: "fil" as const })), ...c.lettres.reponses.filter((r) => r.texte !== null).map((r) => ({ id: r.id, prenom: r.prenom, image: undefined, quoi: "reponse" as const }))];
  const enScene = (role: RoleMini) => {
    const r = c.roles.find((x) => x.cle === role);
    return r && { role: r.cle, image: r.image, vie: c.vies.find((v) => v.role === r.cle) };
  };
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
        dessus={
          <VideosDuJour
            duJour={duJour}
            moi={deMessages.moi}
            demon={enScene("demon")}
            gestes={c.gestes}
            filmer={c.filmeReactions ? async (role, reaction) => (await appelMini<{ clip: string; attend: boolean }>({ jeton, action: "reaction-filmee", role, reaction }).then((r) => (r.erreur === undefined ? { clip: r.clip ?? "", attend: Boolean(r.attend) } : null))) : undefined}
            amis={sesAmis}
            gardien={leGardien.image}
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
  if (ouvert?.quoi === "montrer") return <NouveauMessage {...deMessages} moi={(ouvert.moment && enScene(ouvert.moment.role)) ?? deMessages.moi} moment={ouvert.moment} matin={ouvert.matin} mot={ouvert.mot} droit={c.lettres.droit} email={c.compte.email} fini={versMessages} />;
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
        {...deMessages}
        email={Boolean(c.compte.email)}
        x={reponse}
        brouillon={ouvert?.quoi === "reponse" ? ouvert.brouillon : undefined}
        moment={ouvert?.quoi === "reponse" ? ouvert.moment : undefined}
        matin={ouvert?.quoi === "reponse" ? ouvert.matin : undefined}
        retour={versMessages}
        decider={(quoi) => void appel("reponse", { id: reponse.id, quoi }, "Un instant…").then((j) => j && quoi !== "lire" && versMessages())}
      />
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
  if (ouvert?.quoi === "qui-joue")
    return (
      <ChoisirQuiJoue
        c={c}
        attente={attente}
        erreur={erreur}
        retour={() => ouvrir(null)}
        choisir={(role) => void appel("role", { role })}
        ouvrir={(role) => (c.droits.includes(role) ? void fabriquer(role) : ouvrir({ quoi: c.cles > 0 ? "cadenas" : "facons", role }))}
      />
    );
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
      <Conversation key={ami.id} {...deMessages} c={c} a={ami} brouillon={ouvert.brouillon} moment={ouvert.moment} matin={ouvert.matin} quitter={() => void appel("quitter-ami", { ami: ami.id }, "Un instant…").then((j) => j && versMessages())} retour={versMessages} voir={(s) => void voirSurprise(s)} preter={(role) => void appel("preter", { role, oui: true })} meVenger={() => surprendre(ami.id)} payer={payerLeReste} signaler={() => void appel("signaler-ami", { ami: ami.id }, "Un instant…").then((j) => j && versMessages())} />
    );
  if (ouvert?.quoi === "faire") return <QueFaire avecUnAmi={avecUnAmi} mouvement={() => toucherMouvement(c.droitsMouvement[0] ?? "dos")} c={c} retour={() => ouvrir(null)} onIdee={(idee) => ouvrir({ quoi: "scene", depart: { idee }, no: 0 })} />;
  if (ouvert?.quoi === "scene")
    return (
      <Studio
        key={`${ouvert.depart.idee} ${ouvert.no}`}
        c={c}
        depart={ouvert.depart}
        retour={() => ouvrir({ quoi: "faire" })}
        lireVideos={lireVideos}
        changerRole={(role) => void appel("role", { role })}
        garder={async (scene) => Boolean(await appel("scene", scene))}
        preter={(role) => void appel("preter", { role, oui: true })}
        surprendre={async (o) => {
          const j = await appel("surprise", o);
          if (!j?.surprise) return false;
          ouvrir({ quoi: "partie", jeton: j.surprise, pour: o.amis.map((a) => c.amis.find((y) => y.id === a.id)?.prenom ?? "Ton ami") });
          return true;
        }}
        encore={() => ouvrir({ quoi: "faire" })}
        erreur={erreur}
      />
    );

  if (onglet === "messages") return <Messages {...deMessages} c={c} ecrire={ecrire} fini={() => setEcrire(false)} liste={liste("", true)} />;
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
          quiJoue={() => ouvrir({ quoi: "qui-joue" })}
          donnerVie={() => void appel("donner-vie", {}, "Il se prépare…")}
          nav={nav}
          neuf={neuf}
          erreur={erreur}
          attente={attente}
          monCompte={() => ouvrir({ quoi: "compte" })}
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

  const surpris = c.amis.find((a) => a.surprise);
  const aVu = c.amis.find((a) => a.vue);
  const vu = ferme ? roleMini(ferme) : sien;
  const clip = ferme ? "" : (c.gestes?.find((g) => g.role === moi.cle && g.geste === "numero")?.clip ?? "");
  const joue = Boolean(clip) && !(numeros.role === moi.cle && numeros.fini);
  const essai = !ferme && c.rire.essai?.role === moi.cle ? c.rire.essai : null;
  return (
    <EcranMini nav={nav} attente={attente} erreur={erreur} plein decor={vu.cle}>
      <SceneMoi role={vu.cle} image={ferme ? costume(ferme) : moi.image} alt={vu.nom} vie={vie} cache={Boolean(ferme)} dit={ferme ? (c.seFabriquent.includes(ferme) ? "J’enfile mon costume !" : "Sors-moi de là !") : surpris ? "On m’a fait dire QUOI ?!" : c.rire.tourne && estRoleRire(moi.cle) && !clip ? "Attends, je me prépare…" : sien.salut}
        geste={joue ? { id: `numero-${moi.cle}-${numeros.tour}`, clip, image: moi.image, parleur: 0, vers: false, fini: () => setNumeros((n) => ({ role: moi.cle, tour: n.tour, fini: true })) } : undefined} hauteur={200} titre={<h1>Salut {c.prenom}, qui joue ?</h1>} />
      <div className="pm-deux pm-sous-lui" role="group" aria-label="Qui joue">
        {(
          [
            ["miens", "Mes Mini-moi"],
            ["amis", "Mes amis"],
          ] as const
        ).map(([cle, nom]) => (
          <button
            key={cle}
            type="button"
            aria-pressed={voir === cle}
            onClick={() => {
              setVoir(cle);
              setFerme(null);
            }}
            data-voir={cle}
          >
            {nom}
          </button>
        ))}
      </div>
      {voir === "amis" ? <RangeeAmis c={c} ouvrir={(id) => ouvrir({ quoi: "ami", id })} inviter={c.commerce ? inviter : undefined} /> : null}
      <div className="pm-coffre" hidden={voir === "amis"} style={voir === "amis" ? { display: "none" } : undefined}>
        {ROLES_MINI.map((r) => {
          const o = c.roles.find((x) => x.cle === r.cle);
          return (
            <button
              key={r.cle}
              type="button"
              className={o ? "" : "ferme"}
              aria-pressed={vu.cle === r.cle}
              aria-label={o ? r.nom : `${r.nom}, ${c.seFabriquent.includes(r.cle) ? "il arrive" : "fermé"}`}
              onClick={() => {
                setFerme(o ? null : r.cle);
                if (o && r.cle !== c.role) void appel("role", { role: r.cle });
              }}
              data-coffre={r.cle}
              data-ouvert={o ? "" : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o ? o.image : costume(r.cle)} alt="" />
              {o || c.seFabriquent.includes(r.cle) ? null : <Cadenas />}
            </button>
          );
        })}
      </div>
      {voir === "miens" ? (
        <div className="pm-rire" role="group" aria-label="Pour rire">
          <div className="pm-rire-titre">
            <b>Pour rire</b>
            {essai ? (
              <button type="button" onClick={() => ouvrir({ quoi: "payer", role: moi.cle })} disabled={!c.vente} data-garder-l-essai>
                Jusqu’à {jusqua(essai.fin)}
                {c.vente ? <u>Le garder : {enEuros(PRIX_RIRE_CENTIMES)}</u> : null}
              </button>
            ) : null}
          </div>
          <div className="pm-coffre quatre">
            {RIRE_MINI.map((r) => {
              const o = c.roles.find((x) => x.cle === r.cle);
              const arrive = c.seFabriquent.includes(r.cle);
              return (
                <button
                  key={r.cle}
                  type="button"
                  className={o ? "" : "ferme"}
                  aria-pressed={vu.cle === r.cle}
                  aria-label={o ? r.nom : `${r.nom}, ${arrive ? "il arrive" : "à essayer"}`}
                  onClick={() => {
                    if (!o && !arrive && !c.droits.includes(r.cle)) return ouvrir({ quoi: "rire", role: r.cle });
                    setFerme(o ? null : r.cle);
                    if (o && r.cle !== c.role) void appel("role", { role: r.cle });
                    if (o) setNumeros((n) => ({ role: r.cle, tour: n.tour + 1, fini: false }));
                  }}
                  data-coffre={r.cle}
                  data-ouvert={o ? "" : undefined}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o ? o.image : c.rire.essai?.role === r.cle && c.rire.essai.image ? c.rire.essai.image : costume(r.cle)} alt="" />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {voir === "miens" && !ferme && !c.billet ? (
        <div className="pm-mouv bas" role="group" aria-label="Ses mouvements">
          {MOUVEMENTS_MINI.map((m) => {
            const x = c.mouvements.find((y) => y.cle === m.cle);
            const paye = c.droitsMouvement.includes(m.cle);
            return (
              <button key={m.cle} type="button" className={x ? "" : "ferme"} disabled={Boolean(x && !x.pret)} aria-label={x ? m.nom : `${m.nom}, ${paye ? "à ouvrir" : "fermé"}`} onClick={() => toucherMouvement(m.cle)} data-mouvement={m.cle} data-etat={x ? (x.pret ? "pret" : "tourne") : paye ? "paye" : "ferme"}>
                <Trace t={m.cle} taille={30} />
                <span>{x && !x.pret ? "Il s’entraîne…" : m.nom}</span>
                {x || paye ? null : <Cadenas />}
              </button>
            );
          })}
        </div>
      ) : null}
      {surpris || aVu ? (
        <button type="button" className="pm-rappel" onClick={() => ouvrirFil((surpris ?? aVu)!)} data-nouvelle={surpris ? "surprise" : "vue"}>
          <span className="pm-mystere" style={{ borderColor: "#1c1026", color: "#1c1026" }}>
            {surpris ? "?" : "!"}
          </span>
          <span>{surpris ? `${surpris.prenom} te fait parler` : `${aVu!.prenom} a vu ta surprise`}</span>
        </button>
      ) : c.billet ? (
        <button type="button" className="pm-rappel" onClick={() => ouvrir({ quoi: "billet" })} data-voir-billet>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.billet.photo ? <img src={c.billet.photo} alt="" /> : null}
          <span>
            {c.billet.ami} t’attend : {c.billet.commerce}
          </span>
        </button>
      ) : null}
      <div className="pm-pousse" />
      {ferme && c.seFabriquent.includes(ferme) ? (
        <button type="button" className="pm-btn" disabled data-il-arrive>
          Une petite minute…
        </button>
      ) : ferme && c.droits.includes(ferme) ? (
        <button type="button" className="pm-btn" style={{ background: "#ffd23f", color: "#1c1026" }} onClick={() => void fabriquer(ferme)} data-ouvrir-paye>
          L’ouvrir
        </button>
      ) : ferme || (c.cles > 0 && ROLES_MINI.filter((r) => c.roles.some((x) => x.cle === r.cle)).length + c.mouvements.length < ROLES_MINI.length + MOUVEMENTS_MINI.length) ? (
        c.cles > 0 ? (
          <button type="button" className="pm-btn" style={{ background: "#ffd23f", color: "#1c1026", marginBottom: ferme ? 0 : 10 }} onClick={() => ouvrir({ quoi: "cadenas", role: ferme })} data-j-ouvre>
            {ferme ? "L’ouvrir" : `Ouvrir ${c.cles > 1 ? `${c.cles} cadenas` : "un cadenas"}`}
          </button>
        ) : (
          <button type="button" className="pm-btn" onClick={() => ferme && ouvrir({ quoi: "facons", role: ferme })} data-comment-l-ouvrir>
            L’ouvrir
          </button>
        )
      ) : c.droits.length && !c.seFabriquent.length ? (
        <button type="button" className="pm-btn" style={{ background: "#ffd23f", color: "#1c1026", marginBottom: 10 }} onClick={() => setFerme(c.droits[0])} data-droits>
          {c.droits.length > 1 ? `${c.droits.length} Mini-moi à ouvrir` : "Un Mini-moi à ouvrir"}
        </button>
      ) : null}
      {ferme ? null : (
        <button type="button" className="pm-btn pm-envoi" onClick={() => ouvrir({ quoi: "faire" })} data-c-est-parti>
          Créer ma scène
        </button>
      )}
    </EcranMini>
  );
}
