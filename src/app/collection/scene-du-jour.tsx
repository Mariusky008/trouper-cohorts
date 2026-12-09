"use client";

/**
 * 🎭 L'ONGLET « FIGURINES » : LA SCÈNE DU JOUR (lot SC1, `docs/univers/scene-du-jour.md` ; le serveur :
 * `lib/direct/scene-du-jour-serveur.ts`, la route `/api/direct/scene`).
 *
 * En haut, sa scène (née de son humeur, en un toucher), puis celles de ses amis : « ✨ Entrer dans sa scène », un geste,
 * et l'on est dedans. La scène est une recette (son humeur, les amis entrés et leur geste) que la page joue en 2D, en CSS :
 * rien à calculer sur le serveur. La liste est lue à l'ouverture de l'onglet, puis en y revenant (trente secondes après au
 * plus tôt) : jamais en boucle.
 */
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { DECORS_SCENE, ENVIES_SCENE, GESTES_SCENE, PHRASES_SCENE, SCENE, adresseStudioScene, autreDecor, envieDe, gesteDe, listePrenoms, type CleGesteScene, type QuiScene, type SceneVue, type ScenesDuJour, type VideoScene } from "@/lib/direct/scene-du-jour";
import { humeurDe } from "@/lib/direct/rituel";
import type { Sentiment } from "@/lib/direct/ma-figurine";
import { OngletVisible } from "./guide";
import { Feuille } from "./ma-figurine";
import { ChoixHumeur, choisir, messageErreur } from "./rituel";
import { CLIP, fabriquerClip } from "./clip-du-soir";
import { chargerVideosFigurines } from "./fil-figurines";
import type { VideoFigurine } from "@/lib/direct/videos-figurines";

const ROUTE = "/api/direct/scene";
const RELIRE_MS = 30_000;
/** Envoyé par le rituel quand l'humeur du jour est posée (la scène vient de naître). */
export const EVENEMENT_SCENE_POSEE = "clikme-scene-posee";
// (sa scène part souvent avant que l'onglet ne soit monté — la feuille du matin y mène ensuite : on retient l'instant)
let posteeA = 0;
if (typeof window !== "undefined") window.addEventListener(EVENEMENT_SCENE_POSEE, () => (posteeA = Date.now()));
const vientDePartir = () => Date.now() - posteeA < 60_000;

async function lireScenes(): Promise<ScenesDuJour | null> {
  try {
    const r = await fetch(ROUTE, { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as ScenesDuJour;
  } catch {
    return null;
  }
}
async function poster<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as T & { error?: string };
    return r.ok ? j : { ...j, error: j.error || "Ce n’est pas parti. Réessaie." };
  } catch {
    return { error: "Pas de réseau. Réessaie." } as T & { error?: string };
  }
}

const emojiHumeur = (h: string) => humeurDe(h as Sentiment)?.emoji ?? "";
const nomHumeur = (h: string) => humeurDe(h as Sentiment)?.court ?? "";
const heure = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
};

/** Une figurine, avec son image de secours (sa tête de l'humeur n'est pas toujours faite). */
export function Fig({ src, secours, className, style }: { src: string; secours: string; className: string; style?: React.CSSProperties }) {
  // (l'image qui n'a pas voulu se charger : on prend celle de secours)
  const [ratee, setRatee] = useState("");
  const s = src && ratee !== src ? src : secours;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} style={style} src={s} alt="" draggable={false} onError={() => s !== secours && setRatee(src)} />;
}

/**
 * 🎬 LA SCÈNE, JOUÉE : sa figurine au milieu, son humeur au-dessus ; puis chaque ami entre à son tour, saute, et son
 * geste vole jusqu'à elle — elle sautille de joie. `tour` change : la scène se rejoue.
 */
export function Scene({ v, tour, petite }: { v: Pick<SceneVue, "humeur" | "tete" | "entrees" | "decor"> & { de: { image: string } }; tour: number; petite?: boolean }) {
  // (🎥 une entrée en vidéo arrive avec 🎬 ; la vidéo se regarde sous la scène)
  const entrees = v.entrees.slice(-4);
  const fin = 0.9 + entrees.length * 1.1;
  return (
    <div className={`scd-scene${petite ? " petite" : ""}`} data-humeur={v.humeur} data-decor={v.decor || undefined} key={tour} style={{ ["--fin" as string]: `${fin}s` }}>
      <div className="scd-sol" aria-hidden="true" />
      {v.decor && <span className="scd-decor" aria-hidden="true" />}
      <span className="scd-humeur" aria-hidden="true">
        {emojiHumeur(v.humeur)}
      </span>
      <Fig className={`scd-hote${entrees.length ? " rejoint" : ""}`} src={v.tete} secours={v.de.image} />
      {entrees.map((e, i) => {
        const g = gesteDe(e.geste);
        const d = 0.9 + i * 1.1;
        return (
          <div className="scd-ami" key={e.de.cle} style={{ ["--d" as string]: `${d}s`, ["--x" as string]: `${58 + (i % 2) * 18 - Math.floor(i / 2) * 6}%`, ["--z" as string]: String(10 - i) }}>
            <Fig className="scd-ami-fig" src={e.de.image} secours={e.de.image} />
            <span className={`scd-geste g-${e.geste}`} aria-hidden="true">
              {e.video ? "🎬" : g?.e}
            </span>
          </div>
        );
      })}
      {entrees.length > 0 && <span className="scd-joie" aria-hidden="true" />}
    </div>
  );
}

