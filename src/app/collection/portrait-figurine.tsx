"use client";

/**
 * ✨ LE PORTRAIT DE LA FIGURINE, DANS MA MAISON (phase 4 ; `lib/direct/portrait.ts` ; `docs/univers/ma-figurine.md`,
 * section 8 ; maquette validée le 6 décembre 2026 : https://claude.ai/artifact/DGZKeu7dtqX1Yp67hY2x99).
 *
 * Chez moi, toucher ma figurine la fait parler : elle saute, change de tête et dit une chose vraie sur moi (la bulle, en
 * haut de la pièce), d'où elle le sait (« ↳ … »), avec l'objet qui va avec (la tête de l'autre, l'épisode et sa vraie voix
 * s'il a donné son accord, une puce). Une phrase par touche ; après la dernière, « C'est tout… ». « 🙅 Ça ne me ressemble
 * pas » tait le sujet pour toujours ; « ↗ Partager », seulement une phrase où personne d'autre n'apparaît.
 * (Le gros bouton « ✨ Ma figurine » ouvre toujours mon double du jour.)
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ImageDuDouble } from "./image-du-double";
import { IMAGE_PORTRAIT, PHRASES_PORTRAIT as P, type PhrasePortrait, type PortraitVu } from "@/lib/direct/portrait";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";

type Etat = "ferme" | "charge" | "phrase" | "retire" | "fin" | "vide" | "rate";
/** Sa tête, posée sur son corps sans tête, le temps d'une phrase. */
export type TeteDuPortrait = { corps: string; ratio: number; boite: [number, number, number, number]; src: string; e: ExpressionVisage };

/** L'état du portrait, tenu par la pièce : `toucher` à chaque touche de la figurine. */
export function usePortrait() {
  const [vu, setVu] = useState<PortraitVu | null>(null);
  const [etat, setEtat] = useState<Etat>("ferme");
  const [i, setI] = useState(0);
  const [tour, setTour] = useState(0);
  const enCours = useRef<Promise<PortraitVu | null> | null>(null);

  const charger = useCallback(async (): Promise<PortraitVu | null> => {
    if (vu) return vu;
    enCours.current ??= fetch("/api/direct/portrait", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { portrait?: PortraitVu } | null) => (j?.portrait && Array.isArray(j.portrait.phrases) ? j.portrait : null))
      .catch(() => null)
      .finally(() => {
        enCours.current = null;
      });
    const v = await enCours.current;
    if (v) setVu(v);
    return v;
  }, [vu]);

  // (`prochain` : la phrase que dira la prochaine touche ; après la dernière, « C'est tout… », puis on recommence)
  const [prochain, setProchain] = useState(0);
  const toucher = useCallback(async () => {
    setTour((n) => n + 1);
    if (!vu) setEtat("charge");
    const v = await charger();
    if (!v) return setEtat("rate");
    if (!v.phrases.length) return setEtat("vide");
    if (prochain >= v.phrases.length && etat !== "fin") return setEtat("fin");
    const n = prochain >= v.phrases.length ? 0 : prochain;
    setI(n);
    setProchain(n + 1);
    setEtat("phrase");
  }, [charger, etat, prochain, vu]);

  const phrase: PhrasePortrait | null = etat === "phrase" && vu ? (vu.phrases[i] ?? null) : null;

  const taire = useCallback(async () => {
    if (!phrase || !vu) return;
    const cle = phrase.cle;
    setVu({ ...vu, phrases: vu.phrases.filter((x) => x.cle !== cle) });
    // (la suivante glisse à sa place)
    setProchain(i);
    setEtat("retire");
    setTour((n) => n + 1);
    await fetch("/api/direct/portrait", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "taire", cle }) }).catch(() => undefined);
  }, [i, phrase, vu]);

  const fermer = useCallback(() => setEtat((e) => (e === "ferme" ? e : "ferme")), []);

  const e: ExpressionVisage | null = etat === "phrase" ? (phrase?.e ?? null) : etat === "retire" ? "bof" : etat === "fin" ? "sourire" : etat === "vide" ? "surprise" : null;
  const src = e && vu?.vivante?.tetes[e];
  const tete: TeteDuPortrait | null = e && src && vu?.vivante ? { corps: vu.vivante.corps, ratio: vu.vivante.ratio, boite: vu.vivante.boite, src, e } : null;
  return { etat, phrase, vu, tete, tour, toucher, taire, fermer };
}

export type Portrait = ReturnType<typeof usePortrait>;

