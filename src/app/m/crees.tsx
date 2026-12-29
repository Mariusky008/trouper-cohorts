"use client";

/**
 * 🎨 L'ONGLET « MINI-MOI » (`docs/univers/onglet-mini-moi.md`, maquette https://claude.ai/artifact/Fcgf12Cu5fMvdfEuhy6ypG) : le catalogue et
 * le concours du mois, créer le sien, décider qui s'en sert, prendre celui d'un autre. Les émoticônes d'une conversation : `emoticones.tsx`.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { AmiPublic } from "@/lib/direct/mini-clikme";
import { CREDITS_DU_GAGNANT, GESTE_MAX, IDEES_GESTE, IDEES_QUI, PERSONNES_POUR_UN_FILM, PRIX_AVEC_MA_TETE, PRIX_CREATION, PRIX_EMOTICONE, QUI_MAX, type CataloguePublic, type CreePublic, type IdeeRefusee } from "@/lib/direct/mini-crees";
import { enCredits, enCreditsEtEuros } from "@/lib/direct/mini-film";
import { AvoirDesCredits } from "./[jeton]/credits";
import { AvecGeste } from "./[jeton]/moi-vivant";
import { CarteEnMain } from "./attraper";
import { appelMini } from "./appel";
import { DateNaissance } from "./date-naissance";
import { EcranMini, Trace } from "./ecrans";
import { Tete } from "./messagerie";
import { EnCoulisses, LeverDeRideau, LuiSurScene, Theatre, jamaisVu, lumiereDe, type SurScene } from "./theatre";

const DECORS = ["pont", "rue", "theatre", "ville", "soleil", "plage", "toit", "tokyo"] as const;
/** Chacun garde toujours le même décor. */
const decorDuMini = (id: string) => `/mini/mondes/${DECORS[parseInt(id.slice(0, 6), 16) % DECORS.length]}-petit.webp`;
const sansAccents = (t: string) => t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/** (dans cet onglet du navigateur : la page de paiement s'ouvre à la place de l'appli) */
const MON_IDEE = "pm-mon-idee";
/** `id` : elle est vérifiée, c'est exactement elle qui sera payée ; `double` : le nom de celui qui fait déjà ce geste. */
type MonIdee = { qui: string; geste: string; id?: string; double?: string; /** ce qui s'affichera de lui, s'il a écrit long */ nom?: string; court?: string };
const garder = (cle: string, v: string) => {
  try {
    if (v) window.sessionStorage.setItem(cle, v);
    else window.sessionStorage.removeItem(cle);
  } catch {
    /* (sans mémoire : il retrouvera son chemin) */
  }
};
const sonIdee = (): MonIdee => {
  try {
    const x = JSON.parse(window.sessionStorage.getItem(MON_IDEE) ?? "null") as MonIdee | null;
    if (typeof x?.qui === "string" && typeof x.geste === "string") return x;
  } catch {
    /* (rien de lisible : il l'écrit) */
  }
  return { qui: "", geste: "" };
};

type Vue = { quoi: "catalogue" } | { quoi: "mini"; id: string } | { quoi: "creer" } | { quoi: "decider"; id: string } | { quoi: "prendre"; id: string; tete: boolean } | { quoi: "a-moi"; id: string } | { quoi: "a-qui"; id: string };
type Reponse = { catalogue: CataloguePublic; miens: CreePublic[]; id: string; idee: string; double: string; nom: string; court: string; refus: IdeeRefusee };

