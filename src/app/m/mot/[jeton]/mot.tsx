"use client";

/**
 * 💌 L'AMI OUVRE LE LIEN (`docs/univers/album.md` § 12) : le Mini-moi est là, dans son décor, et dit sa phrase. Il lui répond, dit son
 * prénom et son mois de naissance, et c'est parti. Sans compte ; son téléphone garde de quoi effacer sa réponse.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { deQui } from "@/lib/direct/mini-clikme";
import { REPONSE_MAX, type LettrePublique } from "@/lib/direct/mini-lettres";
import { SceneMoi } from "../../[jeton]/moi-vivant";
import { appelMini } from "../../appel";
import { DateNaissance } from "../../date-naissance";
import { EcranMini, miniDuTelephone } from "../../ecrans";

const cleDe = (jeton: string) => `clikme-mot-${jeton}`;
const lire = (cle: string) => {
  try {
    return window.localStorage.getItem(cle) || "";
  } catch {
    return "";
  }
};
const garder = (cle: string, v: string) => {
  try {
    if (v) window.localStorage.setItem(cle, v);
    else window.localStorage.removeItem(cle);
  } catch {
    /* (sans mémoire : il ne pourra pas l'effacer d'ici) */
  }
};
/** Ce téléphone, sans rien dire de lui : de quoi le bloquer. */
const appareil = () => {
  const deja = lire("clikme-appareil");
  if (deja) return deja;
  const neuf = crypto.randomUUID();
  garder("clikme-appareil", neuf);
  return neuf;
};

