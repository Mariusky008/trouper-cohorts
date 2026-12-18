"use client";
/**
 * ⚔️ LE DUEL EN DIRECT, À L'ÉCRAN (lot L2 — `src/lib/direct/duel-direct.ts` ; maquette validée par le propriétaire le
 * 5 décembre 2026, https://claude.ai/artifact/G6J9zVXWpPCS1GF5DMu84n).
 *
 * - `DefiDirect` : le défi qui arrive dans la salle — chez le défié, « ⚔️ Fabiano te lance un duel ! », 20 s pour accepter
 *   (« Accepter », « Pas aujourd'hui ») ; chez les autres, « ⚔️ Fabiano défie Elodie · 20 s pour accepter » ;
 * - `SceneDirect` : à la place des fauteuils, le face-à-face — la vidéo continue en haut ; la question et le chrono ; les
 *   deux figurines au centre (le défié à gauche), celui qui parle s'avance dans la lumière, l'onde de sa voix dessous, ses
 *   mots s'écrivent pendant qu'il parle ; la pancarte se lève au-dessus de sa figurine ; la preuve se rejoue sur la vidéo ;
 *   la jauge VS (sans chiffres) et la salle en petit dessous, chacun de son côté (il traverse quand il change d'avis) ;
 *   en bas, à mon tour les trois armes, sinon mes réactions (joueur) ou « Tu es avec qui ? » (spectateur) ; puis le
 *   verdict et les mentions.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LettresBD } from "./lettres-bd";
import { createPortal } from "react-dom";
import { ARMES_DUEL, DUEL, MENTIONS_DUEL, coteDuCanape, nomDuJoueur, titreDesCotes, type ArmeDuel, type CleMention, type CoteDuel, type DuelVu, type SalleDuel, type SpectateurDuel, type TourDuel } from "@/lib/direct/duel-eclair";
import { DUEL_DIRECT, PHRASES_DUEL_DIRECT as PD, chrono, curseurDeLaJauge, motsDits, phaseDirect, placeDansLaBande, resteS, type PhaseDirect } from "@/lib/direct/duel-direct";
import { PHRASES_DUEL as P } from "@/lib/direct/duel-eclair";
import { REACTIONS_FIL } from "@/lib/direct/fil-videos";
import { PHRASES_MOMENTS as PM, REACTIONS_DUEL, emojiReaction, type CleReactionDuel } from "@/lib/direct/moments-duel";
import { VoixDuel, enDataUrl, type VoixPrete } from "./duel-eclair";
import { FigurineVivanteVue, RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import type { ExpressionFigurine, FigurineVivante } from "@/lib/direct/expressions-figurine";
import type { RushDUnCote } from "@/lib/direct/reactions-video";
import { BoutonEpisode, EpisodeDuel } from "./episode-duel";
import { PotesDesJoueurs } from "./potes-duel";

/** L'étape du duel à cet instant (l'heure du serveur), calculée sur le téléphone comme sur le serveur. */
export function etapeIci(duel: DuelVu | null | undefined, maintenant: number): PhaseDirect | null {
  if (!duel?.direct) return null;
  return phaseDirect({ tours: duel.tours, direct: { lance: duel.direct.lance, ...(typeof duel.direct.accepte === "number" ? { accepte: duel.direct.accepte } : {}) } }, maintenant);
}

/** L'heure du serveur, à peu près (le décalage mesuré à la dernière lecture), relue toutes les 250 ms. */
export function useHorloge(decalage: number) {
  const [t, setT] = useState(() => Date.now() + decalage);
  useEffect(() => {
    const id = window.setInterval(() => setT(Date.now() + decalage), 250);
    return () => window.clearInterval(id);
  }, [decalage]);
  return t;
}

export function Rond({ src, prenom, taille }: { src: string | null; prenom: string; taille: number }) {
  return (
    <span className="dd-rond" style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" draggable={false} /> : <b>{(prenom.trim()[0] ?? "?").toUpperCase()}</b>}
    </span>
  );
}

export const coteDe = (duel: DuelVu): CoteDuel | null => (duel.a.moi ? "a" : duel.b?.moi ? "b" : null);

/** ⚔️ Le défi qui arrive dans la salle (20 s pour accepter). */
/** 😇😈 (lot AD5) « Qui joue pour toi ? » quand on accepte un duel */
const PAD = {
  quiJoue: "Qui joue pour toi ?",
  ange: "😇 Mon Ange",
  demon: "😈 Mon Démon",
  moi: "🙂 Moi",
  accepterAvec: (c: "ange" | "demon" | "moi") => (c === "ange" ? "Accepter avec mon Ange" : c === "demon" ? "Accepter avec mon Démon" : "Accepter"),
} as const;

export function DefiDirect({ duel, decalage, onAccepter, onDecliner, aMesCotes = false }: { duel: DuelVu; decalage: number; onAccepter: (cote?: "ange" | "demon" | "moi") => Promise<string | null>; onDecliner: () => void; aMesCotes?: boolean }) {
  const t = useHorloge(decalage);
  const ph = etapeIci(duel, t);
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  // 😇😈 (lot AD5) le côté du canapé, déjà coché
  const [cote, setCote] = useState<"ange" | "demon" | "moi">(() => coteDuCanape());
  if (!ph || ph.etape !== "defi" || !duel.b || typeof document === "undefined") return null;
  const reste = resteS(ph, t);
  const part = Math.max(0, Math.min(1, (ph.fin - t) / DUEL_DIRECT.accepterMs));
  const moi = coteDe(duel);
  const leSien = duel.camps[duel.a.camp - 1];
  return createPortal(
    moi === "b" ? (
      <div className={`dd-defi${aMesCotes ? " avec-cotes" : ""}`} role="alertdialog" aria-label={PD.defiPourToi(nomDuJoueur(duel.a, true))} data-defi-direct={duel.id}>
        <style>{STYLES_DUEL_DIRECT}</style>
        <Rond src={duel.a.figurine} prenom={duel.a.prenom} taille={44} />
        <span className="dd-defi-texte">
          <b>{PD.defiPourToi(nomDuJoueur(duel.a, true))}</b>
          {leSien && <small>« {leSien.texte} »</small>}
          {note && <small className="dd-note">{note}</small>}
        </span>
        {aMesCotes && (
          <span className="dd-joue-avec" role="radiogroup" aria-label={PAD.quiJoue} data-qui-joue={cote}>
            <small>{PAD.quiJoue}</small>
            {(["ange", "demon", "moi"] as const).map((x) => (
              <button key={x} type="button" role="radio" aria-checked={cote === x} className={`${x}${cote === x ? " on" : ""}`} data-joue-avec={x} onClick={() => setCote(x)}>
                {PAD[x]}
              </button>
            ))}
          </span>
        )}
        <span className="dd-defi-rond" style={{ ["--part" as string]: `${Math.round(part * 100)}%` }} aria-label={PD.pourAccepter(reste)} data-reste-defi={reste}>
          <i>{reste}</i>
        </span>
        <span className="dd-defi-boutons">
          <button
            type="button"
            className="dd-oui"
            data-accepter-duel
            disabled={occupe}
            onClick={async () => {
              setOccupe(true);
              const n = await onAccepter(aMesCotes ? cote : undefined);
              setOccupe(false);
              if (n) setNote(n);
            }}
          >
            {aMesCotes ? PAD.accepterAvec(cote) : PD.accepter}
          </button>
          <button type="button" className="dd-non" data-decliner-direct disabled={occupe} onClick={onDecliner}>
            {P.pasAujourdhui}
          </button>
        </span>
      </div>
    ) : (
      <p className="dd-defi-salle" role="status" data-defi-salle={duel.id}>
        <style>{STYLES_DUEL_DIRECT}</style>
        {moi === "a" ? PD.defiLance(nomDuJoueur(duel.b)) : PD.defiSalle(nomDuJoueur(duel.a, true), nomDuJoueur(duel.b))} · <b data-reste-defi={reste}>{PD.pourAccepter(reste)}</b>
      </p>
    ),
    document.body,
  );
}

export type Toast = { k: number; texte: string };
let numero = 0;

/** Les annonces de la scène (« 🚶 Teddy passe chez toi », « ❤️ … ») : deux au plus, 2,6 s chacune. */
export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((texte: string) => {
    const k = ++numero;
    setToasts((l) => [...l.slice(-1), { k, texte }]);
    window.setTimeout(() => setToasts((l) => l.filter((x) => x.k !== k)), 2600);
  }, []);
  return [toasts, toast] as const;
}

