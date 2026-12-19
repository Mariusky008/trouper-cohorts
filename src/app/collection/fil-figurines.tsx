"use client";

/**
 * 🎭 L'ONGLET « FIGURINES » DE DÉCOUVRIR (lot F2 ; `docs/univers/fil-figurines.md` ; le serveur :
 * `lib/direct/videos-figurines-serveur.ts`).
 *
 * Les vidéos de figurines de sa maison, d'aujourd'hui et d'hier, les plus récentes d'abord : une par écran, on glisse pour
 * la suivante. La liste est lue UNE fois (`chargerVideosFigurines`, en haut du fil), jamais en boucle.
 *
 * - La vidéo ne se télécharge qu'à l'écran (`preload="none"`, sa vignette en attendant) : chaque vidéo regardée sort du
 *   stockage de Supabase, c'est ce qui coûte.
 * - Elle part sans le son ; un toucher le met, et il reste pour la visite (la règle du fil, `fil-videos.md`). Un toucher sur
 *   la vidéo, ensuite, la met en pause.
 * - La sienne : « Effacer » (deux touchers).
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CARTE_CREER, CLES_CREER, FACONS_REPONDRE, PHRASES_CREER, PHRASES_R8, adresseCreer, adresseRepondre } from "@/lib/direct/creer";
import { dureeDeLaConversation, idDeSalleFigurine, morceauxDe, type VideoFigurine } from "@/lib/direct/videos-figurines";
import type { CarteVideo } from "@/lib/direct/fil-videos";
import { allerAuMorceau } from "./apercu-video";

const ROUTE = "/api/direct/videos-figurines";
/** La page qui filme et publie (« ＋ Créer »). */
export const ADRESSE_CREER_VIDEO = "/collection/creer-video";

