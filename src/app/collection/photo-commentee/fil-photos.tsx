"use client";

/**
 * 📷 LE FIL DES PHOTOS COMMENTÉES (l'onglet Figurines refait, lot PC1 ; `docs/univers/figurines-photo.md`, maquette validée
 * le 16 décembre 2026, écrans 1 et 2).
 *
 * En haut, « ＋ Créer » puis les ronds des figurines de ceux qui ont publié. Dessous, les photos : la figurine de l'auteur
 * assise sur le bord bas de la photo (son rush « parle sur le siège », détouré), les jambes qui pendent devant, et sa
 * phrase dans une bulle BD. « ＋ Créer » ouvre la feuille : choisir ou prendre une photo, puis « ✨ L'IA lit ma photo »
 * (une phrase par ton) ou « ✏️ J'écris », puis « Publier ».
 *
 * Derrière l'interrupteur `?photos=1` (gardé sur le téléphone, `?photos=0` l'enlève) jusqu'à la fin du prototype (PC3).
 */
import { useCallback, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { ASSISE_DANS_LE_RUSH, NOMS_TONS, PHRASE_MAX, PHRASES_PHOTO_COMMENTEE as P, TONS, type CommentaireVue, type PhotoVue, type Ton } from "@/lib/direct/photo-commentee";
import { OngletVisible } from "../guide";
import { Feuille } from "../ma-figurine";

const CLE_INTERRUPTEUR = "clikme-photos-commentees";
const OCTETS_MAX = 590_000;
const COTE_MAX = 1080;
const RELIRE_MS = 60_000;

type Figurine = { assis: PhotoVue["assis"]; figurine: string };
type Fil = { photos: PhotoVue[]; moi: Figurine };

/** L'interrupteur du prototype : `?photos=1` l'allume (et le garde), `?photos=0` l'éteint. */
export function usePhotosCommentees(): boolean {
  const [oui, setOui] = useState(false);
  useEffect(() => {
    let v = false;
    try {
      const q = new URLSearchParams(window.location.search).get("photos");
      if (q === "1") window.localStorage.setItem(CLE_INTERRUPTEUR, "1");
      if (q === "0") window.localStorage.removeItem(CLE_INTERRUPTEUR);
      v = window.localStorage.getItem(CLE_INTERRUPTEUR) === "1";
    } catch {
      /* rien */
    }
    const t = window.setTimeout(() => setOui(v), 0);
    return () => window.clearTimeout(t);
  }, []);
  return oui;
}

/** La photo du téléphone, réduite (1 080 pixels au plus) et ré-encodée en JPEG (donc sans EXIF). */
async function photoReduite(f: File): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, COTE_MAX / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    let url = c.toDataURL("image/jpeg", 0.82);
    if (url.length * 0.75 > OCTETS_MAX) url = c.toDataURL("image/jpeg", 0.6);
    return url.length * 0.75 > OCTETS_MAX ? null : url;
  } catch {
    return null;
  }
}

async function appeler<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch("/api/direct/photo-commentee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as T & { error?: string };
    return r.ok ? j : ({ ...j, error: j.error || "Ça n’a pas marché : réessaie." } as T & { error?: string });
  } catch {
    return { error: "Pas de réseau : réessaie dans un instant." } as T & { error?: string };
  }
}

const ilYa = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (m < 1) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : "hier";
};

/**
 * La figurine assise sur le bord bas de la photo : le haut du cube du rush (à `ASSISE_DANS_LE_RUSH` de sa hauteur) tombe
 * sur le bord, les jambes pendent devant. Sans rush assis tourné, sa figurine debout, posée sur le bord.
 */
