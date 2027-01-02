"use client";

/**
 * 👯 AVEC SES AMIS (lot MC5, maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 30 à 43) : ses amis et ce qu'ils
 * prêtent, prêter les siens, la surprise (celui qu'on surprend la voit d'abord), les messages.
 */
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CREDITS_MINI, MOT_MAX, costume, deQui, ilYA, roleMini, type AmiPublic, type CarnetPublic, type FilPublic, type MessagePublic, type RoleMini, type SurprisePublique } from "@/lib/direct/mini-clikme";
import { PHRASE, PHRASE_MAX, REPONSE, REPONSE_MAX, type Decision, type DroitLettres, type MotLettre, type ReponsePublique } from "@/lib/direct/mini-lettres";
import { nomDeLaPiece } from "@/lib/direct/mini-pieces";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { carteDuMot } from "../carte-du-mot";
import { DateNaissance } from "../date-naissance";
import { garderIci, lireIci, Cadenas, EcranMini, Trace } from "../ecrans";
import { Barre, EcranFil, Tete, enBref, type Choix } from "../messagerie";
import { MOT_MOMENT_MAX, minutesVideo, reactionVideo, type MomentAEnvoyer } from "@/lib/direct/mini-videos";
import { MOT_MATIN_MAX, type Matin } from "@/lib/direct/mini-matin";
import { MatinJoint } from "../matin/matin";
import { MomentJoint } from "../videos";
import { SCENE_MAX, SCENE_MIN, partageEnMots } from "@/lib/direct/mini-film";
import { gesteMini, pourTous, type ClipsDuMot, type Geste } from "@/lib/direct/mini-gestes";
import { appelMini } from "../appel";
import { TiroirEmoticones, useEmoticones, useMesEmoticones } from "../emoticones";
import { Bibliotheque, useGestes, useGestesDeLaLettre } from "../gestes";
import { garderAvantDePayer, reprendreAvantDePayer, type Caisse, type Reprise } from "../acheter";
import { CarteFilm, DemanderUnFilm, FilmEnHaut, MotAChoisir, TransformerEnScene, useFilm } from "../film-a-deux";
import { attentionDe, reponseEnMots } from "@/lib/direct/mini-attentions";
import { dansSonDecor, fondDuMonde, fondDuRole, mondeEnMots } from "@/lib/direct/mini-monde";
import { LigneReponse, ligneDeLettre, useAttentions } from "../attentions/carte";
import { BoutonCiel, ChoisirCiel, FilmADeux, LigneDuCiel, StylesDuMonde, useJour, useMonde } from "../monde";
import { Gardable, type Garder } from "../garde";
import { StylesDuSuper, surUnMessage, usePouvoir } from "../super";
import type { Pouvoir } from "@/lib/direct/mini-super";
import { GarderSaPlace, PlaceLibre, type PourVenir } from "../place-libre";
import { aProposer, useArrivee } from "../notif";
import { usePieces, type Depot } from "../pieces";
import { LignePrevenir, Previens } from "../previens";
import { enDonnees, enFichier, partagerAilleurs, partagerFichier, partagerImage, partagerLien } from "../partage";
import { SceneMoi } from "./moi-vivant";
import { useSceneVivante, type MotDeScene } from "../scene-vivante";
import { ChoisirLaScene, Glisser, useComme } from "./comme";
import { useLive } from "../live";
import { MuretDesAmis, type Assis } from "./muret";
import { useReveillerUnAmi } from "../reveil/ami";
import { EssaiIci, QuiSAssoit, type Facon } from "../collection";
import { decorDe } from "@/lib/direct/mini-decors";
import { PleineScene } from "../pleine";
import { AvoirDesCredits, useMesCredits } from "./credits";
import { EnVitrine } from "./creer";

/** « ton Démon » (« Mon Démon »), « ton Mini-moi » (« Moi »). */
export const tonRole = (r: RoleMini) => (r === "normal" ? "ton Mini-moi" : roleMini(r).nom.replace(/^Mon/, "ton"));
const sonRole = (r: RoleMini) => (r === "normal" ? "Mini-moi" : roleMini(r).nom.replace(/^Mon /, ""));
export const lienDeLaSurprise = (jeton: string) => `${window.location.origin}/m/surprise/${jeton}`;
const parWhatsApp = (jeton: string) => `https://wa.me/?text=${encodeURIComponent(`Regarde ce que tu viens de dire… ${lienDeLaSurprise(jeton)}`)}`;

/** Sa tête, dans un rond (ou sa première lettre, s'il ne prête rien). */
export function Rond({ a, taille = 60 }: { a: AmiPublic; taille?: number }) {
  return (
    <span className="pm-rond" style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {a.montre?.image ? <img src={a.montre.image} alt="" /> : a.prenom.slice(0, 1).toUpperCase()}
    </span>
  );
}

// ─── (30, 31) un ami, et ses Mini-moi ────────────────────────────────────────────────────────────────────────────────────

const SANS_PRO = "Laisse ton avis chez un commerçant ClikMe, et garde des places à tes amis.";
export function RangeeAmis({ c, ouvrir, inviter }: { c: CarnetPublic; ouvrir: (id: string) => void; /** (il faut connaître un pro : c'est chez lui qu'on garde la place) */ inviter?: () => void }) {
  return (
    <div className="pm-amis">
      {c.amis.map((a) => (
        <button key={a.id} type="button" onClick={() => ouvrir(a.id)} data-ami={a.id}>
          <Rond a={a} taille={68} />
          <span>{a.prenom}</span>
        </button>
      ))}
      {!inviter && !c.amis.length ? <p className="pm-sous" style={{ gridColumn: "1 / -1" }}>{SANS_PRO}</p> : null}
      {inviter ? <button type="button" onClick={inviter} data-inviter-un-ami>
        <span className="pm-rond vide" style={{ width: 68, height: 68 }}>
          <Trace t="plus" />
        </span>
        <span>Inviter</span>
      </button> : null}
    </div>
  );
}
export function UnAmi({ a, retour, jouer, demander, ecrire, quitter, attente, erreur }: { a: AmiPublic; retour: () => void; jouer: (r: RoleMini) => void; demander: (r: RoleMini) => Promise<boolean>; ecrire: () => void; quitter: () => void; attente: string; erreur: string }) {
  const [mot, setMot] = useState("");
  const [vu, setVu] = useState<RoleMini | undefined>(a.prets[0]?.cle ?? a.fermes[0]);
  const outils = useRef<HTMLDivElement | null>(null);
  const pret = a.prets.find((r) => r.cle === vu);
  const role = vu ?? "normal";
  return (
    <PleineScene
      decor={role}
      retour={retour}
      titre={<h1>Les Mini-moi {deQui(a.prenom)}</h1>}
      attente={attente}
      erreur={erreur}
      outils={outils}
      vue={<EnVitrine c={{ roles: pret ? [{ cle: pret.cle, image: pret.image, ratio: 0 }] : [] }} cible={role} dit={pret ? "Fais-moi dire un truc !" : "Demande-moi !"} bas={outils} />}
    >
      {a.prets.length && !mot ? null : (
        <p className="pm-cr-dit" role="status">
          {mot || `${a.prenom} n’en prête pas encore. Demande-lui !`}
        </p>
      )}
      <div className="pm-cr-bande" role="group" aria-label="Ses Mini-moi">
        {[...a.prets.map((r) => ({ ...r, prete: true })), ...a.fermes.map((r) => ({ cle: r, image: costume(r), prete: false }))].map((r) => (
          <button key={r.cle} type="button" aria-pressed={vu === r.cle} aria-label={r.prete ? sonRole(r.cle) : `${sonRole(r.cle)}, pas prêté`} onClick={() => setVu(r.cle)} data-voir-lequel={r.cle}>
            <span className="v" style={{ backgroundImage: `url(${decorDe(r.cle).image})` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.image} alt="" style={{ height: 60, opacity: r.prete ? 1 : 0.7 }} />
              {r.prete ? null : <Cadenas />}
            </span>
            {sonRole(r.cle)}
          </button>
        ))}
      </div>
      {pret ? (
        <button type="button" className="pm-cr-btn" onClick={() => jouer(pret.cle)} data-pret={pret.cle}>
          Le faire parler
        </button>
      ) : vu ? (
        <button type="button" className="pm-cr-btn" onClick={() => void demander(vu).then((ok) => ok && setMot(`Demandé ! ${a.prenom} va le voir dans ses messages.`))} data-demander={vu}>
          Lui demander
        </button>
      ) : null}
      <button type="button" className="pm-cr-btn verre" onClick={ecrire} data-ecrire-a-lui>
        Nos messages
      </button>
      <button type="button" className="pm-cr-lien" onClick={() => window.confirm(`Ne plus être ami avec ${a.prenom} ? Vos messages et vos surprises disparaissent.`) && quitter()} data-quitter-ami>
        Ne plus être amis
      </button>
    </PleineScene>
  );
}

// ─── (41) prêter les siens ───────────────────────────────────────────────────────────────────────────────────────────────

export function Preter({ c, retour, preter, erreur }: { c: CarnetPublic; retour: () => void; preter: (r: RoleMini, oui: boolean) => void; erreur: string }) {
  return (
    <EcranMini retour={retour} erreur={erreur}>
      <h1>Qui peut jouer avec tes amis ?</h1>
      <p className="pm-sous">Ils peuvent lui faire dire n’importe quoi. Tu découvres la surprise en premier.</p>
      <div style={{ marginTop: 8 }}>
        {c.roles.filter((r) => r.cle !== c.rire.essai?.role).map((r) => {
          const oui = c.pretes.includes(r.cle);
          return (
            <button key={r.cle} type="button" className="pm-regle" role="switch" aria-checked={oui} onClick={() => preter(r.cle, !oui)} data-preter={r.cle}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.image} alt="" style={{ width: 84, height: 96, objectFit: "contain", opacity: oui ? 1 : 0.55 }} />
              <span style={{ flex: 1 }}>
                <b>{roleMini(r.cle).nom}</b>
                <small>{oui ? "Mes amis peuvent le faire parler" : "Il reste avec moi"}</small>
              </span>
              <span className="pm-inter">
                <i />
              </span>
            </button>
          );
        })}
      </div>
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" onClick={retour}>
        C’est réglé
      </button>
    </EcranMini>
  );
}

