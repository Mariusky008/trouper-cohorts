"use client";

/**
 * 🌤️ VOTRE MONDE À DEUX (`docs/univers/album.md` § 20) : le fond que les deux partagent en haut de leur conversation, les attentions
 * posées dedans, le petit nuage en verre qui ouvre le choix. On essaie tout sans rien envoyer ; l'autre le voit changer en ouvrant.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { FilPublic, MessagePublic, RoleMini } from "@/lib/direct/mini-clikme";
import { AIRS, FONDS, MUSIQUES, OBJETS, PETIT_MOT_MAX, fondDuMonde, memeMonde, mondeEnMots, type Monde } from "@/lib/direct/mini-monde";
import { tempsDeLire } from "@/lib/direct/mini-pieces";
import { Trace, garderIci, lireIci } from "./ecrans";
import { STYLES_ACHAT } from "./acheter";
import { STYLES_FILM } from "./film-a-deux";
import { STYLES_PLACE } from "./place-libre";
import { STYLES_SCENE } from "./scene-vivante";
import { ChoisirAttention, STYLES_ATTENTIONS } from "./attentions/carte";
import { ENVIES, type CleAttention, type Envie } from "@/lib/direct/mini-attentions";

// ─── ce qu'on voit ───────────────────────────────────────────────────────────────────────────────────────────────────────

function UnFond({ cle, arrive, fini }: { cle: string; arrive: boolean; fini: () => void }) {
  const f = fondDuMonde(cle);
  if (!f) return null;
  return (
    <div className={`pm-decor${f.sorte === "ciel" ? " ciel" : ""} monde ${f.cle}${arrive ? " arrive" : ""}`} onAnimationEnd={(e) => e.target === e.currentTarget && fini()} data-fond={f.cle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={f.image} alt="" />
      {f.film ? <video src={f.film} poster={f.image} autoPlay muted loop playsInline aria-hidden="true" /> : null}
      {f.sorte === "ciel" ? (
        <>
          <i className="voile" />
          <i className="tombe" />
        </>
      ) : null}
    </div>
  );
}
/** Le fond de leur monde : le nouveau se lève par-dessus l'ancien. `decor` : quand rien n'est posé, celui du rôle. */
export function FondDuMonde({ cle, decor }: { cle: string; decor: ReactNode }) {
  const [pile, setPile] = useState([{ n: 0, cle }]);
  const dessus = pile[pile.length - 1];
  if (dessus.cle !== cle) setPile([...(cle ? [dessus] : []), { n: dessus.n + 1, cle }]);
  return (
    <>
      <style href="pm-fonds" precedence="default">
        {STYLES_FONDS}
      </style>
      {pile.map((x) => (x.cle ? <UnFond key={x.n} cle={x.cle} arrive={x.n > 0} fini={() => setPile((p) => p.slice(-1))} /> : <div key={x.n} style={{ display: "contents" }}>{decor}</div>))}
    </>
  );
}

