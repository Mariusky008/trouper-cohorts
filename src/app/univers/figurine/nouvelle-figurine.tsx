"use client";

/**
 * 🧸 LA NOUVELLE FIGURINE, À L'ÉCRAN — chantier « Univers », lot 2 (`lib/direct/nouvelle-figurine.ts` : le parcours).
 *
 *   · LE SELFIE : « Créons ta figurine ! », sa photo (réduite dans le téléphone), son prénom (toujours demandé, rempli
 *     d'avance s'il est connu), sa ville sans compte sur ce téléphone, « C'est bien moi », « J'ai 15 ans ou plus » ;
 *   · L'ATELIER : Pablito essaie des têtes en sculptant, ce qu'il fait s'écrit, une barre avance (une minute environ) ;
 *   · LA DÉCOUVERTE : sa figurine, assise dans son fauteuil, sous une lumière chaude (« Film, chaleureux ») — elle
 *     apparaît ; « C'est moi ! », « Retoucher » (avec ses mots, ou une idée toute prête), « Elle ne me ressemble pas » ;
 *     ses essais d'avant en petit (on revient à l'un d'eux d'un toucher) ;
 *   · VALIDÉE : « Ta figurine est prête ! », ses autres poses arrivent (bouche ouverte, debout), « Fais-la parler » ;
 *     « Découvrir ton univers » mène à la conversation avec Pablito (lot 3, `/univers/conversation`) — ou, avec `piece`
 *     (`docs/univers/ma-maison.md`, section 3 ; le lot M3), « 🏠 Choisis ta pièce ».
 *
 * Sans voix : Pablito ne parle qu'avec ses enregistrements, et il n'y en a pas encore pour cet écran.
 *
 * FICHIER NAVIGATEUR.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { imageVisage, type Visage } from "@/lib/direct/guide";
import { IDEES_RETOUCHE, VILLE_MAX, villeEcrite, type EtatNouvelleFigurine, type PropositionVue } from "@/lib/direct/nouvelle-figurine";
import { RETOUCHE_FIGURINE_MAX } from "@/lib/direct/perso-consignes";
import { PRENOM_MAX, prenomValide } from "@/lib/direct/ma-figurine";
import { TEXTES_PIECE } from "@/lib/direct/choisis-ta-piece";
import { CLE_INSCRIT_LE } from "@/lib/direct/rituel";
import { TEXTES_PREMIERS_PAS } from "@/lib/direct/premiers-pas";
import { jourParis } from "@/lib/jour-paris";
import { ProtegerFigurine, STYLES_CONNAITRE } from "@/app/collection/connaitre";
import { DemoPablito } from "@/app/collection/demo-pablito";
import { demoPablitoVue, retenirDemoPablito } from "@/lib/direct/demo-pablito";

const ROUTE = "/api/direct/nouvelle-figurine";

async function demander<T>(corps: Record<string, unknown>): Promise<T> {
  const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) }).catch(() => null);
  if (!r) throw new Error("Pas de réseau : réessaie dans un instant.");
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  // (sans message du serveur — une page d'erreur de l'hébergeur — : son code, pour savoir d'où ça vient)
  if (!r.ok || j.error) throw new Error(j.error || `Le serveur n’a pas répondu (${r.status}). Réessaie dans un instant.`);
  return j;
}
const message = (e: unknown) => (e instanceof Error && e.message ? e.message : "Ça n’a pas marché. Réessaie.");

/**
 * 🧭 (l'audit du 28 novembre 2026) Le jour de sa première figurine validée (« C'est moi ! »), sur ce téléphone : ce
 * jour-là, l'humeur du jour ne s'ouvre pas d'elle-même (`rituel.tsx`) — l'inscription s'arrête à « Tes proches ». Le
 * premier jour gardé : refaire sa figurine plus tard ne le change pas.
 */
function noterLeJourDeLInscription() {
  try {
    if (!window.localStorage.getItem(CLE_INSCRIT_LE)) window.localStorage.setItem(CLE_INSCRIT_LE, jourParis());
  } catch {
    /* (sans stockage : l'humeur s'ouvrira, comme avant) */
  }
}