/** Une carte : qui, son humeur, la scène, et ce qu'on peut y faire. */
function CarteScene({ v, soir, onChange, envoyee = false, sansAmis = false }: { v: SceneVue; soir: boolean; onChange: (v: SceneVue) => void; envoyee?: boolean; sansAmis?: boolean }) {
  const [tour, setTour] = useState(0);
  const [gestes, setGestes] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [juste, setJuste] = useState(false);
  const [quiVoit, setQuiVoit] = useState(false);
  const dedans = v.entrees.some((e) => e.moi);
  const prenoms = v.entrees.map((e) => e.de.prenom);
  async function entrer(g: CleGesteScene) {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ scene?: SceneVue }>({ action: "entrer", cle: v.de.cle, geste: g });
    setEnvoi(false);
    if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    setGestes(false);
    setJuste(true);
    onChange(j.scene);
    setTour((t) => t + 1);
  }
  return (
    <article className={`scd-carte${v.moi ? " moi" : ""}`} data-scene={v.de.cle}>
      {v.moi && envoyee && (
        <p className="scd-envoyee" data-envoyee>
          {sansAmis ? (
            <>
              <b>✓ Ta scène est prête.</b> Envoie-la par WhatsApp : on y entre sans compte.
            </>
          ) : (
            <>
              <b>✓ Envoyée</b> {v.seulement?.length ? `🔒 Ta scène est chez ${listePrenoms(v.seulement.map((q) => q.prenom))}` : "Ta scène est chez tous tes amis"}
            </>
          )}
        </p>
      )}
      <header>
        <Fig className="scd-avatar" src={v.de.image} secours={v.de.image} />
        <b>{v.moi ? PHRASES_SCENE.maScene : v.de.prenom}</b>
        <small>
          · {emojiHumeur(v.humeur)} {nomHumeur(v.humeur)} · {heure(v.le)}
        </small>
        {!v.moi && v.prive && <span className="scd-prive">{PHRASES_SCENE.pourToiSeul}</span>}
      </header>
      {envieDe(v.envie) && (
        <p className="scd-envie" data-envie={v.envie}>
          {envieDe(v.envie)?.e} {envieDe(v.envie)?.nom}
        </p>
      )}
      <Scene v={v} tour={tour} />
      <VideosDeLaScene v={v} />
      <div className="scd-rangee">
        <button type="button" className="scd-puce" onClick={() => setTour((t) => t + 1)}>
          ▶ Rejouer
        </button>
        {v.moi && !soir && <EnvoyerLeLien prenom={v.de.prenom} />}
        {v.moi && !soir && (
          <a className="scd-puce scd-studio" href={adresseStudioScene("moi")} data-la-ou-je-suis>
            {PHRASES_SCENE.laOuJeSuis}
          </a>
        )}
        {v.moi && (
          <button type="button" className="scd-puce" onClick={() => setQuiVoit(true)}>
            {v.seulement?.length ? `🔒 Seulement ${listePrenoms(v.seulement.map((q) => q.prenom))}` : `${PHRASES_SCENE.quiLaVoit} : tous tes amis`}
          </button>
        )}
      </div>
      {v.moi && !soir && <HabillerMaScene v={v} onChange={onChange} onRejouer={() => setTour((t) => t + 1)} ouvertDAbord={envoyee} />}
      {!soir && <p className="scd-annonce">{v.moi ? (prenoms.length ? PHRASES_SCENE.annonceMoiAvec(prenoms) : PHRASES_SCENE.annonceMoi) : PHRASES_SCENE.annonceAmi}</p>}
      {v.moi && !prenoms.length && !soir && <p className="scd-aide">{PHRASES_SCENE.personne}</p>}
      {/* 🌙 (lot SC3) 21 h : le clip de sa journée, s'il y a quelqu'un dedans (sinon rien, et aucun message triste) */}
      {v.moi && soir && prenoms.length > 0 && <ClipDuSoir v={v} />}
      {!v.moi && prenoms.length > 0 && (
        <p className="scd-aide">
          Déjà dedans : {listePrenoms(v.entrees.map((e) => (e.moi ? "toi" : e.de.prenom)))}
        </p>
      )}
      {!v.moi && juste && <p className="scd-ok">✓ {PHRASES_SCENE.entre(v.de.prenom)}</p>}
      {!v.moi && !soir && (
        <>
          {!gestes ? (
            <button type="button" className={`scd-entrer${dedans ? " discret" : ""}`} onClick={() => setGestes(true)}>
              {dedans ? PHRASES_SCENE.rentrer : PHRASES_SCENE.entrer}
            </button>
          ) : (
            <div className="scd-gestes">
              <p>⏱ {PHRASES_SCENE.touche}</p>
              <div>
                {GESTES_SCENE.map((g) => (
                  <button key={g.cle} type="button" disabled={envoi} onClick={() => void entrer(g.cle)}>
                    <i>{g.e}</i>
                    {g.nom}
                  </button>
                ))}
              </div>
              <a className="scd-lien scd-en-video" href={adresseStudioScene(v.de.cle)} data-entrer-video>
                {PHRASES_SCENE.enVideo}
              </a>
            </div>
          )}
          {erreur && <p className="scd-erreur">{erreur}</p>}
        </>
      )}
      {v.moi && <QuiLaVoit ouverte={quiVoit} v={v} onFermer={() => setQuiVoit(false)} onChange={onChange} />}
    </article>
  );
}