/** 🎙 La vraie voix de l'autre (son tour du duel), s'il a donné son accord. */
function Voix({ url, prenom }: { url: string; prenom: string }) {
  const son = useRef<HTMLAudioElement | null>(null);
  const [joue, setJoue] = useState(false);
  useEffect(() => () => son.current?.pause(), []);
  return (
    <button
      type="button"
      className="ptf-voix"
      data-voix-portrait
      data-joue={joue ? "1" : "0"}
      onClick={() => {
        if (joue) {
          son.current?.pause();
          return setJoue(false);
        }
        son.current ??= new Audio(url);
        son.current.onended = () => setJoue(false);
        void son.current.play().then(() => setJoue(true)).catch(() => setJoue(false));
      }}
    >
      <i aria-hidden="true">
        <b />
        <b />
        <b />
      </i>
      {joue ? "⏸" : "▶"} {P.voix(prenom)}
    </button>
  );
}

function Rond({ src }: { src: string | null }) {
  return (
    <span className="ptf-rond">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" />
      ) : (
        <span aria-hidden="true">🙂</span>
      )}
    </span>
  );
}

function Objet({ phrase }: { phrase: PhrasePortrait }) {
  const o = phrase.objet;
  if (!o) return null;
  if (o.sorte === "puce") return <span className="ptf-objet ptf-puce" data-objet-portrait="puce">{o.texte}</span>;
  if (o.sorte === "tete")
    return (
      <span className="ptf-objet ptf-tete" data-objet-portrait="tete">
        <Rond src={o.figurine} />
        <small>{o.e ? `${o.e} ${o.prenom}` : o.prenom}</small>
      </span>
    );
  return (
    <span className="ptf-objet ptf-episode" data-objet-portrait="episode">
      <span className="ptf-vs">
        <Rond src={o.moi.figurine} />
        <b>VS</b>
        <Rond src={o.avec.figurine} />
      </span>
      <small>🎬 {o.titre}</small>
      {o.voix && <Voix url={o.voix} prenom={o.avec.prenom} />}
    </span>
  );
}

/** La bulle du portrait, l'objet et ses boutons : posés dans le cadre de la pièce. */
export function BulleDuPortrait({ portrait }: { portrait: Portrait }) {
  const { etat, phrase, vu } = portrait;
  const [image, setImage] = useState<string | null>(null);
  if (etat === "ferme" && !image) return null;
  const texte =
    etat === "phrase" && phrase ? phrase.texte : etat === "retire" ? P.retire : etat === "fin" ? P.fin : etat === "vide" ? P.vide : etat === "rate" ? P.rate : null;
  const source = etat === "phrase" && phrase ? phrase.source : etat === "retire" ? P.retireSous : "";
  return (
    <>
      {texte && (
        <div className="ptf" data-portrait={etat} data-cle={phrase?.cle} key={portrait.tour}>
          <div className="ptf-bulle" role="status">
            <span className="ptf-haut">
              <b>{P.qui}</b>
              <small data-prive-portrait>{P.prive}</small>
              <button type="button" onClick={portrait.fermer} aria-label={P.fermer}>
                ✕
              </button>
            </span>
            <p data-phrase-portrait>{texte}</p>
            {source && <small className="ptf-source" data-source-portrait>{source}</small>}
          </div>
          {phrase && <Objet phrase={phrase} />}
          {(etat === "phrase" || etat === "retire") && (
            <div className="ptf-bas">
              {etat === "phrase" && phrase && (
                <span className="ptf-boutons">
                  {phrase.partageable && (
                    <button type="button" className="ptf-partager" data-partager-portrait onClick={() => setImage(phrase.cle)}>
                      {P.partager}
                    </button>
                  )}
                  <button type="button" className="ptf-pasmoi" data-pas-moi onClick={() => void portrait.taire()}>
                    {P.pasMoi}
                  </button>
                </span>
              )}
              <small>{P.encore}</small>
            </div>
          )}
        </div>
      )}
      {etat === "charge" && <div className="ptf ptf-attente" data-portrait="charge" aria-hidden="true" />}
      {image && (
        <ImageDuDouble
          source={{ url: `/api/direct/portrait/image?cle=${encodeURIComponent(image)}`, nom: IMAGE_PORTRAIT.nom, texte: P.texteDuPartage, pret: vu?.prenom ? P.signature(vu.prenom) : P.signatureSansPrenom }}
          onFermer={() => setImage(null)}
        />
      )}
      <style>{STYLES_PORTRAIT}</style>
    </>
  );
}