/** Les vidéos de figurines de sa maison ; `[]` : aucune, ou pas encore ouvert (la table), ou une panne. */
export async function chargerVideosFigurines(): Promise<VideoFigurine[]> {
  try {
    const r = await fetch(ROUTE, { cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as {
      videos?: VideoFigurine[];
    };
    return Array.isArray(j.videos) ? j.videos : [];
  } catch {
    return [];
  }
}

const ilYA = (le: number) => {
  const m = Math.max(0, Math.round((Date.now() - le) / 60_000));
  if (m < 1) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : "hier";
};

/**
 * 🛋️ (lot F2b) Une conversation de figurines devient une carte du fil, avec TOUTE la salle des vidéos du jour (réactions à
 * la seconde, présence, mots, pancartes, camps) : `Carte` de `fil-videos.tsx`, qui la joue avec son propre lecteur
 * (`ApercuVideo` et ses morceaux), la première vidéo puis ses réponses à la suite. Son identifiant de salle :
 * `idDeSalleFigurine`. En hauteur (filmée au téléphone).
 */
export function carteDeFigurine(v: VideoFigurine): CarteVideo {
  return {
    id: idDeSalleFigurine(v.id),
    titre: v.question ? `« ${v.question} »` : `🎭 ${v.moi ? "Toi" : v.prenom}`,
    chaine: `${v.moi ? "Toi" : v.prenom} · ${ilYA(v.le)}`,
    duree: dureeDeLaConversation(v),
    hauteur: true,
    figurine: v,
    theme: "humour",
    raison: { sorte: "tendance" },
  };
}
/** Les morceaux à jouer, pour `ApercuVideo`. */
export const morceauxDeLaCarte = (v: VideoFigurine) => morceauxDe(v).map((x) => ({ url: x.url, duree: x.duree }));
/** La conversation qui contient cette vidéo (la première, ou une réponse) : l'identifiant de salle de sa carte. */
export function salleDeLaVideoFigurine(videos: VideoFigurine[], id: string): string | null {
  const v = videos.find((x) => x.id === id || (x.reponses ?? []).some((r) => r.id === id));
  return v ? idDeSalleFigurine(v.id) : null;
}

/**
 * Posé sur la vidéo d'une carte de figurine : les petits traits des morceaux, qui parle (« ↩ répond à Inès »),
 * « ↓ 2 réponses en vidéo » / « ↑ Depuis le début », « ↩ Répondre », et « 🗑 Effacer » pour la sienne.
 */
/**
 * ↩ (lot R7 revu le 7 décembre 2026, onglet #r7 de la maquette) Sur la vidéo, la colonne de la maquette : 😂 Réagir,
 * 🪧 Pancarte, 💬 Un mot, ⚔️ Mon camp, ↩ Répondre. Les quatre premières ouvrent ce que la salle a déjà (chacune seulement
 * quand elle est ouverte : premiers pas, camps de la vidéo) ; « Répondre » propose le même format : parler, pancarte, gags.
 */
export type ActionsSurLaFigurine = { reagir?: () => void; pancarte?: () => void; mot?: () => void; camp?: () => void };

export function SurLaFigurine({ c, v, morceau, onEffacee, actions = {} }: { c: string; v: VideoFigurine; morceau: number; onEffacee: (id: string) => void; actions?: ActionsSurLaFigurine }) {
  const [facons, setFacons] = useState(false);
  const suite = morceauxDe(v);
  const n = Math.min(morceau, suite.length - 1);
  const ici = suite[n];
  const [effacer, setEffacer] = useState<"" | "demande" | "en-cours" | "rate">("");
  const reste = suite.length - 1 - n;
  // (on répond à la dernière de la conversation : la réponse se colle au bout)
  const derniere = suite[suite.length - 1];
  const aller = (k: number) => {
    setEffacer("");
    allerAuMorceau(c, k);
  };
  const lEffacer = async () => {
    if (effacer !== "demande") return setEffacer("demande");
    setEffacer("en-cours");
    try {
      const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "effacer", id: ici.id }) });
      if (!r.ok) throw new Error("effacer");
      onEffacee(ici.id);
    } catch {
      setEffacer("rate");
    }
  };
  return (
    <div className="ff-sur" data-video-figurine={v.id} data-morceau={n}>
      {suite.length > 1 && (
        <div className="ff-traits" aria-hidden="true">
          {suite.map((x, k) => (
            <i key={x.id} className={k < n ? "vu" : k === n ? "la" : undefined} />
          ))}
        </div>
      )}
      <div className="ff-col" data-colonne-figurine>
        {actions.reagir && (
          <button type="button" className="ff-rond" onClick={actions.reagir} data-colonne="reagir">
            <i>😂</i>
            {PHRASES_R8.colonne.reagir}
          </button>
        )}
        {actions.pancarte && (
          <button type="button" className="ff-rond" onClick={actions.pancarte} data-colonne="pancarte">
            <i>🪧</i>
            {PHRASES_R8.colonne.pancarte}
          </button>
        )}
        {actions.mot && (
          <button type="button" className="ff-rond" onClick={actions.mot} data-colonne="mot">
            <i>💬</i>
            {PHRASES_R8.colonne.mot}
          </button>
        )}
        {actions.camp && (
          <button type="button" className="ff-rond" onClick={actions.camp} data-colonne="camp">
            <i>⚔️</i>
            {PHRASES_R8.colonne.camp}
          </button>
        )}
        <button type="button" className="ff-rond" onClick={() => setFacons(true)} aria-expanded={facons} data-repondre-video>
          <i>↩</i>
          {PHRASES_R8.colonne.repondre}
        </button>
      </div>
      {facons && (
        <div className="ff-facons" role="dialog" aria-label={PHRASES_R8.repondre(derniere.moi ? "toi" : derniere.prenom)} data-facons-repondre>
          <button type="button" className="ff-facons-fond" aria-label="Fermer" onClick={() => setFacons(false)} />
          <div className="ff-facons-feuille">
            <b>{PHRASES_R8.repondre(derniere.moi ? "toi" : derniere.prenom)}</b>
            <small>{PHRASES_R8.repondreSous}</small>
            <div className="ff-facons-choix">
              {FACONS_REPONDRE.map((f) => (
                <a key={f.cle} href={adresseRepondre(derniere.id, f.cle)} data-repondre-facon={f.cle}>
                  <i>{f.e}</i>
                  {f.nom}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="ff-ligne">
        {n > 0 && (
          <span className="ff-petit ff-info">
            ↩ {ici.moi ? "Toi" : ici.prenom}, en réponse à {suite[n - 1].moi ? "toi" : suite[n - 1].prenom}
          </span>
        )}
        {reste > 0 && (
          <button type="button" className="ff-petit" onClick={() => aller(n + 1)} data-reponses-video>
            ↓ {reste === 1 ? "1 réponse en vidéo" : `${reste} réponses en vidéo`}
          </button>
        )}
        {n > 0 && reste === 0 && (
          <button type="button" className="ff-petit" onClick={() => aller(0)}>
            ↑ Depuis le début
          </button>
        )}
        {ici.moi && (
          <button type="button" className="ff-petit" onClick={() => void lEffacer()} disabled={effacer === "en-cours"}>
            {effacer === "demande" ? "Effacer ? Touche encore" : effacer === "en-cours" ? "…" : effacer === "rate" ? "Pas effacée : réessaie" : "🗑 Effacer"}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * ＋ (lot R7) La première fois, une bulle sous « ＋ Créer » : « Dis ce que tu penses. Ta figurine parle pour toi. » Un
 * toucher la range (pour de bon), et toucher « ＋ Créer » aussi.
 */
export function BulleCreer() {
  const [vue, setVue] = useState(false);
  useEffect(() => {
    let a = false;
    try {
      a = !window.localStorage.getItem(CLES_CREER.bulle);
    } catch {
      /* (sans mémoire : pas de bulle) */
    }
    const t = window.setTimeout(() => setVue(a), a ? 900 : 0);
    return () => window.clearTimeout(t);
  }, []);
  if (!vue) return null;
  const ranger = () => {
    setVue(false);
    try {
      window.localStorage.setItem(CLES_CREER.bulle, "1");
    } catch {
      /* rien */
    }
  };
  return (
    <button type="button" className="ff-bulle-creer" data-bulle-creer onClick={ranger}>
      {PHRASES_CREER.bulle}
      <small>{PHRASES_CREER.bulleFermer}</small>
    </button>
  );
}

/**
 * ＋ (lot R8, maquette #r8) Toutes les cinq vidéos du fil, une carte : sa figurine dans un décor, « ＋ Crée ta vidéo avec ta
 * figurine », et trois façons — 🎤 Parler, 🪧 Pancarte, 🎭 Gags — qui ouvrent la caméra dans ce mode. Vue puis passée sans
 * être touchée, elle compte (`CARTE_CREER`) : trois fois de suite, et elle ne revient plus que toutes les dix vidéos.
 */
export function CarteCreerVideo({ moi }: { moi: string | null }) {
  const ici = useRef<HTMLElement>(null);
  const touchee = useRef(false);
  useEffect(() => {
    const el = ici.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let vue = false;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.6) vue = true;
        else if (vue && !e.isIntersecting) {
          vue = false;
          if (touchee.current) return;
          try {
            const n = Number(window.localStorage.getItem(CARTE_CREER.cle) ?? 0) || 0;
            window.localStorage.setItem(CARTE_CREER.cle, String(n + 1));
          } catch {
            /* rien */
          }
        }
      },
      { threshold: [0, 0.6] },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const toucher = () => {
    touchee.current = true;
    try {
      window.localStorage.setItem(CARTE_CREER.cle, "0");
    } catch {
      /* rien */
    }
  };
  const facons = [
    { cle: "parler", e: "🎤", nom: "Parler", href: adresseCreer() },
    { cle: "pancarte", e: "💭", nom: "Bulle", href: adresseCreer({ mode: "pancarte" }) },
    { cle: "gags", e: "🎭", nom: "Gags", href: adresseCreer({ gags: true }) },
  ];
  return (
    <article ref={ici} className="ff-carte-creer" data-carte-creer>
      <div className="ff-carte-creer-decor" aria-hidden="true">
        {moi ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={moi} alt="" />
        ) : (
          <span>🎭</span>
        )}
      </div>
      <b>{PHRASES_R8.carteTitre}</b>
      <small>{PHRASES_R8.carteSous}</small>
      <div className="ff-facons-choix">
        {facons.map((f) => (
          <Link key={f.cle} href={f.href} onClick={toucher} data-carte-creer-facon={f.cle}>
            <i>{f.e}</i>
            {f.nom}
          </Link>
        ))}
      </div>
      <span className="ff-carte-creer-passer">{PHRASES_R8.passer}</span>
    </article>
  );
}

/**
 * En bas de l'onglet : c'est tout, et le chemin de l'onglet 🎭 Figurines (retour iPhone du 11 décembre 2026 : l'ancien
 * « ＋ Créer ma vidéo » d'ici est parti, ＋ Créer vit dans l'onglet Figurines depuis le 10 décembre).
 */
export function FinDesFigurines() {
  return (
    <div className="ff-fin" data-fil-figurines>
      <p>C’est tout pour aujourd’hui.</p>
      <a className="fv-bouton ff-creer-grand" href="#figurines" data-vers-figurines>
        🎭 Retour aux Mini-moi
      </a>
    </div>
  );
}

/**
 * 🎭 (lot F4) Une vidéo de figurine glissée dans le fil des vidéos du jour, au début (tant que l'onglet a peu de vidéos) :
 * sa vignette, l'étiquette ambre, l'auteur et sa question ; « ▶ Voir les figurines » ouvre l'onglet sur elle. Rien ne se
 * télécharge d'autre que la vignette.
 */
export function FigurineDansLeFil({ v, onVoir }: { v: VideoFigurine; onVoir: () => void }) {
  const n = v.reponses?.length ?? 0;
  return (
    <article className="ff-glissee" data-figurine-glissee={v.id}>
      <button type="button" className="ff-glissee-image" onClick={onVoir} aria-label={`Voir la vidéo de ${v.prenom}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.vignette} alt="" loading="lazy" />
      </button>
      <span className="ff-etiquette">🎭 Un Mini-moi de ta maison</span>
      <div className="ff-glissee-bas">
        <div className="ff-qui">
          {v.tete ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.tete} alt="" className="ff-tete" />
          ) : (
            <span className="ff-tete ff-tete-vide" aria-hidden="true">
              🎭
            </span>
          )}
          <b>{v.moi ? "Toi" : v.prenom}</b>
          <small>· {ilYA(v.le)}</small>
        </div>
        {v.question && <p className="ff-question">« {v.question} »</p>}
        <div className="ff-ligne">
          <button type="button" className="fv-bouton ff-voir" onClick={onVoir}>
            ▶ Voir les Mini-moi
          </button>
          {n > 0 && <span className="ff-petit ff-info">↓ {n === 1 ? "1 réponse" : `${n} réponses`}</span>}
        </div>
      </div>
    </article>
  );
}

export { STYLES_FIL_FIGURINES } from "./fil-videos-styles";
