"use client";

/**
 * 📎 LE « + » D'UNE CONVERSATION (`docs/univers/album.md` § 17, maquette https://claude.ai/artifact/KZHVHiBA3msdyestXi543a) : une photo ou
 * une vidéo (en grand, les deux Mini-moi assis devant), sa vraie voix (son Mini-moi la dit), une scène jouée dans leur décor, comme un
 * film. Le même pour deux amis, et pour un ami sans compte.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { costume, deQui, type RoleMini } from "@/lib/direct/mini-clikme";
import { decorDe } from "@/lib/direct/mini-decors";
import { CIELS, REPLIQUES, REPLIQUE_MAX, tempsDeLire, type Ciel, type DroitFichiers, type PiecePublique } from "@/lib/direct/mini-pieces";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { SceneMoi } from "./[jeton]/moi-vivant";
import { DateNaissance } from "./date-naissance";
import { Trace } from "./ecrans";
import { Tete, type Tiroir } from "./messagerie";
import { CarteMatin, Matin } from "./matin/matin";
import { CadreVideo, CarteMoment, LeMoment } from "./videos";
import { ADire, preparerPhoto, preparerVideo } from "./preparer";

export type Depot = { seau: string; chemin: string; jeton: string; fichier: string };
/** Celui qui est assis à gauche dans la scène. */
type Gauche = { role: RoleMini; image: string; vie?: ViePublique };
type Jouee = Extract<PiecePublique, { quoi: "joue" }>;
const NOMS: Record<Ciel, string> = { jour: "Jour", nuit: "Nuit", orage: "Orage" };
const OMBRE = { image: costume("normal"), ombre: true };

// ─── ce qu'on voit par-dessus la conversation ────────────────────────────────────────────────────────────────────────────