/** 🎥 (lot SC5b) Les vidéos de la scène (« Là où je suis », et celles des amis entrés en vidéo) : on les regarde ici. */
function VideosDeLaScene({ v }: { v: SceneVue }) {
  const [vue, setVue] = useState<{ prenom: string; video: VideoScene } | null>(null);
  const l = [...(v.video ? [{ cle: "moi", prenom: v.moi ? "toi" : v.de.prenom, video: v.video }] : []), ...v.entrees.filter((e) => e.video).map((e) => ({ cle: e.de.cle, prenom: e.moi ? "toi" : e.de.prenom, video: e.video as VideoScene }))];
  if (!l.length) return null;
  return (
    <>
      <div className="scd-films">
        {l.map((x) => (
          <button key={x.cle} type="button" onClick={() => setVue(x)} data-video-scene={x.cle}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.video.vignette} alt="" />
            <span>{x.prenom === "toi" ? "▶ Ta vidéo" : PHRASES_SCENE.voirVideo(x.prenom)}</span>
          </button>
        ))}
      </div>
      <Feuille ouverte={Boolean(vue)} onFermer={() => setVue(null)} titre={vue ? (vue.prenom === "toi" ? "Ta vidéo" : `La vidéo de ${vue.prenom}`) : ""}>
        {vue && <video className="scd-film" src={vue.video.url} poster={vue.video.vignette} controls autoPlay playsInline />}
      </Feuille>
    </>
  );
}

/**
 * ☀️ FAIRE SA SCÈNE (l'étape 1 de la maquette validée le 9 décembre 2026) : « Comment tu te sens ce matin ? », ses
 * visages, et UN toucher : sa scène part chez tous ses amis et se joue ici même (déjà dite ce matin : elle est
 * reprise d'un toucher aussi).
 */
function FaireMaScene({ humeur }: { humeur: string | null }) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  async function surChoix(v: Sentiment) {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      await choisir(v);
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }
  return (
    <article className="scd-carte moi vide scd-faire" data-faire-scene>
      <b className="scd-question">Comment tu te sens ce matin ?</b>
      <p className="scd-annonce">⏱ Un toucher : ta scène part chez tous tes amis</p>
      <div className={`scd-visages${envoi ? " envoi" : ""}`}>
        <ChoixHumeur choisie={(humeur as Sentiment | null) ?? null} onChoisi={(v) => void surChoix(v)} />
      </div>
      {envoi && <p className="scd-aide">Ta scène part…</p>}
      {erreur && <p className="scd-erreur">{erreur}</p>}
    </article>
  );
}

/**
 * 🎲 (lot SC5) Habiller sa scène, si on veut : un décor (ou 🎲 au hasard) et ce dont on a envie aujourd'hui. Rien
 * d'obligatoire : la scène est déjà partie au toucher de l'humeur (règle des 10 s).
 */
function HabillerMaScene({ v, onChange, onRejouer, ouvertDAbord = false }: { v: SceneVue; onChange: (v: SceneVue) => void; onRejouer: () => void; ouvertDAbord?: boolean }) {
  const [ouvert, setOuvert] = useState(ouvertDAbord);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  async function changer(corps: Record<string, unknown>) {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ scene?: SceneVue }>(corps);
    setEnvoi(false);
    if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    onChange(j.scene);
    onRejouer();
  }
  const decor = v.decor || "piece";
  if (!ouvert)
    return (
      <button type="button" className="scd-puce scd-habiller" onClick={() => setOuvert(true)} data-habiller>
        🎨 Décor et envie <small>(si tu veux)</small>
      </button>
    );
  return (
    <div className="scd-habits" data-habits>
      <p>Si tu veux, change le décor (rien d’obligatoire) :</p>
      <div className="scd-chips">
        {DECORS_SCENE.map((d) => (
          <button key={d.cle} type="button" className={d.cle === decor ? "pris" : ""} disabled={envoi} onClick={() => d.cle !== decor && void changer({ action: "decor", decor: d.cle })} data-decor-choix={d.cle}>
            {d.e} {d.nom}
          </button>
        ))}
        <button type="button" disabled={envoi} onClick={() => void changer({ action: "decor", decor: autreDecor(decor) })} data-decor-hasard>
          🎲 Au hasard
        </button>
      </div>
      <p>Ce dont tu as envie (si tu veux) :</p>
      <div className="scd-chips">
        {ENVIES_SCENE.map((e) => (
          <button key={e.cle} type="button" className={e.cle === v.envie ? "pris" : ""} disabled={envoi} onClick={() => void changer({ action: "envie", envie: e.cle === v.envie ? null : e.cle })} data-envie-choix={e.cle}>
            {e.e} {e.nom}
          </button>
        ))}
      </div>
      {erreur && <p className="scd-erreur">{erreur}</p>}
      <button type="button" className="scd-lien" onClick={() => setOuvert(false)}>
        C’est bon
      </button>
    </div>
  );
}

