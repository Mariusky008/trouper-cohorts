"use client";

/**
 * 👯 AVEC SES AMIS (lot MC5, maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 30 à 43) : ses amis et ce qu'ils
 * prêtent, prêter les siens, la surprise (celui qu'on surprend la voit d'abord), les messages.
 */
import { useCallback, useEffect, useState } from "react";
import { costume, deQui, ilYA, roleMini, type AmiPublic, type CarnetPublic, type FilPublic, type MessagePublic, type RoleMini, type SurprisePublique } from "@/lib/direct/mini-clikme";
import { PHRASE_MAX, type Decision, type DroitLettres, type ReponsePublique } from "@/lib/direct/mini-lettres";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { Cadenas, EcranMini, Trace } from "../ecrans";
import { carteDuMot } from "../carte-du-mot";
import { DateNaissance } from "../date-naissance";
import { partagerFichier, partagerImage } from "../toile";
import { LigneDemande } from "./figurant";
import { SceneMoi } from "./moi-vivant";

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
      {a.prets[0]?.image ? <img src={a.prets[0].image} alt="" /> : a.prenom.slice(0, 1).toUpperCase()}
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
  return (
    <EcranMini retour={retour} attente={attente} erreur={erreur}>
      <h1>Les Mini-moi {deQui(a.prenom)}</h1>
      <p className="pm-sous" role="status">
        {mot || (a.prets.length ? "Touche celui que tu veux faire parler" : `${a.prenom} n’en prête pas encore. Demande-lui !`)}
      </p>
      <div className="pm-roles">
        {a.prets.map((r) => (
          <button key={r.cle} type="button" className="pm-role" onClick={() => jouer(r.cle)} data-pret={r.cle}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.image} alt="" />
            <span>{sonRole(r.cle)}</span>
          </button>
        ))}
        {a.fermes.map((r) => (
          <button key={r} type="button" className="pm-role" onClick={() => void demander(r).then((ok) => ok && setMot(`Demandé ! ${a.prenom} va le voir dans ses messages.`))} data-demander={r}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={costume(r)} alt="" style={{ opacity: 0.6 }} />
            <span>Demander</span>
            <Cadenas />
          </button>
        ))}
      </div>
      <div className="pm-pousse" />
      <button type="button" className="pm-btn b" onClick={ecrire} data-ecrire-a-lui>
        Nos messages
      </button>
      <button type="button" className="pm-lien" onClick={() => window.confirm(`Ne plus être ami avec ${a.prenom} ? Vos messages et vos surprises disparaissent.`) && quitter()} data-quitter-ami>
        Ne plus être amis
      </button>
    </EcranMini>
  );
}

// ─── (41) prêter les siens ───────────────────────────────────────────────────────────────────────────────────────────────