/** Les deux Mini-moi au bord, dans leur décor ou devant une photo. */
function AuBord({ a, b, fond, ciel, dit, parleur, hauteur, sol }: { a: Gauche; b: { image: string; ombre?: boolean }; fond?: ReactNode; ciel?: Ciel; dit: string; parleur: 0 | 1; hauteur: number; /** ce qu'il reste sous leur muret */ sol: number }) {
  return (
    <div className={`pm-au-bord ${ciel ?? ""}`} style={{ "--sous": `${sol}px` } as CSSProperties}>
      <SceneMoi role={a.role} image={a.image} vie={a.vie} dit={dit} hauteur={hauteur} voisin={b} fond={fond} parleur={parleur} />
      {ciel === "nuit" ? <i className="lune" /> : ciel === "orage" ? <i className="pluie" /> : null}
    </div>
  );
}
function Fermer({ faire, fleche }: { faire: () => void; fleche?: boolean }) {
  return (
    <button type="button" className={fleche ? "pm-fermer gauche" : "pm-fermer"} onClick={faire} aria-label={fleche ? "Retour" : "Fermer"} data-fermer>
      <Trace t={fleche ? "retour" : "croix"} />
    </button>
  );
}
/** 🎬 La scène se joue : une réplique après l'autre, puis `fin`. */
function Film({ x, fermer, fin, points }: { x: Jouee; fermer: () => void; fin?: ReactNode; points?: ReactNode }) {
  const [pas, setPas] = useState(-1);
  const repliques = x.textes.map((t, k) => ({ t, qui: (k % 2) as 0 | 1 })).filter((r) => r.t);
  const r = repliques[pas];
  const fini = pas >= repliques.length;
  const attente = pas < 0 ? 900 : r ? tempsDeLire(r.t) : 0;
  useEffect(() => {
    if (fini) return;
    const t = window.setTimeout(() => setPas((y) => y + 1), attente);
    return () => window.clearTimeout(t);
  }, [pas, fini, attente]);
  return (
    <div className="pm-dessus film" role="dialog" aria-modal="true" aria-label="La scène" data-film={fini ? "fini" : pas}>
      <Fermer faire={fermer} />
      {points}
      <AuBord a={{ role: x.role, image: x.images[0] }} b={x.images[1] ? { image: x.images[1] } : OMBRE} ciel={x.ciel} dit={r?.t ?? ""} parleur={r?.qui ?? 0} hauteur={230} sol={120} />
      <div className="pm-fin">
        {fini ? (
          <>
            {fin}
            <button type="button" className={fin ? "pm-lien" : "pm-pilule"} onClick={() => setPas(-1)} data-revoir>
              Revoir
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
/** ✍️ « On dit quoi ? » : trois répliques, un ciel, puis on la joue avant de l'envoyer. */
const PRET = ["Samedi, je cuisine.", "Alors je mange avant.", "Je le savais !"];
function EcrireScene({ moi, lui, nom, fermer, envoyer }: { moi: Gauche; lui: string; nom: string; fermer: () => void; envoyer: (p: Record<string, unknown>) => Promise<boolean> }) {
  const [textes, setTextes] = useState<string[]>(Array(REPLIQUES).fill(""));
  const [ciel, setCiel] = useState<Ciel>("jour");
  const [joue, setJoue] = useState(false);
  const [part, setPart] = useState(false);
  const prets = textes.map((t) => t.trim());
  if (joue)
    return (
      <Film
        x={{ quoi: "joue", role: moi.role, ciel, textes: prets, images: [moi.image, lui] }}
        fermer={() => setJoue(false)}
        fin={
          <button
            type="button"
            className="pm-btn"
            disabled={part}
            onClick={() => {
              setPart(true);
              void envoyer({ quoi: "joue", role: moi.role, ciel, textes: prets }).then((ok) => (ok ? fermer() : (setPart(false), setJoue(false))));
            }}
            data-envoyer-la-scene
          >
            L’envoyer à {nom}
          </button>
        }
      />
    );
  return (
    <div className="pm-dessus" role="dialog" aria-modal="true" aria-label="Un dialogue à deux">
      <Fermer faire={fermer} fleche />
      <AuBord a={moi} b={lui ? { image: lui } : OMBRE} ciel={ciel} dit="On tourne !" parleur={0} hauteur={184} sol={64} />
      <form
        className="pm-feuille pm-verre"
        onSubmit={(e) => {
          e.preventDefault();
          if (prets.some(Boolean)) setJoue(true);
        }}
      >
        <h2>On dit quoi ?</h2>
        {textes.map((t, k) => (
          <label key={k} className={k % 2 ? "pm-replique autre" : "pm-replique"}>
            <Tete image={k % 2 ? lui : moi.image} taille={40} />
            <input value={t} maxLength={REPLIQUE_MAX} onChange={(e) => setTextes(textes.map((y, i) => (i === k ? e.target.value : y)))} placeholder={PRET[k]} aria-label={k % 2 ? `Ce que dit ${nom}` : "Ce que dit ton Mini-moi"} autoComplete="off" data-replique={k} />
          </label>
        ))}
        <div className="pm-publics" role="group" aria-label="Le ciel">
          {CIELS.map((x) => (
            <button key={x} type="button" aria-pressed={ciel === x} onClick={() => setCiel(x)} data-ciel={x}>
              {NOMS[x]}
            </button>
          ))}
        </div>
        <button type="submit" className="pm-btn" disabled={!prets.some(Boolean)} data-jouer-la-scene>
          Envoyer la scène
        </button>
      </form>
    </div>
  );
}
/** 🖼️ Une photo ou une vidéo en grand, eux deux assis devant ; la toucher les fait partir, ou revenir. */
function EnGrand({ quoi, adresse, a, b, fermer, bas, points }: { quoi: "photo" | "video"; adresse: string; a: Gauche; b?: { image: string; ombre?: boolean }; fermer: () => void; bas?: ReactNode; points?: ReactNode }) {
  const [devant, setDevant] = useState(quoi === "photo");
  // (l'adresse signée change d'un appel à l'autre : la vidéo ne repart pas du début)
  const [src] = useState(adresse);
  const fond = (
    <div className="pm-photo">
      {quoi === "photo" ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="flou" src={src} alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="La photo" />
        </>
      ) : (
        <video src={src} controls={!bas} loop={Boolean(bas)} autoPlay playsInline />
      )}
    </div>
  );
  return (
    <div className="pm-dessus" role="dialog" aria-modal="true" aria-label={quoi === "photo" ? "La photo" : "La vidéo"} data-en-grand={quoi}>
      <Fermer faire={fermer} fleche />
      {points}
      <div className="pm-toucher" onClick={quoi === "photo" ? () => setDevant(!devant) : undefined} data-devant={devant}>
        {devant ? <AuBord a={a} b={b ?? OMBRE} fond={fond} dit={bas ? "Je l’envoie ?" : "Regarde ça !"} parleur={0} hauteur={184} sol={bas ? 96 : 64} /> : fond}
      </div>
      {bas ? <div className="pm-fin sur">{bas}</div> : null}
    </div>
  );
}

// ─── dans la conversation ────────────────────────────────────────────────────────────────────────────────────────────────

const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
const CACHEE = { photo: "Une photo", video: "Une vidéo", vocal: "Un message vocal" };

/**
 * Tout ce qu'il faut à une conversation. `barre` : pour sa `Barre` ; `une` : une pièce dans le fil ; `dessus` : ce qui s'ouvre
 * par-dessus ; `voix` : qui parle en ce moment (une voix s'écoute).
 */
export function usePieces(o: {
  /** le mien, celui de l'autre (vide : on ne peut pas le montrer), et lequel des deux est assis à gauche */
  moi: Gauche | null;
  lui: Gauche | null;
  gauche: "moi" | "lui";
  nom: string;
  fichiers: DroitFichiers;
  /** (il faut un Mini-moi) */
  jouer: boolean;
  /** tout en haut du « + » */
  avant?: Tiroir[];
  plus?: Tiroir[];
  envoyer: (piece: Record<string, unknown>) => Promise<boolean>;
  ouDeposer: (type: string) => Promise<Depot | null>;
  retirer: (id: string) => Promise<boolean>;
  direAge?: (naissance: string) => Promise<boolean>;
}) {
  const [ouvert, setOuvert] = useState<{ quoi: "ecrire" } | { quoi: "age" } | { quoi: "voir"; id: string; mienne: boolean; /** (le premier message d'une lettre ne se retire pas) */ fixe?: boolean; p: Exclude<PiecePublique, { quoi: "vocal" | "cachee" }> } | { quoi: "a-envoyer"; de: "photo" | "video"; adresse: string; film?: Blob } | null>(null);
  const [mot, setMot] = useState("");
  const [part, setPart] = useState("");
  const [naissance, setNaissance] = useState("");
  /** 🌅 combien de fois il l'a revue */
  const [revu, setRevu] = useState(0);
  const [ecoute, setEcoute] = useState<{ id: string; mienne: boolean } | null>(null);
  const son = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => son.current?.pause(), []);
  const fermer = useCallback(() => {
    setOuvert((x) => {
      if (x?.quoi === "a-envoyer" && x.film) URL.revokeObjectURL(x.adresse);
      return null;
    });
    setMot("");
  }, []);
  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [ouvert, fermer]);

  const choisir = async (f: File) => {
    setMot("");
    setPart("Un instant…");
    try {
      if (f.type.startsWith("video/")) {
        const film = await preparerVideo(f);
        setOuvert({ quoi: "a-envoyer", de: "video", adresse: URL.createObjectURL(film), film });
      } else setOuvert({ quoi: "a-envoyer", de: "photo", adresse: await preparerPhoto(f) });
    } catch (e) {
      setMot(e instanceof ADire ? e.message : "Ça n’a pas marché. Réessaie.");
    }
    setPart("");
  };
  const envoyerFichier = async (x: Extract<NonNullable<typeof ouvert>, { quoi: "a-envoyer" }>) => {
    setPart(x.film ? "Ta vidéo part…" : "Ta photo part…");
    let piece: Record<string, unknown> | null = { quoi: "photo", donnees: x.adresse };
    if (x.film) {
      const d = await o.ouDeposer(x.film.type);
      const rate = d ? (await createClient().storage.from(d.seau).uploadToSignedUrl(d.chemin, d.jeton, x.film, { contentType: x.film.type })).error : null;
      if (rate) setMot("Ta vidéo n’est pas partie. Réessaie.");
      piece = d && !rate ? { quoi: "video", fichier: d.fichier } : null;
    }
    const ok = piece ? await o.envoyer(piece) : false;
    setPart("");
    if (ok) fermer();
    // (refusée : ce qu'on lui dit est dans la conversation)
    else setOuvert(null);
  };
  const ecouter = (id: string, mienne: boolean, adresse: string) => {
    son.current?.pause();
    if (ecoute?.id === id) return setEcoute(null);
    const a = new Audio(adresse);
    son.current = a;
    const fini = () => son.current === a && setEcoute(null);
    a.onended = fini;
    setEcoute({ id, mienne });
    a.play().catch(() => {
      fini();
      setMot("Le son ne part pas. Réessaie.");
    });
  };

  const [a, b] = o.gauche === "moi" ? [o.moi, o.lui] : [o.lui, o.moi];
  const assisA: Gauche = a ?? { role: "normal", image: costume("normal") };
  const assisB = b?.image ? { image: b.image } : OMBRE;
  const enlever = (id: string) => void (window.confirm("La retirer ? Elle disparaît pour vous deux.") && o.retirer(id).then((ok) => ok && fermer()));
  const oter = (id: string) => (
    <button type="button" className="pm-oter" onClick={() => enlever(id)} data-retirer-piece>
      Retirer
    </button>
  );
  const x = ouvert;
  const dessus = !x ? null : x.quoi === "age" ? (
    <div className="pm-dessus voile" role="dialog" aria-modal="true" aria-label="Ta date de naissance">
      <Fermer faire={fermer} fleche />
      <div className="pm-feuille pm-verre">
        <h2>Une seule fois, avant les photos</h2>
        <DateNaissance change={setNaissance} />
        <button type="button" className="pm-btn" disabled={!naissance} onClick={() => void o.direAge?.(naissance).then((ok) => ok && fermer())} data-dire-mon-age>
          C’est bon
        </button>
        <p className="pm-sous" style={{ margin: 0 }}>
          On ne la montre à personne.
        </p>
      </div>
    </div>
  ) : x.quoi === "ecrire" ? (
    o.moi ? <EcrireScene moi={o.moi} lui={o.lui?.image ?? ""} nom={o.nom} fermer={fermer} envoyer={o.envoyer} /> : null
  ) : x.quoi === "a-envoyer" ? (
    <EnGrand
      quoi={x.de}
      adresse={x.adresse}
      a={assisA}
      b={assisB}
      fermer={fermer}
      bas={
        <button type="button" className="pm-btn" disabled={Boolean(part)} onClick={() => void envoyerFichier(x)} data-envoyer-piece>
          {part || `L’envoyer à ${o.nom}`}
        </button>
      }
    />
  ) : x.p.quoi === "moment" ? (
    <CadreVideo modal nom={x.p.titre} retour={fermer} droite={x.fixe ? undefined : <span className="pm-vj-oter">{oter(x.id)}</span>}>
      <LeMoment m={x.p} mot={x.p.mot ?? ""} lui={{ role: x.p.role, image: x.p.image }} voisin={(x.mienne ? o.lui : o.moi)?.image ? { image: (x.mienne ? o.lui : o.moi)!.image } : OMBRE} />
    </CadreVideo>
  ) : x.p.quoi === "matin" ? (
    <Matin key={revu} matin={x.p} msg={{ mots: x.p.mot, voix: x.p.voix?.adresse }} chezQui={{ prenom: x.p.pour ?? (x.mienne ? o.nom : ""), image: (x.mienne ? o.lui : o.moi)?.image, deja: x.mienne }} salut={x.mienne ? "…" : `De la part ${deQui(o.nom)}`} fermer={fermer} boutons={[{ nom: "Revoir", cle: "revoir", faire: () => setRevu((n) => n + 1) }, ...(x.fixe ? [] : [{ nom: "Retirer", cle: "retirer", faire: () => enlever(x.id) }])]} />
  ) : x.p.quoi === "joue" ? (
    <Film x={x.p} fermer={fermer} points={oter(x.id)} />
  ) : (
    <EnGrand quoi={x.p.quoi} adresse={x.p.adresse} a={assisA} b={assisB} fermer={fermer} points={oter(x.id)} />
  );

  const une = (id: string, mienne: boolean, p: PiecePublique, fixe?: boolean) => {
    const cote = mienne ? " moi" : "";
    if (p.quoi === "cachee")
      return p.pourquoi === "age" && o.direAge ? (
        <button type="button" className={`pm-mot${cote}`} onClick={() => setOuvert({ quoi: "age" })} data-piece="cachee">
          {CACHEE[p.de]} pour toi
          <small>Dis ton âge pour l’ouvrir</small>
        </button>
      ) : (
        <p className={`pm-mot${cote}`} data-piece="cachee">
          {CACHEE[p.de]}
          <small>On ne peut pas l’ouvrir ici.</small>
        </p>
      );
    if (p.quoi === "vocal") {
      const la = ecoute?.id === id;
      return (
        <div className={`pm-vocal${cote}${la ? " joue" : ""}`} data-piece="vocal">
          <button type="button" onClick={() => ecouter(id, mienne, p.adresse)} aria-label={la ? "Arrêter" : `Écouter ${mienne ? "ta voix" : `la voix ${deQui(o.nom)}`}`} data-ecouter={la ? "joue" : ""}>
            <Trace t={la ? "stop" : "lire"} />
          </button>
          <Ondes id={id} />
          <small>{minutes(p.duree)}</small>
          <button type="button" className="oter" onClick={() => window.confirm("Le retirer ? Il disparaît pour vous deux.") && void o.retirer(id)} aria-label="Retirer" data-retirer-piece>
            <Trace t="croix" taille={16} />
          </button>
        </div>
      );
    }
    const voir = () => setOuvert({ quoi: "voir", id, mienne, fixe, p });
    if (p.quoi === "moment") return <CarteMoment m={p} mot={p.mot} moi={mienne} voir={voir} />;
    if (p.quoi === "matin") return p.acteurs.length ? <CarteMatin m={p} mot={p.mot} voix={Boolean(p.voix)} moi={mienne} voir={voir} /> : <p className={`pm-mot${cote}`}>{p.mot ?? CACHEE.vocal}</p>;
    if (p.quoi === "joue")
      return (
        <button type="button" className={`pm-piece film${cote} ${p.ciel}`} style={{ backgroundImage: `url(${decorDe(p.role).image})` }} onClick={voir} aria-label={mienne ? "Revoir ta scène" : `Voir la scène ${deQui(o.nom)}`} data-piece="joue">
          {[p.images[0], p.images[1]].map((y, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={y || costume("normal")} alt="" className={y ? "" : "ombre"} />
          ))}
          <i>
            <Trace t="lire" />
          </i>
        </button>
      );
    return (
      <button type="button" className={`pm-piece${cote}`} onClick={voir} aria-label={p.quoi === "photo" ? "Voir la photo" : "Voir la vidéo"} data-piece={p.quoi}>
        {p.quoi === "photo" ? (
          <Fixe src={p.adresse} />
        ) : (
          <>
            <Fixe src={p.adresse} film />
            <i>
              <Trace t="lire" />
            </i>
          </>
        )}
      </button>
    );
  };

  const tiroir: Tiroir[] = [
    ...(o.avant ?? []),
    ...(o.fichiers === "oui" ? [{ cle: "photo", nom: "Photo, vidéo", trace: "image", fichier: (f: File) => void choisir(f) } as const] : o.fichiers === "age" ? [{ cle: "photo", nom: "Photo, vidéo", trace: "image", faire: () => setOuvert({ quoi: "age" }) } as const] : []),
    ...(o.jouer && o.moi ? [{ cle: "scene", nom: "Un dialogue à deux", trace: "avec", faire: () => setOuvert({ quoi: "ecrire" }) } as const] : []),
    ...(o.plus ?? []),
  ];
  const voix = ecoute ? ((ecoute.mienne === (o.gauche === "moi") ? 0 : 1) as 0 | 1) : null;
  return {
    dessus,
    une,
    voix,
    attente: ouvert ? "" : part,
    erreur: mot,
    barre: { tiroir, vocal: o.fichiers === "oui" ? (donnees: string) => o.envoyer({ quoi: "vocal", donnees }) : o.fichiers === "age" ? ("age" as const) : undefined, demanderAge: () => setOuvert({ quoi: "age" }), dire: setMot },
  };
}
/** L'image du fil : la première adresse reste (chaque relecture en signe parfois une autre). */
function Fixe({ src, film }: { src: string; film?: boolean }) {
  const [adresse] = useState(src);
  // eslint-disable-next-line @next/next/no-img-element
  return film ? <video src={`${adresse}#t=0.1`} preload="metadata" muted playsInline /> : <img src={adresse} alt="" />;
}
/** Le dessin d'une voix : toujours le même pour un même message. */
function Ondes({ id }: { id: string }) {
  return (
    <span className="ondes" aria-hidden="true">
      {Array.from({ length: 18 }, (_, k) => (
        <i key={k} style={{ height: `${28 + ((id.charCodeAt(k % id.length) * (k + 7)) % 70)}%` }} />
      ))}
    </span>
  );
}
