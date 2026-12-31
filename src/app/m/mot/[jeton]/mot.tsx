"use client";

/**
 * 💌 L'AMI OUVRE LE LIEN (`docs/univers/album.md` § 12 et § 16) : le Mini-moi est là, dans son décor, et dit son message. Il lui répond en
 * bas, dit une fois son prénom et son mois de naissance, et c'est parti. Sans compte ; son téléphone garde la clé de la conversation :
 * le même lien la rouvre. À côté du Mini-moi, une place libre : la sienne.
 */
import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";
import { deQui, type CarnetPublic } from "@/lib/direct/mini-clikme";
import { PHRASE, REPONSE, REPONSE_MAX, type LettrePublique, type SuitePublique } from "@/lib/direct/mini-lettres";
import { dansSonDecor, fondDuMonde, fondDuRole } from "@/lib/direct/mini-monde";
import { ligneDeLettre, useAttentions } from "../../attentions/carte";
import { SceneMoi } from "../../[jeton]/moi-vivant";
import { appelMini } from "../../appel";
import { DateNaissance } from "../../date-naissance";
import { DEVENIR_AMIS, EcranMini, ajouterEnRoute, cleDuMot, garderIci, lireIci, miniDuTelephone } from "../../ecrans";
import { useGestesDeLaLettre } from "../../gestes";
import { useArrivee } from "../../notif";
import { usePieces, type Depot } from "../../pieces";
import { LignePrevenir } from "../../previens";
import { PlaceLibre, PrendreMaPlace } from "../../place-libre";
import { BoutonCiel, ChoisirCiel, FilmADeux, LigneDuCiel, StylesDuMonde, useMonde } from "../../monde";
import { minutesVideo } from "@/lib/direct/mini-videos";
import { Matin } from "../../matin/matin";
import { Sons } from "../../matin/sons";
import { CadreVideo, LeMoment } from "../../videos";
import { Barre, Bulle, EcranFil, Points, Tete, enBref, type Choix } from "../../messagerie";

/** Ce téléphone, sans rien dire de lui : de quoi le bloquer. */
const appareil = () => {
  const deja = lireIci("clikme-appareil");
  if (deja) return deja;
  const neuf = crypto.randomUUID();
  garderIci("clikme-appareil", neuf);
  return neuf;
};