type Vue = "scene" | "qui" | "partie" | "effacee" | "signalee" | "jeune";
export function UnMot({ jeton, lettre: x }: { jeton: string; lettre: LettrePublique | null }) {
  const [vue, setVue] = useState<Vue>("scene");
  const [cle, setCle] = useState("");
  const [aMini, setAMini] = useState("");
  const [f, setF] = useState({ texte: "", prenom: "", naissance: "" });
  const [amis, setAmis] = useState(false);
  const [adulte, setAdulte] = useState(false);
  const [attente, setAttente] = useState("");
  const [erreur, setErreur] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => {
      const sienne = lire(cleDe(jeton));
      setAMini(miniDuTelephone());
      if (!sienne) return;
      setCle(sienne);
      setVue("partie");
    }, 0);
    return () => window.clearTimeout(t);
  }, [jeton]);

  const agir = async (action: string, plus: Record<string, unknown>, mot: string) => {
    setErreur("");
    setAttente(mot);
    const r = await appelMini<{ cle: string; adulte: boolean }>({ action, lettre: jeton, ...plus });
    setAttente("");
    if (r.erreur !== undefined && r.statut !== 403) setErreur(r.erreur);
    return r;
  };
  const envoyer = async (confirme = false) => {
    const r = await agir("repondre-lettre", { ...f, appareil: appareil(), jeton: miniDuTelephone(), confirme }, "Il emporte ta réponse…");
    if (r.erreur !== undefined) return void (r.statut === 403 && setVue("jeune"));
    if (r.adulte) return setAdulte(true);
    if (!r.cle) return;
    garder(cleDe(jeton), r.cle);
    setCle(r.cle);
    setVue("partie");
    window.scrollTo(0, 0);
  };

  const leMien = aMini ? (
    <a className="pm-btn" href={`/m/${aMini}`} data-chez-moi>
      Voir mon Mini-moi
    </a>
  ) : (
    <Link className="pm-btn" href="/m" data-creer-le-mien>
      Créer mon Mini-moi
    </Link>
  );
  if (!x || (x.etat === "fermee" && vue === "scene"))
    return (
      <EcranMini plein decor="ange">
        <h1 style={{ marginTop: 120 }} data-plus-la>
          Ce lien a déjà servi.
        </h1>
        <p className="pm-sous" style={{ marginBottom: 24 }}>
          Demande à ton ami de te renvoyer son Mini-moi.
        </p>
        {leMien}
      </EcranMini>
    );

  const dit = { scene: x.phrase, qui: adulte ? "Attends, une seconde." : "Je lui dis que c’est de qui ?", partie: "Reçu ! Je lui apporte ta réponse.", effacee: "Oublié. Je n’ai rien vu.", signalee: "D’accord. Je m’en vais.", jeune: "Reviens me voir plus tard !" }[vue];
  const titre = vue === "partie" ? "C’est parti !" : `Le Mini-moi ${deQui(x.prenom)}`;
  return (
    <EcranMini plein decor={x.role} attente={attente} erreur={erreur} retour={vue === "qui" ? () => (adulte ? setAdulte(false) : setVue("scene")) : undefined}>
      <SceneMoi role={x.role} image={x.image} alt={`Le Mini-moi ${deQui(x.prenom)}, assis`} dit={dit} hauteur={vue === "qui" ? 130 : 200} titre={<h1>{titre}</h1>} />
      {vue === "scene" ? (
        <form
          className="pm-sous-lui pm-reponse"
          onSubmit={(e) => {
            e.preventDefault();
            if (f.texte.trim()) setVue("qui");
          }}
        >
          <textarea className="pm-champ" value={f.texte} maxLength={REPONSE_MAX} rows={3} onChange={(e) => setF({ ...f, texte: e.target.value })} placeholder="Ta réponse" aria-label="Ta réponse" data-ma-reponse />
          <button type="submit" className="pm-btn" disabled={!f.texte.trim()} data-lui-repondre>
            Lui répondre
          </button>
          <button type="button" className="pm-lien" onClick={() => void agir("signaler-lettre", {}, "Un instant…").then((r) => r.erreur === undefined && setVue("signalee"))} data-signaler>
            Signaler
          </button>
        </form>
      ) : vue === "qui" && adulte ? (
        <div className="pm-sous-lui pm-reponse" data-adulte>
          <h2>{x.prenom} a 18 ans ou plus.</h2>
          <button type="button" className="pm-btn" onClick={() => void envoyer(true)} data-envoyer-quand-meme>
            On se connaît, envoyer
          </button>
          <button type="button" className="pm-btn b" onClick={() => window.location.assign("/m")} data-ne-pas-envoyer>
            Ne rien envoyer
          </button>
        </div>
      ) : vue === "qui" ? (
        <form
          className="pm-sous-lui pm-reponse"
          onSubmit={(e) => {
            e.preventDefault();
            void envoyer();
          }}
        >
          <input className="pm-champ" value={f.prenom} maxLength={24} autoComplete="given-name" onChange={(e) => setF({ ...f, prenom: e.target.value })} placeholder="Ton prénom" aria-label="Ton prénom" data-mon-prenom />
          <DateNaissance change={(naissance) => setF((y) => ({ ...y, naissance }))} />
          <button type="submit" className="pm-btn" disabled={!f.prenom.trim() || !f.naissance} data-envoyer-reponse>
            Envoyer ma réponse
          </button>
          <p className="pm-sous">On ne montre jamais ta date de naissance.</p>
        </form>
      ) : (
        <div className="pm-sous-lui pm-reponse" data-vue={vue}>
          {vue === "jeune" ? <p className="pm-sous">Répondre ici, c’est à partir de 15 ans.</p> : leMien}
          {vue === "partie" ? (
            <>
              {aMini ? (
                <button type="button" className="pm-btn b" disabled={amis} onClick={() => void agir("proposer-amis", { cle, jeton: aMini }, "Un instant…").then((r) => r.erreur === undefined && setAmis(true))} data-proposer-amis>
                  {amis ? "C’est demandé" : `Devenir amis avec ${x.prenom}`}
                </button>
              ) : null}
              <a className="pm-btn b" href={`https://wa.me/?text=${encodeURIComponent("J’ai répondu à ton Mini-moi ! Va voir dans tes Messages, sur clikme.fr.")}`} target="_blank" rel="noreferrer" data-le-prevenir>
                Prévenir {x.prenom} sur WhatsApp
              </a>
              <button
                type="button"
                className="pm-lien"
                onClick={() =>
                  void agir("effacer-reponse", { cle }, "On l’efface…").then((r) => {
                    if (r.erreur !== undefined) return;
                    garder(cleDe(jeton), "");
                    setVue("effacee");
                  })
                }
                data-effacer-ma-reponse
              >
                Effacer ma réponse
              </button>
            </>
          ) : null}
        </div>
      )}
    </EcranMini>
  );
}
