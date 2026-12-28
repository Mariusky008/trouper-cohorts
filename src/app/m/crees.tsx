"use client";

/**
 * 🎨 L'ONGLET « MINI-MOI » (`docs/univers/onglet-mini-moi.md`, maquette https://claude.ai/artifact/Fcgf12Cu5fMvdfEuhy6ypG) : le catalogue et
 * le concours du mois, créer le sien, décider qui s'en sert, prendre celui d'un autre. Les émoticônes d'une conversation : `emoticones.tsx`.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { AmiPublic } from "@/lib/direct/mini-clikme";
import { CREDITS_DU_GAGNANT, GESTE_MAX, IDEES_MINI_MOI, PERSONNES_POUR_UN_FILM, PRIX_AVEC_MA_TETE, PRIX_CREATION_CENTIMES, PRIX_EMOTICONE, QUI_MAX, type CataloguePublic, type CreePublic } from "@/lib/direct/mini-crees";
import { PACKS, PREMIER_FILM, enCredits, enEuros } from "@/lib/direct/mini-film";
import { AvecGeste } from "./[jeton]/moi-vivant";
import { appelMini } from "./appel";
import { DateNaissance } from "./date-naissance";
import { EcranMini, Trace } from "./ecrans";
import { Tete } from "./messagerie";

const PRIX = `${(PRIX_CREATION_CENTIMES / 100).toFixed(2).replace(".", ",")}\u00a0€`;
const DECORS = ["pont", "rue", "theatre", "ville", "soleil", "plage", "toit", "tokyo"] as const;
/** Chacun garde toujours le même décor. */
const decorDuMini = (id: string) => `/mini/mondes/${DECORS[parseInt(id.slice(0, 6), 16) % DECORS.length]}-petit.webp`;
const sansAccents = (t: string) => t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/** (dans cet onglet du navigateur : la page de paiement s'ouvre à la place de l'appli) */
const VERS_MINI = "pm-vers-mini";
const MON_IDEE = "pm-mon-idee";
const garder = (cle: string, v: string) => {
  try {
    if (v) window.sessionStorage.setItem(cle, v);
    else window.sessionStorage.removeItem(cle);
  } catch {
    /* (sans mémoire : il retrouvera son chemin) */
  }
};
const relire = (cle: string) => {
  try {
    return window.sessionStorage.getItem(cle) ?? "";
  } catch {
    return "";
  }
};
/** 🪙 Il est parti acheter des crédits pour ce Mini-moi : il y revient, une seule fois. */
export function miniAvantDePayer(): string {
  const id = relire(VERS_MINI);
  garder(VERS_MINI, "");
  return /^[0-9a-f]{16}$/.test(id) ? id : "";
}

type Vue = { quoi: "catalogue" } | { quoi: "mini"; id: string } | { quoi: "creer" } | { quoi: "decider"; id: string } | { quoi: "prendre"; id: string; tete: boolean } | { quoi: "a-moi"; id: string } | { quoi: "a-qui"; id: string };
type Reponse = { catalogue: CataloguePublic; miens: CreePublic[]; id: string; url: string; idee: string; double: string };