type Vue = "scene" | "qui" | "adulte" | "suite" | "effacee" | "signalee" | "jeune" | "finie";
const FIN: Partial<Record<Vue, [titre: string, dit: string]>> = {
  effacee: ["C’est effacé", "Oublié. Je n’ai rien vu."],
  signalee: ["Merci, on regarde", "D’accord. Je m’en vais."],
  jeune: ["Ici, c’est à partir de 15 ans", "Reviens me voir plus tard !"],
  finie: ["Cette conversation est finie", "On s’est tout dit !"],
};
export function UnMot({ jeton, lettre: x }: { jeton: string; lettre: LettrePublique | null }) {
  const [vue, setVue] = useState<Vue>("scene");
  const [cle, setCle] = useState("");
  const [aMini, setAMini] = useState("");
  /** son Mini-moi à lui, s'il en a déjà un : il s'assoit à côté */
  const [sien, setSien] = useState("");
  const [f, setF] = useState({ texte: "", prenom: "", naissance: "" });
  const [suite, setSuite] = useState<SuitePublique | null>(null);
  const [attente, setAttente] = useState("");
  const [erreur, setErreur] = useState("");
  /** « Prendre ma place » est ouvert */
  const [place, setPlace] = useState(false);
  /** 🌅 sa surprise se joue (`n` : combien de fois il l'a vue) */
  const [ouverte, setOuverte] = useState(false);
  const [tours, setTours] = useState(0);
  const gestes = useGestesDeLaLettre(suite?.lue ? suite.mots : null, x?.prenom ?? "");
  const { vite } = gestes;

  const relire = useCallback(
    async (avec: string) => {
      const r = await appelMini<{ suite: SuitePublique }>({ action: "suite-lettre", lettre: jeton, cle: avec });
      if (r.erreur === undefined) return void (r.suite && setSuite(r.suite));
      if (r.statut === 410) setVue("finie");
    },
    [jeton],
  );
  useEffect(() => {
    const t = window.setTimeout(() => {
      const mini = miniDuTelephone();
      setAMini(mini);
      if (mini) void appelMini<{ carnet: CarnetPublic }>({ jeton: mini, action: "etat" }).then((r) => r.erreur === undefined && setSien((r.carnet?.roles.find((y) => y.cle === r.carnet?.role) ?? r.carnet?.roles[0])?.image ?? ""));
      const gardee = lireIci(cleDuMot(jeton));
      if (!gardee) return;
      setCle(gardee);
      setVue("suite");
      // (🔗 il crée son Mini-moi plus tard, même sans repasser par ici : elle l'y attendra)
      if (x) ajouterEnRoute({ lettre: jeton, cle: gardee, prenom: x.prenom });
      void relire(gardee);
    }, 0);
    return () => window.clearTimeout(t);
  }, [jeton, relire, x]);
  const suit = vue === "suite" && cle && !suite?.amis;
  useEffect(() => {
    if (!suit) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void relire(cle), vite ? 5_000 : 15_000);
    return () => window.clearInterval(t);
  }, [suit, cle, relire, vite]);

  useArrivee((y) => void (y.mini === "nouveau" && suit && relire(cle)));

  const agir = async (action: string, plus: Record<string, unknown>, mot = "") => {
    setErreur("");
    setAttente(mot);
    const r = await appelMini<{ cle: string; adulte: boolean; suite: SuitePublique; depot: Depot }>({ action, lettre: jeton, ...plus });
    setAttente("");
    if (r.erreur !== undefined && r.statut !== 403) setErreur(r.erreur);
    return r;
  };
  const envoyer = async (confirme = false) => {
    const r = await agir("repondre-lettre", { ...f, appareil: appareil(), jeton: miniDuTelephone(), confirme }, "Il emporte ta réponse…");
    if (r.erreur !== undefined) return void (r.statut === 403 && setVue("jeune"));
    if (r.adulte) return setVue("adulte");
    if (!r.cle) return;
    garderIci(cleDuMot(jeton), r.cle);
    if (x) ajouterEnRoute({ lettre: jeton, cle: r.cle, prenom: x.prenom });
    setCle(r.cle);
    setSuite({ lui: null, texte: f.texte, lue: false, amis: false, propose: false, mots: [], fichiers: "non", monde: null, ciel: false, prenom: f.prenom, cadeau: "" });
    setVue("suite");
  };

  const recu = (r: Awaited<ReturnType<typeof agir>>) => {
    if (r.erreur !== undefined) return false;
    if (r.suite) setSuite(r.suite);
    return true;
  };
  const monde = useMonde(suite?.lue ? { monde: suite.monde, jour: null } : null);
  // (🎭 comme il se montre maintenant ; au départ, comme sur sa lettre)
  const lui = suite?.lui ?? (x ? { role: x.role, image: x.image } : null);
  const pieces = usePieces({
    moi: sien ? { role: "normal", image: sien } : null,
    lui,
    gauche: "lui",
    nom: x?.prenom ?? "",
    fichiers: suite?.fichiers ?? "non",
    // (ses scènes à lui viennent une fois amis, avec son Mini-moi)
    jouer: false,
    plus: suite?.ciel ? [{ cle: "attention", nom: "Une attention", trace: "bisou", faire: () => monde.vers("attention") }] : undefined,
    envoyer: async (piece) => recu(await agir("piece", { cle, piece })),
    ouDeposer: async (type) => {
      const r = await agir("ou-deposer", { cle, type });
      return r.erreur === undefined ? (r.depot ?? null) : null;
    },
    retirer: async (message) => recu(await agir("retirer-piece", { cle, message })),
  });
  const attentions = useAttentions({
    fil: { fichiers: suite?.fichiers ?? "non", pluie: false },
    prenom: x?.prenom ?? "",
    moi: sien,
    lui: lui?.image ?? "",
    ici: fondDuMonde(dansSonDecor(monde.la, x?.fond)?.fond)?.cle ?? fondDuRole(lui?.role ?? "normal"),
    envoyer: async (envoi) => {
      const ok = recu(await agir("attention", { cle, envoi }));
      if (ok) monde.fermer();
      return ok;
    },
    vivre: async (message, oui) => recu(await agir("vivre-attention", { cle, message, oui })),
    annuler: (message) => void agir("retirer-piece", { cle, message }).then(recu),
  });

  if (!x || (x.etat === "fermee" && vue === "scene"))
    return (
      <EcranMini plein decor="ange">
        <h1 style={{ marginTop: 120 }} data-plus-la>
          Ce lien a déjà servi.
        </h1>
        <p className="pm-sous" style={{ marginBottom: 24 }}>
          Demande à ton ami de te renvoyer son Mini-moi.
        </p>
        <CreerOuVoir aMini={aMini} />
      </EcranMini>
    );
  // (🌇 le décor que son ami a choisi)
  const sol = fondDuMonde(x.fond)?.sol;
  const fin = FIN[vue];
  if (fin)
    return (
      <EcranMini plein decor={x.role} sol={sol} erreur={erreur}>
        <SceneMoi role={x.role} image={x.image} alt={`Le Mini-moi ${deQui(x.prenom)}, assis`} dit={fin[1]} monde={dansSonDecor(null, x.fond)} hauteur={200} titre={<h1>{fin[0]}</h1>} />
        <div className="pm-sous-lui" data-vue={vue}>
          <CreerOuVoir aMini={aMini} />
        </div>
      </EcranMini>
    );

  const lue = Boolean(suite?.lue);
  const dernier = suite?.mots.filter((m) => !m.moi && m.texte).at(-1);
  const signaler: Choix = { nom: "Signaler", cle: "signaler", rouge: true, faire: () => void agir("signaler-lettre", {}, "Un instant…").then((r) => r.erreur === undefined && setVue("signalee")) };
  const effacer: Choix = {
    nom: "Effacer mes messages",
    cle: "effacer",
    faire: () =>
      void agir("effacer-reponse", { cle }, "On efface…").then((r) => {
        if (r.erreur !== undefined) return;
        garderIci(cleDuMot(jeton), "");
        setVue("effacee");
      }),
  };
  /** (il a commencé son Mini-moi sans le finir : il y retourne) */
  const prendre = () => {
    monde.fermer();
    if (aMini) window.location.assign(`/m/${aMini}`);
    else setPlace(true);
  };
  const amis = (
    <button type="button" className={lue ? "pm-pilule" : "pm-btn"} disabled={suite?.propose} onClick={() => void agir("proposer-amis", { cle, jeton: aMini }, "Un instant…").then((r) => r.erreur === undefined && setSuite((y) => y && { ...y, propose: true }))} data-proposer-amis>
      {suite?.propose ? "C’est demandé" : "Devenir amis sur ClikMe"}
    </button>
  );
  const previens = <LignePrevenir qui={{ lettre: jeton, cle }} mot={`Te prévenir quand ${x.prenom} répond\u00a0?`} />;
  // (🌅 une surprise du matin : elle l'attend, il la touche, elle se joue en grand ; après, de quoi répondre)
  const surprise = vue === "scene" && x.matin?.acteurs.length ? x.matin : null;
  const ouvrirLaSurprise = (nom: string, style: string) => (
    <button
      type="button"
      className={style}
      onClick={() => {
        Sons.ouvrir();
        setOuverte(true);
      }}
      data-ouvrir-la-surprise
    >
      {nom}
    </button>
  );
  const bas =
    surprise && !tours ? (
      <div className="pm-bas">{ouvrirLaSurprise("Ouvrir la surprise", "pm-btn")}</div>
    ) : vue === "scene" ? (
      <div className="pm-bas">
        {surprise ? <div className="pm-pilules">{ouvrirLaSurprise("Revoir la surprise", "pm-pilule b pm-verre")}</div> : null}
        <Barre
          label={`Réponds à ${x.prenom}`}
          max={REPONSE_MAX}
          garde={f.texte}
          envoyer={(texte) => {
            setF({ ...f, texte });
            setVue("qui");
            return false;
          }}
        />
      </div>
    ) : vue === "qui" ? (
      <form
        className="pm-feuille pm-verre"
        onSubmit={(e) => {
          e.preventDefault();
          void envoyer();
        }}
      >
        <h2>Je lui dis que c’est qui ?</h2>
        <input className="pm-champ" value={f.prenom} maxLength={24} autoComplete="given-name" onChange={(e) => setF({ ...f, prenom: e.target.value })} placeholder="Ton prénom" aria-label="Ton prénom" data-mon-prenom />
        <DateNaissance change={(naissance) => setF((y) => ({ ...y, naissance }))} />
        <button type="submit" className="pm-btn" disabled={!f.prenom.trim() || !f.naissance} data-envoyer-reponse>
          Envoyer
        </button>
        <p className="pm-sous" style={{ margin: 0, fontSize: 14 }}>
          Ta date de naissance n’est montrée à personne.
        </p>
      </form>
    ) : vue === "adulte" ? (
      <div className="pm-feuille pm-verre" data-adulte>
        <h2>{x.prenom} a 18 ans ou plus.</h2>
        <button type="button" className="pm-btn" onClick={() => void envoyer(true)} data-envoyer-quand-meme>
          On se connaît, envoyer
        </button>
        <button type="button" className="pm-btn b" onClick={() => window.location.assign("/m")} data-ne-pas-envoyer>
          Ne rien envoyer
        </button>
      </div>
    ) : suite?.amis ? (
      <div className="pm-bas">
        <a className="pm-btn" href={`/m/${aMini}#messages`} data-vers-messages>
          Ouvrir mes messages
        </a>
      </div>
    ) : monde.ouvert ? (
      <ChoisirCiel key={monde.depart} depart={monde.depart} attentions={{ permis: suite?.fichiers ?? "non", preparer: attentions.preparer }} la={monde.la} pose={suite?.monde?.la ?? null} prenom={x.prenom} voir={monde.essayer} fermer={monde.fermer} film={<FilmADeux quand={aMini ? "vous êtes amis sur ClikMe" : "tu as ton Mini-moi"} place={aMini ? undefined : { nom: "Prendre ma place", faire: prendre }} />} envoyer={async () => recu(await agir("ciel", { cle, monde: monde.la })) && monde.fermer()} />
    ) : place && !aMini ? (
      // (la demande d'ami l'attend de l'autre côté, `petit.tsx`)
      <PrendreMaPlace de={x.prenom} image={x.image} code={suite?.cadeau ?? ""} fermer={() => setPlace(false)} partir={() => garderIci(DEVENIR_AMIS, JSON.stringify({ lettre: jeton, cle }))} />
    ) : lue ? (
      <div className="pm-bas">
        {aMini ? <div className="pm-pilules">{amis}</div> : null}
        {previens}
        <Barre
          label={`Écris à ${x.prenom}`}
          max={REPONSE_MAX}
          envoyer={async (texte) => recu(await agir("continuer-lettre", { cle, texte }))}
          {...pieces.barre}
        />
      </div>
    ) : (
      <div className="pm-bas">
        {previens}
        {aMini ? (
          <>
            {amis}
            <p className="pm-sous" style={{ margin: 0 }}>
              {x.prenom} devra dire oui.
            </p>
          </>
        ) : null}
      </div>
    );
  if (surprise && ouverte)
    return (
      <EcranMini
        plein
        decor={x.role}
        sol={sol}
        dessus={
          <Matin
            key={tours}
            matin={surprise}
            msg={{ mots: x.phrase }}
            chezQui={{ prenom: surprise.pour ?? "" }}
            salut={`De la part ${deQui(x.prenom)}`}
            fermer={() => {
              setTours(tours + 1);
              setOuverte(false);
            }}
            boutons={[
              {
                nom: `Répondre à ${x.prenom}`,
                cle: "repondre",
                faire: () => {
                  setTours(tours + 1);
                  setOuverte(false);
                },
              },
              ...(aMini ? [] : [{ nom: "Avec ma tête", cle: "creer", faire: () => window.location.assign("/m") }]),
            ]}
          />
        }
      >
        {null}
      </EcranMini>
    );
  const pasEncore = Boolean(surprise) && !tours;
  // (📺 il lui montre une vidéo : elle d'abord, son Mini-moi dessous, et de quoi répondre)
  if (x.moment && vue === "scene")
    return (
      <EcranMini
        plein
        decor={x.role}
        sol={sol}
        attente={attente}
        dessus={
          <CadreVideo
            modal
            nom={`${x.prenom} te montre une vidéo`}
            haut={
              <>
                <Tete image={x.image} taille={42} />
                <span>
                  <b>{x.prenom} te montre ça</b>
                  <small>Dès {minutesVideo(x.moment.la)}</small>
                </span>
              </>
            }
            droite={<Points choix={[signaler]} />}
          >
            <LeMoment m={x.moment} mot={x.phrase} lui={{ role: x.role, image: x.image }} voisin={sien ? { image: sien } : undefined} />
            {erreur ? (
              <p className="pm-erreur" role="alert">
                {erreur}
              </p>
            ) : null}
            {bas}
          </CadreVideo>
        }
      >
        {null}
      </EcranMini>
    );
  return (
    <EcranFil
      role={(lui ?? x).role}
      image={(lui ?? x).image}
      alt={`Le Mini-moi ${deQui(x.prenom)}, assis`}
      monde={dansSonDecor(vue === "suite" ? monde.la : null, x.fond)}
      droite={vue === "suite" && lue && suite?.ciel ? <BoutonCiel ouvert={monde.ouvert} neuf={!suite.monde} faire={() => {
        setPlace(false);
        monde.ouvrir();
      }} /> : null}
      dit={monde.ouvert || gestes.joue ? "" : pasEncore ? "J’ai une surprise pour toi !" : vue !== "suite" ? x.phrase : suite?.amis ? "On est amis !" : lue ? enBref(dernier?.texte ?? "On t’a lu !") : aMini ? "On est bien, là !" : "Viens t’asseoir !"}
      geste={vue === "suite" ? gestes.scene : undefined}
      grand={vue === "scene"}
      voisin={vue === "suite" ? (sien ? { image: sien } : { place: <PlaceLibre mienne prenom={suite?.prenom || f.prenom} bouton="Prendre ma place" faire={prendre} /> }) : undefined}
      nom={x.prenom}
      sous={pasEncore ? "t’envoie une surprise" : vue !== "suite" ? "t’a écrit" : suite?.amis ? "Vous êtes amis" : undefined}
      tete={<Tete image={(lui ?? x).image} taille={42} />}
      retour={vue === "qui" ? () => setVue("scene") : vue === "adulte" ? () => setVue("qui") : undefined}
      choix={vue === "suite" ? (suite?.amis ? [] : [effacer, signaler]) : [signaler]}
      suivre={`${vue} ${suite?.mots.length ?? 0}`}
      attente={attente || pieces.attente}
      erreur={erreur || pieces.erreur}
      dessus={pieces.dessus ?? attentions.dessus}
      voix={pieces.voix}
      bas={bas}
    >
      <div style={{ display: "contents" }} data-vue={vue === "suite" ? (suite?.amis ? "amis" : lue ? "conversation" : "partie") : vue}>
        <StylesDuMonde />
        {vue === "suite" ? gestes.avec(PHRASE, false, x.matin ? pieces.une(PHRASE, false, { quoi: "matin", ...x.matin, mot: x.phrase }, true) : x.moment ? pieces.une(PHRASE, false, { quoi: "moment", ...x.moment, mot: x.phrase, image: x.image }, true) : <Bulle moi={false}>{x.phrase}</Bulle>) : null}
        {(vue === "suite" ? suite?.texte : f.texte) ? gestes.avec(REPONSE, true, <Bulle moi>{vue === "suite" ? suite!.texte : f.texte}</Bulle>) : null}
        {suite?.mots.map((m) => m.geste ? <Fragment key={m.id}>{gestes.seulement(m.id)}</Fragment> : gestes.avec(m.id, m.moi,
          m.piece ? (
            <Fragment key={m.id}>{pieces.une(m.id, m.moi, m.piece.quoi === "joue" && !m.moi && sien ? { ...m.piece, images: [m.piece.images[0], sien] } : m.piece)}</Fragment>
          ) : m.ciel ? (
            <LigneDuCiel key={m.id} m={{ moi: m.moi, ...m.ciel }} prenom={x.prenom} />
          ) : ligneDeLettre(m, x.prenom, attentions.carte) ?? (
            <Bulle key={m.id} moi={m.moi}>
              {m.texte}
            </Bulle>
          ), Boolean(m.ciel ?? m.reponse),
        ))}
        {suite?.cadeau ? (
          <p className="pm-ligne-ciel" data-cadeau-recu>
            {x.prenom} t’offre ton Mini-moi
          </p>
        ) : null}
        {vue === "suite" && suite?.texte && !lue && !suite.amis ? (
          <small className="pm-etat">Envoyé</small>
        ) : null}
      </div>
    </EcranFil>
  );
}
function CreerOuVoir({ aMini }: { aMini: string }) {
  return aMini ? (
    <a className="pm-btn" href={`/m/${aMini}`} data-chez-moi>
      Voir mon Mini-moi
    </a>
  ) : (
    <Link className="pm-btn" href="/m" data-creer-le-mien>
      Créer mon Mini-moi
    </Link>
  );
}