/**
 * 🔗 (lot SC2) « Envoyer à quelqu'un sans ClikMe » : le lien de sa scène, par la feuille de partage du téléphone (sinon
 * WhatsApp). Celui qui l'ouvre entre d'un geste, sans compte (`app/scene/[id]`).
 */
function EnvoyerLeLien({ prenom }: { prenom: string }) {
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  async function envoyer() {
    if (envoi) return;
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ url?: string }>({ action: "lien" });
    setEnvoi(false);
    if (!j.url) return setErreur(j.error || "Le lien n’est pas prêt. Réessaie.");
    const texte = PHRASES_SCENE.messageLien(prenom);
    try {
      if (navigator.share) return void (await navigator.share({ text: texte, url: j.url }));
    } catch {
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${texte} ${j.url}`)}`, "_blank", "noopener");
  }
  return (
    <>
      <button type="button" className="scd-puce scd-whatsapp" disabled={envoi} onClick={() => void envoyer()} data-envoyer-lien>
        {PHRASES_SCENE.envoyerWhatsApp}
      </button>
      {erreur && <p className="scd-erreur">{erreur}</p>}
    </>
  );
}

/**
 * 🌙 (lot SC3) LE CLIP DU SOIR : passé 21 h, sa scène se ferme en clip de 10 s, fabriqué dans le téléphone au toucher
 * « ▶ Voir mon clip » (la musique ne peut partir que dans un toucher). Puis le partager (story, WhatsApp) ou le garder.
 */
function ClipDuSoir({ v }: { v: SceneVue }) {
  const [etat, setEtat] = useState<"pret" | "fabrique" | "fait" | "rate">("pret");
  const [fichier, setFichier] = useState<File | null>(null);
  const [adresse, setAdresse] = useState("");
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => () => void (adresse && URL.revokeObjectURL(adresse)), [adresse]);
  async function fabriquer() {
    setEtat("fabrique");
    let ctx: AudioContext | null = null;
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      ctx = C ? new C() : null;
      await ctx?.resume();
    } catch {
      ctx = null;
    }
    const police = getComputedStyle(boite.current ?? document.body).fontFamily || "sans-serif";
    const f = await fabriquerClip({ scene: v, police, ctx }).catch(() => null);
    void ctx?.close().catch(() => undefined);
    if (!f) return setEtat("rate");
    setFichier(f);
    setAdresse(URL.createObjectURL(f));
    setEtat("fait");
  }
  async function partager() {
    if (!fichier) return;
    try {
      if (navigator.canShare?.({ files: [fichier] })) return void (await navigator.share({ files: [fichier], text: "Ma journée sur ClikMe" }));
    } catch {
      return;
    }
    garder();
  }
  function garder() {
    if (!adresse || !fichier) return;
    const a = document.createElement("a");
    a.href = adresse;
    a.download = fichier.name;
    a.click();
  }
  const prenoms = listePrenoms(v.entrees.map((e) => e.de.prenom));
  return (
    <div className="scd-clip" ref={boite} data-clip>
      <p className="scd-clip-titre">🌙 Ta journée est prête : ton clip de {Math.round(CLIP.ms / 1000)} s, avec {prenoms}</p>
      {etat === "fait" && adresse ? (
        <>
          <video className="scd-clip-video" src={adresse} controls playsInline autoPlay />
          <div className="scd-rangee">
            <button type="button" className="scd-puce scd-whatsapp" onClick={() => void partager()}>
              📤 Story ou WhatsApp
            </button>
            <button type="button" className="scd-puce" onClick={garder}>
              📌 Garder
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="scd-entrer" disabled={etat === "fabrique"} onClick={() => void fabriquer()}>
          {etat === "fabrique" ? "🎬 Ton clip se fabrique…" : "▶ Voir mon clip"}
        </button>
      )}
      {etat === "rate" && <p className="scd-erreur">Ce téléphone ne sait pas fabriquer le clip. Essaie depuis un autre navigateur.</p>}
    </div>
  );
}