export function FigurineAuBord({ f, largeur = "34%", cote = "gauche" }: { f: Figurine; largeur?: string; cote?: "gauche" | "droite" }) {
  const ou: CSSProperties = cote === "droite" ? { right: "3%" } : { left: "3%" };
  if (f.assis) {
    // (le décalage vers le bas est en part de SA hauteur : `translateY` compte en part de l'élément lui-même)
    const style: CSSProperties = { ...ou, width: largeur, bottom: 0, transform: `translateY(${Math.round((1 - ASSISE_DANS_LE_RUSH) * 100)}%)` };
    return (
      <span className="pcm-assis" style={style} aria-hidden>
        <RushEnBoucle r={f.assis} fond="transparent" style={{ width: "100%", aspectRatio: "9 / 16", display: "block", filter: "drop-shadow(0 8px 10px rgba(0,0,0,.45))" }} />
      </span>
    );
  }
  if (!f.figurine) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="pcm-debout" style={cote === "droite" ? { left: "auto", right: "4%" } : undefined} src={f.figurine} alt="" aria-hidden />;
}

/** La bulle d'un invité assis à droite (lavande et pastille quand elle est privée). */
function BulleInvite({ c }: { c: Pick<CommentaireVue, "texte" | "prive" | "avec"> }) {
  return (
    <p className={`pcm-bulle pcm-bulle-invite${c.prive ? " prive" : ""}`}>
      {c.prive && <span className="pcm-pastille-prive">{P.pastillePrive(c.avec)}</span>}
      {c.texte}
    </p>
  );
}

