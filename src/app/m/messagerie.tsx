"use client";

/**
 * 💬 UNE VRAIE MESSAGERIE (`docs/univers/album.md` § 16, maquette https://claude.ai/artifact/AtEB8yaM65N1eZU5aFwqaP, rangée du haut) :
 * ce que partagent la conversation avec un ami de l'appli, celle avec un ami sans compte, et la page où il répond. Son Mini-moi sur
 * son nuage en haut, les bulles dessous, de quoi écrire en bas ; bloquer et signaler derrière « ··· ».
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { fondDuMonde, type Monde } from "@/lib/direct/mini-monde";
import { ETATS } from "@/lib/direct/mini-scene-vivante";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { SceneMoi, type GesteJoue, type Voisin } from "./[jeton]/moi-vivant";
import { EcranMini, Trace, type NomDeTrace } from "./ecrans";
import type { SceneVivante } from "./scene-vivante";
import { leSon } from "./film";
import { enWav } from "./preparer";
import { VOCAL_MAX_S } from "@/lib/direct/mini-pieces";

const COULEURS = ["#b5527e", "#4c7fa8", "#8a63b8", "#b3703a", "#3f8f86", "#a8505a"];
/** Un ami sans Mini-moi : son initiale, toujours de la même couleur. */
export function Initiale({ nom, taille = 48 }: { nom: string; taille?: number }) {
  const n = [...nom].reduce((x, l) => x + l.charCodeAt(0), 0);
  return (
    <span className="pm-rond initiale" aria-hidden="true" style={{ width: taille, height: taille, fontSize: Math.round(taille * 0.44), background: COULEURS[n % COULEURS.length] }}>
      {([...nom.trim()][0] ?? "?").toUpperCase()}
    </span>
  );
}
/** Sa tête dans un rond ; sans Mini-moi qu'on puisse montrer, son initiale, ou une silhouette. */
export function Tete({ image, nom, taille = 48 }: { image?: string; /** sans image : son initiale */ nom?: string; taille?: number }) {
  if (!image && nom) return <Initiale nom={nom} taille={taille} />;
  return (
    <span className={image ? "pm-rond" : "pm-rond seul"} style={{ width: taille, height: taille }}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" />
      ) : (
        <svg viewBox="0 0 48 48" fill="#ffffffb0" aria-hidden="true">
          <circle cx="24" cy="19" r="8" />
          <path d="M9 42c1-9 7-13 15-13s14 4 15 13a24 24 0 0 1-30 0z" />
        </svg>
      )}
    </span>
  );
}

