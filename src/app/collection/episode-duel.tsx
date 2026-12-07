"use client";
/**
 * 🎬 L'ÉPISODE D'UN DUEL, À L'ÉCRAN (phase 3, lot E1 — `src/lib/direct/episode-duel.ts`, `docs/univers/suite.md`, 2.8 ;
 * maquette validée le 4 décembre 2026, https://claude.ai/artifact/4jHD4QgfBsDCP3GreZobe2, cadre « Il se lance tout seul,
 * comme une story »).
 *
 * Plein écran, en 9:16 : les barres de story en haut, les quatre coins roses, « ClikMe · Le débat ». Les plans défilent
 * tout seuls ; un toucher passe au suivant. Les voix sont les vraies voix des joueurs, jouées en entier, sous-titrées
 * (jamais de voix de synthèse). Le passage est un plan sans l'image de la vidéo. Des têtes, jamais un chiffre.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MENTIONS_DUEL, lienDebat, type CoteDuel, type DuelVu, type SalleDuel, type SpectateurDuel } from "@/lib/direct/duel-eclair";
import { EPISODE, PHRASES_EPISODE as P, debutDuPlan, dureeDeLEpisode, dureeDuTour, etaientLa, ouEnEst, plansDeLEpisode, texteDeLaCarte, titreDeLEpisode, type DebatTermine, type GroupeEpisodes } from "@/lib/direct/episode-duel";
import { PHRASES_MOMENTS as PM, iconeGeste, lignesDuMoment, type Montage, type PhraseVue } from "@/lib/direct/moments-duel";
import { PHRASES_POTES as PP, jusquA } from "@/lib/direct/potes-duel";
import { PotesDesJoueurs, VerdictDesPotes } from "./potes-duel";
import { minuteFrise } from "@/lib/direct/frise";
import { fabriquerLaVideo, formatVideo, partageDe } from "./video-episode";
import { PHRASES_DUEL_DIRECT as PDD } from "@/lib/direct/duel-direct";

function Tete({ src, prenom, taille, classe, silhouette }: { src: string | null; prenom: string; taille: number; classe?: string; silhouette?: boolean }) {
  // (↗ lot E6 : sans son accord, hors de ClikMe, une silhouette — ni visage ni initiale ; une tête sans nom de la salle, pareil)
  if (silhouette || !prenom) return <span className={`ep-tete ep-silhouette${classe ? ` ${classe}` : ""}`} style={{ width: taille, height: taille }} data-silhouette />;
  return (
    <span className={`ep-tete${classe ? ` ${classe}` : ""}`} style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" draggable={false} /> : <b>{(prenom.trim()[0] ?? "?").toUpperCase()}</b>}
    </span>
  );
}

/** Le bouton qui ouvre l'épisode (sur la scène du duel, après 21 h). */
export function BoutonEpisode({ duel, salle, onOuvrir }: { duel: DuelVu; salle: SalleDuel | null; onOuvrir: () => void }) {
  const plans = plansDeLEpisode(duel, salle);
  if (!plans.length) return null;
  const n = plans.filter((x) => x.cle === "moment").length;
  // (🎬 lot R4 : « L'épisode est prêt », sous le verdict ; en direct, tout de suite)
  return (
    <>
      <style>{STYLES_PRET}</style>
      <button type="button" className="ep-pret" data-ouvrir-episode onClick={onOuvrir}>
        <span className="ep-pret-e" aria-hidden="true">
          🎬
        </span>
        <span className="ep-pret-txt">
          <b>{P.pret.replace(/^🎬\s*/, "")}</b>
          <small>{n ? P.pretMoments(n) : P.pretTours}</small>
        </span>
        <span className="ep-pret-ok">{P.ouvrir(dureeDeLEpisode(plans))}</span>
      </button>
    </>
  );
}

const STYLES_PRET = `
.ep-pret{display:flex;align-items:center;gap:12px;width:100%;max-width:420px;min-height:64px;margin:10px auto 0;padding:10px 12px 10px 14px;box-sizing:border-box;border:1.5px solid #ff2e9a;border-radius:18px;background:linear-gradient(135deg,rgba(255,46,154,.22),rgba(18,12,9,.92));color:#fff4e6;font:inherit;text-align:left;cursor:pointer;box-shadow:0 8px 24px rgba(255,46,154,.25);animation:ep-pret-vient .5s cubic-bezier(.2,1.3,.4,1) both}
.ep-pret-e{font-size:28px;line-height:1}
.ep-pret-txt{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.ep-pret-txt b{font-size:16px;font-weight:900}
.ep-pret-txt small{font-size:12.5px;color:#f3d3c0}
.ep-pret-ok{flex:none;padding:8px 12px;border-radius:999px;background:#ff2e9a;color:#fff;font-size:13px;font-weight:800;white-space:nowrap}
@keyframes ep-pret-vient{from{opacity:0;transform:translateY(12px) scale(.96)}}
@media (prefers-reduced-motion: reduce){.ep-pret{animation:none}}
`;

/**
 * ⚔️ (lot E2) La carte « ⚔️ Débat terminé » du fil, le lendemain, chez ceux qui ont vu la vidéo : la vignette de
 * l'épisode (la question, « Léa ⚔️ Hugo », le verdict), ceux qui étaient dans la salle (des prénoms, jamais un nombre),
 * « ▶ Regarder l'épisode ».
 */
export function CarteDebat({ d }: { d: DebatTermine }) {
  const [ouvert, setOuvert] = useState<boolean | "partage">(false);
  const plans = plansDeLEpisode(d.duel, d.salle);
  const r = d.salle.resultat;
  if (!plans.length || !r || !d.duel.b) return null;
  const prenomDe = (c: CoteDuel) => (c === "a" ? d.duel.a.prenom : d.duel.b!.prenom);
  const la = etaientLa(d.salle);
  const tetes = [...d.salle.tribunes.a, ...d.salle.tribunes.b].filter((x) => !x.moi).slice(0, 4);
  return (
    <article className="fv-carte fv-autour" data-autour="debat" data-debat={d.duel.id}>
      <style>{STYLES_CARTE}</style>
      <header className="fv-tete">
        <span className="fv-direct">{P.termine}</span>
        <small>{d.duel.direct ? PDD.hierEnDirect : P.hierSoir}</small>
      </header>
      <button type="button" className="ep-vignette" data-ouvrir-debat onClick={() => setOuvert(true)} aria-label={`${P.regarder} · ${titreDeLEpisode(d.duel)}`}>
        <i className="ep-coin c1" aria-hidden="true" />
        <i className="ep-coin c2" aria-hidden="true" />
        <i className="ep-coin c3" aria-hidden="true" />
        <i className="ep-coin c4" aria-hidden="true" />
        <b className="ep-v-titre">{titreDeLEpisode(d.duel)}</b>
        <span className="ep-v-vs">{P.vs(d.duel.a.prenom, d.duel.b.prenom)}</span>
        <span className="ep-v-verdict" data-verdict-debat={r.bascule}>
          {r.bascule === "egal" ? P.egal : P.basculeChez(prenomDe(r.bascule))}
        </span>
        <span className="ep-v-duree">{P.duree(dureeDeLEpisode(plans))}</span>
      </button>
      <div className="fv-autour-bas">
        {la.prenoms.length > 0 && (
          <p className="ep-v-la" data-etaient-la>
            <span className="ep-v-tetes" aria-hidden="true">
              {tetes.map((x) => (
                <Tete key={x.q} src={x.figurine} prenom={x.prenom} taille={26} />
              ))}
            </span>
            {P.etaientLa(la.prenoms, la.autres)}
          </p>
        )}
        {/* (🗳️ lot L3 : « Et tes potes ? » — le compteur aux deux joueurs ; aux autres, le verdict des potes à la fin) */}
        <PotesDesJoueurs duel={d.duel} salle={d.salle} onPartager={() => setOuvert("partage")} />
        <VerdictDesPotes duel={d.duel} potes={d.salle.potes} />
        <button type="button" className="fv-bouton" data-regarder-debat onClick={() => setOuvert(true)}>
          {P.regarder}
        </button>
      </div>
      {ouvert && <EpisodeDuel duel={d.duel} salle={d.salle} partageDabord={ouvert === "partage"} onFermer={() => setOuvert(false)} />}
    </article>
  );
}