function Carte({ p, onAsseoir, onRepondre, onToutLire }: { p: PhotoVue; onAsseoir: (p: PhotoVue) => void; onRepondre: (p: PhotoVue, c: CommentaireVue) => void; onToutLire: (p: PhotoVue) => void }) {
  // (un seul invité visible à la fois, « Suivant » le remplace ; les réponses de l'auteur ne sont pas des invités)
  const invites = p.commentaires.filter((c) => !c.reponseA);
  const [i, setI] = useState(0);
  const invite = invites.length ? invites[Math.min(i, invites.length - 1)] : undefined;
  // (ping-pong : la dernière réponse de l'auteur à cet invité prend la place de sa phrase)
  const reponse = invite ? p.commentaires.filter((c) => c.reponseA === invite.id).at(-1) : undefined;
  return (
    <article className="pcm-carte" data-photo={p.id}>
      <div className={`pcm-photo${invite ? " avec-invite" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pcm-img" src={p.photo} alt={`La photo de ${p.prenom}`} loading="lazy" />
        <p className={`pcm-bulle pcm-bulle-auteur${reponse?.prive ? " prive" : ""}`}>
          {reponse && <span className="pcm-repond">↩︎ à {invite?.moi ? "toi" : invite?.prenom}</span>}
          {reponse ? reponse.texte : p.texte}
        </p>
        <FigurineAuBord f={{ assis: p.assis, figurine: p.figurine }} />
        {invite && (
          <>
            <BulleInvite c={invite} />
            <FigurineAuBord key={invite.id} f={{ assis: invite.assis, figurine: invite.figurine }} cote="droite" largeur="30%" />
          </>
        )}
      </div>
      <footer className="pcm-pied">
        <b>{p.moi ? "Toi" : p.prenom}</b>
        {invite && <span className="pcm-ton-pastille">+ {invite.moi ? "toi" : invite.prenom}</span>}
        <small>{ilYa(p.cree)}</small>
      </footer>
      <div className="pcm-actions">
        {invites.length > 1 && (
          <button type="button" className="pcm-asseoir" onClick={() => setI((i + 1) % invites.length)} aria-label={`Suivant (${Math.min(i, invites.length - 1) + 1} sur ${invites.length})`}>
            {P.suivant} <small>{Math.min(i, invites.length - 1) + 1}/{invites.length}</small>
          </button>
        )}
        {p.moi && invite && !invite.moi && (
          <button type="button" className="pcm-asseoir" onClick={() => onRepondre(p, invite)}>
            {P.repondre}
          </button>
        )}
        {p.peutCommenter && (
          <button type="button" className="pcm-asseoir" onClick={() => onAsseoir(p)}>
            {P.asseoir}
          </button>
        )}
        {p.commentaires.length > 0 && (
          <button type="button" className="pcm-asseoir pcm-discret" onClick={() => onToutLire(p)}>
            {P.toutLire}
          </button>
        )}
      </div>
    </article>
  );
}

/** (lot PC3) « ≡ Tout lire » : la phrase de l'auteur, puis chaque invité suivi des réponses de l'auteur. */
function ToutLire({ p, onFermer }: { p: PhotoVue | null; onFermer: () => void }) {
  const [vue, setVue] = useState<PhotoVue | null>(p);
  if (p && p !== vue) setVue(p);
  const ligne = (qui: string, texte: string, c?: CommentaireVue, reponse = false) => (
    <li key={c?.id ?? "auteur"} className={`pcm-ligne${reponse ? " reponse" : ""}${c?.prive ? " prive" : ""}`}>
      <b>{qui}</b>
      {c?.prive && <span className="pcm-pastille-prive">{P.pastillePrive(c.avec)}</span>}
      <span>{texte}</span>
    </li>
  );
  const invites = vue?.commentaires.filter((c) => !c.reponseA) ?? [];
  return (
    <Feuille ouverte={Boolean(p)} onFermer={onFermer} titre="Tout lire" className="pcm-feuille">
      <h3 className="tf-feuille-titre">Tout lire</h3>
      {vue && (
        <ul className="pcm-tout">
          {ligne(vue.moi ? "Toi" : vue.prenom, vue.texte)}
          {invites.map((c) => [
            ligne(c.moi ? "Toi" : c.prenom, c.texte, c),
            ...vue.commentaires.filter((r) => r.reponseA === c.id).map((r) => ligne(r.moi ? "Toi" : r.prenom, r.texte, r, true)),
          ])}
          {!invites.length && <li className="pcm-aide">{P.personne}</li>}
        </ul>
      )}
    </Feuille>
  );
}

/** (lot PC3) L'auteur répond à l'invité (ping-pong) ; privé si le commentaire l'était. */
function Repondre({ cible, moi, onFermer, onRepondu }: { cible: { p: PhotoVue; c: CommentaireVue } | null; moi: Figurine; onFermer: () => void; onRepondu: () => void }) {
  const [ton, setTon] = useState<Ton | null>(null);
  const [texte, setTexte] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [vue, setVue] = useState(cible);
  if (cible && cible !== vue) {
    setVue(cible);
    setTon(null);
    setTexte("");
    setErreur("");
  }
  const envoyer = async () => {
    if (!vue || occupe) return;
    if (!texte.trim()) return setErreur(P.ecrisDabord);
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "repondre", id: vue.p.id, a: vue.c.id, texte, ton, ia: false });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "Ta figurine n’a pas répondu. Réessaie.");
    onRepondu();
  };
  return (
    <Feuille ouverte={Boolean(cible)} onFermer={() => !occupe && onFermer()} titre={P.repondreA(vue?.c.prenom ?? "")} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{P.repondreA(vue?.c.prenom ?? "")}</h3>
      {vue && (
        <>
          <div className="pcm-photo pcm-apercu avec-invite">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pcm-img" src={vue.p.photo} alt="Ta photo" />
            <p className={`pcm-bulle pcm-bulle-auteur${vue.c.prive ? " prive" : ""}`}>{texte.trim() || "…"}</p>
            <FigurineAuBord f={moi.assis || moi.figurine ? moi : { assis: vue.p.assis, figurine: vue.p.figurine }} />
            <BulleInvite c={vue.c} />
            <FigurineAuBord f={{ assis: vue.c.assis, figurine: vue.c.figurine }} cote="droite" largeur="30%" />
          </div>
          <ChoixPhrase mode="ecrire" propositions={null} ton={ton} texte={texte} setTon={setTon} setTexte={setTexte} setIa={() => undefined} />
          {vue.c.prive && <p className="pcm-aide">{P.pastillePrive(vue.c.prenom)}</p>}
          <button type="button" className="pcm-publier" onClick={() => void envoyer()} disabled={occupe || !texte.trim()}>
            {occupe ? "…" : "Répondre"}
          </button>
        </>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </Feuille>
  );
}

/** Les cinq tons, puis la phrase (proposée par l'IA ou écrite). */
function ChoixPhrase({ mode, propositions, ton, texte, setTon, setTexte, setIa }: { mode: "ia" | "ecrire"; propositions: Record<Ton, string> | null; ton: Ton | null; texte: string; setTon: (t: Ton) => void; setTexte: (t: string) => void; setIa: (v: boolean) => void }) {
  return (
    <>
      <div className="pcm-tons" role="radiogroup" aria-label="Le ton">
        {TONS.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={ton === t}
            className={ton === t ? "on" : ""}
            onClick={() => {
              setTon(t);
              if (!propositions) return;
              setTexte(propositions[t]);
              setIa(true);
            }}
            title={NOMS_TONS[t].aide}
          >
            {NOMS_TONS[t].e} {NOMS_TONS[t].nom}
          </button>
        ))}
      </div>
      <textarea
        className="pcm-texte"
        value={texte}
        maxLength={PHRASE_MAX}
        rows={2}
        placeholder={mode === "ia" ? "" : "Ce que dit ta figurine…"}
        onChange={(e) => {
          setTexte(e.target.value);
          if (propositions && ton && e.target.value !== propositions[ton]) setIa(false);
        }}
      />
    </>
  );
}

/** (lot PC2) Venir s'asseoir à côté de la photo d'un proche : sa figurine, IA ou écrire, public ou privé. */
function Asseoir({ p, moi, onFermer, onAssis }: { p: PhotoVue | null; moi: Figurine; onFermer: () => void; onAssis: () => void }) {
  const [mode, setMode] = useState<"ia" | "ecrire" | null>(null);
  const [propositions, setPropositions] = useState<Record<Ton, string> | null>(null);
  const [ton, setTon] = useState<Ton | null>(null);
  const [texte, setTexte] = useState("");
  const [ia, setIa] = useState(false);
  const [prive, setPrive] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [vue, setVue] = useState<PhotoVue | null>(p);
  // (la photo reste affichée pendant que la feuille se referme)
  if (p && p !== vue) {
    setVue(p);
    setMode(null);
    setPropositions(null);
    setTon(null);
    setTexte("");
    setIa(false);
    setPrive(false);
    setErreur("");
  }
  const fermer = () => !occupe && onFermer();
  const lancer = async (m: "ia" | "ecrire") => {
    if (!vue || occupe) return;
    setMode(m);
    setErreur("");
    if (m === "ecrire") return setIa(false);
    setOccupe(true);
    const r = await appeler<{ propositions?: Record<Ton, string> }>({ action: "proposer-commentaire", id: vue.id });
    setOccupe(false);
    if (r.error || !r.propositions) return (setErreur(r.error || P.rate), setMode(null));
    setPropositions(r.propositions);
    setTon(TONS[0]);
    setTexte(r.propositions[TONS[0]]);
    setIa(true);
  };
  const envoyer = async () => {
    if (!vue || occupe) return;
    if (!texte.trim()) return setErreur(P.ecrisDabord);
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "commenter", id: vue.id, texte, ton, ia, prive });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "Ta figurine ne s’est pas assise. Réessaie.");
    onAssis();
  };
  return (
    <Feuille ouverte={Boolean(p)} onFermer={fermer} titre={`M’asseoir à côté de ${vue?.prenom ?? ""}`} className="pcm-feuille">
      <h3 className="tf-feuille-titre">À côté de {vue?.prenom}</h3>
      {vue && (
        <>
          <div className="pcm-photo pcm-apercu avec-invite">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pcm-img" src={vue.photo} alt={`La photo de ${vue.prenom}`} />
            <p className="pcm-bulle pcm-bulle-auteur">{vue.texte}</p>
            <FigurineAuBord f={{ assis: vue.assis, figurine: vue.figurine }} />
            {texte.trim() && <BulleInvite c={{ texte, prive, avec: vue.prenom }} />}
            <FigurineAuBord f={moi} cote="droite" largeur="30%" />
          </div>
          <div className="pcm-modes" role="group" aria-label="Qui écrit">
            <button type="button" className={mode === "ia" ? "on" : ""} onClick={() => void lancer("ia")} disabled={occupe}>
              ✨ L’IA me propose
            </button>
            <button type="button" className={mode === "ecrire" ? "on" : ""} onClick={() => void lancer("ecrire")} disabled={occupe}>
              {P.ecrire}
            </button>
          </div>
          {occupe && mode === "ia" && <p className="pcm-aide">Ta figurine regarde la photo…</p>}
          {mode && !(occupe && mode === "ia") && (
            <>
              <ChoixPhrase mode={mode} propositions={propositions} ton={ton} texte={texte} setTon={setTon} setTexte={setTexte} setIa={setIa} />
              <div className="pcm-modes pcm-qui-voit" role="radiogroup" aria-label="Qui le voit">
                <button type="button" role="radio" aria-checked={!prive} className={prive ? "" : "on"} onClick={() => setPrive(false)}>
                  {P.public}
                  <small>{P.publicAide}</small>
                </button>
                <button type="button" role="radio" aria-checked={prive} className={prive ? "on prive" : ""} onClick={() => setPrive(true)}>
                  {P.prive}
                  <small>{P.priveAide(vue.prenom)}</small>
                </button>
              </div>
              <button type="button" className="pcm-publier" onClick={() => void envoyer()} disabled={occupe || !texte.trim()}>
                {occupe ? "…" : P.commenter}
              </button>
            </>
          )}
        </>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </Feuille>
  );
}

/** « ＋ Créer » : la feuille pour publier une photo. */
function Publier({ ouverte, moi, onFermer, onPubliee }: { ouverte: boolean; moi: Figurine; onFermer: () => void; onPubliee: () => void }) {
  const [photo, setPhoto] = useState("");
  const [mode, setMode] = useState<"ia" | "ecrire" | null>(null);
  const [propositions, setPropositions] = useState<Record<Ton, string> | null>(null);
  const [ton, setTon] = useState<Ton | null>(null);
  const [texte, setTexte] = useState("");
  const [ia, setIa] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const choisirRef = useRef<HTMLInputElement>(null);
  const prendreRef = useRef<HTMLInputElement>(null);

  const remettre = () => {
    setPhoto("");
    setMode(null);
    setPropositions(null);
    setTon(null);
    setTexte("");
    setIa(false);
    setErreur("");
  };
  const fermer = () => {
    if (occupe) return;
    remettre();
    onFermer();
  };

  const recue = async (f: File | undefined) => {
    if (!f) return;
    setErreur("");
    const url = await photoReduite(f);
    if (!url) return setErreur("Cette photo ne passe pas. Choisis-en une autre.");
    setPhoto(url);
    setMode(null);
    setPropositions(null);
    setTon(null);
    setTexte("");
    setIa(false);
  };

  const lancer = async (m: "ia" | "ecrire") => {
    if (!photo || occupe) return;
    setMode(m);
    setErreur("");
    setOccupe(true);
    const r = await appeler<{ propositions?: Record<Ton, string> }>({ action: "proposer", photo, ia: m === "ia" });
    setOccupe(false);
    if (r.error || !r.propositions) {
      setErreur(r.error || P.rate);
      if (m === "ia") setMode(null);
      return;
    }
    if (m === "ia") {
      setPropositions(r.propositions);
      const premier = TONS[0];
      setTon(premier);
      setTexte(r.propositions[premier]);
      setIa(true);
    } else {
      setIa(false);
    }
  };

  const publier = async () => {
    if (occupe) return;
    if (!texte.trim()) return setErreur(P.ecrisDabord);
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ id?: string }>({ action: "publier", texte, ton, ia });
    setOccupe(false);
    if (r.error || !r.id) return setErreur(r.error || "La photo n’est pas partie. Réessaie.");
    remettre();
    onPubliee();
  };

  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre="Publier une photo" className="pcm-feuille">
      <h3 className="tf-feuille-titre">Publier une photo</h3>
      <input ref={choisirRef} type="file" accept="image/*" hidden onChange={(e) => (void recue(e.target.files?.[0]), (e.target.value = ""))} />
      <input ref={prendreRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (void recue(e.target.files?.[0]), (e.target.value = ""))} />
      {!photo ? (
        <div className="pcm-choix">
          <button type="button" className="pcm-gros" onClick={() => choisirRef.current?.click()}>{P.choisir}</button>
          <button type="button" className="pcm-gros" onClick={() => prendreRef.current?.click()}>{P.prendre}</button>
          <p className="pcm-aide">Ta figurine s’assoit sur le bord de ta photo et la commente. Tes proches la voient dans leur fil.</p>
        </div>
      ) : (
        <>
          <div className="pcm-photo pcm-apercu">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pcm-img" src={photo} alt="Ta photo" />
            {texte.trim() && <p className="pcm-bulle">{texte}</p>}
            <FigurineAuBord f={moi} />
          </div>
          <button type="button" className="pcm-lien pcm-autre-photo" onClick={() => choisirRef.current?.click()} disabled={occupe}>
            ↻ une autre photo
          </button>
          <div className="pcm-modes" role="group" aria-label="Qui écrit">
            <button type="button" className={mode === "ia" ? "on" : ""} onClick={() => void lancer("ia")} disabled={occupe}>
              {P.ia}
            </button>
            <button type="button" className={mode === "ecrire" ? "on" : ""} onClick={() => void lancer("ecrire")} disabled={occupe}>
              {P.ecrire}
            </button>
          </div>
          {occupe && mode === "ia" && <p className="pcm-aide">Ta figurine regarde ta photo…</p>}
          {mode && !(occupe && mode === "ia") && (
            <>
              <ChoixPhrase mode={mode} propositions={propositions} ton={ton} texte={texte} setTon={setTon} setTexte={setTexte} setIa={setIa} />
              <button type="button" className="pcm-publier" onClick={() => void publier()} disabled={occupe || !texte.trim()}>
                {occupe ? "…" : P.publier}
              </button>
            </>
          )}
        </>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
    </Feuille>
  );
}

export function FilPhotos() {
  const visible = useContext(OngletVisible);
  const [fil, setFil] = useState<Fil | null>(null);
  const [panne, setPanne] = useState(false);
  const [creer, setCreer] = useState(false);
  const [qui, setQui] = useState<string>("");
  const [juste, setJuste] = useState<"" | "publie" | "commente" | "repondu">("");
  const [aCote, setACote] = useState<PhotoVue | null>(null);
  const [cible, setCible] = useState<{ p: PhotoVue; c: CommentaireVue } | null>(null);
  const [aLire, setALire] = useState<PhotoVue | null>(null);
  const lu = useRef(0);
  const lire = useCallback(async () => {
    lu.current = Date.now();
    try {
      const r = await fetch("/api/direct/photo-commentee", { cache: "no-store" });
      const j = (await r.json()) as Partial<Fil> & { ok?: boolean };
      if (!r.ok || !j.ok) throw new Error();
      setFil({ photos: j.photos ?? [], moi: j.moi ?? { assis: null, figurine: "" } });
      setPanne(false);
    } catch {
      setPanne(true);
    }
  }, []);
  useEffect(() => {
    if (!visible || Date.now() - lu.current <= RELIRE_MS) return;
    const t = window.setTimeout(() => void lire(), 0);
    return () => window.clearTimeout(t);
  }, [visible, lire]);

  if (!fil)
    return (
      <div className="pcm">
        {panne ? (
          <p className="pcm-aide">
            Les photos ne sont pas arrivées. <button type="button" className="pcm-lien" onClick={() => void lire()}>Réessayer</button>
          </p>
        ) : (
          <div className="pcm-attente" aria-label="Chargement" />
        )}
      </div>
    );

  // (les ronds : une figurine par auteur, dans l'ordre du fil)
  const auteurs: { cle: string; prenom: string; figurine: string }[] = [];
  for (const p of fil.photos) {
    const cle = p.moi ? "moi" : p.prenom;
    if (!auteurs.some((a) => a.cle === cle)) auteurs.push({ cle, prenom: p.moi ? "Toi" : p.prenom, figurine: p.figurine });
  }
  const montrees = qui ? fil.photos.filter((p) => (p.moi ? "moi" : p.prenom) === qui) : fil.photos;

  return (
    <div className="pcm">
      <nav className="pcm-ronds" aria-label="Les figurines">
        <button type="button" className="pcm-rond pcm-creer" onClick={() => (setJuste(""), setCreer(true))}>
          <span>＋</span>
          <small>Créer</small>
        </button>
        {auteurs.length > 1 && (
          <button type="button" className={`pcm-rond${qui ? "" : " on"}`} onClick={() => setQui("")}>
            <span>✦</span>
            <small>Toutes</small>
          </button>
        )}
        {auteurs.map((a) => (
          <button key={a.cle} type="button" className={`pcm-rond${qui === a.cle ? " on" : ""}`} onClick={() => setQui(qui === a.cle ? "" : a.cle)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span>{a.figurine ? <img src={a.figurine} alt="" /> : a.prenom.slice(0, 1)}</span>
            <small>{a.prenom}</small>
          </button>
        ))}
      </nav>
      {juste && <p className="pcm-juste">{juste === "publie" ? P.publie : juste === "repondu" ? P.repondu : P.commente}</p>}
      {montrees.length ? montrees.map((p) => <Carte key={p.id} p={p} onAsseoir={(x) => (setJuste(""), setACote(x))} onRepondre={(x, c) => (setJuste(""), setCible({ p: x, c }))} onToutLire={setALire} />) : <p className="pcm-aide pcm-vide">{P.rien}</p>}
      <Repondre
        cible={cible}
        moi={fil.moi}
        onFermer={() => setCible(null)}
        onRepondu={() => {
          setCible(null);
          setJuste("repondu");
          void lire();
        }}
      />
      <ToutLire p={aLire} onFermer={() => setALire(null)} />
      <Asseoir
        p={aCote}
        moi={fil.moi}
        onFermer={() => setACote(null)}
        onAssis={() => {
          setACote(null);
          setJuste("commente");
          void lire();
        }}
      />
      <Publier
        ouverte={creer}
        moi={fil.moi}
        onFermer={() => setCreer(false)}
        onPubliee={() => {
          setCreer(false);
          setJuste("publie");
          setQui("");
          void lire();
        }}
      />
    </div>
  );
}

export const STYLES_PHOTO_COMMENTEE = `
.pcm{display:flex;flex-direction:column;gap:18px;padding:8px 12px 96px;max-width:560px;margin:0 auto}
.pcm-attente{height:320px;border-radius:18px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.12),rgba(255,255,255,.05));background-size:200% 100%;animation:pcm-luit 1.4s linear infinite}
@keyframes pcm-luit{to{background-position:-200% 0}}
.pcm-aide{color:rgba(255,255,255,.72);font-size:14px;line-height:1.4;margin:0}
.pcm-vide{text-align:center;padding:24px 8px}
.pcm-lien{background:none;border:0;color:#ff8fc7;font:inherit;text-decoration:underline;padding:0;cursor:pointer}
.pcm-ronds{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 2px;scrollbar-width:none}
.pcm-ronds::-webkit-scrollbar{display:none}
.pcm-rond{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;color:#fff;cursor:pointer;padding:0;width:64px}
.pcm-rond span{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.18);font-size:22px}
.pcm-rond span img{width:100%;height:100%;object-fit:cover;object-position:top}
.pcm-rond small{font-size:11.5px;opacity:.85;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pcm-rond.on span{border-color:#ff5fa8;box-shadow:0 0 0 2px rgba(255,95,168,.35)}
.pcm-creer span{background:linear-gradient(135deg,#ff5fa8,#ff8a5c);border-color:transparent;font-size:30px;font-weight:300}
.pcm-juste{margin:0;padding:10px 14px;border-radius:12px;background:rgba(80,220,140,.14);color:#9ff0c2;font-weight:600;font-size:14px}
.pcm-carte{display:flex;flex-direction:column;gap:8px}
.pcm-photo{position:relative;border-radius:18px;margin-bottom:calc(34% * 16 / 9 * .28);background:#111}
.pcm-img{display:block;width:100%;aspect-ratio:4 / 5;object-fit:cover;border-radius:18px}
.pcm-assis{position:absolute;left:3%;pointer-events:none;z-index:2}
.pcm-debout{position:absolute;left:4%;bottom:-6px;height:42%;pointer-events:none;z-index:2;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))}
.pcm-bulle{position:absolute;left:34%;right:4%;bottom:16%;margin:0;padding:10px 13px;background:#fff;color:#151515;border-radius:16px;font-size:15px;line-height:1.3;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,.3);z-index:3;overflow-wrap:anywhere}
.pcm-bulle::after{content:"";position:absolute;left:-9px;bottom:14px;border:9px solid transparent;border-right-color:#fff;border-left:0}
.pcm-photo.avec-invite .pcm-bulle-auteur{left:4%;right:38%;bottom:38%}
.pcm-photo.avec-invite .pcm-bulle-auteur::after{left:22px;bottom:-9px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}
.pcm-bulle-invite{left:38%;right:4%;bottom:60%}
.pcm-bulle-invite::after{left:auto;right:26px;bottom:-9px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}
.pcm-bulle-invite.prive{background:#e9e0ff}
.pcm-bulle-invite.prive::after{border-top-color:#e9e0ff}
.pcm-pastille-prive{display:block;font-size:11px;font-weight:700;color:#5b3fb0;margin-bottom:3px}
.pcm-asseoir{align-self:flex-start;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.pcm-qui-voit button{display:flex;flex-direction:column;gap:2px;align-items:center}
.pcm-qui-voit small{font-size:11px;opacity:.7;font-weight:400}
.pcm-qui-voit button.on.prive{background:rgba(160,130,255,.25);border-color:#a98bff}
.pcm-bulle-auteur.prive{background:#e9e0ff}
.pcm-photo.avec-invite .pcm-bulle-auteur.prive::after{border-top-color:#e9e0ff}
.pcm-repond{display:block;font-size:11px;font-weight:700;color:#8a3a66;margin-bottom:3px}
.pcm-actions{display:flex;flex-wrap:wrap;gap:8px}
.pcm-actions .pcm-asseoir small{opacity:.6;font-weight:400;margin-left:4px}
.pcm-asseoir.pcm-discret{background:none;border-color:rgba(255,255,255,.12)}
.pcm-tout{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.pcm-ligne{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.07);font-size:14px;line-height:1.35}
.pcm-ligne b{font-size:12.5px;opacity:.8}
.pcm-ligne.reponse{margin-left:22px;background:rgba(255,95,168,.1)}
.pcm-ligne.prive{background:rgba(160,130,255,.16)}
.pcm-ligne .pcm-pastille-prive{color:#c9b8ff}
.pcm-pied{display:flex;align-items:center;gap:8px;color:#fff;font-size:14px;padding:0 4px}
.pcm-pied small{margin-left:auto;opacity:.6;font-size:12px}
.pcm-ton-pastille{font-size:12px;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.1)}
.pcm-choix{display:flex;flex-direction:column;gap:10px}
.pcm-gros{padding:16px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
.pcm-apercu{margin-bottom:calc(34% * 16 / 9 * .28 + 6px)}
.pcm-autre-photo{display:block;margin:0 0 10px auto;font-size:13px}
.pcm-modes{display:flex;gap:8px;margin-bottom:10px}
.pcm-modes button,.pcm-tons button{flex:1;padding:10px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:14px;cursor:pointer}
.pcm-modes button.on,.pcm-tons button.on{background:rgba(255,95,168,.22);border-color:#ff5fa8}
.pcm-tons{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.pcm-tons button{flex:1 1 30%;font-size:13px;padding:8px 6px}
.pcm-texte{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.25);color:#fff;font:inherit;font-size:15px;padding:10px 12px;resize:none;margin-bottom:10px}
.pcm-publier{width:100%;padding:14px;border-radius:14px;border:0;background:linear-gradient(135deg,#ff5fa8,#ff8a5c);color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
.pcm-publier:disabled,.pcm-modes button:disabled{opacity:.5;cursor:default}
.pcm-erreur{color:#ff9a9a;font-size:14px;margin:10px 0 0}
`;