export function OngletMinis({ jeton, nav, amis, depart, envoyer }: { jeton: string; nav: ReactNode; amis: AmiPublic[]; /** celui qu'une notification, ou une conversation, montre */ depart?: string; /** 💬 il part dans cette conversation */ envoyer: (ami: string, id: string) => void }) {
  const [tout, setTout] = useState<CataloguePublic | null>(null);
  const [vue, setVue] = useState<Vue>(depart ? { quoi: "mini", id: depart } : { quoi: "catalogue" });
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const appel = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      setErreur("");
      setAttente(mot);
      const r = await appelMini<Reponse>({ jeton, action, ...plus }, "/api/mini/crees");
      setAttente("");
      if (r.erreur !== undefined) return void setErreur(r.erreur);
      if (r.catalogue) setTout(r.catalogue);
      return r;
    },
    [jeton],
  );
  const lire = useCallback(() => appelMini<Reponse>({ jeton, action: "catalogue" }, "/api/mini/crees").then((r) => (r.erreur !== undefined ? setErreur(r.erreur) : r.catalogue && setTout(r.catalogue))), [jeton]);
  useEffect(() => void lire(), [lire]);
  // (l'un d'eux se filme : on regarde s'il est prêt)
  const suivre = useCallback(() => appelMini<Reponse>({ jeton, action: "miens" }, "/api/mini/crees").then((r) => r.erreur === undefined && r.miens && setTout((x) => x && { ...x, miens: r.miens! })), [jeton]);
  const tourne = tout?.miens.some((x) => x.etat === "tourne");
  useEffect(() => {
    if (!tourne) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void suivre(), 10_000);
    return () => window.clearInterval(t);
  }, [tourne, suivre]);
  const aller = (v: Vue) => {
    setErreur("");
    setVue(v);
  };
  const auCatalogue = () => aller({ quoi: "catalogue" });
  const cle = `${vue.quoi} ${"id" in vue ? vue.id : ""}`;
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [cle]);

  const ecran = (dedans: ReactNode, o: { titre?: string; retour?: () => void; sansMenu?: boolean } = {}) => (
    <EcranMini nav={o.sansMenu ? undefined : nav} titre={o.titre ? <span>{o.titre}</span> : undefined} retour={o.retour} erreur={erreur} attente={attente}>
      <style>{STYLES_MINIS}</style>
      {dedans}
    </EcranMini>
  );
  if (!tout) return ecran(erreur ? null : <p className="pm-sous" role="status" style={{ marginTop: "30dvh" }}>Ils arrivent…</p>);

  const { concours } = tout;
  const x = "id" in vue ? (tout.miens.find((y) => y.id === vue.id) ?? tout.minis.find((y) => y.id === vue.id)) : undefined;
  const envoi = (id: string) => (amis.length === 1 ? envoyer(amis[0].id, id) : aller({ quoi: "a-qui", id }));
  const boutonEnvoyer = (id: string) =>
    amis.length ? (
      <button type="button" className="pm-btn" onClick={() => envoi(id)} data-envoyer-mini>
        {amis.length === 1 ? `L’envoyer à ${amis[0].prenom}` : "L’envoyer à un ami"}
      </button>
    ) : null;

  if (vue.quoi === "creer") return ecran(<Creer tout={tout} appel={appel} fait={(id) => aller({ quoi: "mini", id })} />, { titre: "Ton Mini-moi à toi", retour: auCatalogue, sansMenu: true });

  if ("id" in vue && !x)
    return ecran(
      <>
        <h1 style={{ marginTop: "24dvh" }}>Il n’est plus là</h1>
        <p className="pm-sous">Ce Mini-moi n’est plus au catalogue.</p>
        <div className="pm-pousse" />
        <button type="button" className="pm-btn" onClick={auCatalogue}>
          Voir le catalogue
        </button>
      </>,
      { retour: auCatalogue },
    );

  if (x && vue.quoi === "a-qui")
    return ecran(
      <>
        <h1>À qui ?</h1>
        <div className="pm-amis" style={{ marginTop: 22 }}>
          {amis.map((a) => (
            <button key={a.id} type="button" onClick={() => envoyer(a.id, x.id)} data-a-cet-ami={a.id}>
              <Tete image={a.montre?.image} nom={a.prenom} taille={60} />
              <span>{a.prenom}</span>
            </button>
          ))}
        </div>
      </>,
      { retour: () => aller({ quoi: "mini", id: x.id }) },
    );

  if (x && vue.quoi === "a-moi")
    return ecran(
      <>
        <EnGrand x={x} />
        <h1>Dans tes émoticônes</h1>
        <p className="pm-sous">Envoie-le autant de fois que tu veux, à qui tu veux.</p>
        <div className="pm-pousse" />
        {boutonEnvoyer(x.id)}
        <button type="button" className="pm-lien" onClick={auCatalogue}>
          Revenir au catalogue
        </button>
      </>,
    );

  if (x && vue.quoi === "decider") return ecran(<Decider x={x} tout={tout} appel={appel} fait={() => aller({ quoi: "mini", id: x.id })} />, { retour: () => aller({ quoi: "mini", id: x.id }), sansMenu: true });

  if (x && vue.quoi === "prendre") {
    const { tete } = vue;
    return ecran(
      <Prendre
        x={x}
        tete={tete}
        tout={tout}
        retour={() => aller({ quoi: "mini", id: x.id })}
        prendre={async () => {
          const r = await appel(tete ? "avec-ma-tete" : "prendre", { id: x.id }, "Un instant…");
          if (r) aller(tete && r.id ? { quoi: "mini", id: r.id } : { quoi: "a-moi", id: x.id });
        }}
        acheter={async (credits, accord) => {
          setErreur("");
          setAttente("On ouvre la page de paiement…");
          const r = await appelMini<Reponse>({ jeton, action: "acheter-credits", credits, accord, renonce: true });
          setAttente("");
          if (r.erreur !== undefined || !r.url) return setErreur(r.erreur ?? "Le paiement ne répond pas. Réessaie dans un instant.");
          garder(VERS_MINI, x.id);
          window.location.assign(r.url);
        }}
      />,
      { retour: () => aller({ quoi: "mini", id: x.id }), sansMenu: true },
    );
  }

  if (x) {
    if (x.etat === "tourne")
      return ecran(
        <div className="pm-mm-tourne" role="status" data-mini-tourne={x.id}>
          <i aria-hidden="true" />
          <h1>{x.aMoi === "tete" ? "On y met ta tête" : "On le filme avec ta tête"}</h1>
          <p className="pm-sous">Ça prend quelques minutes. Tu peux fermer l’appli, on te prévient.</p>
          <div className="pm-pousse" />
          <button type="button" className="pm-btn" onClick={auCatalogue}>
            Voir ceux des autres
          </button>
        </div>,
        { retour: auCatalogue },
      );
    if (x.etat === "rate")
      return ecran(
        <div data-mini-rate={x.id} style={{ display: "contents" }}>
          <h1 style={{ marginTop: "24dvh" }}>Il n’est pas sorti</h1>
          <p className="pm-sous">On a essayé trois fois : {x.nom}. {x.aMoi === "tete" ? "Tes crédits te sont rendus." : tout.offert ? "Rien n’a été payé." : "Tu es remboursé."}</p>
          <div className="pm-pousse" />
          <button type="button" className="pm-btn" onClick={() => aller(x.aMoi === "tete" ? { quoi: "catalogue" } : { quoi: "creer" })}>
            {x.aMoi === "tete" ? "Voir le catalogue" : "Essayer une autre idée"}
          </button>
        </div>,
        { retour: auCatalogue },
      );
    return ecran(
      <div style={{ display: "contents" }} data-fiche={x.id}>
        <EnGrand x={x} />
        <h1>{x.nom}</h1>
        {x.aMoi === "cree" || !x.par ? null : <p className="pm-sous">Créé par {x.par}</p>}
        <p className="pm-mm-geste">{x.geste}</p>
        <div className="pm-pousse" />
        {x.aMoi ? boutonEnvoyer(x.id) : null}
        {x.aMoi === "cree" ? (
          <>
            <button type="button" className="pm-regle" onClick={() => aller({ quoi: "decider", id: x.id })} data-qui-s-en-sert={x.public ? "tous" : "moi"}>
              <span style={{ flex: 1 }}>
                <b>{x.public ? "Tout le monde s’en sert" : "Juste pour toi"}</b>
                <small>{x.public ? combien(x.personnes) : x.double ? "Ce geste existe déjà." : "Le rendre public ?"}</small>
              </span>
              <Trace t="crayon" />
            </button>
          </>
        ) : null}
        {x.aMoi === "" ? (
          <button type="button" className="pm-btn pm-mm-prix" onClick={() => aller({ quoi: "prendre", id: x.id, tete: false })} data-en-emoticone>
            <span>L’avoir en émoticône</span>
            <span>{enCredits(PRIX_EMOTICONE)}</span>
          </button>
        ) : null}
        {x.aMoi === "" || x.aMoi === "pris" ? (
          <button type="button" className="pm-btn b pm-mm-prix" style={{ marginTop: 10 }} disabled={tout.complet} onClick={() => aller({ quoi: "prendre", id: x.id, tete: true })} data-avec-ma-tete>
            <span>L’avoir avec ma tête</span>
            <span>{tout.complet ? "Demain" : enCredits(PRIX_AVEC_MA_TETE)}</span>
          </button>
        ) : null}
        {x.concourt && (x.aMoi === "" || x.aMoi === "pris") ? (
          <button type="button" className="pm-lien" aria-pressed={x.vote} disabled={x.vote} onClick={() => void appel("voter", { id: x.id })} data-voter>
            {x.vote ? "Tu as voté pour ce Mini-moi" : `Voter pour lui au concours ${concours.mois}`}
          </button>
        ) : null}
        {x.aMoi === "" || x.aMoi === "pris" ? <Signaler faire={() => appel("signaler", { id: x.id })} /> : null}
      </div>,
      { retour: auCatalogue },
    );
  }

  return ecran(<Catalogue tout={tout} creer={() => aller({ quoi: "creer" })} voir={(id) => aller({ quoi: "mini", id })} />);
}