const Tasse = () => (
  <svg viewBox="0 0 64 70">
    <path d="M45 34c17-3 17 20-1 20" fill="none" stroke="#c9394a" strokeWidth="6" />
    <path d="M5 27c0 26 2 37 22 37s22-11 22-37z" fill="#ef4a48" />
    <path d="M41 30c0 20-2 29-10 33 13-2 18-12 18-36z" fill="#a8233a" />
    <path d="M10 33c.5 14 2 21 6 25" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3.5" strokeLinecap="round" />
    <ellipse cx="27" cy="27" rx="22" ry="7" fill="#ffb7a4" />
    <ellipse cx="27" cy="27.5" rx="18.5" ry="5.2" fill="#5f3019" />
    <g fill="#fff8ee">
      <rect x="16" y="23" width="9" height="6" rx="2.5" />
      <rect x="27" y="25" width="9" height="6" rx="2.5" fill="#ffe3e3" />
      <rect x="24" y="20.5" width="8" height="6" rx="2.5" />
    </g>
    <path className="fume" d="M19 17c-5-6 4-8 0-14M33 17c-5-6 4-8 0-14" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
const Gateau = () => (
  <svg viewBox="0 0 64 70">
    <ellipse cx="32" cy="63" rx="29" ry="5" fill="#f4eef6" />
    <path d="M9 40v20c0 6 46 6 46 0V40z" fill="#b06a3c" />
    <path d="M43 40v24c7-1 12-2 12-4V40z" fill="#7d4424" />
    <path d="M9 38v9c4 6 7 0 11 3s7 3 11 0 7 4 12 0 8 2 12-3v-9z" fill="#ff9cc2" />
    <ellipse cx="32" cy="38" rx="23" ry="7" fill="#ffd7e8" />
    <g strokeWidth="4" strokeLinecap="round">
      <path d="M22 37V22" stroke="#59c8ff" />
      <path d="M32 39V23" stroke="#ffe27a" />
      <path d="M42 37V22" stroke="#a98bff" />
    </g>
    <path className="fume" d="M22 9c5 6 4 10 0 10s-5-4 0-10zM32 10c5 6 4 10 0 10s-5-4 0-10zM42 9c5 6 4 10 0 10s-5-4 0-10z" fill="#ffb12e" />
  </svg>
);
const FLEURS = [
  [15, 20, "#ff6f9c", "#ffd45e"],
  [49, 20, "#ffb03a", "#a8501f"],
  [32, 12, "#fff", "#ffc83a"],
  [24, 28, "#a98bff", "#ffe27a"],
  [41, 29, "#ff5a5f", "#ffd45e"],
] as const;
const Bouquet = () => (
  <svg viewBox="0 0 64 70">
    <path d="M32 46L16 22M32 46V16M32 46l16-24" stroke="#3f8a4d" strokeWidth="3.5" fill="none" />
    <path d="M22 34c-8 0-11-4-12-8 6 0 11 3 12 8zM42 34c8 0 11-4 12-8-6 0-11 3-12 8z" fill="#58ab62" />
    {FLEURS.map(([x, y, a, b]) => (
      <g key={a}>
        {[0, 72, 144, 216, 288].map((d) => (
          <ellipse key={d} cx={x} cy={y - 6} rx="4.6" ry="6" fill={a} transform={`rotate(${d} ${x} ${y})`} />
        ))}
        <circle cx={x} cy={y} r="3.5" fill={b} />
      </g>
    ))}
    <path d="M20 43h24l-4 20c-1 4-15 4-16 0z" fill="#86c3e8" />
    <path d="M38 43h6l-4 20c-.5 2-3 3-6 3z" fill="#4f93c9" />
    <path d="M24.5 47l2.5 13" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
const Ballon = ({ c, d }: { c: string; d: string }) => (
  <svg viewBox="0 0 46 110">
    <path d="M23 56q-6 24 2 54" stroke="#ffffffb0" strokeWidth="1.5" fill="none" />
    <ellipse cx="23" cy="28" rx="20" ry="25" fill={c} />
    <path d="M35 9c10 12 8 32-4 42 6-14 8-28 4-42z" fill={d} />
    <path d="M12 15c-3 5-3 9-2 13" stroke="#fff" strokeOpacity=".8" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M23 52l-4 6h8z" fill={d} />
  </svg>
);
const DESSINS: Record<string, () => ReactNode> = {
  tasse: Tasse,
  bouquet: Bouquet,
  gateau: Gateau,
  coeurs: () => <b style={{ color: "#ff5a8f" }}>♥</b>,
  ballons: () => <Ballon c="#ff5a6e" d="#c92c4c" />,
  lucioles: () => <i className="pm-luciole" />,
};
const BALLONS = [
  [5, 26, "#ff5a6e", "#c92c4c"],
  [46, 16, "#59b8ff", "#2f7fc9"],
  [84, 30, "#ffce45", "#d9962a"],
] as const;
const LUCIOLES = [[8, 78], [22, 40], [36, 82], [48, 50], [58, 30], [70, 84], [86, 60], [93, 34], [47, 70]] as const;
const COEURS = [10, 30, 48, 64, 84, 20, 74] as const;

/** Un petit mot, accroché au-dessus d'eux. */
export const PetitMot = ({ texte }: { texte: string }) => (
  <p className="pm-petit-mot" key={texte} data-petit-mot>
    {texte}
  </p>
);
/** L'attention posée entre eux, ce qui flotte autour, la musique. */
export function Attentions({ monde: { objet, air, musique }, seul }: { monde: Monde; /** un seul Mini-moi sur le nuage : l'objet se pose à côté de lui, pas sur ses genoux */ seul?: boolean }) {
  const Objet = objet && DESSINS[objet];
  return (
    <>
      <div className="pm-air" aria-hidden="true" data-air={air ?? ""}>
        {air === "ballons" ? BALLONS.map(([x, y, c, d], k) => <span key={c} className="ballon" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `-${k}s` }}><Ballon c={c} d={d} /></span>) : null}
        {air === "coeurs" ? COEURS.map((x, k) => <span key={x} className="monte" style={{ left: `${x}%`, bottom: `${18 + (k % 3) * 12}%`, animationDelay: `${k * 0.6}s` }}>♥</span>) : null}
        {air === "lucioles" ? LUCIOLES.map(([x, y], k) => <span key={x} className="pm-luciole vole" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `-${k * 0.8}s` }} />) : null}
        {musique ? [14, 38, 82, 62].map((x, k) => <span key={x} className="monte note" style={{ left: `${x}%`, bottom: `${40 + (k % 2) * 14}%`, animationDelay: `${k * 0.7}s` }}>{k % 2 ? "♫" : "♪"}</span>) : null}
      </div>
      {Objet ? (
        <div className={seul ? "pm-objet seul" : "pm-objet"} key={objet} role="img" aria-label={OBJETS.find((o) => o.cle === objet)?.nom} data-objet={objet}>
          <Objet />
        </div>
      ) : null}
      {musique ? <Musique key={musique} src={MUSIQUES.find((m) => m.cle === musique)!.src} /> : null}
    </>
  );
}
/** 🎵 Un toucher pour l'écouter, un autre pour la couper. (Elle ne part jamais seule : on ouvre parfois ses messages en plein cours.) */
function Musique({ src }: { src: string }) {
  const air = useRef<HTMLAudioElement>(null);
  const [joue, setJoue] = useState(false);
  return (
    <button type="button" className="pm-musique" aria-label={joue ? "Couper la musique" : "Écouter la musique"} aria-pressed={joue} onClick={() => (joue ? air.current?.pause() : void air.current?.play().catch(() => undefined))} data-musique={joue ? "joue" : "muette"}>
      <Trace t={joue ? "stop" : "note"} taille={19} />
      <audio ref={air} src={src} preload="none" onPlay={() => setJoue(true)} onPause={() => setJoue(false)} />
    </button>
  );
}

