"use client";

/**
 * 📒 « MOI », L'ALBUM (lot AL1, `docs/univers/album.md`, maquette https://claude.ai/artifact/AtEB8yaM65N1eZU5aFwqaP, écrans 1 à 3) :
 * son Mini-moi assis au bord, la question qui attend, ses autocollants, des cases à remplir ; répondre et coller.
 */
import { useState, type ReactNode } from "react";
import type { CarnetPublic } from "@/lib/direct/mini-clikme";
import { HISTOIRE_MAX, ICONES, PUBLICS_HISTOIRE, autocollant, icone, niveauDe, nomEnBlanc, type AlbumPublic, type Histoire, type Icone, type PublicHistoire } from "@/lib/direct/mini-album";
import { EcranMini, Trace } from "../ecrans";

/** Assis au bord : ses fesses sont aux 71 centièmes de son image, ses jambes pendent sur la suite. */
const ASSISE = 0.71;
function AuBord({ src, dit, hauteur, titre }: { src: string; dit: string; hauteur: number; titre: ReactNode }) {
  return (
    <section className="pm-bord">
      {titre}
      <div key={dit} className="pm-bulle" data-bulle>
        {dit}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Ton Mini-moi, assis au bord" style={{ height: hauteur, marginBottom: -Math.round(hauteur * (1 - ASSISE)) }} data-au-bord />
    </section>
  );
}
function Autocollant({ h, i, neuf, onClick }: { h: Histoire; i: number; neuf: boolean; onClick: () => void }) {
  const x = icone(h.icone);
  return (
    <button type="button" className={`pm-colle${neuf ? " neuf" : ""}`} style={{ background: x.fond, color: nomEnBlanc(x.fond) ? "#fff" : "#1c1026", rotate: `${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg` }} onClick={onClick} aria-label={`${x.nom} : écouter`} data-histoire={h.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={autocollant(h.icone)} alt="" />
      <span>{x.nom}</span>
    </button>
  );
}

/** 🔑 Il a dit « Plus tard » à la proposition de garder son Mini-moi avec son e-mail (l'engrenage reste là). */
const PLUS_TARD = "clikme-mini-compte";

/** (1, 3) Moi. Toucher un autocollant : son Mini-moi le raconte, mot pour mot. */
export function Album({ c, a, image, nav, neuf, erreur, attente, monCompte, repondre, raconter, changer, children }: { c: CarnetPublic; a: AlbumPublic; image: string; nav: ReactNode; /** celle qu'il vient de coller */ neuf: string; erreur: string; attente: string; monCompte: () => void; repondre: () => void; raconter: () => void; changer: (h: Histoire) => void; children: ReactNode }) {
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
  const niveau = niveauDe(n);
  const lue = a.histoires.find((h) => h.id === lu);
  // (toujours au moins une case à remplir, et des rangées entières)
  const pleines = n + (a.demande ? 1 : 0);
  const vides = Math.max(6, Math.ceil((pleines + 1) / 3) * 3) - pleines;
  const dit = lue ? lue.texte : neuf ? "Et une de plus !" : a.demande ? "J’ai une question pour toi !" : n ? "Demain, je te repose une question." : "Raconte-moi tout !";
  return (
    <EcranMini
      nav={nav}
      attente={attente}
      erreur={erreur}
      plein
      droite={
        <button type="button" className="pm-ret d" onClick={monCompte} aria-label="Mon compte" data-mon-compte>
          <Trace t="compte" />
        </button>
      }
    >
      <AuBord src={image} dit={dit} hauteur={196} titre={<h1>L’album de {c.prenom}</h1>} />
      <div className="pm-al-tete">
        <h2 data-nb-histoires>
          {n}
          <br />
          {n > 1 ? "histoires" : "histoire"}
        </h2>
        {lue ? (
          <button type="button" onClick={() => changer(lue)} data-changer-histoire>
            Changer
          </button>
        ) : (
          <span style={{ background: niveau.fond }} data-niveau>
            {niveau.nom}
          </span>
        )}
      </div>
      <div className="pm-cases">
        {a.demande ? (
          <button type="button" className="pm-demande" onClick={repondre} data-demande-mini={a.demande.cle}>
            <span className="pm-rond" style={{ width: 56, height: 56 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" />
            </span>
            <b>?</b>
            <span>Il veut savoir</span>
          </button>
        ) : null}
        {a.histoires.map((h, i) => (
          <Autocollant
            key={h.id}
            h={h}
            i={n - i}
            neuf={h.id === neuf}
            onClick={() => {
              setLu(h.id === lu ? "" : h.id);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        ))}
        {Array.from({ length: vides }, (_, i) => (
          <button key={i} type="button" className="pm-vide" onClick={raconter} aria-label="Une case vide : raconter autre chose" data-case-vide>
            <Trace t="plus" taille={34} />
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
export type ARaconter = { id?: string; cle?: string; question: string; dit: string; texte: string; icone?: Icone; public: PublicHistoire };
export function Raconter({ de, image, retour, coller, passer, jeter, erreur, attente }: { de: ARaconter; image: string; retour: () => void; coller: (x: { texte: string; icone?: Icone; public: PublicHistoire }) => void; passer?: () => void; jeter?: () => void; erreur: string; attente: string }) {
  const [texte, setTexte] = useState(de.texte);
  const [qui, setQui] = useState<PublicHistoire>(de.public);
  const [signe, setSigne] = useState(de.icone);
  return (
    <EcranMini retour={retour} attente={attente} plein>
      <AuBord src={image} dit={de.dit} hauteur={190} titre={<h1 data-question>{de.question || "Raconte ce que tu veux"}</h1>} />
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (texte.trim()) coller({ texte, icone: signe, public: qui });
        }}
      >
        <textarea className="pm-champ" style={{ height: 116, padding: "12px 14px", marginTop: 68, resize: "none", flex: "none" }} value={texte} maxLength={HISTOIRE_MAX} onChange={(e) => setTexte(e.target.value)} placeholder="Ne raconte que ce que tu veux bien qu’il répète." aria-label="Ton histoire" data-texte-histoire />
        {erreur ? (
          <p role="alert" style={{ color: "#ffb0cf", margin: "8px 0 0", textAlign: "center", flex: "none" }}>
            {erreur}
          </p>
        ) : null}
        {de.id ? (
          <div className="pm-signes" role="group" aria-label="L’autocollant">
            {ICONES.map((i) => (
              <button key={i.cle} type="button" style={{ background: i.fond }} aria-pressed={signe === i.cle} aria-label={i.nom} onClick={() => setSigne(i.cle)} data-icone={i.cle}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={autocollant(i.cle)} alt="" />
              </button>
            ))}
          </div>
        ) : null}
        <p className="pm-l" id="pm-qui" style={{ textAlign: "center", marginBottom: 6 }}>
          Qui peut le voir ?
        </p>
        <div className="pm-publics" role="group" aria-labelledby="pm-qui">
          {PUBLICS_HISTOIRE.map((p) => (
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