const combien = (n: number) => (n ? `${n} personne${n > 1 ? "s" : ""} l’${n > 1 ? "ont" : "a"} pris.` : "Personne ne l’a encore pris.");

/** Il fait son geste, une fois ; le toucher le rejoue. */
function EnGrand({ x }: { x: CreePublic }) {
  const [tour, setTour] = useState(0);
  const [joue, setJoue] = useState(true);
  return (
    <button type="button" className="pm-mm-grand" style={{ backgroundImage: `url(${decorDuMini(x.id)})` }} onClick={() => (setTour((n) => n + 1), setJoue(true))} aria-label={`${x.nom}. ${x.geste} Revoir`} data-en-grand={joue ? "joue" : "fini"}>
      <AvecGeste hauteur={250} geste={{ cle: `${x.id}-${tour}`, clip: x.clip, image: x.image, miroir: false, tient: 700, fini: () => setJoue(false) }}>
        {null}
      </AvecGeste>
    </button>
  );
}

function Signaler({ faire }: { faire: () => Promise<unknown> }) {
  const [fait, setFait] = useState(false);
  return (
    <button type="button" className="pm-lien" style={{ marginTop: 0 }} disabled={fait} onClick={() => void faire().then((r) => r && setFait(true))} data-signaler-mini>
      {fait ? "Merci, on le regarde" : "Signaler"}
    </button>
  );
}