export function OngletMinis({ jeton, moi, nav, amis, depart, envoyer }: { jeton: string; moi: SurScene; nav: ReactNode; amis: AmiPublic[]; /** celui qu'une notification, ou une conversation, montre ; `creer` : il revient d'acheter ses crédits */ depart?: string; /** 💬 il part dans cette conversation */ envoyer: (ami: string, id: string) => void }) {
  const [tout, setTout] = useState<CataloguePublic | null>(null);
  const [vue, setVue] = useState<Vue>(depart === "creer" ? { quoi: "creer" } : depart ? { quoi: "mini", id: depart } : { quoi: "catalogue" });
  /** 🪙 l'écran « Avoir des crédits » ; `pour` : où il revient après la page de paiement */
  const [enAvoir, setEnAvoir] = useState<{ ilFaut: number; pour: string } | null>(null);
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

  const ecran = (dedans: ReactNode, o: { titre?: string; retour?: () => void; sansMenu?: boolean; plein?: boolean } = {}) => (
    <EcranMini nav={o.sansMenu ? undefined : nav} titre={o.titre ? <span>{o.titre}</span> : undefined} retour={o.retour} plein={o.plein} erreur={erreur} attente={attente}>
      <style>{STYLES_MINIS}</style>
      {dedans}
    </EcranMini>
  );
  if (!tout) return ecran(erreur ? null : <p className="pm-sous" role="status" style={{ marginTop: "30dvh" }}>Ils arrivent…</p>);

  if (enAvoir)
    return (
      <EcranMini>
        <AvoirDesCredits jeton={jeton} credits={{ solde: tout.credits, abonnement: tout.abonnement }} ilFaut={enAvoir.ilFaut} pour={enAvoir.pour} retour={() => setEnAvoir(null)} recu={(x) => setTout({ ...tout, credits: x.solde, abonnement: x.abonnement })} />
      </EcranMini>
    );

  const { concours } = tout;
  const x = "id" in vue ? (tout.miens.find((y) => y.id === vue.id) ?? tout.minis.find((y) => y.id === vue.id)) : undefined;
  const envoi = (id: string) => (amis.length === 1 ? envoyer(amis[0].id, id) : aller({ quoi: "a-qui", id }));
  const boutonEnvoyer = (id: string) =>
    amis.length ? (
      <button type="button" className="pm-btn" onClick={() => envoi(id)} data-envoyer-mini>
        {amis.length === 1 ? `L’envoyer à ${amis[0].prenom}` : "L’envoyer à un ami"}
      </button>
    ) : null;

  if (vue.quoi === "creer") return <Creer tout={tout} moi={moi} appel={appel} enAvoir={() => setEnAvoir({ ilFaut: PRIX_CREATION, pour: "creer-mini" })} fait={(id) => aller({ quoi: "mini", id })} ecran={ecran} retour={auCatalogue} />;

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
        enAvoir={() => setEnAvoir({ ilFaut: tete ? PRIX_AVEC_MA_TETE : PRIX_EMOTICONE, pour: `mini-${x.id}` })}
      />,
      { retour: () => aller({ quoi: "mini", id: x.id }), sansMenu: true },
    );
  }

  if (x) {
    // (le rideau s'ouvre une fois ; c'est noté quand on quitte sa page)
    const enScene = (x.aMoi === "cree" || x.aMoi === "tete") && x.etat === "pret" && jamaisVu(x.id);
    if (x.etat === "tourne")
      return ecran(<EnCoulisses x={x} moi={moi} voir={auCatalogue} />, { retour: auCatalogue, plein: true });
    if (x.etat === "rate")
      return ecran(
        <div data-mini-rate={x.id} style={{ display: "contents" }}>
          <h1 style={{ marginTop: "24dvh" }}>Il n’est pas sorti</h1>
          <p className="pm-sous">On a essayé trois fois : {x.nom}. {x.rendu === "credits" ? "Tes crédits te sont rendus." : x.rendu ? "Tu es remboursé." : "Rien n’a été payé."}</p>
          <div className="pm-pousse" />
          <button type="button" className="pm-btn" onClick={() => aller(x.aMoi === "tete" ? { quoi: "catalogue" } : { quoi: "creer" })}>
            {x.aMoi === "tete" ? "Voir le catalogue" : "Essayer une autre idée"}
          </button>
        </div>,
        { retour: auCatalogue },
      );
    return ecran(
      <div style={{ display: "contents" }} data-fiche={x.id}>
        {enScene ? <LeverDeRideau x={x} /> : <EnGrand x={x} />}
        <h1 style={enScene ? { marginTop: 16 } : undefined}>{x.nom}</h1>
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
            <span>En émoticône</span>
            <span>{enCreditsEtEuros(PRIX_EMOTICONE)}</span>
          </button>
        ) : null}
        {x.aMoi === "" || x.aMoi === "pris" ? (
          <button type="button" className="pm-btn b pm-mm-prix" style={{ marginTop: 10 }} disabled={tout.complet} onClick={() => aller({ quoi: "prendre", id: x.id, tete: true })} data-avec-ma-tete>
            <span>Avec ma tête</span>
            <span>{tout.complet ? "Demain" : enCreditsEtEuros(PRIX_AVEC_MA_TETE)}</span>
          </button>
        ) : null}
        {x.concourt && (x.aMoi === "" || x.aMoi === "pris") ? (
          <button type="button" className="pm-lien" aria-pressed={x.vote} disabled={x.vote} onClick={() => void appel("voter", { id: x.id })} data-voter>
            {x.vote ? "Tu as voté pour ce Mini-moi" : `Voter pour lui au concours ${concours.mois}`}
          </button>
        ) : null}
        {x.aMoi === "" || x.aMoi === "pris" ? <Signaler faire={() => appel("signaler", { id: x.id })} /> : null}
      </div>,
      { retour: auCatalogue, plein: enScene },
    );
  }

  return ecran(<Catalogue tout={tout} creer={() => aller({ quoi: "creer" })} voir={(id) => aller({ quoi: "mini", id })} />);
}

