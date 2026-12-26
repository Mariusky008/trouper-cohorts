"use client";

/**
 * 💺 LES PLACES, DANS SON PETIT CLIKME (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 7, 10 et 21) :
 *   · inviter : trois places, c'est lui qui envoie le lien dans son WhatsApp ;
 *   · son billet : son Mini-moi l'attend au comptoir, encore endormi ;
 *   · un ami est venu : il ouvre un cadenas, celui qu'il veut.
 */
import { useRef, useState } from "react";
import { MOUVEMENTS_MINI, ROLES_MINI, costume, deQui, type CarnetPublic, type Cible } from "@/lib/direct/mini-clikme";
import { Cadenas, EcranMini, Trace } from "../ecrans";
import { Toile, offertPar } from "../toile";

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
    <EcranMini retour={retour} titre={c.commerce} erreur={erreur}>
      <Toile toile={toile} idee="photo" place="bord" textes={["Qui vient avec moi ?"]} pose={{ x: 0, y: 0, h: 0 }} badge={offertPar(c.commerce)} images={[moi.image]} photos={[photo]} siege />
      <div className="pm-pastilles">
        {places.map((p) => (
          <button key={p.jeton} type="button" className={p.etat} disabled={p.etat !== "envoyee"} aria-pressed={encore === p.jeton} aria-label={p.etat === "libre" ? "Une place libre" : p.etat === "envoyee" ? "Une place envoyée : la renvoyer" : `La place ${deQui(p.prenom || "ton ami")}`} onClick={() => setEncore((x) => (x === p.jeton ? "" : p.jeton))} data-place-gardee={p.etat}>
            {p.etat === "libre" ? "?" : p.etat === "envoyee" ? <Trace t="envoi" taille={20} /> : p.prenom.slice(0, 1).toUpperCase() || "!"}
          </button>
        ))}
      </div>
      <p className="pm-sous" style={{ fontWeight: 800 }} data-mot-places>
        {nb === 0 ? "Tu as 3 places à offrir" : suivante ? `Encore ${places.length - nb} place${places.length - nb > 1 ? "s" : ""}` : "Tes 3 places sont parties"}
      </p>
      <p className="pm-sous" style={{ marginTop: 2, fontSize: 15 }}>
        Un ami vient au comptoir, tu ouvres un cadenas.
      </p>
      <div className="pm-pousse" />
      {jeton ? (
        <a
          className="pm-btn"
          style={{ textAlign: "center", textDecoration: "none" }}
          href={`https://wa.me/?text=${encodeURIComponent(texte)}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            envoyee(jeton);
            setEncore("");
          }}
          data-envoyer-place={jeton}
        >
          {encore ? "Renvoyer sur WhatsApp" : "Envoyer sur WhatsApp"}
        </a>
      ) : null}
      <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={messages} data-vers-messages>
        Ouvrir ma messagerie
      </button>
    </EcranMini>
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
  return (
    <EcranMini retour={retour} erreur={erreur} attente={attente}>
      <h1>{c.cleDe === "retour" ? `Te revoilà, ${c.prenom} !` : venu ? `Ton ami est là : ${venu}` : "Un ami est venu grâce à toi"}</h1>
      <p className="pm-sous" style={{ color: "#ffd23f", fontWeight: 800 }}>
        Tu ouvres un cadenas. Lequel ?
      </p>
      <div className="pm-roles">
        {fermes.map((r) => (
          <button key={r.cle} type="button" className="pm-role" aria-pressed={role === r.cle} onClick={() => setRole(r.cle)} data-ouvrir-lequel={r.cle}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={costume(r.cle)} alt="" />
            <span>{r.nom}</span>
            <Cadenas />
          </button>
        ))}
      </div>
      <div className="pm-mouv">
        {MOUVEMENTS_MINI.filter((m) => !c.mouvements.some((x) => x.cle === m.cle)).map((m) => (
          <button key={m.cle} type="button" aria-pressed={role === m.cle} onClick={() => setRole(m.cle)} data-ouvrir-lequel={m.cle}>
            <Trace t={m.cle} taille={30} />
            <span>{m.nom}</span>
          </button>
        ))}
      </div>
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" disabled={!role} onClick={() => role && ouvrir(role)} data-ouvrir-cadenas>
        L’ouvrir
      </button>
    </EcranMini>
  );
}