// ─── le changer ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Leur monde, tel qu'il se montre : la première fois qu'on voit ce que l'autre a changé, d'abord celui d'avant, puis le nouveau. `essayer` : ce qu'on choisit se voit tout de suite, chez soi seulement. */
export function useMonde(fil: Pick<FilPublic, "monde" | "jour"> | null) {
  const m = fil?.monde ?? null;
  // (sitôt lu, le serveur ne le dit plus neuf : ici, on le regarde quand même arriver)
  const [arrive, setArrive] = useState("");
  if (m?.neuf && arrive !== m.id) setArrive(m.id);
  const [vu, setVu] = useState("");
  const [essai, setEssai] = useState<Monde | null>(null);
  // (🎭 celui de ses Mini-moi qu'il y met : il se voit tout de suite, chez lui seulement)
  const [mini, setMini] = useState<RoleMini | null>(null);
  const [ouvert, setOuvert] = useState(false);
  /** ouvert par « Film à deux », « Une attention » : tout de suite à la bonne page */
  const [depart, setDepart] = useState<Depart>("ciel");
  const attend = m && arrive === m.id && vu !== m.id ? m.id : "";
  const image = fondDuMonde(m?.la.fond)?.image ?? "";
  useEffect(() => {
    if (!attend) return;
    if (image) new Image().src = image;
    const t = window.setTimeout(() => setVu(attend), 1300);
    return () => window.clearTimeout(t);
  }, [attend, image]);
  const fermer = () => {
    setOuvert(false);
    setEssai(null);
    setMini(null);
  };
  // (🎭 rien de neuf depuis un jour : le fond de leur scène du jour, choisi en ouvrant ; un ciel qui arrive le remplace)
  const [matin, setMatin] = useState<{ fond: Monde["fond"]; sur: string } | null | undefined>(undefined);
  if (fil && matin === undefined) setMatin(fil.jour ? { fond: fil.jour.fond, sur: m?.id ?? "" } : null);
  const reste = { ouvert, essayer: setEssai, ouvrir: () => {
    setDepart("ciel");
    if (ouvert) fermer();
    else setOuvert(true);
  }, vers: (page: Depart) => {
    setDepart(page);
    setOuvert(true);
  }, depart, fermer, mini, prendre: setMini };
  if (essai === null && matin && matin.sur === (m?.id ?? "")) return { la: { fond: matin.fond } as Monde, duJour: true, ...reste };
  return { duJour: false, la: essai ?? (attend ? m!.avant : (m?.la ?? null)), ...reste };
}

/**
 * 🎭 Leur scène du jour : trois répliques, une seule fois par jour. `dit` : celle qui se dit ; `parleur` : 0, son Mini-moi ; 1, l'autre.
 * Elle attend que l'autre soit assis là (`pret`) ; elle se tait dès qu'autre chose se passe.
 */