export function ToastsDuel({ l }: { l: Toast[] }) {
  return (
    <div className="dd-toasts" role="status" aria-live="polite">
      {l.map((x) => (
        <span key={x.k} className="dd-toast" data-toast-direct>
          {x.texte}
        </span>
      ))}
    </div>
  );
}

/**
 * 🎭 (R3) Une figurine de la scène, vivante : son corps et sa tête ; quand elle réagit, la tête de son émotion. À la taille
 * de la figurine de la scène (mesurée : elle change avec l'écran).
 */
function VivanteDeScene({ v, tete }: { v: FigurineVivante; tete: ExpressionFigurine | null }) {
  const boite = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const lire = () => setH(Math.round(el.clientHeight));
    lire();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(lire) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return (
    <div ref={boite} className="dd-figurine dd-vivante" style={{ aspectRatio: String(v.ratio) }} data-tete-scene={tete ?? "neutre"}>
      {h > 0 && <FigurineVivanteVue v={v} hauteur={h} e={tete} />}
    </div>
  );
}

/**
 * Une figurine de la scène, dans son fauteuil : celle qui parle s'avance dans la lumière ; l'onde de sa voix ; sa pancarte ;
 * son ❤️. 👂 (R3) Celle qui écoute réagit : sa vraie réaction, à sa seconde (sa tête, l'émoji qui s'envole).
 */
export function JoueurDeScene({
  c,
  j,
  nom,
  etat,
  onde,
  pancarte,
  trace,
  coeur,
  onFiche,
  vivante,
  tete = null,
  envol,
  rush = null,
  cote,
}: {
  c: CoteDuel;
  j: { prenom: string; figurine: string | null; moi: boolean };
  nom: string;
  etat: "parle" | "prepare" | "ecoute" | null;
  onde?: boolean;
  pancarte?: string;
  trace?: ReactNode;
  coeur?: { donne: boolean; aria: string; onClick: () => void };
  onFiche: () => void;
  vivante?: FigurineVivante | null;
  tete?: ExpressionFigurine | null;
  envol?: { k: string; e: string } | null;
  /** 🎬 (lot FJ5) son rush à jouer à la place de sa figurine (il parle, ou le verdict) */
  rush?: { video: string; debut?: number; fin?: number } | null;
  /** 😇😈 (lot AD5) il joue avec son ange ou son démon : assis, bouche ouverte quand il parle (ou gagne) */
  cote?: { cote: "ange" | "demon"; rush: RushDUnCote; bouche: boolean };
}) {
  return (
    <div className={`dd-joueur ${c}${etat ? ` ${etat}` : ""}${tete ? " reagit" : ""}${cote ? ` avec-cote ${cote.cote}` : ""}`} data-joueur-direct={c} data-parle={etat === "parle" || etat === "prepare" ? "1" : undefined} data-reagit-ecoute={tete ?? undefined} {...(cote ? { "data-cote-joueur": cote.cote, "data-bouche": cote.bouche ? "1" : "0" } : {})}>
      <span className="dd-spot" aria-hidden="true" />
      <span className="dd-fauteuil" aria-hidden="true" />
      {cote ? (
        <RushEnBoucle key={`${cote.cote}-${cote.bouche}`} r={cote.bouche ? (cote.rush.bouche ?? cote.rush.calme) : cote.rush.calme} fond="transparent" className="dd-figurine dd-rush dd-rush-cote" />
      ) : rush ? (
        <RushEnBoucle key={rush.video} r={rush} className="dd-figurine dd-rush" />
      ) : vivante ? (
        <VivanteDeScene v={vivante} tete={tete} />
      ) : j.figurine ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="dd-figurine" src={j.figurine} alt="" draggable={false} />
      ) : (
        <span className="dd-figurine dd-initiale">{(j.prenom.trim()[0] ?? "?").toUpperCase()}</span>
      )}
      {envol && (
        <span key={envol.k} className="dd-ecoute-rx" aria-hidden="true" data-envol-ecoute={envol.e}>
          {envol.e}
        </span>
      )}
      {onde && (
        <span className="dd-onde" aria-hidden="true" data-onde-direct={c}>
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      {pancarte && (
        <span className="dd-pancarte" data-pancarte-direct={c}>
          <b>{pancarte}</b>
          <i />
        </span>
      )}
      <button type="button" className="dd-nom" onClick={onFiche} aria-label={j.moi ? "Toi" : j.prenom}>
        {nom}
      </button>
      {trace}
      {coeur && (
        <button type="button" className={`dd-coeur${coeur.donne ? " donne" : ""}`} data-coeur-direct={c} aria-pressed={coeur.donne} aria-label={coeur.aria} onClick={coeur.onClick}>
          ❤️
        </button>
      )}
    </div>
  );
}

/**
 * 😇😈 (lot AD5, `ange-demon.md`) un joueur qui joue avec son ange ou son démon : ses mots sortent de la bouche grande
 * ouverte de son côté, en lettres BD (jamais une voix de synthèse : la sienne, s'il a parlé). La bouche est prise sur sa
 * figurine, au milieu, au tiers haut (les rushes sont cadrés ainsi).
 */
function CriDuJoueur({ c, cote, texte }: { c: CoteDuel; cote: "ange" | "demon"; texte: string }) {
  const ici = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<{ bouche: { x: number; y: number }; largeur: number } | null>(null);
  useLayoutEffect(() => {
    const face = ici.current;
    const fig = face?.parentElement?.querySelector(`[data-joueur-direct="${c}"] .dd-figurine`);
    if (!face || !fig) return;
    const p = face.getBoundingClientRect();
    const f = fig.getBoundingClientRect();
    setPlace({ bouche: { x: f.left - p.left + f.width / 2, y: f.top - p.top + f.height * 0.3 }, largeur: p.width });
  }, [c, texte]);
  return (
    <span ref={ici} className="dd-cri" data-cri-cote={cote} aria-hidden="true">
      {place && <LettresBD key={texte} texte={texte} cote={cote} bouche={place.bouche} largeurParent={place.largeur} />}
    </span>
  );
}

/** Les sous-titres du tour qui passe (ou « ✍️ Elodie prépare son tour… »), au-dessus de celui qui parle. (😇😈 `bd` : les
 *  mots sortent en lettres BD de la bouche de son côté ; ils restent écrits ici pour les lecteurs d'écran.) */
export function SousTitre({ c, titre, texte, onEcouter, bd = false }: { c: CoteDuel; titre?: string; texte: string; onEcouter?: () => void; bd?: boolean }) {
  return (
    <p className={`dd-sous ${c}${bd ? " avec-bd" : ""}`} data-sous-direct={c}>
      {titre && <small>{titre}</small>}
      <span data-mots-direct className={bd ? "dd-lecteur" : undefined}>
        {texte}
      </span>
      {onEcouter && (
        <button type="button" className="dd-ecouter" onClick={onEcouter}>
          {PD.ecouter}
        </button>
      )}
    </p>
  );
}

/** La jauge VS : elle penche vers la tribune la plus pleine, sans chiffres (à gauche le défié). */
export function JaugeVS({ penche, g, d }: { penche: number; g: string; d: string }) {
  const x = curseurDeLaJauge(penche);
  return (
    <div className="dd-jauge" aria-hidden="true">
      <span className="dd-curseur" style={{ left: `${x}%` }} data-jauge-direct={x} />
      <span className="dd-vs">VS</span>
      <small className="g">{g}</small>
      <small className="d">{d}</small>
    </div>
  );
}

/** La salle en petit : à gauche la tribune du défié, à droite celle de celui qui a lancé, au milieu ceux qui n'ont pas choisi. */
/** 😂 Une réaction qui s'envole d'une tête de la bande. */
export type Envol = { id: string; q: string; e: string };

/**
 * 😂 (la rangée « Réagis ») Les réactions de la salle qui arrivent, une fois chacune : elles s'envolent de leur tête
 * (2 s). `onAutres` : celles des autres, à chaque lecture de la salle (pour le message des joueurs).
 */
export function useEnvols(salle: SalleDuel | null, onAutres?: (l: NonNullable<SalleDuel["reactions"]>) => void) {
  const [envols, setEnvols] = useState<Envol[]>([]);
  const vues = useRef<Set<string> | null>(null);
  const autres = useRef(onAutres);
  useEffect(() => {
    autres.current = onAutres;
  });
  useEffect(() => {
    const l = salle?.reactions ?? [];
    const premiere = vues.current === null;
    const v = vues.current ?? new Set<string>();
    vues.current = v;
    // (à l'ouverture, celles d'avant ne s'envolent pas)
    const neuves = l.filter((x) => !v.has(`${x.q}:${x.le}`));
    for (const x of neuves) v.add(`${x.q}:${x.le}`);
    if (premiere || !neuves.length) return;
    const ajout = neuves.map((x) => ({ id: `${x.q}:${x.le}`, q: x.q, e: emojiReaction(x.cle) }));
    const t0 = window.setTimeout(() => {
      setEnvols((e) => [...e, ...ajout].slice(-24));
      const deAutres = neuves.filter((x) => !x.moi);
      if (deAutres.length) autres.current?.(deAutres);
    }, 0);
    const t1 = window.setTimeout(() => setEnvols((e) => e.filter((x) => !ajout.some((y) => y.id === x.id))), 2200);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
    };
  }, [salle?.reactions]);
  return envols;
}

