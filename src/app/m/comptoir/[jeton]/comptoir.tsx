"use client";

/**
 * 📍 AU COMPTOIR (maquette https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW, écrans 11 et 12) : le QR du pro, scanné sur
 * place. Son Mini-moi se réveille et entre dans la scène. Sans Mini-moi sur ce téléphone : l'invitation du pro.
 */
import { useEffect, useRef, useState } from "react";
import type { CarnetPublic } from "@/lib/direct/mini-clikme";
import { appelMini } from "../../appel";
import { EcranMini, SurLeSocle, miniDuTelephone } from "../../ecrans";
import { Toile, offertPar } from "../../toile";

type Entree = { commerce: string; ami: string; image: string; photo: string };
type Etat = { quoi: "attente" } | { quoi: "entree"; e: Entree; c: CarnetPublic } | { quoi: "deja"; c: CarnetPublic; gagne: boolean } | { quoi: "personne"; commerce: string; invitation: string } | { quoi: "non"; mot: string };

export function Comptoir({ jeton }: { jeton: string }) {
  const [etat, setEtat] = useState<Etat>({ quoi: "attente" });
  const toile = useRef<HTMLCanvasElement | null>(null);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void (async () => {
      const mini = miniDuTelephone();
      if (mini) {
        const r = await appelMini<{ carnet: CarnetPublic; entree: Entree | null; gagne: boolean }>({ jeton: mini, action: "comptoir", comptoir: jeton });
        if (r.erreur === undefined && r.carnet) return setEtat(r.entree ? { quoi: "entree", e: r.entree, c: r.carnet } : { quoi: "deja", c: r.carnet, gagne: r.gagne === true });
        // (son lien n'est plus valable : on fait comme s'il n'en avait pas ; sinon on lui dit pourquoi)
        if (r.erreur !== undefined && r.statut !== 404) return setEtat({ quoi: "non", mot: r.erreur });
      }
      const v = await appelMini<{ comptoir: { commerce: string; invitation: string } }>({ action: "voir-comptoir", comptoir: jeton });
      setEtat(v.erreur === undefined && v.comptoir ? { quoi: "personne", ...v.comptoir } : { quoi: "non", mot: v.erreur ?? "Ce QR n’est plus valable." });
    })();
  }, [jeton]);
  const chezMoi = (suite = "") => window.location.assign(`/m/${miniDuTelephone()}${suite}`);

  if (etat.quoi === "attente")
    return (
      <EcranMini>
        <h1 style={{ marginTop: 120 }} role="status">
          Il se réveille…
        </h1>
      </EcranMini>
    );
  if (etat.quoi === "non")
    return (
      <EcranMini>
        <h1 style={{ marginTop: 120 }}>{etat.mot}</h1>
      </EcranMini>
    );
  if (etat.quoi === "personne")
    return (
      <EcranMini>
        <h1 style={{ marginTop: 100 }}>Bienvenue chez {etat.commerce.replace(/^chez\s+/i, "")}</h1>
        <p className="pm-sous">Ta place t’attend ? Ouvre d’abord le lien de ton ami sur ce téléphone, puis scanne à nouveau.</p>
        <div className="pm-pousse" />
        {etat.invitation ? (
          <a className="pm-btn" href={`/serie-pro/avis/${etat.invitation}`} style={{ textAlign: "center", textDecoration: "none" }} data-faire-le-mien>
            Faire mon Mini-moi
          </a>
        ) : null}
      </EcranMini>
    );
  const { c } = etat;
  const moi = c.roles.find((r) => r.cle === c.role) ?? c.roles[0];
  if (etat.quoi === "deja")
    return (
      <EcranMini>
        <h1>Te revoilà, {c.prenom} !</h1>
        <SurLeSocle src={moi.image} nom="Ton Mini-moi" dit={etat.gagne ? "Un cadenas pour nous !" : "On est bien, ici."} hauteur={250} boite={370} />
        {etat.gagne || c.revenir?.quand ? (
          <p className="pm-sous" style={{ marginTop: 16, color: "#ffd23f", fontWeight: 800 }} data-revenu={etat.gagne ? "gagne" : "trop-tot"}>
            {etat.gagne ? "Tu ouvres un cadenas" : `Prochain cadenas : ${new Date(c.revenir!.quand!).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" })}`}
          </p>
        ) : null}
        <div className="pm-pousse" />
        {etat.gagne ? (
          <button type="button" className="pm-btn" onClick={() => chezMoi("#cadenas")} data-choisir-le-mien>
            Lequel ?
          </button>
        ) : (
          <button type="button" className="pm-btn" onClick={() => chezMoi()}>
            Ouvrir ma messagerie
          </button>
        )}
      </EcranMini>
    );
  const { e } = etat;
  return (
    <EcranMini>
      <Toile toile={toile} idee="photo" place="bord" textes={e.image ? ["", "Pousse-toi, j’arrive !"] : ["Pousse-toi, j’arrive !"]} pose={{ x: 0, y: 0, h: 0 }} badge={offertPar(e.commerce)} images={e.image ? [e.image, moi.image] : [moi.image]} photos={[e.photo]} />
      <h1 style={{ marginTop: 18 }} data-te-voila>
        Te voilà dans la scène
      </h1>
      {e.ami ? <p className="pm-sous">Grâce à toi, {e.ami} ouvre un cadenas.</p> : null}
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" onClick={() => chezMoi("#inviter")} data-inviter-mes-amis>
        Inviter mes amis
      </button>
      <button type="button" className="pm-btn b" style={{ marginTop: 10 }} onClick={() => chezMoi()} data-vers-messages>
        Ouvrir ma messagerie
      </button>
    </EcranMini>
  );
}
