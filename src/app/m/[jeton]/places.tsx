"use client";

/**
 * 💺 LES PLACES, DANS SON PETIT CLIKME (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 7, 10 et 21) :
 *   · inviter : trois places, c'est lui qui envoie le lien dans son WhatsApp ;
 *   · son billet : son Mini-moi l'attend au comptoir, encore endormi ;
 *   · un ami est venu : il ouvre un cadenas, celui qu'il veut.
 */
import { useRef, useState } from "react";
import { MOUVEMENTS_MINI, ROLES_MINI, costume, deQui, mouvementMini, type CarnetPublic, type Cible, type RoleMini } from "@/lib/direct/mini-clikme";
import { decorDe } from "@/lib/direct/mini-decors";
import { EcranMini, Trace } from "../ecrans";
import { PleineScene } from "../pleine";
import { Toile, offertPar } from "../toile";
import { EnVitrine } from "./creer";

const lienDeLaPlace = (jeton: string) => `${window.location.origin}/m/place/${jeton}`;

export function Inviter({ c, photo, retour, messages, envoyee, erreur }: { c: CarnetPublic; photo: string; retour: () => void; messages: () => void; envoyee: (jeton: string) => void; erreur: string }) {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const moi = c.roles.find((r) => r.cle === c.role) ?? c.roles[0];
  const places = c.places.filter((p) => p.etat !== "venue").slice(-3);
  const suivante = places.find((p) => p.etat === "libre");
  const nb = places.filter((p) => p.etat !== "libre").length;
  // (une place déjà envoyée se renvoie : l'ami n'a pas vu le message)
  const [encore, setEncore] = useState("");
  const jeton = encore || suivante?.jeton || "";
  const texte = jeton ? `Je t’ai gardé une place chez ${c.commerce.replace(/^chez\s+/i, "")}. Viens t’asseoir avec moi : ${lienDeLaPlace(jeton)}` : "";
  return (
    <PleineScene
      decor={c.role}
      retour={retour}
      titre={<h1>{c.commerce}</h1>}
      erreur={erreur}
      vue={
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img className="trouble" src={photo} alt="" /> : null}
          <div className="pm-demi">
            <Toile toile={toile} textes={["Qui vient avec moi ?"]} badge={offertPar(c.commerce)} images={[moi.image]} photos={[photo]} siege />
          </div>
        </>
      }
    >
      <div className="pm-pastilles" style={{ margin: 0 }}>
        {places.map((p) => (
          <button key={p.jeton} type="button" className={p.etat} disabled={p.etat !== "envoyee"} aria-pressed={encore === p.jeton} aria-label={p.etat === "libre" ? "Une place libre" : p.etat === "envoyee" ? "Une place envoyée : la renvoyer" : `La place ${deQui(p.prenom || "ton ami")}`} onClick={() => setEncore((x) => (x === p.jeton ? "" : p.jeton))} data-place-gardee={p.etat}>
            {p.etat === "libre" ? "?" : p.etat === "envoyee" ? <Trace t="envoi" taille={20} /> : p.prenom.slice(0, 1).toUpperCase() || "!"}
          </button>
        ))}
      </div>
      <div className="pm-cr-mots">
        <h1 style={{ fontSize: 24 }} data-mot-places>
          {nb === 0 ? "Tu as 3 places à offrir" : suivante ? `Encore ${places.length - nb} place${places.length - nb > 1 ? "s" : ""}` : "Tes 3 places sont parties"}
        </h1>
        <p>Un ami vient au comptoir, tu ouvres un cadenas.</p>
      </div>
      {jeton ? (
        <a
          className="pm-cr-btn"
          href={`https://wa.me/?text=${encodeURIComponent(texte)}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            envoyee(jeton);
            setEncore("");
          }}
          data-envoyer-place={jeton}
        >
          <Trace t="whatsapp" taille={22} />
          {encore ? "Renvoyer sur WhatsApp" : "Envoyer sur WhatsApp"}
        </a>
      ) : null}
      <button type="button" className="pm-cr-lien" onClick={messages} data-vers-messages>
        Ouvrir ma messagerie
      </button>
    </PleineScene>
  );
}

export function MonBillet({ c, billet, effacer, erreur, attente, retour }: { c: CarnetPublic; billet: NonNullable<CarnetPublic["billet"]>; effacer?: () => void; erreur: string; attente: string; retour?: () => void }) {
  const [jySuis, setJySuis] = useState(false);
  const moi = c.roles.find((r) => r.cle === c.role) ?? c.roles[0];
  return (
    <EcranMini erreur={erreur} attente={attente} retour={retour}>
      <h1>Ton Mini-moi t’attend</h1>
      <div className="pm-billet" data-billet>
        <div className="pm-billet-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {billet.photo ? <img src={billet.photo} alt="" className="fond" /> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={moi.image} alt="Ton Mini-moi, encore caché" className="cache" />
          <span className="verrou">
            <Trace t="cadenas" taille={34} />
          </span>
        </div>
        <b>{billet.commerce}</b>
        <span>{jySuis ? "Ouvre l’appareil photo de ton téléphone et vise le QR du comptoir." : "Scanne le QR au comptoir pour le réveiller"}</span>
      </div>
      <div className="pm-pousse" />
      {jySuis ? null : (
        <button type="button" className="pm-btn" onClick={() => setJySuis(true)} data-j-y-suis>
          J’y suis
        </button>
      )}
      <a className="pm-btn b" style={{ marginTop: 10, textAlign: "center", textDecoration: "none" }} href={billet.chemin} target="_blank" rel="noreferrer" data-chemin>
        Voir le chemin
      </a>
      {effacer ? (
        <button type="button" className="pm-lien" onClick={effacer} data-effacer-mini>
          Tout effacer
        </button>
      ) : null}
    </EcranMini>
  );
}

/** 🔓 Un cadenas à ouvrir : il choisit lequel. */
export function OuvrirUnCadenas({ c, choisi, ouvrir, retour, erreur, attente }: { c: CarnetPublic; choisi: Cible | null; ouvrir: (r: Cible) => void; retour: () => void; erreur: string; attente: string }) {
  const fermes = ROLES_MINI.filter((r) => !c.roles.some((x) => x.cle === r.cle));
  const [role, setRole] = useState<Cible | null>(choisi);
  const venu = c.places.filter((p) => p.etat === "venue").at(-1)?.prenom;
  const outils = useRef<HTMLDivElement | null>(null);
  const premier: Cible = role ?? fermes[0]?.cle ?? MOUVEMENTS_MINI.find((m) => !c.mouvements.some((x) => x.cle === m.cle))?.cle ?? "dos";
  return (
    <PleineScene
      decor={mouvementMini(premier) ? "normal" : (premier as RoleMini)}
      retour={retour}
      erreur={erreur}
      attente={attente}
      outils={outils}
      vue={<EnVitrine c={c} cible={premier} bas={outils} />}
    >
      <div className="pm-cr-mots">
        <h1 style={{ fontSize: 25 }}>{c.cleDe === "retour" ? `Te revoilà, ${c.prenom} !` : venu ? `Ton ami est là : ${venu}` : "Un ami est venu grâce à toi"}</h1>
        <p style={{ color: "#ffe27a", fontWeight: 800 }}>Tu ouvres un cadenas. Lequel ?</p>
      </div>
      <div className="pm-cr-bande" role="group" aria-label="Lequel ?">
        {fermes.map((r) => (
          <button key={r.cle} type="button" aria-pressed={role === r.cle} onClick={() => setRole(r.cle)} data-ouvrir-lequel={r.cle}>
            <span className="v" style={{ backgroundImage: `url(${decorDe(r.cle).image})` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={costume(r.cle)} alt="" style={{ height: 60 }} />
            </span>
            {r.nom.replace(/^Mon /, "")}
          </button>
        ))}
        {MOUVEMENTS_MINI.filter((m) => !c.mouvements.some((x) => x.cle === m.cle)).map((m) => (
          <button key={m.cle} type="button" aria-pressed={role === m.cle} onClick={() => setRole(m.cle)} data-ouvrir-lequel={m.cle}>
            <span className="v">
              <Trace t={m.cle} taille={28} />
            </span>
            {m.nom}
          </button>
        ))}
      </div>
      <button type="button" className="pm-cr-btn or" disabled={!role} onClick={() => role && ouvrir(role)} data-ouvrir-cadenas>
        L’ouvrir
      </button>
    </PleineScene>
  );
}