/** 😂 « Réagis : 😂 😱 😠 🤔 👏 » : pendant un tour, pour la salle (le ❤️ reste sous chaque figurine). */
export function ReagirDuel({ onReagir, titre = PM.reagis, joueur }: { onReagir: (c: CleReactionDuel) => void; titre?: string; joueur?: boolean }) {
  return (
    <div className="dd-bas dd-reagis dd-reagis-salle" data-reagir-salle={joueur ? undefined : ""} data-reagir-joueur={joueur ? "" : undefined}>
      <small>{titre}</small>
      {REACTIONS_DUEL.map((r) => (
        <button key={r.cle} type="button" aria-label={r.nom} data-reagir-duel={r.cle} onClick={() => onReagir(r.cle)}>
          {r.e}
        </button>
      ))}
    </div>
  );
}

/** Le message aux joueurs : « 😂 Teddy, Kilian et Aurelia rient » (une ligne par réaction). */
export function messagesDesReactions(l: NonNullable<SalleDuel["reactions"]>): string[] {
  const par = new Map<CleReactionDuel, string[]>();
  for (const x of l) par.set(x.cle, [...new Set([...(par.get(x.cle) ?? []), x.prenom])]);
  return [...par].map(([c, prenoms]) => PM.reagissent(c, prenoms));
}

export function BandeDuel({ salle, envols = [] }: { salle: SalleDuel | null; envols?: Envol[] }) {
  const bande: { x: SpectateurDuel; pos: number }[] = [];
  if (salle) {
    const groupes: [CoteDuel | null, SpectateurDuel[]][] = [
      ["b", salle.tribunes.b],
      [null, salle.milieu ?? []],
      ["a", salle.tribunes.a],
    ];
    for (const [c, l] of groupes) l.forEach((x, i) => bande.push({ x, pos: placeDansLaBande(c, i, l.length) }));
  }
  return (
    <div className="dd-bande" data-bande-direct>
      {bande.map(({ x, pos }) => (
        <span key={x.q} className={`dd-tete${x.moi ? " moi" : ""}`} style={{ left: `${pos}%` }} data-tete-direct={x.q} data-place={pos}>
          <Rond src={x.figurine} prenom={x.prenom} taille={28} />
          <small>{x.moi ? "Toi" : x.prenom}</small>
          {envols
            .filter((e) => e.q === x.q)
            .map((e) => (
              <em key={e.id} className="dd-envol" aria-hidden="true" data-envol={e.e}>
                {e.e}
              </em>
            ))}
        </span>
      ))}
    </div>
  );
}

/** « Tu es avec qui ? » : deux gros boutons (le défié à gauche). */
export function ChoixDuCote({ duel, salle, onChoisir }: { duel: DuelVu; salle: SalleDuel | null; onChoisir: (c: CoteDuel) => void }) {
  const b = duel.b;
  if (!b) return null;
  return (
    <div className="dd-bas dd-choix" data-avec-qui>
      <small>{PD.avecQui}</small>
      {(["b", "a"] as const).map((c) => {
        const j = c === "a" ? duel.a : b;
        const la = salle?.mienne === c;
        return (
          <button key={c} type="button" className={`dd-camp ${c}${la ? " la" : ""}`} aria-pressed={la} data-avec={c} disabled={!salle?.ouvert} onClick={() => !la && onChoisir(c)}>
            <Rond src={j.figurine} prenom={j.prenom} taille={24} />
            {j.prenom}
          </button>
        );
      })}
    </div>
  );
}

/** Les mentions gagnées (celui qui en a reçu le plus ; les deux à égalité). */
export function MentionsGagnees({ resultat, nom, figurine }: { resultat: SalleDuel["resultat"]; nom: (c: CoteDuel) => string; figurine: (c: CoteDuel) => string | null }) {
  if (!resultat || !resultat.mentions.length) return <p className="dd-doux">{PD.mentionsArrivent}</p>;
  return (
    <>
      {MENTIONS_DUEL.map((m) => {
        const pour = resultat.mentions.find((x) => x.cle === m.cle)?.pour ?? [];
        if (!pour.length) return null;
        return (
          <p key={m.cle} className="dd-mention" data-mention-gagnee={m.cle}>
            {m.e} {m.nom}
            <span>
              {pour.map((c) => (
                <span key={c} className="dd-q">
                  <Rond src={figurine(c)} prenom={nom(c)} taille={22} />
                  {nom(c)}
                </span>
              ))}
            </span>
          </p>
        );
      })}
    </>
  );
}

/** Les mentions à donner : un toucher par mention (le redonner au même le reprend). */
export function MentionsADonner({ mes, onDonner, nom, figurine }: { mes: SalleDuel["mesMentions"]; onDonner: (m: CleMention, c: CoteDuel) => void; nom: (c: CoteDuel) => string; figurine: (c: CoteDuel) => string | null }) {
  return (
    <>
      {MENTIONS_DUEL.map((m) => (
        <p key={m.cle} className="dd-mention" data-mention-direct={m.cle}>
          {m.e} {m.nom}
          <span>
            {(["b", "a"] as const).map((c) => {
              const donnee = mes[m.cle] === c;
              return (
                <button key={c} type="button" className={`dd-q${donnee ? " donne" : ""}`} aria-pressed={donnee} data-pour={c} onClick={() => onDonner(m.cle, c)}>
                  <Rond src={figurine(c)} prenom={nom(c)} taille={20} />
                  {nom(c)}
                </button>
              );
            })}
          </span>
        </p>
      ))}
    </>
  );
}

/** 🤝 L'accord de partage d'un joueur, et « Changer ». */
export function LigneAccord({ oui, onChanger }: { oui: boolean; onChanger: () => void }) {
  return (
    <p className="dd-doux dd-accord" data-mon-accord={oui ? "oui" : "non"}>
      {oui ? P.accordOui : P.accordNon}
      <button type="button" data-changer-accord onClick={onChanger}>
        {P.accordChanger}
      </button>
    </p>
  );
}

/**
 * Les trois armes, à mon tour : 🎙 ma voix, 🪧 une pancarte (« 🪧 Lever »), ⏪ une preuve (« ⏪ Montrer ces 3 s »). `auto` (en
 * direct) : la voix part dès qu'elle est dite ; sinon (à distance) « Jouer mon tour ». `finChrono` : une pancarte écrite part
 * toute seule. `apres` : ce qui vient dessous (l'accord, « Pas aujourd'hui »).
 */
