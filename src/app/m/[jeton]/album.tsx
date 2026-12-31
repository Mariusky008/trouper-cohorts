"use client";

/**
 * 📒 « MOI », L'ALBUM (lot AL1, `docs/univers/album.md`, maquette https://claude.ai/artifact/AtEB8yaM65N1eZU5aFwqaP, écrans 1 à 3) :
 * son Mini-moi assis dans son décor (`moi-vivant.tsx`), la question qu’il pose (sa
 * bulle) et le gros bouton pour lui répondre, ses histoires en cartes, des cases à remplir.
 */
import { useState, type ReactNode } from "react";
import { deQui, type CarnetPublic, type RoleMini } from "@/lib/direct/mini-clikme";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { HISTOIRE_MAX, PUBLICS_HISTOIRE, niveauDe, type AlbumPublic, type Histoire, type PublicHistoire } from "@/lib/direct/mini-album";
import { EcranMini, Trace } from "../ecrans";
import { SceneMoi } from "./moi-vivant";

/** Une histoire : la question en grand, et qui l'a posée dessous. */
function Carte({ h, image, neuf, onClick }: { h: Histoire; image: string; neuf: boolean; onClick: () => void }) {
  return (
    <button type="button" className={neuf ? "pm-histoire neuf" : "pm-histoire"} onClick={onClick} data-histoire={h.id}>
      <b>{h.question || (h.texte.length > 54 ? `${h.texte.slice(0, 52).trimEnd()}…` : h.texte)}</b>
      <span>
        <i className="pm-rond">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" />
        </i>
        {h.question ? "Ton Mini-moi" : "Toi"}
      </span>
    </button>
  );
}

/** 🔑 Il a dit « Plus tard » à la proposition de garder son Mini-moi avec son e-mail (l'engrenage reste là). */
const PLUS_TARD = "clikme-mini-compte";