// ─── (33 à 40) la surprise ───────────────────────────────────────────────────────────────────────────────────────────────

const tousEux = (x: { prenom: string }[]) => x.map((p) => p.prenom).join(" et ");
export function SurprisePartie({ jeton, pour, encore, retour }: { jeton: string; pour: string[]; encore: () => void; retour: () => void }) {
  const eux = pour.join(" et ");
  return (
    <PleineScene
      decor="normal"
      retour={retour}
      vue={
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/mini/apercu?s=${jeton}`} alt="Ta surprise, cachée" className="net" style={{ objectFit: "cover" }} />
      }
    >
      <div className="pm-cr-mots">
        <h1 data-surprise-partie>
          {eux} {pour.length > 1 ? "la voient" : "la voit"} en premier
        </h1>
        <p>Après, tu pourras la partager partout.</p>
      </div>
      <a className="pm-cr-btn" href={parWhatsApp(jeton)} target="_blank" rel="noreferrer" data-prevenir>
        <Trace t="whatsapp" taille={22} />
        Prévenir sur WhatsApp
      </a>
      <button type="button" className="pm-cr-lien" onClick={encore}>
        Une autre
      </button>
    </PleineScene>
  );
}
export function LaSurprise({ x, retour, meVenger, retirer, encore, attente, erreur }: { x: SurprisePublique; retour: () => void; meVenger: () => void; retirer: () => void; encore: () => void; attente: string; erreur: string }) {
  const [part, setPart] = useState(false);
  const partager = () => {
    setPart(true);
    void partagerImage(x.image)
      .catch(() => undefined)
      .finally(() => setPart(false));
  };
  const pasVus = x.pour.filter((p) => !p.vue);
  return (
    <PleineScene
      decor="normal"
      retour={retour}
      attente={attente}
      erreur={erreur}
      titre={
        <h1>
          {x.de ? `Regarde ce que ${x.de} te fait dire` : x.visible ? `${tousEux(x.pour)} ${x.pour.length > 1 ? "ont" : "a"} vu ta surprise` : `${tousEux(pasVus)} ne l’${pasVus.length > 1 ? "ont" : "a"} pas encore vue`}
        </h1>
      }
      vue={
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.image} alt="" className="trouble" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.image} alt={x.visible ? x.texte || "La scène" : "Une scène cachée"} className="net" data-surprise={x.visible ? "visible" : "cachee"} />
        </>
      }
    >
      {x.de ? (
        <>
          <button type="button" className="pm-cr-btn" onClick={meVenger} data-me-venger>
            Me venger
          </button>
          <div className="pm-cr-deux">
            <button type="button" className="pm-cr-btn verre" onClick={partager} disabled={part} data-partager-surprise>
              Envoyer
            </button>
            <button type="button" className="pm-cr-btn verre" onClick={retirer} data-retirer-surprise>
              Retirer
            </button>
          </div>
        </>
      ) : x.visible ? (
        <>
          <button type="button" className="pm-cr-btn" onClick={partager} disabled={part} data-partager-partout>
            L’envoyer partout
          </button>
          <button type="button" className="pm-cr-lien" onClick={encore}>
            Une autre surprise
          </button>
        </>
      ) : (
        <a className="pm-cr-btn" href={parWhatsApp(x.jeton)} target="_blank" rel="noreferrer">
          Prévenir sur WhatsApp
        </a>
      )}
      {x.de ? null : (
        <button type="button" className="pm-cr-lien" onClick={retirer} data-retirer-surprise>
          La retirer
        </button>
      )}
    </PleineScene>
  );
}

// ─── (42, 43) les messages ───────────────────────────────────────────────────────────────────────────────────────────────

const dernierMot = (a: AmiPublic): string => {
  if (a.surprise) return `${a.prenom} te fait parler`;
  if (a.vue) return `${a.prenom} a vu ta surprise`;
  const d = a.dernier;
  if (!d || d.quoi === "ami") return "Vous êtes amis";
  if (d.quoi === "mot" || d.quoi === "emoticone" || d.quoi === "piece" || d.quoi === "film") return `${d.moi ? "Toi : " : ""}${d.texte}`;
  if (d.quoi === "geste" || d.quoi === "ciel" || d.quoi === "partage" || d.quoi === "attention" || d.quoi === "reponse") return d.moi ? d.texte : `${a.prenom} ${d.texte}`;
  if (d.quoi === "demande" && d.role) return d.moi ? "Tu lui as demandé un Mini-moi" : `${a.prenom} veut jouer avec ${tonRole(d.role)}`;
  if (d.quoi === "live" || d.quoi === "reveil") return d.texte;
  if (d.quoi === "scene") return d.moi ? "Ta scène est partie" : "T’a envoyé une scène";
  return d.moi ? "Ta surprise est partie" : "Une surprise";
};
/** « 13:20 », « Hier », « 12 déc. » */
const quand = (le: string) => {
  const jour = ilYA(le);
  if (jour === "Hier") return jour;
  return new Date(le).toLocaleString("fr-FR", { timeZone: "Europe/Paris", ...(jour === "Aujourd’hui" ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" }) });
};
const enUnMot = (m: MotLettre, prenom: string) => (m.geste ? (m.moi ? gesteMini(m.geste.geste)?.moi : `${prenom} ${gesteMini(m.geste.geste)?.lui}`) : m.ciel ? `${m.moi ? "" : `${prenom} `}${mondeEnMots(m.moi, m.ciel.change)}` : m.attention ? (m.moi ? attentionDe(m.attention.attention)?.moi : `${prenom} ${attentionDe(m.attention.attention)?.lui}`) : m.reponse ? `${m.moi ? "" : `${prenom} `}${reponseEnMots(m.moi, m.reponse.oui, m.reponse.attention)}` : `${m.moi ? "Toi : " : ""}${m.piece ? nomDeLaPiece(m.piece.quoi === "cachee" ? m.piece.de : m.piece.quoi) : m.texte}`);
const aVoir = (r: ReponsePublique) => r.texte === null || r.nouveaux > 0;
/** Combien de conversations ont du nouveau : la pastille du menu. */
export const aLire = (c: CarnetPublic) => c.amis.reduce((n, a) => n + a.nouveaux, 0) + c.demandes.filter((d) => d.etat === "attente").length + c.lettres.reponses.filter(aVoir).length;

/** 🎬 « Créer », dans Messages (§ 39) : à côté d'« Écrire », et au-dessus de quoi écrire, dans chaque conversation. */
const BoutonCreer = ({ faire, pour }: { faire: () => void; pour?: string }) => (
  <button type="button" className="pm-pilule b pm-verre pm-creer" onClick={faire} aria-label={pour ? `Créer une scène pour ${pour}` : "Créer une scène"} {...(pour ? { "data-creer-pour": pour } : { "data-creer": "" })}>
    <Trace t="clap" taille={19} />
    Créer
  </button>
);

type VersMessages = { ouvrir: (a: AmiPublic) => void; voirReponse: (id: string) => void; voirDemande: (id: string) => void; ecrire: () => void; /** 🎬 une scène, à envoyer à qui il veut */ creer: () => void; /** 🥇 la place à offrir à un ami */ donnerSaPlace: () => void };
/** Toutes ses conversations, la plus récente en haut. */
const lignesDe = (c: CarnetPublic, { ouvrir, voirReponse, voirDemande }: VersMessages) =>
  [
    ...c.lettres.reponses.map((r) => {
      const d = r.mots.findLast((m) => !m.attention?.quand);
      return { id: r.id, le: d?.le ?? r.le, nom: r.prenom, image: "", rond: false, mot: r.texte === null ? "Veut te répondre" : d ? (enUnMot(d, r.prenom) ?? "") : r.texte, neuf: aVoir(r), faire: () => voirReponse(r.id), attributs: { "data-une-reponse": r.texte === null ? "attend" : "lue" } };
    }),
    ...c.demandes.map((d) => ({ id: d.id, le: d.le, nom: d.commerce, image: d.photo, rond: true, mot: d.etat === "attente" ? "Te veut dans son épisode" : d.episode ? "Ton épisode est sorti" : "Tu joues dans son épisode", neuf: d.etat === "attente", faire: () => voirDemande(d.id), attributs: { "data-demande-pro": d.id } })),
    ...c.amis.map((a) => ({ id: a.id, le: a.dernier?.le ?? "", nom: a.prenom, image: a.montre?.image ?? "", rond: false, mot: dernierMot(a), neuf: a.nouveaux > 0, faire: () => ouvrir(a), attributs: { "data-fil": a.id } })),
  ].sort((a, b) => b.le.localeCompare(a.le));

/** Au-delà, on cherche un ami par son prénom. */
const SANS_CHERCHER = 7;
const sansAccents = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Les trois petits boutons, puis ses conversations : la page sur un téléphone, le côté gauche sur un ordinateur. */
export function MesConversations({ c, boutons, actif, ici, onglets, pros, ...vers }: VersMessages & { c: CarnetPublic; /** 🍽️ « Mes amis | Mes pros » (`mes-pros.tsx`), et ce qu’on montre à la place de ses amis */ onglets?: ReactNode; pros?: ReactNode; /** 🌅 📺 🔖 */ boutons: ReactNode; actif?: string; /** c'est la page elle-même */ ici?: boolean }) {
  const [cherche, setCherche] = useState("");
  const lignes = lignesDe(c, vers);
  const vues = lignes.length > SANS_CHERCHER ? lignes.filter((l) => sansAccents(l.nom).includes(sansAccents(cherche.trim()))) : lignes;
  const crayon = (mot: string) => (
    <>
      <Trace t="crayon" taille={19} />
      {mot}
    </>
  );
  if (pros)
    return (
      <aside className={ici ? "pm-cote-liste ici" : "pm-cote-liste"} aria-label="Mes pros">
        <h1 className="pm-titre">Messages</h1>
        {onglets}
        {pros}
      </aside>
    );
  return (
    <aside className={ici ? "pm-cote-liste ici" : "pm-cote-liste"} aria-label="Mes conversations">
      <h1 className="pm-titre">Messages</h1>
      {onglets}
      <div className="pm-caps">{boutons}</div>
      {c.placeAmi ? (
        <button type="button" className="pm-pilule" style={{ alignSelf: "stretch", justifyContent: "center" }} onClick={vers.donnerSaPlace} data-donner-sa-place>
          Un trio à offrir à un ami
        </button>
      ) : null}
      {lignes.length > SANS_CHERCHER ? (
        <label className="pm-chercher pm-verre">
          <Trace t="louche" taille={19} />
          <input type="search" value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder="Chercher un ami" aria-label="Chercher un ami" data-chercher-un-ami />
        </label>
      ) : null}
      {vues.length ? (
        <div className="pm-lignes pm-verre">
          {vues.map(({ id, le, nom, image, mot, neuf, faire, attributs }) => (
            <button key={id} type="button" className={neuf ? "neuf" : ""} aria-current={actif === id ? "true" : undefined} onClick={faire} data-nouveau={neuf ? "" : undefined} {...attributs}>
              <Tete image={image} nom={nom} />
              <span className="mots">
                <b>{nom}</b>
                <small>{mot}</small>
              </span>
              <span className="quand">
                {le ? quand(le) : null}
                {neuf ? <i aria-label="Nouveau" role="img" /> : null}
              </span>
            </button>
          ))}
        </div>
      ) : lignes.length ? (
        <p className="pm-sous" role="status">
          Personne à ce nom.
        </p>
      ) : (
        <div className="pm-premier pm-verre">
          <h2>Écris à quelqu’un que tu aimes</h2>
          <p>Il reçoit ton message là où vous parlez déjà, dit par ton Mini-moi.</p>
          <button type="button" className="pm-pilule" onClick={vers.ecrire} data-ecrire-ailleurs>
            {crayon("Écrire à un ami")}
          </button>
          <BoutonCreer faire={vers.creer} />
        </div>
      )}
      {lignes.length ? (
        <>
          <div className="pm-pousse" />
          <div className="pm-faire">
            <BoutonCreer faire={vers.creer} />
            <button type="button" className="pm-pilule" onClick={vers.ecrire} data-ecrire-ailleurs>
              {crayon("Écrire")}
            </button>
          </div>
        </>
      ) : null}
    </aside>
  );
}

/** Lui, dans son décor. */
export type Lui = { role: RoleMini; image: string; vie?: ViePublique };
type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<{ carnet?: CarnetPublic; fil?: FilPublic; lettre?: string; autre?: string; depot?: Depot; url?: string } | null>;
/** Ce que tous les écrans de « Messages » reçoivent. `cote` : ses conversations, à gauche sur un ordinateur. */
type Commun = { /** 🏙️ le bouton de sa collection */ collection?: ReactNode; collectionSerree?: ReactNode; jeton: string; /** « Préviens-moi », en grand */ previens: () => void; moi: Lui; appel: Appel; erreur: string; attente: string; nav: ReactNode; cote: ReactNode; /** 🔖 donner un message à son Ange gardien */ garder: Garder };

/** Messages (`docs/univers/album.md` § 32) : sur le muret, ceux qui viennent de lui écrire ; dessous, toutes ses conversations. */
export function Messages({ places, changer, feuille, c, ecrire, fini, liste, vers, pros, ...x }: Commun & { /** ⏰ à côté de lui, sur le muret */ places?: ReactNode; /** 🎭 « Qui s’assoit ? » */ changer: () => void; feuille?: ReactNode; /** 🍽️ « Mes pros » est ouvert : ceux qui l’attendent sur le muret */ pros?: Assis[]; c: CarnetPublic; /** « Écrire à un ami » est ouvert */ ecrire: boolean; fini: () => void; liste: ReactNode; vers: VersMessages }) {
  if (ecrire) return <NouveauMessage {...x} minis={c.roles.map((r) => ({ role: r.cle, image: r.image, vie: c.vies.find((v) => v.role === r.cle) }))} droit={c.lettres.droit} email={c.compte.email} fini={fini} />;
  const lignes = lignesDe(c, vers);
  const assis = pros ?? lignes.filter((l) => l.neuf);
  return (
    <EcranMini nav={x.nav} plein decor={x.moi.role} tchat="liste" titre={<span style={{ flex: 1 }} />} droite={x.collection} dessus={feuille} erreur={x.erreur} attente={x.attente}>
      <MuretDesAmis {...x.moi} places={pros ? undefined : places} dit={assis.length ? "" : pros ? "On mange où ?" : lignes.length ? "Tout est lu !" : "On écrit à qui ?"} assis={assis} inviter={vers.ecrire} changer={changer} />
      {liste}
    </EcranMini>
  );
}

/** De vraies questions, pour qui ne sait pas quoi écrire. */
/** 🌅 De quoi l'accompagner. */
const IDEES_DU_MATIN = ["Bonne journée !", "Tu me manques", "Je pense à toi"];
const IDEES = ["Resto samedi soir ?", "Ta pire honte ?", "On se voit quand ?"];
/**
 * ✍️ Il écrit, son Mini-moi le dit dans sa bulle, et l'emmène chez un ami. Un lien part : son ami lui répond dans l'appli, sans compte
 * (§ 12). On demande d'abord son mois de naissance ; avant 15 ans, l'image part seule et l'ami répond dans WhatsApp.
 */
export function NouveauMessage({ jeton, moi: depart, minis, droit, email, appel, erreur, attente, nav, cote, moment, matin, mot = "", fini }: Omit<Commun, "previens" | "garder"> & { /** 🎭 tous les siens : il choisit lequel y va (§ 34) */ minis: Lui[]; /** 🌅 la surprise du matin */ matin?: Matin; /** ce qu'il a déjà écrit */ mot?: string; /** 📺 la vidéo du jour qu'il veut lui montrer */ moment?: MomentAEnvoyer; droit: DroitLettres; email: string; /** retour à ses conversations (s'il en a) */ fini?: () => void }) {
  const [message, setMessage] = useState(mot);
  const [joint, setJoint] = useState(moment);
  const [surprise, setSurprise] = useState(matin);
  // (📺 sans un mot, son Mini-moi dit ce que la vidéo lui fait)
  const phrase = message.trim() || (joint ? reactionVideo(joint.reaction).dit : "");
  // (dessinée d'avance : la feuille de partage doit s'ouvrir dans la foulée du toucher)
  const [carte, setCarte] = useState<{ de: string; fichier: File } | null>(null);
  const [suite, setSuite] = useState<"" | "partage" | "annule" | "enregistre" | "rate" | "prete">("");
  /** le lien fait pour ce message, pas encore parti */
  const [lien, setLien] = useState<{ de: string; url: string } | null>(null);
  const [pas, setPas] = useState<"message" | "age" | "previens">("message");
  const [naissance, setNaissance] = useState("");
  const comme = useComme({ jeton, depart, minis });
  const { moi, fond } = comme;
  const { role, image } = moi;
  const de = `${role} ${image} ${fond} ${phrase}`;
  useEffect(() => {
    if (!phrase) return;
    let parti = false;
    const t = window.setTimeout(
      () =>
        void carteDuMot(role, image, phrase, fond)
          .then((fichier) => parti || setCarte({ de, fichier }))
          .catch(() => parti || setSuite("rate")),
      250,
    );
    return () => {
      parti = true;
      window.clearTimeout(t);
    };
  }, [de, role, image, phrase, fond]);
  const prete = Boolean(phrase) && carte?.de === de;
  const ecrire = (v: string) => {
    setMessage(v);
    setSuite("");
  };
  // (🎭 parti : il se montre comme ça partout, la conversation où l'ami répond aussi ; avec une vidéo, c'est sa réaction qui choisit)
  const resterComme = () => void (!moment && role !== depart.role && appel("role", { role }));
  const envoyer = async () => {
    if (!prete) return;
    if (droit === "demander") return setPas("age");
    if (droit === "non")
      return void partagerFichier(carte.fichier, true).then((x) => {
        setSuite(x);
        if (x === "partage" || x === "enregistre") resterComme();
      });
    let url = lien?.de === de ? lien.url : "";
    if (!url) {
      const j = await appel("lettre", { phrase, role, image: await enDonnees(carte.fichier), fond, moment: joint, matin: surprise }, "Il fait sa valise…");
      if (!j?.lettre) return;
      url = `${window.location.origin}/m/mot/${j.lettre}`;
      setLien({ de, url });
    }
    const x = await partagerLien(surprise ? "J’ai une surprise pour toi :" : joint ? `Regarde à ${minutesVideo(joint.la)} :` : "Mon Mini-moi a un message pour toi :", url);
    if (x === "partage") {
      resterComme();
      // (parti : le prochain ami aura son lien à lui)
      setLien(null);
      setMessage("");
      setJoint(undefined);
      setSurprise(undefined);
      if (aProposer(jeton, Boolean(email))) setPas("previens");
    }
    setSuite(x === "refuse" ? "prete" : x);
  };
  const parti = suite === "partage";
  const mots: Partial<Record<typeof suite, string>> = { enregistre: "L’image est enregistrée. Glisse-la dans ta conversation.", rate: "L’image n’a pas pu se faire. Réessaie avec un autre message.", prete: "Il est prêt. Touche encore une fois.", partage: droit === "non" ? "Ton ami te répond dans WhatsApp." : "Sa réponse arrivera ici." };
  if (pas === "previens")
    return (
      <Previens
        {...{ jeton, email, moi, appel, erreur, attente, nav, cote }}
        fini={() => {
          // (il revoit « C'est parti ! » ; après une surprise ou une vidéo, il retourne d'où il vient)
          setPas("message");
          if (moment || matin) fini?.();
        }}
      />
    );
  return (
    <EcranMini nav={nav} cote={cote} plein decor={role} sol={comme.sol} tchat={`message grand${fini ? " sans-nav" : ""}`} retour={pas === "age" ? () => setPas("message") : fini} erreur={erreur} attente={attente}>
      <SceneMoi {...moi} dit={pas === "age" ? "Ton ami va pouvoir me répondre ici !" : phrase ? enBref(phrase) : parti ? "C’est parti !" : "Je lui dis quoi ?"} hauteur={190} monde={{ fond }} titre={<><h1>{pas === "message" ? "Nouveau message" : ""}</h1>{pas === "message" ? <Glisser vers={comme.voisin} /> : null}</>} />
      {pas === "age" ? (
        <div className="pm-message">
          <DateNaissance change={setNaissance} />
          <button type="button" className="pm-btn" disabled={!naissance} onClick={() => void appel("dire-age", { naissance }, "Un instant…").then((j) => j && setPas("message"))} data-dire-mon-age>
            C’est bon
          </button>
          <p className="pm-sous">On ne la montre à personne.</p>
        </div>
      ) : (
        <div className="pm-message">
          {joint ? <MomentJoint m={joint} oter={() => setJoint(undefined)} /> : null}
          {surprise ? <MatinJoint image={image} oter={() => setSurprise(undefined)} /> : null}
          <ChoisirLaScene {...comme} minis={minis} />
          {phrase || comme.ouvert ? null : (
            <div className="pm-pilules" role="group" aria-label="Des idées">
              {(surprise ? IDEES_DU_MATIN : IDEES).map((p, k) => (
                <button key={p} type="button" className="pm-pilule b pm-verre" onClick={() => ecrire(p)} data-idee-message={k}>
                  {p}
                </button>
              ))}
            </div>
          )}
          <textarea className="pm-champ pm-verre" rows={2} value={message} maxLength={surprise ? MOT_MATIN_MAX : PHRASE_MAX} onChange={(e) => ecrire(e.target.value.replace(/\n/g, " "))} placeholder={joint ? "Un mot avec\u00a0? (si tu veux)" : surprise ? "Ton petit mot avec" : "Écris ton message"} aria-label="Ton message" data-ma-phrase />
          <button type="button" className="pm-btn" disabled={!prete} onClick={() => void envoyer()} data-envoyer-a-un-ami>
            Envoyer à un ami
          </button>
          <p className="pm-sous" role="status" style={{ margin: 0 }} hidden={!mots[suite]} data-suite={suite}>
            {mots[suite]}
          </p>
          {suite === "enregistre" ? (
            <a className="pm-btn b" href="https://web.whatsapp.com/" target="_blank" rel="noreferrer" data-ouvrir-whatsapp>
              Ouvrir WhatsApp
            </a>
          ) : null}
        </div>
      )}
    </EcranMini>
  );
}

/** 🎭 Ce que ce Mini-moi sait déjà faire en vidéo. */
const clipsDe = (gestes: CarnetPublic["gestes"], role: RoleMini): ClipsDuMot => Object.fromEntries((gestes ?? []).filter((g) => g.role === role).map((g) => [g.geste === "louche" || g.geste === "vu" ? "loupe" : g.geste === "bravo" ? "fete" : g.geste, g.clip]));
/** 💬 Sa conversation avec un ami sans compte : il accepte d'abord de le lire (ou refuse), puis ils se parlent. */
export function UneReponse({ x, creer, gestes: filmes, payer, gratuit, roles, brouillon, moment, matin, decider, retour, jeton, email, previens, moi, appel, garder, ...ecran }: Commun & { /** 😆 ses gestes déjà filmés */ gestes: CarnetPublic["gestes"]; /** son Mini-moi lui a été offert : le reste des gestes vient avec les 2,99 € */ payer: () => void; /** 🥇 il a encore un trio gratuit à offrir */ gratuit: boolean; /** 📺 la vidéo du jour qu'il veut lui montrer */ moment?: MomentAEnvoyer; /** 🌅 */ matin?: Matin; /** ses Mini-moi */ roles: CarnetPublic["roles"]; /** ce qu'il voulait lui envoyer */ brouillon?: string; email: boolean; x: ReponsePublique; /** 🎬 */ creer: () => void; decider: (quoi: Decision) => void; retour: () => void }) {
  const lue = x.texte !== null;
  const [joint, setJoint] = useState(moment);
  const [surprise, setSurprise] = useState(matin);
  const { id, nouveaux } = x;
  // (il l'a sous les yeux : c'est lu)
  useEffect(() => {
    if (lue && nouveaux) void appel("reponse", { id, quoi: "lire" });
  }, [appel, id, lue, nouveaux]);
  const gestes = useGestesDeLaLettre(lue ? x.mots : null, x.prenom);
  // (un geste se filme : il se joue dès qu'il est prêt)
  const pause = gestes.vite ? 5_000 : 20_000;
  useEffect(() => {
    const t = window.setInterval(() => document.visibilityState === "visible" && void appel("etat"), pause);
    return () => window.clearInterval(t);
  }, [appel, pause]);
  const dernier = x.mots.findLast((m) => !m.attention?.quand);
  const monde = useMonde(lue ? { monde: x.monde, jour: null } : null);
  const monMini = roles.find((r) => r.cle === monde.mini);
  // (l'inviter se passe dans WhatsApp : ce téléphone s'en souvient, rien n'est écrit à sa place dans la conversation)
  const [invite, setInvite] = useState(() => lireIci(`clikme-invite-${id.slice(0, 16)}`) === "1");
  const [place, setPlace] = useState<PourVenir | null>(null);
  // (🪙 lui offrir son Mini-moi se paie avec ses crédits)
  const bourse = useMesCredits(jeton, place !== null && x.cadeau === "possible");
  const [avoir, setAvoir] = useState(false);
  const venir = (pour: PourVenir) => {
    monde.fermer();
    setPlace(pour);
  };
  const pieces = usePieces({
    moi,
    lui: null,
    gauche: "moi",
    nom: x.prenom,
    fichiers: x.fichiers,
    jouer: true,
    // (🎬 sans son Mini-moi, le film dit ce qu'il lui faut ; il l'a déjà : il ne manque que d'être amis)
    plus: x.ciel ? [{ cle: "attention", nom: "Une attention", trace: "bisou", faire: () => monde.vers("attention") }, { cle: "film", nom: "Film à deux", trace: "lire", faire: () => (x.ami ? monde.vers("film") : venir("film")) }] : undefined,
    envoyer: async (piece) => Boolean(await appel("piece", { id, piece })),
    ouDeposer: async (type) => (await appel("ou-deposer", { id, type }))?.depot ?? null,
    retirer: async (message) => Boolean(await appel("retirer-piece", { id, message })),
  });
  const leur = dansSonDecor(monde.la, x.fond);
  const attentions = useAttentions({
    fil: { fichiers: x.fichiers, pluie: false },
    prenom: x.prenom,
    moi: (monMini ?? moi).image,
    lui: "",
    ici: fondDuMonde(leur?.fond)?.cle ?? fondDuRole(monMini?.cle ?? moi.role),
    envoyer: async (envoi) => {
      const ok = Boolean(await appel("attention", { id, envoi }));
      if (ok) monde.fermer();
      return ok;
    },
    vivre: async (message, oui) => Boolean(await appel("vivre-attention", { id, message, oui })),
    annuler: (message) => void appel("retirer-piece", { id, message }),
  });
  // (🎭 son ami n'a pas de Mini-moi ici : ses mots changent le ciel, les siens le font jouer)
  const mot: MotDeScene | null = !lue ? null : !dernier ? { id: REPONSE, moi: false, texte: x.texte! } : dernier.texte && !dernier.piece && !dernier.ciel && !dernier.geste ? dernier : null;
  const vivant = useSceneVivante({
    pret: lue,
    mot,
    libre: !monde.ouvert && !gestes.scene && !gestes.dit && pieces.voix === null && !joint,
    fond: leur?.fond ?? "",
    clips: { 0: clipsDe(filmes, monMini?.cle ?? moi.role), 1: {} },
    images: { 0: monMini?.image ?? moi.image, 1: "" },
    deux: false,
  });
  const joue = vivant.jeu?.texte && !vivant.jeu.qui ? vivant.jeu.texte : "";
  const choix: Choix[] = [
    { nom: lue ? "Effacer" : "Refuser", cle: "effacer", faire: () => decider("effacer") },
    { nom: "Bloquer", cle: "bloquer", faire: () => window.confirm(`Bloquer ${x.prenom} ? Ses messages n’arriveront plus.`) && decider("bloquer") },
    { nom: "Signaler", cle: "signaler", rouge: true, faire: () => decider("signaler") },
  ];
  return (
    <EcranFil
      {...ecran}
      {...moi}
      {...(monMini && monMini.cle !== moi.role ? { role: monMini.cle, image: monMini.image, vie: undefined } : {})}
      erreur={ecran.erreur || pieces.erreur}
      attente={ecran.attente || pieces.attente}
      dessus={pieces.dessus ?? attentions.dessus}
      voix={pieces.voix}
      voisin={lue ? { place: <PlaceLibre prenom={x.prenom} bouton={x.ami ? `Faire asseoir ${x.prenom}` : x.cadeau === "offert" ? "Mini-moi offert" : invite ? "Invitation envoyée" : `Inviter ${x.prenom}`} faire={x.ami ? () => decider("amis") : () => venir("place")} /> } : undefined}
      monde={leur}
      vivant={lue ? vivant : undefined}
      droite={<>{x.ciel ? <BoutonCiel ouvert={monde.ouvert} neuf={!x.monde} faire={() => {
        setPlace(null);
        monde.ouvrir();
      }} /> : null}{ecran.collectionSerree}</>}
      geste={gestes.scene}
      dit={gestes.dit || enBref(joue) || (monde.ouvert ? "" : joint ? reactionVideo(joint.reaction).dit : lue ? enBref(x.mots.filter((m) => m.moi && m.texte).at(-1)?.texte ?? x.phrase) : "On lit ?")}
      nom={x.prenom}
      sous={x.majeur ? "18 ans ou plus" : undefined}
      tete={<Tete nom={x.prenom} taille={42} />}
      retour={retour}
      choix={choix}
      suivre={`${lue} ${x.mots.length}`}
      bas={
        monde.ouvert ? (
          <ChoisirCiel key={monde.depart} attentions={{ permis: x.fichiers, preparer: attentions.preparer }} depart={monde.depart} la={monde.la} pose={x.monde?.la ?? null} prenom={x.prenom} voir={monde.essayer} fermer={monde.fermer} minis={{ tous: roles, la: monde.mini ?? moi.role, choisi: monde.mini, vu: x.mots.findLast((m) => m.moi && m.ciel?.role)?.ciel?.role ?? x.role, prendre: monde.prendre }} film={<FilmADeux quand={x.ami ? "vous êtes amis sur ClikMe" : `${x.prenom} a son Mini-moi`} place={x.ami ? { nom: "Devenir amis sur ClikMe", faire: () => decider("amis") } : { nom: `Faire venir ${x.prenom}`, faire: () => venir("film") }} />} envoyer={async () => {
            if (!(await appel("ciel", { id, monde: monde.la, role: monde.mini }))) return;
            if (monde.mini && monde.mini !== moi.role) await appel("role", { role: monde.mini });
            monde.fermer();
          }} />
        ) : avoir && bourse.credits ? (
          <AvoirDesCredits jeton={jeton} credits={bourse.credits} ilFaut={CREDITS_MINI} pour={`reponse-${id}`} retour={() => setAvoir(false)} recu={bourse.setCredits} />
        ) : place && !x.ami ? (
          <GarderSaPlace
            pour={place}
            prenom={x.prenom}
            cadeau={x.cadeau}
            gratuit={gratuit}
            dejaMini={x.dejaMini}
            invite={invite}
            lien={x.lien ? `${window.location.origin}/m/mot/${x.lien}` : ""}
            inviter={() => {
              garderIci(`clikme-invite-${id.slice(0, 16)}`, "1");
              setInvite(true);
            }}
            caisse={{ solde: bourse.credits?.solde ?? null, enAvoir: () => setAvoir(true) }}
            offrir={async (sansPayer) => {
              const r = await appelMini({ jeton, action: "offrir", id, ...(sansPayer ? { gratuit: true } : {}) });
              void bourse.relire();
              if (r.erreur !== undefined) return r.erreur;
              await appel("etat");
              return "";
            }}
            fermer={() => setPlace(null)}
          />
        ) : lue ? (
          <div className="pm-bas">
            {x.ami ? (
              <div className="pm-pilules">
                <button type="button" className="pm-pilule" onClick={() => decider("amis")} data-devenir-amis>
                  Devenir amis sur ClikMe
                </button>
              </div>
            ) : null}
            {x.mots.some((m) => m.moi) ? <LignePrevenir qui={{ jeton }} mot={`Te prévenir quand ${x.prenom} répond\u00a0?`} email={email} ouvrir={previens} /> : null}
            {surprise ? <BarreDuMatin m={surprise} image={moi.image} nom={x.prenom} barre={pieces.barre} oter={() => setSurprise(undefined)} donner={async (piece) => Boolean(await appel("piece", { id, piece }))} /> : joint ? <BarreDuMoment m={joint} oter={() => setJoint(undefined)} montrer={async (piece) => Boolean(await appel("piece", { id, piece }))} /> : <>{x.fichiers === "non" ? null : <BoutonCreer pour={x.prenom} faire={creer} />}<Barre label={`Écris à ${x.prenom}`} max={REPONSE_MAX} garde={brouillon} envoyer={async (texte) => Boolean(await appel("mot-lettre", { id, texte }))} {...pieces.barre} gestes={filmes ? (fermer) => (
              <Bibliotheque
                roles={roles}
                role={moi.role}
                gestes={filmes}
                coups={x.coups}
                lu={x.mots.findLast((m) => !m.geste && !m.attention?.quand)?.moi ?? false}
                seul={() => {
                  fermer();
                  if (x.ami) decider("amis");
                  else venir("geste");
                }}
                changer={(role) => void appel("role", { role })}
                faire={(geste) => {
                  fermer();
                  if (!pourTous(geste) && x.coups === "payer") payer();
                  else void appel("reagir", { id, geste, role: moi.role });
                }}
              />
            ) : undefined} /></>}
          </div>
        ) : undefined
      }
    >
      <div style={{ display: "contents" }} data-reponse={lue ? "lue" : "attend"}>
        <StylesDuMonde />
        {gestes.avec(PHRASE, true, x.matin ? pieces.une(PHRASE, true, { quoi: "matin", ...x.matin, mot: x.phrase }, true) : x.moment ? pieces.une(PHRASE, true, { quoi: "moment", ...x.moment, mot: x.phrase, image: roles.find((r) => r.cle === x.moment!.role)?.image ?? moi.image }, true) : <Gardable moi texte={x.phrase} garder={garder} />)}
        {x.texte !== null ? (
          gestes.avec(REPONSE, false, <Gardable texte={x.texte} de={x.prenom} garder={garder} />)
        ) : (
          <>
            {/* (pas ses mots : on ne les a pas avant d'accepter) */}
            <p className="pm-mot pm-cache" aria-label={`Le message ${deQui(x.prenom)}, caché`}>
              <span aria-hidden="true">Un petit mot pour toi</span>
            </p>
            <div className="pm-pilules" style={{ justifyContent: "flex-start" }}>
              <button type="button" className="pm-pilule" onClick={() => decider("lire")} data-lire>
                Lire
              </button>
              <button type="button" className="pm-pilule b" onClick={() => decider("effacer")} data-refuser>
                Refuser
              </button>
            </div>
          </>
        )}
        {x.mots.map((m) => m.geste ? <Fragment key={m.id}>{gestes.seulement(m.id)}</Fragment> : gestes.avec(m.id, m.moi,
          m.piece ? (
            <Fragment key={m.id}>{pieces.une(m.id, m.moi, m.piece)}</Fragment>
          ) : m.ciel ? (
            <LigneDuCiel key={m.id} m={{ moi: m.moi, ...m.ciel }} prenom={x.prenom} />
          ) : ligneDeLettre(m, x.prenom, attentions.carte) ?? (
            <Gardable key={m.id} moi={m.moi} texte={m.texte} de={x.prenom} garder={garder} />
          ), Boolean(m.ciel ?? m.reponse),
        ))}
        {x.cadeau === "offert" || x.cadeau === "pris" ? (
          <p className="pm-ligne-ciel" data-cadeau={x.cadeau}>
            Tu as offert son Mini-moi à {x.prenom}
          </p>
        ) : null}
        {dernier?.moi && x.lien ? (
          <a className="pm-par-wa" href={`https://wa.me/?text=${encodeURIComponent(`Je t’ai répondu ici : ${window.location.origin}/m/mot/${x.lien}`)}`} target="_blank" rel="noreferrer" data-lui-envoyer>
            <Trace t="whatsapp" taille={20} />
            Le lui envoyer sur WhatsApp
          </a>
        ) : null}
      </div>
    </EcranFil>
  );
}