function Catalogue({ tout, creer, voir }: { tout: CataloguePublic; creer: () => void; voir: (id: string) => void }) {
  const [tri, setTri] = useState<"tous" | "concours" | "miens">("tous");
  const [cherche, setCherche] = useState("");
  const { concours, gagnant } = tout;
  const mots = sansAccents(cherche).split(/\s+/).filter(Boolean);
  const cartes = (tri === "miens" ? tout.miens : tout.minis.filter((x) => tri === "tous" || x.concourt)).filter((x) => mots.every((m) => sansAccents(`${x.nom} ${x.geste} ${x.par}`).includes(m)));
  const enLice = tout.minis.filter((x) => x.concourt);
  return (
    <>
      <div className="pm-mm-tete">
        <h1>Mini-moi</h1>
        <button type="button" className="pm-pilule" onClick={creer} data-creer-le-mien>
          Créer le mien
        </button>
      </div>
      <button type="button" className="pm-mm-concours" onClick={() => (enLice.length ? setTri("concours") : creer())} data-concours>
        <strong>Concours {concours.mois}</strong>
        <span>{enLice.length ? `Vote pour ton préféré, jusqu’au ${concours.fin}` : `Personne encore. Le tien peut être le premier, jusqu’au ${concours.fin}`}</span>
        {enLice[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={enLice[0].image} alt="" />
        ) : null}
      </button>
      {gagnant ? (
        <button type="button" className="pm-mm-gagnant" onClick={() => voir(gagnant.id)} data-gagnant>
          <Trace t="bravo" taille={22} />
          <span>
            Le Mini-moi {gagnant.mois} : <b>{gagnant.nom}</b>, créé par {gagnant.par}
          </span>
        </button>
      ) : null}
      {tout.minis.length + tout.miens.length ? (
        <>
          <input className="pm-champ" type="search" aria-label="Chercher un Mini-moi" placeholder="Chercher : diva, papi…" value={cherche} onChange={(e) => setCherche(e.target.value)} style={{ borderRadius: 999, marginTop: 14, flex: "none" }} data-chercher-mini />
          <div className="pm-mm-tris" role="group" aria-label="Lesquels">
            {(
              [
                ["tous", "Tous"],
                ["concours", "Au concours"],
                ["miens", "Les miens"],
              ] as const
            ).map(([cle, nom]) => (
              <button key={cle} type="button" aria-pressed={tri === cle} onClick={() => setTri(cle)} data-tri={cle}>
                {nom}
              </button>
            ))}
          </div>
          {cartes.length ? (
            <div className="pm-mm-grille">
              {cartes.map((x) => (
                <button key={x.id} type="button" onClick={() => voir(x.id)} data-carte-mini={x.id} data-etat={x.etat}>
                  <span className="decor" style={{ backgroundImage: `url(${decorDuMini(x.id)})` }}>
                    {x.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={x.image} alt="" loading="lazy" />
                    ) : null}
                    <i className={x.aMoi ? "a-moi" : ""}>{x.etat === "tourne" ? "On le filme" : x.etat === "rate" ? "Pas sorti" : x.aMoi ? "À toi" : enCredits(PRIX_EMOTICONE)}</i>
                  </span>
                  <strong>{x.nom}</strong>
                  <small>{x.geste}</small>
                </button>
              ))}
            </div>
          ) : (
            <p className="pm-mm-vide">{mots.length ? "Aucun Mini-moi ne correspond. Essaie un autre mot." : tri === "miens" ? "Tu n’en as pas encore. Crée le tien, ou prends celui d’un autre." : "Pas encore de Mini-moi ici. Le tien peut être le premier."}</p>
          )}
        </>
      ) : (
        <p className="pm-mm-vide" data-catalogue-vide>
          Tu choisis le personnage et son geste. On le filme avec ta tête, et il est à toi. Le tout premier peut être le tien.
        </p>
      )}
    </>
  );
}

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<(Partial<Reponse> & { erreur?: undefined }) | undefined>;
type Accord = "majeur" | "parent";
/** ⚖️ Son âge, et « tout de suite », avant de payer. */
function AvantDePayer({ phrase, change }: { phrase: string; change: (accord: Accord | null) => void }) {
  const [age, setAge] = useState<Accord | null>(null);
  const [parent, setParent] = useState(false);
  const [renonce, setRenonce] = useState(false);
  const dire = (a: Accord | null, p: boolean, r: boolean) => {
    setAge(a);
    setParent(p);
    setRenonce(r);
    change(r && (a === "majeur" || (a === "parent" && p)) ? a : null);
  };
  return (
    <>
      <div className="pm-publics" role="group" aria-label="Ton âge" style={{ marginTop: 14 }}>
        <button type="button" aria-pressed={age === "majeur"} onClick={() => dire("majeur", parent, renonce)} data-accord="majeur">
          18 ans ou plus
        </button>
        <button type="button" aria-pressed={age === "parent"} onClick={() => dire("parent", parent, renonce)} data-accord="parent">
          15 à 17 ans
        </button>
      </div>
      {age === "parent" ? (
        <label className="pm-case">
          <input type="checkbox" checked={parent} onChange={(e) => dire(age, e.target.checked, renonce)} data-un-parent />
          <span>Un de mes parents est d’accord pour cet achat.</span>
        </label>
      ) : null}
      <label className="pm-case">
        <input type="checkbox" checked={renonce} onChange={(e) => dire(age, parent, e.target.checked)} data-renonce />
        <span>{phrase}</span>
      </label>
    </>
  );
}