export function ArmesDuel({
  duree,
  debutPreuve,
  onRejouer,
  onJouer,
  auto = false,
  finChrono = false,
  apres,
}: {
  duree: number;
  debutPreuve: number;
  onRejouer: (t: number) => void;
  onJouer: (corps: Record<string, unknown>) => Promise<string | null>;
  auto?: boolean;
  finChrono?: boolean;
  apres?: ReactNode;
}) {
  const [arme, setArme] = useState<ArmeDuel | null>(null);
  const [texte, setTexte] = useState("");
  const [voix, setVoix] = useState<VoixPrete | null>(null);
  const [debut, setDebut] = useState(debutPreuve);
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState("");
  const finPreuve = Math.max(0, Math.floor(duree - DUEL.preuveS));
  const jouer = async (corps: Record<string, unknown>) => {
    if (occupe) return;
    setOccupe(true);
    const n = await onJouer(corps);
    setOccupe(false);
    if (n) setNote(n);
    else {
      setArme(null);
      setNote("");
    }
  };
  const envoyerVoix = async (v: VoixPrete) => {
    setNote(P.voixEnvoi);
    let son = "";
    try {
      son = await enDataUrl(v.blob);
    } catch {
      return setNote("Ça n’a pas marché. Réessaie.");
    }
    await jouer({ arme: "voix", son, duree: v.duree });
  };
  useEffect(() => {
    if (!(finChrono && arme === "pancarte" && texte.trim())) return;
    const id = window.setTimeout(() => void jouer({ arme: "pancarte", texte }), 0);
    return () => window.clearTimeout(id);
  }, [finChrono]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="dd-bas" data-armes-direct>
      <small>{PD.choisisTonArme}</small>
      <div className="dd-armes">
        {ARMES_DUEL.map((a) => (
          <button key={a.cle} type="button" data-arme-direct={a.cle} aria-pressed={arme === a.cle} className={arme === a.cle ? "la" : ""} disabled={occupe} onClick={() => setArme(a.cle)}>
            <b>{a.e}</b>
            {a.nom}
          </button>
        ))}
      </div>
      {arme === "voix" && (
        <VoixDuel
          pret={voix}
          onPret={(v) => {
            setVoix(v);
            if (v && auto) void envoyerVoix(v);
          }}
        />
      )}
      {arme === "voix" && !auto && voix && (
        <button type="button" className="dd-oui" data-jouer-voix disabled={occupe} onClick={() => void envoyerVoix(voix)}>
          {P.jouer}
        </button>
      )}
      {arme === "pancarte" && (
        <form
          className="dd-feuille"
          onSubmit={(e) => {
            e.preventDefault();
            if (texte.trim()) void jouer({ arme: "pancarte", texte });
          }}
        >
          <small>{PD.taPancarte}</small>
          <input value={texte} maxLength={DUEL.pancarte} placeholder={PD.placePancarte} aria-label={PD.placePancarte} onChange={(e) => setTexte(e.target.value)} data-pancarte-direct-texte autoFocus />
          <button type="submit" className="dd-oui" data-lever-pancarte disabled={occupe || !texte.trim()}>
            {PD.lever}
          </button>
        </form>
      )}
      {arme === "preuve" && (
        <div className="dd-preuve">
          <button type="button" aria-label={P.plusTot} onClick={() => setDebut((x) => Math.max(0, x - 1))}>
            {P.plusTot}
          </button>
          <button type="button" className="dd-voir" onClick={() => onRejouer(debut)}>
            {P.preuve(debut)}
          </button>
          <button type="button" aria-label={P.plusTard} onClick={() => setDebut((x) => Math.min(finPreuve, x + 1))}>
            {P.plusTard}
          </button>
          <button type="button" className="dd-oui" data-montrer-preuve disabled={occupe} onClick={() => void jouer({ arme: "preuve", t: debut })}>
            {PD.montrer}
          </button>
        </div>
      )}
      {note && (
        <p className="dd-note" role="status" data-note-armes>
          {note}
        </p>
      )}
      {apres}
    </div>
  );
}

/** 🚶❤️🏅 Un geste de la salle ; ✨ (lot L3) pendant un tour, avec le tour regardé et la seconde de son passage. */
export type GesteSalle = ({ cote: CoteDuel } | { coeur: CoteDuel } | { mention: CleMention; pour: CoteDuel } | { reaction: CleReactionDuel }) & { moment?: { de: CoteDuel; s: number } };