const STYLES_CARTE = `
.ep-vignette{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:calc(100% - 24px);margin:0 12px;min-height:280px;padding:28px 18px 64px;box-sizing:border-box;border:0;border-radius:20px;background:radial-gradient(circle at 25% 60%,rgba(245,162,58,.3),transparent 60%),#120c09;color:#fff4e6;font:inherit;text-align:center;cursor:pointer}
.ep-vignette .ep-coin{position:absolute;border:0 solid #ff2e9a;pointer-events:none;top:10px;left:10px;right:auto;bottom:auto;width:16px;height:16px}
.ep-vignette .ep-coin.c1{border-top-width:3px;border-left-width:3px}
.ep-vignette .ep-coin.c2{left:auto;right:10px;border-top-width:3px;border-right-width:3px}
.ep-vignette .ep-coin.c3{top:auto;bottom:10px;border-bottom-width:3px;border-left-width:3px}
.ep-vignette .ep-coin.c4{top:auto;left:auto;bottom:10px;right:10px;border-bottom-width:3px;border-right-width:3px}
.ep-v-titre{font-size:clamp(28px,9vw,42px);line-height:1.02;font-weight:900;text-transform:uppercase;overflow-wrap:anywhere}
.ep-v-vs{font-weight:700;font-size:15px}
.ep-v-verdict{font-size:20px;line-height:1.1;font-weight:900;text-transform:uppercase;color:#f6b54b}
.ep-v-duree{position:absolute;left:14px;bottom:16px;padding:6px 10px;border-radius:999px;background:rgba(18,12,9,.85);font-size:12px;font-weight:700}
.mf-etagere{display:flex;flex-direction:column;gap:14px;width:100%;max-width:440px;margin:14px auto 0;padding:0 4px;box-sizing:border-box;text-align:left;color:#fff4e6}
.mf-etagere header{display:flex;flex-direction:column;gap:2px}
.mf-etagere header b{font-size:18px;font-weight:800}
.mf-etagere header small{font-size:12.5px;color:#cdb8a4}
.mf-paire{display:grid;grid-template-columns:116px minmax(0,1fr);gap:14px;align-items:center}
.mf-pile{position:relative;width:96px;height:178px}
.mf-dessous{position:absolute;inset:4px -6px 0 6px;border-radius:14px;background:#1c1411;border:1px solid rgba(255,196,140,.18);transform:rotate(3deg)}
.mf-dessous.deux{inset:2px -12px 2px 12px;transform:rotate(6deg);opacity:.6}
.mf-vignette{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:96px;height:170px;margin-top:8px;padding:8px;box-sizing:border-box;border:1px solid rgba(255,196,140,.18);border-radius:14px;background:#120c09;color:#fff4e6;font:inherit;text-align:center;cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.4)}
.mf-vignette .ep-coin{position:absolute;width:9px;height:9px;border:0 solid #ff2e9a;pointer-events:none}
.mf-vignette .ep-coin.c1{top:6px;left:6px;border-top-width:2px;border-left-width:2px}
.mf-vignette .ep-coin.c2{top:6px;right:6px;border-top-width:2px;border-right-width:2px}
.mf-vignette .ep-coin.c3{bottom:6px;left:6px;border-bottom-width:2px;border-left-width:2px}
.mf-vignette .ep-coin.c4{bottom:6px;right:6px;border-bottom-width:2px;border-right-width:2px}
.mf-vignette b{font-size:16px;line-height:1;font-weight:900;text-transform:uppercase;overflow-wrap:anywhere}
.mf-vignette small{font-size:10px;font-weight:700}
.mf-vignette em{font-style:normal;font-size:10.5px;line-height:1.05;font-weight:900;text-transform:uppercase;color:#f6b54b}
.mf-qui{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0}
.mf-qui b{font-size:16px;font-weight:800;overflow-wrap:anywhere}
.mf-qui small{font-size:12.5px;color:#cdb8a4}
.mf-prive{padding:5px 10px;border-radius:999px;background:#261b16;font-size:12px;font-weight:700}
.mf-potes{color:#f5a23a!important;font-weight:800}
.mf-tous{min-height:44px;padding:0 14px;border:1px solid rgba(255,196,140,.14);border-radius:999px;background:transparent;color:#f5a23a;font:inherit;font-weight:700;font-size:13px;cursor:pointer}
.mf-tous-liste{grid-column:1/-1;display:flex;gap:10px;overflow-x:auto;padding-bottom:4px}
.mf-tous-liste .mf-vignette{flex:none;margin-top:0}
.ep-v-la{display:flex;align-items:center;gap:10px}
.ep-v-tetes{display:inline-flex;padding-left:8px}
.ep-v-tetes .ep-tete{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#3a2433;color:#fff4e6;margin-left:-8px;box-shadow:0 0 0 2px #140910}
.ep-v-tetes .ep-tete img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
.ep-v-tetes .ep-tete b{font-size:50%}
`;

/** Une petite vignette d'épisode, en 9:16 (l'étagère). */
function Vignette({ d, onOuvrir }: { d: DebatTermine; onOuvrir: () => void }) {
  const r = d.salle.resultat;
  const b = d.duel.b;
  if (!r || !b) return null;
  const prenom = r.bascule === "a" ? d.duel.a.prenom : r.bascule === "b" ? b.prenom : "";
  return (
    <button type="button" className="mf-vignette" data-episode-etagere={d.duel.id} onClick={onOuvrir} aria-label={`${P.regarder} · ${titreDeLEpisode(d.duel)}`}>
      <i className="ep-coin c1" aria-hidden="true" />
      <i className="ep-coin c2" aria-hidden="true" />
      <i className="ep-coin c3" aria-hidden="true" />
      <i className="ep-coin c4" aria-hidden="true" />
      <b>{titreDeLEpisode(d.duel)}</b>
      <small>{P.vs(d.duel.a.prenom, b.prenom)}</small>
      <em>{prenom ? P.basculeChez(prenom) : P.egal}</em>
    </button>
  );
}

/**
 * ⭐ (lot E3) « Mes moments forts », dans Ma maison : mes épisodes rangés par paire (« Léa et Hugo · 3 épisodes · 🔒 vous
 * deux »), à moi seul. Un toucher sur la pile joue le dernier ; « Tous » déplie les autres. Rien tant que je n'en ai pas.
 */