/** La photo, réduite dans le téléphone (1 024 pixels au plus) avant de partir. */
async function photoReduite(f: File): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error("Cette photo ne s’ouvre pas."));
      i.src = url;
    });
    const k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.92);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** (`piece` : où mène « 🏠 Choisis ta pièce » — vide : le parcours d'avant, `choisis-ta-piece-serveur.ts`) */
export function NouvelleFigurine({ piece = "", place, premiersPas = false, prenomPropose = "" }: { piece?: string; place?: string; premiersPas?: boolean; /** (🐞 audit du 18 déc. 2026, B5) le prénom que son ami a mis sur l'invitation */ prenomPropose?: string }) {
  const [etat, setEtat] = useState<EtatNouvelleFigurine | null>(null);
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  // (« Refaire ma figurine » après l'avoir validée : on repasse par le selfie)
  const [refaireDepuisLeDebut, setRefaireDepuisLeDebut] = useState(false);
  // ⏳ (S4, l'audit du 2 décembre 2026 : « la barre reste presque vide pendant les 15 premières secondes ») l'atelier se
  // montre dès « Créer ma figurine » touché, pendant que le selfie part ; sa barre compte depuis ce toucher
  const [selfieEnRoute, setSelfieEnRoute] = useState(false);
  const debutAtelier = useRef(0);

  const charger = useCallback(async () => {
    try {
      const r = await fetch(ROUTE, { cache: "no-store" });
      const j = (await r.json().catch(() => ({}))) as EtatNouvelleFigurine & { error?: string };
      if (!r.ok) throw new Error(j.error || "La page ne s’est pas chargée.");
      setEtat(j);
    } catch (e) {
      setErreur(message(e));
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(charger);
  }, [charger]);
  // (une image se fait : on relit toutes les trois secondes)
  const attend = etat?.etape === "fabrication" || Boolean(etat?.figurine?.enCours);
  useEffect(() => {
    if (!attend) return;
    const t = window.setInterval(() => void charger(), 3000);
    return () => window.clearInterval(t);
  }, [attend, charger]);

  async function faire(corps: Record<string, unknown>) {
    setOccupe(true);
    setErreur("");
    if (corps.action === "selfie" || corps.action === "retoucher" || corps.action === "refaire") debutAtelier.current = Date.now();
    if (corps.action === "selfie") setSelfieEnRoute(true);
    try {
      await demander(corps);
      if (corps.action === "selfie") setRefaireDepuisLeDebut(false);
      if (corps.action === "valider") noterLeJourDeLInscription();
      await charger();
    } catch (e) {
      setErreur(message(e));
    } finally {
      setOccupe(false);
      setSelfieEnRoute(false);
    }
  }

  const etape = selfieEnRoute ? "fabrication" : refaireDepuisLeDebut ? "selfie" : etat?.etape;
  // 🎬 (18 décembre 2026) la démo courte de Pablito « Le selfie devient figurine », par-dessus le selfie, une fois par
  // téléphone (pas quand on refait sa figurine)
  const [demoFigurine, setDemoFigurine] = useState<boolean | null>(null);
  const auSelfie = etape === "selfie" && !refaireDepuisLeDebut;
  useEffect(() => {
    if (!auSelfie || demoFigurine !== null) return;
    const t = window.setTimeout(() => setDemoFigurine(!demoPablitoVue("figurine")), 0);
    return () => window.clearTimeout(t);
  }, [auSelfie, demoFigurine]);
  const finirDemoFigurine = () => {
    retenirDemoPablito("figurine");
    setDemoFigurine(false);
  };
  return (
    <main className="nf" data-etape={etape ?? "chargement"}>
      {auSelfie && demoFigurine && <DemoPablito demo="figurine" onFini={finirDemoFigurine} onCreer={finirDemoFigurine} />}
      {!etat ? (
        <p className="nf-centre">{erreur || "Un instant…"}</p>
      ) : etape === "selfie" ? (
        <Selfie
          occupe={occupe}
          branche={etat.branche}
          photoDAvant={etat.photoDAvant}
          villeADonner={etat.villeADonner}
          prenomConnu={etat.prenom || prenomPropose}
          onEnvoyer={(photo, ville, prenom, adulte) => faire({ action: "selfie", photo, moi: true, age: true, adulte, ...(ville ? { ville } : {}), ...(prenom ? { prenom } : {}) })}
        />
      ) : etape === "fabrication" ? (
        <Atelier key={selfieEnRoute ? "envoi" : etat.propositions[0]?.id} demande={selfieEnRoute ? undefined : etat.propositions[0]?.demande} depuis={debutAtelier.current || undefined} />
      ) : etape === "decouverte" ? (
        <Decouverte etat={etat} occupe={occupe} faire={faire} />
      ) : (
        <Validee etat={etat} piece={piece} place={place} premiersPas={premiersPas} onRefaire={() => setRefaireDepuisLeDebut(true)} />
      )}
      {erreur && etat && (
        <p className="nf-erreur" role="alert">
          {erreur}
        </p>
      )}
      <style>{STYLES + STYLES_CONNAITRE}</style>
    </main>
  );
}

// ─── 1. le selfie ─────────────────────────────────────────────────────────────────────────────────
function Selfie({
  occupe,
  branche,
  photoDAvant,
  villeADonner,
  prenomConnu,
  onEnvoyer,
}: {
  occupe: boolean;
  branche: boolean;
  photoDAvant?: string;
  villeADonner?: { suggestions: { slug: string; nom: string }[] };
  /** (son prénom déjà connu : le champ est rempli d'avance, il le corrige s'il veut) */
  prenomConnu?: string;
  onEnvoyer: (photo: string, ville?: string, prenom?: string, adulte?: boolean) => void;
}) {
  const [photo, setPhoto] = useState("");
  // ✍️ son prénom, toujours demandé (20 novembre 2026) : ses proches le verront partout ; connu, il est déjà écrit
  const [prenom, setPrenom] = useState(prenomConnu ?? "");
  // 🏙️ sa ville (pas encore de compte sur ce téléphone) : n'importe laquelle
  const [ville, setVille] = useState("");
  // 🖼️ sa photo d'avant (celle de sa figurine d'aujourd'hui) : reprise telle quelle, sans nouveau selfie
  const [dAvant, setDAvant] = useState(false);
  const [moi, setMoi] = useState(false);
  // (🔞 l'audit du 28/11, lot 5b : UNE seule question d'âge — 15 à 17 ans, ou 18 ans et plus ; Découvrir ne la repose plus)
  const [age, setAge] = useState<"" | "jeune" | "adulte">("");
  const [lecture, setLecture] = useState("");
  async function choisir(f: File | undefined) {
    if (!f) return;
    setLecture("");
    try {
      setDAvant(false);
      setPhoto(await photoReduite(f));
    } catch (e) {
      setLecture(message(e));
    }
  }
  const villeOk = !villeADonner || villeEcrite(ville) !== "";
  const prenomOk = prenomValide(prenom) !== "";
  const pret = (Boolean(photo) || dAvant) && moi && age && villeOk && prenomOk && !occupe && branche;
  // (l'audit du 28/11 : le bouton grisé disait seulement « non » — il dit maintenant ce qui manque)
  const manque = [
    !photo && !dAvant ? "ton selfie" : "",
    !prenomOk ? "ton prénom" : "",
    !villeOk ? "ta ville" : "",
    !moi ? "« C’est bien moi »" : "",
    !age ? "ton âge" : "",
  ].filter(Boolean);
  const montree = dAvant ? photoDAvant : photo;
  return (
    <section className="nf-selfie" aria-label="Ton selfie">
      {/* 🔑 (14/12, marius : « sur mon nouveau téléphone, je n'ai pas l'option pour me connecter à mon compte ») personne
          encore sur ce téléphone : sa figurine existe peut-être ailleurs — l'adresse et le code la ramènent ici */}
      {villeADonner && <ProtegerFigurine mode="retrouver" />}
      <h1>Créons ton Mini-moi !</h1>
      <p className="nf-doux">Un selfie de face, bien éclairé, sans personne d’autre sur la photo. Pablito en sculpte ton Mini-moi de collection.</p>
      <label className={`nf-photo${montree ? " prise" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {montree ? <img src={montree} alt="Ton selfie" /> : <span>📸 Mon selfie</span>}
        <input type="file" name="photo" accept="image/*" capture="user" onChange={(e) => void choisir(e.target.files?.[0])} />
      </label>
      {photoDAvant && !dAvant && (
        <button type="button" className="nf-lien" onClick={() => setDAvant(true)}>
          🖼️ Reprendre ma photo d’avant
        </button>
      )}
      {lecture && <p className="nf-erreur">{lecture}</p>}
      <label className="nf-champ">
        <span>Ton prénom</span>
        <input
          type="text"
          name="prenom"
          value={prenom}
          maxLength={PRENOM_MAX}
          autoComplete="given-name"
          autoCapitalize="words"
          placeholder="Celui que tes proches connaissent"
          onChange={(e) => setPrenom(e.target.value)}
        />
      </label>
      {villeADonner && (
        <label className="nf-champ">
          <span>Ta ville</span>
          <input
            type="text"
            name="ville"
            value={ville}
            maxLength={VILLE_MAX}
            autoComplete="address-level2"
            list="nf-villes"
            placeholder="Où que tu sois"
            onChange={(e) => setVille(e.target.value)}
          />
          <datalist id="nf-villes">
            {villeADonner.suggestions.map((v) => (
              <option key={v.slug} value={v.nom} />
            ))}
          </datalist>
        </label>
      )}
      <label className="nf-case">
        <input type="checkbox" name="moi" checked={moi} onChange={(e) => setMoi(e.target.checked)} /> C’est bien moi
      </label>
      <fieldset className="nf-age" data-age>
        <legend>Ton âge</legend>
        <label className="nf-case">
          <input type="radio" name="age" value="jeune" checked={age === "jeune"} onChange={() => setAge("jeune")} /> J’ai 15 à 17 ans
        </label>
        <label className="nf-case">
          <input type="radio" name="age" value="adulte" checked={age === "adulte"} onChange={() => setAge("adulte")} /> J’ai 18 ans ou plus
        </label>
        <small>ClikMe est ouvert à partir de 15 ans.</small>
      </fieldset>
      <button type="button" className="nf-bouton" disabled={!pret} onClick={() => onEnvoyer(dAvant ? "avant" : photo, villeADonner ? villeEcrite(ville) : undefined, prenomValide(prenom) || undefined, age === "adulte")}>
        {occupe ? "…" : "Créer mon Mini-moi"}
      </button>
      {!occupe && branche && manque.length > 0 && (
        <p className="nf-manque" data-manque aria-live="polite">
          Il manque : {manque.join(", ")}.
        </p>
      )}
      {!branche && <p className="nf-doux">Le moteur d’image n’est pas branché ici.</p>}
      <p className="nf-petit">Ta photo sert à sculpter ton Mini-moi. Elle reste privée.</p>
    </section>
  );
}

// ─── 2. l'atelier ─────────────────────────────────────────────────────────────────────────────────
const PHRASES = [
  "Je sors la pâte à modeler…",
  "Je sculpte ta tête, en un peu plus grand 😄",
  "Je regarde bien ton selfie 🔍",
  "Un petit coup de pinceau sur les joues 🎨",
  "Je rembourre ton fauteuil 🛋️",
  "Le vernis sèche… Souffle dessus si tu veux 💨",
  "Dernières retouches : on y est presque !",
];
// (l'audit du 2 décembre 2026 : « Je vérifie que c'est bien toi… Oui, c'est bien toi », écrit d'avance, est parti — une
// fausse réponse ; et trois phrases d'attente à la suite, c'était trop : une seule)
const ENCORE = ["Ça arrive, ça arrive… 🥁"];
const TETES: readonly Visage[] = ["grimace", "louche", "euphorie", "joie", "rire", "amour"];
/** La barre : vite au début, puis de plus en plus lentement — elle ne touche le bout que quand c'est prêt. */
const avance = (ms: number) => 0.95 * (1 - Math.exp(-ms / 30_000));

function Atelier({ demande, depuis }: { demande?: string; depuis?: number }) {
  const debut = useRef(0);
  const [t, setT] = useState(0);
  useEffect(() => {
    debut.current = depuis && Date.now() - depuis < 5 * 60_000 ? depuis : Date.now();
    const i = window.setInterval(() => setT(Date.now() - debut.current), 250);
    return () => window.clearInterval(i);
  }, [depuis]);
  const n = Math.floor(t / 4500);
  const phrase = n < PHRASES.length ? PHRASES[n] : ENCORE[(n - PHRASES.length) % ENCORE.length];
  const tete = TETES[Math.floor(t / 1700) % TETES.length];
  return (
    <section className="nf-atelier" aria-label="L’atelier de Pablito" aria-busy="true">
      <p className="nf-titre">{demande ? "Pablito retouche ton Mini-moi" : "Pablito sculpte ton Mini-moi"}</p>
      {demande && <p className="nf-demande">« {demande} »</p>}
      <div className="nf-pablito">
        {/* (l'audit du 2/12 : chaque tête était retéléchargée 4 à 5 fois — toutes posées une fois, une seule se montre) */}
        {TETES.map((v) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={v} src={imageVisage(v, "n")} alt="" draggable={false} className={v === tete ? "la" : undefined} />
        ))}
        <span className="nf-outils" aria-hidden="true">
          🔨 🖌️ ✂️
        </span>
      </div>
      <p className="nf-phrase" aria-live="polite">
        {phrase}
      </p>
      <div className="nf-barre" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(avance(t) * 100)}>
        <span style={{ width: `${avance(t) * 100}%` }} />
      </div>
      <p className="nf-petit">Une minute environ. Tu peux poser ton téléphone : il t’attendra ici.</p>
    </section>
  );
}

// ─── la figurine, dans sa lumière ───────────────────────────────────────────────────────────────────
function Scene({ image, parle, alt, apparait }: { image: string; parle?: string; alt: string; apparait?: boolean }) {
  const [bouche, setBouche] = useState(false);
  const [parler, setParler] = useState(false);
  useEffect(() => {
    if (!parler || !parle) return;
    const i = window.setInterval(() => setBouche((b) => !b), 170);
    const fin = window.setTimeout(() => {
      setParler(false);
      setBouche(false);
    }, 2400);
    return () => {
      window.clearInterval(i);
      window.clearTimeout(fin);
    };
  }, [parler, parle]);
  return (
    <div className={`nf-scene${apparait ? " apparait" : ""}`}>
      <span className="nf-halo" aria-hidden="true" />
      <span className="nf-sol" aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="nf-figurine" src={bouche && parle ? parle : image} alt={alt} />
      {parle && (
        <button type="button" className="nf-parler" onClick={() => setParler(true)}>
          {parler ? "…" : "🗣️ Fais-le parler"}
        </button>
      )}
    </div>
  );
}

/** L'erreur d'une proposition, dite à la personne : la nôtre si elle est courte et en français, sinon une phrase simple. */
function erreurLisible(e: string | undefined): string {
  if (!e) return "Réessaie.";
  if (/répondu \d{3}|[{}]|https?:|error/i.test(e) || e.length > 140) return "L’atelier n’a pas pu le faire cette fois. Réessaie dans un moment.";
  return e;
}

// ─── 3. la découverte, 4. les retouches ──────────────────────────────────────────────────────────────
function Decouverte({ etat, occupe, faire }: { etat: EtatNouvelleFigurine; occupe: boolean; faire: (c: Record<string, unknown>) => Promise<void> }) {
  const faites = etat.propositions.filter((p): p is PropositionVue & { image: string } => p.etat === "fait" && Boolean(p.image));
  const derniere = etat.propositions[0];
  const [choisie, setChoisie] = useState("");
  const vue = faites.find((p) => p.id === choisie) ?? faites[0];
  const [retouche, setRetouche] = useState(false);
  const [mots, setMots] = useState("");
  if (!vue)
    return (
      <section className="nf-decouverte" aria-label="Ton Mini-moi">
        <p className="nf-titre">Oups, l’atelier a raté son coup.</p>
        {/* (🐞 l'audit du 18 décembre 2026 : le message technique du moteur s'affichait tel quel, en anglais et coupé — on
            dit ce qui arrive, avec nos mots ; le détail reste dans les journaux) */}
        <p className="nf-doux">{erreurLisible(derniere?.erreur)}</p>
        <button type="button" className="nf-bouton" disabled={occupe || etat.restantes <= 0} onClick={() => void faire({ action: "refaire" })}>
          Réessayer
        </button>
      </section>
    );
  // (la toute première, d'après son selfie : « La voilà ! » ; une retouche ; ou une autre, refaite d'après le selfie)
  const premiere = vue.id === faites[faites.length - 1].id && !vue.demande;
  return (
    <section className="nf-decouverte" aria-label="Ton Mini-moi" data-proposition={vue.id}>
      <p className="nf-titre">{vue.demande ? "Retouchée" : premiere ? "La voilà !" : "Une nouvelle"}</p>
      {vue.demande && <p className="nf-demande">« {vue.demande} »</p>}
      <Scene key={vue.id} image={vue.image} alt="Ton Mini-moi, assis dans son fauteuil" apparait />
      {derniere?.etat === "erreur" && derniere.id !== vue.id && <p className="nf-erreur">La dernière retouche a raté : {derniere.erreur}</p>}
      {!retouche ? (
        <div className="nf-gestes">
          <button type="button" className="nf-bouton" disabled={occupe} onClick={() => void faire({ action: "valider", id: vue.id })}>
            {occupe ? "…" : "C’est moi !"}
          </button>
          <button type="button" className="nf-bouton clair" disabled={occupe || etat.restantes <= 0} onClick={() => setRetouche(true)}>
            ✏️ Retoucher
          </button>
          <button type="button" className="nf-lien" disabled={occupe || etat.restantes <= 0} onClick={() => void faire({ action: "refaire" })}>
            Il ne me ressemble pas
          </button>
        </div>
      ) : (
        <div className="nf-retouche">
          <label>
            Qu’est-ce qu’on change ?
            <input type="text" name="demande" maxLength={RETOUCHE_FIGURINE_MAX} placeholder="Dis-le avec tes mots" value={mots} onChange={(e) => setMots(e.target.value)} />
          </label>
          <div className="nf-idees">
            {IDEES_RETOUCHE.map((idee) => (
              <button key={idee} type="button" className={mots === idee ? "pris" : ""} onClick={() => setMots(idee)}>
                {idee}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="nf-bouton"
            disabled={occupe || mots.trim().length < 3}
            onClick={() => {
              setRetouche(false);
              void faire({ action: "retoucher", de: vue.id, demande: mots }).then(() => setMots(""));
            }}
          >
            Retoucher
          </button>
          <button type="button" className="nf-lien" onClick={() => setRetouche(false)}>
            Annuler
          </button>
        </div>
      )}
      {faites.length > 1 && (
        <div className="nf-essais" aria-label="Tes essais">
          {faites.map((p) => (
            <button key={p.id} type="button" className={p.id === vue.id ? "pris" : ""} aria-pressed={p.id === vue.id} onClick={() => setChoisie(p.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.demande ? `Retouchée : ${p.demande}` : "Un essai"} />
            </button>
          ))}
        </div>
      )}
      <p className="nf-petit">{etat.restantes > 0 ? `Encore ${etat.restantes} essai${etat.restantes > 1 ? "s" : ""} aujourd’hui.` : "Plus d’essai aujourd’hui : reviens demain."}</p>
    </section>
  );
}

// ─── validée ──────────────────────────────────────────────────────────────────────────────────────
function Validee({ etat, piece, place, premiersPas = false, onRefaire }: { etat: EtatNouvelleFigurine; piece: string; place?: string; premiersPas?: boolean; onRefaire: () => void }) {
  const f = etat.figurine;
  if (!f?.images.assise) return <p className="nf-centre">Un instant…</p>;
  return (
    <section className="nf-validee" aria-label="Ton Mini-moi est prêt">
      <p className="nf-titre">Ton Mini-moi est prêt !</p>
      <Scene image={f.images.assise} parle={f.images.assise_parle} alt="Ton Mini-moi, assis dans son fauteuil" />
      {f.enCours ? (
        <p className="nf-doux" aria-live="polite">
          Pablito prépare ses autres poses : bouche ouverte, debout…
        </p>
      ) : (
        f.images.debout && (
          <div className="nf-poses" aria-label="Ses poses">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.images.debout} alt="Ton Mini-moi, debout" />
          </div>
        )
      )}
      {/* 🔐 (S4, l'audit du 2 décembre 2026 : « sans ça, changer de téléphone = perdre sa figurine ») son adresse, juste au
          moment où il y tient — une fois protégée, rien ici */}
      {!etat.protegee && (
        <div className="nf-proteger" data-proteger-apres>
          <ProtegerFigurine mode="proteger" />
        </div>
      )}
      {place ? (
        // (➕ arrivé par le lien WhatsApp d'une place libre : sa place, devant la télé de son ami ; 🎬 lot AM3 : ou à la
        // table de l'ami qui l'a invité en bande-annonce)
        <>
          <p className="nf-suite">{place.startsWith("/collection?bande-amis=") ? "Ton ami t’a gardé une place. Va t’asseoir !" : "Une place t’attend devant la télé de ton ami."}</p>
          <a className="nf-bouton nf-vers" href={place} data-suite="place">
            🎬 Rejoindre ta place
          </a>
        </>
      ) : piece ? (
        // (🏠 lot M3 : Pablito ne fabrique plus l'univers — on choisit sa pièce, et on arrive chez soi)
        <>
          <p className="nf-suite">{premiersPas ? TEXTES_PREMIERS_PAS.suite : TEXTES_PIECE.suite}</p>
          <a className="nf-bouton nf-vers" href={piece} data-suite="piece">
            {premiersPas ? TEXTES_PREMIERS_PAS.bouton : TEXTES_PIECE.bouton}
          </a>
        </>
      ) : (
        <>
          <p className="nf-suite">Maintenant, j’aimerais découvrir ce qui fait ton univers…</p>
          <a className="nf-bouton nf-vers" href="/univers/conversation">
            Découvrir ton univers
          </a>
        </>
      )}
      <button type="button" className="nf-lien" onClick={onRefaire}>
        Refaire mon Mini-moi
      </button>
    </section>
  );
}

const STYLES = `
.nf{min-height:100dvh;margin:0;padding:22px 16px 40px;box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;color:#3a2412;
  background:radial-gradient(120% 70% at 30% 0%,#fff3dc 0%,#f6d9a8 45%,#e7b77a 100%);display:flex;flex-direction:column;align-items:center;gap:14px;overflow-x:hidden;overflow-x:clip}
/* (l'audit, en production sur un iPhone SE de 568 pt : « overflow-x: hidden » faisait de la page son propre conteneur de
   défilement, et le bouton collé ne collait jamais ; « clip » coupe sans défiler, et « Choisis ta pièce » reste en vue) */
.nf-age{display:flex;flex-direction:column;align-items:center;gap:4px;margin:0;padding:6px 0 0;border:0}
.nf-age legend{padding:0;font-weight:800;font-size:14px;color:#5a3a1e}
.nf-age small{font-size:12px;color:#7a5a3a}
.nf section{width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}
.nf h1,.nf-titre{margin:4px 0 0;font-size:28px;font-weight:800;letter-spacing:-.01em}
.nf-doux{margin:0;color:#6b4a2b;line-height:1.45;overflow-wrap:anywhere}
.nf-petit{margin:0;font-size:13px;color:#7d5a37}
.nf-manque{margin:-4px 0 0;font-size:13.5px;font-weight:700;color:#8a4b1c}
/* (l'audit du 28/11) « 🏠 Choisis ta pièce » reste en bas de l'écran, sans avoir à défiler sous le Mini-moi */
.nf-validee .nf-vers{position:sticky;bottom:calc(12px + env(safe-area-inset-bottom));z-index:3;box-shadow:0 10px 26px rgba(58,36,18,.45)}
.nf-validee .nf-scene{max-height:58dvh}
.nf-centre{margin:40vh 0 0}
/* 🔐 (S4) « Ne perds jamais ton Mini-moi », juste après « C'est moi ! » : la carte sombre de l'appli */
.nf-proteger{align-self:stretch;border-radius:22px;background:#2A0F1F;color:#FFF4E6;text-align:left}
.nf-proteger .cn-proteger{border:0;background:none}
.nf-proteger .mp-bouton{min-height:46px;padding:0 16px;border:0;border-radius:14px;background:#FF2E9A;color:#fff;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.nf-proteger .mp-bouton:disabled{opacity:.5}
.nf-proteger .tf-erreur{margin:0;font-size:13.5px;color:#FFB4B4}
.nf-erreur{margin:0;max-width:440px;padding:10px 12px;border-radius:12px;background:#fde3dc;color:#8a1c14}
.nf-photo{position:relative;width:200px;height:200px;border-radius:50%;background:#fff8ec;border:3px dashed #c98c4a;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:20px;font-weight:700;color:#8a5a2b;cursor:pointer}
.nf-photo.prise{border-style:solid}
.nf-photo img{width:100%;height:100%;object-fit:cover}
.nf-photo input{position:absolute;inset:0;opacity:0;cursor:pointer}
.nf-case{display:flex;align-items:center;gap:10px;font-size:17px;align-self:stretch;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.6)}
.nf-case input{width:22px;height:22px}
.nf-bouton{align-self:stretch;min-height:52px;border:0;border-radius:16px;background:#3a2412;color:#fff6e6;font-size:18px;font-weight:800;box-shadow:0 6px 16px rgba(58,36,18,.25)}
.nf-bouton.clair{background:#fff8ec;color:#3a2412;box-shadow:none;border:2px solid #3a2412}
.nf-bouton:disabled{opacity:.45}
.nf-vers{display:flex;align-items:center;justify-content:center;text-decoration:none}
.nf-lien{border:0;background:none;color:#6b4a2b;font-size:16px;text-decoration:underline;padding:8px}
.nf-champ{display:flex;flex-direction:column;gap:6px;width:100%;max-width:340px;text-align:left;font-size:15px;font-weight:700;color:#4a3017}
.nf-champ input{box-sizing:border-box;width:100%;padding:12px 14px;border-radius:14px;border:1.5px solid #e3cfb4;background:#fffaf3;color:#2b1a0c;font:inherit;font-size:16px;font-weight:500}
.nf-atelier{padding-top:5vh}
.nf-pablito{position:relative;width:170px;height:200px}
.nf-pablito img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;animation:nf-sculpte 1.7s ease-in-out infinite}
.nf-pablito img.la{opacity:1}
/* (l'audit du 2/12 : les outils passaient sur la phrase — la place de leur tour, au-dessus et au-dessous) */
.nf-atelier .nf-pablito{margin:28px 0 34px}
.nf-outils{position:absolute;left:50%;top:50%;width:0;height:0;font-size:26px;animation:nf-tourne 4s linear infinite;white-space:nowrap}
.nf-phrase{min-height:48px;margin:0;font-size:18px;font-weight:600}
.nf-demande{margin:0;font-style:italic;color:#6b4a2b}
.nf-barre{width:100%;max-width:320px;height:10px;border-radius:5px;background:rgba(58,36,18,.15);overflow:hidden}
.nf-barre span{display:block;height:100%;background:#3a2412;border-radius:5px;transition:width .25s linear}
.nf-scene{position:relative;width:100%;max-width:360px;aspect-ratio:3/4;display:flex;align-items:flex-end;justify-content:center;border-radius:26px;overflow:hidden;
  background:linear-gradient(180deg,#7a4b2a 0%,#b8743d 38%,#f0c27f 70%,#f8dcab 100%);box-shadow:inset 0 -30px 60px rgba(58,36,18,.25),0 10px 30px rgba(58,36,18,.25)}
.nf-halo{position:absolute;left:8%;top:-10%;width:90%;height:70%;background:radial-gradient(closest-side,rgba(255,236,190,.85),rgba(255,236,190,0));pointer-events:none}
.nf-sol{position:absolute;bottom:5%;left:15%;width:70%;height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(58,36,18,.45),rgba(58,36,18,0))}
.nf-figurine{position:relative;width:88%;max-height:92%;object-fit:contain;margin-bottom:4%;filter:drop-shadow(0 10px 14px rgba(58,36,18,.35))}
.nf-scene.apparait .nf-figurine{animation:nf-apparait 1.1s cubic-bezier(.2,.9,.3,1.2) both}
.nf-scene.apparait .nf-halo{animation:nf-lumiere 1.6s ease-out both}
.nf-parler{position:absolute;top:12px;right:12px;border:0;border-radius:999px;padding:8px 12px;background:rgba(255,248,236,.92);color:#3a2412;font-weight:700}
.nf-gestes,.nf-retouche{align-self:stretch;display:flex;flex-direction:column;gap:10px}
.nf-retouche label{display:flex;flex-direction:column;gap:6px;text-align:left;font-weight:700}
.nf-retouche input{font-size:17px;padding:12px;border-radius:12px;border:2px solid #c98c4a;background:#fffaf2}
.nf-idees{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.nf-idees button{border:1px solid #c98c4a;background:#fff8ec;color:#3a2412;border-radius:999px;padding:8px 12px;font-size:14px}
.nf-idees button.pris{background:#3a2412;color:#fff6e6}
.nf-essais{display:flex;gap:8px;overflow-x:auto;max-width:100%;padding:4px}
.nf-essais button{flex:0 0 auto;width:62px;height:82px;border-radius:12px;border:2px solid transparent;background:rgba(255,255,255,.5);padding:2px}
.nf-essais button.pris{border-color:#3a2412}
.nf-essais img{width:100%;height:100%;object-fit:contain}
.nf-poses img{width:120px;height:160px;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(58,36,18,.3))}
.nf-suite{margin:6px 0 0;font-size:19px;font-weight:700}
@keyframes nf-sculpte{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) translateY(-4px)}}
@keyframes nf-tourne{from{transform:rotate(0) translateX(110px) rotate(0)}to{transform:rotate(360deg) translateX(110px) rotate(-360deg)}}
@keyframes nf-apparait{0%{opacity:0;transform:translateY(30px) scale(.85)}100%{opacity:1;transform:none}}
@keyframes nf-lumiere{0%{opacity:0;transform:scale(.6)}60%{opacity:1}100%{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.nf *{animation:none!important}}
`;