export function Preter({ c, retour, preter, erreur }: { c: CarnetPublic; retour: () => void; preter: (r: RoleMini, oui: boolean) => void; erreur: string }) {
  return (
    <EcranMini retour={retour} erreur={erreur}>
      <h1>Qui peut jouer avec tes amis ?</h1>
      <p className="pm-sous">Ils peuvent lui faire dire n’importe quoi. Tu découvres la surprise en premier.</p>
      <div style={{ marginTop: 8 }}>
        {c.roles.map((r) => {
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
    <EcranMini retour={retour}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/mini/apercu?s=${jeton}`} alt="Ta surprise, cachée" className="pm-scene" />
      <h1 style={{ marginTop: 18 }} data-surprise-partie>
        {eux} {pour.length > 1 ? "la voient" : "la voit"} en premier
      </h1>
      <p className="pm-sous">Après, tu pourras la partager partout.</p>
      <div className="pm-pousse" />
      <a className="pm-btn" href={parWhatsApp(jeton)} target="_blank" rel="noreferrer" data-prevenir>
        Prévenir sur WhatsApp
      </a>
      <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={encore}>
        Une autre
      </button>
    </EcranMini>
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
    <EcranMini retour={retour} attente={attente} erreur={erreur}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={x.image} alt={x.visible ? x.texte || "La scène" : "Une scène cachée"} className="pm-scene" data-surprise={x.visible ? "visible" : "cachee"} />
      <h1 style={{ marginTop: 18 }}>
        {x.de ? `Regarde ce que ${x.de} te fait dire` : x.visible ? `${tousEux(x.pour)} ${x.pour.length > 1 ? "ont" : "a"} vu ta surprise` : `${tousEux(pasVus)} ne l’${pasVus.length > 1 ? "ont" : "a"} pas encore vue`}
      </h1>
      <div className="pm-pousse" />
      {x.de ? (
        <>
          <button type="button" className="pm-btn" onClick={meVenger} data-me-venger>
            Me venger
          </button>
          <div className="pm-cote" style={{ marginTop: 10 }}>
            <button type="button" className="pm-btn b" onClick={partager} disabled={part} data-partager-surprise>
              Partager
            </button>
            <button type="button" className="pm-btn b" onClick={retirer} data-retirer-surprise>
              Retirer
            </button>
          </div>
        </>
      ) : x.visible ? (
        <>
          <button type="button" className="pm-btn" onClick={partager} disabled={part} data-partager-partout>
            Partager partout
          </button>
          <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={encore}>
            Une autre surprise
          </button>
        </>
      ) : (
        <a className="pm-btn" href={parWhatsApp(x.jeton)} target="_blank" rel="noreferrer">
          Prévenir sur WhatsApp
        </a>
      )}
      {x.de ? null : (
        <button type="button" className="pm-lien" onClick={retirer} data-retirer-surprise>
          La retirer
        </button>
      )}
    </EcranMini>
  );
}

// ─── (42, 43) les messages ───────────────────────────────────────────────────────────────────────────────────────────────

const dernierMot = (a: AmiPublic): string => {
  if (a.surprise) return `${a.prenom} te fait parler`;
  if (a.vue) return `${a.prenom} a vu ta surprise`;
  const d = a.dernier;
  if (!d || d.quoi === "ami") return "Vous êtes amis";
  if (d.quoi === "mot") return `${d.moi ? "Toi : " : ""}${d.texte}`;
  if (d.quoi === "demande" && d.role) return d.moi ? "Tu lui as demandé un Mini-moi" : `${a.prenom} veut jouer avec ${tonRole(d.role)}`;
  return d.moi ? "Ta surprise est partie" : "Une surprise";
};
/** 💌 Ce que son Mini-moi va dire chez un ami : une phrase de son rôle, deux pour tout le monde. */
const A_DIRE: Record<RoleMini, string> = { normal: "C’est moi, en plus petit !", ange: "Devine qui a des ailes !", demon: "J’ai une idée. Une mauvaise.", heros: "On a besoin de moi ?", detective: "Je sais ce que tu as fait.", showman: "Applaudis, j’arrive !" };
const POUR_TOUS = ["J’ai un truc à te dire…", "Pose-moi une question !"];

/**
 * Messages (`docs/univers/album.md` § 11) : son Mini-moi dans son décor. Personne encore : on choisit sa phrase, et on l'envoie à
 * un ami, qui répond dans WhatsApp. Des amis : leurs conversations.
 */
export function Messages({ c, image, vie, nav, appel, erreur, attente, ecrire, setEcrire, voirReponse, ouvrir, voirDemande, surprendre, inviter }: { c: CarnetPublic; image: string; vie?: ViePublique; nav: React.ReactNode; appel: Appel; erreur: string; attente: string; /** « Écrire à quelqu’un d’autre » est ouvert */ ecrire: boolean; setEcrire: (oui: boolean) => void; voirReponse: (id: string) => void; voirDemande: (id: string) => void; ouvrir: (a: AmiPublic) => void; surprendre: () => void; inviter?: () => void }) {
  const { droit, reponses } = c.lettres;
  const seul = !c.amis.length && !c.demandes.length && !reponses.length;
  if (seul || ecrire) return <EnvoyerAUnAmi role={c.role} image={image} vie={vie} nav={nav} droit={droit} appel={appel} erreur={erreur} attente={attente} retour={seul ? undefined : () => setEcrire(false)} inviter={seul ? inviter : undefined} />;
  return (
    <EcranMini nav={nav} plein decor={c.role}>
      <SceneMoi role={c.role} image={image} vie={vie} dit={reponses.some((r) => r.texte === null) ? "On m’a répondu !" : c.amis.some((a) => a.nouveaux) ? "On t’a écrit !" : "On écrit à qui ?"} hauteur={170} titre={<h1>Messages</h1>} />
      <div className="pm-facons pm-sous-lui">
        {reponses.map((r) => (
          <button key={r.id} type="button" className={`pm-facon${r.texte === null ? " premiere" : ""}`} onClick={() => voirReponse(r.id)} data-une-reponse={r.texte === null ? "attend" : "lue"}>
            <span className="pm-rond" style={{ width: 60, height: 60 }}>
              {r.prenom.slice(0, 1).toUpperCase()}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <b>{r.prenom}</b>
              <small style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.texte ?? "A répondu à ton Mini-moi"}</small>
            </span>
          </button>
        ))}
        {c.demandes.map((d) => (
          <LigneDemande key={d.id} d={d} ouvrir={() => voirDemande(d.id)} />
        ))}
        {c.amis.map((a) => (
          <button key={a.id} type="button" className={`pm-facon${a.nouveaux ? " premiere" : ""}`} onClick={() => ouvrir(a)} data-fil={a.id} data-nouveau={a.nouveaux ? "" : undefined}>
            <Rond a={a} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <b>{a.prenom}</b>
              <small style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{dernierMot(a)}</small>
            </span>
            {a.surprise ? <span className="pm-mystere">?</span> : null}
          </button>
        ))}
      </div>
      <div className="pm-pousse" />
      {c.amis.length ? (
        <button type="button" className="pm-btn" onClick={surprendre} data-surprendre>
          Surprendre un ami
        </button>
      ) : null}
      <button type="button" className={c.amis.length ? "pm-btn b" : "pm-btn"} style={{ marginTop: 10 }} onClick={() => setEcrire(true)} data-ecrire-ailleurs>
        Écrire à quelqu’un d’autre
      </button>
    </EcranMini>
  );
}

/**
 * Un lien part avec son Mini-moi : son ami lui répond dans l'appli, sans compte (`docs/univers/album.md` § 12). On demande d'abord
 * son mois de naissance ; avant 15 ans, l'image part seule et l'ami répond dans WhatsApp.
 */
function EnvoyerAUnAmi({ role, image, vie, nav, droit, appel, erreur, attente, retour, inviter }: { role: RoleMini; image: string; vie?: ViePublique; nav: React.ReactNode; droit: DroitLettres; appel: Appel; erreur: string; attente: string; retour?: () => void; inviter?: () => void }) {
  const phrases = [A_DIRE[role], ...POUR_TOUS];
  const [n, setN] = useState(0);
  const [sienne, setSienne] = useState("");
  const phrase = sienne.trim() || phrases[n];
  // (dessinée d'avance : la feuille de partage doit s'ouvrir dans la foulée du toucher)
  const [carte, setCarte] = useState<{ de: string; fichier: File } | null>(null);
  const [suite, setSuite] = useState<"" | "partage" | "annule" | "enregistre" | "rate" | "prete" | "copie">("");
  /** le lien fait pour cette phrase, pas encore parti */
  const [lien, setLien] = useState<{ de: string; url: string } | null>(null);
  const [age, setAge] = useState(false);
  const [naissance, setNaissance] = useState("");
  const de = `${role} ${image} ${phrase}`;
  useEffect(() => {
    let parti = false;
    const t = window.setTimeout(
      () =>
        void carteDuMot(role, image, phrase)
          .then((fichier) => parti || setCarte({ de, fichier }))
          .catch(() => parti || setSuite("rate")),
      250,
    );
    return () => {
      parti = true;
      window.clearTimeout(t);
    };
  }, [de, role, image, phrase]);
  const prete = carte?.de === de;
  const texteDuLien = (url: string) => `Mon Mini-moi a un truc à te dire : ${url}`;
  const envoyer = async () => {
    if (!prete) return;
    if (droit === "demander") return setAge(true);
    if (droit === "non") return void partagerFichier(carte.fichier).then(setSuite);
    let url = lien?.de === de ? lien.url : "";
    if (!url) {
      const j = await appel("lettre", { phrase, role, image: await enDonnees(carte.fichier) }, "Il fait sa valise…");
      if (!j?.lettre) return;
      url = `${window.location.origin}/m/mot/${j.lettre}`;
      setLien({ de, url });
    }
    if (!navigator.share) {
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      return setSuite("copie");
    }
    await navigator.share({ text: texteDuLien(url) }).then(
      () => {
        // (parti : le prochain ami aura son lien à lui)
        setLien(null);
        setSuite("partage");
      },
      (x: unknown) => setSuite((x as { name?: string })?.name === "NotAllowedError" ? "prete" : "annule"),
    );
  };
  if (age && droit === "demander")
    return (
      <EcranMini nav={nav} plein decor={role} retour={() => setAge(false)} erreur={erreur} attente={attente}>
        <SceneMoi role={role} image={image} vie={vie} dit="Ton ami va pouvoir me répondre ici !" hauteur={170} titre={<h1>Une seule question</h1>} />
        <div className="pm-sous-lui pm-reponse">
          <DateNaissance change={setNaissance} />
          <button type="button" className="pm-btn" disabled={!naissance} onClick={() => void appel("dire-age", { naissance }, "Un instant…").then((j) => j && setAge(false))} data-dire-mon-age>
            C’est bon
          </button>
          <p className="pm-sous">On ne la montre à personne.</p>
        </div>
      </EcranMini>
    );
  const mots: Partial<Record<typeof suite, string>> = { enregistre: "L’image est enregistrée. Glisse-la dans ta conversation.", rate: "L’image n’a pas pu se faire. Réessaie avec une autre phrase.", copie: "Le lien est copié. Colle-le dans ta conversation.", prete: "Il est prêt. Touche encore une fois." };
  return (
    <EcranMini nav={nav} plein decor={role} retour={retour} erreur={erreur} attente={attente}>
      <SceneMoi role={role} image={image} vie={vie} dit={phrase} hauteur={170} titre={<h1>{suite === "partage" ? "Ton Mini-moi est en route" : "Envoie-moi chez un ami"}</h1>} />
      <h2 className="pm-sous-lui">Je lui dis quoi ?</h2>
      <div className="pm-phrases" role="group" aria-label="Sa phrase">
        {phrases.map((p, k) => (
          <button
            key={p}
            type="button"
            aria-pressed={!sienne.trim() && k === n}
            onClick={() => {
              setN(k);
              setSienne("");
              setSuite("");
            }}
            data-phrase={k}
          >
            {p}
          </button>
        ))}
        <input
          className="pm-champ"
          value={sienne}
          maxLength={PHRASE_MAX}
          onChange={(e) => {
            setSienne(e.target.value);
            setSuite("");
          }}
          placeholder="Ou écris ta phrase"
          aria-label="Ta phrase"
          data-ma-phrase
        />
      </div>
      <button type="button" className="pm-btn pm-envoi" disabled={!prete} onClick={() => void envoyer()} data-envoyer-a-un-ami>
        {suite === "partage" ? "Envoyer à un autre ami" : "Envoyer à un ami"}
      </button>
      <p className="pm-sous" role="status" data-suite={suite}>
        {mots[suite] ?? (droit === "non" ? "Ton ami te répond dans WhatsApp." : "Sa réponse arrivera ici.")}
      </p>
      {suite === "enregistre" || (suite === "copie" && lien) ? (
        <a className="pm-btn b" style={{ marginTop: 10 }} href={suite === "copie" ? `https://wa.me/?text=${encodeURIComponent(texteDuLien(lien!.url))}` : "https://web.whatsapp.com/"} target="_blank" rel="noreferrer" onClick={() => setLien(null)} data-ouvrir-whatsapp>
          Ouvrir WhatsApp
        </a>
      ) : null}
      {inviter ? (
        <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={inviter} data-surprendre>
          Lui garder une place chez un commerçant
        </button>
      ) : null}
    </EcranMini>
  );
}
const enDonnees = (f: File) =>
  new Promise<string>((ok, rate) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => rate(r.error);
    r.readAsDataURL(f);
  });