/** 📺 De quoi écrire quand une vidéo du jour attend au-dessus : ses mots partent avec elle, même sans mots. */
function BarreDuMoment({ m, oter, montrer }: { m: MomentAEnvoyer; oter: () => void; montrer: (piece: Record<string, unknown>) => Promise<boolean> }) {
  return (
    <Barre
      label={"Un mot avec\u00a0? (si tu veux)"}
      max={MOT_MOMENT_MAX}
      joint={<MomentJoint m={m} oter={oter} />}
      envoyer={async (mot) => {
        const ok = await montrer({ quoi: "moment", ...m, mot });
        if (ok) oter();
        return ok;
      }}
    />
  );
}

/** 🌅 La surprise du matin attend au-dessus : elle part avec ses mots, ou sa vraie voix. */
function BarreDuMatin({ m, image, nom, barre, oter, donner }: { m: Matin; image: string; nom: string; barre: ReturnType<typeof usePieces>["barre"]; oter: () => void; donner: (piece: Record<string, unknown>) => Promise<boolean> }) {
  const partir = async (plus: Record<string, unknown>) => {
    const ok = await donner({ quoi: "matin", ...m, ...plus });
    if (ok) oter();
    return ok;
  };
  const { vocal } = barre;
  return <Barre label={vocal ? "Un mot, ou ta voix" : `Un mot pour ${nom}`} max={MOT_MATIN_MAX} avecUnMot joint={<MatinJoint image={image} oter={oter} />} envoyer={(mot) => partir({ mot })} vocal={typeof vocal === "function" ? (donnees) => partir({ donnees }) : vocal} demanderAge={barre.demanderAge} dire={barre.dire} />;
}