/** 🔒 « Qui la voit » : tous ses amis (d'office), ou seulement une à cinq personnes. */
function QuiLaVoit({ ouverte, v, onFermer, onChange }: { ouverte: boolean; v: SceneVue; onFermer: () => void; onChange: (v: SceneVue) => void }) {
  const [amis, setAmis] = useState<QuiScene[] | null>(null);
  const [seulement, setSeulement] = useState(Boolean(v.seulement?.length));
  const [choisis, setChoisis] = useState<Set<string>>(() => new Set((v.seulement ?? []).map((q) => q.cle)));
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  useEffect(() => {
    if (!ouverte || amis) return;
    void fetch(`${ROUTE}?amis=1`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { amis?: QuiScene[] }) => setAmis(Array.isArray(j.amis) ? j.amis : []))
      .catch(() => setAmis([]));
  }, [ouverte, amis]);
  const basculer = (cle: string) =>
    setChoisis((c) => {
      const n = new Set(c);
      if (n.has(cle)) n.delete(cle);
      else if (n.size < SCENE.seulementMax) n.add(cle);
      return n;
    });
  async function garder() {
    setEnvoi(true);
    setErreur("");
    const j = await poster<{ scene?: SceneVue }>({ action: "pour", cles: seulement ? [...choisis] : "amis" });
    setEnvoi(false);
    if (!j.scene) return setErreur(j.error || "Ce n’est pas parti. Réessaie.");
    onChange(j.scene);
    onFermer();
  }
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre="Qui voit ta scène" className="scd-feuille">
      <div className="scd-qui">
        <button type="button" className={`scd-choix${!seulement ? " pris" : ""}`} onClick={() => setSeulement(false)}>
          <i>👯</i>
          <span>
            <b>{PHRASES_SCENE.tousMesAmis}</b>
            <small>Tout en haut de leur onglet Figurines</small>
          </span>
        </button>
        <button type="button" className={`scd-choix${seulement ? " pris" : ""}`} onClick={() => setSeulement(true)}>
          <i>🔒</i>
          <span>
            <b>{PHRASES_SCENE.seulement}</b>
            <small>Une à cinq personnes. Les autres ne la voient pas</small>
          </span>
        </button>
        {seulement &&
          (amis === null ? (
            <p className="scd-aide">…</p>
          ) : amis.length ? (
            <div className="scd-tetes">
              {amis.map((a) => (
                <button key={a.cle} type="button" className={choisis.has(a.cle) ? "pris" : ""} onClick={() => basculer(a.cle)}>
                  <Fig className="scd-avatar" src={a.image} secours={a.image} />
                  {a.prenom}
                </button>
              ))}
            </div>
          ) : (
            <p className="scd-aide">{PHRASES_SCENE.aucunAmi}</p>
          ))}
        {erreur && <p className="scd-erreur">{erreur}</p>}
        <button type="button" className="scd-entrer" disabled={envoi || (seulement && !choisis.size)} onClick={() => void garder()}>
          {seulement ? `Seulement ${listePrenoms((amis ?? []).filter((a) => choisis.has(a.cle)).map((a) => a.prenom)) || "…"}` : "Tous mes amis"}
        </button>
      </div>
    </Feuille>
  );
}

/**
 * 🎥 (lot SC4) LES VIDÉOS ＋ CRÉER, SOUS LES SCÈNES : celles de ses amis d'abord, puis celles des autres figurines de sa
 * maison (les mêmes que l'onglet Figurines de Découvrir, lues une fois). Une vignette touchée : la vidéo, dans sa salle.
 */