/** ✍️ Qui c'est, ce qu'il fait ; on vérifie ; il paie. */
function Creer({ tout, appel, fait }: { tout: CataloguePublic; appel: Appel; fait: (id: string) => void }) {
  const [depart] = useState(() => relire(MON_IDEE).split("\n"));
  const [qui, setQui] = useState(depart[0] ?? "");
  const [geste, setGeste] = useState(depart[1] ?? "");
  /** vérifiée : c'est exactement elle qui sera payée */
  const [idee, setIdee] = useState<{ id: string; double: string } | null>(null);
  const [accord, setAccord] = useState<Accord | null>(null);
  const ecrire = (q: string, g: string) => {
    setQui(q);
    setGeste(g);
    setIdee(null);
    setAccord(null);
    garder(MON_IDEE, `${q}\n${g}`);
  };
  if (tout.complet || (!tout.offert && !tout.vente))
    return (
      <>
        <h1 style={{ marginTop: "24dvh" }}>{tout.complet ? "Le studio est plein aujourd’hui" : "Bientôt"}</h1>
        <p className="pm-sous">{tout.complet ? "Reviens demain : on en filme quelques-uns chaque jour." : "Le paiement n’est pas encore ouvert."}</p>
      </>
    );
  return (
    <form
      className="pm-mm-creer"
      onSubmit={(e) => {
        e.preventDefault();
        if (!idee) return void appel("verifier", { qui, geste }, "On regarde ton idée…").then((r) => r?.idee && setIdee({ id: r.idee, double: r.double ?? "" }));
        void appel("creer", { idee: idee.id, accord, renonce: Boolean(accord) }, tout.offert ? "Il se prépare…" : "On ouvre la page de paiement…").then((r) => {
          if (r?.url) return window.location.assign(r.url);
          if (!r?.id) return;
          garder(MON_IDEE, "");
          fait(r.id);
        });
      }}
    >
      <label className="pm-l" htmlFor="mm-qui">
        Qui est-ce ?
      </label>
      <input id="mm-qui" className="pm-champ" maxLength={QUI_MAX} value={qui} onChange={(e) => ecrire(e.target.value, geste)} placeholder="Un pirate, une astronaute…" autoComplete="off" />
      <label className="pm-l" htmlFor="mm-geste">
        Ce qu’il fait quand on l’envoie
      </label>
      <textarea id="mm-geste" className="pm-champ" rows={2} maxLength={GESTE_MAX} value={geste} onChange={(e) => ecrire(qui, e.target.value)} placeholder="Il surgit, et il…" />
      {idee ? (
        <>
          <p className="pm-mm-avis" role="status" data-idee={idee.double ? "double" : "libre"}>
            <strong>{idee.double ? "Ce geste existe déjà" : "Personne ne fait encore ça"}</strong>
            {idee.double ? `${idee.double} le fait déjà. Tu peux le garder pour toi, mais pas le rendre public.` : "Les autres auront envie de l’avoir."}
          </p>
          {tout.offert ? null : <AvantDePayer phrase="Je le veux tout de suite : je perds donc mon délai de 14 jours pour changer d’avis. Une fois lancé, il n’est plus remboursé." change={setAccord} />}
        </>
      ) : (
        <>
          <div className="pm-phrases">
            {IDEES_MINI_MOI.map(([q, g]) => (
              <button key={q} type="button" onClick={() => ecrire(q, g)} data-une-idee>
                {q} : {g[0].toLowerCase() + g.slice(1)}
              </button>
            ))}
          </div>
          <p className="pm-sous">Pas de vraie personne ni de personnage connu : on vérifie avant que tu paies.</p>
        </>
      )}
      <div className="pm-pousse" />
      <button type="submit" className="pm-btn" disabled={idee ? !tout.offert && !accord : qui.trim().length < 3 || geste.trim().length < 6} data-creer={idee ? "payer" : "verifier"}>
        {!idee ? `Continuer` : tout.offert ? "Le créer, offert" : `Payer ${PRIX} et le créer`}
      </button>
      <small className="pm-mm-petit">{idee && !tout.offert ? "S’il ne sort pas, tu es remboursé. Paiement par carte chez Stripe, TVA comprise." : tout.offert ? "" : `${PRIX}, une fois. Il est à toi pour toujours.`}</small>
    </form>
  );
}