export function Conversation({ versReveil, reveiller, c, a, avoir, inventer, creer, emoticone, versMinis, brouillon, moment, matin, jeton, previens, moi, appel, garder, retour, voir, preter, payer, quitter, signaler, ...ecran }: Commun & { /** ⏰ « Régler mon réveil » */ versReveil: () => void; /** ⏰ avec lui, tout de suite */ reveiller?: RoleMini; /** 🎭 celui qu’il vient d’essayer ici, à garder */ avoir: (r: RoleMini, f: Facon) => void; /** « En inventer un » */ inventer?: () => void; /** 😄 un Mini-moi du catalogue, à lui envoyer tout de suite */ emoticone?: string; /** l'onglet « Mini-moi », sur celui-là (vide : le catalogue) */ versMinis: (id: string) => void; /** son Mini-moi lui a été offert : le reste des gestes vient avec les 2,99 € */ payer: () => void; /** ce qu'il voulait lui envoyer */ brouillon?: string; /** 📺 la vidéo du jour qu'il veut lui montrer */ moment?: MomentAEnvoyer; /** 🌅 */ matin?: Matin; c: CarnetPublic; a: AmiPublic; retour: () => void; voir: (jeton: string) => void; preter: (r: RoleMini) => void; /** 🎬 une scène pour lui */ creer: () => void; quitter: () => void; signaler: () => void }) {
  const [fil, setFil] = useState<FilPublic | null>(null);
  const [joint, setJoint] = useState(moment);
  const [surprise, setSurprise] = useState(matin);
  // (une relecture partie avant ce qu'il vient de faire raconte le passé : elle ne compte plus)
  const faits = useRef(0);
  const relire = useCallback(() => {
    const avant = faits.current;
    return appel("fil", { ami: a.id }).then((j) => j?.fil && avant === faits.current && setFil(j.fil));
  }, [appel, a.id]);
  const gestes = useGestes(fil, a.prenom);
  const pouvoir = usePouvoir(gestes);
  const monde = useMonde(fil);
  useEffect(() => void relire(), [relire]);
  // (un geste se filme : il se joue dès qu'il est prêt)
  const pause = pouvoir.joue ? 45_000 : gestes.vite || fil?.duMot?.attend || fil?.film?.etat === "tourne" ? 4_000 : 20_000;
  useEffect(() => {
    const t = window.setInterval(() => document.visibilityState === "visible" && void relire(), pause);
    return () => window.clearInterval(t);
  }, [relire, pause]);
  useArrivee((x) => void (x.mini === "nouveau" && relire()));
  const recu = (j: { fil?: FilPublic } | null) => {
    if (j?.fil) {
      faits.current++;
      setFil(j.fil);
    }
    return Boolean(j?.fil);
  };
  const partagerFilm = (film: string, oui: boolean) => appel("partager-film", { ami: a.id, film, oui }).then(recu);
  const film = useFilm(fil, { retirer: (message) => void appel("retirer-piece", { ami: a.id, message }).then(recu), partager: (x) => partagerFilm(x, true) });
  // (comme il se montre ici ; ses scènes ne le font jouer que s'il le prête)
  const lui = fil ? fil.lui : a.montre;
  const pret = a.prets.find((r) => r.cle === lui?.role) ?? a.prets[0];
  const monMini = c.roles.find((r) => r.cle === monde.mini);
  const jour = useJour(fil, a.id, Boolean(lui));
  /** 🎭 « Qui s'assoit ? » est ouvert ; celui qu'il n'a pas, assis ici le temps de voir */
  const [quiSAssoit, setQuiSAssoit] = useState(false);
  const [essai, setEssai] = useState<RoleMini | null>(null);
  const asseoir = async (role: RoleMini) => {
    setQuiSAssoit(false);
    if (!c.roles.some((r) => r.cle === role)) return setEssai(role);
    // (son ami le voit ici ; et c'est lui partout)
    if (fil?.ciel && role !== fil.mien) recu(await appel("ciel", { ami: a.id, monde: fil.monde?.la ?? { fond: "" }, role }));
    if (role !== c.role) await appel("role", { role });
  };
  // (🎭 § 37 : les messages qu'il met dans la scène ; `null` : il n'en fait pas)
  const [aJouer, setAJouer] = useState<string[] | null>(null);
  const derniersMots = fil?.messages.filter((m) => m.quoi === "mot").slice(-SCENE_MAX).map((m) => m.id) ?? [];
  const caisse: Caisse = {
    payer: async (quoi, accord, avant) => {
      const j = await (typeof quoi === "number" ? appel("acheter-credits", { ami: a.id, credits: quoi, accord, renonce: true }) : appel("s-abonner", { ami: a.id, formule: quoi, accord, renonce: true }));
      if (!j?.url) return;
      garderAvantDePayer({ ami: a.id, avant, ...(aJouer ? { messages: aJouer } : {}) });
      window.location.assign(j.url);
    },
    offrir: async (code) => recu(await appel("code-credits", { ami: a.id, code })),
    vitrine: (
      <div className="pm-au-bord" style={{ "--sous": "64px" } as CSSProperties}>
        <SceneMoi role={monMini?.cle ?? moi.role} image={(monMini ?? moi).image} dit="" hauteur={196} voisin={lui ? { image: lui.image } : undefined} monde={{ fond: "lune" }} />
      </div>
    ),
  };
  // (🪙 il revient de la page de paiement : le film, ou la scène, qu'il allait demander)
  const [reprise, setReprise] = useState<Reprise | null>(null);
  const rouvrir = useRef(monde.vers);
  useEffect(() => void (rouvrir.current = monde.vers));
  const studioLa = Boolean(fil?.studio);
  const filLa = Boolean(fil);
  useEffect(() => {
    if (!studioLa) return;
    const t = window.setTimeout(() => {
      const r = reprendreAvantDePayer(a.id);
      if (!r) return;
      setReprise(r);
      if (r.messages) setAJouer(r.messages);
      else rouvrir.current("film");
    }, 0);
    return () => window.clearTimeout(t);
  }, [studioLa, a.id]);
  const demanderAge = useRef(() => undefined as void);
  const [refus, setRefus] = useState("");
  const live = useLive({
    fil,
    prenom: a.prenom,
    depart: monMini?.cle ?? moi.role,
    minis: c.roles,
    chezLui: lui,
    appeler: async (faire, plus) => {
      setRefus("");
      const r = await appelMini<{ fil: FilPublic }>({ jeton, action: "live", ami: a.id, faire, ...plus });
      if (r.erreur !== undefined) setRefus(r.erreur);
      else recu(r);
      return r.erreur === undefined ? (r.fil ?? null) : null;
    },
    relire: () => void relire(),
    demanderAge: () => demanderAge.current(),
    signaler,
    quitter,
  });
  const reveil = useReveillerUnAmi({
    c,
    fil,
    prenom: a.prenom,
    depart: monMini?.cle ?? moi.role,
    avec: reveiller,
    age: () => demanderAge.current(),
    envoyer: async (envoi) => {
      const ok = recu(await appel("reveil", { ami: a.id, envoi }));
      if (ok) void relire();
      return ok;
    },
    retirer: (message) => void appel("retirer-piece", { ami: a.id, message }).then(recu),
    regler: versReveil,
  });
  const pieces = usePieces({
    moi,
    lui: pret ? { role: pret.cle, image: pret.image } : null,
    gauche: "moi",
    nom: a.prenom,
    fichiers: fil?.fichiers ?? "non",
    jouer: Boolean(fil),
    avant: reveil.tiroir,
    plus: [...(live.possible && !live.enLive ? [{ cle: "live", nom: "Se parler en live", trace: "ondes" as const, faire: live.proposer }] : []), ...(fil?.ciel ? [{ cle: "attention", nom: "Une attention", trace: "bisou" as const, faire: () => monde.vers("attention") }] : []), ...(fil?.studio ? [{ cle: "film", nom: "Film à deux", trace: "lire" as const, faire: () => monde.vers("film") }] : []), ...(fil?.studio && derniersMots.length >= SCENE_MIN ? [{ cle: "en-scene", nom: "Transformer en scène", trace: "clap" as const, faire: () => setAJouer(derniersMots) }] : [])],
    envoyer: async (piece) => recu(await appel("piece", { ami: a.id, piece })),
    ouDeposer: async (type) => (await appel("ou-deposer", { ami: a.id, type }))?.depot ?? null,
    retirer: async (message) => recu(await appel("retirer-piece", { ami: a.id, message })),
    direAge: async (naissance) => {
      const j = await appel("dire-age", { naissance });
      if (j) await relire();
      return Boolean(j);
    },
  });
  useEffect(() => void (demanderAge.current = pieces.barre.demanderAge));
  const miens = useMesEmoticones(jeton, c.minis);
  const emo = useEmoticones(fil, { prendre: c.minis ? versMinis : undefined, demanderAge: pieces.barre.demanderAge });
  const envoyerEmoticone = async (id: string, sur?: string) => {
    if (fil?.fichiers === "age") return pieces.barre.demanderAge();
    setRefus("");
    const r = await appelMini<{ fil: FilPublic }>({ jeton, action: "envoyer", ami: a.id, id, sur }, "/api/mini/crees");
    if (r.erreur !== undefined) setRefus(r.erreur);
    else recu(r);
  };
  // (😄 il l'a choisi dans le catalogue : il part dès que la conversation est là, une seule fois)
  const aEnvoyer = useRef(emoticone);
  const partir = useRef(envoyerEmoticone);
  useEffect(() => void (partir.current = envoyerEmoticone));
  useEffect(() => {
    if (!filLa || !aEnvoyer.current) return;
    const id = aEnvoyer.current;
    aEnvoyer.current = undefined;
    void partir.current(id);
  }, [filLa]);
  const attentions = useAttentions({
    fil,
    prenom: a.prenom,
    moi: (monMini ?? moi).image,
    lui: lui?.image ?? "",
    ici: fondDuMonde(monde.la?.fond)?.cle ?? fondDuRole(monMini?.cle ?? moi.role),
    demanderAge: pieces.barre.demanderAge,
    envoyer: async (envoi) => {
      const ok = recu(await appel("attention", { ami: a.id, envoi: { ...envoi, role: monde.mini ?? moi.role } }));
      if (ok) monde.fermer();
      return ok;
    },
    vivre: async (message, oui) => recu(await appel("vivre-attention", { ami: a.id, message, oui })),
    annuler: (message) => void appel("retirer-piece", { ami: a.id, message }).then(recu),
  });
  const reagir = (geste: Geste, role: RoleMini, sur?: string) => {
    if (!pourTous(geste) && fil?.coups === "age") pieces.barre.demanderAge();
    else if (!pourTous(geste) && fil?.coups === "payer") payer();
    else void appel("reagir", { ami: a.id, geste, role, sur }).then(recu);
  };
  // (🌟 son Super Mini-moi est sur la scène : toucher un message propose ses pouvoirs)
  const sesPouvoirs = (monMini?.cle ?? moi.role) === "super" && c.gestes && fil && !fil.sansGestes && fil.coups !== "non" ? c.pouvoirs : null;
  // (✋ ses Mini-moi inventés qui attrapent un message : toucher un message le propose aussi)
  const attrapeurs = fil && !fil.sansGestes && fil.fichiers !== "non" ? (miens ?? []).filter((x) => x.attrape) : [];
  const ligne = (m: MessagePublic) => {
    if (m.quoi === "attention") return attentions.carte(m);
    if (m.quoi === "live") return live.ligne(m);
    if (m.quoi === "reveil") return reveil.carte(m, m.voix ? pieces.une(m.id, m.moi, { quoi: "vocal", adresse: m.voix, duree: m.duree }) : null);
    if (m.quoi === "reponse") return <LigneReponse m={m} prenom={a.prenom} />;
    if (m.quoi === "mot" && aJouer) return <MotAChoisir moi={m.moi} texte={m.texte} choisi={aJouer.includes(m.id)} plein={aJouer.length >= SCENE_MAX} toucher={() => setAJouer(aJouer.includes(m.id) ? aJouer.filter((x) => x !== m.id) : [...aJouer, m.id])} />;
    if (m.quoi === "mot") return <Gardable id={m.id} moi={m.moi} texte={m.texte} de={a.prenom} garder={garder} pouvoirs={surUnMessage(m, gestes.souleves.has(m.id), pouvoir.joue || emo.joue ? null : sesPouvoirs, pouvoir.joue || emo.joue ? [] : attrapeurs)} faire={(p) => (p.startsWith("attrape:") ? void envoyerEmoticone(p.slice(8), m.id) : reagir(p as Pouvoir, "super", m.id))} />;
    if (m.quoi === "scene")
      return (
        <div className={`pm-carte${m.moi ? " moi" : ""}`} data-carte-scene>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.image} alt={m.moi ? "Ta scène" : `Une scène ${deQui(a.prenom)}`} />
          {m.moi ? (
            <button type="button" className="pm-ailleurs" onClick={() => void enFichier(m.image).then(partagerAilleurs).catch(() => setRefus("L’image n’est pas arrivée. Réessaie."))} aria-label="Partager ailleurs" data-partager-ailleurs>
              <Trace t="partager" taille={21} />
            </button>
          ) : null}
        </div>
      );
    if (m.quoi === "piece") {
      const { piece } = m;
      // (une scène où l'on n'est qu'une ombre : un toucher, et l'on y joue)
      const ombre = piece.quoi === "joue" && !m.moi && !piece.images[1];
      return (
        <>
          {pieces.une(m.id, m.moi, piece)}
          {ombre && !c.pretes.includes(moi.role) ? (
            <button type="button" className="pm-pilule b pm-verre" style={{ alignSelf: "flex-start" }} onClick={() => preter(moi.role)} data-jouer-dedans>
              Y mettre mon Mini-moi
            </button>
          ) : null}
        </>
      );
    }
    if (m.quoi === "geste") return gestes.seul(m);
    if (m.quoi === "emoticone") return emo.ligne(m);
    if (m.quoi === "film") return <CarteFilm film={m.film} voir={() => film.voir(m.film)} />;
    if (m.quoi === "partage")
      return m.attend ? (
        <div className="pm-mot" data-partage-film="attend">
          Je peux montrer notre film ailleurs ?
          <span className="pm-oui-non">
            <button type="button" className="pm-pilule" onClick={() => void partagerFilm(m.film, true)} data-partage-oui>
              D’accord
            </button>
            <button type="button" className="pm-pilule b pm-verre" onClick={() => void partagerFilm(m.film, false)} data-partage-non>
              Non
            </button>
          </span>
        </div>
      ) : (
        <p className="pm-sous" data-partage-film={m.mot}>
          {m.moi ? "" : `${a.prenom} `}
          {partageEnMots(m.moi, m.mot)}
        </p>
      );
    if (m.quoi === "ciel") return <LigneDuCiel m={m} prenom={a.prenom} />;
    if (m.quoi === "ami") return <p className="pm-sous">Vous êtes amis</p>;
    if (m.quoi === "demande") {
      const prete = c.pretes.includes(m.role);
      if (m.moi) return <p className="pm-sous">Tu lui as demandé son Mini-moi : {sonRole(m.role)}</p>;
      return (
        <div className="pm-mot" data-demande={m.role}>
          Je peux jouer avec {tonRole(m.role)} ?
          {prete ? (
            <small>Tu le prêtes</small>
          ) : (
            <button type="button" className="pm-pilule" style={{ marginTop: 8 }} onClick={() => preter(m.role)} data-dire-oui>
              Oui, je le prête
            </button>
          )}
        </div>
      );
    }
    const x = m.surprise;
    if (!x) return <p className="pm-sous">Une surprise retirée</p>;
    return (
      <button type="button" className={`pm-carte${m.moi ? " moi" : ""}`} onClick={() => voir(x.jeton)} aria-label={x.visible ? x.texte || "Une surprise" : m.moi ? "Ta surprise, pas encore vue" : "Une surprise pour toi"} data-carte-surprise={x.visible ? "visible" : "cachee"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={x.image} alt="" />
        {x.visible ? null : <span>{m.moi ? "Pas encore vue" : "?"}</span>}
      </button>
    );
  };
  const { joue } = gestes;
  const libre = monde.duJour && !monde.ouvert && !film.haut && !film.dit && !gestes.dit && !joue && !emo.joue && pieces.voix === null;
  const scene = jour && libre && !joint ? jour : null;
  // (🎭 la scène joue le dernier mot, tant que rien d'autre ne se passe là-haut)
  const tout = fil?.messages.at(-1);
  const vivant = useSceneVivante({
    pret: Boolean(fil),
    mot: tout?.quoi === "mot" ? tout : null,
    libre: !monde.ouvert && !film.haut && !film.dit && !gestes.dit && !joue && !emo.joue && pieces.voix === null && !joint && !attentions.dessus,
    fond: monde.la?.fond ?? "",
    clips: { 0: clipsDe(c.gestes, monMini?.cle ?? moi.role), 1: {} },
    duMot: monMini && monMini.cle !== fil?.mien ? null : fil?.duMot,
    images: { 0: monMini?.image ?? moi.image, 1: lui?.image ?? "" },
    deux: Boolean(lui),
    bisous: fil?.coups !== "non",
  });
  const enJeu = vivant.jeu?.texte ? vivant.jeu : null;
  const mesGestes = c.gestes && [...c.gestes, ...(fil?.messages ?? []).flatMap((m) => (m.quoi === "geste" && m.moi && m.clip ? [m] : []))];
  const mien = fil?.messages.filter((m) => m.quoi === "mot" && m.moi).at(-1);
  // (la première fois : il dit comment s'en servir)
  const essaie = Boolean(sesPouvoirs?.prets.length && fil?.messages.some((m) => m.quoi === "mot") && !fil.messages.some((m) => m.quoi === "geste" && m.moi && m.pouvoir));
  return (
    <EcranFil
      {...ecran}
      {...moi}
      {...(monMini && monMini.cle !== moi.role ? { role: monMini.cle, image: monMini.image, vie: undefined } : {})}
      {...(pouvoir.joue?.moi ? { image: pouvoir.joue.image, vie: undefined } : {})}
      {...(essai ? { role: essai, image: costume(essai), vie: undefined } : {})}
      surgit={joue ? undefined : emo.surgit ?? (monde.ouvert || essai || film.haut || pouvoir.joue ? undefined : (
        <button type="button" className="pm-changer pm-verre" onClick={() => setQuiSAssoit(true)} data-changer-ici>
          <Trace t="visage" taille={18} />
          Changer
        </button>
      ))}
      erreur={ecran.erreur || refus || pieces.erreur || (film.rate ? "Le film n’a pas pu se faire. Tes crédits te sont rendus." : "")}
      attente={ecran.attente || pieces.attente}
      dessus={film.dessus ?? pieces.dessus ?? reveil.dessus ?? attentions.dessus ?? (quiSAssoit ? <QuiSAssoit c={c} fermer={() => setQuiSAssoit(false)} choisir={(r) => void asseoir(r)} inventer={inventer} /> : undefined)}
      voix={pieces.voix}
      film={film.haut && !monde.ouvert ? <FilmEnHaut key={film.haut.id} film={film.haut} voir={() => film.voir(film.haut)} /> : undefined}
      monde={monde.la}
      vivant={essai ? undefined : vivant}
      parleur={essai ? 0 : pouvoir.joue ? (pouvoir.joue.moi ? 0 : 1) : enJeu && lui ? enJeu.qui : scene?.parleur}
      droite={
        <>
          {live.bouton}
          {fil?.ciel ? <BoutonCiel ouvert={monde.ouvert} neuf={!fil.monde} faire={monde.ouvrir} /> : null}
          {ecran.collectionSerree}
        </>
      }
      dit={essai ? roleMini(essai).salut : pouvoir.joue ? (pouvoir.charge ? "Attends un peu…" : "") : emo.joue ? "" : gestes.dit || film.dit || (essaie && !monde.ouvert && !joint && pieces.voix === null ? "Touche un message, je m’en occupe." : "") || (enJeu ? (lui || !enJeu.qui ? enBref(enJeu.texte) : "") : "") || scene?.dit || (monde.ouvert ? "" : joint ? reactionVideo(joint.reaction).dit : mien?.quoi === "mot" ? enBref(mien.texte) : "On est bien, là !")}
      geste={joue && !pouvoir.joue ? { id: `${joue.id}-${gestes.tour}`, clip: joue.clip, image: joue.image, parleur: joue.moi ? 0 : 1, effet: joue.effet, dit: gesteMini(joue.geste)?.dit, vers: !pourTous(joue.geste), fini: gestes.fini } : undefined}
      voisin={joue && !joue.moi ? { image: joue.image } : joue?.effet?.image ? { image: joue.effet.image } : lui ? { image: lui.image } : pieces.voix === 1 ? { image: costume("normal"), ombre: true } : undefined}
      nom={a.prenom}
      tete={<Tete image={lui?.image} nom={a.prenom} taille={42} />}
      retour={retour}
      choix={[
        ...(fil && (mesGestes || fil.sansGestes || fil.messages.some((m) => m.quoi === "geste" || m.quoi === "emoticone")) ? [{ nom: fil.sansGestes ? "Remettre les gestes" : "Plus de gestes ici", cle: "gestes", faire: () => void appel("gestes-ici", { ami: a.id, oui: fil.sansGestes }).then(recu) }] : []),
        { nom: "Signaler", cle: "signaler", rouge: true, faire: () => window.confirm(`Signaler ${a.prenom} ? On relira ses messages, et vous ne serez plus amis.`) && signaler() },
        { nom: "Ne plus être amis", cle: "quitter", rouge: true, faire: () => window.confirm(`Ne plus être ami avec ${a.prenom} ? Vos messages et vos surprises disparaissent.`) && quitter() },
      ]}
      suivre={`${fil?.messages.length} ${aJouer !== null}`}
      bas={monde.ouvert ? (
          <ChoisirCiel key={monde.depart} attentions={{ permis: fil?.fichiers ?? "non", preparer: attentions.preparer }} depart={monde.depart} la={monde.duJour ? (fil?.monde?.la ?? null) : monde.la} pose={fil?.monde?.la ?? null} prenom={a.prenom} voir={monde.essayer} fermer={monde.fermer} minis={{ tous: c.roles, la: monde.mini ?? moi.role, choisi: monde.mini, vu: fil?.mien ?? null, prendre: monde.prendre }} film={fil?.studio ? (
              <DemanderUnFilm fermer={monde.fermer} studio={fil.studio} prenom={a.prenom} direAge={pieces.barre.demanderAge} caisse={caisse} reprise={reprise?.avant} demander={async (o) => recu(await appel("film", { ami: a.id, ...o })) && monde.fermer()} />
            ) : null} envoyer={async () => {
              if (!recu(await appel("ciel", { ami: a.id, monde: monde.duJour ? (fil?.monde?.la ?? { fond: "" }) : monde.la, role: monde.mini }))) return;
              if (monde.mini && monde.mini !== moi.role) await appel("role", { role: monde.mini });
              monde.fermer();
            }} />
        ) : essai ? (
          <EssaiIci c={c} role={essai} non={() => setEssai(null)} garder={(f) => avoir(essai, f)} />
        ) : aJouer && fil?.studio ? (
          <TransformerEnScene studio={fil.studio} combien={aJouer.length} prenom={a.prenom} fermer={() => setAJouer(null)} direAge={pieces.barre.demanderAge} caisse={caisse} reprise={reprise?.avant} demander={async ({ style, haute }) => recu(await appel("film", { ami: a.id, haute, scene: { messages: aJouer, style } })) && setAJouer(null)} />
        ) : (
        <div className="pm-bas">
          {fil?.messages.some((m) => m.moi && m.quoi !== "ami") ? <LignePrevenir qui={{ jeton }} mot={`Te prévenir quand ${a.prenom} répond\u00a0?`} email={Boolean(c.compte.email)} ouvrir={previens} /> : null}
          {surprise ? <BarreDuMatin m={surprise} image={moi.image} nom={a.prenom} barre={pieces.barre} oter={() => setSurprise(undefined)} donner={async (piece) => recu(await appel("piece", { ami: a.id, piece }))} /> : joint ? <BarreDuMoment m={joint} oter={() => setJoint(undefined)} montrer={async (piece) => recu(await appel("piece", { ami: a.id, piece }))} /> : <><BoutonCreer pour={a.prenom} faire={creer} /><Barre label={`Écris à ${a.prenom}`} max={MOT_MAX} garde={brouillon} envoyer={async (texte) => recu(await appel("mot", { ami: a.id, texte }))} {...pieces.barre} gestes={(mesGestes || miens) && !fil?.sansGestes ? (fermer) => {
            const siens = mesGestes ? (
            <Bibliotheque
              roles={c.roles}
              role={moi.role}
              gestes={mesGestes}
              coups={fil?.coups ?? "non"}
              lu={fil?.messages.findLast((m) => m.quoi !== "geste" && m.quoi !== "emoticone" && m.quoi !== "ami")?.moi ?? false}
              changer={(role) => void appel("role", { role })}
              faire={(geste) => {
                fermer();
                reagir(geste, moi.role);
              }}
            />
            ) : undefined;
            return miens && fil?.fichiers !== "non" ? (
              <TiroirEmoticones
                miens={miens}
                gestes={siens}
                catalogue={() => versMinis("")}
                envoyer={(id) => {
                  fermer();
                  void envoyerEmoticone(id);
                }}
              />
            ) : siens;
          } : undefined} /></>}
        </div>
        )
      }
    >
      <div style={{ display: "contents" }} data-conversation={a.id}>
        <StylesDuMonde />
        <StylesDuSuper />
        {live.dessus}
        {fil?.messages.map((m, i) => {
          const jour = ilYA(m.le);
          return (
            <div key={m.id} style={{ display: "contents" }}>
              {i === 0 || ilYA(fil.messages[i - 1].le) !== jour ? <small className="pm-jour">{jour}</small> : null}
              {gestes.sur(m.id).length ? (
                <div className={`pm-avec${m.quoi === "ciel" ? " ciel" : m.moi ? " moi" : ""}`}>
                  {ligne(m)}
                  {gestes.sur(m.id)}
                </div>
              ) : (
                ligne(m)
              )}
            </div>
          );
        })}
      </div>
    </EcranFil>
  );
}