export function useJour(fil: FilPublic | null, ami: string, pret: boolean): { dit: string; parleur: 0 | 1 } | null {
  const jour = fil?.jour ?? null;
  const [pas, setPas] = useState(-1);
  const cle = jour && pret ? `${ami}-${jour.cle}` : "";
  useEffect(() => {
    if (!cle || lireIci("clikme-scene-du-jour").split(" ").includes(cle)) return;
    const t = window.setTimeout(() => {
      // (les autres amis aussi ont la leur : on garde les cinquante dernières)
      garderIci("clikme-scene-du-jour", [...lireIci("clikme-scene-du-jour").split(" "), cle].slice(-50).join(" "));
      setPas(0);
    }, 1200);
    return () => window.clearTimeout(t);
  }, [cle]);
  const r = pas >= 0 ? jour?.dits[pas] : undefined;
  const texte = r?.texte ?? "";
  useEffect(() => {
    if (!texte) return;
    const t = window.setTimeout(() => setPas((x) => x + 1), tempsDeLire(texte) + 300);
    return () => window.clearTimeout(t);
  }, [texte]);
  return r ? { dit: r.texte, parleur: r.moi ? 0 : 1 } : null;
}

/** Le petit nuage en verre ; `neuf` : rien n'est posé encore, il dit son nom quelques secondes. */
export const BoutonCiel = ({ ouvert, neuf, faire }: { ouvert: boolean; neuf: boolean; faire: () => void }) => (
  <button type="button" className={`pm-points pm-le-ciel${neuf ? " dit" : ""}`} aria-label="Changer votre ciel" aria-expanded={ouvert} onClick={faire} data-changer-ciel>
    <Trace t="ciel" taille={24} />
    {neuf ? <span aria-hidden="true">Votre ciel</span> : null}
  </button>
);

const Pastille = ({ fond }: { fond: string }) => {
  const f = fondDuMonde(fond);
  return <i className={`pm-pastille${f?.sorte === "ciel" ? ` ${f.cle}` : ""}`} style={f?.sorte === "lieu" ? { backgroundImage: `url(/mini/mondes/${f.cle}-petit.webp)` } : undefined} />;
};
/** Dans la conversation : « Léo a changé votre ciel ». */
export function LigneDuCiel({ m, prenom }: { m: Pick<Extract<MessagePublic, { quoi: "ciel" }>, "moi" | "change" | "fond" | "role">; prenom: string }) {
  return (
    <p className="pm-ligne-ciel" data-ligne-ciel={m.fond}>
      {m.fond && m.change !== "role" ? <Pastille fond={m.fond} /> : null}
      {m.moi ? "" : `${prenom} `}
      {mondeEnMots(m.moi, m.change, m.role)}
    </p>
  );
}

