"use client";

/**
 * 💬 UNE VRAIE MESSAGERIE (`docs/univers/album.md` § 16, maquette https://claude.ai/artifact/AtEB8yaM65N1eZU5aFwqaP, rangée du haut) :
 * ce que partagent la conversation avec un ami de l'appli, celle avec un ami sans compte, et la page où il répond. Son Mini-moi sur
 * son nuage en haut, les bulles dessous, de quoi écrire en bas ; bloquer et signaler derrière « ··· ».
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { SceneMoi } from "./[jeton]/moi-vivant";
import { EcranMini, Trace } from "./ecrans";

/** Sa tête dans un rond ; sans Mini-moi qu'on puisse montrer, une silhouette. */
export function Tete({ image, taille = 48 }: { image?: string; taille?: number }) {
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
function Points({ choix }: { choix: Choix[] }) {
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

/** Une conversation : `bas` reste en bas de l'écran, les bulles défilent au-dessus. */
export function EcranFil({ role, image, alt, vie, dit, voisin, grand, nom, sous, tete, retour, choix, bas, cote, nav, attente, erreur, suivre, children }: { role: RoleMini; image: string; alt?: string; vie?: ViePublique; dit: string; voisin?: { image: string; ombre?: boolean }; /** rien n'est encore dit : son Mini-moi en grand */ grand?: boolean; nom: string; sous?: string; tete: ReactNode; retour?: () => void; choix: Choix[]; bas?: ReactNode; cote?: ReactNode; nav?: ReactNode; attente?: string; erreur?: string; /** change à chaque nouveau message : on descend le voir */ suivre?: string | number; children?: ReactNode }) {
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
      tchat={`fil${grand ? " grand" : ""}${cote ? "" : " seul"}`}
      cote={cote}
      nav={nav}
      retour={retour}
      attente={attente}
      titre={
        <div className="pm-qui-parle" style={retour ? undefined : { marginLeft: -36 }}>
          {tete}
          <span style={{ minWidth: 0 }}>
            <b>{nom}</b>
            {sous ? <small>{sous}</small> : null}
          </span>
        </div>
      }
      droite={<Points choix={choix} />}
    >
      <SceneMoi role={role} image={image} alt={alt} vie={vie} dit={dit} hauteur={grand ? 290 : 184} voisin={voisin} />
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

/** De quoi écrire. `envoyer` rend `true` quand c'est parti : le champ se vide. */
export function Barre({ label, max, envoyer, garde }: { label: string; max: number; envoyer: (texte: string) => Promise<boolean> | boolean; /** ce qu'il avait déjà écrit */ garde?: string }) {
  const [texte, setTexte] = useState(garde ?? "");
  const [part, setPart] = useState(false);
  return (
    <form
      className="pm-barre pm-verre"
      onSubmit={(e) => {
        e.preventDefault();
        if (!texte.trim() || part) return;
        setPart(true);
        void Promise.resolve(envoyer(texte.trim())).then((ok) => {
          setPart(false);
          if (ok) setTexte("");
        });
      }}
    >
      <input value={texte} maxLength={max} onChange={(e) => setTexte(e.target.value)} placeholder={label} aria-label={label} enterKeyHint="send" autoComplete="off" data-mot />
      <button type="submit" disabled={!texte.trim() || part} aria-label="Envoyer" data-envoyer-mot>
        <Trace t="monte" />
      </button>
    </form>
  );
}
export const Bulle = ({ moi, children }: { moi: boolean; children: ReactNode }) => <p className={`pm-mot${moi ? " moi" : ""}`}>{children}</p>;
/** Ce que sa bulle de BD peut dire sans prendre tout l'écran. */
export const enBref = (t: string) => (t.length > 90 ? `${t.slice(0, 88).trimEnd()}…` : t);