/** 🌍 Juste moi, ou tout le monde. */
function Decider({ x, tout, appel, fait }: { x: CreePublic; tout: CataloguePublic; appel: Appel; fait: () => void }) {
  const peut = !x.double && tout.publier !== "non";
  const [tous, setTous] = useState(x.public || peut);
  const [naissance, setNaissance] = useState("");
  const decider = async () => {
    if (tous && tout.publier === "age") {
      const r = await appel("dire-age", { naissance }, "Un instant…");
      if (r?.catalogue?.publier !== "oui") return;
    }
    if (await appel("publier", { id: x.id, oui: tous }, "Un instant…")) fait();
  };
  return (
    <>
      <h1>{x.nom} est à toi</h1>
      <p className="pm-sous">Qui d’autre peut s’en servir ?</p>
      <div className="pm-mm-choix" role="group" aria-label="Qui peut s’en servir">
        <button type="button" aria-pressed={!tous} onClick={() => setTous(false)} data-public="non">
          <strong>Juste moi</strong>
          <span>{x.personnes ? "Plus personne ne peut le prendre. Ceux qui l’ont le gardent." : "Personne d’autre ne peut l’avoir."}</span>
        </button>
        <button type="button" aria-pressed={tous} disabled={!peut} onClick={() => setTous(true)} data-public="oui">
          <strong>Tout le monde</strong>
          <span>{x.double ? "Pas possible : ce geste existe déjà." : tout.publier === "non" ? "À partir de 18 ans." : "Les autres l’envoient avec ton visage, et il participe au concours."}</span>
          {peut ? (
            <>
              <span className="gain">
                <span>{PERSONNES_POUR_UN_FILM} personnes le prennent</span>
                <b>1 film offert</b>
              </span>
              <span className="gain">
                <span>Il gagne le concours</span>
                <b>{enEuros(CREDITS_DU_GAGNANT)} en crédits</b>
              </span>
            </>
          ) : null}
        </button>
      </div>
      {tous && tout.publier === "age" ? <DateNaissance change={setNaissance} /> : null}
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" disabled={tous && tout.publier === "age" && !naissance} onClick={() => void decider()} data-decider>
        {tous ? "Le rendre public" : "Le garder pour moi"}
      </button>
      <small className="pm-mm-petit">Tu pourras changer d’avis.</small>
    </>
  );
}

