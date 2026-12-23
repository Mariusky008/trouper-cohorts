"use client";

/**
 * 💺 L'AMI (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 8 et 9) : « Kilian t'a gardé une place » → son
 * selfie, son prénom, sa ville, et une case à part pour les offres du commerce. Puis son billet : son petit ClikMe l'affiche.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PlacePublique } from "@/lib/direct/mini-clikme";
import { reduireImage } from "@/lib/direct/reduire-image";
import { appelMini } from "../../appel";
import { ALBUM_OUVERT } from "@/lib/direct/mini-album";
import { EcranMini, Trace, garderSurLeTelephone, miniDuTelephone } from "../../ecrans";
import { Toile, offertPar } from "../../toile";

export function MaPlace({ jeton }: { jeton: string }) {
  const [p, setP] = useState<PlacePublique | null | undefined>(undefined);
  const [vue, setVue] = useState<"scene" | "reserver">("scene");
  const [selfie, setSelfie] = useState("");
  const [f, setF] = useState({ prenom: "", ville: "", tel: "", offres: false });
  const [attente, setAttente] = useState("");
  const [erreur, setErreur] = useState("");
  const toile = useRef<HTMLCanvasElement | null>(null);
  const entree = useRef<HTMLInputElement | null>(null);

  const lire = useCallback(
    () =>
      appelMini<{ place: PlacePublique }>({ action: "voir-place", place: jeton }).then((r) => {
        if (r.erreur !== undefined && r.statut !== 404) return setErreur(r.erreur);
        setErreur("");
        setP((r.erreur === undefined && r.place) || null);
      }),
    [jeton],
  );
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void lire();
  }, [lire]);

  const reserver = async (deja = "") => {
    setErreur("");
    setAttente(deja ? "On garde ta place…" : "Ton Mini-moi arrive. Une petite minute…");
    const r = await appelMini<{ mini: string; amis: boolean }>({ action: "reserver", place: jeton, ...(deja ? { jeton: deja } : { selfie, ...f }) });
    if (r.erreur !== undefined || !r.mini) {
      setAttente("");
      setErreur(r.erreur ?? "Ça n’a pas marché. Réessaie.");
      return;
    }
    garderSurLeTelephone(r.mini);
    window.location.assign(`/m/${r.mini}${r.amis ? "#amis" : ""}`);
  };

  if (p === undefined)
    return (
      <EcranMini erreur={erreur}>
        {erreur ? (
          <button type="button" className="pm-btn b" onClick={() => void lire()}>
            Réessayer
          </button>
        ) : (
          <p className="pm-sous" role="status">
            On t’ouvre la porte…
          </p>
        )}
      </EcranMini>
    );
  if (p === null)
    return (
      <EcranMini>
        <h1 style={{ marginTop: 80 }}>Cette place n’existe plus.</h1>
      </EcranMini>
    );

  if (vue === "scene") {
    const prise = p.etat === "reservee" || p.etat === "venue";
    return (
      <EcranMini erreur={erreur} attente={attente}>
        <Toile toile={toile} idee="photo" place="bord" textes={["Viens, je t’ai gardé une place."]} pose={{ x: 0, y: 0, h: 0 }} badge={offertPar(p.commerce)} images={[p.image]} photos={[p.photo]} siege />
        <h1 style={{ marginTop: 18 }}>{prise ? "Cette place est déjà prise" : `${p.ami} t’a gardé une place`}</h1>
        <p className="pm-sous">{prise ? "Demande-lui une autre place." : p.offre ? `Viens voir ton Mini-moi se réveiller : ${p.commerce} te l’offre.` : `${p.commerce} n’a plus de Mini-moi à offrir pour l’instant. Reviens bientôt.`}</p>
        <div className="pm-pousse" />
        {prise ? null : (
          <button
            type="button"
            className="pm-btn"
            disabled={!p.offre && !miniDuTelephone()}
            onClick={() => {
              // (il a déjà un Mini-moi sur ce téléphone : c'est lui qui viendra, pas besoin de selfie)
              const deja = miniDuTelephone();
              if (deja) void reserver(deja);
              else setVue("reserver");
            }}
            data-reserver-ma-place
          >
            Réserver ma place
          </button>
        )}
      </EcranMini>
    );
  }

  const pret = Boolean(selfie && f.prenom.trim() && f.ville.trim() && (!f.offres || f.tel.trim()));
  return (
    <EcranMini
      attente={attente}
      erreur={erreur}
      retour={() => {
        setErreur("");
        setVue("scene");
      }}
    >
      <h1>Je garde ma place</h1>
      {ALBUM_OUVERT ? (
        <Link className="pm-lien" style={{ textAlign: "center" }} href="/m/retrouver">
          J’ai déjà un Mini-moi
        </Link>
      ) : null}
      <button type="button" className="pm-selfie" onClick={() => entree.current?.click()} style={selfie ? { backgroundImage: `url(${selfie})`, borderStyle: "solid" } : undefined} aria-label={selfie ? "Reprendre mon selfie" : "Mon selfie"} data-mon-selfie>
        {selfie ? null : (
          <>
            <Trace t="moi" taille={56} />
            <span>Mon selfie</span>
          </>
        )}
      </button>
      <input
        ref={entree}
        type="file"
        accept="image/*"
        capture="user"
        hidden
        onChange={(e) => {
          const fichier = e.target.files?.[0];
          e.target.value = "";
          if (fichier)
            void reduireImage(fichier, 1200, 0.88).then(
              (i) => {
                setErreur("");
                setSelfie(i);
              },
              () => setErreur("Cette photo ne s’ouvre pas. Essaie une autre."),
            );
        }}
        data-fichier-selfie
      />
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (pret) void reserver();
        }}
      >
        <div className="pm-cote">
          <label className="pm-l">
            Prénom
            <input className="pm-champ" value={f.prenom} maxLength={30} autoComplete="given-name" onChange={(e) => setF({ ...f, prenom: e.target.value })} data-ami-prenom />
          </label>
          <label className="pm-l">
            Ville
            <input className="pm-champ" value={f.ville} maxLength={60} autoComplete="address-level2" onChange={(e) => setF({ ...f, ville: e.target.value })} data-ami-ville />
          </label>
        </div>
        <label className="pm-case">
          <input type="checkbox" checked={f.offres} onChange={(e) => setF({ ...f, offres: e.target.checked })} data-ami-offres />
          <span>Je veux aussi les offres de {p.commerce}. Je peux arrêter quand je veux.</span>
        </label>
        {f.offres ? (
          <label className="pm-l">
            Téléphone
            <input className="pm-champ" type="tel" value={f.tel} maxLength={30} autoComplete="tel" onChange={(e) => setF({ ...f, tel: e.target.value })} data-ami-tel />
          </label>
        ) : null}
        <div className="pm-pousse" />
        <p className="pm-sous" style={{ fontSize: 14, margin: "0 0 10px" }}>
          Mon selfie devient mon Mini-moi. On ne le garde pas.
        </p>
        <button type="submit" className="pm-btn" disabled={!pret} data-garder-ma-place>
          Garder ma place
        </button>
      </form>
    </EcranMini>
  );
}