const STYLES_PORTRAIT = `
.ptf{position:absolute;inset:0;z-index:9;pointer-events:none}
.ptf>*{pointer-events:auto}
.ptf-bulle{position:absolute;left:10px;right:10px;top:10px;padding:12px 14px 11px;border-radius:20px;background:#FFF4E6;color:#24130c;box-shadow:0 14px 34px rgba(0,0,0,.5);animation:ptf-entre .32s cubic-bezier(.3,1.3,.5,1)}
.ptf-bulle::after{content:"";position:absolute;left:50%;bottom:-10px;margin-left:-10px;border:10px solid transparent;border-bottom:0;border-top-color:#FFF4E6}
.ptf-haut{display:flex;align-items:center;gap:8px;font-size:12px}
.ptf-haut b{color:#a2566f;font-weight:800}
.ptf-haut small{margin-left:auto;padding:2px 8px;border-radius:999px;background:rgba(36,19,12,.08);font-weight:700;font-size:11.5px}
.ptf-haut button{width:28px;height:28px;border:0;border-radius:50%;background:rgba(36,19,12,.1);color:#24130c;cursor:pointer;font:inherit}
.ptf-bulle p{margin:4px 0 4px;font-size:17px;line-height:1.3;font-weight:800;letter-spacing:-.01em;text-wrap:balance}
.ptf-source{display:block;font-size:12.5px;font-weight:600;color:#7b5a49}
.ptf-objet{position:absolute;left:12px;bottom:92px;display:flex;flex-direction:column;align-items:center;gap:4px;animation:ptf-surgit .45s cubic-bezier(.3,1.6,.5,1) .12s both}
.ptf-rond{position:relative;display:block;width:62px;height:62px;border-radius:50%;overflow:hidden;background:#261b16;border:3px solid #FFF4E6;box-shadow:0 8px 18px rgba(0,0,0,.45)}
.ptf-rond img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 16%}
.ptf-rond span{display:flex;align-items:center;justify-content:center;height:100%;font-size:28px}
.ptf-objet small{padding:2px 9px;border-radius:999px;background:rgba(28,16,9,.9);color:#FFF4E6;font-weight:800;font-size:12px;max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ptf-puce{padding:7px 13px;border-radius:999px;background:rgba(28,16,9,.92);border:2px solid #FFC23D;color:#FFF4E6;font-weight:800;font-size:15px}
.ptf-episode{padding:8px 10px;border-radius:16px;background:rgba(28,16,9,.94);border:2px solid #FFF4E6;max-width:190px}
.ptf-vs{display:flex;align-items:center;gap:6px}
.ptf-vs .ptf-rond{width:44px;height:44px;border-width:2px}
.ptf-vs b{font-weight:900;color:#FF2E9A}
.ptf-episode small{background:none;padding:0}
.ptf-voix{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 12px;border:0;border-radius:999px;background:#FFC23D;color:#2a1500;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer}
.ptf-voix i{display:inline-flex;gap:2px;align-items:center;height:14px}
.ptf-voix i b{width:3px;height:5px;border-radius:2px;background:#2a1500}
.ptf-voix[data-joue="1"] i b{animation:ptf-onde .45s ease-in-out infinite alternate}
.ptf-voix[data-joue="1"] i b:nth-child(2){animation-delay:.12s}.ptf-voix[data-joue="1"] i b:nth-child(3){animation-delay:.24s}
.ptf-bas{position:absolute;left:10px;right:10px;bottom:10px;display:flex;flex-direction:column;align-items:center;gap:6px}
.ptf-boutons{display:flex;gap:8px;width:100%}
.ptf-boutons button{flex:1;min-height:44px;padding:0 12px;border:0;border-radius:999px;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.ptf-partager{flex:0 0 auto!important;padding:0 18px!important;background:linear-gradient(135deg,#ff4fb0,#ff2e9a 60%);color:#fff}
.ptf-pasmoi{background:rgba(28,16,9,.9);color:#FFF4E6;box-shadow:inset 0 0 0 1px rgba(255,196,140,.22)}
.ptf-bas small{padding:2px 10px;border-radius:999px;background:rgba(28,16,9,.7);color:#CDB8A4;font-size:12px}
.ptf-attente::before{content:"";position:absolute;left:50%;top:22px;width:46px;height:12px;margin-left:-23px;border-radius:999px;background:radial-gradient(circle,#FFF4E6 3px,transparent 4px) 0 50%/15px 12px repeat-x;animation:ptf-points 1s steps(3) infinite}
@keyframes ptf-entre{from{opacity:0;transform:translateY(-8px) scale(.96)}}
@keyframes ptf-surgit{from{opacity:0;transform:scale(.4)}}
@keyframes ptf-onde{to{height:14px}}
@keyframes ptf-points{50%{opacity:.4}}
@media (prefers-reduced-motion: reduce){.ptf-bulle,.ptf-objet,.ptf-voix i b,.ptf-attente::before{animation:none}}
`;