/** 🪙 Le prix, ses crédits ; s'il en manque, de quoi en acheter. */
function Prendre({ x, tete, tout, prendre, acheter, retour }: { x: CreePublic; tete: boolean; tout: CataloguePublic; prendre: () => Promise<void>; acheter: (credits: number, accord: Accord) => Promise<void>; retour: () => void }) {
  const prix = tete ? PRIX_AVEC_MA_TETE : PRIX_EMOTICONE;
  const assez = tout.credits >= prix;
  const packs = tout.premier ? [PREMIER_FILM, ...PACKS] : [...PACKS];
  const [credits, setCredits] = useState<number>(packs[0]);
  const [accord, setAccord] = useState<Accord | null>(null);
  const part = useRef(false);
  const unefois = (f: () => Promise<void>) => {
    if (part.current) return;
    part.current = true;
    void f().finally(() => (part.current = false));
  };
  return (
    <div style={{ display: "contents" }} data-prendre={assez ? "assez" : "manque"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={x.image} alt="" style={{ height: 180, objectFit: "contain", flex: "none" }} />
      <h1 style={{ marginTop: 10 }}>{tete ? `${x.nom}, avec ta tête` : x.nom}</h1>
      <p className="pm-sous">{tete ? "Le même geste, avec ton visage. On le filme pour toi, et il arrive dans tes émoticônes." : "Il arrive tout de suite dans tes émoticônes, pour toujours."}</p>
      <dl className="pm-mm-compte">
        <dt>Prix</dt>
        <dd>{enCredits(prix)}</dd>
        <dt>Tes crédits</dt>
        <dd data-mes-credits>{tout.credits}</dd>
      </dl>
      {assez ? (
        <>
          <div className="pm-pousse" />
          <button type="button" className="pm-btn" onClick={() => unefois(prendre)} data-le-prendre>
            Le prendre
          </button>
        </>
      ) : tout.vente ? (
        <>
          <div className="pm-publics" role="group" aria-label="Combien de crédits">
            {packs.map((n) => (
              <button key={n} type="button" aria-pressed={credits === n} onClick={() => setCredits(n)} data-pack={n}>
                {enEuros(n)}
                <br />
                <small>{enCredits(n)}</small>
              </button>
            ))}
          </div>
          <AvantDePayer phrase="Je les veux tout de suite : dès qu’un crédit sert, je perds mon délai de 14 jours pour changer d’avis, et il n’est plus remboursé." change={setAccord} />
          <div className="pm-pousse" />
          <button type="button" className="pm-btn" disabled={!accord} onClick={() => accord && unefois(() => acheter(credits, accord))} data-acheter>
            Payer {enEuros(credits)}
          </button>
          <small className="pm-mm-petit">Les crédits servent aussi pour vos films. Sans date limite.</small>
        </>
      ) : (
        <p className="pm-sous">Il te manque {enCredits(prix - tout.credits)}. Le paiement n’est pas encore ouvert.</p>
      )}
      <button type="button" className="pm-lien" onClick={retour}>
        Pas maintenant
      </button>
    </div>
  );
}

const STYLES_MINIS = `
.pm-mm-tete{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none}
.pm-mm-tete h1{text-align:left}
.pm-mm-concours{position:relative;flex:none;min-height:104px;margin-top:14px;border:0;border-radius:22px;overflow:hidden;padding:14px 130px 14px 18px;background:#7a1740;color:#fff;text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:center;gap:3px;font:700 15px/1.3 var(--pm-texte),sans-serif}
.pm-mm-concours strong{font-size:20px;line-height:1.15;font-weight:800}
.pm-mm-concours span{color:#ffe3ef}
.pm-mm-concours img{position:absolute;right:14px;top:8px;height:150px;max-width:110px;object-fit:contain;object-position:top}
.pm-mm-gagnant{display:flex;align-items:center;gap:10px;min-height:48px;margin-top:10px;padding:8px 16px;border:0;border-radius:18px;background:#2c1b3a;color:#fff;text-align:left;cursor:pointer;font:700 15px/1.3 var(--pm-texte),sans-serif;flex:none}
.pm-mm-gagnant svg{color:#ffd23f;flex:none}
.pm-mm-tris{display:flex;gap:8px;margin-top:12px;flex:none}
.pm-mm-tris button{min-height:44px;padding:0 15px;border:0;border-radius:999px;background:#2c1b3a;color:#fff;font:800 15px var(--pm-texte),sans-serif;cursor:pointer;white-space:nowrap}
.pm-mm-tris [aria-pressed=true]{background:#ffe27a;color:#1c1026}
.pm-mm-grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px;margin-top:14px}
.pm-mm-grille button{border:0;padding:0;background:none;color:#fff;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:3px;font:600 14px/1.3 var(--pm-texte),sans-serif;min-width:0}
.pm-mm-grille .decor{position:relative;display:block;width:100%;height:178px;border-radius:22px;overflow:hidden;margin-bottom:4px;background:#2c1b3a center/cover}
.pm-mm-grille .decor img{position:absolute;left:0;top:12px;width:100%;height:160px;object-fit:contain;filter:drop-shadow(0 4px 4px #0008)}
.pm-mm-grille .decor i{position:absolute;right:8px;top:8px;border-radius:999px;padding:4px 11px;background:#ffe27a;color:#1c1026;font:800 15px/1.4 var(--pm-texte),sans-serif}
.pm-mm-grille .decor i.a-moi{background:#160d1fd9;color:#fff}
.pm-mm-grille strong{font-size:17px;line-height:1.2;font-weight:800;overflow-wrap:anywhere}
.pm-mm-grille small{font-size:14px;color:#f0e2f5;overflow-wrap:anywhere}
.pm-mm-vide{margin:28px 0;font-size:18px;line-height:1.4;font-weight:700;text-align:center;text-wrap:balance}
.pm-mm-grand{position:relative;flex:none;height:330px;margin:0 0 16px;padding:0 0 22px;border:0;border-radius:26px;overflow:hidden;background:#2c1b3a center/cover;cursor:pointer;display:flex;align-items:flex-end;justify-content:center;filter:none}
.pm-mm-grand .pm-joue{filter:drop-shadow(0 6px 6px #0008)}
.pm-mm-geste{margin:12px 0 16px;font-size:19px;line-height:1.3;font-weight:800;text-align:center;text-wrap:balance;overflow-wrap:anywhere}
.pm-mm-prix{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left}
.pm-mm-creer{display:flex;flex-direction:column;flex:1}
.pm-mm-creer textarea.pm-champ{height:auto;padding:12px 14px;resize:none;line-height:1.35}
.pm-mm-avis{margin:16px 0 0;border-radius:18px;background:#2c1b3a;padding:14px 16px;line-height:1.4}
.pm-mm-avis strong{display:block;font-weight:800;font-size:17px}
.pm-mm-petit{display:block;margin-top:10px;font-size:14px;line-height:1.4;text-align:center;color:#dccfe6;text-wrap:balance}
.pm-mm-choix{display:flex;flex-direction:column;gap:12px;margin-top:20px}
.pm-mm-choix button{border:3px solid #4a3260;border-radius:22px;background:#2c1b3a;color:#fff;cursor:pointer;padding:14px 16px;text-align:left;display:flex;flex-direction:column;gap:6px;font:600 16px/1.35 var(--pm-texte),sans-serif}
.pm-mm-choix button[aria-pressed=true]{border-color:#ffe27a}
.pm-mm-choix button:disabled{opacity:.6;cursor:default}
.pm-mm-choix strong{font-size:19px;font-weight:800}
.pm-mm-choix .gain{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #ffffff24;padding-top:8px}
.pm-mm-choix .gain b{color:#ffe27a;font-weight:800;text-align:right}
.pm-mm-compte{display:grid;grid-template-columns:1fr auto;margin:14px 0;font-size:17px;font-weight:700}
.pm-mm-compte dt,.pm-mm-compte dd{margin:0;padding:10px 0;border-bottom:1px solid #ffffff2e}
.pm-mm-compte dd{color:#ffe27a;text-align:right}
.pm-mm-tourne{flex:1;display:flex;flex-direction:column;padding-top:22dvh}
.pm-mm-tourne>i{align-self:center;width:54px;height:54px;margin-bottom:22px;border-radius:50%;border:5px solid #ffffff2e;border-top-color:#ffe27a;animation:pm-mm-tour 1s linear infinite}
@keyframes pm-mm-tour{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.pm-mm-tourne>i{animation:none}}
`;