const ONGLETS = [
  { cle: "ciel", nom: "Ciel" },
  { cle: "lieu", nom: "Lieu" },
  { cle: "attention", nom: "Attention" },
  { cle: "film", nom: "Film" },
] as const;
type Depart = (typeof ONGLETS)[number]["cle"];
/** 🎬 À deux seulement : l'un des deux n'a pas encore de Mini-moi. */
export const FilmADeux = ({ quand, place }: { quand: string; /** la place à prendre, ou à garder */ place?: { nom: string; faire: () => void } }) => (
  <>
    <p className="pm-film-dit" data-film-a-deux>
      Un film se joue à deux. Il s’ouvre dès que {quand}.
    </p>
    {place ? (
      <button type="button" className="pm-pilule" onClick={place.faire} data-film-place>
        {place.nom}
      </button>
    ) : null}
  </>
);
/** Le choix, à la place de quoi écrire : tout se voit au-dessus, rien ne part avant le bouton. */
export function ChoisirCiel({ depart = "ciel", la, pose, prenom, voir, fermer, envoyer, film, minis, attentions }: { depart?: Depart; /** 🌷 (`attentions/carte.tsx`) ; absent : seulement la musique et le petit mot */ attentions?: { permis: FilPublic["fichiers"]; preparer: (cle: CleAttention) => void }; /** 🎭 lequel de ses Mini-moi s'y assoit (`vu` : celui que l'autre voit déjà) */ minis?: { tous: { cle: RoleMini; image: string }[]; la: RoleMini; /** touché */ choisi: RoleMini | null; vu: RoleMini | null; prendre: (r: RoleMini) => void }; /** 🎬 ce qu'on demande pour un film (`film-a-deux.tsx`) */ film?: ReactNode; la: Monde | null; /** ce qui est posé pour de vrai */ pose: Monde | null; prenom: string; voir: (m: Monde) => void; fermer: () => void; envoyer: () => Promise<unknown> }) {
  const [onglet, setOnglet] = useState<Depart>(depart);
  const [envie, setEnvie] = useState<Envie | "musique">(attentions ? "plaisir" : "musique");
  const [part, setPart] = useState(false);
  const [ecrit, setEcrit] = useState(Boolean(la?.mot));
  const m: Monde = la ?? { fond: "" };
  // (retoucher ce qui est choisi l'enlève)
  const bascule = (k: "fond" | "objet" | "air" | "musique", v: string) => voir({ ...m, [k]: m[k] === v ? (k === "fond" ? "" : undefined) : v } as Monde);
  const une = (k: "fond" | "objet" | "air" | "musique", cle: string, nom: string, dessin: ReactNode) => (
    <button key={cle} type="button" aria-pressed={m[k] === cle} onClick={() => bascule(k, cle)} data-poser={cle}>
      {dessin}
      {nom}
    </button>
  );
  const dessin = (cle: string) => {
    const D = DESSINS[cle];
    return (
      <i className="pm-pastille dessin">
        <D />
      </i>
    );
  };
  return (
    <div className="pm-bas">
      <form
        className="pm-choisir pm-verre"
        aria-label="Votre ciel"
        onSubmit={(e) => {
          e.preventDefault();
          setPart(true);
          void envoyer().finally(() => setPart(false));
        }}
        data-choisir-ciel
      >
        {minis && minis.tous.length > 1 && onglet !== "film" ? (
          <div className="minis" role="group" aria-label="Ton Mini-moi">
            {minis.tous.map((r) => (
              <button key={r.cle} type="button" aria-pressed={minis.la === r.cle} aria-label={mondeEnMots(true, "role", r.cle)} onClick={() => minis.prendre(r.cle)} data-mon-mini={r.cle}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.image} alt="" />
              </button>
            ))}
          </div>
        ) : null}
        <div className="tetes">
          {ONGLETS.filter((o) => o.cle !== "film" || film).map((o) => (
            <button key={o.cle} type="button" aria-pressed={onglet === o.cle} onClick={() => setOnglet(o.cle)} data-onglet-ciel={o.cle}>
              {o.nom}
            </button>
          ))}
          <button type="button" className="ferme" aria-label="Fermer" onClick={fermer} data-fermer-ciel>
            <Trace t="croix" taille={20} />
          </button>
        </div>
        {onglet === "attention" && attentions ? (
          <div className="envies" role="group" aria-label="Pour quoi">
            {[...ENVIES, { cle: "musique", nom: "Musique, petit mot" } as const].map((e) => (
              <button key={e.cle} type="button" aria-pressed={envie === e.cle} onClick={() => setEnvie(e.cle)} data-envie={e.cle}>
                {e.nom}
              </button>
            ))}
          </div>
        ) : null}
        {onglet === "film" ? (
          film
        ) : onglet === "attention" && attentions && envie !== "musique" ? (
          <ChoisirAttention envie={envie} permis={attentions.permis} preparer={attentions.preparer} />
        ) : (
        <div className="rangee" key={onglet}>
          {onglet === "attention" ? (
            <>
              {/* (l'ancien chocolat, les anciens ballons : déjà posés, on peut seulement les enlever) */}
              {OBJETS.map((o) => (pose?.objet === o.cle ? une("objet", o.cle, o.nom, dessin(o.cle)) : null))}
              {AIRS.map((o) => (pose?.air === o.cle ? une("air", o.cle, o.nom, dessin(o.cle)) : null))}
              <button type="button" aria-pressed={ecrit} onClick={() => {
                setEcrit(!ecrit);
                if (ecrit) voir({ ...m, mot: undefined });
              }} data-poser="mot">
                <i className="pm-pastille dessin">
                  <Trace t="crayon" taille={26} />
                </i>
                Petit mot
              </button>
              {MUSIQUES.map((o) => une("musique", o.cle, o.nom, <i className="pm-pastille dessin"><Trace t="note" taille={26} /></i>))}
            </>
          ) : (
            FONDS.filter((f) => f.sorte === onglet).map((f) => une("fond", f.cle, f.nom, <Pastille fond={f.cle} />))
          )}
        </div>
        )}
        {ecrit && onglet === "attention" && envie === "musique" ? <input className="pm-champ" value={m.mot ?? ""} maxLength={PETIT_MOT_MAX} placeholder="Ton petit mot" aria-label="Ton petit mot" onChange={(e) => voir({ ...m, mot: e.target.value || undefined })} data-petit-mot-champ /> : null}
        {onglet === "film" || (onglet === "attention" && envie !== "musique") ? null : (
          <button type="submit" className="pm-pilule" disabled={part || (memeMonde(la, pose) && (!minis?.choisi || minis.choisi === minis.vu))} data-envoyer-ciel>
            Montrer à {prenom}
          </button>
        )}
      </form>
    </div>
  );
}