/** 📬 La réponse d'un ami sans compte : il l'accepte, puis la lit ; ou elle s'efface. */
export function UneReponse({ x, role, image, vie, decider, encore, retour, erreur, attente }: { x: ReponsePublique; role: RoleMini; image: string; vie?: ViePublique; decider: (quoi: Decision) => void; encore: () => void; retour: () => void; erreur: string; attente: string }) {
  const lue = x.texte !== null;
  return (
    <EcranMini plein decor={role} retour={retour} erreur={erreur} attente={attente}>
      <SceneMoi role={role} image={image} vie={vie} dit={lue ? x.phrase : "On m’a répondu ! On lit ?"} hauteur={170} titre={<h1>{lue ? `${x.prenom} t’a répondu` : `${x.prenom} veut te répondre`}</h1>} />
      <div className="pm-sous-lui pm-reponse" data-reponse={lue ? "lue" : "attend"}>
        {x.majeur ? (
          <p className="pm-sous" data-majeur>
            {x.prenom} a 18 ans ou plus.
          </p>
        ) : null}
        {lue ? <p className="pm-recu">{x.texte}</p> : null}
        <button type="button" className="pm-btn" onClick={lue ? encore : () => decider("lire")} data-lire={lue ? undefined : ""} data-repondre-encore={lue ? "" : undefined}>
          {lue ? "Lui répondre" : "Lire sa réponse"}
        </button>
        <button type="button" className="pm-btn b" onClick={() => decider("effacer")} data-refuser>
          {lue ? "Effacer" : "Refuser"}
        </button>
        <div className="pm-cote">
          <button type="button" className="pm-lien" onClick={() => window.confirm(`Bloquer ${x.prenom} ? Ses réponses n’arriveront plus.`) && decider("bloquer")} data-bloquer>
            Bloquer
          </button>
          <button type="button" className="pm-lien" onClick={() => decider("signaler")} data-signaler>
            Signaler
          </button>
        </div>
      </div>
    </EcranMini>
  );
}

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<{ fil?: FilPublic; lettre?: string } | null>;
export function Conversation({ c, a, appel, retour, voir, preter, meVenger, erreur, attente }: { c: CarnetPublic; a: AmiPublic; appel: Appel; retour: () => void; voir: (jeton: string) => void; preter: (r: RoleMini) => void; meVenger: () => void; erreur: string; attente: string }) {
  const [fil, setFil] = useState<FilPublic | null>(null);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const relire = useCallback(() => appel("fil", { ami: a.id }).then((j) => j?.fil && setFil(j.fil)), [appel, a.id]);
  useEffect(() => {
    void relire();
    const t = window.setInterval(() => document.visibilityState === "visible" && void relire(), 20_000);
    return () => window.clearInterval(t);
  }, [relire]);
  const nb = fil?.messages.length ?? 0;
  useEffect(() => {
    if (nb) window.scrollTo(0, document.documentElement.scrollHeight);
  }, [nb]);
  const envoyer = async () => {
    setEnvoi(true);
    const j = await appel("mot", { ami: a.id, texte });
    setEnvoi(false);
    if (!j?.fil) return;
    setFil(j.fil);
    setTexte("");
  };
  const ligne = (m: MessagePublic) => {
    if (m.quoi === "mot") return <p className={`pm-mot${m.moi ? " moi" : ""}`}>{m.texte}</p>;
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
            <button type="button" className="pm-btn b" style={{ marginTop: 8 }} onClick={() => preter(m.role)} data-dire-oui>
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
  return (
    <EcranMini retour={retour} titre={a.prenom} erreur={erreur} attente={attente}>
      <div className="pm-fil" data-conversation={a.id}>
        {fil?.messages.map((m, i) => {
          const jour = ilYA(m.le);
          return (
            <div key={m.id} style={{ display: "contents" }}>
              {i === 0 || ilYA(fil.messages[i - 1].le) !== jour ? <small className="pm-jour">{jour}</small> : null}
              {ligne(m)}
            </div>
          );
        })}
      </div>
      <div className="pm-pousse" />
      <form
        className="pm-ecrire"
        onSubmit={(e) => {
          e.preventDefault();
          if (texte.trim() && !envoi) void envoyer();
        }}
      >
        <input className="pm-champ" value={texte} maxLength={240} onChange={(e) => setTexte(e.target.value)} placeholder={`Écrire à ${a.prenom}`} aria-label={`Écrire à ${a.prenom}`} data-mot />
        <button type="submit" disabled={!texte.trim() || envoi} aria-label="Envoyer" data-envoyer-mot>
          <Trace t="envoi" />
        </button>
      </form>
      <button type="button" className="pm-btn" style={{ marginTop: 10 }} onClick={meVenger} data-le-surprendre>
        Faire parler {a.prenom}
      </button>
    </EcranMini>
  );
}