/** ⚔️ Le face-à-face, à la place des fauteuils. */
export function SceneDirect({
  duel,
  salle,
  decalage,
  duree,
  seconde,
  onJouer,
  onBouger,
  onReagir,
  onRejouer,
  onFiche,
  onAccord,
  onFermer,
}: {
  duel: DuelVu;
  salle: SalleDuel | null;
  decalage: number;
  duree: number;
  seconde: () => number;
  onJouer: (corps: Record<string, unknown>) => Promise<string | null>;
  onBouger: (corps: GesteSalle) => Promise<string | null>;
  onReagir: (cle: string) => void;
  onRejouer: (t: number) => void;
  onFiche: (q: string, prenom: string, figurine: string | null) => void;
  onAccord: (oui: boolean) => Promise<string | null>;
  onFermer: () => void;
}) {
  const t = useHorloge(decalage);
  const ph = etapeIci(duel, t);
  const moi = coteDe(duel);
  const b = duel.b;
  const [note, setNote] = useState("");
  const [toasts, toast] = useToasts();
  const [coeursVolent, setCoeursVolent] = useState(0);
  const [episode, setEpisode] = useState<boolean | "partage">(false);
  const [bloque, setBloque] = useState(false);
  const [mentionnee, setMentionnee] = useState(false);
  const [debutPreuve] = useState(() => Math.max(0, Math.floor(duel.t ?? seconde())));
  const nom = (c: CoteDuel) => (c === moi ? "Toi" : c === "a" ? duel.a.prenom : (b?.prenom ?? ""));
  const chez = (c: CoteDuel) => (c === moi ? "toi" : c === "a" ? duel.a.prenom : (b?.prenom ?? ""));
  const figurine = (c: CoteDuel) => (c === "a" ? duel.a.figurine : (b?.figurine ?? null));
  const tourDe = (c: CoteDuel): TourDuel | undefined => duel.tours.find((x) => x.de === c);
  const etape = ph?.etape ?? "verdict";
  const joue: CoteDuel | null = etape === "tour-b" || etape === "montre-b" ? "b" : etape === "tour-a" || etape === "montre-a" ? "a" : null;
  const montre = etape === "montre-a" || etape === "montre-b";
  const tourMontre = montre && joue ? tourDe(joue) : undefined;
  const ecoule = ph ? Math.max(0, (t - ph.debut) / 1000) : 0;
  const reste = ph ? resteS(ph, t) : 0;
  const aMoi = moi !== null && (etape === "tour-b" ? moi === "b" : etape === "tour-a" ? moi === "a" : false) && !tourDe(moi);
  // (✨ lot L3 : un geste de la salle pendant un tour garde sa seconde — les meilleurs moments de l'épisode)
  const geste = () => (tourMontre && joue ? { moment: { de: joue, s: Math.round(ecoule * 10) / 10 } } : {});
  // (😂 les réactions de la salle s'envolent des têtes ; les joueurs les lisent : « 😂 Teddy et Kilian rient »)
  const envols = useEnvols(salle, (l) => {
    if (moi) for (const m of messagesDesReactions(l)) toast(m);
  });

  // 🚶 la salle : qui a changé de côté (« passe chez », « revient chez »), les ❤️ qui m'arrivent
  const avant = useRef<{ cotes: Map<string, CoteDuel | null>; vus: Map<string, Set<CoteDuel>>; coeurs: Set<string> } | null>(null);
  useEffect(() => {
    if (!salle) return;
    const cotes = new Map<string, CoteDuel | null>();
    const prenoms = new Map<string, SpectateurDuel>();
    for (const c of ["a", "b"] as const)
      for (const x of salle.tribunes[c]) {
        cotes.set(x.q, c);
        prenoms.set(x.q, x);
      }
    for (const x of salle.milieu ?? []) {
      cotes.set(x.q, null);
      prenoms.set(x.q, x);
    }
    const coeurs = new Set(moi ? salle.coeurs[moi].map((x) => x.q) : []);
    const a = avant.current;
    const annonces: string[] = [];
    let nouveauxCoeurs = 0;
    if (a) {
      for (const [q, c] of cotes) {
        const etait = a.cotes.get(q);
        if (!c || etait === undefined || etait === c) continue;
        const x = prenoms.get(q);
        const deja = a.vus.get(q)?.has(c);
        if (x?.moi) annonces.push(deja ? PD.tuReviens(chez(c)) : PD.tuPasses(chez(c)));
        else if (x) annonces.push(deja ? PD.revient(x.prenom, chez(c)) : PD.passe(x.prenom, chez(c)));
      }
      if (moi)
        for (const x of salle.coeurs[moi])
          if (!a.coeurs.has(x.q)) {
            annonces.push(PD.coeurPourToi(x.prenom));
            nouveauxCoeurs++;
          }
    }
    const vus = a?.vus ?? new Map<string, Set<CoteDuel>>();
    for (const [q, c] of cotes) if (c) vus.set(q, new Set([...(vus.get(q) ?? []), c]));
    avant.current = { cotes, vus, coeurs };
    if (!annonces.length) return;
    const id = window.setTimeout(() => {
      for (const x of annonces) toast(x);
      if (nouveauxCoeurs) setCoeursVolent((n) => n + 1);
    }, 0);
    return () => window.clearTimeout(id);
  }, [salle]); // eslint-disable-line react-hooks/exhaustive-deps

  // 🗳️ le dernier mot à la salle : on le dit une fois
  const ditDernierMot = useRef(false);
  useEffect(() => {
    if (etape !== "dernier-mot" || ditDernierMot.current) return;
    ditDernierMot.current = true;
    toast(moi ? PD.dernierMotSalle : PD.teDecider);
  }, [etape]); // eslint-disable-line react-hooks/exhaustive-deps

  // 🎙 le tour qui passe devant la salle : sa voix (depuis là où on en est), la preuve rejouée sur la vidéo
  const cleMontre = tourMontre ? `${tourMontre.de}-${tourMontre.le}` : "";
  useEffect(() => {
    if (!tourMontre || !ph) return;
    if (tourMontre.arme === "preuve") {
      onRejouer(tourMontre.t ?? 0);
      return;
    }
    if (tourMontre.arme !== "voix" || !tourMontre.son) return;
    const a = new Audio(tourMontre.son);
    const depuis = Math.max(0, (Date.now() + decalage - ph.debut) / 1000);
    if (depuis > 0.5) a.currentTime = depuis;
    void a.play().then(
      () => setBloque(false),
      () => setBloque(true),
    );
    return () => a.pause();
  }, [cleMontre]); // eslint-disable-line react-hooks/exhaustive-deps
  const ecouter = () => {
    if (!tourMontre?.son || !ph) return;
    const a = new Audio(tourMontre.son);
    a.currentTime = Math.max(0, (Date.now() + decalage - ph.debut) / 1000);
    setBloque(false);
    void a.play().catch(() => setBloque(true));
  };

  if (!ph || !b) return null;
  const resultat = salle?.resultat;
  const verdict = etape === "verdict";
  // (😇😈 lot AD5 : le côté qui l'emporte, nommé)
  const gagnant = resultat && resultat.bascule !== "egal" ? (resultat.bascule === "a" ? duel.a : b) : null;
  const basculeTexte = resultat ? (resultat.bascule === "egal" ? PD.basculeEgal : gagnant?.cote ? PD.lEmporte(`${gagnant.cote === "ange" ? "😇" : "😈"} ${nomDuJoueur(gagnant, true)}`) : PD.basculeChez(chez(resultat.bascule))) : PD.finDuDuel;
  const chronoTexte =
    etape === "verdict" ? chrono(0) : etape === "dernier-mot" ? `🗳️ ${chrono(reste)}` : joue ? `${nom(joue)} · ${chrono(etape.startsWith("tour") ? reste : resteS(ph, t))}` : chrono(DUEL_DIRECT.tourS);
  const tourTexte =
    etape === "verdict" ? PD.finDuDuel : etape === "dernier-mot" ? PD.dernierMot : joue ? (joue === moi ? PD.tonTour : PD.tourDe(nom(joue))) : PD.unTourChacun;
  const pancarteLevee = tourMontre?.arme === "pancarte" ? tourMontre : undefined;
  const monAccord = moi ? duel.accord[moi] : false;

  const figure = (c: CoteDuel) => {
    const j = c === "a" ? duel.a : b;
    const parle = joue === c;
    return (
      <JoueurDeScene
        c={c}
        j={j}
        nom={nom(c)}
        etat={parle ? (montre ? "parle" : "prepare") : joue ? "ecoute" : null}
        {...(j.cote && j.rush ? { cote: { cote: j.cote, rush: j.rush, bouche: (parle && montre && tourMontre?.arme !== "preuve") || (verdict && resultat?.bascule === c) } } : {})}
        onde={parle && montre && tourMontre?.arme === "voix"}
        pancarte={pancarteLevee?.de === c ? pancarteLevee.texte : undefined}
        onFiche={() => j.q && onFiche(j.q, j.prenom, j.figurine)}
        coeur={
          !moi && !verdict && salle?.ouvert
            ? {
                donne: salle.mesCoeurs.includes(c),
                aria: PD.coeurAria(j.prenom),
                onClick: async () => {
                  const donne = !salle.mesCoeurs.includes(c);
                  const n = await onBouger({ coeur: c, ...geste() });
                  if (n) setNote(n);
                  else if (donne) toast(PD.coeurA(j.prenom));
                },
              }
            : undefined
        }
      />
    );
  };

  const coteQuiParle = joue ? (joue === "a" ? duel.a : b)?.cote : undefined;
  const sousTitre = (() => {
    if (!joue || verdict || etape === "dernier-mot") return null;
    const qui = joue === moi ? "Toi" : nom(joue);
    if (!montre) return joue === moi ? null : { texte: PD.prepare(qui) };
    if (!tourMontre) return null;
    if (tourMontre.arme === "voix") return { titre: `🎙 ${qui}`, texte: tourMontre.texte ? motsDits(tourMontre.texte, tourMontre.duree ?? 0, ecoule) : "…", ecouter: bloque && Boolean(tourMontre.son), bd: tourMontre.texte ?? "" };
    if (tourMontre.arme === "preuve") return { texte: PD.preuveDe(qui, tourMontre.t ?? 0) };
    return null;
  })();

  return (
    <section className={`dd-scene etape-${etape}`} aria-label={PD.scene} data-scene-direct={duel.id} data-etape-direct={etape}>
      <style>{STYLES_DUEL_DIRECT}</style>
      {/* 😇😈 (lot AD5) « L'ange d'Élodie contre le démon de Kilian » */}
      {titreDesCotes(duel.a, b) && (
        <p className="dd-titre-cotes" data-titre-cotes>
          {titreDesCotes(duel.a, b)}
        </p>
      )}
      <div className="dd-barre">
        <span className="dd-question">⚔️ {duel.question}</span>
        <span className="dd-chrono" data-chrono-direct={reste}>
          {chronoTexte}
        </span>
      </div>
      <p className={`dd-tour${pancarteLevee ? " cache" : ""}`} data-tour-direct={etape}>
        {tourTexte}
      </p>
      <div className="dd-face">
        {figure("b")}
        {figure("a")}
        {sousTitre && joue && (
          <SousTitre
            c={joue}
            titre={"titre" in sousTitre ? sousTitre.titre : undefined}
            texte={sousTitre.texte}
            onEcouter={"ecouter" in sousTitre && sousTitre.ecouter ? ecouter : undefined}
            bd={Boolean(coteQuiParle && "bd" in sousTitre && sousTitre.bd)}
          />
        )}
        {/* 😇😈 (lot AD5) ses mots en lettres BD, de la bouche de son côté */}
        {coteQuiParle && joue && sousTitre && "bd" in sousTitre && sousTitre.bd && <CriDuJoueur c={joue} cote={coteQuiParle} texte={sousTitre.bd} />}
        {coeursVolent > 0 &&
          [0, 1, 2].map((i) => (
            <span key={`${coeursVolent}-${i}`} className="dd-vole" style={{ ["--i" as string]: String(i) }} aria-hidden="true">
              ❤️
            </span>
          ))}
      </div>
      <JaugeVS penche={salle?.penche ?? 0} g={nom("b")} d={nom("a")} />
      <BandeDuel salle={salle} envols={envols} />
      <ToastsDuel l={toasts} />

      {verdict ? (
        <div className="dd-verdict" data-verdict-direct={resultat?.bascule ?? ""}>
          <h4>
            {basculeTexte}
            {moi ? ` · ${PD.sesMentions}` : ""}
          </h4>
          {/* (les joueurs voient les mentions arriver ; les spectateurs, une fois qu'ils ne se donnent plus) */}
          {(moi || t >= ph.fin) && <MentionsGagnees resultat={resultat} nom={nom} figurine={figurine} />}
          {!moi && t < ph.fin && (
            <>
              <small className="dd-doux">{PD.donneMention}</small>
              <MentionsADonner
                mes={salle?.mesMentions ?? {}}
                nom={nom}
                figurine={figurine}
                onDonner={async (m, c) => {
                  const n = await onBouger({ mention: m, pour: c });
                  if (n) setNote(n);
                  else setMentionnee(true);
                }}
              />
              {mentionnee && (
                <p className="dd-merci" data-merci-direct>
                  {PD.merci}
                </p>
              )}
            </>
          )}
          {moi && salle && resultat && <BoutonEpisode duel={duel} salle={salle} onOuvrir={() => setEpisode(true)} />}
          {/* (🗳️ lot L3 : « Et tes potes ? », aux deux joueurs seulement) */}
          {moi && salle && resultat && <PotesDesJoueurs duel={duel} salle={salle} onPartager={() => setEpisode("partage")} />}
          {moi && (
            <LigneAccord
              oui={monAccord}
              onChanger={async () => {
                const n = await onAccord(!monAccord);
                if (n) setNote(n);
              }}
            />
          )}
          <button type="button" className="dd-retour" data-retour-salle onClick={onFermer}>
            {PD.retourSalle}
          </button>
        </div>
      ) : aMoi ? (
        <ArmesDuel duree={duree} debutPreuve={debutPreuve} onRejouer={onRejouer} onJouer={onJouer} auto finChrono={reste === 0} />
      ) : moi ? (
        <div className="dd-bas dd-reagis" data-reagis-direct>
          <small>Réagis :</small>
          {REACTIONS_FIL.map((r) => (
            <button key={r.cle} type="button" aria-label={r.nom} onClick={() => onReagir(r.cle)}>
              {r.e}
            </button>
          ))}
        </div>
      ) : (
        <>
          <ChoixDuCote
            duel={duel}
            salle={salle}
            onChoisir={async (c) => {
              const n = await onBouger({ cote: c, ...geste() });
              if (n) setNote(n);
            }}
          />
          {/* (😂 pendant un tour : « Réagis » — maquette validée le 5 décembre 2026) */}
          {tourMontre && joue && (
            <ReagirDuel
              onReagir={async (c) => {
                const n = await onBouger({ reaction: c, ...geste() });
                if (n) setNote(n);
              }}
            />
          )}
        </>
      )}
      {note && (
        <p className="dd-note" role="status" data-note-direct>
          {note}
        </p>
      )}
      {episode && salle?.resultat && createPortal(<EpisodeDuel duel={duel} salle={salle} partageDabord={episode === "partage"} onFermer={() => setEpisode(false)} />, document.body)}
    </section>
  );
}