export function MesMomentsForts() {
  const [groupes, setGroupes] = useState<GroupeEpisodes[]>([]);
  const [ouvert, setOuvert] = useState<{ d: DebatTermine; numero: number } | null>(null);
  const [deplie, setDeplie] = useState<string | null>(null);
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/fil-videos?episodes=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { groupes?: GroupeEpisodes[] } | null) => !fini && setGroupes(Array.isArray(j?.groupes) ? j.groupes : []))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, []);
  if (!groupes.length) return null;
  return (
    <section className="mf-etagere" data-moments-forts aria-label={P.momentsForts}>
      <style>{STYLES_CARTE}</style>
      <header>
        <b>{P.momentsForts}</b>
        <small>{P.momentsFortsSous}</small>
      </header>
      {groupes.map((g) => (
        <div key={g.avec.q} className="mf-paire" data-paire={g.avec.q}>
          <div className="mf-pile">
            {g.episodes.length > 2 && <span className="mf-dessous deux" aria-hidden="true" />}
            {g.episodes.length > 1 && <span className="mf-dessous" aria-hidden="true" />}
            <Vignette d={g.episodes[0]} onOuvrir={() => setOuvert({ d: g.episodes[0], numero: g.episodes.length })} />
          </div>
          <div className="mf-qui">
            <b data-nom-paire>{P.paire(g.moi, g.avec.prenom)}</b>
            <small>{P.nEpisodes(g.episodes.length)}</small>
            <span className="mf-prive" data-prive>
              {P.vousDeux}
            </span>
            {/* (🗳️ lot L3 : « Et tes potes ? » du dernier épisode — à moi seul, et à l'autre joueur) */}
            {typeof g.episodes[0].salle.potes?.total === "number" && (
              <small className="mf-potes" data-potes-etagere={g.episodes[0].salle.potes.ouvert ? "ouvert" : "ferme"}>
                {PP.compteur(g.episodes[0].salle.potes.total)}
              </small>
            )}
            {g.episodes.length > 1 && (
              <button type="button" className="mf-tous" data-deplier-paire aria-expanded={deplie === g.avec.q} onClick={() => setDeplie((x) => (x === g.avec.q ? null : g.avec.q))}>
                {deplie === g.avec.q ? "Replier" : "Tous"}
              </button>
            )}
          </div>
          {deplie === g.avec.q && (
            <div className="mf-tous-liste">
              {g.episodes.map((d, k) => (
                <Vignette key={d.duel.id} d={d} onOuvrir={() => setOuvert({ d, numero: g.episodes.length - k })} />
              ))}
            </div>
          )}
        </div>
      ))}
      {ouvert && <EpisodeDuel duel={ouvert.d.duel} salle={ouvert.d.salle} numero={ouvert.numero} onFermer={() => setOuvert(null)} />}
    </section>
  );
}

/**
 * ↗ (lot E5) Partager l'épisode : la vidéo verticale (fabriquée sur ce téléphone) et sa carte. Seuls les deux joueurs
 * partagent ; l'autre, sans son accord, est en silhouette, sans sa voix.
 */
function PartageEpisode({ duel, salle, onFermer }: { duel: DuelVu; salle: SalleDuel; onFermer: () => void }) {
  const [fait, setFait] = useState<number | null>(null);
  const [video, setVideo] = useState<{ blob: Blob; url: string } | null>(null);
  const [note, setNote] = useState("");
  const arret = useRef<AbortController | null>(null);
  useEffect(() => () => arret.current?.abort(), []);
  useEffect(() => () => void (video && URL.revokeObjectURL(video.url)), [video]);
  const b = duel.b!;
  const moi: CoteDuel = duel.a.moi ? "a" : "b";
  const autre: CoteDuel = moi === "a" ? "b" : "a";
  const prenomAutre = autre === "a" ? duel.a.prenom : b.prenom;
  const p = partageDe(duel, salle);
  const [ligne1, ligne2] = texteDeLaCarte(duel, salle);
  const [ouvertLe] = useState(() => Date.now());
  // (↗ lot E6 : le lien mène à la page du débat, ouverte sans compte)
  const lien = typeof window !== "undefined" ? `${window.location.origin}${lienDebat(Boolean(salle.jeunes), duel.video, duel.id)}` : "";
  const texte = `${ligne1} · ${ligne2} ${P.sansCompte}.`;
  const possible = formatVideo() !== null;
  const nom = `clikme-${duel.id}.${video?.blob.type.includes("mp4") ? "mp4" : "webm"}`;
  const preparer = async () => {
    arret.current?.abort();
    arret.current = new AbortController();
    setFait(0);
    const x = await fabriquerLaVideo(duel, salle, (t) => setFait(t), arret.current.signal).catch(() => null);
    setFait(null);
    if (!x) return setNote(P.pasDeVideo);
    setVideo({ blob: x, url: URL.createObjectURL(x) });
  };
  const envoyer = async () => {
    if (!video) return;
    const fichier = new File([video.blob], nom, { type: video.blob.type });
    if (navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier], text: `${texte} ${lien}` }).catch(() => undefined);
    else if (navigator.share) await navigator.share({ text: texte, url: lien }).catch(() => undefined);
  };
  const copier = async () => {
    await navigator.clipboard?.writeText(`${texte} ${lien}`).catch(() => undefined);
    setNote(P.copie);
  };
  return (
    <div className="ep-partage" role="dialog" aria-label={P.partager} data-partage-episode data-silhouette={p.figurine[autre] ? "" : autre} data-sans-voix={p.voix[autre] ? "" : autre}>
      {/* (🎬 lot R4 : la carte qui part le dit aussi — on choisit sa tribune, sans compte) */}
      <div className="ep-apercu-carte" data-apercu-partage>
        <span aria-hidden="true">
          <Tete src={duel.a.figurine} prenom={duel.a.prenom} taille={42} silhouette={autre === "a" && !p.figurine.a} />
          <Tete src={b.figurine} prenom={b.prenom} taille={42} silhouette={autre === "b" && !p.figurine.b} />
        </span>
        <span>
          <b>{P.quiARaison(duel.a.prenom, b.prenom)}</b>
          <small>{P.sansCompte}</small>
        </span>
      </div>
      <b className="ep-carte-1" data-carte-partage>
        {ligne1}
      </b>
      <p className="ep-carte-2">{ligne2}</p>
      {/* (🗳️ lot L3 : le partage ouvre « Et tes potes ? ») */}
      {salle.potes?.ouvert && (
        <p className="ep-feuille-potes" data-feuille-potes>
          {PP.feuille(jusquA(salle.potes.jusqua, ouvertLe))}
        </p>
      )}
      {!p.figurine[autre] ? (
        <p className="ep-avertir" data-avertir-silhouette>
          {P.silhouette(prenomAutre)}
        </p>
      ) : !p.voix[autre] ? (
        <p className="ep-avertir">{P.silhouetteJeune(prenomAutre)}</p>
      ) : null}
      {video ? (
        <>
          <video className="ep-apercu" src={video.url} controls playsInline data-video-prete={video.blob.size} />
          <small className="ep-pret">{P.prete}</small>
          <button type="button" className="ep-rose" data-envoyer-video onClick={() => void envoyer()}>
            {P.envoyer}
          </button>
          <a className="ep-second" href={video.url} download={nom} data-enregistrer-video>
            {P.enregistrer}
          </a>
        </>
      ) : fait !== null ? (
        <p className="ep-prepare" role="status" data-video-prepare>
          {P.prepare(fait, plansDeLEpisode(duel, salle).reduce((n, x) => n + x.duree, 0))}
        </p>
      ) : possible ? (
        <button type="button" className="ep-rose" data-preparer-video onClick={() => void preparer()}>
          {P.preparer}
        </button>
      ) : null}
      <button type="button" className="ep-second" data-copier-lien onClick={() => void copier()}>
        {P.copier}
      </button>
      {note && (
        <p className="ep-avertir" role="status" data-note-partage>
          {note}
        </p>
      )}
      <button type="button" className="ep-fermer-partage" onClick={onFermer}>
        Fermer
      </button>
    </div>
  );
}