export type Choix = { nom: string; faire: () => void; cle: string; rouge?: boolean };
export function Points({ choix }: { choix: Choix[] }) {
  const [ouvert, setOuvert] = useState(false);
  const boite = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: Event) => (e instanceof KeyboardEvent ? e.key === "Escape" : !boite.current?.contains(e.target as Node)) && setOuvert(false);
    window.addEventListener("pointerdown", dehors);
    window.addEventListener("keydown", dehors);
    return () => {
      window.removeEventListener("pointerdown", dehors);
      window.removeEventListener("keydown", dehors);
    };
  }, [ouvert]);
  if (!choix.length) return null;
  return (
    <div ref={boite}>
      <button type="button" className="pm-points" aria-label="Plus" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)} data-points>
        <Trace t="points" />
      </button>
      {ouvert ? (
        <div className="pm-menu pm-verre">
          {choix.map((x) => (
            <button
              key={x.cle}
              type="button"
              className={x.rouge ? "rouge" : ""}
              onClick={() => {
                setOuvert(false);
                x.faire();
              }}
              data-choix={x.cle}
            >
              {x.nom}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** La couleur sous les messages : celle du ciel du moment ; sans rien de choisi ni de joué, le décor de son rôle. */
function solDe(v: SceneVivante | undefined, monde: Monde | null | undefined, role: RoleMini) {
  const f = fondDuMonde(v?.lieu || monde?.fond);
  return v?.ciel && (f ? f.sorte === "ciel" : role === "ange") ? ETATS[v.ciel].sol : f?.sol;
}
/** Une conversation : `bas` reste en bas de l'écran, les bulles défilent au-dessus. */
export function EcranFil({ role, image, alt, vie, dit, voisin, geste, grand, nom, sous, tete, retour, choix, bas, cote, nav, attente, erreur, suivre, dessus, voix, monde, film, parleur, droite, vivant, surgit, children }: { /** 😄 une émoticône, entre eux deux (`emoticones.tsx`) */ surgit?: ReactNode; /** 🎭 la scène joue ce qui s’écrit (`scene-vivante.tsx`) */ vivant?: SceneVivante; /** 🎭 qui dit la bulle (0 : son Mini-moi) */ parleur?: 0 | 1; /** 🎬 leur film, en haut */ film?: ReactNode; /** 🌤️ leur monde à deux (`monde.tsx`) */ monde?: Monde | null; /** à côté de « ··· » */ droite?: ReactNode; /** ce qui s'ouvre par-dessus (`pieces.tsx`) */ dessus?: ReactNode; /** une voix s'écoute : qui parle (0 : à gauche) */ voix?: 0 | 1 | null; role: RoleMini; image: string; alt?: string; vie?: ViePublique; dit: string; voisin?: Voisin; /** 😆 un geste se joue (`gestes.tsx`) */ geste?: GesteJoue; /** rien n'est encore dit : son Mini-moi en grand */ grand?: boolean; nom: string; sous?: string; tete: ReactNode; retour?: () => void; choix: Choix[]; bas?: ReactNode; cote?: ReactNode; nav?: ReactNode; attente?: string; erreur?: string; /** change à chaque nouveau message : on descend le voir */ suivre?: string | number; children?: ReactNode }) {
  const defile = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    // (le clavier du téléphone s'ouvre : le dernier mot reste visible)
    const enBas = () => defile.current?.scrollTo(0, defile.current.scrollHeight);
    enBas();
    window.addEventListener("resize", enBas);
    return () => window.removeEventListener("resize", enBas);
  }, [suivre]);
  return (
    <EcranMini
      plein
      decor={role}
      sol={solDe(vivant, monde, role)}
      tchat={`fil${grand ? " grand" : ""}${cote ? "" : " seul"}`}
      cote={cote}
      nav={nav}
      retour={retour}
      attente={attente}
      dessus={dessus}
      titre={
        <div className="pm-qui-parle" style={retour ? undefined : { marginLeft: -36 }}>
          {tete}
          <span style={{ minWidth: 0 }}>
            <b>{nom}</b>
            {sous ? <small>{sous}</small> : null}
          </span>
        </div>
      }
      droite={
        <>
          {droite}
          <Points choix={choix} />
        </>
      }
    >
      <SceneMoi role={role} image={image} alt={alt} vie={vie} dit={dit} hauteur={grand ? 290 : 184} voisin={voisin} geste={geste} monde={monde} film={film} vivant={vivant} {...(typeof voix === "number" ? { voix: true, parleur: voix } : { parleur })}>
        {surgit}
      </SceneMoi>
      {grand ? null : (
        <div className="pm-defile" ref={defile} data-defile>
          {children}
        </div>
      )}
      {erreur ? (
        <p className="pm-erreur" role="alert" style={{ position: "relative", zIndex: 6, margin: 0 }}>
          {erreur}
        </p>
      ) : null}
      {bas}
    </EcranMini>
  );
}

/** Une chose du « + » : un bouton, ou un fichier à choisir. */
export type Tiroir = { cle: string; nom: string; trace: NomDeTrace } & ({ faire: () => void; fichier?: undefined } | { fichier: (f: File) => void; faire?: undefined });
function LeTiroir({ choses, fermer }: { choses: Tiroir[]; fermer: () => void }) {
  return (
    <div className="pm-tiroir" data-tiroir>
      {choses.map((x) => {
        const dedans = (
          <>
            <Trace t={x.trace} taille={22} />
            {x.nom}
          </>
        );
        return x.fichier ? (
          <label key={x.cle} data-chose={x.cle}>
            {dedans}
            <input
              type="file"
              accept="image/*,video/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                x.fichier(f);
                fermer();
              }}
              data-fichier
            />
          </label>
        ) : (
          <button
            key={x.cle}
            type="button"
            onClick={() => {
              fermer();
              x.faire();
            }}
            data-chose={x.cle}
          >
            {dedans}
          </button>
        );
      })}
    </div>
  );
}

/** 🎙️ Sa vraie voix : un toucher pour commencer, la flèche pour l'envoyer, la croix pour l'oublier. */
function useVoix(dire: (m: string) => void) {
  const [depuis, setDepuis] = useState<number | null>(null);
  const la = useRef<{ appareil: MediaRecorder; fini: Promise<Blob>; micro: MediaStream } | null>(null);
  const couper = () => {
    const x = la.current;
    if (x && x.appareil.state !== "inactive") x.appareil.stop();
    x?.micro.getTracks().forEach((t) => t.stop());
  };
  useEffect(() => couper, []);
  useEffect(() => {
    if (depuis === null) return;
    // (au bout du temps, le micro se ferme ; elle attend d'être envoyée)
    const t = window.setInterval(() => setDepuis((s) => (s === null ? s : Math.min(VOCAL_MAX_S, s + 1))), 1000);
    if (depuis >= VOCAL_MAX_S) couper();
    return () => window.clearInterval(t);
  }, [depuis]);
  return {
    depuis,
    commencer: async () => {
      dire("");
      leSon();
      const micro = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
      if (!micro) return dire("Ton micro est fermé. Ouvre-le dans les réglages.");
      const appareil = new MediaRecorder(micro);
      const morceaux: Blob[] = [];
      appareil.ondataavailable = (e) => void morceaux.push(e.data);
      const fini = new Promise<Blob>((ok) => (appareil.onstop = () => ok(new Blob(morceaux, { type: appareil.mimeType }))));
      la.current = { appareil, fini, micro };
      appareil.start();
      setDepuis(0);
    },
    oublier: () => {
      couper();
      setDepuis(null);
    },
    /** `null` : on n'a rien entendu */
    prendre: async (): Promise<string | null> => {
      couper();
      const son = await la.current?.fini
        .then((b) => b.arrayBuffer())
        .then((o) => leSon().decodeAudioData(o))
        .catch(() => null);
      setDepuis(null);
      if (son && son.duration > 0.6) return enWav(son);
      dire("Trop court. Recommence.");
      return null;
    },
  };
}

/** De quoi écrire. `envoyer` rend `true` quand c'est parti : le champ se vide. `tiroir` : ce que cache le « + » ; `vocal` : le micro quand rien n'est écrit. */
export function Barre({ label, max, envoyer, garde, tiroir = [], vocal, demanderAge, dire, gestes, joint, avecUnMot }: { /** 🌅 ce qui est joint ne part pas sans ses mots, ou sa voix */ avecUnMot?: boolean; /** 📺 ce qui part avec ses mots (même sans mots) */ joint?: ReactNode; /** 😆 ce qui s’ouvre avec le petit visage */ gestes?: (fermer: () => void) => ReactNode; label: string; max: number; envoyer: (texte: string) => Promise<boolean> | boolean; /** ce qu'il avait déjà écrit */ garde?: string; tiroir?: Tiroir[]; /** `age` : il doit d'abord dire le sien */ vocal?: ((donnees: string) => Promise<boolean>) | "age"; demanderAge?: () => void; dire?: (m: string) => void }) {
  const [texte, setTexte] = useState(garde ?? "");
  const [part, setPart] = useState(false);
  const [ouvert, setOuvert] = useState<"" | "plus" | "gestes">("");
  const voix = useVoix(dire ?? (() => undefined));
  const parle = voix.depuis !== null;
  const micro = Boolean(vocal) && !texte.trim() && !parle && (!joint || avecUnMot);
  const envoyerVoix = async () => {
    setPart(true);
    const donnees = await voix.prendre();
    if (donnees && typeof vocal === "function") await vocal(donnees);
    setPart(false);
  };
  // (😆 le petit visage est aussi dans le « + », en toutes lettres)
  const choses: Tiroir[] = gestes ? [...tiroir, { cle: "reagir", nom: "Réagir", trace: "visage", faire: () => setOuvert("gestes") }] : tiroir;
  const ici = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ouvert) return;
    // (toucher ailleurs, ou Échap : le menu se referme)
    const ailleurs = (e: Event) => (e instanceof KeyboardEvent ? e.key === "Escape" : !ici.current?.contains(e.target as Node)) && setOuvert("");
    document.addEventListener("pointerdown", ailleurs);
    document.addEventListener("keydown", ailleurs);
    return () => {
      document.removeEventListener("pointerdown", ailleurs);
      document.removeEventListener("keydown", ailleurs);
    };
  }, [ouvert]);
  return (
    <div className="pm-saisie" ref={ici}>
      {ouvert === "plus" ? <LeTiroir choses={choses} fermer={() => setOuvert("")} /> : ouvert ? gestes?.(() => setOuvert("")) : null}
      {joint}
      <form
        className={`pm-barre pm-verre${choses.length || parle ? " avec-plus" : ""}`}
        onSubmit={(e) => {
          e.preventDefault();
          if (part) return;
          if (parle) return void envoyerVoix();
          if (!texte.trim() && (!joint || avecUnMot)) return;
          setPart(true);
          void Promise.resolve(envoyer(texte.trim())).then((ok) => {
            setPart(false);
            if (ok) setTexte("");
          });
        }}
      >
        {parle ? (
          <button type="button" className="plus" onClick={voix.oublier} aria-label="Oublier ma voix" data-oublier-voix>
            <Trace t="croix" />
          </button>
        ) : choses.length ? (
          <button type="button" className={ouvert === "plus" ? "plus ouvert" : "plus"} onClick={() => setOuvert(ouvert === "plus" ? "" : "plus")} aria-label={ouvert === "plus" ? "Refermer" : "Ajouter"} aria-expanded={ouvert === "plus"} data-plus>
            <Trace t="plus" />
          </button>
        ) : null}
        {parle ? (
          <span className="parle" role="status" data-voix-depuis={voix.depuis}>
            <i />
            {voix.depuis! >= VOCAL_MAX_S ? "C’est tout bon, envoie-la" : `Je t’écoute… 0:${String(voix.depuis).padStart(2, "0")}`}
          </span>
        ) : (
          <input value={texte} maxLength={max} onChange={(e) => setTexte(e.target.value)} onFocus={() => setOuvert("")} placeholder={label} aria-label={label} enterKeyHint="send" autoComplete="off" data-mot />
        )}
        {gestes && !parle ? (
          <button type="button" className="visage" onClick={() => setOuvert(ouvert === "gestes" ? "" : "gestes")} aria-label="Réagir" aria-expanded={ouvert === "gestes"} data-reagir>
            <Trace t="visage" />
          </button>
        ) : null}
        {micro ? (
          <button type="button" disabled={part} onClick={() => (vocal === "age" ? demanderAge?.() : void voix.commencer())} aria-label="Le dire avec ma voix" data-micro>
            <Trace t="micro" />
          </button>
        ) : (
          <button type="submit" disabled={(!texte.trim() && !parle && (!joint || avecUnMot)) || part} aria-label="Envoyer" data-envoyer-mot>
            <Trace t="monte" />
          </button>
        )}
      </form>
    </div>
  );
}
export const Bulle = ({ moi, children }: { moi: boolean; children: ReactNode }) => <p className={`pm-mot${moi ? " moi" : ""}`}>{children}</p>;
/** Ce que sa bulle de BD peut dire sans prendre tout l'écran. */
export const enBref = (t: string) => (t.length > 90 ? `${t.slice(0, 88).trimEnd()}…` : t);