// ─── les styles ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const ETOILES = "radial-gradient(1.5px 1.5px at 20% 30%,#fff,#0000),radial-gradient(2px 2px at 70% 18%,#fff,#0000),radial-gradient(1px 1px at 45% 55%,#fff,#0000),radial-gradient(1.5px 1.5px at 85% 65%,#fff,#0000),radial-gradient(1px 1px at 10% 70%,#fff,#0000)";
/** (le fond les emporte partout où il se montre : sans elles, le nouveau fond ne « se lève » pas, et l'ancien reste dessous) */
const STYLES_FONDS = `
.pm-decor.monde i{position:absolute;inset:0}
.pm-decor.monde.arrive{animation:pm-se-leve 1.4s ease both}
@keyframes pm-se-leve{from{opacity:0}}
.monde.soleil .voile{background:radial-gradient(circle at 80% 30%,#fffbe6 3%,#fff0b0b0 7%,#ffe39a50 20%,#fff0 44%)}
.monde.pluie .voile{background:linear-gradient(#141d36e8,#2d3a5cc0 60%,#3a4668b0)}
.monde.orage .voile{background:linear-gradient(#070b1cf5,#1a2444d8 60%,#26315ad0)}
.monde.couchant .voile{background:linear-gradient(#0000 30%,#ff9a5055 60%,#ffcf7a30),linear-gradient(#6a2a7ab0,#ff6d4a90 45%,#ffae5a70)}
.monde.neige .voile{background:linear-gradient(#5f7390c0,#b9c8dcb0)}
.monde.arc .voile{background:radial-gradient(circle at 50% 100%,#0000 46%,#7a5cff80 47.5%,#3fa9ff80 49.5%,#4fd67d80 51.5%,#ffe14d80 53.5%,#ff9a3d80 55.5%,#ff4d5e80 57.5%,#0000 59.5%)}
.monde.etoiles .voile{background:${ETOILES},linear-gradient(#070c36f5,#1b1a5ae0 55%,#3a2f86b8);background-size:170px 150px,210px 190px,130px 150px,190px 170px,150px 130px,100% 100%}
.monde.etoiles .voile:after{content:"";position:absolute;right:26px;top:78px;width:42px;height:42px;border-radius:50%;background:#fff6d8;box-shadow:0 0 44px 14px #fff1c455}
.pm-decor.monde:is(.pluie,.orage) .tombe{inset:-220px -60px 0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cpath d='M68 77l-4 16M192 101l-4 20M47 23l-4 16M13 102l-4 22M82 15l-4 16M141 137l-4 20M78 44l-4 16M172 66l-4 20M57 142l-4 20M82 160l-4 22M103 22l-4 22M137 63l-4 16M30 140l-4 20M188 179l-4 20M117 105l-4 20M161 23l-4 20' stroke='%23dfe8ff' stroke-opacity='.75' stroke-width='1.6'/%3E%3C/svg%3E");animation:pm-pluie .55s linear infinite}
.monde.orage .voile:after{content:"";position:absolute;inset:0;background:#e3e9ff;opacity:0;animation:pm-eclair 5.2s linear infinite}
@keyframes pm-eclair{0%,90%,93%,97%,100%{opacity:0}91.5%{opacity:.35}95%{opacity:.5}}
.pm-decor.monde.neige .tombe{inset:-260px -20px 0;background:radial-gradient(3px 3px at 20% 30%,#fff,#0000),radial-gradient(4px 4px at 70% 18%,#fff,#0000),radial-gradient(2px 2px at 45% 62%,#fff,#0000),radial-gradient(3px 3px at 85% 80%,#fff,#0000),radial-gradient(2.5px 2.5px at 8% 85%,#fff,#0000);background-size:130px 130px;animation:pm-neige 5s linear infinite}
@keyframes pm-neige{to{transform:translate(18px,260px)}}
@media (prefers-reduced-motion:reduce){.pm-decor.monde i,.pm-decor.monde i:after{animation:none!important}.monde.arrive{animation-duration:.01s!important}}
`;
const STYLES = `
.pm-air{position:absolute;inset:0;z-index:4;overflow:hidden;pointer-events:none}
.pm-air>*{position:absolute}
.pm-air .ballon{width:42px;animation:pm-ballon 3.2s ease-in-out infinite alternate}
@keyframes pm-ballon{to{transform:translate(4px,-12px) rotate(4deg)}}
.pm-air .monte{font-size:25px;line-height:1;color:#ff5a8f;text-shadow:0 2px 5px #0003;opacity:0;animation:pm-monte 4.4s linear infinite backwards}
.pm-air .note{color:#fff;text-shadow:0 2px 8px #0008}
@keyframes pm-monte{0%{opacity:0;transform:none}15%{opacity:1}to{opacity:0;transform:translate(26px,-130px) rotate(18deg)}}
.pm-luciole{display:block;width:8px;height:8px;border-radius:50%;background:#fff3a0;box-shadow:0 0 12px 5px #ffe96a90}
.pm-luciole.vole{animation:pm-luciole 5s ease-in-out infinite alternate}
@keyframes pm-luciole{0%{opacity:.2}35%{opacity:1}65%{opacity:.35}to{transform:translate(30px,-46px);opacity:1}}
.pm-objet{position:absolute;z-index:4;left:50%;bottom:-10px;width:44px;margin-left:-24px;filter:drop-shadow(0 4px 4px #0005);pointer-events:none;animation:pm-pose-la .8s ease-in both}
.pm-objet.seul{margin-left:48px}
.pm-objet svg{display:block;width:100%}
@keyframes pm-pose-la{0%{transform:translateY(-300px) rotate(-14deg)}60%{transform:none;animation-timing-function:ease-out}78%{transform:translateY(-12px) rotate(3deg);animation-timing-function:ease-in}}
.pm-objet .fume{animation:pm-fume 2.6s ease-in-out infinite}
@keyframes pm-fume{50%{transform:translateY(-4px);opacity:.55}}
.pm .pm-petit-mot{position:absolute;z-index:4;left:50%;top:92px;width:max-content;max-width:148px;margin:0;padding:9px 13px 10px;border-radius:4px;background:#fff6d6;color:#2a1830;font:800 16px/1.15 var(--pm-texte),sans-serif;text-align:center;text-wrap:balance;overflow-wrap:anywhere;box-shadow:0 5px 12px #0004;transform-origin:50% -60px;animation:pm-balance 4s ease-in-out infinite alternate}
.pm-petit-mot:before,.pm-petit-mot:after{content:"";position:absolute;bottom:100%;width:1.5px;height:240px;background:#ffffffa0}
.pm-petit-mot:before{left:14px}.pm-petit-mot:after{right:14px}
@keyframes pm-balance{from{transform:translateX(-50%) rotate(-2.5deg)}to{transform:translateX(-50%) rotate(2.5deg)}}
.pm-musique{position:absolute;right:12px;bottom:-14px;z-index:6;width:44px;height:44px;border:0;border-radius:50%;background:#160d1f66;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
.pm-points.pm-le-ciel{background:#160d1f59;margin-right:8px}
.pm-points.pm-le-ciel svg{stroke-width:1.8;flex:none}
.pm-points.pm-le-ciel[aria-expanded=true]{background:#ffffff40}
.pm-points.pm-le-ciel.dit{width:auto;min-width:44px;border-radius:22px;padding:0 10px;font:800 14px var(--pm-texte),sans-serif}
.pm-le-ciel span{overflow:hidden;white-space:nowrap;max-width:90px;padding-left:6px;animation:pm-se-tait .5s ease 4.5s forwards}
@keyframes pm-se-tait{to{max-width:0;padding-left:0;opacity:0}}
.pm .pm-ligne-ciel{align-self:center;display:flex;align-items:center;gap:8px;margin:2px 0;font:700 14px/1.2 var(--pm-texte),sans-serif;color:#ffffffd9;text-shadow:0 1px 4px #0006}
.pm-avec.ciel{align-self:center;margin-bottom:16px}
.pm-avec.ciel .pm-reaction{position:relative;right:auto;bottom:auto;margin:6px auto 0}
.pm-pastille{display:block;flex:none;border-radius:50%;background:center/cover #ffffff1f}
.pm-ligne-ciel .pm-pastille{width:24px;height:24px}
.pm-pastille.soleil{background:radial-gradient(circle at 70% 25%,#fff8d0 8%,#fff0 40%),linear-gradient(#69aef0,#cfe6fb)}
.pm-pastille.couchant{background:radial-gradient(circle at 50% 78%,#fff2b0 10%,#fff0 34%),linear-gradient(#7a3a8a,#ff7a55 60%,#ffc070)}
.pm-pastille.etoiles{background:radial-gradient(circle at 68% 30%,#fff6d8 13%,#fff0 15%),radial-gradient(1.5px 1.5px at 25% 35%,#fff,#0000),radial-gradient(1.5px 1.5px at 40% 65%,#fff,#0000),radial-gradient(1.5px 1.5px at 75% 70%,#fff,#0000),linear-gradient(#0a0f42,#3a2f86)}
.pm-pastille.arc{background:radial-gradient(circle at 50% 100%,#0000 38%,#7a5cff 40%,#3fa9ff 46%,#4fd67d 52%,#ffe14d 58%,#ff9a3d 64%,#ff4d5e 70%,#0000 73%),linear-gradient(#69aef0,#cfe6fb)}
.pm-pastille.neige{background:radial-gradient(3px 3px at 30% 30%,#fff,#0000),radial-gradient(4px 4px at 65% 45%,#fff,#0000),radial-gradient(3px 3px at 40% 70%,#fff,#0000),radial-gradient(3px 3px at 75% 78%,#fff,#0000),linear-gradient(#6a80a3,#c3d1e4)}
.pm-pastille.pluie{background:repeating-linear-gradient(105deg,#0000 0 6px,#dfe8ff70 6px 7px),linear-gradient(#27324f,#6a7da6)}
.pm-pastille.orage{background:linear-gradient(115deg,#0000 47%,#fff3a0 48% 51%,#0000 52%),linear-gradient(#0c1226,#3c4a72)}
.pm-choisir{border-radius:26px;padding:8px 0 12px;display:flex;flex-direction:column;gap:10px;animation:pm-verre .2s cubic-bezier(.2,.9,.3,1.1)}
.pm-choisir .minis{display:flex;gap:8px;overflow-x:auto;padding:6px 12px 5px;margin-bottom:-5px;scrollbar-width:none}
.pm-choisir .minis button{flex:none;width:48px;height:48px;border:0;border-radius:50%;padding:0;background:#ffffff1f;overflow:hidden;cursor:pointer;opacity:.72}
.pm-choisir .minis [aria-pressed=true]{opacity:1;box-shadow:0 0 0 2px #2a1d38,0 0 0 4.500px #fff}
.pm-choisir .minis img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 8%}
.pm-choisir .tetes{display:flex;gap:2px;padding:0 8px}
.pm-choisir .tetes button{min-height:44px;border:0;border-radius:22px;padding:0 12px;background:none;color:#ffffffb8;cursor:pointer;font:800 15px var(--pm-texte),sans-serif}
.pm-choisir .tetes [aria-pressed=true]{background:#ffffff26;color:#fff}
.pm-choisir .tetes .ferme{margin-left:auto;width:44px;padding:0;display:flex;align-items:center;justify-content:center}
.pm-choisir .rangee{display:flex;gap:6px;overflow-x:auto;padding:4px 12px 2px;scrollbar-width:none;overscroll-behavior-x:contain}
.pm-choisir .rangee button{flex:none;width:76px;min-height:92px;border:0;padding:0;background:none;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:7px;font:700 13px/1.15 var(--pm-texte),sans-serif}
.pm-choisir .rangee .pm-pastille{width:56px;height:56px}
.pm-choisir .rangee [aria-pressed=true] .pm-pastille{box-shadow:0 0 0 2px #2a1d38,0 0 0 4.500px #fff}
.pm-pastille.dessin{display:flex;align-items:center;justify-content:center;background:#ffffff1f}
.pm-pastille.dessin>svg{height:36px;max-width:36px}
.pm-pastille.dessin>b{font-size:28px;line-height:1}
.pm-choisir .pm-champ{width:auto;margin:0 12px;height:48px}
.pm-choisir .pm-pilule{margin:0 12px}
@media (prefers-reduced-motion:reduce){.pm-air>*,.pm-objet,.pm-objet .fume,.pm .pm-petit-mot{animation:none!important}.pm .pm-petit-mot{transform:translateX(-50%)}.pm-air .monte{opacity:1}}
`;
export const StylesDuMonde = () => <style>{STYLES_FONDS + STYLES + STYLES_FILM + STYLES_ACHAT + STYLES_PLACE + STYLES_SCENE + STYLES_ATTENTIONS}</style>;