/**
 * ✨ (lot L3) « 🎬 Votre épisode se fait tout seul » : les phrases du débat, ce que la salle a fait à chacune (🚶 ❤️, à la
 * seconde), les trois gardées qui s'allument et tombent dans l'épisode. Une fois par téléphone ; un toucher la passe.
 */
function Fabrication({ duel, montage, duree, silhouettes, onFini }: { duel: DuelVu; montage: Montage; duree: number; silhouettes?: { a: boolean; b: boolean }; onFini: () => void }) {
  const [ms, setMs] = useState(0);
  const fin = useRef(onFini);
  useEffect(() => {
    fin.current = onFini;
  });
  const n = montage.phrases.length;
  const T = { rx: 500, parPhrase: 320, parMoment: 520, apres: 1100 };
  const debutMoments = T.rx + n * T.parPhrase + 300;
  const total = debutMoments + montage.moments.length * T.parMoment + T.apres;
  useEffect(() => {
    const t0 = performance.now();
    let id = 0;
    const tic = () => {
      const x = performance.now() - t0;
      setMs(x);
      if (x >= total) return fin.current();
      id = requestAnimationFrame(tic);
    };
    id = requestAnimationFrame(tic);
    return () => cancelAnimationFrame(id);
  }, [total]);
  const tourB = duel.tours.find((x) => x.de === "b");
  const decalage = (c: CoteDuel) => (c === "a" && tourB ? dureeDuTour(tourB) : 0);
  const debat = duel.tours.reduce((t, x) => t + dureeDuTour(x), 0);
  const joueur = (c: CoteDuel) => (c === "a" ? duel.a : duel.b!);
  const allume = (i: number) => {
    const k = montage.moments.indexOf(i);
    return k >= 0 && ms >= debutMoments + k * T.parMoment ? k + 1 : 0;
  };
  return (
    <div className="ep-fab" role="status" data-fabrication-episode>
      <span className="ep-fab-titre">{PM.garde}</span>
      <small className="ep-fab-sous">{PM.debat(minuteFrise(Math.round(debat)))}</small>
      <ol className="ep-fab-lignes">
        {montage.phrases.map((x, i) => {
          const k = allume(i);
          const tour = duel.tours.find((y) => y.de === x.de);
          const texte = x.arme === "preuve" ? P.preuve(joueur(x.de).prenom, tour?.t ?? 0) : x.arme === "pancarte" ? (tour?.texte ?? "") : (x.texte ?? "🎙");
          return (
            <li key={i} className={k ? "garde" : ""} data-phrase-montage={i} data-gardee={k || undefined} style={{ animationDelay: `${i * 0.06}s` }}>
              <span className="ep-fab-t">{minuteFrise(Math.round(decalage(x.de) + x.a))}</span>
              <Tete src={joueur(x.de).figurine} prenom={joueur(x.de).prenom} taille={24} silhouette={silhouettes?.[x.de]} />
              <span className="ep-fab-arme">{x.arme === "voix" ? "🎙" : x.arme === "pancarte" ? "🪧" : "⏪"}</span>
              <q>{texte}</q>
              <span className="ep-fab-rx" aria-hidden="true">
                {x.rx.map((r, j) => (
                  <i key={j} className={ms >= T.rx + i * T.parPhrase + j * 90 ? "vu" : ""}>
                    {iconeGeste(r.quoi)}
                  </i>
                ))}
              </span>
              {k ? <b className="ep-fab-n">{k}</b> : null}
            </li>
          );
        })}
      </ol>
      <span className={`ep-fab-coupe${ms >= debutMoments ? " vu" : ""}`}>{PM.coupe}</span>
      <div className="ep-fab-bac">
        <b>
          {PM.episode}
          <small>{PM.toutSeul(minuteFrise(Math.round(duree)))}</small>
        </b>
        {montage.moments.map((i, k) => {
          const x = montage.phrases[i];
          return (
            <span key={i} className={allume(i) ? "vu" : ""} data-bac-moment={k + 1}>
              <i>{k + 1}</i>
              {x ? <Tete src={joueur(x.de).figurine} prenom={joueur(x.de).prenom} taille={30} silhouette={silhouettes?.[x.de]} /> : null}
            </span>
          );
        })}
      </div>
      <p className="ep-fab-juge">{PM.juge}</p>
      <button type="button" className="ep-fab-passer" data-passer-fabrication onClick={() => fin.current()}>
        {PM.passer}
      </button>
    </div>
  );
}