function VideosDesFigurines({ connus, onVoir }: { connus: string[]; onVoir: (id?: string) => void }) {
  const visible = useContext(OngletVisible);
  const [videos, setVideos] = useState<VideoFigurine[] | null>(null);
  const lues = useRef(false);
  useEffect(() => {
    if (!visible || lues.current) return;
    lues.current = true;
    let fini = false;
    void chargerVideosFigurines().then((l) => !fini && setVideos(l));
    return () => {
      fini = true;
    };
  }, [visible]);
  if (videos === null) return null;
  if (!videos.length)
    return (
      <button type="button" className="scd-videos" onClick={() => onVoir()}>
        <i>🎥</i>
        <span>
          <b>Les vidéos des figurines</b>
          <small>Ceux que tu connais d’abord, puis ta maison</small>
        </span>
        <em>›</em>
      </button>
    );
  const set = new Set(connus);
  const amis = videos.filter((v) => v.moi || set.has(v.cle));
  const autres = videos.filter((v) => !v.moi && !set.has(v.cle));
  const grille = (l: VideoFigurine[]) => (
    <div className="scd-grille">
      {l.map((v) => (
        <button key={v.id} type="button" onClick={() => onVoir(v.id)} data-video-figurine={v.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={v.vignette} alt="" loading="lazy" />
          <span>
            {v.moi ? "Toi" : v.prenom}
            {v.reponses?.length ? ` · ↩ ${v.reponses.length}` : ""}
          </span>
        </button>
      ))}
    </div>
  );
  return (
    <>
      {amis.length > 0 && (
        <>
          <h2 className="scd-titre">🎥 Les vidéos de ceux que tu connais</h2>
          {grille(amis)}
        </>
      )}
      {autres.length > 0 && (
        <>
          <h2 className="scd-titre">🏠 Les autres figurines de ta maison</h2>
          {grille(autres)}
        </>
      )}
    </>
  );
}

/** 🎭 L'onglet. `onVideos` : une vidéo ＋ Créer (ou toutes), dans l'onglet Figurines de Découvrir, qui la joue avec sa salle. */
export function OngletFigurines({ onVideos }: { onVideos: (id?: string) => void }) {
  const visible = useContext(OngletVisible);
  const [etat, setEtat] = useState<ScenesDuJour | null>(null);
  const [panne, setPanne] = useState(false);
  // (🎭 sa scène vient de partir, ici même : « ✓ Envoyée », le décor et l'envie déjà ouverts — l'étape 2 de la maquette)
  const [juste, setJuste] = useState(vientDePartir);
  const lu = useRef(0);
  const lire = useCallback(async () => {
    lu.current = Date.now();
    const j = await lireScenes();
    if (j) {
      setEtat(j);
      setPanne(false);
    } else setPanne(true);
  }, []);
  useEffect(() => {
    if (!visible || Date.now() - lu.current <= RELIRE_MS) return;
    const t = window.setTimeout(() => void lire(), 0);
    return () => window.clearTimeout(t);
  }, [visible, lire]);
  useEffect(() => {
    // (sa scène vient de partir, d'ici ou de la feuille du matin : « ✓ Envoyée », l'étape 2 de la maquette)
    const relire = () => (setJuste(true), void lire());
    window.addEventListener(EVENEMENT_SCENE_POSEE, relire);
    return () => window.removeEventListener(EVENEMENT_SCENE_POSEE, relire);
  }, [lire]);
  const remplacer = (v: SceneVue) =>
    setEtat((e) => (!e ? e : v.moi ? { ...e, mienne: v } : { ...e, amis: e.amis.map((x) => (x.de.cle === v.de.cle ? v : x)) }));

  if (!etat) return <div className="scd">{panne ? <p className="scd-aide">Les scènes ne sont pas arrivées. <button type="button" className="scd-lien" onClick={() => void lire()}>Réessayer</button></p> : <div className="scd-attente" aria-label="Chargement" />}</div>;
  return (
    <div className="scd">
      {etat.soir && <p className="scd-soir">{PHRASES_SCENE.apres21}</p>}
      {etat.mienne ? (
        <CarteScene v={etat.mienne} soir={etat.soir} onChange={remplacer} envoyee={juste} sansAmis={!(etat.connus ?? []).length} />
      ) : (
        !etat.soir && (
<FaireMaScene humeur={etat.humeur} />
        )
      )}
      {etat.amis.length > 0 && <h2 className="scd-titre">Les scènes de tes amis</h2>}
      {etat.amis.map((v) => (
        <CarteScene key={v.de.cle} v={v} soir={etat.soir} onChange={remplacer} />
      ))}
      {!etat.amis.length && <p className="scd-aide">{PHRASES_SCENE.amisVides}</p>}
      <VideosDesFigurines connus={etat.connus ?? []} onVoir={onVideos} />
    </div>
  );
}

export const STYLES_SCENE_DU_JOUR = `
.scd{display:flex;flex-direction:column;gap:14px;max-width:540px;margin:0 auto;padding-bottom:10px}
.scd-titre{margin:8px 2px 0;font-size:15px;font-weight:900;color:#F2C46B}
.scd-carte{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:22px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,200,230,.1)}
.scd-carte.moi{background:linear-gradient(160deg,rgba(255,46,154,.16),rgba(242,196,107,.08));box-shadow:inset 0 0 0 1px rgba(255,46,154,.35)}
.scd-carte.vide{align-items:flex-start}
.scd-carte header{display:flex;align-items:center;gap:8px;min-width:0}
.scd-carte header b{font-size:15px}
.scd-carte header small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#D9C3CB;font-size:12.5px}
.scd-avatar{flex:none;width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a1530}
.scd-prive{margin-left:auto;flex:none;padding:3px 9px;border-radius:999px;background:rgba(242,196,107,.18);color:#F2C46B;font-size:11.5px;font-weight:800}
.scd-scene{position:relative;overflow:hidden;aspect-ratio:4/3.4;border-radius:18px;container-type:inline-size;
  background:radial-gradient(70% 55% at 30% 30%,rgba(255,200,150,.35),transparent 70%),linear-gradient(180deg,#4a2238,#2a0f22 62%,#1d0a17)}
.scd-scene[data-humeur=tristesse],.scd-scene[data-humeur=tete]{background:radial-gradient(70% 55% at 30% 30%,rgba(140,170,255,.3),transparent 70%),linear-gradient(180deg,#243049,#161b30 62%,#10121f)}
.scd-scene[data-humeur=colere]{background:radial-gradient(70% 55% at 30% 30%,rgba(255,110,90,.35),transparent 70%),linear-gradient(180deg,#4a1d1d,#2a0f12 62%,#1d0a0c)}
.scd-sol{position:absolute;left:-10%;right:-10%;bottom:-16%;height:38%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,180,210,.16),transparent)}
.scd-humeur{position:absolute;left:8%;top:7%;font-size:11cqw;animation:scd-flotte 3s ease-in-out infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4))}
.scd-hote{position:absolute;left:50%;bottom:4%;height:78%;transform:translateX(-50%);transform-origin:50% 100%;animation:scd-respire 3.2s ease-in-out infinite;filter:drop-shadow(0 10px 14px rgba(0,0,0,.45))}
.scd-hote.rejoint{left:34%;animation:scd-glisse .7s cubic-bezier(.2,.9,.3,1) both,scd-joie-saut .5s ease-out var(--fin) 3 both}
.scd-ami{position:absolute;left:var(--x);bottom:4%;height:62%;aspect-ratio:3/4;transform:translateX(-50%);z-index:var(--z);animation:scd-arrive .9s cubic-bezier(.2,1.3,.4,1) var(--d) both}
.scd-ami-fig{display:block;height:100%;margin:0 auto;filter:drop-shadow(0 8px 12px rgba(0,0,0,.45))}
.scd-geste{position:absolute;left:10%;top:18%;font-size:10cqw;opacity:0;animation:scd-lance 1s cubic-bezier(.3,.7,.4,1) calc(var(--d) + .55s) both}
.scd-joie{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 34% 45%,rgba(255,220,120,.45),transparent 45%);opacity:0;animation:scd-flash 1.4s ease-out var(--fin) both}
.scd-rangee{display:flex;flex-wrap:wrap;gap:7px}
.scd-puce{min-height:36px;padding:6px 13px;border:0;border-radius:999px;background:rgba(255,255,255,.09);color:#FFF4E6;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.scd-whatsapp{background:rgba(37,211,102,.16);color:#9CF2BC}
.scd-clip{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:18px;background:linear-gradient(160deg,rgba(120,140,255,.18),rgba(255,46,154,.12))}
.scd-clip-titre{margin:0;font-weight:900;color:#E3E8FF}
.scd-clip-video{width:min(100%,280px);aspect-ratio:9/16;align-self:center;border-radius:16px;background:#000}
.scd-annonce{margin:0;color:#FFB547;font-weight:800;font-size:14px}
.scd-aide{margin:0;color:#D9C3CB;font-size:13.5px}
.scd-ok{margin:0;color:#7CE3B0;font-weight:800;font-size:14px}
.scd-erreur{margin:0;color:#FF8FB1;font-weight:700;font-size:13.5px}
.scd-soir{margin:0;padding:10px 14px;border-radius:16px;background:rgba(120,140,255,.14);color:#C9D2FF;font-weight:700}
.scd-entrer{min-height:48px;padding:10px 18px;border:0;border-radius:16px;background:linear-gradient(135deg,#FF2E9A,#FF7A59);color:#fff;font:inherit;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 10px 22px -12px rgba(255,46,154,.9)}
.scd-entrer.discret{background:rgba(255,255,255,.09);box-shadow:none;font-size:14px;min-height:42px}
.scd-entrer:disabled{opacity:.55}
.scd-gestes p{margin:0 0 7px;color:#FFB547;font-weight:800;font-size:14px}
.scd-gestes div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.scd-gestes button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}
.scd-gestes button i{font-style:normal;font-size:26px;line-height:1.1}
.scd-gestes button:active{transform:scale(.94)}
.scd-videos{display:flex;align-items:center;gap:12px;padding:14px;border:0;border-radius:20px;background:rgba(255,255,255,.06);color:#FFF4E6;font:inherit;text-align:left;cursor:pointer}
.scd-videos i{font-style:normal;font-size:26px}
.scd-videos span{display:flex;flex-direction:column;flex:1}
.scd-videos small{color:#D9C3CB}
.scd-videos em{font-style:normal;font-size:24px;color:#F2C46B}
.scd-grille{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.scd-grille button{position:relative;overflow:hidden;aspect-ratio:9/16;padding:0;border:0;border-radius:14px;background:#2a0f22;cursor:pointer}
.scd-grille img{display:block;width:100%;height:100%;object-fit:cover}
.scd-grille span{position:absolute;left:0;right:0;bottom:0;padding:16px 7px 6px;background:linear-gradient(transparent,rgba(0,0,0,.75));color:#FFF4E6;font-size:12px;font-weight:800;text-align:left}
.scd-lien{padding:0;border:0;background:none;color:#F2C46B;font:inherit;font-weight:800;text-decoration:underline;cursor:pointer}
.scd-attente{height:260px;border-radius:22px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.1),rgba(255,255,255,.05));background-size:200% 100%;animation:scd-brille 1.4s linear infinite}
.scd-qui{display:flex;flex-direction:column;gap:9px}
.scd-choix{display:flex;align-items:center;gap:12px;padding:12px;border:0;border-radius:16px;background:rgba(255,255,255,.07);color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 2px transparent}
.scd-choix.pris{box-shadow:inset 0 0 0 2px #FF2E9A}
.scd-choix i{font-style:normal;font-size:24px}
.scd-choix span{display:flex;flex-direction:column}
.scd-choix small{color:#D9C3CB}
.scd-tetes{display:flex;flex-wrap:wrap;gap:8px}
.scd-tetes button{display:flex;flex-direction:column;align-items:center;gap:3px;width:68px;padding:6px 2px;border:0;border-radius:14px;background:none;color:#FFF4E6;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
.scd-tetes button .scd-avatar{width:48px;height:48px;box-shadow:0 0 0 3px transparent}
.scd-tetes button.pris .scd-avatar{box-shadow:0 0 0 3px #FF2E9A}
.scd-envie{margin:0;align-self:flex-start;padding:4px 11px;border-radius:999px;background:rgba(242,196,107,.16);color:#F2C46B;font-size:13px;font-weight:800}
.scd-habiller small{font-weight:600;color:#D9C3CB}
.scd-habits{display:flex;flex-direction:column;gap:7px;padding:10px;border-radius:16px;background:rgba(255,255,255,.05)}
.scd-habits>p{margin:0;color:#F2C46B;font-weight:800;font-size:13px}
.scd-chips{display:flex;flex-wrap:wrap;gap:6px}
.scd-chips button{min-height:34px;padding:5px 11px;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
.scd-chips button.pris{background:rgba(255,46,154,.3);box-shadow:inset 0 0 0 2px #FF2E9A}
.scd-chips button:disabled{opacity:.6}
.scd-scene[data-decor=couette]{background:radial-gradient(60% 40% at 70% 20%,rgba(255,220,170,.35),transparent 70%),linear-gradient(180deg,#5a3a5e,#3a2440 58%,#e9d6f0 58.5%,#c9b3d6)}
.scd-scene[data-decor=parc]{background:radial-gradient(18% 14% at 82% 16%,#FFE79A,transparent 70%),linear-gradient(180deg,#7cc4f0,#bfe6ff 55%,#5fb36a 55.5%,#3d8a4a)}
.scd-scene[data-decor=bureau]{background:linear-gradient(180deg,#2d3a52,#3b4b68 60%,#8a6a4a 60.5%,#6a4f36)}
.scd-scene[data-decor=cuisine]{background:repeating-linear-gradient(90deg,rgba(255,255,255,.06) 0 22px,transparent 22px 44px),linear-gradient(180deg,#f0c98a,#e0a96a 60%,#b9583f 60.5%,#8e3f2d)}
.scd-scene[data-decor=nuit]{background:radial-gradient(1.5px 1.5px at 20% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 70% 12%,#fff,transparent),radial-gradient(2px 2px at 45% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 85% 40%,#fff,transparent),radial-gradient(14% 11% at 80% 18%,#FFF3C4,transparent 70%),linear-gradient(180deg,#0d1640,#1b1f4a 62%,#10122a)}
.scd-decor{position:absolute;right:5%;top:6%;font-size:13cqw;opacity:.9;pointer-events:none}
.scd-scene[data-decor=couette] .scd-decor::after{content:"🛏️"}
.scd-scene[data-decor=parc] .scd-decor::after{content:"🌳"}
.scd-scene[data-decor=bureau] .scd-decor::after{content:"💻"}
.scd-scene[data-decor=cuisine] .scd-decor::after{content:"🍳"}
.scd-scene[data-decor=nuit] .scd-decor::after{content:"🌙"}
.scd-films{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
.scd-films button{position:relative;flex:none;width:96px;aspect-ratio:9/14;overflow:hidden;padding:0;border:0;border-radius:14px;background:#2a0f22;cursor:pointer}
.scd-films img{display:block;width:100%;height:100%;object-fit:cover}
.scd-films span{position:absolute;left:0;right:0;bottom:0;padding:14px 6px 5px;background:linear-gradient(transparent,rgba(0,0,0,.78));color:#FFF4E6;font-size:11.5px;font-weight:800;text-align:left}
.scd-film{display:block;width:100%;max-height:70vh;border-radius:16px;background:#000}
.scd-studio{display:inline-flex;align-items:center;text-decoration:none}
.scd-en-video{display:inline-block;margin-top:9px;font-size:14px;text-decoration:none}
.scd-faire{gap:10px}
.scd-question{font-size:19px;font-weight:900;line-height:1.15}
.scd-visages{width:100%}
.scd-visages.envoi{opacity:.6;pointer-events:none}
.scd-envoyee{margin:0;padding:9px 12px;border-radius:14px;background:rgba(124,227,176,.14);color:#CFF7E2;font-size:13.5px}
.scd-envoyee b{color:#7CE3B0;margin-right:4px}
@keyframes scd-flotte{50%{transform:translateY(-6%) rotate(-6deg)}}
@keyframes scd-respire{50%{transform:translateX(-50%) scale(1.02,.985)}}
@keyframes scd-glisse{from{left:50%}}
@keyframes scd-joie-saut{0%,100%{transform:translateX(-50%) translateY(0) scale(1)}35%{transform:translateX(-50%) translateY(-9%) scale(.97,1.04)}70%{transform:translateX(-50%) translateY(0) scale(1.05,.95)}}
@keyframes scd-arrive{0%{transform:translateX(160%) translateY(0);opacity:0}30%{opacity:1;transform:translateX(90%) translateY(-22%)}55%{transform:translateX(20%) translateY(0) scale(1.04,.94)}75%{transform:translateX(-50%) translateY(-10%)}100%{transform:translateX(-50%) translateY(0)}}
@keyframes scd-lance{0%{opacity:0;transform:translate(0,0) scale(.4)}20%{opacity:1;transform:translate(-30%,-40%) scale(1.2)}100%{opacity:1;transform:translate(-160%,-10%) scale(1)}}
@keyframes scd-flash{0%{opacity:0}25%{opacity:1}100%{opacity:0}}
@keyframes scd-brille{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.scd-scene *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