export const STYLES_DUEL_DIRECT = `
.dd-rond{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#3a2433;color:#FBF3EA;box-shadow:0 0 0 2px rgba(255,255,255,.18)}
.dd-rond img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
.dd-rond b{font-size:60%}
.dd-defi{position:fixed;left:max(12px,env(safe-area-inset-left,0px));right:max(12px,env(safe-area-inset-right,0px));top:calc(10px + env(safe-area-inset-top,0px));z-index:80;display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:linear-gradient(90deg,rgba(255,46,154,.24),rgba(255,106,61,.16)),#1d0b17;border:1.5px solid #FF2E9A;color:#FBF3EA;box-shadow:0 12px 32px rgba(0,0,0,.5);animation:dd-arrive .4s cubic-bezier(.3,1.5,.5,1)}
.dd-defi-texte{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.dd-defi-texte b{font-size:15px;line-height:1.2}
.dd-defi-texte small{font-size:12.5px;opacity:.85;overflow-wrap:anywhere}
.dd-defi-rond{position:relative;flex:none;width:34px;height:34px;border-radius:50%;background:conic-gradient(#FF2E9A var(--part,100%),rgba(255,255,255,.14) 0)}
.dd-defi-rond i{position:absolute;inset:4px;border-radius:50%;background:#261b16;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:900}
.dd-defi-boutons{display:flex;gap:8px;width:100%}
.dd-joue-avec{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%}
.dd-joue-avec small{grid-column:1/-1;font-weight:800;font-size:12px;opacity:.85}
.dd-joue-avec button{min-height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#FBF3EA;font:inherit;font-weight:800;font-size:12px;cursor:pointer}
.dd-joue-avec button.on.ange{background:linear-gradient(#ffe9a3,#f5c542);color:#1c1118;border-color:#f5c542}
.dd-joue-avec button.on.demon{background:linear-gradient(#ff7a6e,#d9302a);border-color:#d9302a}
.dd-joue-avec button.on.moi{background:#FF2E9A;border-color:#FF2E9A}
.dd-oui,.dd-non{min-height:44px;border:0;border-radius:999px;padding:0 18px;font:inherit;font-weight:900;font-size:15px;cursor:pointer}
.dd-oui{flex:1;background:#FF2E9A;color:#fff}
.dd-oui:disabled{opacity:.55}
.dd-non{background:rgba(255,255,255,.1);color:#FBF3EA}
.dd-defi-salle{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));z-index:80;transform:translateX(-50%);max-width:calc(100% - 24px);box-sizing:border-box;margin:0;padding:8px 14px;border-radius:999px;background:rgba(31,23,20,.96);border:1.5px solid #FF2E9A;color:#FBF3EA;font-size:13px;font-weight:700;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.45);animation:dd-arrive .35s ease-out}
.dd-scene{position:relative;display:flex;flex-direction:column;gap:6px;margin:8px 0 2px;padding:10px 10px 12px;background:radial-gradient(120% 70% at 50% 30%,rgba(255,194,61,.12),transparent 70%),linear-gradient(180deg,#22091B,#170812);border-block:1px solid rgba(255,255,255,.08);color:#FBF3EA;overflow:hidden;animation:dd-ouvre .35s cubic-bezier(.3,.9,.3,1)}
.fv-carte.pleine .dd-scene{flex:1;min-height:0;margin:4px 0}
.dd-barre{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:12px;background:rgba(255,194,61,.1);border:1px solid rgba(255,194,61,.35);font-size:12.5px;font-weight:800}
.dd-titre-cotes{margin:0 0 6px;text-align:center;font:900 14px/1.25 Bangers,Impact,"Arial Black",system-ui,sans-serif;letter-spacing:.4px;color:#FFD66B;text-shadow:0 2px 0 rgba(0,0,0,.45)}
.dd-joueur.avec-cote .dd-fauteuil{opacity:.35}
.dd-joueur.avec-cote.ecoute .dd-rush-cote{filter:brightness(.6)}
.dd-joueur.avec-cote.parle .dd-rush-cote{transform:translateY(-8px) scale(1.12);transition:transform .35s cubic-bezier(.2,1.5,.4,1)}
.dd-question{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dd-chrono{flex:none;color:#FFC23D;font-variant-numeric:tabular-nums}
.dd-tour{align-self:center;margin:0;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);font-size:12px;font-weight:800;transition:opacity .3s}
.dd-tour.cache{opacity:0}
.dd-barre,.dd-tour,.dd-jauge,.dd-bande,.dd-bas,.dd-note{flex:none}
.dd-face{position:relative;flex:1 1 0;min-height:150px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr);align-items:end}
.dd-joueur{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-height:0;transition:filter .3s}
.dd-spot{position:absolute;left:50%;bottom:30px;width:150px;height:150px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,194,61,.32),transparent 68%);opacity:0;transition:opacity .4s}
.dd-joueur.parle .dd-spot,.dd-joueur.prepare .dd-spot{opacity:1}
.dd-fauteuil{position:absolute;left:50%;bottom:30px;width:118px;height:64px;transform:translateX(-50%);border-radius:22px 22px 12px 12px;background:linear-gradient(#6b2f55,#4a1d3c);box-shadow:inset 0 -8px 0 rgba(0,0,0,.25)}
.dd-joueur.a .dd-fauteuil{background:linear-gradient(#3b5a2e,#25391c)}
.dd-figurine{position:relative;height:clamp(110px,24dvh,190px);max-height:calc(100% - 24px);width:auto;max-width:96%;object-fit:contain;margin-bottom:22px;transition:transform .45s cubic-bezier(.3,1.5,.5,1),filter .3s;-webkit-user-drag:none}
video.dd-rush{aspect-ratio:9/16;object-fit:cover;object-position:50% 30%;border-radius:18px;background:#000;box-shadow:0 10px 24px rgba(0,0,0,.45)}
span.dd-figurine{display:grid;place-items:center;width:90px;height:90px;border-radius:50%;background:#3a1530;font-size:30px;font-weight:900}
.dd-joueur.parle .dd-figurine{transform:scale(1.08) translateY(-6px);filter:drop-shadow(0 0 18px rgba(255,194,61,.7))}
.dd-joueur.prepare .dd-figurine{filter:drop-shadow(0 0 10px rgba(255,194,61,.45))}
.dd-joueur.ecoute .dd-figurine{filter:brightness(.78)}
.dd-joueur.ecoute.reagit .dd-figurine{filter:none}
div.dd-vivante{display:block;flex:none}
.dd-ecoute-rx{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(clamp(110px,24dvh,190px) + 4px);z-index:5;font-size:30px;pointer-events:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6));animation:dd-ecoute 1.8s ease-out forwards}
@keyframes dd-ecoute{0%{opacity:0;transform:translate(-50%,10px) scale(.4)}18%{opacity:1;transform:translate(-50%,-8px) scale(1.35)}70%{opacity:1;transform:translate(-50%,-34px) scale(1.1)}100%{opacity:0;transform:translate(-50%,-52px) scale(1)}}
.dd-nom{position:absolute;bottom:0;left:50%;transform:translateX(-50%);border:0;background:none;color:#FBF3EA;font:inherit;font-size:12.5px;font-weight:900;padding:4px 8px;cursor:pointer;white-space:nowrap}
.dd-coeur{position:absolute;bottom:24px;left:calc(50% + 46px);width:38px;height:38px;border-radius:50%;border:1.5px solid rgba(255,255,255,.25);background:rgba(18,12,9,.85);font-size:16px;cursor:pointer}
.dd-coeur.donne{border-color:#FF2E9A;background:rgba(255,46,154,.35)}
.dd-onde{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);display:flex;gap:3px;align-items:center;height:18px;z-index:2}
.dd-onde i{width:4px;height:30%;border-radius:2px;background:#FFC23D;animation:dd-onde .6s ease-in-out infinite}
.dd-onde i:nth-child(2n){animation-delay:-.2s}.dd-onde i:nth-child(3n){animation-delay:-.4s}
.dd-pancarte{position:absolute;left:50%;bottom:calc(clamp(110px,24dvh,190px) + 6px);transform:translateX(-50%) rotate(-4deg);transform-origin:50% 100%;z-index:4;animation:dd-leve .45s cubic-bezier(.3,1.6,.5,1)}
.dd-pancarte b{display:block;width:min(170px,42vw);padding:10px 8px;border-radius:8px;background:#FFF4E6;color:#1b0a17;border:3px solid #1b0a17;font-weight:900;font-size:16px;line-height:1.1;text-align:center;overflow-wrap:anywhere;text-transform:uppercase}
.dd-pancarte i{display:block;width:6px;height:22px;margin:0 auto;background:#8a5a3a}
.dd-cri{position:absolute;inset:0;z-index:6;pointer-events:none}
.dd-sous.avec-bd{width:auto;background:rgba(18,12,9,.6)}
.dd-sous .dd-lecteur{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.dd-sous{position:absolute;top:0;z-index:5;width:min(220px,58%);margin:0;padding:7px 10px;border-radius:14px;background:rgba(18,12,9,.9);border:1.5px solid #FFC23D;font-size:12.5px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.dd-sous.b{left:0}.dd-sous.a{right:0}
.dd-sous small{display:block;font-size:10.5px;font-weight:900;color:#FFC23D;margin-bottom:2px}
.dd-ecouter{display:block;margin-top:6px;border:0;border-radius:999px;padding:6px 12px;background:#FBF3EA;color:#1d1219;font:inherit;font-weight:900;font-size:12.5px;cursor:pointer}
.dd-vole{position:absolute;left:25%;bottom:60px;font-size:20px;z-index:6;animation:dd-vole 1.4s ease-out forwards;animation-delay:calc(var(--i) * 120ms);opacity:0}
.dd-jauge{position:relative;height:30px;margin:2px 8px 0}
.dd-jauge::before{content:"";position:absolute;left:0;right:0;top:4px;height:10px;border-radius:999px;background:linear-gradient(90deg,#FF2E9A,#ff8fcb 48%,#9db7ff 52%,#7aa2ff)}
.dd-curseur{position:absolute;top:0;width:6px;height:18px;margin-left:-3px;border-radius:3px;background:#fff;box-shadow:0 0 8px rgba(255,255,255,.8);transition:left .7s cubic-bezier(.3,1.4,.5,1)}
.dd-vs{position:absolute;left:50%;top:-4px;transform:translateX(-50%);width:26px;height:26px;border-radius:50%;background:#1d0b17;border:1.5px solid rgba(255,255,255,.3);display:grid;place-items:center;font-size:10px;font-weight:900}
.dd-jauge small{position:absolute;top:16px;font-size:10.5px;font-weight:900}
.dd-jauge small.g{left:0;color:#ff8fcb}.dd-jauge small.d{right:0;color:#9db7ff}
.dd-bande{position:relative;height:46px;margin:0 6px}
.dd-tete{position:absolute;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;transition:left .7s cubic-bezier(.3,1.3,.5,1)}
.dd-tete small{font-size:9.5px;font-weight:800;opacity:.8;max-width:56px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dd-tete.moi .dd-rond{box-shadow:0 0 0 2px #FFC23D}
.dd-toasts{position:absolute;left:0;right:0;top:44%;z-index:8;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none}
.dd-toast{max-width:calc(100% - 24px);padding:6px 12px;border-radius:999px;background:rgba(31,23,20,.95);border:1.5px solid #FFC23D;font-size:12px;font-weight:800;text-align:center;animation:dd-arrive .35s cubic-bezier(.3,1.5,.5,1)}
.dd-bas{display:flex;flex-direction:column;align-items:stretch;gap:6px}
.dd-bas > small{font-size:11.5px;font-weight:800;opacity:.8}
.dd-armes{display:flex;gap:8px}
.dd-armes button{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:52px;border:1px solid rgba(255,255,255,.14);border-radius:14px;background:rgba(255,255,255,.07);color:inherit;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}
.dd-armes button b{font-size:20px}
.dd-armes button.la{border-color:#FF2E9A;background:rgba(255,46,154,.22)}
.dd-feuille{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dd-feuille small{width:100%;font-size:11.5px;opacity:.8}
.dd-feuille input{flex:1;min-width:0;min-height:44px;box-sizing:border-box;border:1.5px solid #FF2E9A;border-radius:12px;background:#1a1310;color:#FBF3EA;padding:0 12px;font:inherit;font-size:16px;font-weight:700}
.dd-feuille .dd-oui{flex:none}
.dd-preuve{display:flex;flex-wrap:wrap;gap:6px}
.dd-preuve button{min-height:40px;border:0;border-radius:12px;padding:0 10px;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-weight:800;cursor:pointer}
.dd-preuve .dd-voir{flex:1;background:#FBF3EA;color:#1d1219}
.dd-preuve .dd-oui{width:100%}
.dd-reagis{flex-direction:row;align-items:center;justify-content:space-between}
.dd-reagis-salle{gap:6px}
.dd-reagis-salle > small{flex:none;width:72px;font-size:11px;font-weight:800;color:#cdb8a4}
.dd-reagis-salle button{flex:1;max-width:52px}
.dd-envol{position:absolute;left:50%;top:-6px;font-style:normal;font-size:24px;pointer-events:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6));animation:dd-envol 2s ease-out forwards}
@keyframes dd-envol{0%{opacity:0;transform:translate(-50%,6px) scale(.4)}15%{opacity:1;transform:translate(-50%,-14px) scale(1.3)}70%{opacity:1;transform:translate(-50%,-40px) scale(1.1)}100%{opacity:0;transform:translate(-50%,-60px) scale(1)}}
.dd-reagis button{width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.08);font-size:20px;cursor:pointer}
.dd-choix{flex-direction:row;align-items:center}
.dd-choix > small{flex:none;width:72px;line-height:1.2}
.dd-camp{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;border-radius:999px;border:1.5px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:inherit;font:inherit;font-size:13px;font-weight:800;cursor:pointer;overflow:hidden}
.dd-camp.b.la{border-color:#FF2E9A;background:rgba(255,46,154,.25)}
.dd-camp.a.la{border-color:#7aa2ff;background:rgba(122,162,255,.22)}
.dd-verdict{position:absolute;left:10px;right:10px;top:78px;z-index:9;max-height:calc(100% - 90px);overflow:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:18px;background:rgba(31,23,20,.97);border:1.5px solid #FFC23D;box-shadow:0 10px 28px rgba(0,0,0,.45);animation:dd-arrive .45s cubic-bezier(.3,1.4,.5,1)}
.fv-carte:not(.pleine) .dd-scene.etape-verdict{min-height:420px}
.dd-verdict h4{margin:0 0 2px;font-size:14px}
.dd-mention{display:flex;align-items:center;gap:8px;margin:0;font-size:13px;font-weight:700}
.dd-mention > span{margin-left:auto;display:flex;gap:6px}
.dd-q{display:inline-flex;align-items:center;gap:4px;padding:3px 9px 3px 3px;border-radius:999px;border:1.5px solid rgba(255,255,255,.2);background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:800}
button.dd-q{cursor:pointer;min-height:32px}
.dd-q.donne{border-color:#FFC23D;background:rgba(255,194,61,.2)}
.dd-merci{margin:2px 0 0;font-size:12.5px;font-weight:800;color:#FFC23D}
.dd-doux{margin:0;font-size:12.5px;opacity:.85}
.dd-accord{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dd-accord button{min-height:32px;border:0;border-radius:999px;padding:0 12px;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-weight:800;font-size:12px;cursor:pointer}
.dd-retour{align-self:flex-end;min-height:38px;border:0;border-radius:999px;padding:0 14px;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.dd-note{margin:0;font-size:12.5px;font-weight:800;color:#FFC23D;text-align:center}
.dd-scene button:focus-visible,.dd-defi button:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.fv-carte.duel-direct .fv-actions,.fv-carte.duel-direct .fv-dire,.fv-carte.duel-direct .fv-rangee{display:none}
.dd-carte-salle{position:relative;display:flex;align-items:center;gap:10px;margin:8px 10px 0;padding:9px 34px 9px 10px;border-radius:16px;background:rgba(38,27,22,.96);border:1.5px solid #FF2E9A;color:#FBF3EA;box-shadow:0 0 22px -8px rgba(255,46,154,.7);animation:dd-arrive .4s cubic-bezier(.3,1.5,.5,1)}
.dd-carte-salle .dd-oui{flex:none;min-height:38px;padding:0 14px;font-size:13px}
.dd-carte-texte{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.dd-carte-texte b{font-size:13px;line-height:1.25}
.dd-carte-texte small{font-size:11.5px;opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dd-duo{display:flex;flex:none}.dd-duo .dd-rond+.dd-rond{margin-left:-10px}
.dd-fermer-carte{position:absolute;right:6px;top:6px;width:26px;height:26px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FBF3EA;font:inherit;font-size:12px;cursor:pointer}
.dd-trace{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);z-index:3;max-width:min(160px,44vw);padding:5px 9px;border-radius:10px;border:0;background:#FFF4E6;color:#1b0a17;font:inherit;font-size:11.5px;font-weight:900;line-height:1.15;text-align:center;overflow-wrap:anywhere;box-shadow:0 4px 12px rgba(0,0,0,.35)}
button.dd-trace{cursor:pointer}
.dd-bulle-camp{position:absolute;right:4px;top:0;z-index:5;max-width:min(170px,46%);margin:0;padding:7px 10px;border-radius:14px 14px 4px 14px;background:#FFF4E6;color:#1b0a17;font-size:12px;font-weight:800;line-height:1.25}
.dd-bulle-camp small{display:block;font-size:10px;color:#8a5a3a;margin-bottom:2px}
.dd-entree{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:radial-gradient(60% 50% at 50% 50%,rgba(255,46,154,.25),transparent 70%);animation:dd-entree 1.5s ease both;pointer-events:none}
.dd-entree span{font-size:clamp(26px,9vw,40px);font-weight:900;letter-spacing:.5px;text-align:center;text-shadow:0 4px 0 #1b0a17,0 0 24px rgba(255,46,154,.6)}
.dd-entree small{font-size:13px;font-weight:800;color:#FFC23D}
.dd-distance.entree .dd-joueur{opacity:.35}
.dd-liens{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;align-items:center}
.dd-lien{min-height:34px;border:0;border-radius:999px;padding:0 12px;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-weight:800;font-size:12px;cursor:pointer}
.dd-rang-parole{display:flex;gap:8px}
.dd-parole{flex:1;min-height:42px;border:1.5px solid rgba(255,255,255,.16);border-radius:999px;padding:0 14px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.dd-feuille-parole{position:absolute;left:10px;right:10px;bottom:10px;z-index:10;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:20px;background:rgba(33,24,20,.98);border:1.5px solid rgba(255,46,154,.55);box-shadow:0 -10px 30px rgba(0,0,0,.45)}
.dd-feuille-parole h4{margin:0;font-size:15px}
.dd-feuille-parole p{margin:0;font-size:12.5px;line-height:1.35;opacity:.9}
.dd-camps-parole{display:flex;flex-direction:column;gap:6px}
.dd-camps-parole button{min-height:42px;border:1.5px solid rgba(255,255,255,.16);border-radius:999px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.dd-defier-parole{min-height:46px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:14.5px;cursor:pointer}
.dd-defier-parole:disabled,.dd-camps-parole button:disabled{opacity:.6}
.dd-carte-question{position:absolute;top:0;z-index:5;width:min(210px,56%);margin:0;padding:7px 10px 8px;border-radius:14px;background:#FFF4E6;color:#1b0a17;font-size:12.5px;font-weight:800;line-height:1.28;overflow-wrap:anywhere;box-shadow:0 8px 18px rgba(0,0,0,.4);animation:dd-arrive .35s cubic-bezier(.3,1.5,.5,1)}
.dd-carte-question.b{left:0}.dd-carte-question.a{right:0}
.dd-carte-question.en-avant{box-shadow:0 0 0 3px #FFC23D,0 10px 24px rgba(0,0,0,.5)}
.dd-carte-question small{display:flex;align-items:center;gap:5px;margin-bottom:3px;font-size:10px;font-weight:900;color:#8a5a3a}
.dd-carte-question em{display:block;margin-top:4px;font-style:normal;font-size:10px;font-weight:900;color:#0b7a4a}
.dd-puces-question{display:flex;gap:8px}
.dd-puces-question button,.dd-armes-reponse button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;border:1.5px solid rgba(255,255,255,.16);border-radius:999px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.dd-puces-question button.la,.dd-armes-reponse button.la,.dd-liste-questions button.la{border-color:#FF2E9A;background:rgba(255,46,154,.22)}
.dd-armes-reponse{display:flex;gap:8px}
.dd-champ-question{box-sizing:border-box;width:100%;min-height:44px;padding:10px 12px;border-radius:14px;border:1.5px solid rgba(255,255,255,.16);background:#120c09;color:inherit;font:inherit;font-size:13.5px;font-weight:700;resize:none}
.dd-bas-question{display:flex;align-items:center;justify-content:space-between;gap:10px}
.dd-bas-question .dd-defier-parole{flex:none;padding:0 18px}
.dd-liste-questions{display:flex;flex-direction:column;gap:6px;max-height:190px;overflow:auto}
.dd-liste-questions button{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border:1.5px solid rgba(255,255,255,.14);border-radius:14px;background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:13px;font-weight:700;line-height:1.3;text-align:left;cursor:pointer}
.dd-liste-questions button.pale{opacity:.45}
.dd-liste-questions small{display:block;font-size:10.5px;font-weight:900;opacity:.75}
.dd-questions-pour-moi{border-color:#FFC23D}
.dd-pour-moi{display:flex;flex-direction:column;gap:4px;font-size:12px;opacity:.9}
.dd-traverses{display:inline-flex;align-items:center;gap:4px;font-weight:800}
.dd-joueur-bas{gap:4px}
.dd-scene .de-accord{display:flex;gap:10px;align-items:flex-start;box-sizing:border-box;padding:10px;border-radius:14px;background:rgba(255,255,255,.07);text-align:left;font-size:12.5px;line-height:1.35;cursor:pointer}
.dd-scene .de-accord input{width:22px;height:22px;margin:0;flex:none;accent-color:#FF2E9A}
.dd-scene .de-accord small{display:block;margin-top:3px;opacity:.75;font-size:11.5px}
@keyframes dd-entree{0%{opacity:0;transform:scale(.85)}15%{opacity:1;transform:scale(1.04)}25%{transform:none}85%{opacity:1}100%{opacity:0}}
@keyframes dd-arrive{from{opacity:0;transform:translateY(-8px) scale(.96)}to{opacity:1;transform:none}}
.dd-defi-salle{animation-name:dd-arrive-c}
@keyframes dd-arrive-c{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translateX(-50%)}}
@keyframes dd-ouvre{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes dd-onde{50%{height:100%}}
@keyframes dd-leve{from{opacity:0;transform:translateX(-50%) rotate(-4deg) scale(.3)}to{opacity:1;transform:translateX(-50%) rotate(-4deg)}}
@keyframes dd-vole{0%{opacity:0;transform:translateY(0) scale(.5)}15%{opacity:1}100%{opacity:0;transform:translate(-40px,-200px) scale(1.2)}}
@media (prefers-reduced-motion:reduce){.dd-entree,.dd-carte-salle,.dd-defi,.dd-defi-salle,.dd-scene,.dd-toast,.dd-verdict,.dd-pancarte,.dd-vole,.dd-onde i,.dd-ecoute-rx{animation:none}.dd-vole{display:none}.dd-tete,.dd-curseur,.dd-figurine{transition:none}}
`;