export function EpisodeDuel({ duel, salle, silhouettes, partageDabord, numero, onFermer }: { duel: DuelVu; salle: SalleDuel; silhouettes?: { a: boolean; b: boolean }; partageDabord?: boolean; /** 🎬 (lot R4) « Épisode 2 » : son rang parmi ceux de la même paire */ numero?: number; onFermer: () => void }) {
  const plans = plansDeLEpisode(duel, salle);
  const total = plans.reduce((n, p) => n + p.duree, 0);
  const [t, setT] = useState(0);
  const depart = useRef(0);
  const son = useRef<HTMLAudioElement | null>(null);
  const [monte, setMonte] = useState(false);
  // (🗳️ lot L3 : « ↗ Partager encore » ouvre l'épisode sur sa feuille de partage)
  const [partage, setPartage] = useState(Boolean(partageDabord));
  useEffect(() => setMonte(true), []);
  // ✨ (lot L3) la première fois sur ce téléphone : « Votre épisode se fait tout seul », les phrases, les moments gardés
  const nMoments = plans.filter((x) => x.cle === "moment").length;
  const [fabrique, setFabrique] = useState(() => {
    if (!nMoments || partageDabord || typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
    try {
      return !window.localStorage.getItem(`clikme-montage:${duel.id}`);
    } catch {
      return false;
    }
  });

  // (l'horloge : elle avance toute seule jusqu'à la fin ; « Revoir » et un toucher la déplacent et la relancent)
  const [lance, setLance] = useState(0);
  useEffect(() => {
    let id = 0;
    const tic = () => {
      const x = Math.min(total, (performance.now() - depart.current) / 1000);
      setT(x);
      if (x < total) id = requestAnimationFrame(tic);
    };
    id = requestAnimationFrame(tic);
    return () => cancelAnimationFrame(id);
  }, [lance, total]);
  useEffect(() => {
    depart.current = performance.now();
  }, []);
  const aller = (x: number) => {
    depart.current = performance.now() - x * 1000;
    setT(x);
    setLance((n) => n + 1);
  };

  const { i, part, fini } = ouEnEst(plans, t);
  const plan = plans[i];
  const tour = plan?.cle === "tour" || plan?.cle === "moment" ? duel.tours.find((x) => x.de === plan.de) : undefined;
  const phrase: PhraseVue | undefined = plan?.cle === "moment" && plan.i !== undefined ? salle.montage?.phrases[plan.i] : undefined;
  const joueur = (c: CoteDuel) => (c === "a" ? duel.a : duel.b!);

  // 🎙 la vraie voix du tour : jouée en entier au début de son plan (arrêtée en le quittant) ; ✨ d'un moment, sa phrase
  // seule — de sa fenêtre, qui tombe entre deux phrases (jamais au milieu)
  const sonDuPlan = !fabrique && tour?.arme === "voix" && tour.son ? `${i}:${tour.son}` : "";
  useEffect(() => {
    son.current?.pause();
    son.current = null;
    if (!sonDuPlan || !tour?.son) return;
    const a = new Audio(tour.son);
    son.current = a;
    let garde = 0;
    if (phrase) {
      const debut = phrase.a;
      const fin = phrase.b;
      // (avant le chargement, certains téléphones refusent : la position se reprend dès qu'il est là)
      try {
        a.currentTime = debut;
      } catch {
        /* (reprise au chargement) */
      }
      a.addEventListener("loadedmetadata", () => {
        if (a.currentTime < debut - 0.05) a.currentTime = debut;
      });
      garde = window.setInterval(() => {
        if (a.currentTime >= fin) a.pause();
      }, 40);
    }
    void a.play().catch(() => undefined);
    return () => {
      window.clearInterval(garde);
      a.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sonDuPlan]);
  useEffect(() => () => son.current?.pause(), []);

  if (!plans.length || !monte) return null;
  const a = duel.a;
  const b = duel.b!;
  const camp = (c: CoteDuel) => duel.camps[joueur(c).camp - 1];
  const r = salle.resultat!;
  const suivant = () => {
    if (fini) return;
    aller(debutDuPlan(plans, i + 1));
  };
  // (les traversées apparaissent l'une après l'autre pendant le plan de la salle)
  const passages = [...salle.passages].reverse();
  const vus = plan?.cle === "salle" ? passages.slice(0, Math.max(1, Math.ceil(part * passages.length))) : [];
  const tetes = (l: SpectateurDuel[]) => l.map((x) => <Tete key={x.q} src={x.figurine} prenom={x.prenom} taille={34} classe={x.moi ? "moi" : ""} />);
  // (🎬 lot R4) l'instant d'un moment sur la ligne du duel (celui qui a été défié joue d'abord) ; ses mots s'allument un à un
  const tourB = duel.tours.find((x) => x.de === "b");
  const instant = (x: PhraseVue) => (x.de === "a" && tourB ? dureeDuTour(tourB) : 0) + x.a;
  const mots = phrase?.arme === "voix" && phrase.texte ? phrase.texte.split(/\s+/).filter(Boolean) : [];
  const parlee = plan ? Math.max(0.01, 1 - EPISODE.apresVoix / plan.duree) : 1;
  const public_ = [...salle.tribunes.a, ...salle.tribunes.b].filter((x) => !x.moi && x.prenom).slice(0, 6);
  const joue = Boolean(duel.a.moi || duel.b?.moi);
  const mentionAdonner = !joue && duel.direct?.etape === "verdict" && duel.direct.maintenant < duel.direct.fin && Object.keys(salle.mesMentions ?? {}).length < MENTIONS_DUEL.length;

  return createPortal(
    <div className="ep-fond" role="dialog" aria-label={titreDeLEpisode(duel)} data-episode-duel={duel.id} data-plan={plan?.cle} data-plan-de={plan?.de ?? ""} data-fini={fini ? "1" : "0"}>
      <style>{STYLES_EPISODE}</style>
      <div className="ep-scene">
        <div className="ep-barres" aria-hidden="true">
          {plans.map((p, k) => (
            <span key={k}>
              <i style={{ width: `${k < i || fini ? 100 : k === i ? Math.round(part * 100) : 0}%` }} />
            </span>
          ))}
        </div>
        <div className="ep-haut">
          <b>{P.emission}</b>
          <button type="button" aria-label={P.fermer} data-fermer-episode onClick={onFermer}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <i className="ep-coin c1" aria-hidden="true" />
        <i className="ep-coin c2" aria-hidden="true" />
        <i className="ep-coin c3" aria-hidden="true" />
        <i className="ep-coin c4" aria-hidden="true" />
        {plan?.cle !== "generique" && <small className="ep-titre">{`${titreDeLEpisode(duel)} · ${P.vs(a.prenom, b.prenom)}`}</small>}

        <button type="button" className="ep-toucher" aria-label={P.suite} data-suite-episode onClick={suivant} />

        {plan?.cle === "generique" && (
          <div className="ep-plan ep-centre ep-couv" data-plan-generique>
            {nMoments > 0 && <span className="ep-ruban">{P.ruban(nMoments)}</span>}
            <span className="ep-num" data-numero-episode>
              {P.numero(numero ?? null, a.prenom, b.prenom)}
            </span>
            <h2 className="ep-grand">{duel.titre || titreDeLEpisode(duel)}</h2>
            {duel.titre && (
              <span className="ep-question">
                {`« ${titreDeLEpisode(duel)} »`}
                <small>{P.laVideo}</small>
              </span>
            )}
            <div className="ep-face">
              <figure>
                <Tete src={a.figurine} prenom={a.prenom} taille={96} silhouette={silhouettes?.a} />
                <figcaption>{a.prenom}</figcaption>
              </figure>
              <span className="ep-vs">VS</span>
              <figure>
                <Tete src={b.figurine} prenom={b.prenom} taille={96} silhouette={silhouettes?.b} />
                <figcaption>{b.prenom}</figcaption>
              </figure>
            </div>
            <div className="ep-pills">
              <span>{`${camp("a").e} ${camp("a").texte}`}</span>
              <span>{`${camp("b").e} ${camp("b").texte}`}</span>
            </div>
          </div>
        )}

        {plan?.cle === "passage" && duel.t !== null && (
          <div className="ep-plan" data-plan-passage>
            <div className="ep-ecran">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              <b>{P.passage}</b>
              <span className="ep-seconde">⏪ {minuteFrise(duel.t)}</span>
            </div>
            <div className="ep-devant">
              <Tete src={a.figurine} prenom={a.prenom} taille={56} silhouette={silhouettes?.a} />
              <Tete src={b.figurine} prenom={b.prenom} taille={56} silhouette={silhouettes?.b} />
            </div>
          </div>
        )}

        {plan?.cle === "tour" && tour && plan.de && (
          <div className="ep-plan ep-centre" data-plan-tour={plan.de} data-arme={tour.arme}>
            <span className="ep-qui">{`${tour.arme === "voix" ? "🎙" : tour.arme === "pancarte" ? "🪧" : "⏪"} ${joueur(plan.de).prenom} · ${camp(plan.de).e} ${camp(plan.de).texte}`}</span>
            {tour.arme === "pancarte" && (
              <div className="ep-pancarte" data-pancarte-episode>
                <p>{tour.texte}</p>
                <i aria-hidden="true" />
              </div>
            )}
            <Tete src={joueur(plan.de).figurine} prenom={joueur(plan.de).prenom} taille={tour.arme === "pancarte" ? 88 : 150} classe={tour.arme === "voix" ? "parle" : ""} silhouette={silhouettes?.[plan.de]} />
            {tour.arme === "voix" && tour.texte && (
              <p className="ep-sous-titres" data-sous-titres-episode>
                {tour.texte}
              </p>
            )}
            {tour.arme === "preuve" && <p className="ep-sous-titres">{P.preuve(joueur(plan.de).prenom, tour.t ?? 0)}</p>}
          </div>
        )}

        {plan?.cle === "moment" && phrase && tour && plan.de && (
          <div className="ep-plan ep-centre" data-plan-moment={plan.n} data-plan-de={plan.de} data-arme={phrase.arme}>
            <span className="ep-mtag" data-moment-episode={plan.n}>
              {PM.moment(plan.n ?? 1, nMoments)}
            </span>
            <small className="ep-ou" data-ou-moment>
              {P.ouDuMoment(instant(phrase), plan.n === nMoments && nMoments > 1)}
            </small>
            <span className="ep-qui">{`${phrase.arme === "voix" ? "🎙" : phrase.arme === "pancarte" ? "🪧" : "⏪"} ${phrase.arme === "voix" ? P.parle(joueur(plan.de).prenom) : joueur(plan.de).prenom} · ${camp(plan.de).e} ${camp(plan.de).texte}`}</span>
            {/* (l'autre écoute, au bord) */}
            <span className={`ep-ecoute ${plan.de === "a" ? "droite" : "gauche"}`} aria-hidden="true">
              <Tete src={joueur(plan.de === "a" ? "b" : "a").figurine} prenom={joueur(plan.de === "a" ? "b" : "a").prenom} taille={58} silhouette={silhouettes?.[plan.de === "a" ? "b" : "a"]} />
            </span>
            {phrase.arme === "pancarte" && (
              <div className="ep-pancarte" data-pancarte-episode>
                <p>{tour.texte}</p>
                <i aria-hidden="true" />
              </div>
            )}
            <Tete src={joueur(plan.de).figurine} prenom={joueur(plan.de).prenom} taille={phrase.arme === "pancarte" ? 84 : 140} classe={phrase.arme === "voix" ? "parle" : ""} silhouette={silhouettes?.[plan.de]} />
            {phrase.arme === "voix" && phrase.texte && (
              <p className="ep-sous-titres ep-mots" data-sous-titres-episode>
                {mots.map((m, k) => (
                  <span key={k} className={part / parlee >= k / mots.length ? "lu" : ""}>
                    {k ? ` ${m}` : m}
                  </span>
                ))}
              </p>
            )}
            {phrase.arme === "preuve" && <p className="ep-sous-titres">{P.preuve(joueur(plan.de).prenom, tour.t ?? 0)}</p>}
            {phrase.rx.length > 0 && (
              <div className="ep-rx" data-reactions-moment>
                <small className="ep-rx-titre">{P.salleMoment}</small>
                {lignesDuMoment(phrase.rx, (c) => joueur(c).prenom, phrase.de).map((l, k) =>
                  l.e ? (
                    // (😂 les réactions : les têtes qui rient, et qui a ri)
                    <span key={k} className="ep-rires" style={{ animationDelay: `${0.4 + k * 0.35}s` }} data-reaction-moment={l.e}>
                      <span className="ep-rires-tetes" aria-hidden="true">
                        {l.visages.map((v, j) => (
                          <span key={j}>
                            <Tete src={v.figurine} prenom={v.prenom} taille={34} />
                            <em style={{ animationDelay: `${0.6 + j * 0.25}s` }}>{l.e}</em>
                          </span>
                        ))}
                      </span>
                      {l.texte}
                    </span>
                  ) : (
                    <span key={k} style={{ animationDelay: `${0.4 + k * 0.35}s` }}>
                      <Tete src={l.visages[0]?.figurine ?? null} prenom={l.visages[0]?.prenom ?? ""} taille={22} />
                      {l.texte}
                    </span>
                  ),
                )}
              </div>
            )}
          </div>
        )}

        {plan?.cle === "salle" && (
          <div className="ep-plan" data-plan-salle style={{ "--penche": String(salle.penche) } as React.CSSProperties}>
            <div className="ep-lumiere" aria-hidden="true" />
            <p className="ep-penche">{P.penche}</p>
            <div className="ep-tribunes">
              <div data-tribune-episode="a">
                <div className="ep-tetes">{tetes(salle.tribunes.a)}</div>
                <small>{P.tribuneDe(a.prenom)}</small>
              </div>
              <div data-tribune-episode="b">
                <div className="ep-tetes">{tetes(salle.tribunes.b)}</div>
                <small>{P.tribuneDe(b.prenom)}</small>
              </div>
            </div>
            <div className="ep-passages">
              {vus.map((x) => (
                <span key={`${x.prenom}-${x.le}`} data-passage-episode>
                  {`🚶 ${x.prenom} passe chez ${joueur(x.vers).prenom}`}
                </span>
              ))}
            </div>
          </div>
        )}

        {plan?.cle === "verdict" && (
          <div className="ep-plan ep-centre" data-plan-verdict={r.bascule}>
            <small className="ep-or">{duel.direct ? PDD.verdictDirect : P.verdict}</small>
            <h2 className="ep-grand petit">{r.bascule === "egal" ? P.egal : P.basculeChez(joueur(r.bascule).prenom)}</h2>
            {public_.length > 0 && (
              <div className="ep-public" data-ont-ete-la>
                <span className="ep-public-tetes" aria-hidden="true">
                  {public_.map((x) => (
                    <Tete key={x.q} src={x.figurine} prenom={x.prenom} taille={30} />
                  ))}
                </span>
                <small>{P.ontEteLa}</small>
              </div>
            )}
            <div className="ep-mentions">
              {r.mentions.map((x, k) => {
                const m = MENTIONS_DUEL.find((y) => y.cle === x.cle)!;
                // (🏅 elles arrivent une à une, comme des tampons)
                return (
                  <span key={x.cle} className="ep-tampon" style={{ animationDelay: `${0.5 + k * 0.7}s` }} data-mention-episode={x.cle}>
                    <i aria-hidden="true">{m.e}</i>
                    <b>{m.nom}</b>
                    <em>
                      {x.pour.map((c) => (
                        <Tete key={c} src={joueur(c).figurine} prenom={joueur(c).prenom} taille={26} silhouette={silhouettes?.[c]} />
                      ))}
                      {x.pour.map((c) => joueur(c).prenom).join(" et ")}
                    </em>
                  </span>
                );
              })}
            </div>
            <p className="ep-main">{P.tribune}</p>
          </div>
        )}
        {fabrique && salle.montage && (
          <Fabrication
            duel={duel}
            montage={salle.montage}
            duree={total}
            silhouettes={silhouettes}
            onFini={() => {
              try {
                window.localStorage.setItem(`clikme-montage:${duel.id}`, "1");
              } catch {
                /* (sans mémoire : elle reviendra) */
              }
              setFabrique(false);
              aller(0);
            }}
          />
        )}
      </div>
      <div className="ep-bas">
        {/* (🎬 lot R4 : le partage en grand, qui dit pourquoi ; un spectateur finit sur « Donner ma mention ») */}
        {joue ? (
          <button type="button" className="rose grand" data-partager-episode onClick={() => setPartage(true)}>
            {PP.partager}
            <small>{P.partagerPourquoi}</small>
          </button>
        ) : mentionAdonner ? (
          <button type="button" className="rose grand" data-donner-mention onClick={onFermer}>
            {P.donnerMention}
          </button>
        ) : null}
        <button type="button" data-revoir-episode onClick={() => aller(0)}>
          {P.revoir}
        </button>
        <button type="button" data-retour-duel onClick={onFermer}>
          {P.leDuel}
        </button>
      </div>
      {(duel.a.moi || duel.b?.moi) && salle.potes?.ouvert && <small className="ep-potes-ouvre">{PP.ouvre}</small>}
      {partage && <PartageEpisode duel={duel} salle={salle} onFermer={() => setPartage(false)} />}
    </div>,
    document.body,
  );
}

const STYLES_EPISODE = `
.ep-fond{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#0d0907;color:#fff4e6;padding:max(8px,env(safe-area-inset-top,0px)) 0 calc(10px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.ep-scene{position:relative;height:min(calc(100dvh - 90px),calc(100vw * 16 / 9));aspect-ratio:9/16;max-width:100vw;overflow:hidden;border-radius:20px;background:radial-gradient(circle at 0% 0%,rgba(245,162,58,.18),transparent 45%),radial-gradient(circle at 100% 15%,rgba(255,46,154,.14),transparent 45%),#120c09;text-align:center}
.ep-barres{position:absolute;top:10px;left:12px;right:12px;display:flex;gap:4px;z-index:3}
.ep-barres span{flex:1;height:4px;border-radius:2px;background:rgba(255,244,230,.22);overflow:hidden}
.ep-barres i{display:block;height:100%;background:#fff4e6}
.ep-haut{position:absolute;top:20px;left:16px;right:6px;display:flex;justify-content:space-between;align-items:center;z-index:3}
.ep-haut b{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.ep-haut button{width:44px;height:44px;border:0;background:transparent;color:inherit;display:grid;place-items:center;cursor:pointer}
.ep-coin{position:absolute;width:20px;height:20px;border:0 solid #ff2e9a;z-index:2;pointer-events:none}
.ep-coin.c1{top:58px;left:12px;border-top-width:3px;border-left-width:3px}
.ep-coin.c2{top:58px;right:12px;border-top-width:3px;border-right-width:3px}
.ep-coin.c3{bottom:12px;left:12px;border-bottom-width:3px;border-left-width:3px}
.ep-coin.c4{bottom:12px;right:12px;border-bottom-width:3px;border-right-width:3px}
.ep-titre{position:absolute;top:66px;left:0;right:0;font-size:12px;color:#cdb8a4;z-index:2}
.ep-toucher{position:absolute;inset:60px 0 0 0;z-index:1;border:0;background:transparent;cursor:pointer}
.ep-plan{position:absolute;inset:88px 18px 24px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:14px;pointer-events:none;animation:ep-entre .35s ease-out}
.ep-centre{justify-content:center}
.ep-grand{margin:0;font-size:clamp(34px,11vw,58px);line-height:1.02;font-weight:900;text-transform:uppercase;letter-spacing:-.01em;overflow-wrap:anywhere}
.ep-grand.petit{font-size:clamp(26px,8vw,40px)}
.ep-face{display:flex;align-items:flex-end;gap:18px}
.ep-face figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px}
.ep-face figcaption{font-weight:800;font-size:14px}
.ep-vs{font-size:30px;margin-bottom:30px}
.ep-pills{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.ep-pills span,.ep-qui{padding:6px 12px;border-radius:999px;background:#261b16;font-weight:700;font-size:13px}
.ep-tete{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#3a2433;color:#fff4e6;box-shadow:0 0 0 2px rgba(255,255,255,.16)}
.ep-tete img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
.ep-tete b{font-size:50%}
.ep-silhouette{background:#3a2c25;box-shadow:none;border:2px dashed rgba(255,244,230,.5);box-sizing:border-box}
.ep-tete.moi{box-shadow:0 0 0 3px #ff2e9a}
.ep-tete.parle{animation:ep-parle .5s ease-in-out infinite alternate;box-shadow:0 0 0 4px rgba(245,162,58,.65)}
.ep-ecran{width:100%;flex:1;max-height:56%;border-radius:16px;background:linear-gradient(160deg,#3a2a20,#1c1411);border:2px solid rgba(245,162,58,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
.ep-seconde{padding:4px 12px;border-radius:999px;background:#f5a23a;color:#120c09;font-weight:800;font-size:13px}
.ep-devant{display:flex;gap:70px;padding-bottom:16px}
.ep-pancarte{display:flex;flex-direction:column;align-items:center;width:100%}
.ep-pancarte p{margin:0;width:100%;box-sizing:border-box;padding:20px 14px;border-radius:12px;background:#fff4e6;color:#120c09;font-size:clamp(24px,7.5vw,36px);line-height:1.08;font-weight:900;text-transform:uppercase;transform:rotate(-3deg);box-shadow:0 14px 34px rgba(245,162,58,.3);overflow-wrap:anywhere}
.ep-pancarte i{display:block;width:10px;height:56px;background:#a87a52}
.ep-sous-titres{margin:0;padding:12px 14px;border-radius:14px;background:rgba(28,20,17,.92);font-size:17px;line-height:1.35;font-weight:600;max-height:34%;overflow:auto}
.ep-lumiere{position:absolute;inset:-88px -18px -24px;background:radial-gradient(ellipse 60% 70% at calc(50% + var(--penche,0) * 45%) 45%,rgba(245,162,58,.36),transparent 70%);transition:background .6s}
.ep-penche{position:relative;margin:0;font-size:22px;font-weight:800}
.ep-tribunes{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:14px;width:100%}
.ep-tribunes>div{display:flex;flex-direction:column;align-items:center;gap:8px}
.ep-tribunes small{color:#cdb8a4;font-weight:700;font-size:12px}
.ep-tetes{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;min-height:40px}
.ep-passages{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;min-height:90px}
.ep-passages span{padding:8px 14px;border-radius:999px;background:#261b16;font-weight:700;font-size:14px;animation:ep-entre .4s ease-out}
.ep-or{color:#f5a23a;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.ep-mentions{display:flex;flex-direction:column;gap:8px;width:100%}
.ep-mentions>span{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:14px;background:#1c1411;font-size:14px;text-align:left}
.ep-mentions em{font-style:normal;font-weight:800}
.ep-main{margin:0;font-size:20px;font-weight:700;font-style:italic;color:#f6b54b}
.ep-bas{display:flex;flex-wrap:wrap;gap:8px;width:min(100vw - 24px,420px)}
.ep-bas button{flex:1;height:46px;border-radius:999px;border:1px solid rgba(255,196,140,.14);background:#1c1411;color:#fff4e6;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.ep-bas button.rose{border:0;background:#ff2e9a;font-weight:800;box-shadow:0 8px 22px rgba(255,46,154,.35);flex:1.6;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.ep-bas button.rose small{font-size:10.5px;font-weight:700}
.ep-potes-ouvre{font-size:11.5px;font-weight:700;color:#cdb8a4;text-align:center;padding:0 12px}
.ep-partage{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;flex-direction:column;align-items:center;gap:10px;max-height:88dvh;overflow:auto;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));box-sizing:border-box;border-radius:24px 24px 0 0;background:#1c1411;border-top:1px solid rgba(255,196,140,.14);text-align:center}
.ep-carte-1{font-size:18px;font-weight:800}
.ep-carte-2{margin:0;font-size:18px;font-style:italic;font-weight:700;color:#f6b54b}
.ep-feuille-potes{margin:0;max-width:380px;font-size:13px;color:#cdb8a4;text-align:center}
.ep-avertir{margin:0;max-width:380px;padding:10px 12px;border-radius:14px;border:1px solid rgba(245,162,58,.35);font-size:13.5px;line-height:1.45}
.ep-apercu{width:150px;aspect-ratio:9/16;border-radius:14px;background:#000}
.ep-pret,.ep-prepare{margin:0;font-size:13.5px;font-weight:700;color:#f5a23a}
.ep-rose,.ep-second{width:100%;max-width:380px;min-height:48px;border-radius:999px;font:inherit;font-weight:800;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}
.ep-rose{border:0;background:#ff2e9a;color:#fff}
.ep-second{border:1px solid rgba(255,196,140,.14);background:#261b16;color:#fff4e6}
.ep-fermer-partage{border:0;background:transparent;color:rgba(255,255,255,.7);font:inherit;font-size:13px;text-decoration:underline;padding:8px;cursor:pointer}
.ep-mtag{padding:5px 12px;border-radius:999px;background:#f5a23a;color:#120c09;font-weight:900;font-size:13px}
.ep-rx{display:flex;flex-direction:column;align-items:center;gap:6px}
.ep-rx>span{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:#261b16;font-weight:700;font-size:13px;opacity:0;animation:ep-entre .4s ease-out forwards}
.ep-rx>span.ep-rires{flex-direction:column;gap:4px;background:transparent;padding:0}
.ep-rires-tetes{display:flex;gap:10px}
.ep-rires-tetes>span{position:relative}
.ep-rires-tetes em{position:absolute;left:50%;top:-8px;font-style:normal;font-size:20px;opacity:0;transform:translate(-50%,6px);animation:ep-rit 1.2s ease-out infinite}
@keyframes ep-rit{0%{opacity:0;transform:translate(-50%,8px) scale(.4)}30%{opacity:1;transform:translate(-50%,-12px) scale(1.1)}100%{opacity:0;transform:translate(-50%,-34px)}}
.ep-fab{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:stretch;gap:10px;padding:16px 12px 14px;box-sizing:border-box;background:#120c09;text-align:left;overflow:hidden}
.ep-fab-titre{align-self:center;padding:6px 12px;border-radius:999px;border:1px solid #f5a23a;background:#1c1411;font-weight:800;font-size:13px}
.ep-fab-sous{align-self:center;color:#cdb8a4;font-size:12px;font-weight:700;text-align:center}
.ep-fab-lignes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px;overflow:hidden}
.ep-fab-lignes li{position:relative;display:flex;align-items:center;gap:7px;padding:7px 9px;min-height:50px;border-radius:14px;background:#1c1411;border:1.5px solid rgba(255,196,140,.14);transition:border-color .3s,background .3s,opacity .3s;animation:ep-entre .35s ease-out both}
.ep-fab-lignes li.garde{border-color:#f5a23a;background:linear-gradient(90deg,rgba(245,162,58,.2),rgba(245,162,58,.05))}
.ep-fab-t{flex:none;width:30px;font-size:10.5px;font-weight:800;color:#cdb8a4;text-align:center}
.ep-fab-arme{flex:none;font-size:14px}
.ep-fab-lignes q{flex:1;min-width:0;font-size:12.5px;font-weight:700;line-height:1.25;quotes:"« " " »";display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ep-fab-rx{flex:none;width:52px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:1px}
.ep-fab-rx i{font-style:normal;font-size:14px;opacity:0;transform:scale(.3);transition:opacity .25s,transform .3s cubic-bezier(.3,1.8,.5,1)}
.ep-fab-rx i.vu{opacity:1;transform:none}
.ep-fab-n{position:absolute;left:-5px;top:-7px;width:20px;height:20px;border-radius:50%;background:#f5a23a;color:#120c09;font-size:12px;font-weight:900;display:grid;place-items:center;animation:ep-pop .3s cubic-bezier(.3,1.8,.5,1)}
.ep-fab-coupe{align-self:center;padding:5px 11px;border-radius:999px;border:1px solid #f5a23a;font-size:12px;font-weight:700;opacity:0;transition:opacity .3s}
.ep-fab-coupe.vu{opacity:1}
.ep-fab-bac{display:flex;align-items:center;gap:8px;padding:10px;border-radius:18px;border:2px dashed rgba(245,162,58,.55)}
.ep-fab-bac>b{flex:none;width:84px;font-size:13px;line-height:1.2}
.ep-fab-bac>b small{display:block;font-size:11px;color:#cdb8a4;font-weight:600}
.ep-fab-bac>span{position:relative;flex:1;height:58px;border-radius:12px;border:1px solid rgba(255,196,140,.14);background:rgba(255,255,255,.04);display:grid;place-items:center;opacity:.35;transform:translateY(-12px) scale(.85);transition:all .4s cubic-bezier(.3,1.5,.5,1)}
.ep-fab-bac>span.vu{opacity:1;transform:none;border-color:#f5a23a;background:linear-gradient(160deg,#2b1630,#3a1a12)}
.ep-fab-bac>span i{position:absolute;left:6px;top:2px;font-style:normal;font-weight:900;color:#f5a23a;font-size:13px}
.ep-fab-juge{margin:0;text-align:center;font-size:11.5px;color:#cdb8a4}
.ep-fab-passer{align-self:center;margin-top:auto;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,196,140,.14);background:#1c1411;color:#fff4e6;font:inherit;font-weight:700;font-size:13px;cursor:pointer}
@keyframes ep-pop{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}
@keyframes ep-entre{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes ep-parle{to{transform:scale(1.04)}}
@media (prefers-reduced-motion:reduce){.ep-plan,.ep-passages span,.ep-tete.parle,.ep-rx>span,.ep-rires-tetes em{animation:none;opacity:1}}
/* 🎬 (lot R4) la couverture, les moments, le public, les tampons, le partage en grand */
.ep-couv{gap:10px}
.ep-ruban{padding:5px 12px;border-radius:999px;background:#ff2e9a;color:#fff;font-weight:800;font-size:12.5px}
.ep-num{font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#f6b54b}
.ep-couv .ep-grand{font-size:clamp(30px,9.5vw,50px)}
.ep-question{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:17px;font-weight:800}
.ep-question small{font-size:12px;font-weight:600;color:#cdb8a4}
.ep-couv .ep-vs{margin-bottom:46px;padding:6px 10px;border-radius:12px;background:#ff2e9a;color:#fff;font-size:20px;font-weight:900;transform:rotate(-6deg)}
.ep-ou{font-size:12px;font-weight:700;color:#f3d3c0}
.ep-ecoute{position:absolute;top:34%;opacity:.85;filter:saturate(.8)}
.ep-ecoute.gauche{left:-8px}
.ep-ecoute.droite{right:-8px}
.ep-mots span{opacity:.32;transition:opacity .18s}
.ep-mots span.lu{opacity:1}
.ep-rx-titre{font-size:11.5px;font-weight:700;color:#cdb8a4}
.ep-public{display:flex;align-items:center;gap:10px}
.ep-public-tetes{display:inline-flex;padding-left:8px}
.ep-public-tetes .ep-tete{margin-left:-8px;box-shadow:0 0 0 2px #120c09}
.ep-public small{font-size:12.5px;font-weight:700;color:#f3d3c0}
.ep-tampon{align-items:center;border:1.5px dashed rgba(246,181,75,.6);opacity:0;animation:ep-tampon .45s cubic-bezier(.2,1.6,.4,1) forwards}
.ep-tampon i{font-style:normal;font-size:22px}
.ep-tampon b{flex:1}
.ep-tampon em{display:inline-flex;align-items:center;gap:6px}
@keyframes ep-tampon{from{opacity:0;transform:scale(1.6) rotate(-8deg)}to{opacity:1;transform:none}}
.ep-bas button.rose.grand{flex:1 0 100%;height:58px;font-size:16px}
.ep-bas button.rose.grand small{font-size:11.5px;margin-top:2px}
.ep-apercu-carte{display:flex;align-items:center;gap:12px;width:100%;padding:12px;box-sizing:border-box;border-radius:16px;background:#261b16;text-align:left}
.ep-apercu-carte>span:first-child{display:inline-flex;gap:4px;flex:none}
.ep-apercu-carte>span:last-child{display:flex;flex-direction:column;gap:2px}
.ep-apercu-carte small{font-size:12px;color:#f5a23a;font-weight:700}
@media (prefers-reduced-motion:reduce){.ep-tampon{animation:none;opacity:1}.ep-mots span{opacity:1}}
`;