/** (1, 3) Moi. Toucher une carte : son Mini-moi le raconte, mot pour mot. */
export function Album({ c, a, image, vie, nav, neuf, erreur, attente, monCompte, ajouter, repondre, raconter, changer, collection, facade, feuille, quiJoue, donnerVie, children }: { /** 🏙️ le bouton de sa collection, son immeuble vu de loin, et « Qui s’assoit ? » */ collection?: ReactNode; facade?: ReactNode; feuille?: ReactNode; c: CarnetPublic; a: AlbumPublic; image: string; vie?: ViePublique; nav: ReactNode; /** celle qu'il vient de coller */ neuf: string; erreur: string; attente: string; monCompte: () => void; /** 🔳 son QR code */ ajouter: () => void; repondre: () => void; raconter: () => void; changer: (h: Histoire) => void; /** « Changer » : qui joue son rôle */ quiJoue: () => void; donnerVie: () => void; children: ReactNode }) {
  const [lu, setLu] = useState("");
  // (l'album ne s'affiche jamais au serveur : son carnet arrive après)
  const [plusTard, setPlusTard] = useState(() => {
    try {
      return window.localStorage.getItem(PLUS_TARD) === "1";
    } catch {
      return false;
    }
  });
  const n = a.histoires.length;
  const prenom = c.prenom.charAt(0).toUpperCase() + c.prenom.slice(1);
  const niveau = niveauDe(n);
  const lue = a.histoires.find((h) => h.id === lu);
  // (toujours au moins une case à remplir, et des rangées entières)
  const vides = n % 2 ? 1 : 2;
  const dit = lue ? lue.texte : neuf ? "Et une de plus !" : a.demande ? a.demande.texte : n ? "Demain, je te repose une question." : "Raconte-moi tout !";
  return (
    <EcranMini
      nav={nav}
      decor={c.role}
      attente={attente}
      erreur={erreur}
      plein
      droite={
        <div className="pm-a-droite">
          {collection}
          <button type="button" className="pm-ret" onClick={monCompte} aria-label="Mon compte" data-mon-compte>
            <Trace t="compte" />
          </button>
        </div>
      }
      dessus={feuille}
      // eslint-disable-next-line @next/next/no-img-element
      titre={collection ? <img src="/mini/logo.png" alt="ClikMe" style={{ height: 28, marginRight: "auto" }} /> : undefined}
    >
      <SceneMoi role={c.role} image={image} vie={vie} dit={dit} hauteur={196} titre={<h1>{n || !a.demande ? `L’album ${deQui(prenom)}` : "Ton Mini-moi veut te connaître"}</h1>}>
        <button type="button" className="pm-change-role" onClick={quiJoue} data-qui-joue>
          <i className="pm-rond">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" />
          </i>
          Changer
        </button>
        {c.filmable || c.seFilme ? (
          <button type="button" className="pm-donner-vie" onClick={donnerVie} disabled={c.seFilme} data-donner-vie>
            {c.seFilme ? "Il se réveille…" : "Donne-lui vie"}
          </button>
        ) : null}
      </SceneMoi>
      {a.demande ? (
        <button type="button" className="pm-btn pm-sous-lui" onClick={repondre} data-demande-mini={a.demande.cle}>
          {dit === a.demande.texte ? "Lui répondre" : "Sa question suivante"}
        </button>
      ) : null}
      <button type="button" className={a.demande ? "pm-btn b" : "pm-btn b pm-sous-lui"} style={{ ...(a.demande ? { marginTop: 10 } : {}), display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }} onClick={ajouter} data-ajouter-un-ami>
        <Trace t="qr" taille={22} />
        Ajouter un ami
      </button>
      {facade}
      <div className="pm-al-tete">
        <h2 data-nb-histoires>
          {n} {n > 1 ? "histoires" : "histoire"}
        </h2>
        {lue ? (
          <button type="button" onClick={() => changer(lue)} data-changer-histoire>
            Modifier
          </button>
        ) : (
          <span style={{ borderColor: niveau.fond, color: niveau.fond }} data-niveau>
            {niveau.nom}
          </span>
        )}
      </div>
      <div className="pm-cases">
        {a.histoires.map((h) => (
          <Carte
            key={h.id}
            h={h}
            image={image}
            neuf={h.id === neuf}
            onClick={() => {
              setLu(h.id === lu ? "" : h.id);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        ))}
        {Array.from({ length: vides }, (_, i) => (
          <button key={i} type="button" className="pm-vide" onClick={raconter} data-case-vide>
            <Trace t="plus" taille={28} />
            <span>Raconter autre chose</span>
          </button>
        ))}
      </div>
      <div className="pm-jauge" role="img" aria-label={niveau.mot}>
        <i style={{ width: `${niveau.part}%` }} />
      </div>
      <p className="pm-sous" style={{ marginTop: 4 }}>
        {niveau.mot}
      </p>
      {n && !c.compte.email && !plusTard ? (
        <div className="pm-garder" data-proposer-compte>
          <h2>Ce serait dommage de le perdre</h2>
          <button type="button" className="pm-btn pm-jaune" onClick={monCompte} data-garder-avec-email>
            Le garder avec mon e-mail
          </button>
          <button
            type="button"
            className="pm-lien"
            onClick={() => {
              setPlusTard(true);
              try {
                window.localStorage.setItem(PLUS_TARD, "1");
              } catch {
                /* (sans mémoire : on le lui redira) */
              }
            }}
            data-plus-tard
          >
            Plus tard
          </button>
        </div>
      ) : null}
      {children}
    </EcranMini>
  );
}

/** (2) Répondre, raconter de soi-même, ou changer une histoire. */
export type ARaconter = { id?: string; cle?: string; question: string; dit: string; texte: string; public: PublicHistoire };
export function Raconter({ de, role, image, vie, retour, coller, passer, jeter, erreur, attente }: { de: ARaconter; role: RoleMini; image: string; vie?: ViePublique; retour: () => void; coller: (x: { texte: string; public: PublicHistoire }) => void; passer?: () => void; jeter?: () => void; erreur: string; attente: string }) {
  const [texte, setTexte] = useState(de.texte);
  const [qui, setQui] = useState<PublicHistoire>(de.public);
  return (
    <EcranMini retour={retour} attente={attente} plein decor={role}>
      <SceneMoi role={role} image={image} vie={vie} dit={de.dit} hauteur={210} titre={<h1 data-question>{de.question || "Raconte ce que tu veux"}</h1>} />
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (texte.trim()) coller({ texte, public: qui });
        }}
      >
        <textarea className="pm-champ pm-sous-lui" style={{ height: 116, padding: "12px 14px", resize: "none", flex: "none" }} value={texte} maxLength={HISTOIRE_MAX} onChange={(e) => setTexte(e.target.value)} placeholder="Ne raconte que ce que tu veux bien qu’il répète." aria-label="Ton histoire" data-texte-histoire />
        {erreur ? (
          <p role="alert" style={{ color: "#ffb0cf", margin: "8px 0 0", textAlign: "center", flex: "none" }}>
            {erreur}
          </p>
        ) : null}
        <p className="pm-l" id="pm-qui" style={{ textAlign: "center", marginBottom: 6 }}>
          Qui peut le voir ?
        </p>
        {/* (« Ceux qui ont mon lien » : quand ce lien existera, AL3) */}
        <div className="pm-publics" role="group" aria-labelledby="pm-qui">
          {PUBLICS_HISTOIRE.filter((p) => p.cle !== "lien" || de.public === "lien").map((p) => (
            <button key={p.cle} type="button" aria-pressed={qui === p.cle} onClick={() => setQui(p.cle)} data-public={p.cle}>
              {p.nom}
            </button>
          ))}
        </div>
        <div className="pm-pousse" />
        <button type="submit" className="pm-btn pm-jaune" disabled={!texte.trim()} data-coller>
          {de.id ? "C’est changé" : "Coller dans mon album"}
        </button>
      </form>
      {passer ? (
        <button type="button" className="pm-lien" onClick={passer} data-pas-envie>
          Pas envie
        </button>
      ) : null}
      {jeter ? (
        <button type="button" className="pm-lien" onClick={() => window.confirm("Jeter cette histoire ? Ton Mini-moi l’oublie.") && jeter()} data-jeter>
          Jeter cette histoire
        </button>
      ) : null}
    </EcranMini>
  );
}