const combien = (n: number) => (n ? `${n} personne${n > 1 ? "s" : ""} l’${n > 1 ? "ont" : "a"} pris.` : "Personne ne l’a encore pris.");

/** Il fait son geste, une fois ; le toucher le rejoue. */
function EnGrand({ x }: { x: CreePublic }) {
  const [tour, setTour] = useState(0);
  const [joue, setJoue] = useState(true);
  const [carte] = useState(() => (x.attrape ? new CarteEnMain() : undefined));
  return (
    <button type="button" className="pm-mm-grand" style={{ backgroundImage: `url(${decorDuMini(x.id)})` }} onClick={() => (setTour((n) => n + 1), setJoue(true))} aria-label={`${x.nom}. ${x.geste} Revoir`} data-en-grand={joue ? "joue" : "fini"}>
      <AvecGeste hauteur={250} geste={{ cle: `${x.id}-${tour}`, clip: x.clip, image: x.image, miroir: false, carte, place: 292, tient: 700, fini: () => setJoue(false) }}>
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
/** La place qui reste, dite seulement quand elle va manquer. */
const Reste = ({ n }: { n: number }) => (n <= 40 ? <small className="pm-mm-petit" style={{ margin: 0 }} role="status">{n > 0 ? `Encore ${n} lettre${n > 1 ? "s" : ""}` : "C’est plein"}</small> : null);
/** Ce qu'on peut dire de lui : « le bouton », ce qui le montre dans son texte, ce que le bouton écrit. */
const LOOK: [string, RegExp, string][] = [
  ["Ses cheveux", /cheveu|coiff|crini|chauve|mèche|tresse|chignon/i, "cheveux "],
  ["Ses habits", /veste|cape|robe|pull|costume|combinaison|habi|manteau|shirt|pantalon|kimono|armure|tablier|jupe|short/i, "habits "],
  ["Ses chaussures", /chaussure|basket|botte|sandale|patin|sabot|talon/i, "chaussures "],
  ["Son accessoire", /couronne|chapeau|lunette|guitare|baguette|casque|masque|parapluie|micro|toque|cache-œil|gants|sac(?![a-z])|avec un/i, "avec "],
];
const DITS = ["Je deviens qui ?", "Ah, je commence à me voir !", "Oh, ça me va bien !", "Quelle allure !", "Là, je suis une star !"];
/** Ce qui bloque, barré dans ses mots à lui. */
function Barre({ texte, mots }: { texte: string; mots: string[] }) {
  const motif = mots.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  if (!motif) return <>{texte}</>;
  return <>{texte.split(new RegExp(`(${motif})`, "gi")).map((m, k) => (k % 2 ? <mark key={k}>{m}</mark> : m))}</>;
}
type Ecran = (dedans: ReactNode, o?: { titre?: string; retour?: () => void; sansMenu?: boolean; plein?: boolean }) => ReactNode;

/** ✍️ Sur la scène : qui il devient, ce qu'il fait ; on vérifie ; il le prend, avec ses crédits. */
function Creer({ tout, moi, appel, enAvoir, fait, ecran, retour }: { tout: CataloguePublic; moi: SurScene; appel: Appel; enAvoir: () => void; fait: (id: string) => void; ecran: Ecran; retour: () => void }) {
  const [idee, setIdee] = useState(sonIdee);
  const [auGeste, setAuGeste] = useState(false);
  const [refus, setRefus] = useState<IdeeRefusee | null>(null);
  const [souffle, setSouffle] = useState(0);
  const champ = useRef<HTMLTextAreaElement>(null);
  const { qui, geste } = idee;
  const noter = (x: MonIdee) => {
    setIdee(x);
    garder(MON_IDEE, JSON.stringify(x));
  };
  const ecrire = (q: string, g: string) => noter({ qui: q, geste: g });
  const assez = tout.offert || tout.credits >= PRIX_CREATION;
  const lumiere = lumiereDe(`${qui} ${geste}`);
  if (tout.complet || (!assez && !tout.vente))
    return ecran(
      <>
        <h1 style={{ marginTop: "24dvh" }}>{tout.complet ? "Le studio est plein aujourd’hui" : "Bientôt"}</h1>
        <p className="pm-sous">{tout.complet ? "Reviens demain : on en filme quelques-uns chaque jour." : "Le paiement n’est pas encore ouvert."}</p>
      </>,
      { retour, sansMenu: true },
    );
  const verifier = (q: string, g: string) =>
    void appel("verifier", { qui: q, geste: g }, "On regarde ton idée…").then((r) => {
      setRefus(r?.refus ?? null);
      if (r?.idee) noter({ qui: q, geste: g, id: r.idee, double: r.double ?? "", nom: r.nom, court: r.court });
    });
  const scene = (bulle: string, bas: ReactNode, arriere: () => void) =>
    ecran(
      <>
        <Theatre lumiere={lumiere} bulle={bulle}>
          <LuiSurScene moi={moi} />
        </Theatre>
        <div className="pm-th-bas">{bas}</div>
      </>,
      { retour: arriere, sansMenu: true, plein: true },
    );

  if (refus)
    return scene(
      "Aïe, lui, il est déjà pris !",
      <div style={{ display: "contents" }} data-refus>
        <p className="ecrit">
          <Barre texte={`${qui}. ${geste}`} mots={refus.mots} />
        </p>
        <p className="pm-sous">{refus.pourquoi} Le reste de ton idée est à toi :</p>
        <p className="proposee">
          {refus.qui}
          <small>{refus.geste}</small>
        </p>
        <button
          type="button"
          className="pm-btn"
          onClick={() => {
            ecrire(refus.qui, refus.geste);
            verifier(refus.qui, refus.geste);
          }}
          data-prendre-idee
        >
          Prendre cette idée
        </button>
        <button type="button" className="pm-btn b" onClick={() => (setRefus(null), setAuGeste(false))} data-changer-mots>
          Changer mes mots
        </button>
      </div>,
      () => setRefus(null),
    );

  if (idee.id)
    return scene(
      idee.double ? "Quelqu’un le fait déjà…" : "Personne ne fait encore ça !",
      <div style={{ display: "contents" }} data-idee={idee.double ? "double" : "libre"}>
        <h1>Prêt à entrer en scène ?</h1>
        <div className="pm-th-billet">
          <b>
            {idee.nom || qui}
            <small>{idee.court || geste}</small>
          </b>
          <strong>
            {tout.offert ? 0 : PRIX_CREATION}
            <small>crédits</small>
          </strong>
        </div>
        {idee.double ? <p className="pm-sous">{idee.double} fait déjà ce geste. Tu peux le garder pour toi, mais pas le rendre public.</p> : null}
        <button
          type="button"
          className="pm-btn"
          onClick={() => {
            if (!assez) return enAvoir();
            void appel("creer", { idee: idee.id }, "Le rideau se ferme…").then((r) => {
              if (!r?.id) return;
              garder(MON_IDEE, "");
              fait(r.id);
            });
          }}
          data-creer={assez ? "payer" : "en-avoir"}
        >
          {tout.offert ? "Le créer, offert" : assez ? `Le créer pour ${enCredits(PRIX_CREATION)}` : "Avoir des crédits"}
        </button>
        <small className="pm-mm-petit" style={{ margin: 0 }}>
          {tout.offert ? "" : <>{enCreditsEtEuros(PRIX_CREATION)}, une fois. Tu as {enCredits(tout.credits)}. S’il ne sort pas, tes crédits te sont rendus.</>}
        </small>
      </div>,
      () => (ecrire(qui, geste), setAuGeste(true)),
    );

  if (auGeste)
    return scene(
      "Et je fais quoi quand on m’envoie ?",
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          verifier(qui, geste);
        }}
      >
        <textarea id="mm-geste" className="pm-champ" aria-label="Ce qu’il fait quand on l’envoie" maxLength={GESTE_MAX} value={geste} onChange={(e) => ecrire(qui, e.target.value)} placeholder="Il surgit, et il…" />
        <Reste n={GESTE_MAX - geste.length} />
        <div className="pm-th-puces">
          {IDEES_GESTE.map(([nom, g]) => (
            <button key={nom} type="button" className={geste === g ? "oui" : ""} onClick={() => ecrire(qui, g)} data-un-geste>
              {nom}
            </button>
          ))}
        </div>
        <button type="submit" className="pm-btn" disabled={geste.trim().length < 6} data-creer="verifier">
          Montrer mon idée
        </button>
        <small className="pm-mm-petit" style={{ margin: 0 }}>On la vérifie avant que tu paies.</small>
      </form>,
      () => setAuGeste(false),
    );

  const dits = LOOK.filter(([, motif]) => motif.test(qui)).length;
  return scene(
    DITS[dits],
    <form
      style={{ display: "contents" }}
      onSubmit={(e) => {
        e.preventDefault();
        setAuGeste(true);
      }}
    >
      <textarea ref={champ} id="mm-qui" className="pm-champ" aria-label="Je deviens qui ?" maxLength={QUI_MAX} value={qui} onChange={(e) => ecrire(e.target.value, geste)} placeholder="Un pirate de l’espace, une star du disco…" />
      <Reste n={QUI_MAX - qui.length} />
      <div className="pm-th-puces">
        {LOOK.map(([nom, motif, debut]) => (
          <button
            key={nom}
            type="button"
            className={motif.test(qui) ? "oui" : ""}
            onClick={() => {
              if (!motif.test(qui)) ecrire((qui.trim() ? `${qui.trim().replace(/[,.]$/, "")}, ${debut}` : debut[0].toUpperCase() + debut.slice(1)).slice(0, QUI_MAX), geste);
              champ.current?.focus();
            }}
            data-look={motif.test(qui) ? "dit" : "a-dire"}
          >
            {nom}
          </button>
        ))}
      </div>
      <button type="submit" className="pm-btn" disabled={qui.trim().length < 3} data-ensuite>
        Ensuite, son geste
      </button>
      <button type="button" className="pm-lien" style={{ margin: 0 }} onClick={() => (ecrire(IDEES_QUI[souffle % IDEES_QUI.length], geste), setSouffle(souffle + 1))} data-souffler>
        Souffle-moi une idée
      </button>
    </form>,
    retour,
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
                <b>{enCreditsEtEuros(CREDITS_DU_GAGNANT)}</b>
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

/** 🪙 Le prix, ses crédits. */
const Compte = ({ prix, solde }: { prix: number; solde: number }) => (
  <dl className="pm-mm-compte">
    <dt>Prix</dt>
    <dd>{enCreditsEtEuros(prix)}</dd>
    <dt>Tes crédits</dt>
    <dd data-mes-credits>{solde}</dd>
  </dl>
);
/** Celui d'un autre ; s'il lui manque des crédits, de quoi en avoir. */
function Prendre({ x, tete, tout, prendre, enAvoir, retour }: { x: CreePublic; tete: boolean; tout: CataloguePublic; prendre: () => Promise<void>; enAvoir: () => void; retour: () => void }) {
  const prix = tete ? PRIX_AVEC_MA_TETE : PRIX_EMOTICONE;
  const assez = tout.credits >= prix;
  const part = useRef(false);
  return (
    <div style={{ display: "contents" }} data-prendre={assez ? "assez" : "manque"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={x.image} alt="" style={{ height: 180, objectFit: "contain", flex: "none" }} />
      <h1 style={{ marginTop: 10 }}>{tete ? `${x.nom}, avec ta tête` : x.nom}</h1>
      <p className="pm-sous">{tete ? "Le même geste, avec ton visage. On le filme pour toi, et il arrive dans tes émoticônes." : "Il arrive tout de suite dans tes émoticônes, pour toujours."}</p>
      <Compte prix={prix} solde={tout.credits} />
      <div className="pm-pousse" />
      {assez ? (
        <button
          type="button"
          className="pm-btn"
          onClick={() => {
            if (part.current) return;
            part.current = true;
            void prendre().finally(() => (part.current = false));
          }}
          data-le-prendre
        >
          Le prendre
        </button>
      ) : tout.vente ? (
        <button type="button" className="pm-btn" onClick={enAvoir} data-en-avoir>
          Avoir des crédits
        </button>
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
`;
